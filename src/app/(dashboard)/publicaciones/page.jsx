"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  Check,
  ChevronRight,
  Compass,
  GraduationCap,
  Landmark,
  LoaderCircle,
  Pencil,
  Eye,
  EyeOff,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import "./Publicaciones.css";
import "./PublicacionesAjustes.css";

const crearFormulario = () => ({
  nombre: "",
  alcance: "institucional",
  carreras: [],
  administradores: [],
});

const esBloqueOriginal = (bloque) =>
  ["universidad", "carrera"].includes(bloque.ambito);

const cantidad = (numero, singular, plural) =>
  `${numero} ${numero === 1 ? singular : plural}`;

export default function PublicacionesPage() {
  const [datos, setDatos] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [errorPagina, setErrorPagina] = useState("");
  const [mensaje, setMensaje] = useState("");

  const [modal, setModal] = useState(false);
  const [paso, setPaso] = useState(1);
  const [editando, setEditando] = useState(null);
  const [formulario, setFormulario] = useState(crearFormulario);

  const [busquedaCarrera, setBusquedaCarrera] = useState("");
  const [busquedaAdmin, setBusquedaAdmin] = useState("");
  const [errorFormulario, setErrorFormulario] = useState("");

  const [guardando, setGuardando] = useState(false);
  const [operandoId, setOperandoId] = useState(null);
  const [bloqueEliminar, setBloqueEliminar] = useState(null);
  const [bloqueCambiarEstado, setBloqueCambiarEstado] = useState(null);

  const nombreRef = useRef(null);
  const modalRef = useRef(null);
  const cierreRef = useRef(null);

  const cargar = useCallback(async () => {
    setCargando(true);
    setErrorPagina("");

    try {
      const { data: usuario, error: errorUsuario } =
        await supabase.auth.getUser();

      if (errorUsuario || !usuario?.user) {
        throw new Error("Su sesión ha finalizado. Inicie sesión nuevamente.");
      }

      const { data, error } = await supabase.rpc(
        "brujula_consultar_gestion_bloques",
      );

      if (error) throw error;

      if (!data || !["admin_general", "admin_carrera"].includes(data.rol)) {
        throw new Error("No tiene autorización para consultar esta sección.");
      }

      setDatos({
        rol: data.rol,
        bloques: Array.isArray(data.bloques) ? data.bloques : [],
        carreras: Array.isArray(data.carreras) ? data.carreras : [],
        administradores: Array.isArray(data.administradores)
          ? data.administradores
          : [],
      });
    } catch (error) {
      console.error("Error consultando bloques:", error);
      setErrorPagina(error?.message || "No fue posible consultar los bloques.");
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  const esGeneral = datos?.rol === "admin_general";
  const bloques = datos?.bloques ?? [];
  const carreras = datos?.carreras ?? [];
  const administradores = datos?.administradores ?? [];

  const nuevosBloques = useMemo(
    () => bloques.filter((bloque) => !esBloqueOriginal(bloque)),
    [bloques],
  );

  const administradoresElegibles = useMemo(
    () =>
      administradores.filter((admin) =>
        (admin.carrera_ids ?? []).some((id) =>
          formulario.carreras.includes(id),
        ),
      ),
    [administradores, formulario.carreras],
  );

  const carrerasFiltradas = useMemo(() => {
    const termino = busquedaCarrera.trim().toLocaleLowerCase("es");

    return carreras.filter((carrera) =>
      carrera.nombre.toLocaleLowerCase("es").includes(termino),
    );
  }, [carreras, busquedaCarrera]);

  const administradoresFiltrados = useMemo(() => {
    const termino = busquedaAdmin.trim().toLocaleLowerCase("es");

    return administradoresElegibles.filter((admin) =>
      (admin.nombre || "").toLocaleLowerCase("es").includes(termino),
    );
  }, [administradoresElegibles, busquedaAdmin]);

  const carrerasSinResponsable =
    formulario.alcance === "carreras"
      ? formulario.carreras.filter(
          (carreraId) =>
            !administradoresElegibles.some(
              (admin) =>
                formulario.administradores.includes(admin.id) &&
                (admin.carrera_ids ?? []).includes(carreraId),
            ),
        )
      : [];

  const coberturaCompleta =
    formulario.alcance === "institucional" ||
    carrerasSinResponsable.length === 0;

  function abrirNuevo() {
    setEditando(null);
    setFormulario(crearFormulario());
    setPaso(1);
    setBusquedaCarrera("");
    setBusquedaAdmin("");
    setErrorFormulario("");
    setModal(true);
  }

  function abrirEdicion(bloque) {
    if (esBloqueOriginal(bloque) || bloque.activo) return;

    setEditando(bloque);
    setFormulario({
      nombre: bloque.titulo ?? "",
      alcance: bloque.alcance ?? "institucional",
      carreras: Array.isArray(bloque.carrera_ids)
        ? [...bloque.carrera_ids]
        : [],
      administradores: Array.isArray(bloque.admin_ids)
        ? [...bloque.admin_ids]
        : [],
    });

    setPaso(1);
    setBusquedaCarrera("");
    setBusquedaAdmin("");
    setErrorFormulario("");
    setModal(true);
  }

  function cerrarModal() {
    if (guardando) return;
    setModal(false);
    setErrorFormulario("");
  }

  useEffect(() => {
    if (!modal) return;

    const anterior = document.activeElement;
    const overflowAnterior = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    if (paso === 1) {
      nombreRef.current?.focus();
    } else {
      cierreRef.current?.focus();
    }

    function teclado(evento) {
      if (evento.key === "Escape" && !guardando) {
        setModal(false);
        setErrorFormulario("");
      }

      if (evento.key !== "Tab" || !modalRef.current) return;

      const controles = [
        ...modalRef.current.querySelectorAll(
          "button:not([disabled]), input:not([disabled])",
        ),
      ].filter((control) => control.getClientRects().length > 0);

      if (!controles.length) return;

      const primero = controles[0];
      const ultimo = controles[controles.length - 1];

      if (evento.shiftKey && document.activeElement === primero) {
        evento.preventDefault();
        ultimo.focus();
      } else if (!evento.shiftKey && document.activeElement === ultimo) {
        evento.preventDefault();
        primero.focus();
      }
    }

    document.addEventListener("keydown", teclado);

    return () => {
      document.body.style.overflow = overflowAnterior;
      document.removeEventListener("keydown", teclado);
      anterior?.focus?.();
    };
  }, [modal, paso, guardando]);

  function cambiarAlcance(alcance) {
    setFormulario((actual) => ({
      ...actual,
      alcance,
      carreras: [],
      administradores: [],
    }));

    setBusquedaCarrera("");
    setBusquedaAdmin("");
    setErrorFormulario("");
  }

  function alternarCarrera(id) {
    setFormulario((actual) => {
      const nuevasCarreras = actual.carreras.includes(id)
        ? actual.carreras.filter((carreraId) => carreraId !== id)
        : [...actual.carreras, id];

      const nuevosAdministradores = actual.administradores.filter((adminId) => {
        const admin = administradores.find(
          (registro) => registro.id === adminId,
        );

        return (admin?.carrera_ids ?? []).some((carreraId) =>
          nuevasCarreras.includes(carreraId),
        );
      });

      return {
        ...actual,
        carreras: nuevasCarreras,
        administradores: nuevosAdministradores,
      };
    });

    setErrorFormulario("");
  }

  function alternarAdministrador(id) {
    setFormulario((actual) => ({
      ...actual,
      administradores: actual.administradores.includes(id)
        ? actual.administradores.filter((adminId) => adminId !== id)
        : [...actual.administradores, id],
    }));

    setErrorFormulario("");
  }

  function siguiente() {
    setErrorFormulario("");

    if (paso === 1) {
      const nombre = formulario.nombre.trim();

      if (nombre.length < 2 || nombre.length > 100) {
        setErrorFormulario("El nombre debe contener entre 2 y 100 caracteres.");
        return;
      }

      const duplicado = bloques.some(
        (bloque) =>
          bloque.id !== editando?.id &&
          bloque.titulo.trim().toLocaleLowerCase("es") ===
            nombre.toLocaleLowerCase("es"),
      );

      if (duplicado) {
        setErrorFormulario("Ya existe un bloque con ese nombre.");
        return;
      }
    }

    if (
      paso === 2 &&
      formulario.alcance === "carreras" &&
      formulario.carreras.length === 0
    ) {
      setErrorFormulario("Seleccione al menos una carrera destinataria.");
      return;
    }

    setPaso((actual) => Math.min(3, actual + 1));
  }

  async function guardar() {
    if (guardando || !esGeneral) return;

    setErrorFormulario("");

    if (
      formulario.nombre.trim().length < 2 ||
      formulario.nombre.trim().length > 100
    ) {
      setErrorFormulario("Ingrese un nombre válido para el bloque.");
      setPaso(1);
      return;
    }

    if (formulario.alcance === "carreras") {
      if (formulario.carreras.length === 0) {
        setErrorFormulario("Seleccione al menos una carrera.");
        setPaso(2);
        return;
      }

      if (formulario.administradores.length === 0 || !coberturaCompleta) {
        setErrorFormulario(
          "Cada carrera destinataria debe contar con al menos un administrador responsable autorizado.",
        );
        return;
      }
    }

    setGuardando(true);

    try {
      const parametros = {
        p_nombre: formulario.nombre.trim(),
        p_alcance: formulario.alcance,
        p_carrera_ids:
          formulario.alcance === "carreras" ? formulario.carreras : [],
        p_admin_ids:
          formulario.alcance === "carreras" ? formulario.administradores : [],
      };

      const esEdicion = Boolean(editando);

      const { error } = esEdicion
        ? await supabase.rpc("brujula_editar_bloque", {
            p_bloque_id: editando.id,
            ...parametros,
          })
        : await supabase.rpc("brujula_crear_bloque", parametros);

      if (error) throw error;

      setModal(false);
      setEditando(null);

      setMensaje(
        esEdicion
          ? "Los cambios del bloque se guardaron correctamente."
          : "El bloque se creó correctamente.",
      );

      await cargar();

      window.dispatchEvent(new Event("brujula:publicaciones-actualizadas"));
    } catch (error) {
      console.error("Error guardando bloque:", error);
      setErrorFormulario(error?.message || "No fue posible guardar el bloque.");
    } finally {
      setGuardando(false);
    }
  }

  async function mover(bloque, direccion) {
    if (operandoId !== null) return;

    setOperandoId(bloque.id);
    setErrorPagina("");

    try {
      const { error } = await supabase.rpc("brujula_mover_bloque", {
        p_bloque_id: bloque.id,
        p_direccion: direccion,
      });

      if (error) throw error;

      await cargar();

      window.dispatchEvent(new Event("brujula:publicaciones-actualizadas"));
    } catch (error) {
      setErrorPagina(error?.message || "No fue posible cambiar el orden.");
    } finally {
      setOperandoId(null);
    }
  }

  async function eliminar() {
    if (
      !bloqueEliminar ||
      bloqueEliminar.activo ||
      !esGeneral ||
      operandoId !== null
    )
      return;

    const bloque = bloqueEliminar;

    setOperandoId(bloque.id);
    setErrorPagina("");

    try {
      const { error } = await supabase.rpc("brujula_eliminar_bloque", {
        p_bloque_id: bloque.id,
      });

      if (error) throw error;

      setBloqueEliminar(null);
      setMensaje("El bloque se eliminó correctamente.");

      await cargar();

      window.dispatchEvent(new Event("brujula:publicaciones-actualizadas"));
    } catch (error) {
      setErrorPagina(error?.message || "No fue posible eliminar el bloque.");
      setBloqueEliminar(null);
    } finally {
      setOperandoId(null);
    }
  }

  async function cambiarEstado() {
    if (!bloqueCambiarEstado || operandoId !== null || !esGeneral) return;

    const bloque = bloqueCambiarEstado;
    const siguienteEstado = !bloque.activo;
    setOperandoId(bloque.id);
    setErrorPagina("");

    try {
      const { error } = await supabase.rpc("brujula_cambiar_estado_bloque", {
        p_bloque_id: bloque.id,
        p_activo: siguienteEstado,
      });
      if (error) throw error;

      setBloqueCambiarEstado(null);
      setMensaje(
        siguienteEstado
          ? `«${bloque.titulo}» ya está disponible.`
          : `«${bloque.titulo}» dejó de estar disponible.`,
      );
      await cargar();
      window.dispatchEvent(new Event("brujula:publicaciones-actualizadas"));
    } catch (error) {
      console.error("Error cambiando disponibilidad del bloque:", error);
      setErrorPagina(
        error?.message || "No fue posible actualizar la disponibilidad.",
      );
      setBloqueCambiarEstado(null);
    } finally {
      setOperandoId(null);
    }
  }

  if (cargando && !datos) {
    return (
      <main className="bp-page">
        <div className="bp-state" role="status">
          <LoaderCircle className="bp-spin" size={22} />
          Consultando Publicaciones...
        </div>
      </main>
    );
  }

  return (
    <main className="bp-page">
      <div className="bp-shell">
        <div className="bp-breadcrumb">
          <BookOpen size={15} aria-hidden="true" />
          <span>Contenido</span>
          <ChevronRight size={14} aria-hidden="true" />
          <strong>Publicaciones</strong>
        </div>

        <header className="bp-heading">
          <div className="bp-heading-content">
            <p className="bp-eyebrow">CONTENIDO INSTITUCIONAL Y POR CARRERA</p>

            <h1>Publicaciones</h1>

            <p className="bp-description">
              Organice los bloques y las secciones de contenido disponibles para
              los estudiantes de la UNI.
            </p>
          </div>

          {esGeneral && (
            <button type="button" className="bp-primary" onClick={abrirNuevo}>
              <Plus size={18} />
              Nuevo bloque
            </button>
          )}
        </header>

        {errorPagina && (
          <div className="bp-error" role="alert">
            <span>{errorPagina}</span>
            <button
              type="button"
              onClick={() => setErrorPagina("")}
              aria-label="Cerrar aviso"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {mensaje && (
          <div className="bp-success" role="status">
            <Check size={18} />
            <span>{mensaje}</span>
            <button
              type="button"
              onClick={() => setMensaje("")}
              aria-label="Cerrar aviso"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {datos && (
          <section className="bp-panel" aria-label="Bloques de publicaciones">
            <div className="bp-panel-heading">
              <div>
                <h2>Bloques de publicaciones</h2>
                <p>
                  {cantidad(
                    bloques.length,
                    "bloque registrado",
                    "bloques registrados",
                  )}
                </p>
              </div>
            </div>

            {bloques.length === 0 ? (
              <div className="bp-empty">
                <BookOpen size={28} aria-hidden="true" />
                <h3>No hay bloques disponibles</h3>
                <p>Los bloques aparecerán aquí cuando estén disponibles.</p>
              </div>
            ) : (
              <div className="bp-list">
                {bloques.map((bloque) => {
                  const original = esBloqueOriginal(bloque);
                  const Icono =
                    bloque.ambito === "universidad"
                      ? Landmark
                      : bloque.ambito === "carrera"
                        ? GraduationCap
                        : Compass;

                  const totalMenus = Number(bloque.total_menus ?? 0);

                  const posicionNuevo = nuevosBloques.findIndex(
                    (registro) => registro.id === bloque.id,
                  );

                  return (
                    <article className="bp-block" key={bloque.id}>
                      <div className="bp-block-icon">
                        <Icono size={21} strokeWidth={1.7} aria-hidden="true" />
                      </div>

                      <div className="bp-block-content">
                        <div className="bp-block-title">
                          <h3>{bloque.titulo}</h3>

                          {!bloque.activo && (
                            <span className="bp-status">No disponible</span>
                          )}
                        </div>

                        <p>
                          {bloque.alcance === "institucional"
                            ? "Todos los estudiantes"
                            : original
                              ? "Contenido por carreras"
                              : cantidad(
                                  (bloque.carrera_ids ?? []).length,
                                  "carrera destinataria",
                                  "carreras destinatarias",
                                )}
                        </p>

                        <p className="bp-block-count">
                          {cantidad(totalMenus, "menú", "menús")}
                        </p>
                      </div>

                      <div className="bp-actions">
                        {/* Acceso de los bloques originales */}

                        {esGeneral && original && (
                          <Link className="bp-manage" href="/menus">
                            Gestionar menús
                            <ArrowRight size={16} />
                          </Link>
                        )}

                        {/* Gestión de bloques nuevos */}

                        {esGeneral && !original && (
                          <>
                            <Link
                              className="bp-manage"
                              href={`/publicaciones/gestionar?bloque=${bloque.id}`}
                            >
                              Gestionar menús
                              <ArrowRight size={16} aria-hidden="true" />
                            </Link>

                            <button
                              type="button"
                              className="bp-action-icon"
                              onClick={() => mover(bloque, -1)}
                              disabled={
                                operandoId !== null || posicionNuevo <= 0
                              }
                              aria-label={`Subir ${bloque.titulo}`}
                              title="Subir bloque"
                            >
                              <ArrowUp size={16} />
                            </button>

                            <button
                              type="button"
                              className="bp-action-icon"
                              onClick={() => mover(bloque, 1)}
                              disabled={
                                operandoId !== null ||
                                posicionNuevo >= nuevosBloques.length - 1
                              }
                              aria-label={`Bajar ${bloque.titulo}`}
                              title="Bajar bloque"
                            >
                              <ArrowDown size={16} />
                            </button>

                            <button
                              type="button"
                              className="bp-action-text"
                              onClick={() => setBloqueCambiarEstado(bloque)}
                              disabled={operandoId !== null}
                              title={
                                bloque.activo
                                  ? "Deshabilitar bloque"
                                  : "Habilitar bloque"
                              }
                            >
                              {bloque.activo ? (
                                <EyeOff size={16} />
                              ) : (
                                <Eye size={16} />
                              )}
                              {bloque.activo ? "Deshabilitar" : "Habilitar"}
                            </button>

                            <button
                              type="button"
                              className="bp-action-text"
                              onClick={() => abrirEdicion(bloque)}
                              disabled={bloque.activo || operandoId !== null}
                            >
                              <Pencil size={16} />
                              Editar
                            </button>

                            <button
                              type="button"
                              className="bp-action-text bp-action-danger"
                              onClick={() => setBloqueEliminar(bloque)}
                              disabled={bloque.activo || operandoId !== null}
                              title={
                                bloque.activo
                                  ? "Deshabilite el bloque antes de eliminarlo"
                                  : "Eliminar bloque"
                              }
                            >
                              <Trash2 size={16} />
                              Eliminar
                            </button>
                          </>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </div>

      {/* FORMULARIO DE TRES ETAPAS */}

      {modal && (
        <div
          className="bp-overlay"
          onMouseDown={(evento) => {
            if (evento.target === evento.currentTarget && !guardando) {
              cerrarModal();
            }
          }}
        >
          <section
            ref={modalRef}
            className="bp-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="bp-dialog-title"
          >
            <header className="bp-dialog-header">
              <div>
                <p className="bp-eyebrow">GESTIÓN DE PUBLICACIONES</p>

                <h2 id="bp-dialog-title">
                  {editando ? "Editar bloque" : "Nuevo bloque"}
                </h2>

                <p>
                  {editando
                    ? "Actualice su configuración y sus responsables."
                    : "Configure el bloque que desea incorporar."}
                </p>
              </div>

              <button
                ref={cierreRef}
                type="button"
                className="bp-icon-button"
                onClick={cerrarModal}
                disabled={guardando}
                aria-label="Cerrar ventana"
              >
                <X size={19} />
              </button>
            </header>

            <div className="bp-steps" aria-label={`Paso ${paso} de 3`}>
              {["Información", "Destinatarios", "Responsables"].map(
                (titulo, indice) => {
                  const numero = indice + 1;

                  return (
                    <div
                      key={titulo}
                      className={`bp-step ${
                        numero === paso
                          ? "is-active"
                          : numero < paso
                            ? "is-complete"
                            : ""
                      }`}
                      aria-current={numero === paso ? "step" : undefined}
                    >
                      <span className="bp-step-number">
                        {numero < paso ? <Check size={14} /> : numero}
                      </span>

                      <span>{titulo}</span>
                    </div>
                  );
                },
              )}
            </div>

            <div className="bp-dialog-body">
              {/* ETAPA 1: INFORMACIÓN */}

              {paso === 1 && (
                <div className="bp-field">
                  <h3>Información del bloque</h3>

                  <p>
                    Establezca el nombre que identificará este bloque en
                    Publicaciones.
                  </p>

                  <label htmlFor="bp-nombre">Nombre del bloque</label>

                  <input
                    ref={nombreRef}
                    id="bp-nombre"
                    value={formulario.nombre}
                    maxLength={100}
                    placeholder="Ej. Mi proyecto de vida"
                    disabled={guardando}
                    onChange={(evento) => {
                      setFormulario((actual) => ({
                        ...actual,
                        nombre: evento.target.value,
                      }));
                      setErrorFormulario("");
                    }}
                  />

                  <span className="bp-field-help">
                    Utilice un nombre claro que permita identificar su
                    contenido.
                  </span>
                </div>
              )}

              {/* ETAPA 2: DESTINATARIOS */}

              {paso === 2 && (
                <div className="bp-field">
                  <h3>Destinatarios</h3>

                  <p>
                    Seleccione a qué estudiantes estarán dirigidas las
                    publicaciones del bloque.
                  </p>

                  <div className="bp-choices">
                    <label
                      className={`bp-choice ${
                        formulario.alcance === "institucional"
                          ? "is-selected"
                          : ""
                      }`}
                    >
                      <input
                        type="radio"
                        name="alcance"
                        checked={formulario.alcance === "institucional"}
                        onChange={() => cambiarAlcance("institucional")}
                      />

                      <span>
                        <strong>Todos los estudiantes</strong>
                        <small>
                          Información institucional para toda la UNI.
                        </small>
                      </span>
                    </label>

                    <label
                      className={`bp-choice ${
                        formulario.alcance === "carreras" ? "is-selected" : ""
                      }`}
                    >
                      <input
                        type="radio"
                        name="alcance"
                        checked={formulario.alcance === "carreras"}
                        onChange={() => cambiarAlcance("carreras")}
                      />

                      <span>
                        <strong>Carreras seleccionadas</strong>
                        <small>
                          Información dirigida a las carreras que determine.
                        </small>
                      </span>
                    </label>
                  </div>

                  {formulario.alcance === "carreras" && (
                    <div className="bp-selection">
                      <div className="bp-selection-heading">
                        <h4>Seleccionar carreras</h4>
                        <span>
                          {cantidad(
                            formulario.carreras.length,
                            "seleccionada",
                            "seleccionadas",
                          )}
                        </span>
                      </div>

                      <div className="bp-search">
                        <Search size={17} aria-hidden="true" />
                        <input
                          type="search"
                          value={busquedaCarrera}
                          placeholder="Buscar carrera"
                          onChange={(evento) =>
                            setBusquedaCarrera(evento.target.value)
                          }
                          aria-label="Buscar carrera"
                        />
                      </div>

                      <div className="bp-options">
                        {carrerasFiltradas.length === 0 ? (
                          <p className="bp-no-results">
                            No se encontraron carreras.
                          </p>
                        ) : (
                          carrerasFiltradas.map((carrera) => (
                            <label className="bp-option" key={carrera.id}>
                              <input
                                type="checkbox"
                                checked={formulario.carreras.includes(
                                  carrera.id,
                                )}
                                onChange={() => alternarCarrera(carrera.id)}
                              />
                              <span>{carrera.nombre}</span>
                            </label>
                          ))
                        )}
                      </div>

                      <p className="bp-count">
                        {cantidad(
                          formulario.carreras.length,
                          "carrera seleccionada",
                          "carreras seleccionadas",
                        )}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* ETAPA 3: RESPONSABLES */}

              {paso === 3 && (
                <div className="bp-field">
                  <h3>Administradores responsables</h3>

                  {formulario.alcance === "institucional" ? (
                    <div className="bp-info">
                      <ShieldCheck size={22} aria-hidden="true" />

                      <div>
                        <strong>Administrador general</strong>
                        <p>
                          El contenido institucional será administrado por el
                          administrador general.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <>
                      <p>
                        Seleccione los administradores responsables de las
                        carreras destinatarias.
                      </p>

                      <div className="bp-search">
                        <Search size={17} aria-hidden="true" />
                        <input
                          type="search"
                          value={busquedaAdmin}
                          placeholder="Buscar administrador"
                          onChange={(evento) =>
                            setBusquedaAdmin(evento.target.value)
                          }
                          aria-label="Buscar administrador"
                        />
                      </div>

                      <div className="bp-options">
                        {administradoresFiltrados.length === 0 ? (
                          <p className="bp-no-results">
                            No se encontraron administradores disponibles.
                          </p>
                        ) : (
                          administradoresFiltrados.map((admin) => {
                            const coincidencias = (
                              admin.carrera_ids ?? []
                            ).filter((id) =>
                              formulario.carreras.includes(id),
                            ).length;

                            return (
                              <label key={admin.id} className="bp-option">
                                <input
                                  type="checkbox"
                                  checked={formulario.administradores.includes(
                                    admin.id,
                                  )}
                                  onChange={() =>
                                    alternarAdministrador(admin.id)
                                  }
                                />

                                <span className="bp-option-content">
                                  <strong>
                                    {admin.nombre ||
                                      `Administrador ${admin.id}`}
                                  </strong>

                                  <small>
                                    {cantidad(
                                      coincidencias,
                                      "carrera coincidente",
                                      "carreras coincidentes",
                                    )}
                                  </small>
                                </span>
                              </label>
                            );
                          })
                        )}
                      </div>

                      <p className="bp-count">
                        {cantidad(
                          formulario.administradores.length,
                          "administrador seleccionado",
                          "administradores seleccionados",
                        )}
                      </p>

                      {carrerasSinResponsable.length > 0 && (
                        <div className="bp-advice">
                          <strong>Asignaciones pendientes</strong>
                          <p>
                            {cantidad(
                              carrerasSinResponsable.length,
                              "carrera aún necesita",
                              "carreras aún necesitan",
                            )}{" "}
                            un administrador responsable.
                          </p>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}

              {errorFormulario && (
                <div className="bp-form-error" role="alert">
                  {errorFormulario}
                </div>
              )}
            </div>

            <footer className="bp-dialog-footer">
              <button
                type="button"
                className="bp-secondary"
                disabled={guardando}
                onClick={() => {
                  if (paso === 1) {
                    cerrarModal();
                  } else {
                    setPaso(paso - 1);
                    setErrorFormulario("");
                  }
                }}
              >
                {paso === 1 ? (
                  "Cancelar"
                ) : (
                  <>
                    <ArrowLeft size={16} />
                    Anterior
                  </>
                )}
              </button>

              {paso < 3 ? (
                <button
                  type="button"
                  className="bp-primary"
                  onClick={siguiente}
                >
                  Siguiente
                  <ChevronRight size={17} />
                </button>
              ) : (
                <button
                  type="button"
                  className="bp-primary"
                  disabled={
                    guardando ||
                    (formulario.alcance === "carreras" && !coberturaCompleta)
                  }
                  onClick={guardar}
                >
                  {guardando ? (
                    <LoaderCircle size={17} className="bp-spin" />
                  ) : (
                    <Check size={17} />
                  )}

                  {guardando
                    ? "Guardando..."
                    : editando
                      ? "Guardar cambios"
                      : "Crear bloque"}
                </button>
              )}
            </footer>
          </section>
        </div>
      )}

      {/* CONFIRMACIÓN DE DISPONIBILIDAD */}
      {bloqueCambiarEstado && (
        <div className="bp-overlay">
          <section
            className="bp-confirm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="bp-estado-title"
          >
            <div className="bp-confirm-icon">
              {bloqueCambiarEstado.activo ? (
                <EyeOff size={22} />
              ) : (
                <Eye size={22} />
              )}
            </div>
            <h2 id="bp-estado-title">
              {bloqueCambiarEstado.activo
                ? "Deshabilitar bloque"
                : "Habilitar bloque"}
            </h2>
            <p>
              {bloqueCambiarEstado.activo
                ? `¿Desea deshabilitar «${bloqueCambiarEstado.titulo}»? Dejará de aparecer en las secciones disponibles.`
                : `¿Desea habilitar «${bloqueCambiarEstado.titulo}»? Los administradores autorizados podrán acceder a sus contenidos.`}
            </p>
            <div className="bp-confirm-actions">
              <button
                type="button"
                className="bp-secondary"
                disabled={operandoId !== null}
                onClick={() => setBloqueCambiarEstado(null)}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="bp-primary"
                disabled={operandoId !== null}
                onClick={cambiarEstado}
              >
                {operandoId !== null ? (
                  <LoaderCircle size={16} className="bp-spin" />
                ) : bloqueCambiarEstado.activo ? (
                  <EyeOff size={16} />
                ) : (
                  <Eye size={16} />
                )}
                {bloqueCambiarEstado.activo ? "Deshabilitar" : "Habilitar"}
              </button>
            </div>
          </section>
        </div>
      )}

      {/* CONFIRMACIÓN DE ELIMINACIÓN */}

      {bloqueEliminar && (
        <div className="bp-overlay">
          <section
            className="bp-confirm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="bp-confirm-title"
          >
            <div className="bp-confirm-icon">
              <Trash2 size={22} />
            </div>

            <h2 id="bp-confirm-title">Eliminar bloque</h2>

            <p>
              ¿Desea eliminar «{bloqueEliminar.titulo}»? También se eliminarán
              definitivamente sus menús, submenús y publicaciones. Esta acción
              no se puede deshacer.
            </p>

            <div className="bp-confirm-actions">
              <button
                type="button"
                className="bp-secondary"
                disabled={operandoId !== null}
                onClick={() => setBloqueEliminar(null)}
              >
                Cancelar
              </button>

              <button
                type="button"
                className="bp-confirm-delete"
                disabled={operandoId !== null}
                onClick={eliminar}
              >
                {operandoId !== null ? (
                  <LoaderCircle size={16} className="bp-spin" />
                ) : (
                  <Trash2 size={16} />
                )}
                Eliminar bloque
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
