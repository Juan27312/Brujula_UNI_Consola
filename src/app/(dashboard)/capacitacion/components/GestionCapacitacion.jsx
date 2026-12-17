"use client";

import { useEffect, useRef, useState } from "react";

import {
  UsersRound,
  GraduationCap,
  BookOpen,
  Plus,
  Pencil,
  Trash2,
  ArrowLeft,
  ChevronRight,
  ListTree,
  PlayCircle,
  ClipboardCheck,
  Send,
  X,
} from "lucide-react";

import ListaOrdenable from "./ListaOrdenable";
import MaterialPrivado from "./MaterialPrivado";
import LimpiezaMateriales from "./LimpiezaMateriales";
import ConfirmacionCapacitacion from "./ConfirmacionCapacitacion";
import {
  subirMaterial,
  capacitacionService as api,
} from "../services/capacitacionService";

import GestionEvaluaciones from "./GestionEvaluaciones";

import styles from "./GestionCapacitacion.module.css";

const ROLES = [
  {
    id: "admin_carrera",
    nombre: "Administrador por carrera",
    icono: UsersRound,
  },
  {
    id: "mentor",
    nombre: "Mentor",
    icono: GraduationCap,
  },
];

const ESTADOS = {
  borrador: "Borrador",
  publicado: "Publicado",
  archivado: "Archivado",
};

const FORMULARIOS = {
  programa: {
    titulo: "",
    descripcion: "",
  },

  tema: {
    titulo: "",
    descripcion: "",
  },

  leccion: {
    titulo: "",
    descripcion: "",
    contenido: "",
    video_url: "",
    recurso_url: "",
    video_ruta: "",
    recurso_ruta: "",
    obligatoria: true,
    activo: true,
  },
};

const NOMBRES = {
  programa: "programa",
  tema: "tema",
  leccion: "lección",
};

// ==================================================
// COMPONENTES AUXILIARES
// ==================================================

function Estado({ estado }) {
  return (
    <span className={styles.estado} data-estado={estado}>
      {ESTADOS[estado] || estado}
    </span>
  );
}

function Campo({
  etiqueta,
  valor,
  onChange,
  requerido = false,
  multilinea = false,
  tipo = "text",
  placeholder = "",
  maxLength,
  min,
  disabled = false,
}) {
  const propiedades = {
    value: valor ?? "",
    onChange: (e) => onChange(e.target.value),
    required: requerido,
    placeholder,
    maxLength,
    disabled,
  };

  return (
    <label className={styles.campo}>
      <span>
        {etiqueta}
        {requerido && " *"}
      </span>

      {multilinea ? (
        <textarea {...propiedades} rows={4} />
      ) : (
        <input {...propiedades} type={tipo} min={min} />
      )}
    </label>
  );
}

function Boton({
  children,
  onClick,
  icono: Icono,
  principal = false,
  peligro = false,
  disabled = false,
  tipo = "button",
}) {
  return (
    <button
      type={tipo}
      className={
        principal
          ? styles.botonPrincipal
          : peligro
            ? styles.botonPeligro
            : styles.boton
      }
      onClick={onClick}
      disabled={disabled}
    >
      {Icono && <Icono size={17} aria-hidden="true" />}

      {children}
    </button>
  );
}

// ==================================================
// COMPONENTE PRINCIPAL
// ==================================================

