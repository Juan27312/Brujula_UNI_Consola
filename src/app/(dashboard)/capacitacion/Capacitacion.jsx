"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  GraduationCap,
  BookOpen,
  ClipboardCheck,
  History,
  ArrowLeft,
  CheckCircle,
  PlayCircle,
  ChartNoAxesCombined,
  Construction,
  ImageIcon,
  ChevronRight,
  MonitorPlay,
} from "lucide-react";

import ReactMarkdown from "react-markdown";
import Image from "next/image";

import { supabase } from "@/lib/supabaseClient";

import { capacitacionService as api } from "./services/capacitacionService";

import SeguimientoCapacitacion from "./components/SeguimientoCapacitacion";
import ConfirmacionCapacitacion from "./components/ConfirmacionCapacitacion";
import MaterialPrivado from "./components/MaterialPrivado";

import styles from "./Capacitacion.module.css";

// ==================================================
// CONFIGURACIÓN TEMPORAL
// ==================================================

// true: muestra el nuevo diseño de capacitación.
// false: recupera la interfaz funcional anterior.
//
// La lógica de progreso, evaluaciones, historial,
// resultados y seguimiento se conserva.

const MODO_DEMO = true;

// ==================================================
// ROLES
// ==================================================

const roles = {
  admin_general: "Administrador general",
  admin_carrera: "Administrador por carrera",
  mentor: "Mentor",
};

const mensaje = () =>
  "No se pudo completar la operación. Inténtalo nuevamente.";

// ==================================================
// TEMAS DEL ADMINISTRADOR GENERAL
// ==================================================

const temasAdminGeneral = [
  {
    id: 1,
    titulo: "Comprender Brújula UNI como sistema",
  },
  {
    id: 2,
    titulo: "Comprender las funcionalidades de Brújula UNI",
  },
  {
    id: 3,
    titulo:
      "Comprender y aplicar la política de motivación y comunicación (neuromarketing y psicología)",
  },
  {
    id: 4,
    titulo: "Gestionar y publicar contenidos",
  },
  {
    id: 5,
    titulo:
      "Comprender el mapa de empatía e identificar las necesidades e intereses de los estudiantes UNI",
  },
  {
    id: 6,
    titulo:
      "Interpretar métricas y adoptar acciones de mejora continua",
  },
  {
    id: 7,
    titulo: "Crear usuarios administradores de carrera",
  },
];

// ==================================================
// TEMAS DEL ADMINISTRADOR POR CARRERA
// ==================================================

const temasAdminCarrera = [
  {
    id: 1,
    titulo: "Comprender Brújula UNI como sistema",
  },
  {
    id: 2,
    titulo: "Comprender las funcionalidades de Brújula UNI",
  },
  {
    id: 3,
    titulo:
      "Comprender y aplicar la política de motivación y comunicación (neuromarketing y psicología)",
  },
  {
    id: 4,
    titulo: "Gestionar y publicar contenidos",
  },
  {
    id: 5,
    titulo:
      "Interpretar métricas y adoptar acciones de mejora continua",
  },
  {
    id: 6,
    titulo: "Crear usuarios mentores de carrera",
  },
  {
    id: 7,
    titulo:
      "Comprender el mapa de empatía e identificar las necesidades e intereses de los estudiantes de su carrera",
  },
];

// ==================================================
// TEMAS DEL MENTOR
// ==================================================

const temasMentor = [
  {
    id: 1,
    titulo: "Comprender Brújula UNI como sistema.",
  },
  {
    id: 2,
    titulo: "Comprender las funcionalidades de Brújula UNI.",
  },
  {
    id: 3,
    titulo:
      "Comprender las responsabilidades y los límites del rol del mentor.",
  },
  {
    id: 4,
    titulo:
      "Comprender el mapa de empatía del estudiante UNI.",
  },
  {
    id: 5,
    titulo:
      "Aplicar estrategias de motivación y comunicación empática.",
  },
  {
    id: 6,
    titulo:
      "Orientar y acompañar al estudiante en su proyecto de vida.",
  },
  {
    id: 7,
    titulo:
      "Realizar el seguimiento y brindar retroalimentación.",
  },
  {
    id: 8,
    titulo:
      "Manejar la consola de gestión del mentor.",
  },
  {
    id: 9,
    titulo:
      "Aplicar criterios de ética, confidencialidad y derivación especializada.",
  },
];

// ==================================================
// CONFIGURACIÓN DE CAPACITACIÓN POR ROL
// ==================================================

