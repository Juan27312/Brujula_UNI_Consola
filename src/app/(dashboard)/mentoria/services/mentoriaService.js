import { supabase } from "@/lib/supabaseClient";

// ==================================================
// SERVICIO DE GESTIÓN DE MENTORÍA
// Brújula UNI
// Compatible con Next.js Static Export
// ==================================================

const MENSAJE_CONEXION =
  "No se pudo completar la operación. Verifica tu conexión e inténtalo nuevamente.";

const MENSAJE_FORMATO =
  "La respuesta del servidor no tiene el formato esperado.";

export class MentoriaError extends Error {
  constructor(message, code = "MENTORIA_ERROR") {
    super(message);
    this.name = "MentoriaError";
    this.code = code;
  }
}

// ==================================================
// VALIDACIONES
// ==================================================

function validarId(valor, etiqueta) {
  const id = String(valor ?? "").trim();

  if (
    !/^[1-9]\d*$/.test(id) ||
    id.length > 19 ||
    BigInt(id) > 9223372036854775807n
  ) {
    throw new MentoriaError(`${etiqueta} no válido.`, "VALIDACION");
  }

  return id;
}

function validarTexto(
  valor,
  etiqueta,
  { obligatorio = false, maximo = null } = {},
) {
  const texto = String(valor ?? "").trim();

  if (obligatorio && !texto) {
    throw new MentoriaError(`Indica ${etiqueta}.`, "VALIDACION");
  }

  if (maximo !== null && texto.length > maximo) {
    throw new MentoriaError(
      `El texto no puede superar los ${maximo} caracteres.`,
      "VALIDACION",
    );
  }

  return texto || null;
}

function validarCapacidad(valor) {
  const texto = String(valor ?? "").trim();
  const capacidad = Number(texto);

  if (
    !/^\d+$/.test(texto) ||
    !Number.isSafeInteger(capacidad) ||
    capacidad < 0 ||
    capacidad > 2147483647
  ) {
    throw new MentoriaError(
      "Ingresa una capacidad válida, igual o mayor que cero.",
      "VALIDACION",
    );
  }

  return capacidad;
}

function obtenerLista(data, clave) {
  const registros = Array.isArray(data) ? data : data?.[clave];

  if (
    !Array.isArray(registros) ||
    registros.some(
      (registro) =>
        !registro || typeof registro !== "object" || Array.isArray(registro),
    )
  ) {
    throw new MentoriaError(MENSAJE_FORMATO, "RESPUESTA_INVALIDA");
  }

  return registros;
}

function obtenerObjeto(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new MentoriaError(MENSAJE_FORMATO, "RESPUESTA_INVALIDA");
  }

  return data;
}

function obtenerConfirmacion(data) {
  const resultado = obtenerObjeto(data);

  if (resultado.ok !== true) {
    throw new MentoriaError(MENSAJE_FORMATO, "CONFIRMACION_INVALIDA");
  }

  return resultado;
}

// ==================================================
// TRATAMIENTO DE ERRORES
// ==================================================

function transformarError(error) {
  if (error instanceof MentoriaError) {
    return error;
  }

  const codigo = String(error?.code ?? "");

  if (codigo === "P0001") {
    return new MentoriaError(
      error.message || "La operación no está permitida.",
      codigo,
    );
  }

  if (codigo === "42501" || codigo === "PGRST301" || codigo === "PGRST303") {
    return new MentoriaError(
      "Tu sesión no está autorizada para realizar esta operación.",
      codigo,
    );
  }

  if (codigo === "23505") {
    return new MentoriaError(
      "Ya existe un registro relacionado con esta operación. Actualiza la información.",
      codigo,
    );
  }

  if (codigo === "23503") {
    return new MentoriaError(
      "La información relacionada ha cambiado. Actualiza el listado.",
      codigo,
    );
  }

  return new MentoriaError(MENSAJE_CONEXION, codigo || "ERROR_CONEXION");
}

