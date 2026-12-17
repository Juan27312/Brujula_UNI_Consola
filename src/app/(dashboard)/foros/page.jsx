"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import { supabase } from "@/lib/supabaseClient";

import {
  Landmark,
  GraduationCap,
  MessageSquare,
  MessagesSquare,
  Plus,
  Search,
  Pencil,
  Trash2,
  ArrowRight,
  ArrowLeft,
  RefreshCw,
  ShieldCheck,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  CheckCircle2,
  Loader2,
  UserRound,
} from "lucide-react";

import "./foros.css";

const TEMAS_POR_PAGINA = 6;
const MENSAJES_POR_PAGINA = 30;

// =====================================================
// UTILIDADES
// =====================================================

function formatearFecha(fecha, incluirHora = false) {
  if (!fecha) return "Sin fecha registrada";

  const texto = String(fecha).trim();

  if (!texto) return "Sin fecha registrada";

  // Supabase almacena las fechas de los foros
  // en UTC, sin indicador de zona horaria.
  const tieneZonaHoraria = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(texto);

  const fechaIso = tieneZonaHoraria ? texto : `${texto}Z`;

  const valor = new Date(fechaIso);

  if (Number.isNaN(valor.getTime())) {
    return "Sin fecha registrada";
  }

  // Mostrar siempre la fecha y hora correspondiente
  // a Perú, independientemente de la configuración
  // regional del navegador.
  return valor.toLocaleString("es-PE", {
    timeZone: "America/Lima",
    day: "numeric",
    month: "long",
    year: "numeric",
    ...(incluirHora
      ? {
          hour: "2-digit",
          minute: "2-digit",
        }
      : {}),
  });
}

function obtenerTotalParticipaciones(tema) {
  return Number(tema?.mensaje_foro?.[0]?.count ?? 0);
}

// =====================================================
// PAGINACIÓN
// =====================================================

function Paginacion({ pagina, total, cantidad, onChange }) {
  const totalPaginas = Math.max(1, Math.ceil(total / cantidad));

  if (totalPaginas <= 1) return null;

  return (
    <div className="gf-paginacion">
      <span>
        Mostrando {Math.min(pagina * cantidad + 1, total)}
        {" – "}
        {Math.min((pagina + 1) * cantidad, total)}
        {" de "}
        {total}
      </span>

      <div className="gf-paginacion-controles">
        <button
          type="button"
          className="gf-icon-button"
          disabled={pagina === 0}
          onClick={() => onChange(pagina - 1)}
          aria-label="Página anterior"
        >
          <ChevronLeft size={19} />
        </button>

        <span>
          {pagina + 1} / {totalPaginas}
        </span>

        <button
          type="button"
          className="gf-icon-button"
          disabled={pagina >= totalPaginas - 1}
          onClick={() => onChange(pagina + 1)}
          aria-label="Página siguiente"
        >
          <ChevronRight size={19} />
        </button>
      </div>
    </div>
  );
}

// =====================================================
// ESTADOS DE CARGA, ERROR Y VACÍO
// =====================================================

function Estado({
  icono: Icono = MessageSquare,
  titulo,
  descripcion,
  cargando = false,
  accion,
}) {
  return (
    <div className="gf-estado">
      <div className="gf-estado-icono">
        <Icono size={28} className={cargando ? "gf-girando" : ""} />
      </div>

      <h3>{titulo}</h3>

      {descripcion && <p>{descripcion}</p>}

      {accion}
    </div>
  );
}

// =====================================================
// DETALLE DE PARTICIPACIONES
// =====================================================