const programasDemo = {
  admin_general: {
    titulo: "Administrador general",
    carpeta: "admin-general",
    mostrarCarrera: false,
    temas: temasAdminGeneral,
  },

  admin_carrera: {
    titulo: "Administrador por carrera",
    carpeta: "admin-carrera",
    mostrarCarrera: true,
    temas: temasAdminCarrera,
  },

  mentor: {
    titulo: "Mentor",
    carpeta: "mentor",
    mostrarCarrera: true,
    temas: temasMentor,
  },
};

// ==================================================
// RUTA DE LAS PORTADAS
// ==================================================

const basePortadas = (
  process.env.NEXT_PUBLIC_BASE_PATH ??
  "/dashboard/brujula/uni"
).replace(/\/$/, "");

// ==================================================
// UTILIDADES EXISTENTES
// ==================================================

function seguro(valor) {
  try {
    const u = new URL(valor);

    return u.protocol === "https:" &&
      !u.username &&
      !u.password
      ? u.href
      : null;
  } catch {
    return null;
  }
}

function videoEmbed(valor) {
  const url = seguro(valor);

  if (!url) return null;

  const u = new URL(url);

  let id = null;

  if (
    [
      "www.youtube.com",
      "youtube.com",
      "m.youtube.com",
    ].includes(u.hostname)
  ) {
    id =
      u.pathname === "/watch"
        ? u.searchParams.get("v")
        : /^\/(?:embed|shorts)\/([\w-]+)\/?$/.exec(
            u.pathname,
          )?.[1];
  } else if (u.hostname === "youtu.be") {
    id = u.pathname.slice(1);
  }

  return /^[\w-]{11}$/.test(id || "")
    ? `https://www.youtube-nocookie.com/embed/${id}`
    : null;
}

function fecha(valor) {
  return valor
    ? new Date(valor).toLocaleString("es-PE", {
        timeZone: "America/Lima",
      })
    : "—";
}

// ==================================================
// PORTADA DE CADA TEMA
// ==================================================

function PortadaTema({ tema, carpeta }) {
  const [sinImagen, setSinImagen] = useState(false);

  return (
    <div
      className={styles.demoPortada}
      aria-hidden="true"
    >
      <div className={styles.demoPortadaVacia}>
        <ImageIcon
          size={30}
          strokeWidth={1.4}
        />

        <span>Portada pendiente</span>
      </div>

      {!sinImagen && (
        <Image
          src={`${basePortadas}/capacitacion/${carpeta}/${tema.id}.jpeg`}
          alt=""
          fill
          unoptimized
          sizes="(max-width: 700px) 100vw, (max-width: 1100px) 50vw, 33vw"
          className={styles.demoImagen}
          onError={() => setSinImagen(true)}
        />
      )}
    </div>
  );
}

// ==================================================
// CAPACITACIÓN POR ROL
// COMPONENTE GRÁFICO COMPARTIDO
// ==================================================

