"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";

import {
  ArrowLeft,
  Landmark,
  GraduationCap,
  MessageSquare,
  Save,
  AlertCircle,
  Loader2,
  CalendarDays,
  LockKeyhole,
} from "lucide-react";

import "../foros.css";

const LIMITE_TITULO = 300;
const LIMITE_DESCRIPCION = 15000;

// =====================================================
// FORMATO DE FECHA
// =====================================================

function formatearFecha(fecha) {
  if (!fecha) return "Sin fecha registrada";

  const texto = String(fecha).trim();

  if (!texto) return "Sin fecha registrada";

  // Interpretar como UTC las fechas que no incluyen
  // un indicador de zona horaria.
  const tieneZonaHoraria = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(texto);

  const fechaIso = tieneZonaHoraria ? texto : `${texto}Z`;

  const valor = new Date(fechaIso);

  if (Number.isNaN(valor.getTime())) {
    return "Sin fecha registrada";
  }

  // Mostrar la fecha correspondiente a Perú.
  return valor.toLocaleDateString("es-PE", {
    timeZone: "America/Lima",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

// =====================================================
// FORMULARIO DE EDICIÓN
// =====================================================

export default function Editar() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const id = searchParams.get("id");

  const [tema, setTema] = useState(null);
  const [destino, setDestino] = useState(null);

  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);

  const [errorAcceso, setErrorAcceso] = useState("");
  const [errorFormulario, setErrorFormulario] = useState("");

  const guardandoRef = useRef(false);

  const [form, setForm] = useState({
    titulo: "",
    descripcion: "",
  });

  // =====================================================
  // CONSULTAR TEMA Y VALIDAR ADMINISTRADOR
  // =====================================================

  useEffect(() => {
    let vigente = true;

    const prepararFormulario = async () => {
      setCargando(true);
      setErrorAcceso("");
      setErrorFormulario("");
      setTema(null);
      setDestino(null);

      try {
        if (!id || !/^[1-9]\d*$/.test(id)) {
          throw new Error("No se identificó un tema válido.");
        }

        // ===============================================
        // IDENTIFICAR ADMINISTRADOR
        // ===============================================

        const { data: administrador, error: errorAdmin } = await supabase.rpc(
          "brujula_admin_actual",
        );

        if (errorAdmin) throw errorAdmin;

        if (
          !administrador ||
          !["admin_general", "admin_carrera"].includes(administrador.rol)
        ) {
          throw new Error("No cuenta con permisos para editar temas.");
        }

        // ===============================================
        // CONSULTAR TEMA EXISTENTE
        // ===============================================

        const { data: temaExistente, error: errorTema } = await supabase
          .from("tema_foro")
          .select("id, titulo, descripcion, fecha, alcance, carrera_id")
          .eq("id", id)
          .maybeSingle();

        if (errorTema) throw errorTema;

        if (!temaExistente) {
          throw new Error(
            "El tema no está disponible o no tiene autorización para acceder a él.",
          );
        }

        // ===============================================
        // VERIFICAR AUTORIZACIÓN ADMINISTRATIVA
        // ===============================================

        const { data: autorizado, error: errorAutorizacion } =
          await supabase.rpc("brujula_foro_puede_gestionar", {
            p_alcance: temaExistente.alcance,
            p_carrera_id: temaExistente.carrera_id,
          });

        if (errorAutorizacion) {
          throw errorAutorizacion;
        }

        if (autorizado !== true) {
          throw new Error("No cuenta con autorización para editar este tema.");
        }

        // ===============================================
        // IDENTIFICAR DESTINATARIO ORIGINAL
        // ===============================================

        let destinoValidado;

        if (
          temaExistente.alcance === "institucional" &&
          temaExistente.carrera_id === null
        ) {
          destinoValidado = {
            alcance: "institucional",
            carrera_id: null,
            nombre: "Comunidad estudiantil UNI",
            descripcion:
              "Todos los estudiantes de la Universidad Nacional de Ingeniería.",
          };
        } else if (
          temaExistente.alcance === "carrera" &&
          temaExistente.carrera_id !== null
        ) {
          const { data: carrera, error: errorCarrera } = await supabase
            .from("carreras")
            .select("id, nombre, activo")
            .eq("id", temaExistente.carrera_id)
            .single();

          if (errorCarrera) throw errorCarrera;

          if (!carrera) {
            throw new Error(
              "No fue posible identificar la carrera destinataria.",
            );
          }

          destinoValidado = {
            alcance: "carrera",
            carrera_id: carrera.id,
            nombre: carrera.nombre,
            descripcion: "Exclusivamente los estudiantes de esta carrera.",
          };
        } else {
          throw new Error(
            "No fue posible identificar los destinatarios del tema.",
          );
        }

        if (!vigente) return;

        setTema(temaExistente);
        setDestino(destinoValidado);

        setForm({
          titulo: temaExistente.titulo ?? "",
          descripcion: temaExistente.descripcion ?? "",
        });
      } catch (err) {
        if (!vigente) return;

        console.error("Error al preparar la edición:", err);

        setErrorAcceso(
          err instanceof Error
            ? err.message
            : "No fue posible consultar el tema seleccionado.",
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
  }, [id]);

  // =====================================================
  // REGRESAR AL FORO CORRESPONDIENTE
  // =====================================================

  const rutaForo = () => {
    if (destino?.alcance === "carrera" && destino?.carrera_id) {
      return `/foros?carrera=${encodeURIComponent(destino.carrera_id)}`;
    }

    return "/foros";
  };

  const volver = () => {
    if (guardandoRef.current) return;

    router.push(rutaForo());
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

  const hayCambios = Boolean(
    tema &&
    (form.titulo.trim() !== (tema.titulo ?? "").trim() ||
      form.descripcion.replace(/\r\n?/g, "\n").trim() !==
        (tema.descripcion ?? "").replace(/\r\n?/g, "\n").trim()),
  );

  // =====================================================
  // GUARDAR CAMBIOS
  // =====================================================

  const editar = async (event) => {
    event.preventDefault();

    if (guardandoRef.current || !tema || !destino || !hayCambios) {
      return;
    }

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

    guardandoRef.current = true;

    setGuardando(true);
    setErrorFormulario("");

    let guardado = false;

    try {
      // ===============================================
      // VERIFICAR NUEVAMENTE LA AUTORIZACIÓN
      // ===============================================

      const { data: autorizado, error: errorAutorizacion } = await supabase.rpc(
        "brujula_foro_puede_gestionar",
        {
          p_alcance: destino.alcance,
          p_carrera_id: destino.carrera_id,
        },
      );

      if (errorAutorizacion) {
        throw errorAutorizacion;
      }

      if (autorizado !== true) {
        throw new Error("Ya no cuenta con autorización para editar este tema.");
      }

      // ===============================================
      // ACTUALIZAR ÚNICAMENTE EL CONTENIDO
      // ===============================================
      // No modificar:
      // - ID
      // - Fecha original
      // - Alcance
      // - Carrera destinataria
      // - Participaciones
      // ===============================================

      let consulta = supabase
        .from("tema_foro")
        .update({
          titulo,
          descripcion,
        })
        .eq("id", tema.id)
        .eq("alcance", destino.alcance);

      if (destino.alcance === "institucional") {
        consulta = consulta.is("carrera_id", null);
      } else {
        consulta = consulta.eq("carrera_id", destino.carrera_id);
      }

      const { data: temaActualizado, error } = await consulta
        .select("id")
        .maybeSingle();

      if (error) throw error;

      if (!temaActualizado?.id) {
        throw new Error("No se pudo confirmar la actualización del tema.");
      }

      guardado = true;

      router.replace(rutaForo());
    } catch (err) {
      console.error("Error al guardar cambios:", err);

      setErrorFormulario(
        err instanceof Error
          ? err.message
          : "No fue posible guardar los cambios. Inténtelo nuevamente.",
      );
    } finally {
      if (!guardado) {
        guardandoRef.current = false;
        setGuardando(false);
      }
    }
  };

  // =====================================================
  // IDENTIDAD DEL DESTINATARIO
  // =====================================================

  const IconoDestino =
    destino?.alcance === "institucional" ? Landmark : GraduationCap;

  // =====================================================
  // INTERFAZ PRINCIPAL
  // =====================================================

  return (
    <main className="gf-pagina">
      <div className="gf-form-contenedor">
        {/* NAVEGACIÓN */}

        <div className="gf-form-navegacion">
          <button
            type="button"
            className="gf-form-volver"
            onClick={volver}
            disabled={guardando}
          >
            <ArrowLeft size={17} />
            Volver a los temas
          </button>
        </div>

        {/* ENCABEZADO */}

        <header className="gf-form-header">
          <div className="gf-eyebrow">Gestión de foros</div>

          <h1>Editar tema de conversación</h1>

          <p>
            Actualiza el contenido y las orientaciones del tema manteniendo sus
            destinatarios.
          </p>
        </header>

        {/* ESTADOS */}

        {cargando ? (
          <div className="gf-estado" role="status">
            <div className="gf-estado-icono">
              <Loader2 size={28} className="gf-girando" />
            </div>

            <h3>Preparando edición</h3>

            <p>Consultando el tema de conversación.</p>
          </div>
        ) : errorAcceso ? (
          <div className="gf-estado">
            <div className="gf-estado-icono">
              <AlertCircle size={28} />
            </div>

            <h3>No se puede editar el tema</h3>

            <p role="alert">{errorAcceso}</p>

            <button
              type="button"
              className="gf-button gf-button-secundario"
              onClick={volver}
            >
              Volver a los foros
            </button>
          </div>
        ) : tema && destino ? (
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

              <div
                className="gf-ambito-seguridad"
                title="El destinatario original no se puede modificar"
              >
                <LockKeyhole size={20} aria-label="Destinatario protegido" />
              </div>
            </section>

            {/* FORMULARIO */}

            <form onSubmit={editar} className="gf-formulario">
              {/* CABECERA DEL CONTENIDO */}

              <div className="gf-form-seccion-titulo">
                <div className="gf-form-seccion-icono">
                  <MessageSquare size={20} />
                </div>

                <div>
                  <h2>Contenido de la conversación</h2>

                  <p>Modifica el título y las orientaciones para participar.</p>
                </div>
              </div>

              {/* FECHA ORIGINAL */}

              <div className="gf-fecha">
                <CalendarDays size={16} />

                <span>Publicado el {formatearFecha(tema.fecha)}</span>
              </div>

              {/* TÍTULO */}

              <div className="gf-form-campo">
                <div className="gf-form-label-fila">
                  <label htmlFor="gf-editar-titulo">Título del tema</label>

                  <span className="gf-form-requerido">Obligatorio</span>
                </div>

                <input
                  type="text"
                  name="titulo"
                  id="gf-editar-titulo"
                  value={form.titulo}
                  onChange={handleChange}
                  maxLength={LIMITE_TITULO}
                  disabled={guardando}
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
                  <label htmlFor="gf-editar-descripcion">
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
                  id="gf-editar-descripcion"
                  value={form.descripcion}
                  onChange={handleChange}
                  maxLength={LIMITE_DESCRIPCION}
                  disabled={guardando}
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

              {/* INFORMACIÓN DE CONSERVACIÓN */}

              <div
                className="gf-form-ayuda-fila"
                style={{
                  justifyContent: "flex-start",
                  alignItems: "center",
                }}
              >
                <LockKeyhole size={15} style={{ flexShrink: 0 }} />

                <span style={{ flexShrink: 1 }}>
                  Se conservarán los destinatarios, la fecha de publicación y
                  las participaciones existentes.
                </span>
              </div>

              {/* MENSAJE DE ERROR */}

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
                  disabled={guardando}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="gf-button gf-button-primary"
                  disabled={
                    guardando ||
                    !hayCambios ||
                    !form.titulo.trim() ||
                    !form.descripcion.trim()
                  }
                >
                  {guardando ? (
                    <Loader2 size={18} className="gf-girando" />
                  ) : (
                    <Save size={17} />
                  )}

                  {guardando ? "Guardando..." : "Guardar cambios"}
                </button>
              </div>
            </form>
          </>
        ) : null}
      </div>
    </main>
  );
}