function DetalleForo({ tema, onVolver, onCambio, onAviso }) {
  const [mensajes, setMensajes] = useState([]);
  const [pagina, setPagina] = useState(0);
  const [total, setTotal] = useState(0);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const [eliminando, setEliminando] = useState(null);

  // =====================================================
  // CONSULTAR PARTICIPACIONES BAJO DEMANDA
  // =====================================================

  useEffect(() => {
    let vigente = true;

    const consultar = async () => {
      setCargando(true);
      setError("");

      try {
        const desde = pagina * MENSAJES_POR_PAGINA;
        const hasta = desde + MENSAJES_POR_PAGINA - 1;

        const {
          data,
          error: errorMensajes,
          count,
        } = await supabase
          .from("mensaje_foro")
          .select("id, contenido, fecha, user_id", { count: "exact" })
          .eq("tema_id", tema.id)
          .order("fecha", { ascending: true })
          .order("id", { ascending: true })
          .range(desde, hasta);

        if (!vigente) return;

        if (errorMensajes) throw errorMensajes;

        const cantidad = count ?? 0;

        const ultimaPagina = Math.max(
          0,
          Math.ceil(cantidad / MENSAJES_POR_PAGINA) - 1,
        );

        if (pagina > ultimaPagina) {
          setPagina(ultimaPagina);
          return;
        }

        const registros = data ?? [];

        if (registros.length === 0) {
          setMensajes([]);
          setTotal(cantidad);
          return;
        }

        const idsAutores = [
          ...new Set(
            registros
              .map((mensaje) => mensaje.user_id)
              .filter((id) => id != null),
          ),
        ];

        let autores = [];

        if (idsAutores.length > 0) {
          const { data: datosAutores, error: errorAutores } = await supabase
            .rpc("brujula_autores_foro")
            .in("id", idsAutores);

          if (errorAutores) throw errorAutores;

          autores = datosAutores ?? [];
        }

        if (!vigente) return;

        const autoresPorId = new Map(
          autores.map((autor) => [String(autor.id), autor]),
        );

        setMensajes(
          registros.map((mensaje) => ({
            ...mensaje,
            autor: autoresPorId.get(String(mensaje.user_id)) ?? null,
          })),
        );

        setTotal(cantidad);
      } catch (err) {
        if (!vigente) return;

        console.error("Error al consultar participaciones:", err);

        setMensajes([]);
        setTotal(0);

        setError("No fue posible consultar las participaciones.");
      } finally {
        if (vigente) {
          setCargando(false);
        }
      }
    };

    consultar();

    return () => {
      vigente = false;
    };
  }, [tema.id, pagina, revision]);

  // =====================================================
  // ELIMINAR PARTICIPACIÓN
  // =====================================================

  const eliminarParticipacion = async (mensaje) => {
    if (eliminando !== null) return;

    const confirmar = window.confirm(
      "¿Desea eliminar esta participación? " +
        "También se eliminarán sus respuestas vinculadas, " +
        "si las hubiera. Esta acción no se puede deshacer.",
    );

    if (!confirmar) return;

    setEliminando(mensaje.id);

    try {
      const { data, error: errorEliminar } = await supabase
        .from("mensaje_foro")
        .delete()
        .eq("id", mensaje.id)
        .eq("tema_id", tema.id)
        .select("id");

      if (errorEliminar) throw errorEliminar;

      if (!data?.length) {
        throw new Error("No se eliminó ninguna participación.");
      }

      onAviso("La participación fue eliminada correctamente.");

      setRevision((prev) => prev + 1);

      onCambio();
    } catch (err) {
      console.error("Error al eliminar participación:", err);

      onAviso("No fue posible eliminar la participación.", "error");
    } finally {
      setEliminando(null);
    }
  };

  return (
    <section className="gf-detalle">
      <div className="gf-detalle-navegacion">
        <button
          type="button"
          className="gf-button gf-button-secundario"
          onClick={onVolver}
          disabled={eliminando !== null}
        >
          <ArrowLeft size={17} />
          Volver a los temas
        </button>

        <button
          type="button"
          className="gf-icon-button"
          onClick={() => setRevision((prev) => prev + 1)}
          disabled={cargando || eliminando !== null}
          aria-label="Actualizar participaciones"
          title="Actualizar participaciones"
        >
          <RefreshCw size={18} className={cargando ? "gf-girando" : ""} />
        </button>
      </div>

      <article className="gf-detalle-tema">
        <div className="gf-detalle-etiqueta">
          <MessagesSquare size={17} />
          Tema de conversación
        </div>

        <h2>{tema.titulo}</h2>

        <div className="gf-fecha">
          <CalendarDays size={15} />
          {formatearFecha(tema.fecha)}
        </div>

        <div className="gf-orientaciones">
          <h3>Orientaciones para participar</h3>

          <div className="gf-markdown">
            <ReactMarkdown>{tema.descripcion ?? ""}</ReactMarkdown>
          </div>
        </div>
      </article>

      <div className="gf-participaciones-cabecera">
        <div>
          <h2>Participaciones</h2>
          <p>Consulta y modera las intervenciones de los estudiantes.</p>
        </div>

        {!cargando && !error && (
          <span className="gf-contador">
            {total} {total === 1 ? "participación" : "participaciones"}
          </span>
        )}
      </div>

      {cargando ? (
        <Estado icono={Loader2} titulo="Cargando participaciones" cargando />
      ) : error ? (
        <Estado
          icono={AlertCircle}
          titulo="No se pudieron cargar los mensajes"
          descripcion={error}
          accion={
            <button
              type="button"
              className="gf-button gf-button-secundario"
              onClick={() => setRevision((prev) => prev + 1)}
            >
              Volver a intentar
            </button>
          }
        />
      ) : mensajes.length === 0 ? (
        <Estado
          icono={MessageSquare}
          titulo="Todavía no hay participaciones"
          descripcion="Las intervenciones de los estudiantes aparecerán en esta sección."
        />
      ) : (
        <>
          <div className="gf-mensajes">
            {mensajes.map((mensaje) => {
              const nombre = [mensaje.autor?.nombres, mensaje.autor?.apellidos]
                .filter(Boolean)
                .join(" ");

              return (
                <article className="gf-mensaje" key={mensaje.id}>
                  <div className="gf-mensaje-cabecera">
                    <div className="gf-avatar">
                      <UserRound size={20} />
                    </div>

                    <div className="gf-mensaje-autor">
                      <strong>{nombre || "Estudiante UNI"}</strong>

                      <div className="gf-mensaje-meta">
                        {mensaje.autor?.carrera && (
                          <span className="gf-carrera">
                            {mensaje.autor.carrera}
                          </span>
                        )}

                        <span>{formatearFecha(mensaje.fecha, true)}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      className="gf-icon-button gf-icon-danger"
                      onClick={() => eliminarParticipacion(mensaje)}
                      disabled={eliminando !== null}
                      title="Eliminar participación"
                      aria-label="Eliminar participación"
                    >
                      {eliminando === mensaje.id ? (
                        <Loader2 size={17} className="gf-girando" />
                      ) : (
                        <Trash2 size={17} />
                      )}
                    </button>
                  </div>

                  <div className="gf-mensaje-contenido">
                    {mensaje.contenido}
                  </div>
                </article>
              );
            })}
          </div>

          <Paginacion
            pagina={pagina}
            total={total}
            cantidad={MENSAJES_POR_PAGINA}
            onChange={setPagina}
          />
        </>
      )}
    </section>
  );
}