// ==================================================
// COMUNICACIÓN CON SUPABASE
// ==================================================

async function ejecutarRPC(funcion, parametros = {}, { signal } = {}) {
  try {
    let consulta = supabase.rpc(funcion, parametros);

    if (signal) {
      consulta = consulta.abortSignal(signal);
    }

    const { data, error } = await consulta;

    if (signal?.aborted) {
      throw new MentoriaError("Consulta cancelada.", "CANCELADA");
    }

    if (error) {
      throw transformarError(error);
    }

    if (data?.ok === false) {
      throw new MentoriaError(
        data.mensaje || "La operación no fue completada.",
        "OPERACION_RECHAZADA",
      );
    }

    return data;
  } catch (error) {
    if (signal?.aborted) {
      throw new MentoriaError("Consulta cancelada.", "CANCELADA");
    }

    throw transformarError(error);
  }
}

// ==================================================
// ADMINISTRADOR Y CARRERA
// ==================================================

async function consultarAdministrador(opciones = {}) {
  const perfil = obtenerObjeto(
    await ejecutarRPC("brujula_admin_actual", {}, opciones),
  );

  if (perfil.rol !== "admin_carrera") {
    throw new MentoriaError(
      "Esta sección está reservada al administrador por carrera.",
      "SIN_PERMISO",
    );
  }

  validarId(perfil.id, "Administrador");
  validarId(perfil.carrera_id, "Carrera");

  return perfil;
}

async function consultarCarrera(carreraId, { signal } = {}) {
  const id = validarId(carreraId, "Carrera");

  try {
    let consulta = supabase
      .from("carreras")
      .select("id, nombre")
      .eq("id", id)
      .maybeSingle();

    if (signal) {
      consulta = consulta.abortSignal(signal);
    }

    const { data, error } = await consulta;

    if (signal?.aborted) {
      throw new MentoriaError("Consulta cancelada.", "CANCELADA");
    }

    if (error) {
      throw transformarError(error);
    }

    if (!data) {
      throw new MentoriaError(
        "No se encontró la carrera asignada.",
        "CARRERA_NO_ENCONTRADA",
      );
    }

    return data;
  } catch (error) {
    throw transformarError(error);
  }
}

// ==================================================
// ESTUDIANTES
// ==================================================

async function listarEstudiantes(opciones = {}) {
  const data = await ejecutarRPC(
    "brujula_listar_estudiantes_mentoria",
    {},
    opciones,
  );

  return obtenerLista(data, "estudiantes");
}

async function consultarHistorial(estudianteId, opciones = {}) {
  const data = await ejecutarRPC(
    "brujula_historial_mentoria_estudiante",
    {
      p_estudiante_id: validarId(estudianteId, "Estudiante"),
    },
    opciones,
  );

  return obtenerLista(data, "historial");
}

// ==================================================
// MENTORES
// ==================================================

async function listarMentores(opciones = {}) {
  const data = await ejecutarRPC("brujula_listar_mentores", {}, opciones);

  return obtenerLista(data, "mentores");
}

async function configurarCapacidad({ mentorId, capacidad }) {
  const data = await ejecutarRPC("brujula_mentor_configurar_capacidad", {
    p_mentor_id: validarId(mentorId, "Mentor"),
    p_capacidad: validarCapacidad(capacidad),
  });

  return obtenerConfirmacion(data);
}

// ==================================================
// SOLICITUDES DE ASIGNACIÓN ORIENTADA
// ==================================================

async function listarSolicitudesOrientadas(opciones = {}) {
  const data = await ejecutarRPC(
    "brujula_admin_listar_solicitudes_mentoria",
    {},
    opciones,
  );

  return obtenerLista(data, "solicitudes");
}

// ==================================================
// SOLICITUDES DE CAMBIO DE MENTOR
// ==================================================

