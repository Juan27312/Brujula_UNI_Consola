"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import {
  UsersRound,
  BookOpenCheck,
  ClipboardCheck,
  ChartNoAxesCombined,
  Search,
  RefreshCw,
  AlertCircle,
} from "lucide-react";

import { capacitacionService as api } from "../services/capacitacionService";

import styles from "./SeguimientoCapacitacion.module.css";

const ROLES = {
  admin_carrera: "Administrador por carrera",
  mentor: "Mentor",
};

const ESTADOS = {
  sin_programa: "Sin programa",
  pendiente: "Pendiente",
  en_capacitacion: "En capacitación",
  pendiente_evaluacion: "Pendiente de evaluación",
  aprobado: "Aprobado",
  requiere_refuerzo: "Requiere refuerzo",
};

function porcentaje(valor) {
  if (valor == null) return "No disponible";

  return `${Number(valor).toLocaleString("es-PE", {
    maximumFractionDigits: 2,
  })}%`;
}

function fecha(valor) {
  if (!valor) return "—";

  return new Date(valor).toLocaleDateString("es-PE", {
    timeZone: "America/Lima",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function normalizar(valor) {
  return String(valor ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function Indicador({ icono: Icono, titulo, valor, detalle }) {
  return (
    <article className={styles.indicador}>
      <div className={styles.icono}>
        <Icono size={23} strokeWidth={1.7} />
      </div>

      <div className={styles.indicadorContenido}>
        <span>{titulo}</span>

        <strong>{valor}</strong>

        <small>{detalle}</small>
      </div>
    </article>
  );
}

export default function SeguimientoCapacitacion() {
  const [datos, setDatos] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  const [busqueda, setBusqueda] = useState("");
  const [rol, setRol] = useState("todos");
  const [carrera, setCarrera] = useState("todas");
  const [estado, setEstado] = useState("todos");

  // ==================================================
  // CONSULTAR SEGUIMIENTO
  // ==================================================

  const cargar = useCallback(async () => {
    setCargando(true);
    setError("");

    try {
      const resultado = await api.seguimiento();

      if (
        !resultado?.usuario ||
        !resultado?.resumen ||
        !Array.isArray(resultado.participantes)
      ) {
        throw new Error("La información recibida no es válida.");
      }

      // El administrador general gestiona, pero no participa en la formación.
      // Se recalculan los indicadores sobre la misma población del listado.
      const participantes = resultado.participantes.filter(
        (p) => p.rol === "admin_carrera" || p.rol === "mentor",
      );
      const conPrograma = participantes.filter((p) => p.programa_id != null);
      const completados = conPrograma.filter(
        (p) => p.porcentaje_avance != null && Number(p.porcentaje_avance) === 100,
      );
      const evaluados = participantes.filter((p) => p.ultima_calificacion != null);
      const aprobados = evaluados.filter((p) => p.aprobado === true);
      const redondear = (n) => Math.round(n * 100) / 100;
      const porcentajeDe = (n, total) => total ? redondear(100 * n / total) : null;
      setDatos({
        ...resultado,
        participantes,
        resumen: {
          total_participantes: participantes.length,
          con_programa: conPrograma.length,
          sin_programa: participantes.length - conPrograma.length,
          capacitacion_completada: completados.length,
          porcentaje_capacitacion: porcentajeDe(completados.length, conPrograma.length),
          evaluados: evaluados.length,
          no_evaluados: conPrograma.filter((p) => p.ultima_calificacion == null).length,
          aprobados: aprobados.length,
          requieren_refuerzo: evaluados.filter((p) => p.aprobado === false).length,
          comprension_promedio: evaluados.length
            ? redondear(evaluados.reduce((suma, p) => suma + Number(p.ultima_calificacion), 0) / evaluados.length)
            : null,
          porcentaje_aprobacion: porcentajeDe(aprobados.length, evaluados.length),
        },
      });
    } catch (e) {
      setError(e?.message || "No se pudo consultar el seguimiento.");
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  // ==================================================
  // DATOS Y FILTROS
  // ==================================================

  const participantes = useMemo(() => datos?.participantes ?? [], [datos]);

  const esGeneral = datos?.usuario?.rol === "admin_general";

  const carreras = useMemo(() => {
    const registros = new Map();

    participantes.forEach((p) => {
      if (p.carrera_id != null && p.carrera) {
        registros.set(String(p.carrera_id), p.carrera);
      }
    });

    return Array.from(registros, ([id, nombre]) => ({ id, nombre })).sort(
      (a, b) => a.nombre.localeCompare(b.nombre, "es"),
    );
  }, [participantes]);

  const filtrados = useMemo(() => {
    const texto = normalizar(busqueda);

    return participantes.filter((p) => {
      const coincideBusqueda =
        !texto ||
        normalizar(
          `${p.nombre ?? ""} ${p.carrera ?? ""} ${ROLES[p.rol] ?? ""}`,
        ).includes(texto);

      const coincideRol = rol === "todos" || p.rol === rol;

      const coincideCarrera =
        carrera === "todas" || String(p.carrera_id) === carrera;

      const coincideEstado =
        estado === "todos" || p.estado_capacitacion === estado;

      return (
        coincideBusqueda && coincideRol && coincideCarrera && coincideEstado
      );
    });
  }, [participantes, busqueda, rol, carrera, estado]);

  const filtrosActivos =
    busqueda !== "" ||
    rol !== "todos" ||
    carrera !== "todas" ||
    estado !== "todos";

  function limpiarFiltros() {
    setBusqueda("");
    setRol("todos");
    setCarrera("todas");
    setEstado("todos");
  }

  // ==================================================
  // ESTADOS DE CARGA
  // ==================================================

  if (cargando && !datos) {
    return (
      <div className={styles.panel} role="status">
        Consultando seguimiento de capacitación...
      </div>
    );
  }

  if (!datos) {
    return (
      <div className={styles.panel}>
        <p role="alert" className={styles.error}>
          {error || "Información no disponible."}
        </p>

        <button type="button" className={styles.boton} onClick={cargar}>
          Intentar nuevamente
        </button>
      </div>
    );
  }

  const resumen = datos.resumen;

  // ==================================================
  // INTERFAZ
  // ==================================================

  return (
    <section className={styles.contenedor}>
      <div className={styles.encabezado}>
        <div>
          <h2>Seguimiento de capacitación</h2>

          <p>
            {esGeneral
              ? "Consulta el avance y los resultados de los participantes de la universidad."
              : "Consulta el avance y los resultados de los mentores de tu carrera."}
          </p>
        </div>

        <button
          type="button"
          className={styles.boton}
          onClick={cargar}
          disabled={cargando}
        >
          <RefreshCw size={17} />

          {cargando ? "Actualizando..." : "Actualizar"}
        </button>
      </div>

      {error && (
        <div className={styles.error} role="alert">
          {error}
        </div>
      )}

      {/* INDICADORES GENERALES */}

      <div className={styles.indicadores}>
        <Indicador
          icono={UsersRound}
          titulo="Participantes habilitados"
          valor={resumen.total_participantes}
          detalle={`${resumen.con_programa} con programa publicado`}
        />

        <Indicador
          icono={BookOpenCheck}
          titulo="Capacitación completada"
          valor={porcentaje(resumen.porcentaje_capacitacion)}
          detalle={`${resumen.capacitacion_completada} de ${resumen.con_programa} con programa`}
        />

        <Indicador
          icono={ClipboardCheck}
          titulo="Participantes evaluados"
          valor={resumen.evaluados}
          detalle={`${resumen.aprobados} aprobados`}
        />

        <Indicador
          icono={ChartNoAxesCombined}
          titulo="Comprensión promedio"
          valor={porcentaje(resumen.comprension_promedio)}
          detalle="Última evaluación finalizada"
        />
      </div>

      {/* AVISO DE PROGRAMAS NO PUBLICADOS */}

      {resumen.sin_programa > 0 && (
        <div className={styles.aviso}>
          <AlertCircle size={21} aria-hidden="true" />

          <div>
            <strong>Participantes sin programa publicado</strong>

            <p>
              {resumen.sin_programa} de {resumen.total_participantes}{" "}
              participantes todavía no disponen de un programa de capacitación
              para su rol.
            </p>
          </div>
        </div>
      )}

      {/* PARTICIPANTES */}

      <div className={styles.panel}>
        <div className={styles.encabezado}>
          <div>
            <h3>Participantes</h3>

            <p>
              {filtrados.length} de {participantes.length} registros
            </p>
          </div>
        </div>

        {/* FILTROS */}

        <div className={styles.filtros}>
          <div className={styles.campo}>
            <label htmlFor="cap-busqueda">Buscar participante</label>

            <div className={styles.buscador}>
              <Search size={18} />

              <input
                id="cap-busqueda"
                type="search"
                placeholder="Nombre o carrera..."
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
              />
            </div>
          </div>

          {esGeneral && (
            <>
              <div className={styles.campo}>
                <label htmlFor="cap-rol">Rol</label>

                <select
                  id="cap-rol"
                  value={rol}
                  onChange={(e) => setRol(e.target.value)}
                >
                  <option value="todos">Todos los roles</option>

                  {Object.entries(ROLES).map(([id, nombre]) => (
                    <option key={id} value={id}>
                      {nombre}
                    </option>
                  ))}
                </select>
              </div>

              <div className={styles.campo}>
                <label htmlFor="cap-carrera">Carrera</label>

                <select
                  id="cap-carrera"
                  value={carrera}
                  onChange={(e) => setCarrera(e.target.value)}
                >
                  <option value="todas">Todas las carreras</option>

                  {carreras.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nombre}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}

          <div className={styles.campo}>
            <label htmlFor="cap-estado">Estado de capacitación</label>

            <select
              id="cap-estado"
              value={estado}
              onChange={(e) => setEstado(e.target.value)}
            >
              <option value="todos">Todos los estados</option>

              {Object.entries(ESTADOS).map(([id, nombre]) => (
                <option key={id} value={id}>
                  {nombre}
                </option>
              ))}
            </select>
          </div>
        </div>

        {filtrosActivos && (
          <button
            type="button"
            className={styles.boton}
            onClick={limpiarFiltros}
          >
            Limpiar filtros
          </button>
        )}

        <p className={styles.aclaracion}>
          Los indicadores superiores corresponden al total de participantes
          autorizados. Los filtros se aplican al listado.
        </p>

        {/* LISTADO */}

        {filtrados.length === 0 ? (
          <div className={styles.vacio}>
            <UsersRound size={32} />

            <p>
              {participantes.length === 0
                ? "No hay participantes habilitados dentro de tu alcance."
                : "No se encontraron participantes con los filtros seleccionados."}
            </p>
          </div>
        ) : (
          <div className={styles.listado}>
            {filtrados.map((p) => (
              <article className={styles.participante} key={p.id}>
                <div className={styles.filaPrincipal}>
                  <div>
                    <h4>{p.nombre || "Sin nombre"}</h4>

                    <p>
                      {ROLES[p.rol] || p.rol}

                      {p.carrera ? ` · ${p.carrera}` : ""}
                    </p>
                  </div>

                  <span
                    className={styles.estado}
                    data-estado={p.estado_capacitacion}
                  >
                    {ESTADOS[p.estado_capacitacion] || "No disponible"}
                  </span>
                </div>

                <div className={styles.programa}>
                  {p.programa
                    ? `${p.programa} · Versión ${p.version_programa}`
                    : "Sin programa asignado"}
                </div>

                <div className={styles.detalles}>
                  <div className={styles.avance}>
                    <div className={styles.filaAvance}>
                      <span>Avance</span>

                      <strong>{porcentaje(p.porcentaje_avance)}</strong>
                    </div>

                    {p.porcentaje_avance != null && (
                      <>
                        <progress
                          max={100}
                          value={p.porcentaje_avance}
                          aria-label={`Avance de ${p.nombre}`}
                        />

                        <small>
                          {p.lecciones_completadas} de {p.total_lecciones}{" "}
                          lecciones obligatorias
                        </small>
                      </>
                    )}
                  </div>

                  <div className={styles.dato}>
                    <span>Última calificación</span>

                    <strong>
                      {p.ultima_calificacion == null
                        ? "Sin evaluar"
                        : porcentaje(p.ultima_calificacion)}
                    </strong>
                  </div>

                  <div className={styles.dato}>
                    <span>Mejor calificación</span>

                    <strong>
                      {p.mejor_calificacion == null
                        ? "Sin evaluar"
                        : porcentaje(p.mejor_calificacion)}
                    </strong>
                  </div>

                  <div className={styles.dato}>
                    <span>Intentos finalizados</span>

                    <strong>{p.intentos_realizados}</strong>
                  </div>
                </div>

                <div className={styles.fechas}>
                  <span>Última actividad: {fecha(p.ultima_actividad)}</span>

                  <span>Última evaluación: {fecha(p.ultima_evaluacion)}</span>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