export default function GestionCapacitacion() {
  const [programas, setProgramas] = useState([]);

  const [rol, setRol] = useState(null);
  const [programaId, setProgramaId] = useState(null);
  const [temaId, setTemaId] = useState(null);

  const [seccion, setSeccion] = useState("temario");

  const [formulario, setFormulario] = useState(null);

  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [carga, setCarga] = useState(null);
  const [confirmacion, setConfirmacion] = useState(null);

  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");

  const bloqueo = useRef(false);
  const avisoTimer = useRef(null);

  // ==================================================
  // CARGAR PROGRAMAS
  // ==================================================

  async function cargarProgramas() {
    const datos = await api.listarProgramas();

    if (!Array.isArray(datos)) {
      throw new Error("No se recibió una lista válida de programas.");
    }

    const permitidos = datos.filter((p) => ROLES.some((r) => r.id === p.rol));
    setProgramas(permitidos);

    return permitidos;
  }

  async function cargar() {
    setCargando(true);
    setError("");

    try {
      await cargarProgramas();
    } catch (e) {
      setError(e?.message || "No se pudieron consultar los programas.");
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    void cargar();

    return () => {
      clearTimeout(avisoTimer.current);
    };
  }, []);

  function mostrarAviso(texto) {
    clearTimeout(avisoTimer.current);

    setAviso(texto);

    avisoTimer.current = setTimeout(() => setAviso(""), 7000);
  }

  // ==================================================
  // OPERACIONES PROTEGIDAS
  // ==================================================

  async function ejecutar(operacion) {
    if (bloqueo.current) return;

    bloqueo.current = true;

    setGuardando(true);
    setError("");

    try {
      await operacion();
    } catch (e) {
      setError(e?.message || "No se pudo completar la operación.");
    } finally {
      bloqueo.current = false;
      setGuardando(false);
      setCarga(null);
    }
  }

  // ==================================================
  // ESTADOS DERIVADOS
  // ==================================================

  const rolActual = ROLES.find((r) => r.id === rol);

  const programasRol = programas.filter((p) => p.rol === rol);

  const programa = programas.find((p) => p.id === programaId);

  const temas = [...(programa?.temas ?? [])].sort((a, b) => a.orden - b.orden);

  async function ordenar(tipo, grupo, anterior, nuevo) {
    await ejecutar(async () => {
      const { ordenarContenido } =
        await import("../services/capacitacionService");
      await ordenarContenido(programa.id, tipo, grupo, anterior, nuevo);
      await cargarProgramas();
      mostrarAviso("Orden actualizado correctamente.");
    });
  }

  const tema = temas.find((t) => t.id === temaId);

  const editable = programa?.estado === "borrador";

  const cantidadLecciones = temas.reduce(
    (total, t) => total + (t.lecciones?.length ?? 0),
    0,
  );

  // ==================================================
  // NAVEGACIÓN
  // ==================================================

  function seleccionarRol(id) {
    setRol(id);
    setProgramaId(null);
    setTemaId(null);
    setSeccion("temario");
    setFormulario(null);
    setError("");
  }

  function seleccionarPrograma(id) {
    setProgramaId(id);
    setTemaId(null);
    setSeccion("temario");
    setFormulario(null);
    setError("");
  }

  function volver() {
    setError("");
    setFormulario(null);

    if (temaId != null) {
      setTemaId(null);
      return;
    }

    if (programaId != null) {
      setProgramaId(null);
      setSeccion("temario");
      return;
    }

    setRol(null);
  }

  // ==================================================
  // FORMULARIOS
  // ==================================================

  function abrirFormulario(tipo, registro = null) {
    if (guardando) return;

    setError("");

    const valores = {
      ...FORMULARIOS[tipo],
    };

    if (registro) {
      Object.keys(valores).forEach((campo) => {
        valores[campo] = registro[campo] ?? FORMULARIOS[tipo][campo];
      });
    }

    setFormulario({
      tipo,
      id: registro?.id ?? null,
      programaId: programaId,
      temaId: temaId,
      rol,
      valores,
      archivos: {},
    });
  }

  function cambiarCampo(campo, valor) {
    setFormulario((actual) =>
      actual
        ? {
            ...actual,
            valores: {
              ...actual.valores,
              [campo]: valor,
            },
          }
        : actual,
    );
  }

  function seleccionarArchivo(tipo, archivo) {
    if (!archivo || guardando) return;
    const mime = tipo === "video" ? "video/mp4" : "application/pdf";
    const ext = tipo === "video" ? ".mp4" : ".pdf";
    if (
      archivo.type !== mime ||
      !archivo.name.toLowerCase().endsWith(ext) ||
      !archivo.size ||
      archivo.size > 50 * 1024 * 1024
    ) {
      setError(
        `Seleccione un archivo ${ext.slice(1).toUpperCase()} válido de hasta 50 MB.`,
      );
      return;
    }
    setError("");
    setFormulario((f) => ({
      ...f,
      archivos: { ...f.archivos, [tipo]: archivo },
      valores: {
        ...f.valores,
        [`${tipo}_ruta`]: "",
        ...(tipo === "video" ? { video_url: "" } : {}),
      },
    }));
  }
  function retirarArchivo(tipo) {
    setFormulario((f) => ({
      ...f,
      archivos: { ...f.archivos, [tipo]: null },
      valores: { ...f.valores, [`${tipo}_ruta`]: "" },
    }));
  }

  function cerrarFormulario() {
    if (guardando) return;

    setFormulario(null);
    setError("");
  }

  // ==================================================
  // GUARDAR PROGRAMA, TEMA O LECCIÓN
  // ==================================================

  async function guardarFormulario(evento) {
    evento.preventDefault();

    if (!formulario) return;

    await ejecutar(async () => {
      const f = formulario;

      const datos = {
        ...f.valores,
        titulo: f.valores.titulo.trim(),
        descripcion: f.valores.descripcion.trim(),
      };

      if (!datos.titulo) {
        throw new Error("Ingresa un título válido.");
      }

      const accion = f.id == null ? "crear" : "editar";

      let resultado;

      if (f.tipo === "programa") {
        if (accion === "crear") {
          datos.rol = f.rol;
        }

        resultado = await api.gestionarPrograma(accion, f.id, datos);
      }

      if (f.tipo === "tema") {
        resultado = await api.gestionarTema(accion, f.programaId, f.id, datos);
      }

      if (f.tipo === "leccion") {
        datos.contenido = datos.contenido.trim();

        datos.video_url = datos.video_url.trim() || null;

        datos.recurso_url = datos.recurso_url.trim() || null;

        datos.video_ruta = datos.video_ruta || null;
        datos.recurso_ruta = datos.recurso_ruta || null;

        if (
          !datos.contenido &&
          !datos.video_url &&
          !datos.recurso_url &&
          !datos.video_ruta &&
          !datos.recurso_ruta &&
          !f.archivos.video &&
          !f.archivos.recurso
        ) {
          throw new Error("Incorpora al menos un contenido, video o recurso.");
        }

        for (const url of [datos.video_url, datos.recurso_url]) {
          if (!url) continue;

          let valida = false;

          try {
            const u = new URL(url);

            valida = u.protocol === "https:" && !u.username && !u.password;
          } catch {
            valida = false;
          }

          if (!valida) {
            throw new Error("Los enlaces deben utilizar HTTPS.");
          }
        }

        if (datos.video_url && (datos.video_ruta || f.archivos.video))
          throw new Error("Seleccione un archivo o un enlace para el video.");
        for (const tipo of ["video", "recurso"]) {
          if (!f.archivos[tipo]) continue;
          setCarga({ tipo, porcentaje: 0 });
          datos[`${tipo}_ruta`] = await subirMaterial(
            f.programaId,
            tipo,
            f.archivos[tipo],
            (porcentaje) => setCarga({ tipo, porcentaje }),
          );
          setFormulario((actual) =>
            actual
              ? {
                  ...actual,
                  archivos: { ...actual.archivos, [tipo]: null },
                  valores: {
                    ...actual.valores,
                    [`${tipo}_ruta`]: datos[`${tipo}_ruta`],
                  },
                }
              : actual,
          );
        }

        resultado = await api.gestionarLeccion(accion, f.temaId, f.id, datos);
      }

      setFormulario(null);

      await cargarProgramas();

      if (
        f.tipo === "programa" &&
        accion === "crear" &&
        resultado?.id != null
      ) {
        seleccionarPrograma(resultado.id);
      }

      mostrarAviso(
        accion === "crear"
          ? "Registro creado correctamente."
          : "Cambios guardados correctamente.",
      );
    });
  }

  // ==================================================
  // ELIMINAR REGISTROS
  // ==================================================

  function eliminar(tipo, registro) {
    if (!editable || guardando) return;

    setConfirmacion({
      titulo: "Eliminar registro",
      mensaje: `¿Eliminar ${NOMBRES[tipo]} «${registro.titulo}»? Esta acción no se puede deshacer.`,
      accion: () => {
        setConfirmacion(null);
        void ejecutar(async () => {
          if (tipo === "programa") {
            await api.gestionarPrograma("eliminar", registro.id);

            setProgramaId(null);
            setTemaId(null);
          }

          if (tipo === "tema") {
            await api.gestionarTema("eliminar", programaId, registro.id);

            setTemaId(null);
          }

          if (tipo === "leccion") {
            await api.gestionarLeccion("eliminar", temaId, registro.id);
          }

          await cargarProgramas();

          mostrarAviso("Registro eliminado correctamente.");
        });
      },
    });
  }

  // ==================================================
  // PUBLICAR PROGRAMA
  // ==================================================

  function publicar() {
    if (!editable || guardando) return;

    setConfirmacion({
      titulo: "Publicar programa",
      mensaje:
        "El programa estará disponible para los participantes de este rol. Esta versión no podrá editarse después de publicar. Si existe una versión anterior vigente, se archivará según las validaciones del sistema.",
      accion: () => {
        setConfirmacion(null);
        void ejecutar(async () => {
          await api.publicarPrograma(programa.id);

          await cargarProgramas();

          mostrarAviso("Programa publicado correctamente.");
        });
      },
    });
  }

  // ==================================================
  // CARGA INICIAL
  // ==================================================

  if (cargando) {
    return (
      <div className={styles.panel} role="status">
        Consultando programas de capacitación...
      </div>
    );
  }

  // ==================================================
  // INTERFAZ PRINCIPAL
  // ==================================================

  return (
    <section className={styles.contenedor}>
      <header className={styles.encabezado}>
        <div>
          <h2>{rol ? "Gestionar capacitación" : "Programas de formación"}</h2>

          <p>
            Organice y publique los programas de capacitación de Brújula UNI.
          </p>
        </div>
      </header>

      {error && !formulario && (
        <div role="alert" className={styles.error}>
          <p>{error}</p>

          <Boton onClick={cargar} disabled={guardando}>
            Actualizar información
          </Boton>
        </div>
      )}

      {aviso && (
        <div
          role="status"
          className={styles.aviso}
          style={{
            position: "fixed",
            bottom: 24,
            right: 24,
            zIndex: 160,
            maxWidth: "min(420px,calc(100vw - 48px))",
            boxShadow: "0 8px 28px #26252522",
          }}
        >
          {aviso}
        </div>
      )}

      {/* NAVEGACIÓN INTERNA */}

      {rol && (
        <div className={styles.ruta}>
          <Boton icono={ArrowLeft} onClick={volver} disabled={guardando}>
            Volver
          </Boton>

          <span>{rolActual?.nombre}</span>

          {programa && (
            <>
              <ChevronRight size={16} />

              <span>{programa.titulo}</span>
            </>
          )}

          {tema && (
            <>
              <ChevronRight size={16} />

              <span>{tema.titulo}</span>
            </>
          )}
        </div>
      )}

      {/* NIVEL 1: SELECCIÓN DE ROL */}

      {!rol && (
        <div className={styles.vistaRoles}>
          <section className={styles.portada} aria-label="Resumen de programas">
            <div className={styles.portadaTexto}>
              <span className={styles.portadaEtiqueta}>
                Formación institucional
              </span>
              <h3>Centro de capacitación</h3>
              <p>
                Organice los programas de formación y sus contenidos según el
                rol de cada participante.
              </p>
            </div>
            <div className={styles.metricas}>
              <div className={styles.metrica}>
                <strong>
                  {programas.filter((p) => p.estado === "publicado").length}
                </strong>
                <span>Programas vigentes</span>
              </div>
              <div className={styles.metrica}>
                <strong>
                  {programas.filter((p) => p.estado === "borrador").length}
                </strong>
                <span>En preparación</span>
              </div>
              <div className={styles.metrica}>
                <strong>{ROLES.length}</strong>
                <span>Roles de formación</span>
              </div>
            </div>
          </section>
          <h3 className={styles.tituloRutas}>Programas por rol</h3>
          <div className={styles.roles}>
            {ROLES.map((r) => {
              const Icono = r.icono;

              const registros = programas.filter((p) => p.rol === r.id);

              const publicado = registros.find((p) => p.estado === "publicado");

              return (
                <button
                  type="button"
                  key={r.id}
                  className={styles.tarjetaRol}
                  data-rol={r.id}
                  onClick={() => seleccionarRol(r.id)}
                  disabled={guardando}
                >
                  <span className={styles.iconoRol}>
                    <Icono size={27} />
                  </span>

                  <span className={styles.infoRol}>
                    <strong>{r.nombre}</strong>

                    <small>
                      {registros.length === 1
                        ? "1 programa registrado"
                        : `${registros.length} programas registrados`}
                    </small>

                    <small>
                      {publicado
                        ? `Vigente: versión ${publicado.version}`
                        : registros.some((p) => p.estado === "borrador")
                          ? "En preparación · Sin programa vigente"
                          : "Sin programa vigente"}
                    </small>
                  </span>

                  <span className={styles.pieRol}>
                    Gestionar programas <ChevronRight size={20} />
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {!rol && <LimpiezaMateriales disabled={guardando} />}

      {/* NIVEL 2: PROGRAMAS DEL ROL */}

      {rol && !programa && (
        <div className={styles.panel}>
          <div className={styles.encabezado}>
            <div>
              <h3>{rolActual?.nombre}</h3>

              <p>Programas y versiones.</p>
            </div>

            {programasRol.length > 0 && (
              <Boton
                icono={Plus}
                principal
                disabled={guardando}
                onClick={() => abrirFormulario("programa")}
              >
                Nuevo programa
              </Boton>
            )}
          </div>

          {programasRol.length === 0 && (
            <div className={styles.vacio}>
              <BookOpen size={34} />

              <strong>Todavía no hay programas</strong>

              <p>Crea el primer programa de capacitación para este rol.</p>
            </div>
          )}

          {programasRol.length === 0 && (
            <button
              type="button"
              className={styles.botonPrincipal}
              style={{ width: "100%", justifySelf: "stretch" }}
              disabled={guardando}
              onClick={() => abrirFormulario("programa")}
            >
              <Plus size={17} aria-hidden="true" />
              Nuevo programa
            </button>
          )}

          {programasRol.map((p) => (
            <article className={styles.registro} key={p.id}>
              <div className={styles.encabezado}>
                <div>
                  <h4>{p.titulo}</h4>

                  <p>Versión {p.version}</p>
                </div>

                <Estado estado={p.estado} />
              </div>

              {p.descripcion && <p>{p.descripcion}</p>}

              <p>{p.temas?.length ?? 0} temas</p>

              <Boton
                icono={ChevronRight}
                disabled={guardando}
                onClick={() => seleccionarPrograma(p.id)}
              >
                {p.estado === "borrador"
                  ? "Gestionar programa"
                  : "Consultar programa"}
              </Boton>
            </article>
          ))}
        </div>
      )}

      {/* NIVEL 3: PROGRAMA SELECCIONADO */}

      {programa && !tema && (
        <>
          <div className={styles.panel}>
            <div className={styles.encabezado}>
              <div>
                <h3>{programa.titulo}</h3>

                <p>
                  {rolActual?.nombre}
                  {" · "}
                  Versión {programa.version}
                </p>
              </div>

              <Estado estado={programa.estado} />
            </div>

            <p>{programa.descripcion}</p>

            <div className={styles.resumen}>
              <span>
                <ListTree size={19} />
                {temas.length} temas
              </span>

              <span>
                <PlayCircle size={19} />
                {cantidadLecciones} lecciones
              </span>
            </div>

            {editable ? (
              <div className={styles.acciones}>
                <Boton
                  icono={Pencil}
                  disabled={guardando}
                  onClick={() => abrirFormulario("programa", programa)}
                >
                  Editar programa
                </Boton>

                <Boton
                  icono={Trash2}
                  peligro
                  disabled={guardando}
                  onClick={() => eliminar("programa", programa)}
                >
                  Eliminar
                </Boton>

                <Boton
                  icono={Send}
                  principal
                  disabled={guardando}
                  onClick={publicar}
                >
                  Publicar programa
                </Boton>
              </div>
            ) : (
              <p className={styles.nota}>
                Esta versión se conserva como registro histórico y no puede
                modificarse. Para actualizar contenidos, crea una nueva versión.
              </p>
            )}
          </div>

          {/* SECCIONES DEL PROGRAMA */}

          <nav className={styles.pestanas} aria-label="Gestión del programa">
            <button
              type="button"
              aria-current={seccion === "temario" ? "page" : undefined}
              disabled={guardando}
              onClick={() => setSeccion("temario")}
            >
              <ListTree size={18} />
              Temario y lecciones
            </button>

            <button
              type="button"
              aria-current={seccion === "evaluacion" ? "page" : undefined}
              disabled={guardando}
              onClick={() => setSeccion("evaluacion")}
            >
              <ClipboardCheck size={18} />
              Evaluación
            </button>
          </nav>

          {/* TEMARIO */}

          {seccion === "temario" && (
            <div className={styles.panel}>
              <div className={styles.encabezado}>
                <div>
                  <h3>Temario</h3>

                  <p>
                    Organiza los conocimientos que debe adquirir el
                    participante.
                  </p>
                </div>

                {editable && (
                  <Boton
                    icono={Plus}
                    principal
                    disabled={guardando}
                    onClick={() => abrirFormulario("tema")}
                  >
                    Nuevo tema
                  </Boton>
                )}
              </div>

              {temas.length === 0 && (
                <div className={styles.vacio}>
                  <ListTree size={32} />

                  <p>Todavía no hay temas registrados.</p>
                </div>
              )}

              <ListaOrdenable
                items={temas}
                disabled={!editable || guardando}
                onOrdenar={(a, b) => ordenar("tema", programa.id, a, b)}
                renderItem={(t) => (
                  <article className={styles.registro}>
                    <div>
                      <h4>
                        {t.orden}. {t.titulo}
                      </h4>

                      <p>{t.descripcion}</p>
                    </div>

                    <p>{t.lecciones?.length ?? 0} lecciones</p>

                    <div className={styles.acciones}>
                      <Boton
                        icono={BookOpen}
                        disabled={guardando}
                        onClick={() => setTemaId(t.id)}
                      >
                        {editable
                          ? "Gestionar lecciones"
                          : "Consultar lecciones"}
                      </Boton>

                      {editable && (
                        <>
                          <Boton
                            icono={Pencil}
                            disabled={guardando}
                            onClick={() => abrirFormulario("tema", t)}
                          >
                            Editar
                          </Boton>

                          <Boton
                            icono={Trash2}
                            peligro
                            disabled={guardando}
                            onClick={() => eliminar("tema", t)}
                          >
                            Eliminar
                          </Boton>
                        </>
                      )}
                    </div>
                  </article>
                )}
              />
            </div>
          )}

          {/* EVALUACIÓN */}

          {seccion === "evaluacion" && (
            <GestionEvaluaciones
              key={programa.id}
              programa={programa}
              disabled={guardando}
            />
          )}
        </>
      )}

      {/* NIVEL 4: LECCIONES DEL TEMA */}

      {programa && tema && (
        <div className={styles.panel}>
          <div className={styles.encabezado}>
            <div>
              <h3>
                {tema.orden}. {tema.titulo}
              </h3>

              <p>{tema.descripcion}</p>
            </div>

            {editable && (
              <Boton
                icono={Plus}
                principal
                disabled={guardando}
                onClick={() => abrirFormulario("leccion")}
              >
                Nueva lección
              </Boton>
            )}
          </div>

          {!tema.lecciones?.length && (
            <div className={styles.vacio}>
              <PlayCircle size={34} />

              <p>Todavía no hay lecciones registradas en este tema.</p>
            </div>
          )}

          <ListaOrdenable
            items={[...(tema.lecciones ?? [])].sort(
              (a, b) => a.orden - b.orden,
            )}
            disabled={!editable || guardando}
            onOrdenar={(a, b) => ordenar("leccion", tema.id, a, b)}
            renderItem={(l) => (
              <article className={styles.registro}>
                <div className={styles.encabezado}>
                  <h4>
                    {l.orden}. {l.titulo}
                  </h4>

                  <span className={styles.estado}>
                    {l.obligatoria ? "Obligatoria" : "Opcional"}
                    {" · "}
                    {l.activo ? "Activa" : "Inactiva"}
                  </span>
                </div>

                <p>{l.descripcion}</p>

                <div className={styles.recursos}>
                  {(l.video_url || l.video_ruta) && (
                    <span>Video registrado</span>
                  )}

                  {l.contenido && <span>Contenido escrito</span>}

                  {(l.recurso_url || l.recurso_ruta) && (
                    <span>Material complementario</span>
                  )}
                </div>

                {!editable && l.contenido && (
                  <details>
                    <summary>Consultar contenido escrito</summary>

                    <p className={styles.texto}>{l.contenido}</p>
                  </details>
                )}

                {editable && (
                  <div className={styles.acciones}>
                    <Boton
                      icono={Pencil}
                      disabled={guardando}
                      onClick={() => abrirFormulario("leccion", l)}
                    >
                      Editar
                    </Boton>

                    <Boton
                      icono={Trash2}
                      peligro
                      disabled={guardando}
                      onClick={() => eliminar("leccion", l)}
                    >
                      Eliminar
                    </Boton>
                  </div>
                )}
              </article>
            )}
          />
        </div>
      )}

      {/* FORMULARIO */}

      {confirmacion && (
        <ConfirmacionCapacitacion
          titulo={confirmacion.titulo}
          mensaje={confirmacion.mensaje}
          accion={
            confirmacion.titulo === "Eliminar registro"
              ? "Eliminar"
              : "Publicar programa"
          }
          peligro={confirmacion.titulo === "Eliminar registro"}
          onCancelar={() => setConfirmacion(null)}
          onConfirmar={confirmacion.accion}
        />
      )}
      {formulario && (
        <div className={styles.fondoModal}>
          <section
            className={styles.modal}
            style={
              formulario.tipo === "leccion"
                ? {
                    width: "min(1320px, 96vw)",
                    padding: 0,
                    display: "flex",
                    flexDirection: "column",
                    overflow: "hidden",
                  }
                : undefined
            }
            role="dialog"
            aria-modal="true"
            aria-labelledby="titulo-formulario-cap"
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                cerrarFormulario();
              }
            }}
          >
            <header
              className={styles.modalEncabezado}
              style={
                formulario.tipo === "leccion"
                  ? { padding: "20px 28px", margin: 0, flexShrink: 0 }
                  : undefined
              }
            >
              <h3 id="titulo-formulario-cap">
                {formulario.id == null ? "Crear" : "Editar"}{" "}
                {NOMBRES[formulario.tipo]}
              </h3>

              <button
                type="button"
                className={styles.cerrar}
                aria-label="Cerrar formulario"
                disabled={guardando}
                onClick={cerrarFormulario}
              >
                <X size={23} />
              </button>
            </header>

            <form
              className={styles.formulario}
              onSubmit={guardarFormulario}
              style={
                formulario.tipo === "leccion"
                  ? {
                      display: "flex",
                      flexDirection: "column",
                      minHeight: 0,
                      gap: 0,
                    }
                  : undefined
              }
            >
              <div
                className={
                  formulario.tipo === "leccion"
                    ? "overflow-y-auto min-h-0 px-4 py-5 sm:px-7 grid gap-4"
                    : "grid gap-4"
                }
              >
                {error && (
                  <div role="alert" className={styles.error}>
                    {error}
                  </div>
                )}

                {formulario.tipo === "programa" && (
                  <p className={styles.nota}>
                    Rol: {rolActual?.nombre}. La versión se asigna
                    automáticamente.
                  </p>
                )}

                {formulario.tipo !== "leccion" ? (
                  <>
                    <Campo
                      etiqueta="Título"
                      valor={formulario.valores.titulo}
                      requerido
                      disabled={guardando}
                      onChange={(v) => cambiarCampo("titulo", v)}
                    />

                    <Campo
                      etiqueta="Descripción"
                      valor={formulario.valores.descripcion}
                      multilinea
                      disabled={guardando}
                      onChange={(v) => cambiarCampo("descripcion", v)}
                    />
                  </>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)] gap-6 lg:gap-9 items-start">
                    <section
                      className="grid gap-4 min-w-0"
                      aria-label="Contenido de aprendizaje"
                    >
                      <h4 className="text-[#7D1914] font-semibold text-[16px] flex items-center gap-2">
                        <BookOpen size={20} /> Contenido de aprendizaje
                      </h4>
                      <Campo
                        etiqueta="Título de la lección"
                        valor={formulario.valores.titulo}
                        requerido
                        disabled={guardando}
                        onChange={(v) => cambiarCampo("titulo", v)}
                      />
                      <Campo
                        etiqueta="Descripción breve"
                        valor={formulario.valores.descripcion}
                        disabled={guardando}
                        onChange={(v) => cambiarCampo("descripcion", v)}
                      />
                      <label className={styles.campo}>
                        <span>Contenido de la lección</span>
                        <textarea
                          rows={8}
                          disabled={guardando}
                          value={formulario.valores.contenido}
                          placeholder="Desarrolle el contenido de aprendizaje de esta lección."
                          onChange={(e) =>
                            cambiarCampo("contenido", e.target.value)
                          }
                        />
                      </label>
                      <div className="flex flex-wrap gap-x-6 gap-y-3 border-t border-[#E9E3D6] pt-4">
                        <label className={styles.check}>
                          <input
                            type="checkbox"
                            disabled={guardando}
                            checked={formulario.valores.obligatoria}
                            onChange={(e) =>
                              cambiarCampo("obligatoria", e.target.checked)
                            }
                          />{" "}
                          Lección obligatoria
                        </label>
                        <label className={styles.check}>
                          <input
                            type="checkbox"
                            disabled={guardando}
                            checked={formulario.valores.activo}
                            onChange={(e) =>
                              cambiarCampo("activo", e.target.checked)
                            }
                          />{" "}
                          Lección activa
                        </label>
                      </div>
                    </section>
                    <section
                      className="grid gap-4 min-w-0 lg:border-l lg:border-[#E9E3D6] lg:pl-8"
                      aria-label="Recursos de aprendizaje"
                    >
                      <h4 className="text-[#7D1914] font-semibold text-[16px] flex items-center gap-2">
                        <PlayCircle size={20} /> Recursos de aprendizaje
                      </h4>
                      {[
                        {
                          tipo: "video",
                          titulo: "Microvideo",
                          ext: ".mp4",
                          acepta: "video/mp4",
                        },
                        {
                          tipo: "recurso",
                          titulo: "Documento complementario",
                          ext: ".pdf",
                          acepta: "application/pdf",
                        },
                      ].map(({ tipo, titulo, ext, acepta }) => {
                        const archivo = formulario.archivos[tipo];
                        const ruta = formulario.valores[`${tipo}_ruta`];
                        return (
                          <section
                            key={tipo}
                            className="rounded-xl border border-[#E9E3D6] p-4 grid gap-3"
                          >
                            <h5 className="font-semibold text-[#7D1914]">
                              {titulo}
                            </h5>
                            {archivo || ruta ? (
                              <>
                                <MaterialPrivado
                                  tipo={tipo}
                                  ruta={ruta}
                                  archivo={archivo}
                                />
                                <p className={styles.ayuda}>
                                  {archivo
                                    ? archivo.name
                                    : "Archivo incorporado"}
                                </p>
                                <Boton
                                  disabled={guardando}
                                  onClick={() => retirarArchivo(tipo)}
                                >
                                  Retirar archivo
                                </Boton>
                              </>
                            ) : null}
                            <label
                              className="relative grid place-items-center gap-2 rounded-xl border border-dashed border-[#C9BBA4] bg-[#F7F4EC] p-5 text-center text-[#7D1914] cursor-pointer"
                              onDragOver={(e) => e.preventDefault()}
                              onDrop={(e) => {
                                e.preventDefault();
                                seleccionarArchivo(
                                  tipo,
                                  e.dataTransfer.files[0],
                                );
                              }}
                            >
                              <span className="font-semibold">
                                {archivo || ruta
                                  ? "Reemplazar archivo"
                                  : "Seleccionar o arrastrar archivo"}
                              </span>
                              <span className={styles.ayuda}>
                                {ext.toUpperCase().slice(1)} · Hasta 50 MB
                              </span>
                              <input
                                type="file"
                                accept={`${ext},${acepta}`}
                                disabled={guardando}
                                className="absolute inset-0 opacity-0 cursor-pointer"
                                aria-label={`Seleccionar ${titulo.toLowerCase()}`}
                                onChange={(e) => {
                                  seleccionarArchivo(tipo, e.target.files[0]);
                                  e.target.value = "";
                                }}
                              />
                            </label>
                            {(tipo !== "video" || (!archivo && !ruta)) && (
                              <Campo
                                etiqueta={
                                  tipo === "video"
                                    ? "O enlace externo"
                                    : "Enlace complementario (opcional)"
                                }
                                tipo="url"
                                placeholder="https://..."
                                disabled={guardando}
                                valor={formulario.valores[`${tipo}_url`]}
                                onChange={(v) => cambiarCampo(`${tipo}_url`, v)}
                              />
                            )}
                          </section>
                        );
                      })}
                      {carga && (
                        <div role="status" className="grid gap-2">
                          <span>
                            {carga.tipo === "video"
                              ? "Cargando microvideo"
                              : "Cargando documento"}{" "}
                            · {carga.porcentaje}%
                          </span>
                          <progress
                            className="w-full accent-[#7D1914]"
                            max={100}
                            value={carga.porcentaje}
                          />
                        </div>
                      )}
                    </section>
                  </div>
                )}
              </div>

              <footer
                className={styles.acciones}
                style={
                  formulario.tipo === "leccion"
                    ? {
                        padding: "16px 28px",
                        flexShrink: 0,
                        background: "#FFFFFF",
                      }
                    : undefined
                }
              >
                <Boton onClick={cerrarFormulario} disabled={guardando}>
                  Cancelar
                </Boton>

                <Boton principal tipo="submit" disabled={guardando}>
                  {guardando
                    ? "Guardando..."
                    : formulario.tipo === "leccion"
                      ? "Guardar lección"
                      : "Guardar"}
                </Boton>
              </footer>
            </form>
          </section>
        </div>
      )}

      {guardando && !formulario && (
        <p role="status" className={styles.ayuda}>
          Procesando información...
        </p>
      )}
    </section>
  );
}
