"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";

import {
  ArrowLeft,
  Landmark,
  GraduationCap,
  MessageSquare,
  Send,
  AlertCircle,
  Loader2,
} from "lucide-react";

import "../foros.css";

const LIMITE_TITULO = 300;
const LIMITE_DESCRIPCION = 15000;

function NuevoTema() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const carreraSolicitada = searchParams.get("carrera");

  const [destino, setDestino] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [publicando, setPublicando] = useState(false);
  const [errorAcceso, setErrorAcceso] = useState("");
  const [errorFormulario, setErrorFormulario] = useState("");

  const publicandoRef = useRef(false);

  const [form, setForm] = useState({
    titulo: "",
    descripcion: "",
  });

  // =====================================================
  // IDENTIFICAR ADMINISTRADOR Y DESTINATARIOS
  // =====================================================

  useEffect(() => {
    let vigente = true;

    const prepararFormulario = async () => {
      setCargando(true);
      setErrorAcceso("");
      setDestino(null);

      try {
        const { data: administrador, error: errorAdmin } = await supabase.rpc(
          "brujula_admin_actual",
        );

        if (errorAdmin) throw errorAdmin;

        if (
          !administrador ||
          !["admin_general", "admin_carrera"].includes(administrador.rol)
        ) {
          throw new Error("No cuenta con permisos para publicar temas.");
        }

        let destinoValidado;

        // ===============================================
        // ADMINISTRADOR GENERAL
        // ===============================================

        if (administrador.rol === "admin_general") {
          if (carreraSolicitada !== null) {
            throw new Error(
              "Este administrador solo puede publicar temas institucionales.",
            );
          }

          destinoValidado = {
            alcance: "institucional",
            carrera_id: null,
            nombre: "Comunidad estudiantil UNI",
            descripcion:
              "Todos los estudiantes de la Universidad Nacional de Ingeniería.",
          };
        }

        // ===============================================
        // ADMINISTRADOR POR CARRERA
        // ===============================================

        if (administrador.rol === "admin_carrera") {
          const { data: asignaciones, error: errorAsignaciones } =
            await supabase
              .from("admin_carreras")
              .select("carrera_id")
              .eq("admin_id", administrador.id);

          if (errorAsignaciones) {
            throw errorAsignaciones;
          }

          const idsAutorizados = [
            ...new Set(
              (asignaciones ?? [])
                .map((item) => item.carrera_id)
                .filter((id) => id != null)
                .map(String),
            ),
          ];

          if (idsAutorizados.length === 0) {
            throw new Error("No tiene carreras asignadas para publicar temas.");
          }

          let carreraId = carreraSolicitada;

          if (!carreraId && idsAutorizados.length === 1) {
            carreraId = idsAutorizados[0];
          }

          if (!carreraId) {
            throw new Error("Seleccione una carrera desde el módulo de foros.");
          }

          if (!idsAutorizados.includes(String(carreraId))) {
            throw new Error(
              "No tiene autorización para publicar en esta carrera.",
            );
          }

          const { data: carrera, error: errorCarrera } = await supabase
            .from("carreras")
            .select("id, nombre, activo")
            .eq("id", carreraId)
            .single();

          if (errorCarrera) throw errorCarrera;

          if (!carrera || !carrera.activo) {
            throw new Error("La carrera seleccionada no está disponible.");
          }

          destinoValidado = {
            alcance: "carrera",
            carrera_id: carrera.id,
            nombre: carrera.nombre,
            descripcion: "Exclusivamente los estudiantes de esta carrera.",
          };
        }

        // ===============================================
        // VERIFICACIÓN ADICIONAL DESDE SUPABASE
        // ===============================================

        const { data: autorizado, error: errorAutorizacion } =
          await supabase.rpc("brujula_foro_puede_gestionar", {
            p_alcance: destinoValidado.alcance,
            p_carrera_id: destinoValidado.carrera_id,
          });

        if (errorAutorizacion) throw errorAutorizacion;

        if (autorizado !== true) {
          throw new Error(
            "No cuenta con autorización para gestionar este foro.",
          );
        }

        if (!vigente) return;

        setDestino(destinoValidado);
      } catch (err) {
        if (!vigente) return;

        console.error("Error al preparar el formulario:", err);

        setErrorAcceso(
          err instanceof Error
            ? err.message
            : "No fue posible verificar sus permisos de publicación.",
        );
      } finally {
        if (vigente) {
          setCargando(false);
        }
      }
    };

    prepararFormulario();

    return () => {
      vigente = false;
    };
  }, [carreraSolicitada]);

  // =====================================================
  // REGRESAR AL FORO CORRESPONDIENTE
  // =====================================================

  const volver = () => {
    if (publicandoRef.current) return;

    const carreraId = destino?.carrera_id ?? carreraSolicitada;

    if (carreraId) {
      router.push(`/foros?carrera=${encodeURIComponent(carreraId)}`);
    } else {
      router.push("/foros");
    }
  };

  // =====================================================
  // CONTROL DEL FORMULARIO
  // =====================================================

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));

    if (errorFormulario) {
      setErrorFormulario("");
    }
  };

  // =====================================================
  // PUBLICAR TEMA
  // =====================================================

  const crear = async (event) => {
    event.preventDefault();

    if (publicandoRef.current || !destino) return;

    const titulo = form.titulo.trim();

    const descripcion = form.descripcion.replace(/\r\n?/g, "\n").trim();

    if (!titulo || !descripcion) {
      setErrorFormulario("Complete el título y las orientaciones del tema.");
      return;
    }

    if (
      titulo.length > LIMITE_TITULO ||
      descripcion.length > LIMITE_DESCRIPCION
    ) {
      setErrorFormulario("El contenido supera la extensión permitida.");
      return;
    }

    publicandoRef.current = true;
    setPublicando(true);
    setErrorFormulario("");

    let publicado = false;

    try {
      // Verificar nuevamente la autorización antes de
      // guardar, por si las asignaciones han cambiado.

      const { data: autorizado, error: errorAutorizacion } = await supabase.rpc(
        "brujula_foro_puede_gestionar",
        {
          p_alcance: destino.alcance,
          p_carrera_id: destino.carrera_id,
        },
      );

      if (errorAutorizacion) throw errorAutorizacion;

      if (autorizado !== true) {
        throw new Error(
          "Ya no cuenta con autorización para publicar en este foro.",
        );
      }

      if (destino.alcance === "carrera") {
        const { data: carrera, error: errorCarrera } = await supabase
          .from("carreras")
          .select("id, activo")
          .eq("id", destino.carrera_id)
          .single();

        if (errorCarrera) throw errorCarrera;

        if (!carrera?.activo) {
          throw new Error("La carrera seleccionada ya no está disponible.");
        }
      }

      const { data, error } = await supabase
        .from("tema_foro")
        .insert({
          titulo,
          descripcion,
          alcance: destino.alcance,
          carrera_id: destino.carrera_id,
        })
        .select("id")
        .single();

      if (error) throw error;

      if (!data?.id) {
        throw new Error("No se pudo confirmar la publicación del tema.");
      }

      publicado = true;

      if (destino.alcance === "carrera") {
        router.replace(
          `/foros?carrera=${encodeURIComponent(
            destino.carrera_id,
          )}&publicado=1`,
        );
      } else {
        router.replace("/foros?publicado=1");
      }
    } catch (err) {
      console.error("Error al publicar tema:", err);

      setErrorFormulario(
        err instanceof Error
          ? err.message
          : "No fue posible publicar el tema. Inténtelo nuevamente.",
      );
    } finally {
      if (!publicado) {
        publicandoRef.current = false;
        setPublicando(false);
      }
    }
  };

  const IconoDestino =
    destino?.alcance === "institucional" ? Landmark : GraduationCap;

  // =====================================================
  // INTERFAZ
  // =====================================================

  return (
    <main className="gf-pagina">
      <div className="gf-form-contenedor">
        <div className="gf-form-navegacion">
          <button
            type="button"
            className="gf-form-volver"
            onClick={volver}
            disabled={publicando}
          >
            <ArrowLeft size={17} />
            Volver a los temas
          </button>
        </div>

        <header className="gf-form-header">
          <div className="gf-eyebrow">Gestión de foros</div>

          <h1>Nuevo tema de conversación</h1>

          <p>
            Genera un espacio de reflexión, diálogo e intercambio de ideas entre
            los estudiantes.
          </p>
        </header>

        {cargando ? (
          <div className="gf-estado" role="status">
            <div className="gf-estado-icono">
              <Loader2 size={28} className="gf-girando" />
            </div>

            <h3>Preparando formulario</h3>

            <p>Verificando el público destinatario.</p>
          </div>
        ) : errorAcceso ? (
          <div className="gf-estado">
            <div className="gf-estado-icono">
              <AlertCircle size={28} />
            </div>

            <h3>No se puede publicar un tema</h3>

            <p role="alert">{errorAcceso}</p>

            <button
              type="button"
              className="gf-button gf-button-secundario"
              onClick={volver}
            >
              Volver a los foros
            </button>
          </div>
        ) : destino ? (
          <>
            {/* DESTINATARIOS */}

            <section className="gf-form-destino">
              <div className="gf-form-destino-icono">
                <IconoDestino size={26} />
              </div>

              <div className="gf-form-destino-contenido">
                <span>Destinatarios</span>

                <h2>{destino.nombre}</h2>

                <p>{destino.descripcion}</p>
              </div>
            </section>

            {/* FORMULARIO */}

            <form onSubmit={crear} className="gf-formulario">
              <div className="gf-form-seccion-titulo">
                <div className="gf-form-seccion-icono">
                  <MessageSquare size={20} />
                </div>

                <div>
                  <h2>Contenido de la conversación</h2>

                  <p>Define el tema y las orientaciones para participar.</p>
                </div>
              </div>

              {/* TÍTULO */}

              <div className="gf-form-campo">
                <div className="gf-form-label-fila">
                  <label htmlFor="gf-titulo">Título del tema</label>

                  <span className="gf-form-requerido">Obligatorio</span>
                </div>

                <input
                  type="text"
                  name="titulo"
                  id="gf-titulo"
                  value={form.titulo}
                  onChange={handleChange}
                  maxLength={LIMITE_TITULO}
                  disabled={publicando}
                  placeholder="Escribe la pregunta o el tema de conversación..."
                  required
                />

                <div className="gf-form-ayuda-fila">
                  <span>Utiliza un título claro que invite a participar.</span>

                  <span>
                    {form.titulo.length}/{LIMITE_TITULO}
                  </span>
                </div>
              </div>

              {/* DESCRIPCIÓN */}

              <div className="gf-form-campo">
                <div className="gf-form-label-fila">
                  <label htmlFor="gf-descripcion">
                    Descripción y orientaciones
                  </label>

                  <span className="gf-form-requerido">Obligatorio</span>
                </div>

                <p className="gf-form-ayuda">
                  Explica el tema y orienta a los estudiantes sobre cómo
                  participar.
                </p>

                <textarea
                  name="descripcion"
                  id="gf-descripcion"
                  value={form.descripcion}
                  onChange={handleChange}
                  maxLength={LIMITE_DESCRIPCION}
                  disabled={publicando}
                  placeholder="Escribe las orientaciones para la conversación..."
                  rows={9}
                  required
                />

                <div className="gf-form-ayuda-fila">
                  <span>Puedes organizar el contenido en párrafos.</span>

                  <span>
                    {form.descripcion.length.toLocaleString("es-PE")}/
                    {LIMITE_DESCRIPCION.toLocaleString("es-PE")}
                  </span>
                </div>
              </div>

              {/* AVISO DE ERROR */}

              {errorFormulario && (
                <div className="gf-aviso gf-aviso-error" role="alert">
                  <AlertCircle size={19} />
                  <span>{errorFormulario}</span>
                </div>
              )}

              {/* ACCIONES */}

              <div className="gf-form-acciones">
                <button
                  type="button"
                  className="gf-button gf-button-secundario"
                  onClick={volver}
                  disabled={publicando}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="gf-button gf-button-primary"
                  disabled={
                    publicando ||
                    !form.titulo.trim() ||
                    !form.descripcion.trim()
                  }
                >
                  {publicando ? (
                    <Loader2 size={18} className="gf-girando" />
                  ) : (
                    <Send size={17} />
                  )}

                  {publicando ? "Publicando..." : "Publicar tema"}
                </button>
              </div>
            </form>
          </>
        ) : null}
      </div>
    </main>
  );
}

// =====================================================
// PÁGINA PRINCIPAL
// =====================================================

export default function Page() {
  return (
    <Suspense
      fallback={
        <main className="gf-pagina">
          <div className="gf-form-contenedor">
            <div className="gf-estado">
              <div className="gf-estado-icono">
                <Loader2 size={28} className="gf-girando" />
              </div>

              <h3>Preparando formulario</h3>
            </div>
          </div>
        </main>
      }
    >
      <NuevoTema />
    </Suspense>
  );
}
