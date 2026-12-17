"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

import {
  AlertCircle,
  ArrowRight,
  Check,
  ChevronDown,
  GraduationCap,
  RefreshCw,
  Search,
  SlidersHorizontal,
  UserRound,
  X,
} from "lucide-react";

import { supabase } from "@/lib/supabaseClient";
import identidad from "../../../components/BrujulaIdentidad.module.css";
import { tipografiaBrujula } from "../../../components/BrujulaTipografia";
import css from "./ExploradorEstudiantes.module.css";

const TAMANO_PAGINA = 30;
const VIGENCIA_MS = 5 * 60 * 1000;
const DURACION_CIERRE = 180;

// Caché temporal separada por usuario autenticado.
let cacheListado = null;

function normalizar(valor) {
  return String(valor ?? "")
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("es");
}

function nombreEstudiante(estudiante) {
  return (
    [estudiante?.nombres, estudiante?.apellidos].filter(Boolean).join(" ") ||
    "Estudiante sin nombre"
  );
}

function SkeletonListado() {
  return (
    <div
      className={css.skeletonLista}
      role="status"
      aria-label="Cargando estudiantes"
    >
      {Array.from({ length: 5 }, (_, indice) => (
        <div className={css.skeletonFila} key={indice}>
          <span className={`${css.skeleton} ${css.skeletonAvatar}`} />

          <span className={css.skeletonContenido}>
            <span className={`${css.skeleton} ${css.skeletonNombre}`} />
            <span className={`${css.skeleton} ${css.skeletonCarrera}`} />
          </span>
        </div>
      ))}
    </div>
  );
}

