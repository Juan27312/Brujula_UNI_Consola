"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import mentoriaService from "../services/mentoriaService";

// ==================================================
// ESTADO INICIAL
// ==================================================

const DATOS_INICIALES = {
  perfil: null,
  carrera: "",
  estudiantes: [],
  mentores: [],
  solicitudesOrientadas: [],
  solicitudesCambio: [],
};

const ERRORES_INICIALES = {
  carrera: "",
  estudiantes: "",
  mentores: "",
  solicitudesOrientadas: "",
  solicitudesCambio: "",
};

const PANEL_INICIAL = {
  tipo: null,
  estudianteId: null,
  mentorId: null,
  solicitudId: null,
};

function mismoId(a, b) {
  return a != null && b != null && String(a) === String(b);
}

function mensajeError(error) {
  return error?.message || "No se pudo completar la operación.";
}

function mentorDisponible(mentor) {
  return (
    mentor.estado === "En gestión" &&
    mentor.activo === true &&
    mentor.tiene_acceso === true &&
    mentor.capacidad_configurada === true &&
    mentor.disponibilidad != null &&
    Number(mentor.disponibilidad) > 0
  );
}

// ==================================================
// HOOK PRINCIPAL
// ==================================================

export default function useMentoria() {
  const [datos, setDatos] = useState(DATOS_INICIALES);

  const [errores, setErrores] = useState(ERRORES_INICIALES);

  const [cargando, setCargando] = useState(true);
  const [errorGeneral, setErrorGeneral] = useState("");
  const [aviso, setAviso] = useState(null);
  const [ocupado, setOcupado] = useState(false);

  const [panel, setPanel] = useState(PANEL_INICIAL);
  const [errorPanel, setErrorPanel] = useState("");

  const [historial, setHistorial] = useState([]);
  const [cargandoHistorial, setCargandoHistorial] = useState(false);

  const montadoRef = useRef(false);
  const consultaRef = useRef(null);
  const historialRef = useRef(null);
  const operacionRef = useRef(false);

  // ==================================================
  // CARGA DE INFORMACIÓN
  // ==================================================

  const cargar = useCallback(async () => {
    consultaRef.current?.abort();

    const controller = new AbortController();
    consultaRef.current = controller;

    const opciones = {
      signal: controller.signal,
    };

    const vigente = () =>
      montadoRef.current &&
      !controller.signal.aborted &&
      consultaRef.current === controller;

    if (!montadoRef.current) return false;

    setCargando(true);
    setErrorGeneral("");
    setErrores(ERRORES_INICIALES);

    try {
      const perfil = await mentoriaService.consultarAdministrador(opciones);

      if (!vigente()) return false;

      const resultados = await Promise.allSettled([
        mentoriaService.consultarCarrera(perfil.carrera_id, opciones),

        mentoriaService.listarEstudiantes(opciones),

        mentoriaService.listarMentores(opciones),

        mentoriaService.listarSolicitudesOrientadas(opciones),

        mentoriaService.listarSolicitudesCambio(opciones),
      ]);

      if (!vigente()) return false;

      const [carrera, estudiantes, mentores, orientadas, cambios] = resultados;

      const nuevosErrores = {
        carrera:
          carrera.status === "rejected" ? mensajeError(carrera.reason) : "",

        estudiantes:
          estudiantes.status === "rejected"
            ? mensajeError(estudiantes.reason)
            : "",

        mentores:
          mentores.status === "rejected" ? mensajeError(mentores.reason) : "",

        solicitudesOrientadas:
          orientadas.status === "rejected"
            ? mensajeError(orientadas.reason)
            : "",

        solicitudesCambio:
          cambios.status === "rejected" ? mensajeError(cambios.reason) : "",
      };

      setDatos({
        perfil,

        carrera:
          carrera.status === "fulfilled"
            ? carrera.value.nombre || "Mi carrera"
            : "Mi carrera",

        estudiantes:
          estudiantes.status === "fulfilled" ? estudiantes.value : [],

        mentores: mentores.status === "fulfilled" ? mentores.value : [],

        solicitudesOrientadas:
          orientadas.status === "fulfilled" ? orientadas.value : [],

        solicitudesCambio: cambios.status === "fulfilled" ? cambios.value : [],
      });

      setErrores(nuevosErrores);

      return Object.values(nuevosErrores).every((error) => !error);
    } catch (error) {
      if (!vigente()) return false;

      setDatos(DATOS_INICIALES);
      setErrorGeneral(mensajeError(error));

      return false;
    } finally {
      if (vigente()) {
        setCargando(false);
      }
    }
  }, []);

  // ==================================================
  // CICLO DE VIDA
  // ==================================================

  useEffect(() => {
    montadoRef.current = true;

    cargar();

    return () => {
      montadoRef.current = false;
      consultaRef.current?.abort();
      historialRef.current?.abort();
    };
  }, [cargar]);

  // ==================================================
  // ACTUALIZACIÓN MANUAL
  // ==================================================

  const actualizar = useCallback(async () => {
    if (operacionRef.current) return false;

    setAviso(null);

    return cargar();
  }, [cargar]);

  // ==================================================
  // DATOS DERIVADOS
  // ==================================================

  const mentoresDisponibles = useMemo(
    () => datos.mentores.filter(mentorDisponible),
    [datos.mentores],
  );

  const mentoresEnGestion = useMemo(
    () => datos.mentores.filter((mentor) => mentor.estado === "En gestión"),
    [datos.mentores],
  );

  const estudiantesConMentor = useMemo(
    () =>
      datos.estudiantes.filter(
        (estudiante) => estudiante.asignacion_id != null,
      ),
    [datos.estudiantes],
  );

  const estudiantesSinMentor = useMemo(
    () =>
      datos.estudiantes.filter(
        (estudiante) => estudiante.asignacion_id == null,
      ),
    [datos.estudiantes],
  );

  const estudiantesPorAsignar = useMemo(
    () =>
      datos.estudiantes.filter(
        (estudiante) =>
          estudiante.asignacion_id == null &&
          estudiante.puede_asignar === true &&
          estudiante.estado_mentoria === "orientada_pendiente",
      ),
    [datos.estudiantes],
  );

  const solicitudesOrientadasPendientes = useMemo(
    () =>
      datos.solicitudesOrientadas.filter(
        (solicitud) => solicitud.estado === "pendiente",
      ),
    [datos.solicitudesOrientadas],
  );

  const solicitudesCambioPendientes = useMemo(
    () =>
      datos.solicitudesCambio.filter(
        (solicitud) => solicitud.estado === "pendiente",
      ),
    [datos.solicitudesCambio],
  );

  // ==================================================
  // INDICADORES OPERATIVOS
  // ==================================================

  const resumen = useMemo(() => {
    const capacidadTotal = mentoresEnGestion.reduce(
      (total, mentor) =>
        total +
        (mentor.capacidad_configurada === true
          ? Number(mentor.capacidad_acompanamiento || 0)
          : 0),
      0,
    );

    const disponibilidadTotal = mentoresDisponibles.reduce(
      (total, mentor) => total + Number(mentor.disponibilidad),
      0,
    );

    return {
      totalEstudiantes: errores.estudiantes ? null : datos.estudiantes.length,

      estudiantesConMentor: errores.estudiantes
        ? null
        : estudiantesConMentor.length,

      estudiantesSinMentor: errores.estudiantes
        ? null
        : estudiantesSinMentor.length,

      estudiantesPorAsignar: errores.estudiantes
        ? null
        : estudiantesPorAsignar.length,

      totalMentores: errores.mentores ? null : datos.mentores.length,

      mentoresEnGestion: errores.mentores ? null : mentoresEnGestion.length,

      mentoresDisponibles: errores.mentores ? null : mentoresDisponibles.length,

      mentoresSinCapacidad: errores.mentores
        ? null
        : mentoresEnGestion.filter(
            (mentor) => mentor.capacidad_configurada !== true,
          ).length,

      capacidadTotal: errores.mentores ? null : capacidadTotal,

      disponibilidadTotal: errores.mentores ? null : disponibilidadTotal,

      solicitudesOrientadasPendientes: errores.solicitudesOrientadas
        ? null
        : solicitudesOrientadasPendientes.length,

      solicitudesCambioPendientes: errores.solicitudesCambio
        ? null
        : solicitudesCambioPendientes.length,

      totalSolicitudesPendientes:
        errores.solicitudesOrientadas || errores.solicitudesCambio
          ? null
          : solicitudesOrientadasPendientes.length +
            solicitudesCambioPendientes.length,
    };
  }, [
    datos,
    errores,
    estudiantesConMentor,
    estudiantesSinMentor,
    estudiantesPorAsignar,
    mentoresEnGestion,
    mentoresDisponibles,
    solicitudesOrientadasPendientes,
    solicitudesCambioPendientes,
  ]);

  // ==================================================
  // CONSULTAS LOCALES
  // ==================================================

  const obtenerEstudiante = useCallback(
    (id) =>
      datos.estudiantes.find((estudiante) => mismoId(estudiante.id, id)) ||
      null,
    [datos.estudiantes],
  );

  const obtenerMentor = useCallback(
    (id) => datos.mentores.find((mentor) => mismoId(mentor.id, id)) || null,
    [datos.mentores],
  );

  const obtenerEstudiantesDelMentor = useCallback(
    (mentorId) =>
      datos.estudiantes.filter(
        (estudiante) =>
          estudiante.asignacion_id != null &&
          mismoId(estudiante.mentor_id, mentorId),
      ),
    [datos.estudiantes],
  );

  const obtenerMentoresDisponibles = useCallback(
    (excluirMentorId = null) =>
      mentoresDisponibles.filter(
        (mentor) => !mismoId(mentor.id, excluirMentorId),
      ),
    [mentoresDisponibles],
  );

  // ==================================================
  // PANEL CONTEXTUAL
  // ==================================================

  const abrirPanel = useCallback(
    (
      tipo,
      { estudianteId = null, mentorId = null, solicitudId = null } = {},
    ) => {
      if (operacionRef.current) return;

      historialRef.current?.abort();

      setErrorPanel("");
      setHistorial([]);
      setCargandoHistorial(false);

      setPanel({
        tipo,
        estudianteId,
        mentorId,
        solicitudId,
      });
    },
    [],
  );

  const cerrarPanel = useCallback(() => {
    if (operacionRef.current) return;

    historialRef.current?.abort();

    setPanel(PANEL_INICIAL);
    setErrorPanel("");
    setHistorial([]);
    setCargandoHistorial(false);
  }, []);

  const estudianteSeleccionado = useMemo(
    () => obtenerEstudiante(panel.estudianteId),
    [obtenerEstudiante, panel.estudianteId],
  );

  const mentorSeleccionado = useMemo(
    () => obtenerMentor(panel.mentorId),
    [obtenerMentor, panel.mentorId],
  );

  // ==================================================
  // HISTORIAL
  // ==================================================

  const consultarHistorial = useCallback(async (estudianteId) => {
    if (operacionRef.current) return;

    historialRef.current?.abort();

    const controller = new AbortController();

    historialRef.current = controller;

    const vigente = () =>
      montadoRef.current &&
      !controller.signal.aborted &&
      historialRef.current === controller;

    setPanel({
      ...PANEL_INICIAL,
      tipo: "historial",
      estudianteId,
    });

    setHistorial([]);
    setErrorPanel("");
    setCargandoHistorial(true);

    try {
      const registros = await mentoriaService.consultarHistorial(estudianteId, {
        signal: controller.signal,
      });

      if (vigente()) {
        setHistorial(registros);
      }
    } catch (error) {
      if (vigente()) {
        setErrorPanel(mensajeError(error));
      }
    } finally {
      if (vigente()) {
        setCargandoHistorial(false);
      }
    }
  }, []);

  // ==================================================
  // EJECUCIÓN SEGURA DE OPERACIONES
  // ==================================================

  const ejecutarOperacion = useCallback(
    async (accion, mensajeExito) => {
      if (operacionRef.current || !montadoRef.current) {
        return false;
      }

      operacionRef.current = true;

      setOcupado(true);
      setErrorPanel("");
      setAviso(null);

      try {
        await accion();

        if (!montadoRef.current) return true;

        setPanel(PANEL_INICIAL);

        const actualizado = await cargar();

        if (!montadoRef.current) return true;

        setAviso({
          tipo: actualizado ? "exito" : "advertencia",

          mensaje: actualizado
            ? mensajeExito
            : "Operación registrada. No se pudieron actualizar todos los listados. Actualiza la información antes de continuar.",
        });

        return true;
      } catch (error) {
        if (montadoRef.current) {
          setErrorPanel(mensajeError(error));
        }

        return false;
      } finally {
        operacionRef.current = false;

        if (montadoRef.current) {
          setOcupado(false);
        }
      }
    },
    [cargar],
  );

  // ==================================================
  // CONFIGURAR CAPACIDAD
  // ==================================================

  const configurarCapacidad = useCallback(
    ({ mentorId, capacidad }) =>
      ejecutarOperacion(async () => {
        if (cargando || errores.mentores) {
          throw new Error(
            "Actualiza el listado de mentores antes de continuar.",
          );
        }

        const mentor = obtenerMentor(mentorId);

        if (!mentor || mentor.estado !== "En gestión") {
          throw new Error("El mentor no tiene una gestión vigente.");
        }

        const texto = String(capacidad ?? "").trim();
        const cantidad = Number(texto);

        if (
          !/^\d+$/.test(texto) ||
          !Number.isSafeInteger(cantidad) ||
          cantidad > 2147483647
        ) {
          throw new Error("Ingresa una capacidad válida.");
        }

        const asignados = Number(mentor.total_estudiantes);

        if (
          mentor.total_estudiantes == null ||
          !Number.isSafeInteger(asignados) ||
          asignados < 0
        ) {
          throw new Error(
            "No se pudo determinar la cantidad de estudiantes acompañados. Actualiza el listado.",
          );
        }

        if (cantidad < asignados) {
          throw new Error(
            `La capacidad no puede ser inferior a los ${asignados} estudiantes que acompaña actualmente.`,
          );
        }

        await mentoriaService.configurarCapacidad({
          mentorId,
          capacidad: cantidad,
        });
      }, "Capacidad actualizada correctamente."),
    [ejecutarOperacion, obtenerMentor, cargando, errores.mentores],
  );

  // ==================================================
  // ASIGNAR MENTOR
  // ==================================================

  const asignarMentor = useCallback(
    ({ estudianteId, mentorId, motivo = null }) =>
      ejecutarOperacion(async () => {
        if (
          cargando ||
          errores.estudiantes ||
          errores.mentores ||
          errores.solicitudesOrientadas
        ) {
          throw new Error(
            "Actualiza la información antes de realizar la asignación.",
          );
        }

        const estudiante = obtenerEstudiante(estudianteId);

        const mentor = obtenerMentor(mentorId);

        if (
          !estudiante ||
          estudiante.asignacion_id != null ||
          estudiante.puede_asignar !== true ||
          estudiante.estado_mentoria !== "orientada_pendiente"
        ) {
          throw new Error(
            "El estudiante no tiene una solicitud de asignación orientada pendiente.",
          );
        }

        const solicitud = solicitudesOrientadasPendientes.find(
          (registro) =>
            mismoId(registro.id, estudiante.solicitud_id) &&
            mismoId(registro.estudiante_id, estudiante.id),
        );

        if (!solicitud) {
          throw new Error(
            "No se encontró la solicitud vigente. Actualiza la información.",
          );
        }

        if (!mentor || !mentorDisponible(mentor)) {
          throw new Error(
            "El mentor no tiene disponibilidad para nuevos estudiantes.",
          );
        }

        await mentoriaService.asignarMentor({
          estudianteId,
          mentorId,
          asignacionActualId: null,
          motivo,
        });
      }, "Mentor asignado correctamente."),
    [
      ejecutarOperacion,
      obtenerEstudiante,
      obtenerMentor,
      solicitudesOrientadasPendientes,
      cargando,
      errores.estudiantes,
      errores.mentores,
      errores.solicitudesOrientadas,
    ],
  );

  // ==================================================
  // CAMBIAR MENTOR
  // ==================================================

  const cambiarMentor = useCallback(
    ({ estudianteId, mentorId, asignacionActualId, motivo }) =>
      ejecutarOperacion(async () => {
        if (cargando || errores.estudiantes || errores.mentores) {
          throw new Error("Actualiza la información antes de continuar.");
        }

        const estudiante = obtenerEstudiante(estudianteId);

        const mentor = obtenerMentor(mentorId);

        if (
          !estudiante ||
          !mismoId(estudiante.asignacion_id, asignacionActualId)
        ) {
          throw new Error(
            "La asignación ha cambiado. Actualiza la información.",
          );
        }

        if (
          !mentor ||
          !mentorDisponible(mentor) ||
          mismoId(estudiante.mentor_id, mentorId)
        ) {
          throw new Error("Selecciona otro mentor con disponibilidad.");
        }

        await mentoriaService.asignarMentor({
          estudianteId,
          mentorId,
          asignacionActualId,
          motivo,
        });
      }, "El cambio de mentor se registró correctamente."),
    [
      ejecutarOperacion,
      obtenerEstudiante,
      obtenerMentor,
      cargando,
      errores.estudiantes,
      errores.mentores,
    ],
  );

  // ==================================================
  // FINALIZAR ACOMPAÑAMIENTO
  // ==================================================

  const finalizarAsignacion = useCallback(
    ({ estudianteId, asignacionId, motivo }) =>
      ejecutarOperacion(async () => {
        if (cargando || errores.estudiantes) {
          throw new Error("Actualiza la información antes de continuar.");
        }

        const estudiante = obtenerEstudiante(estudianteId);

        if (!estudiante || !mismoId(estudiante.asignacion_id, asignacionId)) {
          throw new Error("La asignación ya no se encuentra vigente.");
        }

        await mentoriaService.finalizarAsignacion({
          asignacionId,
          motivo,
        });
      }, "El acompañamiento ha finalizado correctamente."),
    [ejecutarOperacion, obtenerEstudiante, cargando, errores.estudiantes],
  );

  // ==================================================
  // RESOLVER SOLICITUD DE CAMBIO
  // ==================================================

  const resolverSolicitudCambio = useCallback(
    ({ solicitudId, decision, respuesta, nuevoMentorId = null }) =>
      ejecutarOperacion(async () => {
        if (
          cargando ||
          errores.solicitudesCambio ||
          errores.estudiantes ||
          (decision === "aprobada" && errores.mentores)
        ) {
          throw new Error(
            "Actualiza la información antes de atender la solicitud.",
          );
        }

        const solicitud = solicitudesCambioPendientes.find((registro) =>
          mismoId(registro.id, solicitudId),
        );

        if (!solicitud) {
          throw new Error("La solicitud ya no se encuentra pendiente.");
        }

        const estudiante = obtenerEstudiante(solicitud.estudiante_id);

        if (
          !estudiante ||
          estudiante.asignacion_id == null ||
          !mismoId(estudiante.mentor_id, solicitud.mentor_actual_id)
        ) {
          throw new Error(
            "La asignación relacionada ha cambiado. Actualiza la información.",
          );
        }

        if (decision === "aprobada") {
          const mentor = obtenerMentor(nuevoMentorId);

          if (
            !mentor ||
            !mentorDisponible(mentor) ||
            mismoId(mentor.id, solicitud.mentor_actual_id)
          ) {
            throw new Error("Selecciona un nuevo mentor con disponibilidad.");
          }
        }

        await mentoriaService.resolverSolicitudCambio({
          solicitudId,
          decision,
          respuesta,
          nuevoMentorId,
        });
      }, "La solicitud ha sido atendida correctamente."),
    [
      ejecutarOperacion,
      solicitudesCambioPendientes,
      obtenerEstudiante,
      obtenerMentor,
      cargando,
      errores.solicitudesCambio,
      errores.estudiantes,
      errores.mentores,
    ],
  );

  // ==================================================
  // LIMPIEZA DE MENSAJES
  // ==================================================

  const limpiarAviso = useCallback(() => {
    setAviso(null);
  }, []);

  const limpiarErrorPanel = useCallback(() => {
    setErrorPanel("");
  }, []);

  // ==================================================
  // INTERFAZ PÚBLICA DEL HOOK
  // ==================================================

  return {
    ...datos,

    errores,
    errorGeneral,
    cargando,
    ocupado,
    aviso,

    resumen,

    mentoresDisponibles,
    mentoresEnGestion,

    estudiantesConMentor,
    estudiantesSinMentor,
    estudiantesPorAsignar,

    solicitudesOrientadasPendientes,
    solicitudesCambioPendientes,

    panel,
    errorPanel,

    estudianteSeleccionado,
    mentorSeleccionado,

    historial,
    cargandoHistorial,

    actualizar,

    abrirPanel,
    cerrarPanel,

    obtenerEstudiante,
    obtenerMentor,
    obtenerEstudiantesDelMentor,
    obtenerMentoresDisponibles,

    consultarHistorial,

    configurarCapacidad,
    asignarMentor,
    cambiarMentor,
    finalizarAsignacion,
    resolverSolicitudCambio,

    limpiarAviso,
    limpiarErrorPanel,
  };
}