async function listarSolicitudesCambio(opciones = {}) {
  const data = await ejecutarRPC(
    "brujula_listar_solicitudes_cambio_mentor",
    {},
    opciones,
  );

  return obtenerLista(data, "solicitudes");
}

async function resolverSolicitudCambio({
  solicitudId,
  decision,
  respuesta,
  nuevoMentorId = null,
}) {
  if (!["aprobada", "rechazada"].includes(decision)) {
    throw new MentoriaError("Selecciona una decisión válida.", "VALIDACION");
  }

  const data = await ejecutarRPC("brujula_resolver_solicitud_cambio_mentor", {
    p_solicitud_id: validarId(solicitudId, "Solicitud"),
    p_decision: decision,
    p_respuesta: validarTexto(respuesta, "la respuesta al estudiante", {
      obligatorio: true,
    }),
    p_nuevo_mentor_id:
      decision === "aprobada" ? validarId(nuevoMentorId, "Nuevo mentor") : null,
  });

  return obtenerConfirmacion(data);
}

// ==================================================
// ASIGNACIONES
// ==================================================

async function asignarMentor({
  estudianteId,
  mentorId,
  asignacionActualId = null,
  motivo = null,
}) {
  const esCambio = asignacionActualId !== null;

  const data = await ejecutarRPC("brujula_asignar_mentor_estudiante", {
    p_estudiante_id: validarId(estudianteId, "Estudiante"),
    p_mentor_id: validarId(mentorId, "Mentor"),
    p_asignacion_actual_id: esCambio
      ? validarId(asignacionActualId, "Asignación")
      : null,
    p_motivo: validarTexto(motivo, "el motivo del cambio", {
      obligatorio: esCambio,
    }),
  });

  return obtenerConfirmacion(data);
}

async function finalizarAsignacion({ asignacionId, motivo }) {
  const data = await ejecutarRPC("brujula_finalizar_asignacion_mentoria", {
    p_asignacion_id: validarId(asignacionId, "Asignación"),
    p_motivo: validarTexto(motivo, "el motivo de finalización", {
      obligatorio: true,
    }),
  });

  return obtenerConfirmacion(data);
}

// ==================================================
// NOTIFICACIONES
// ==================================================

async function consultarNotificaciones({
  limite = 20,
  antesDeId = null,
  signal,
} = {}) {
  const cantidad = Number(limite);

  if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > 100) {
    throw new MentoriaError(
      "El límite de notificaciones debe estar entre 1 y 100.",
      "VALIDACION",
    );
  }

  const data = obtenerConfirmacion(
    await ejecutarRPC(
      "brujula_mentoria_mis_notificaciones",
      {
        p_limite: cantidad,
        p_antes_de_id:
          antesDeId === null ? null : validarId(antesDeId, "Notificación"),
      },
      { signal },
    ),
  );

  return {
    ...data,
    notificaciones: obtenerLista(data, "notificaciones"),
  };
}

async function leerNotificacion(notificacionId) {
  const data = await ejecutarRPC("brujula_mentoria_leer_notificacion", {
    p_notificacion_id: validarId(notificacionId, "Notificación"),
  });

  return obtenerConfirmacion(data);
}

async function leerTodasNotificaciones() {
  const data = await ejecutarRPC("brujula_mentoria_leer_todas_notificaciones");

  return obtenerConfirmacion(data);
}

// ==================================================
// SERVICIO PÚBLICO
// ==================================================

export const mentoriaService = Object.freeze({
  consultarAdministrador,
  consultarCarrera,

  listarEstudiantes,
  consultarHistorial,

  listarMentores,
  configurarCapacidad,

  listarSolicitudesOrientadas,
  listarSolicitudesCambio,
  resolverSolicitudCambio,

  asignarMentor,
  finalizarAsignacion,

  consultarNotificaciones,
  leerNotificacion,
  leerTodasNotificaciones,
});

export default mentoriaService;