export default function ExploradorEstudiantes({
  abierto,
  estudianteActualId,
  nombreSeccion,
  proteccionCambio,
  onCerrar,
  onSeleccionar,
}) {
  const [montado, setMontado] = useState(false);
  const [visible, setVisible] = useState(false);

  const [estudiantes, setEstudiantes] = useState([]);
  const [datosListos, setDatosListos] = useState(false);
  const [actualizando, setActualizando] = useState(false);
  const [error, setError] = useState("");
  const [reintento, setReintento] = useState(0);

  const [busqueda, setBusqueda] = useState("");
  const [carreraElegida, setCarreraElegida] = useState(null);
  const [limite, setLimite] = useState(TAMANO_PAGINA);
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [destinoPendiente, setDestinoPendiente] = useState(null);

  const tituloRef = useRef(null);
  const botonCarreraRef = useRef(null);
  const zonaFiltroRef = useRef(null);
  const confirmacionRef = useRef(null);
  const focoAnteriorRef = useRef(null);
  const reintentoAnteriorRef = useRef(0);

  useEffect(() => {
    setMontado(true);
  }, []);

  /*
   * El panel permanece montado durante los
   * 180 ms de su animación de cierre.
   */
  useEffect(() => {
    if (abierto) {
      setVisible(true);
      return;
    }

    if (!visible) return;

    const temporizador = window.setTimeout(
      () => setVisible(false),
      DURACION_CIERRE,
    );

    return () => window.clearTimeout(temporizador);
  }, [abierto, visible]);

  /*
   * Bloqueo de desplazamiento sin saltos.
   * Se compensa el ancho de la barra vertical
   * antes de ocultarla y se restauran los
   * estilos originales al cerrar.
   */
  useEffect(() => {
    if (!visible) return;

    const body = document.body;

    const overflowOriginal = body.style.overflow;
    const paddingOriginal = body.style.paddingRight;

    const anchoBarra = Math.max(
      0,
      window.innerWidth - document.documentElement.clientWidth,
    );

    const paddingCalculado =
      Number.parseFloat(window.getComputedStyle(body).paddingRight) || 0;

    if (anchoBarra > 0) {
      body.style.paddingRight = `${paddingCalculado + anchoBarra}px`;
    }

    body.style.overflow = "hidden";

    return () => {
      body.style.overflow = overflowOriginal;
      body.style.paddingRight = paddingOriginal;
    };
  }, [visible]);

  /*
   * Apertura del explorador:
   * - Listado visible directamente.
   * - Carrera del expediente actual.
   * - Buscador sin foco automático.
   */
  useEffect(() => {
    if (!abierto) return;

    focoAnteriorRef.current = document.activeElement;

    setBusqueda("");
    setCarreraElegida(null);
    setLimite(TAMANO_PAGINA);
    setMenuAbierto(false);
    setDestinoPendiente(null);

    const fotograma = window.requestAnimationFrame(() => {
      tituloRef.current?.focus({
        preventScroll: true,
      });
    });

    return () => {
      window.cancelAnimationFrame(fotograma);

      if (focoAnteriorRef.current?.isConnected) {
        focoAnteriorRef.current.focus();
      }
    };
  }, [abierto]);

  /*
   * Consulta protegida de Supabase.
   * Los datos se conservan temporalmente
   * para evitar recargar en cada apertura.
   */
  useEffect(() => {
    if (!abierto) return;

    let cancelado = false;

    const forzar = reintento !== reintentoAnteriorRef.current;

    reintentoAnteriorRef.current = reintento;

    async function cargarEstudiantes() {
      try {
        const {
          data: { session },
          error: errorSesion,
        } = await supabase.auth.getSession();

        if (cancelado) return;

        if (errorSesion || !session?.user) {
          cacheListado = null;
          setEstudiantes([]);
          setDatosListos(false);

          throw new Error("Su sesión ha finalizado. Inicie sesión nuevamente.");
        }

        const usuarioId = session.user.id;

        const cacheUsuario =
          cacheListado?.usuarioId === usuarioId ? cacheListado : null;

        const vigente =
          cacheUsuario && Date.now() - cacheUsuario.fecha < VIGENCIA_MS;

        if (cacheUsuario) {
          setEstudiantes(cacheUsuario.datos);
          setDatosListos(true);
        } else {
          setEstudiantes([]);
          setDatosListos(false);
        }

        setError("");

        if (vigente && !forzar) {
          setActualizando(false);
          return;
        }

        setActualizando(Boolean(cacheUsuario));

        const {
          data: { user },
          error: errorUsuario,
        } = await supabase.auth.getUser();

        if (cancelado) return;

        if (errorUsuario || !user || user.id !== usuarioId) {
          cacheListado = null;
          setEstudiantes([]);
          setDatosListos(false);

          throw new Error("Su sesión ha finalizado. Inicie sesión nuevamente.");
        }

        const { data, error: errorConsulta } = await supabase.rpc(
          "brujula_seguimiento_estudiantes",
        );

        if (cancelado) return;

        if (errorConsulta || !Array.isArray(data)) {
          throw new Error("No fue posible consultar los estudiantes.");
        }

        cacheListado = {
          usuarioId,
          datos: data,
          fecha: Date.now(),
        };

        setEstudiantes(data);
        setDatosListos(true);
        setError("");
      } catch (err) {
        if (!cancelado) {
          console.error("Error al consultar estudiantes:", err);

          setError(err?.message || "No fue posible consultar los estudiantes.");
        }
      } finally {
        if (!cancelado) {
          setActualizando(false);
        }
      }
    }

    cargarEstudiantes();

    return () => {
      cancelado = true;
    };
  }, [abierto, reintento]);

  /*
   * Carreras obtenidas únicamente del
   * listado autorizado del administrador.
   */
  const carreras = useMemo(() => {
    const mapa = new Map();

    estudiantes.forEach((estudiante) => {
      if (estudiante.carrera_id != null) {
        mapa.set(
          String(estudiante.carrera_id),
          estudiante.carrera || "Carrera no disponible",
        );
      }
    });

    return [...mapa.entries()].sort((a, b) => a[1].localeCompare(b[1], "es"));
  }, [estudiantes]);

  const estudianteActual = estudiantes.find(
    (estudiante) => String(estudiante.id) === String(estudianteActualId),
  );

  const carreraActualId =
    estudianteActual?.carrera_id != null
      ? String(estudianteActual.carrera_id)
      : null;

  const carreraActiva =
    carreraElegida ?? carreraActualId ?? carreras[0]?.[0] ?? "";

  const nombreCarrera =
    carreras.find(([id]) => id === carreraActiva)?.[1] ??
    "Carrera no disponible";

  /*
   * La misma frase alimenta:
   * - La etiqueta flotante.
   * - El espacio real del borde (legend).
   * No hay subtítulo duplicado.
   */
  const etiquetaBusqueda =
    datosListos && carreraActiva
      ? `Buscar estudiante de ${nombreCarrera}`
      : "Buscar estudiante";

  const termino = normalizar(busqueda);
  const buscando = termino.length > 0;

  const estudiantesFiltrados = useMemo(() => {
    if (!carreraActiva) return [];

    return estudiantes.filter((estudiante) => {
      const coincideCarrera = String(estudiante.carrera_id) === carreraActiva;

      const coincideBusqueda =
        !termino ||
        normalizar(nombreEstudiante(estudiante)).includes(termino) ||
        normalizar(estudiante.carrera).includes(termino);

      return coincideCarrera && coincideBusqueda;
    });
  }, [estudiantes, carreraActiva, termino]);

  const resultados = estudiantesFiltrados.slice(0, limite);

  const restantes = estudiantesFiltrados.length - resultados.length;

  const guardando = Boolean(proteccionCambio?.guardando);

  const cambiosPendientes = Boolean(proteccionCambio?.cambiosPendientes);

  function seleccionarCarrera(id) {
    setCarreraElegida(id);
    setBusqueda("");
    setLimite(TAMANO_PAGINA);
    setMenuAbierto(false);
    botonCarreraRef.current?.focus();
  }

  function solicitarCambio(estudiante) {
    if (guardando || String(estudiante.id) === String(estudianteActualId)) {
      return;
    }

    if (cambiosPendientes) {
      setDestinoPendiente(estudiante);
      return;
    }

    onSeleccionar(estudiante.id);
  }

  function confirmarCambio() {
    if (!destinoPendiente || guardando) return;

    onSeleccionar(destinoPendiente.id);
    setDestinoPendiente(null);
  }

  // Cierre del filtro al pulsar fuera.
  useEffect(() => {
    if (!abierto || !menuAbierto) return;

    function manejarExterior(evento) {
      if (!zonaFiltroRef.current?.contains(evento.target)) {
        setMenuAbierto(false);
      }
    }

    document.addEventListener("pointerdown", manejarExterior);

    return () => {
      document.removeEventListener("pointerdown", manejarExterior);
    };
  }, [abierto, menuAbierto]);

  const cerrarDrawer = useCallback(() => {
    if (destinoPendiente) {
      setDestinoPendiente(null);
      return;
    }

    if (menuAbierto) {
      setMenuAbierto(false);
      return;
    }

    onCerrar();
  }, [destinoPendiente, menuAbierto, onCerrar]);

  // Escape y navegación por teclado.
  useEffect(() => {
    if (!abierto || !visible) return;

    function manejarTeclado(evento) {
      if (evento.key === "Escape") {
        evento.preventDefault();
        evento.stopPropagation();

        cerrarDrawer();
        return;
      }

      if (evento.key !== "Tab") return;

      const raiz = destinoPendiente
        ? confirmacionRef.current
        : document.getElementById("brujula-panel-explorador");

      if (!raiz) return;

      const elementos = Array.from(
        raiz.querySelectorAll(
          'button:not([disabled]):not([tabindex="-1"]), input:not([disabled]), [tabindex="0"]',
        ),
      ).filter((elemento) => elemento.getClientRects().length > 0);

      if (!elementos.length) return;

      const primero = elementos[0];
      const ultimo = elementos[elementos.length - 1];

      if (
        evento.shiftKey &&
        (document.activeElement === primero ||
          !raiz.contains(document.activeElement))
      ) {
        evento.preventDefault();
        ultimo.focus();
      } else if (
        !evento.shiftKey &&
        (document.activeElement === ultimo ||
          !raiz.contains(document.activeElement))
      ) {
        evento.preventDefault();
        primero.focus();
      }
    }

    document.addEventListener("keydown", manejarTeclado, true);

    return () => {
      document.removeEventListener("keydown", manejarTeclado, true);
    };
  }, [abierto, visible, destinoPendiente, cerrarDrawer]);

  useEffect(() => {
    if (destinoPendiente) {
      confirmacionRef.current?.querySelector("button")?.focus();
    }
  }, [destinoPendiente]);

  if (!montado || !visible) return null;

  return createPortal(
    <div
      id="brujula-drawer-explorador"
      className={[
        css.capa,
        abierto ? css.entrando : css.saliendo,
        identidad.identidad,
        tipografiaBrujula,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <button
        type="button"
        className={css.fondo}
        tabIndex={-1}
        aria-label="Cerrar explorador de estudiantes"
        onClick={onCerrar}
      />

      <aside
        id="brujula-panel-explorador"
        className={css.panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="brujula-explorador-titulo"
        inert={!abierto}
      >
        {/* Encabezado */}
        <header className={css.encabezado}>
          <div className={css.encabezadoTexto}>
            <h2 id="brujula-explorador-titulo" ref={tituloRef} tabIndex={-1}>
              {datosListos ? `Estudiantes de ${nombreCarrera}` : "Estudiantes"}
            </h2>

            <p>
              Selecciona otro estudiante para continuar en{" "}
              {String(nombreSeccion || "el expediente").toLocaleLowerCase("es")}
              .
            </p>
          </div>

          <button
            type="button"
            className={css.cerrar}
            aria-label="Cerrar explorador"
            onClick={onCerrar}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>

        {/* Herramientas */}
        <div className={css.herramientas}>
          {/* Buscador con floating label dinámico */}
          <div className={css.busqueda}>
            <input
              id="brujula-explorador-busqueda"
              type="search"
              value={busqueda}
              onChange={(evento) => {
                setBusqueda(evento.target.value);
                setLimite(TAMANO_PAGINA);
              }}
              placeholder=" "
              autoComplete="off"
            />

            <fieldset className={css.contornoBusqueda} aria-hidden="true">
              <legend>
                <span>{etiquetaBusqueda}</span>
              </legend>
            </fieldset>

            <Search
              size={18}
              className={css.iconoBusqueda}
              aria-hidden="true"
            />

            <label htmlFor="brujula-explorador-busqueda">
              {etiquetaBusqueda}
            </label>
          </div>

          {/* Filtro solo de carreras */}
          <div className={css.filtro} ref={zonaFiltroRef}>
            <span className={css.filtroEtiqueta}>
              <SlidersHorizontal size={16} aria-hidden="true" />
              Carrera profesional
            </span>

            {carreras.length > 1 ? (
              <button
                ref={botonCarreraRef}
                type="button"
                className={css.filtroBoton}
                onClick={() => setMenuAbierto((valor) => !valor)}
                aria-expanded={menuAbierto}
                aria-controls="brujula-filtro-carreras"
              >
                <span>{nombreCarrera}</span>

                <ChevronDown
                  size={18}
                  className={menuAbierto ? css.chevronAbierto : ""}
                  aria-hidden="true"
                />
              </button>
            ) : (
              <div
                className={css.filtroUnico}
                aria-label={`Carrera profesional: ${nombreCarrera}`}
              >
                <span>{nombreCarrera}</span>
              </div>
            )}

            {menuAbierto && carreras.length > 1 && (
              <div
                id="brujula-filtro-carreras"
                className={css.menuCarreras}
                role="group"
                aria-label="Seleccionar carrera profesional"
              >
                {carreras.map(([id, nombre]) => (
                  <button
                    key={id}
                    type="button"
                    className={`${css.opcionCarrera} ${
                      carreraActiva === id ? css.opcionActiva : ""
                    }`}
                    aria-pressed={carreraActiva === id}
                    onClick={() => seleccionarCarrera(id)}
                  >
                    <span>{nombre}</span>

                    {carreraActiva === id && (
                      <Check size={16} aria-hidden="true" />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Resultados: contador solo con búsqueda activa. */}
        {(buscando || actualizando) && (
          <div className={css.barraResultados} aria-live="polite">
            {buscando && (
              <span>
                {!datosListos
                  ? "Consultando estudiantes..."
                  : `${estudiantesFiltrados.length} ${
                      estudiantesFiltrados.length === 1
                        ? "estudiante encontrado"
                        : "estudiantes encontrados"
                    }`}
              </span>
            )}

            {actualizando && (
              <span className={css.actualizando}>
                <RefreshCw
                  size={14}
                  className={css.girando}
                  aria-hidden="true"
                />
                Actualizando
              </span>
            )}
          </div>
        )}

        {guardando && (
          <div className={css.avisoGuardando} role="status">
            <RefreshCw size={16} className={css.girando} aria-hidden="true" />
            Se está guardando una revisión. Podrás cambiar de estudiante al
            finalizar.
          </div>
        )}

        {error && datosListos && (
          <div className={css.avisoError} role="alert">
            <AlertCircle size={17} aria-hidden="true" />

            <span>
              No se pudo actualizar el listado. Se muestran los resultados
              anteriores.
            </span>
          </div>
        )}

        {/* Listado */}
        <div className={css.lista}>
          {!datosListos && !error ? (
            <SkeletonListado />
          ) : !datosListos && error ? (
            <div className={css.estado} role="alert">
              <AlertCircle size={28} aria-hidden="true" />

              <strong>No fue posible consultar los estudiantes</strong>

              <p>{error}</p>

              <button
                type="button"
                onClick={() => setReintento((valor) => valor + 1)}
              >
                Reintentar
              </button>
            </div>
          ) : estudiantesFiltrados.length === 0 ? (
            <div className={css.estado}>
              <GraduationCap size={28} aria-hidden="true" />

              <strong>No se encontraron estudiantes</strong>

              <p>
                {estudiantes.length > 0
                  ? "Prueba con otro nombre o selecciona otra carrera."
                  : "No hay estudiantes disponibles para tus carreras asignadas."}
              </p>
            </div>
          ) : (
            <>
              {resultados.map((estudiante) => {
                const actual =
                  String(estudiante.id) === String(estudianteActualId);

                return (
                  <button
                    type="button"
                    key={estudiante.id}
                    className={`${css.estudiante} ${
                      actual ? css.estudianteActual : ""
                    }`}
                    disabled={actual || guardando}
                    onClick={() => solicitarCambio(estudiante)}
                    aria-label={`${nombreEstudiante(estudiante)}, ${
                      estudiante.carrera || "Carrera no disponible"
                    }${
                      actual ? ", expediente actual" : ", cambiar expediente"
                    }`}
                  >
                    <span className={css.avatar} aria-hidden="true">
                      <UserRound size={20} />
                    </span>

                    <span className={css.datos}>
                      <strong>{nombreEstudiante(estudiante)}</strong>

                      <span>
                        {estudiante.carrera || "Carrera no disponible"}
                      </span>
                    </span>

                    {actual ? (
                      <span className={css.actual}>
                        <Check size={14} aria-hidden="true" />
                        Actual
                      </span>
                    ) : (
                      <ArrowRight
                        size={18}
                        className={css.flecha}
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}

              {restantes > 0 && (
                <div className={css.masResultados}>
                  <span>
                    Mostrando {resultados.length} de{" "}
                    {estudiantesFiltrados.length}
                  </span>

                  <button
                    type="button"
                    onClick={() => setLimite((valor) => valor + TAMANO_PAGINA)}
                  >
                    Mostrar 30 más
                    <ChevronDown size={16} aria-hidden="true" />
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        {/* Protección de revisiones pendientes */}
        {destinoPendiente && (
          <div className={css.confirmacionFondo}>
            <section
              ref={confirmacionRef}
              className={css.confirmacion}
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="brujula-confirmar-cambio-titulo"
            >
              <AlertCircle size={25} aria-hidden="true" />

              <h3 id="brujula-confirmar-cambio-titulo">
                Hay revisiones sin guardar
              </h3>

              <p>
                Si cambias a {nombreEstudiante(destinoPendiente)}, se cerrarán
                las revisiones abiertas. Guarda las modificaciones antes de
                salir si deseas conservarlas.
              </p>

              <div className={css.confirmacionAcciones}>
                <button type="button" onClick={() => setDestinoPendiente(null)}>
                  Seguir revisando
                </button>

                <button
                  type="button"
                  className={css.confirmar}
                  disabled={guardando}
                  onClick={confirmarCambio}
                >
                  Cambiar sin guardar
                </button>
              </div>
            </section>
          </div>
        )}
      </aside>
    </div>,
    document.body,
  );
}