// =====================================================
// PÁGINA PRINCIPAL
// =====================================================

export default function Foros() {
  const [admin, setAdmin] = useState(null);
  const [carreras, setCarreras] = useState([]);

  const [carreraSeleccionada, setCarreraSeleccionada] = useState("");

  const [cargandoAdmin, setCargandoAdmin] = useState(true);

  const [errorAdmin, setErrorAdmin] = useState("");

  const [revisionAdmin, setRevisionAdmin] = useState(0);

  const [foros, setForos] = useState([]);
  const [total, setTotal] = useState(0);
  const [pagina, setPagina] = useState(0);
  const [busqueda, setBusqueda] = useState("");

  const [busquedaAplicada, setBusquedaAplicada] = useState("");

  const [cargandoForos, setCargandoForos] = useState(true);

  const [errorForos, setErrorForos] = useState("");

  const [revision, setRevision] = useState(0);

  const [temaSeleccionado, setTemaSeleccionado] = useState(null);

  const [eliminando, setEliminando] = useState(null);
  const [aviso, setAviso] = useState(null);

  const esGeneral = admin?.rol === "admin_general";

  const carreraActual = carreras.find(
    (carrera) => String(carrera.id) === carreraSeleccionada,
  );

  const contextoValido = Boolean(admin && (esGeneral || carreraActual));

  const puedeCrear = Boolean(
    contextoValido && (esGeneral || carreraActual?.activo),
  );

  const rutaNuevo = esGeneral
    ? "/foros/nuevo"
    : `/foros/nuevo?carrera=${encodeURIComponent(carreraSeleccionada)}`;

  // =====================================================
  // IDENTIFICAR ADMINISTRADOR Y CARRERAS
  // =====================================================

  useEffect(() => {
    let vigente = true;

    const consultarAdministrador = async () => {
      setCargandoAdmin(true);
      setErrorAdmin("");
      setAdmin(null);
      setCarreras([]);
      setCarreraSeleccionada("");
      setTemaSeleccionado(null);
      setForos([]);
      setTotal(0);
      setPagina(0);

      // Recuperar la carrera después de crear
      // un tema o regresar del formulario.

      const parametros = new URLSearchParams(window.location.search);

      const carreraRecibida = parametros.get("carrera");

      const temaPublicado = parametros.get("publicado") === "1";

      try {
        const { data, error } = await supabase.rpc("brujula_admin_actual");

        if (error) throw error;

        if (!data || !["admin_general", "admin_carrera"].includes(data.rol)) {
          throw new Error("No se identificó un administrador autorizado.");
        }

        if (!vigente) return;

        if (data.rol === "admin_general") {
          setAdmin(data);

          if (temaPublicado) {
            setAviso({
              mensaje: "El tema fue publicado correctamente.",
              tipo: "correcto",
            });
          }

          return;
        }

        const { data: asignaciones, error: errorAsignaciones } = await supabase
          .from("admin_carreras")
          .select("carrera_id")
          .eq("admin_id", data.id);

        if (errorAsignaciones) {
          throw errorAsignaciones;
        }

        const ids = [
          ...new Set(
            (asignaciones ?? [])
              .map((item) => item.carrera_id)
              .filter((id) => id != null),
          ),
        ];

        if (!vigente) return;

        if (ids.length === 0) {
          setAdmin(data);
          return;
        }

        const { data: datosCarreras, error: errorCarreras } = await supabase
          .from("carreras")
          .select("id, nombre, activo")
          .in("id", ids)
          .order("nombre", { ascending: true });

        if (errorCarreras) throw errorCarreras;

        if (!vigente) return;

        const lista = datosCarreras ?? [];

        setCarreras(lista);

        if (lista.length > 0) {
          const carreraAutorizada = lista.find(
            (item) => String(item.id) === carreraRecibida,
          );

          const carreraInicial =
            carreraAutorizada ?? lista.find((item) => item.activo) ?? lista[0];

          setCarreraSeleccionada(String(carreraInicial.id));

          if (temaPublicado && carreraAutorizada) {
            setAviso({
              mensaje: "El tema fue publicado correctamente.",
              tipo: "correcto",
            });
          }
        }

        setAdmin(data);
      } catch (err) {
        if (!vigente) return;

        console.error("Error al identificar administrador:", err);

        setErrorAdmin("No fue posible verificar sus permisos administrativos.");
      } finally {
        if (vigente) {
          setCargandoAdmin(false);

          // Retirar el indicador temporal de éxito
          // para que no vuelva a aparecer al recargar.

          if (temaPublicado) {
            const url = new URL(window.location.href);

            url.searchParams.delete("publicado");

            window.history.replaceState(
              window.history.state,
              "",
              `${url.pathname}${url.search}${url.hash}`,
            );
          }
        }
      }
    };

    consultarAdministrador();

    return () => {
      vigente = false;
    };
  }, [revisionAdmin]);

  // =====================================================
  // CONSULTAR TEMAS DEL ÁMBITO AUTORIZADO
  // =====================================================

  useEffect(() => {
    if (!contextoValido) return;

    let vigente = true;

    const consultarForos = async () => {
      setCargandoForos(true);
      setErrorForos("");
      setForos([]);

      try {
        const desde = pagina * TEMAS_POR_PAGINA;
        const hasta = desde + TEMAS_POR_PAGINA - 1;

        let consulta = supabase.from("tema_foro").select(
          `
              id,
              titulo,
              descripcion,
              fecha,
              alcance,
              carrera_id,
              mensaje_foro(count)
            `,
          { count: "exact" },
        );

        if (esGeneral) {
          consulta = consulta
            .eq("alcance", "institucional")
            .is("carrera_id", null);
        } else {
          consulta = consulta
            .eq("alcance", "carrera")
            .eq("carrera_id", carreraSeleccionada);
        }

        if (busquedaAplicada.trim()) {
          consulta = consulta.ilike("titulo", `%${busquedaAplicada.trim()}%`);
        }

        const { data, error, count } = await consulta
          .order("fecha", {
            ascending: false,
            nullsFirst: false,
          })
          .order("id", { ascending: false })
          .range(desde, hasta);

        if (!vigente) return;

        if (error) throw error;

        const cantidad = count ?? 0;

        const ultimaPagina = Math.max(
          0,
          Math.ceil(cantidad / TEMAS_POR_PAGINA) - 1,
        );

        if (pagina > ultimaPagina) {
          setPagina(ultimaPagina);
          return;
        }

        setForos(data ?? []);
        setTotal(cantidad);
      } catch (err) {
        if (!vigente) return;

        console.error("Error al consultar foros:", err);

        setForos([]);
        setTotal(0);

        setErrorForos("No fue posible consultar los temas de conversación.");
      } finally {
        if (vigente) {
          setCargandoForos(false);
        }
      }
    };

    consultarForos();

    return () => {
      vigente = false;
    };
  }, [
    contextoValido,
    esGeneral,
    carreraSeleccionada,
    pagina,
    busquedaAplicada,
    revision,
  ]);

  // =====================================================
  // AVISOS
  // =====================================================

  const mostrarAviso = (mensaje, tipo = "correcto") => {
    setAviso({ mensaje, tipo });
  };

  useEffect(() => {
    if (!aviso) return;

    const temporizador = setTimeout(() => {
      setAviso(null);
    }, 5000);

    return () => clearTimeout(temporizador);
  }, [aviso]);

  // =====================================================
  // CAMBIAR CARRERA
  // =====================================================

  const cambiarCarrera = (event) => {
    const nuevaCarrera = event.target.value;

    if (!carreras.some((item) => String(item.id) === nuevaCarrera)) {
      return;
    }

    setCarreraSeleccionada(nuevaCarrera);
    setTemaSeleccionado(null);
    setForos([]);
    setTotal(0);
    setPagina(0);
    setBusqueda("");
    setBusquedaAplicada("");
    setErrorForos("");
    setCargandoForos(true);
    setAviso(null);

    // Conservar la carrera seleccionada al
    // actualizar la página.

    const url = new URL(window.location.href);

    url.searchParams.set("carrera", nuevaCarrera);

    url.searchParams.delete("publicado");

    window.history.replaceState(
      window.history.state,
      "",
      `${url.pathname}${url.search}${url.hash}`,
    );
  };

  // =====================================================
  // BUSCADOR
  // =====================================================

  const buscar = (event) => {
    event.preventDefault();
    setPagina(0);
    setBusquedaAplicada(busqueda.trim());
  };

  const limpiarBusqueda = () => {
    setBusqueda("");
    setBusquedaAplicada("");
    setPagina(0);
  };

  // =====================================================
  // ELIMINAR TEMA
  // =====================================================

  const eliminarTema = async (tema) => {
    if (eliminando !== null) return;

    const confirmar = window.confirm(
      `¿Desea eliminar el tema "${tema.titulo}"?\n\n` +
        "Se eliminarán también todas sus participaciones. " +
        "Esta acción no se puede deshacer.",
    );

    if (!confirmar) return;

    setEliminando(tema.id);

    try {
      let consulta = supabase.from("tema_foro").delete().eq("id", tema.id);

      if (esGeneral) {
        consulta = consulta
          .eq("alcance", "institucional")
          .is("carrera_id", null);
      } else {
        consulta = consulta
          .eq("alcance", "carrera")
          .eq("carrera_id", carreraSeleccionada);
      }

      const { data, error } = await consulta.select("id");

      if (error) throw error;

      if (!data?.length) {
        throw new Error("No se eliminó ningún tema.");
      }

      mostrarAviso("El tema fue eliminado correctamente.");

      setRevision((prev) => prev + 1);
    } catch (err) {
      console.error("Error al eliminar tema:", err);

      mostrarAviso("No fue posible eliminar el tema.", "error");
    } finally {
      setEliminando(null);
    }
  };

  // =====================================================
  // TÍTULOS SEGÚN ÁMBITO
  // =====================================================

  const tituloForo = esGeneral
    ? "Foro general UNI"
    : carreraActual
      ? `Foro de ${carreraActual.nombre}`
      : "Foros por carrera";

  const IconoAmbito = esGeneral ? Landmark : GraduationCap;

  // =====================================================
  // INTERFAZ PRINCIPAL
  // =====================================================

  return (
    <main className="gf-pagina">
      <div className="gf-contenedor">
        {/* ENCABEZADO */}

        <header className="gf-header">
          <div>
            <div className="gf-eyebrow">Comunidad universitaria</div>

            <h1>Gestión de foros</h1>

            <p>Promueve el diálogo y la participación estudiantil.</p>
          </div>

          {!cargandoAdmin &&
            contextoValido &&
            (puedeCrear ? (
              <Link href={rutaNuevo} className="gf-button gf-button-primary">
                <Plus size={19} />
                Nuevo tema
              </Link>
            ) : (
              <button
                type="button"
                className="gf-button gf-button-primary"
                disabled
                title="La carrera no está activa."
              >
                <Plus size={19} />
                Nuevo tema
              </button>
            ))}
        </header>

        {/* AVISOS */}

        {aviso && (
          <div
            className={`gf-aviso ${
              aviso.tipo === "error" ? "gf-aviso-error" : "gf-aviso-correcto"
            }`}
            role={aviso.tipo === "error" ? "alert" : "status"}
          >
            {aviso.tipo === "error" ? (
              <AlertCircle size={20} />
            ) : (
              <CheckCircle2 size={20} />
            )}

            <span>{aviso.mensaje}</span>
          </div>
        )}

        {/* VALIDACIÓN DEL ADMINISTRADOR */}

        {cargandoAdmin ? (
          <Estado
            icono={Loader2}
            titulo="Preparando gestión de foros"
            cargando
          />
        ) : errorAdmin ? (
          <Estado
            icono={ShieldCheck}
            titulo="No se pudo verificar el acceso"
            descripcion={errorAdmin}
            accion={
              <button
                type="button"
                className="gf-button gf-button-secundario"
                onClick={() => setRevisionAdmin((prev) => prev + 1)}
              >
                Volver a intentar
              </button>
            }
          />
        ) : !contextoValido ? (
          <Estado
            icono={GraduationCap}
            titulo="No hay carreras asignadas"
            descripcion="No cuenta con una carrera disponible para gestionar foros."
          />
        ) : (
          <>
            {/* ÁMBITO DEL FORO */}

            <section className="gf-ambito">
              <div className="gf-ambito-icono">
                <IconoAmbito size={29} />
              </div>

              <div className="gf-ambito-contenido">
                <h2>{tituloForo}</h2>

                <p>
                  {esGeneral
                    ? "Dirigido a toda la comunidad estudiantil de la UNI."
                    : "Dirigido exclusivamente a los estudiantes de esta carrera."}
                </p>
              </div>

              {!esGeneral && carreras.length > 1 ? (
                <div className="gf-selector">
                  <label htmlFor="gf-carrera">Carrera</label>

                  <select
                    id="gf-carrera"
                    value={carreraSeleccionada}
                    onChange={cambiarCarrera}
                    disabled={eliminando !== null || temaSeleccionado !== null}
                  >
                    {carreras.map((carrera) => (
                      <option key={carrera.id} value={String(carrera.id)}>
                        {carrera.nombre}
                        {!carrera.activo ? " (Inactiva)" : ""}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="gf-ambito-seguridad">
                  <ShieldCheck size={23} />
                </div>
              )}
            </section>

            {/* DETALLE DE CONVERSACIÓN */}

            {temaSeleccionado ? (
              <DetalleForo
                key={temaSeleccionado.id}
                tema={temaSeleccionado}
                onVolver={() => {
                  setTemaSeleccionado(null);
                  setRevision((prev) => prev + 1);
                }}
                onCambio={() => setRevision((prev) => prev + 1)}
                onAviso={mostrarAviso}
              />
            ) : (
              <section className="gf-listado">
                <div className="gf-listado-cabecera">
                  <div>
                    <h2>Temas de conversación</h2>

                    <p>Gestiona los temas y consulta las participaciones.</p>
                  </div>

                  <div className="gf-listado-acciones">
                    {!cargandoForos && !errorForos && (
                      <span className="gf-contador">
                        {total} {total === 1 ? "tema" : "temas"}
                      </span>
                    )}

                    <button
                      type="button"
                      className="gf-icon-button"
                      onClick={() => setRevision((prev) => prev + 1)}
                      disabled={cargandoForos || eliminando !== null}
                      title="Actualizar temas"
                      aria-label="Actualizar temas"
                    >
                      <RefreshCw
                        size={18}
                        className={cargandoForos ? "gf-girando" : ""}
                      />
                    </button>
                  </div>
                </div>

                {/* BUSCADOR */}

                <form className="gf-buscador" onSubmit={buscar}>
                  <div className="gf-buscador-campo">
                    <Search size={19} />

                    <input
                      type="search"
                      value={busqueda}
                      onChange={(event) => setBusqueda(event.target.value)}
                      placeholder="Buscar por título..."
                      aria-label="Buscar temas"
                    />
                  </div>

                  <button
                    type="submit"
                    className="gf-button gf-button-secundario"
                  >
                    Buscar
                  </button>

                  {busquedaAplicada && (
                    <button
                      type="button"
                      className="gf-button gf-button-texto"
                      onClick={limpiarBusqueda}
                    >
                      Limpiar
                    </button>
                  )}
                </form>

                {/* ESTADOS DEL LISTADO */}

                {cargandoForos ? (
                  <Estado icono={Loader2} titulo="Cargando temas" cargando />
                ) : errorForos ? (
                  <Estado
                    icono={AlertCircle}
                    titulo="No se pudieron cargar los temas"
                    descripcion={errorForos}
                    accion={
                      <button
                        type="button"
                        className="gf-button gf-button-secundario"
                        onClick={() => setRevision((prev) => prev + 1)}
                      >
                        Volver a intentar
                      </button>
                    }
                  />
                ) : foros.length === 0 ? (
                  <Estado
                    icono={MessagesSquare}
                    titulo={
                      busquedaAplicada
                        ? "No se encontraron temas"
                        : "Todavía no hay temas de conversación"
                    }
                    descripcion={
                      busquedaAplicada
                        ? "Intenta realizar una búsqueda diferente."
                        : "Los temas de este foro aparecerán en esta sección."
                    }
                    accion={
                      busquedaAplicada ? (
                        <button
                          type="button"
                          className="gf-button gf-button-secundario"
                          onClick={limpiarBusqueda}
                        >
                          Limpiar búsqueda
                        </button>
                      ) : null
                    }
                  />
                ) : (
                  <>
                    <div className="gf-temas">
                      {foros.map((tema) => {
                        const participaciones =
                          obtenerTotalParticipaciones(tema);

                        return (
                          <article key={tema.id} className="gf-tema">
                            <div className="gf-tema-superior">
                              <div className="gf-fecha">
                                <CalendarDays size={15} />

                                {formatearFecha(tema.fecha)}
                              </div>

                              <div className="gf-tema-acciones">
                                <Link
                                  href={`/foros/editar?id=${tema.id}`}
                                  className="gf-editar"
                                  title="Editar tema"
                                >
                                  <Pencil size={15} />
                                  <span>Editar</span>
                                </Link>

                                <button
                                  type="button"
                                  className="gf-icon-button gf-icon-danger"
                                  onClick={() => eliminarTema(tema)}
                                  disabled={eliminando !== null}
                                  aria-label="Eliminar tema"
                                  title="Eliminar tema"
                                >
                                  {eliminando === tema.id ? (
                                    <Loader2 size={17} className="gf-girando" />
                                  ) : (
                                    <Trash2 size={17} />
                                  )}
                                </button>
                              </div>
                            </div>

                            <div className="gf-tema-contenido">
                              <h3>{tema.titulo}</h3>

                              <div className="gf-descripcion-preview">
                                <div className="gf-markdown">
                                  <ReactMarkdown>
                                    {tema.descripcion ?? ""}
                                  </ReactMarkdown>
                                </div>
                              </div>
                            </div>

                            <div className="gf-tema-footer">
                              <div className="gf-participaciones">
                                <MessageSquare size={18} />

                                <span>
                                  {participaciones}{" "}
                                  {participaciones === 1
                                    ? "participación"
                                    : "participaciones"}
                                </span>
                              </div>

                              <button
                                type="button"
                                className="gf-ver-participaciones"
                                disabled={eliminando !== null}
                                onClick={() => setTemaSeleccionado(tema)}
                              >
                                Ver participaciones
                                <ArrowRight size={18} />
                              </button>
                            </div>
                          </article>
                        );
                      })}
                    </div>

                    <Paginacion
                      pagina={pagina}
                      total={total}
                      cantidad={TEMAS_POR_PAGINA}
                      onChange={setPagina}
                    />
                  </>
                )}
              </section>
            )}
          </>
        )}
      </div>
    </main>
  );
}