function CapacitacionPorRol({ usuario }) {
  const configuracion = programasDemo[usuario.rol];

  const mostrarCarrera =
    configuracion.mostrarCarrera;

  const carreraId = usuario.carrera_id;

  const [nombreCarrera, setNombreCarrera] =
    useState("");

  const [cargandoCarrera, setCargandoCarrera] =
    useState(
      mostrarCarrera && carreraId != null,
    );

  const [tema, setTema] = useState(null);

  const tituloDetalle = useRef(null);
  const tarjetas = useRef({});
  const ultimoTema = useRef(null);

  // ==================================================
  // CONSULTAR LA CARRERA ASIGNADA
  // ==================================================

  useEffect(() => {
    let vigente = true;

    async function consultarCarrera() {
      if (!mostrarCarrera) {
        setNombreCarrera("");
        setCargandoCarrera(false);
        return;
      }

      if (carreraId == null) {
        setNombreCarrera("Sin carrera asignada");
        setCargandoCarrera(false);
        return;
      }

      setCargandoCarrera(true);
      setNombreCarrera("");

      try {
        const { data, error } = await supabase
          .from("carreras")
          .select("nombre")
          .eq("id", carreraId)
          .maybeSingle();

        if (!vigente) return;

        if (error || !data?.nombre) {
          setNombreCarrera(
            "Carrera no disponible",
          );

          return;
        }

        setNombreCarrera(data.nombre);
      } catch {
        if (vigente) {
          setNombreCarrera(
            "Carrera no disponible",
          );
        }
      } finally {
        if (vigente) {
          setCargandoCarrera(false);
        }
      }
    }

    void consultarCarrera();

    return () => {
      vigente = false;
    };
  }, [mostrarCarrera, carreraId]);

  // ==================================================
  // NAVEGACIÓN Y ACCESIBILIDAD
  // ==================================================

  useEffect(() => {
    if (tema) {
      tituloDetalle.current?.focus();
    } else if (ultimoTema.current) {
      tarjetas.current[ultimoTema.current]?.focus();
    }
  }, [tema]);

  function abrirTema(actual) {
    ultimoTema.current = actual.id;

    setTema(actual);
  }

  function volverTemas() {
    setTema(null);
  }

  // ==================================================
  // RECURSOS REFERENCIALES
  // ==================================================

  const recursos = [
    {
      titulo: "Microvideos de aprendizaje",
      Icono: PlayCircle,
    },
    {
      titulo: "Materiales y guías de orientación",
      Icono: BookOpen,
    },
    {
      titulo: "Demostración práctica",
      Icono: MonitorPlay,
    },
    {
      titulo: "Evaluación de aprendizaje",
      Icono: ClipboardCheck,
    },
  ];

  return (
    <section className={styles.contenedor}>
      {/* ENCABEZADO PRINCIPAL */}

      <header className={styles.encabezado}>
        <div>
          <h1>
            Capacitación | {configuracion.titulo}
          </h1>

          {mostrarCarrera && (
            <p>
              {cargandoCarrera
                ? "Consultando carrera..."
                : nombreCarrera}
            </p>
          )}
        </div>
      </header>

      <div className={styles.demoArea}>
        {!tema ? (
          <>
            {/* PRESENTACIÓN */}

            <div className={styles.demoIntroduccion}>
              <p>
                Espacio de autoaprendizaje para
                fortalecer tus capacidades en el
                desempeño de tu rol.
              </p>
            </div>

            {/* ESTADO DEL MÓDULO */}

            <div className={styles.demoAviso}>
              <Construction
                size={20}
                aria-hidden="true"
              />

              <span>
                Módulo en construcción.
              </span>
            </div>

            {/* TEMARIO */}

            <div className={styles.demoTituloLista}>
              <h3>Temario</h3>

              <span>
                {configuracion.temas.length} temas
              </span>
            </div>

            {/* TARJETAS */}

            <div className={styles.demoGrilla}>
              {configuracion.temas.map((actual) => (
                <button
                  key={actual.id}
                  type="button"
                  className={styles.demoTarjeta}
                  ref={(el) => {
                    tarjetas.current[actual.id] = el;
                  }}
                  onClick={() => abrirTema(actual)}
                >
                  <PortadaTema
                    tema={actual}
                    carpeta={configuracion.carpeta}
                  />

                  <div
                    className={
                      styles.demoTarjetaCuerpo
                    }
                  >
                    <span
                      className={styles.demoNumero}
                    >
                      Tema{" "}
                      {String(actual.id).padStart(
                        2,
                        "0",
                      )}
                    </span>

                    <span
                      className={
                        styles.demoTituloTarjeta
                      }
                    >
                      {actual.titulo}
                    </span>

                    <span
                      className={styles.demoAcceso}
                    >
                      Ver tema

                      <ChevronRight
                        size={18}
                        aria-hidden="true"
                      />
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </>
        ) : (
          <>
            {/* VOLVER AL TEMARIO */}

            <button
              type="button"
              className={`${styles.secundario} ${styles.demoVolver}`}
              onClick={volverTemas}
            >
              <ArrowLeft
                size={18}
                aria-hidden="true"
              />

              Volver a los temas
            </button>

            {/* ENCABEZADO DEL TEMA */}

            <div
              className={styles.demoCabeceraTema}
            >
              <div
                className={styles.demoCabeceraImagen}
              >
                <PortadaTema
                  key={tema.id}
                  tema={tema}
                  carpeta={configuracion.carpeta}
                />
              </div>

              <div
                className={styles.demoCabeceraTexto}
              >
                <span className={styles.demoNumero}>
                  Tema{" "}
                  {String(tema.id).padStart(2, "0")}
                </span>

                <h2
                  ref={tituloDetalle}
                  tabIndex={-1}
                >
                  {tema.titulo}
                </h2>

                <div className={styles.demoEstado}>
                  <Construction
                    size={18}
                    aria-hidden="true"
                  />

                  Tema en construcción
                </div>
              </div>
            </div>

            {/* RECURSOS DE APRENDIZAJE */}

            <h3
              className={styles.demoRecursosTitulo}
            >
              Recursos de aprendizaje
            </h3>

            <div className={styles.demoGrilla}>
              {recursos.map(({ titulo, Icono }) => (
                <article
                  className={styles.demoRecurso}
                  key={titulo}
                >
                  <div
                    className={styles.demoRecursoIcono}
                  >
                    <Icono
                      size={32}
                      strokeWidth={1.6}
                      aria-hidden="true"
                    />
                  </div>

                  <h4>{titulo}</h4>

                  <p>En construcción</p>
                </article>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}

// ==================================================
// COMPONENTE PRINCIPAL
// CONSERVA LA LÓGICA FUNCIONAL EXISTENTE
// ==================================================

export default function Capacitacion() {
  const [datos, setDatos] = useState(null);
  const [vista, setVista] = useState("mi");

  const [historial, setHistorial] = useState([]);

  const [leccion, setLeccion] = useState(null);
  const [intento, setIntento] = useState(null);
  const [resultado, setResultado] = useState(null);

  const [indice, setIndice] = useState(0);

  const [ocupado, setOcupado] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  const [confirmacion, setConfirmacion] =
    useState(null);

  const bloqueo = useRef(false);
  const solicitud = useRef(0);

  // ==================================================
  // CARGAR CAPACITACIÓN
  // ==================================================

  const cargar = useCallback(async () => {
    const solicitudActual = ++solicitud.current;

    setCargando(true);
    setError("");
    setDatos(null);

    try {
      const actual = await api.miPrograma();

      if (
        solicitudActual !== solicitud.current
      ) {
        return;
      }

      if (!actual?.usuario) {
        setError(
          "No se pudo identificar al usuario.",
        );

        return;
      }

      if (
        !Object.prototype.hasOwnProperty.call(
          programasDemo,
          actual.usuario.rol,
        )
      ) {
        setError(
          "No tienes una capacitación asignada.",
        );

        return;
      }

      setDatos(actual);
      setVista("mi");
    } catch {
      if (
        solicitudActual === solicitud.current
      ) {
        setError(mensaje());
      }
    } finally {
      if (
        solicitudActual === solicitud.current
      ) {
        setCargando(false);
      }
    }
  }, []);

  useEffect(() => {
    void cargar();

    return () => {
      solicitud.current += 1;
    };
  }, [cargar]);

  async function ejecutar(fn) {
    if (MODO_DEMO || bloqueo.current) return;

    bloqueo.current = true;

    setOcupado(true);
    setError("");

    try {
      await fn();
    } catch {
      setError(mensaje());
    } finally {
      bloqueo.current = false;
      setOcupado(false);
    }
  }

  async function recargar() {
    const actual = await api.miPrograma();

    setDatos(actual);

    return actual;
  }

  // ==================================================
  // NAVEGACIÓN EXISTENTE
  // ==================================================

  const irMi = () =>
    ejecutar(async () => {
      await recargar();

      setVista("mi");
    });

  const irHistorial = () =>
    ejecutar(async () => {
      setHistorial(await api.miHistorial());

      setVista("historial");
    });

  // ==================================================
  // LECCIONES Y PROGRESO
  // LÓGICA CONSERVADA
  // ==================================================

  const abrirLeccion = (l) =>
    ejecutar(async () => {
      await api.registrarProgreso(l.id);

      setLeccion(l);
      setVista("leccion");
    });

  const completar = () =>
    ejecutar(async () => {
      await api.registrarProgreso(
        leccion.id,
        100,
        null,
        true,
      );

      await recargar();

      setVista("mi");
    });

  // ==================================================
  // EVALUACIÓN
  // LÓGICA CONSERVADA
  // ==================================================

  const iniciar = () =>
    ejecutar(async () => {
      const i = await api.iniciarEvaluacion(
        datos.evaluacion.id,
      );

      setIntento(i);

      setIndice(
        Math.max(
          0,
          i.preguntas.findIndex(
            (p) => p.opcion_seleccionada == null,
          ),
        ),
      );

      setVista("examen");
    });

  const guardar = (opcion) =>
    ejecutar(async () => {
      const p = intento.preguntas[indice];

      const r = await api.guardarRespuesta(
        intento.intento_id,
        p.id,
        opcion,
      );

      setIntento((i) => ({
        ...i,

        preguntas_respondidas:
          r.preguntas_respondidas,

        preguntas: i.preguntas.map((q) =>
          q.id === p.id
            ? {
                ...q,
                opcion_seleccionada: opcion,
              }
            : q,
        ),
      }));
    });

  const verResultado = (id) =>
    ejecutar(async () => {
      setResultado(
        await api.consultarResultado(id),
      );

      setVista("resultado");
    });

  const finalizar = () => {
    if (MODO_DEMO) return;

    setConfirmacion("finalizar");
  };

  const cancelar = () => {
    if (MODO_DEMO) return;

    setConfirmacion("cancelar");
  };

  const confirmarOperacion = () => {
    const accion = confirmacion;

    setConfirmacion(null);

    if (
      MODO_DEMO ||
      !intento ||
      !accion
    ) {
      return;
    }

    void ejecutar(async () => {
      if (accion === "finalizar") {
        const r = await api.finalizarEvaluacion(
          intento.intento_id,
        );

        setResultado(r);
        setVista("resultado");

        setResultado(
          await api.consultarResultado(
            intento.intento_id,
          ),
        );
      } else {
        await api.cancelarIntento(
          intento.intento_id,
        );

        await recargar();

        setVista("mi");
      }
    });
  };

  // ==================================================
  // ESTADOS DERIVADOS
  // ==================================================

  const puedeConsultarSeguimiento =
    datos?.usuario?.rol === "admin_carrera";

  const evaluacion = datos?.evaluacion;

  const agotados =
    evaluacion?.max_intentos != null &&
    evaluacion.intentos_realizados >=
      evaluacion.max_intentos &&
    !evaluacion.intento_en_progreso;

  const pregunta = intento?.preguntas?.[indice];

  // ==================================================
  // DEMO PARA LOS TRES ROLES
  // ==================================================

  if (
    MODO_DEMO &&
    !cargando &&
    !error &&
    datos?.usuario &&
    Object.prototype.hasOwnProperty.call(
      programasDemo,
      datos.usuario.rol,
    )
  ) {
    return (
      <CapacitacionPorRol
        key={`${datos.usuario.id}-${datos.usuario.rol}-${datos.usuario.carrera_id ?? ""}`}
        usuario={datos.usuario}
      />
    );
  }

  // ==================================================
  // INTERFAZ FUNCIONAL EXISTENTE
  //
  // Se conserva para la siguiente etapa.
  // No se muestra mientras MODO_DEMO sea true.
  // ==================================================

  return (
    <section className={styles.contenedor}>
      <header className={styles.encabezado}>
        <div>
          <h1>
            Capacitación
            {datos?.usuario?.rol
              ? ` | ${roles[datos.usuario.rol]}`
              : ""}
          </h1>
        </div>
      </header>

      {error && (
        <div
          role="alert"
          className={styles.error}
        >
          {error}
        </div>
      )}

      {cargando ? (
        <p
          role="status"
          className={styles.estado}
        >
          Consultando capacitación...
        </p>
      ) : !datos ? (
        <div className={styles.acciones}>
          <button
            type="button"
            className={styles.boton}
            onClick={cargar}
          >
            Intentar nuevamente
          </button>
        </div>
      ) : MODO_DEMO ? (
        <div className={styles.tarjeta}>
          <p>
            No se pudo mostrar la capacitación.
          </p>

          <button
            type="button"
            className={styles.secundario}
            onClick={cargar}
          >
            Intentar nuevamente
          </button>
        </div>
      ) : (
        <>
          {/* NAVEGACIÓN FUNCIONAL */}

          <nav
            className={styles.navegacion}
            aria-label="Secciones de capacitación"
          >
            <button
              type="button"
              disabled={ocupado}
              aria-current={
                ["mi", "leccion", "examen"].includes(
                  vista,
                )
                  ? "page"
                  : undefined
              }
              onClick={irMi}
            >
              <BookOpen size={18} />

              Mi capacitación
            </button>

            <button
              type="button"
              disabled={ocupado}
              aria-current={
                ["historial", "resultado"].includes(
                  vista,
                )
                  ? "page"
                  : undefined
              }
              onClick={irHistorial}
            >
              <History size={18} />

              Mi historial
            </button>

            {puedeConsultarSeguimiento && (
              <button
                type="button"
                disabled={ocupado}
                aria-current={
                  vista === "seguimiento"
                    ? "page"
                    : undefined
                }
                onClick={() => {
                  setError("");
                  setVista("seguimiento");
                }}
              >
                <ChartNoAxesCombined size={18} />

                Seguimiento
              </button>
            )}
          </nav>

          {/* MI CAPACITACIÓN */}

          {vista === "mi" &&
            (!datos.disponible ? (
              <div className={styles.tarjeta}>
                <h2>Mi capacitación</h2>

                <p>{datos.mensaje}</p>
              </div>
            ) : (
              <>
                <div className={styles.tarjeta}>
                  <h2>
                    <GraduationCap size={22} />

                    {datos.programa.titulo}
                  </h2>

                  <p>
                    {datos.programa.descripcion}
                  </p>

                  {/* PROGRESO DE CAPACITACIÓN */}

                  <label htmlFor="cap-avance">
                    Mi avance:{" "}
                    {datos.progreso.porcentaje}%
                  </label>

                  <progress
                    id="cap-avance"
                    max="100"
                    value={
                      datos.progreso.porcentaje
                    }
                  />

                  <p>
                    {
                      datos.progreso
                        .lecciones_completadas
                    }{" "}
                    de{" "}
                    {datos.progreso.total_lecciones}{" "}
                    lecciones obligatorias completadas
                  </p>
                </div>

                {/* TEMAS Y LECCIONES */}

                {datos.temas.map((t) => (
                  <div
                    className={styles.tarjeta}
                    key={t.id}
                  >
                    <h2>
                      {t.orden}. {t.titulo}
                    </h2>

                    {t.descripcion && (
                      <p>{t.descripcion}</p>
                    )}

                    {t.lecciones.map((l) => (
                      <button
                        type="button"
                        className={styles.leccion}
                        key={l.id}
                        disabled={ocupado}
                        onClick={() =>
                          abrirLeccion(l)
                        }
                      >
                        {l.progreso.estado ===
                        "completada" ? (
                          <CheckCircle size={22} />
                        ) : (
                          <PlayCircle size={22} />
                        )}

                        <span>
                          <strong>
                            {l.titulo}
                          </strong>

                          <small>
                            {l.obligatoria
                              ? "Obligatoria"
                              : "Opcional"}

                            {" · "}

                            {l.progreso.estado.replaceAll(
                              "_",
                              " ",
                            )}
                          </small>
                        </span>
                      </button>
                    ))}
                  </div>
                ))}

                {/* EVALUACIÓN FINAL */}

                {evaluacion && (
                  <div className={styles.tarjeta}>
                    <h2>
                      <ClipboardCheck size={22} />

                      {evaluacion.titulo}
                    </h2>

                    <p>
                      {evaluacion.descripcion}
                    </p>

                    <p>
                      Nota mínima:{" "}
                      {evaluacion.nota_minima}%

                      {" · "}

                      Intentos finalizados:{" "}
                      {evaluacion.intentos_realizados}

                      {evaluacion.max_intentos != null
                        ? ` de ${evaluacion.max_intentos}`
                        : ""}
                    </p>

                    {evaluacion.mejor_calificacion !=
                      null && (
                      <p>
                        Mejor calificación:{" "}
                        {
                          evaluacion.mejor_calificacion
                        }%

                        {evaluacion.aprobado
                          ? " · Aprobado"
                          : ""}
                      </p>
                    )}

                    <button
                      type="button"
                      className={styles.boton}
                      disabled={
                        ocupado ||
                        !evaluacion.habilitada ||
                        agotados
                      }
                      onClick={iniciar}
                    >
                      {evaluacion.intento_en_progreso
                        ? "Continuar evaluación"
                        : "Iniciar evaluación"}
                    </button>

                    {!evaluacion.habilitada && (
                      <p>
                        Completa las lecciones
                        obligatorias para habilitar el
                        examen.
                      </p>
                    )}

                    {agotados && (
                      <p>
                        Alcanzaste el límite de
                        intentos.
                      </p>
                    )}
                  </div>
                )}
              </>
            ))}

          {/* LECCIÓN */}

          {vista === "leccion" && leccion && (
            <div className={styles.tarjeta}>
              <button
                type="button"
                className={styles.secundario}
                disabled={ocupado}
                onClick={irMi}
              >
                <ArrowLeft size={17} />

                Volver al temario
              </button>

              <h2>{leccion.titulo}</h2>

              <p>{leccion.descripcion}</p>

              {/* MICROVIDEO */}

              {leccion.video_ruta ? (
                <MaterialPrivado
                  tipo="video"
                  ruta={leccion.video_ruta}
                  className={styles.video}
                />
              ) : videoEmbed(leccion.video_url) ? (
                <iframe
                  className={styles.video}
                  src={videoEmbed(
                    leccion.video_url,
                  )}
                  title={leccion.titulo}
                  allow="encrypted-media; picture-in-picture; fullscreen"
                  allowFullScreen
                  referrerPolicy="strict-origin-when-cross-origin"
                />
              ) : (
                seguro(leccion.video_url) && (
                  <p>
                    <a
                      href={seguro(
                        leccion.video_url,
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Abrir video de capacitación
                    </a>
                  </p>
                )
              )}

              {/* CONTENIDO DE APRENDIZAJE */}

              {leccion.contenido && (
                <div className={styles.markdown}>
                  <ReactMarkdown>
                    {leccion.contenido}
                  </ReactMarkdown>
                </div>
              )}

              {/* MATERIAL COMPLEMENTARIO */}

              {leccion.recurso_ruta && (
                <MaterialPrivado
                  tipo="recurso"
                  ruta={leccion.recurso_ruta}
                />
              )}

              {seguro(leccion.recurso_url) && (
                <p>
                  <a
                    href={seguro(
                      leccion.recurso_url,
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Consultar recurso complementario
                  </a>
                </p>
              )}

              {/* REGISTRAR PROGRESO */}

              <button
                type="button"
                className={styles.boton}
                disabled={ocupado}
                onClick={
                  leccion.progreso.estado ===
                  "completada"
                    ? irMi
                    : completar
                }
              >
                {leccion.progreso.estado ===
                "completada"
                  ? "Volver al temario"
                  : "Marcar como completada"}
              </button>
            </div>
          )}

          {/* EXAMEN */}

          {vista === "examen" && pregunta && (
            <div className={styles.tarjeta}>
              <h2>
                Evaluación de conocimientos
              </h2>

              <p>
                Pregunta {indice + 1} de{" "}
                {intento.total_preguntas}

                {" · "}

                {intento.preguntas_respondidas}{" "}
                respondidas
              </p>

              <progress
                max={intento.total_preguntas}
                value={
                  intento.preguntas_respondidas
                }
                aria-label="Avance de la evaluación"
              />

              <fieldset
                disabled={ocupado}
                className={styles.pregunta}
              >
                <legend>
                  {pregunta.enunciado}
                </legend>

                {pregunta.opciones.map((o) => (
                  <label key={o.id}>
                    <input
                      type="radio"
                      name={`pregunta-${pregunta.id}`}
                      checked={
                        pregunta.opcion_seleccionada ===
                        o.id
                      }
                      onChange={() =>
                        guardar(o.id)
                      }
                    />

                    {o.texto}
                  </label>
                ))}
              </fieldset>

              <div className={styles.acciones}>
                <button
                  type="button"
                  className={styles.secundario}
                  disabled={
                    ocupado || indice === 0
                  }
                  onClick={() =>
                    setIndice((n) => n - 1)
                  }
                >
                  Anterior
                </button>

                <button
                  type="button"
                  className={styles.secundario}
                  disabled={
                    ocupado ||
                    indice ===
                      intento.preguntas.length - 1
                  }
                  onClick={() =>
                    setIndice((n) => n + 1)
                  }
                >
                  Siguiente
                </button>

                <button
                  type="button"
                  className={styles.boton}
                  disabled={
                    ocupado ||
                    intento.preguntas_respondidas !==
                      intento.total_preguntas
                  }
                  onClick={finalizar}
                >
                  Finalizar evaluación
                </button>
              </div>

              <div className={styles.acciones}>
                <button
                  type="button"
                  className={styles.secundario}
                  disabled={ocupado}
                  onClick={irMi}
                >
                  Salir y continuar después
                </button>

                <button
                  type="button"
                  className={styles.secundario}
                  disabled={ocupado}
                  onClick={cancelar}
                >
                  Cancelar intento
                </button>
              </div>
            </div>
          )}

          {/* HISTORIAL */}

          {vista === "historial" && (
            <div className={styles.tarjeta}>
              <h2>Mi historial</h2>

              {!historial.length && (
                <p>
                  Aún no tienes evaluaciones
                  finalizadas o canceladas.
                </p>
              )}

              {historial.map((i) => (
                <div
                  className={styles.fila}
                  key={i.intento_id}
                >
                  <div>
                    <strong>
                      {i.programa} · versión{" "}
                      {i.version_programa}
                    </strong>

                    <p>
                      Intento {i.numero_intento}

                      {" · "}

                      {fecha(i.finalizado_en)}

                      {" · "}

                      {i.estado === "cancelado"
                        ? "Cancelado"
                        : `${i.calificacion}% · ${
                            i.aprobado
                              ? "Aprobado"
                              : "Por reforzar"
                          }`}
                    </p>
                  </div>

                  {i.estado === "finalizado" && (
                    <button
                      type="button"
                      className={styles.secundario}
                      disabled={ocupado}
                      onClick={() =>
                        verResultado(
                          i.intento_id,
                        )
                      }
                    >
                      Ver resultado
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* RESULTADOS */}

          {vista === "resultado" && resultado && (
            <div className={styles.tarjeta}>
              <button
                type="button"
                className={styles.secundario}
                disabled={ocupado}
                onClick={irHistorial}
              >
                <ArrowLeft size={17} />

                Mi historial
              </button>

              <h2>
                Resultado de mi evaluación
              </h2>

              <p className={styles.nota}>
                {resultado.calificacion}%
              </p>

              <p>
                {resultado.aprobado
                  ? "Aprobado"
                  : "Necesitas reforzar tus conocimientos"}

                {" · "}

                Nota mínima: {resultado.nota_minima}%
              </p>

              {/* DIAGNÓSTICO POR TEMAS */}

              {resultado.diagnostico_temas?.length >
                0 && (
                <>
                  <h3>
                    Comprensión por temas
                  </h3>

                  {resultado.diagnostico_temas.map(
                    (t, i) => (
                      <div key={t.tema_id ?? i}>
                        <p>
                          {t.tema}:{" "}
                          {t.porcentaje}%

                          {t.requiere_refuerzo
                            ? " · Requiere refuerzo"
                            : ""}
                        </p>

                        <progress
                          max="100"
                          value={t.porcentaje}
                          aria-label={t.tema}
                        />
                      </div>
                    ),
                  )}
                </>
              )}

              {/* RETROALIMENTACIÓN */}

              {resultado.detalle_respuestas?.length >
                0 && (
                <>
                  <h3>
                    Retroalimentación
                  </h3>

                  {resultado.detalle_respuestas.map(
                    (r) => (
                      <div
                        className={styles.fila}
                        key={r.pregunta_id}
                      >
                        <div>
                          <strong>
                            {r.enunciado}
                          </strong>

                          <p>
                            Tu respuesta:{" "}
                            {r.respuesta_elegida}
                          </p>

                          <p>
                            Respuesta correcta:{" "}
                            {r.respuesta_correcta}
                          </p>

                          <p>
                            {r.explicacion}
                          </p>
                        </div>
                      </div>
                    ),
                  )}
                </>
              )}

              {!resultado.detalle_respuestas && (
                <button
                  type="button"
                  disabled={ocupado}
                  className={styles.secundario}
                  onClick={() =>
                    verResultado(
                      resultado.intento_id,
                    )
                  }
                >
                  Consultar diagnóstico completo
                </button>
              )}
            </div>
          )}

          {/* SEGUIMIENTO DE CAPACITACIÓN */}

          {vista === "seguimiento" &&
            puedeConsultarSeguimiento && (
              <SeguimientoCapacitacion />
            )}

          {ocupado && (
            <p
              role="status"
              className={styles.estado}
            >
              Guardando o consultando información...
            </p>
          )}
        </>
      )}

      {/* CONFIRMACIÓN DE EVALUACIONES */}

      {!MODO_DEMO && confirmacion && (
        <ConfirmacionCapacitacion
          titulo={
            confirmacion === "finalizar"
              ? "Finalizar evaluación"
              : "Cancelar intento"
          }
          mensaje={
            confirmacion === "finalizar"
              ? "Al finalizar, sus respuestas quedarán registradas y no podrán modificarse."
              : "Este intento quedará cancelado. Si desea conservar sus respuestas, puede volver y continuar después."
          }
          accion={
            confirmacion === "finalizar"
              ? "Finalizar evaluación"
              : "Cancelar intento"
          }
          peligro={
            confirmacion === "cancelar"
          }
          onCancelar={() =>
            setConfirmacion(null)
          }
          onConfirmar={
            confirmarOperacion
          }
        />
      )}
    </section>
  );
}