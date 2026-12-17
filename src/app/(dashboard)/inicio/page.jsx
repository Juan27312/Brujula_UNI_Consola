"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  CheckCircle2,
  ChevronRight,
  FileText,
  LoaderCircle,
  Pencil,
  Plus,
  Trash2,
  X,
  Info,
  ArrowRight,
} from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import "./Inicio.css";

export default function InicioPage() {
  const [estado, setEstado] = useState("cargando");
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [titulo, setTitulo] = useState("Inicio");

  const [submenus, setSubmenus] = useState([]);
  const [cantidades, setCantidades] = useState({});
  const [revision, setRevision] = useState(0);

  const [modal, setModal] = useState(null);
  const [nombre, setNombre] = useState("");
  const [errorModal, setErrorModal] = useState("");
  const [guardando, setGuardando] = useState(false);

  const campoRef = useRef(null);

  const cargar = useCallback(async () => {
    setEstado("cargando");
    setError("");

    try {
      const { data: sesion, error: errorSesion } =
        await supabase.auth.getUser();

      if (errorSesion || !sesion?.user) {
        throw new Error("Su sesión ha finalizado. Inicie sesión nuevamente.");
      }

      const { data: perfil, error: errorPerfil } = await supabase.rpc(
        "brujula_admin_actual",
      );

      const admin = Array.isArray(perfil) ? perfil[0] : perfil;

      if (errorPerfil || admin?.rol !== "admin_general") {
        throw new Error("No tiene autorización para gestionar Inicio.");
      }

      const { data: dimension, error: errorDimension } = await supabase
        .from("brujula_menu_config")
        .select("id")
        .eq("ambito", "universidad")
        .eq("activo", true)
        .single();

      if (errorDimension || !dimension) {
        throw new Error("No se encontró la información institucional.");
      }

      const { data: menu, error: errorMenu } = await supabase
        .from("brujula_submenu_config")
        .select("id,titulo,tipo_destino")
        .eq("menu_id", dimension.id)
        .eq("slug", "inicio-brujula")
        .eq("activo", true)
        .single();

      if (errorMenu || !menu || menu.tipo_destino !== "publicaciones") {
        throw new Error("El apartado Inicio no está disponible.");
      }

      const { data: secciones, error: errorSecciones } = await supabase
        .from("brujula_submenu_detalle_config")
        .select("id,titulo,orden,activo")
        .eq("menu_id", menu.id)
        .eq("activo", true)
        .order("orden")
        .order("id");

      if (errorSecciones) {
        throw errorSecciones;
      }

      const lista = secciones || [];

      const consultas = await Promise.all(
        lista.map(async (seccion) => {
          const { data, error: fallo } = await supabase.rpc(
            "brujula_listar_contenidos_admin",
            {
              p_submenu_id: seccion.id,
            },
          );

          if (fallo || !Array.isArray(data)) {
            throw (
              fallo || new Error("No se pudieron consultar las publicaciones.")
            );
          }

          return [seccion.id, data.length];
        }),
      );

      setTitulo(menu.titulo);
      setSubmenus(lista);
      setCantidades(Object.fromEntries(consultas));
      setEstado("listo");
    } catch (fallo) {
      console.error("No se pudo consultar Inicio:", fallo);

      setError(fallo?.message || "No fue posible consultar este apartado.");

      setEstado("error");
    }
  }, []);

  useEffect(() => {
    void cargar();
  }, [cargar, revision]);

  useEffect(() => {
    if (!modal) return;

    const focoAnterior = document.activeElement;

    if (modal.tipo !== "eliminar") {
      campoRef.current?.focus();
    }

    function cerrarEscape(evento) {
      if (evento.key === "Escape" && !guardando) {
        setModal(null);
      }
    }

    document.addEventListener("keydown", cerrarEscape);

    return () => {
      document.removeEventListener("keydown", cerrarEscape);

      focoAnterior?.focus?.();
    };
  }, [modal?.tipo, modal?.id, guardando]);

  function abrirCrear() {
    setNombre("");
    setErrorModal("");

    setModal({
      tipo: "crear",
    });
  }

  function abrirEditar(submenu) {
    setNombre(submenu.titulo);
    setErrorModal("");

    setModal({
      tipo: "editar",
      id: submenu.id,
      titulo: submenu.titulo,
    });
  }

  function abrirEliminar(submenu) {
    setErrorModal("");

    setModal({
      tipo: "eliminar",
      id: submenu.id,
      titulo: submenu.titulo,
    });
  }

  function cerrarModal() {
    if (!guardando) {
      setModal(null);
    }
  }

  async function realizarOperacion(evento) {
    evento.preventDefault();

    if (!modal || guardando) return;

    const nombreLimpio = nombre.trim();

    if (
      modal.tipo !== "eliminar" &&
      (nombreLimpio.length < 2 || nombreLimpio.length > 160)
    ) {
      setErrorModal("El nombre debe contener entre 2 y 160 caracteres.");
      return;
    }

    if (modal.tipo === "eliminar" && Number(cantidades[modal.id] || 0) > 0) {
      setErrorModal("Primero debe eliminar las publicaciones de este submenú.");
      return;
    }

    setGuardando(true);
    setErrorModal("");
    setMensaje("");

    try {
      const { error: fallo } = await supabase.rpc(
        "brujula_gestionar_submenu_inicio",
        {
          p_accion: modal.tipo,
          p_submenu_id: modal.id ?? null,
          p_titulo: modal.tipo === "eliminar" ? null : nombreLimpio,
        },
      );

      if (fallo) {
        throw fallo;
      }

      const respuesta =
        modal.tipo === "crear"
          ? "El submenú se creó correctamente."
          : modal.tipo === "editar"
            ? "Los cambios se guardaron correctamente."
            : "El submenú se eliminó correctamente.";

      setModal(null);
      setMensaje(respuesta);

      window.dispatchEvent(new Event("brujula:inicio-actualizado"));

      setRevision((previo) => previo + 1);
    } catch (fallo) {
      console.error("No se pudo guardar el submenú:", fallo);

      setErrorModal(fallo?.message || "No fue posible realizar la operación.");
    } finally {
      setGuardando(false);
    }
  }

  if (estado === "cargando") {
    return (
      <main className="brj-inicio-page">
        <div className="brj-inicio-state" role="status">
          <LoaderCircle className="brj-inicio-spin" size={22} />

          <span>Cargando Inicio...</span>
        </div>
      </main>
    );
  }

  if (estado === "error") {
    return (
      <main className="brj-inicio-page">
        <div className="brj-inicio-state" role="alert">
          <Info size={24} />

          <h1>No fue posible abrir Inicio</h1>

          <p>{error}</p>

          <button type="button" onClick={() => setRevision((n) => n + 1)}>
            Intentar nuevamente
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="brj-inicio-page">
      <div className="brj-inicio-shell">
        <div className="brj-inicio-breadcrumb">
          <BookOpen size={15} aria-hidden="true" />

          <span>Contenido</span>

          <ChevronRight size={14} aria-hidden="true" />

          <strong>{titulo}</strong>
        </div>

        <header className="brj-inicio-heading">
          <div>
            <p className="brj-inicio-eyebrow">Contenido institucional</p>

            <h1>{titulo}</h1>

            <p className="brj-inicio-description">
              Organice los submenús y las publicaciones que estarán disponibles
              para los estudiantes de la UNI.
            </p>
          </div>

          <button
            className="brj-inicio-primary"
            type="button"
            onClick={abrirCrear}
          >
            <Plus size={18} />
            Nuevo submenú
          </button>
        </header>

        {mensaje && (
          <div className="brj-inicio-success" role="status">
            <CheckCircle2 size={18} />

            <span>{mensaje}</span>

            <button
              type="button"
              aria-label="Cerrar aviso"
              onClick={() => setMensaje("")}
            >
              <X size={16} />
            </button>
          </div>
        )}

        <section className="brj-inicio-panel" aria-label="Submenús de Inicio">
          <div className="brj-inicio-panel-heading">
            <div>
              <h2>Submenús</h2>

              <p>
                {submenus.length === 1
                  ? "1 submenú registrado"
                  : `${submenus.length} submenús registrados`}
              </p>
            </div>
          </div>

          {submenus.length === 0 ? (
            <div className="brj-inicio-empty">
              <FileText size={27} />

              <h3>Organice el contenido de Inicio</h3>

              <p>
                Cree su primer submenú para comenzar a incorporar publicaciones.
              </p>

              <button type="button" onClick={abrirCrear}>
                <Plus size={16} />
                Crear submenú
              </button>
            </div>
          ) : (
            <div className="brj-inicio-list">
              {submenus.map((submenu) => (
                <article className="brj-inicio-item" key={submenu.id}>
                  <div className="brj-inicio-item-info">
                    <h3>{submenu.titulo}</h3>

                    <p>
                      {Number(cantidades[submenu.id] || 0) === 1
                        ? "1 publicación"
                        : `${Number(
                            cantidades[submenu.id] || 0,
                          )} publicaciones`}
                    </p>
                  </div>

                  <div className="brj-inicio-actions">
                    <button
                      type="button"
                      className="brj-inicio-subtle"
                      onClick={() => abrirEditar(submenu)}
                      aria-label={`Editar ${submenu.titulo}`}
                    >
                      <Pencil size={15} />
                      Editar
                    </button>

                    <button
                      type="button"
                      className="brj-inicio-subtle brj-inicio-danger"
                      onClick={() => abrirEliminar(submenu)}
                      aria-label={`Eliminar ${submenu.titulo}`}
                    >
                      <Trash2 size={15} />
                      Eliminar
                    </button>

                    <Link
                      className="brj-inicio-enter"
                      href={`/item1?submenu=${submenu.id}`}
                    >
                      Publicaciones
                      <ArrowRight size={16} />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>

      {modal && (
        <div
          className="brj-inicio-overlay"
          onMouseDown={(evento) => {
            if (evento.target === evento.currentTarget) {
              cerrarModal();
            }
          }}
        >
          <section
            className="brj-inicio-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="brj-inicio-dialog-title"
          >
            <div className="brj-inicio-dialog-top">
              <div>
                <p className="brj-inicio-eyebrow">Inicio</p>

                <h2 id="brj-inicio-dialog-title">
                  {modal.tipo === "crear"
                    ? "Nuevo submenú"
                    : modal.tipo === "editar"
                      ? "Editar submenú"
                      : "Eliminar submenú"}
                </h2>
              </div>

              <button
                type="button"
                className="brj-inicio-close"
                onClick={cerrarModal}
                disabled={guardando}
                aria-label="Cerrar"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={realizarOperacion}>
              {modal.tipo === "eliminar" ? (
                <p className="brj-inicio-dialog-copy">
                  ¿Desea eliminar «{modal.titulo}»? Esta acción no se puede
                  deshacer. Para conservar la información, no se permite
                  eliminar un submenú que contenga publicaciones.
                </p>
              ) : (
                <div className="brj-inicio-field">
                  <label htmlFor="brj-inicio-nombre">Nombre del submenú</label>

                  <input
                    ref={campoRef}
                    id="brj-inicio-nombre"
                    value={nombre}
                    onChange={(evento) => setNombre(evento.target.value)}
                    placeholder="Escriba el nombre"
                    maxLength={160}
                    required
                    disabled={guardando}
                  />

                  <p>Este nombre se mostrará en el menú de Inicio.</p>
                </div>
              )}

              {errorModal && (
                <div className="brj-inicio-error" role="alert">
                  {errorModal}
                </div>
              )}

              <footer className="brj-inicio-dialog-actions">
                <button
                  type="button"
                  className="brj-inicio-cancel"
                  onClick={cerrarModal}
                  disabled={guardando}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className={
                    modal.tipo === "eliminar"
                      ? "brj-inicio-confirm-delete"
                      : "brj-inicio-primary"
                  }
                  disabled={guardando}
                >
                  {guardando ? (
                    <LoaderCircle size={16} className="brj-inicio-spin" />
                  ) : modal.tipo === "eliminar" ? (
                    <Trash2 size={16} />
                  ) : (
                    <CheckCircle2 size={16} />
                  )}

                  {guardando
                    ? "Guardando..."
                    : modal.tipo === "crear"
                      ? "Crear submenú"
                      : modal.tipo === "editar"
                        ? "Guardar cambios"
                        : "Eliminar submenú"}
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
