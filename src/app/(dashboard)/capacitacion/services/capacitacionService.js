
import { Upload } from "tus-js-client";
import { supabase } from "@/lib/supabaseClient";

// ==================================================
// COMUNICACIÓN CON SUPABASE
// ==================================================

async function rpc(nombre, parametros = {}) {
  const { data, error } = await supabase.rpc(
    `brujula_capacitacion_${nombre}`,
    parametros
  );

  if (error) {
    throw new Error(
      error.message || "No se pudo completar la operación."
    );
  }

  return data;
}

// ==================================================
// SERVICIO DE CAPACITACIÓN
// ==================================================

export const capacitacionService = {

  // ==================================================
  // USUARIO Y CAPACITACIÓN
  // ==================================================

  usuarioActual: () =>
    rpc("usuario_actual"),

  miPrograma: () =>
    rpc("mi_programa"),

  miHistorial: () =>
    rpc("mi_historial"),

  seguimiento: () =>
    rpc("seguimiento"),

  // ==================================================
  // PROGRESO
  // ==================================================

  registrarProgreso: (
    id,
    porcentaje = 0,
    posicion = null,
    completar = false
  ) =>
    rpc("registrar_progreso", {
      p_leccion_id: id,
      p_porcentaje: porcentaje,
      p_posicion_video_segundos: posicion,
      p_completar: completar,
    }),

  // ==================================================
  // EVALUACIONES DEL PARTICIPANTE
  // ==================================================

  iniciarEvaluacion: (id) =>
    rpc("iniciar_evaluacion", {
      p_evaluacion_id: id,
    }),

  consultarIntento: (id) =>
    rpc("consultar_intento", {
      p_intento_id: id,
    }),

  guardarRespuesta: (intento, pregunta, opcion) =>
    rpc("guardar_respuesta", {
      p_intento_id: intento,
      p_pregunta_id: pregunta,
      p_opcion_id: opcion,
    }),

  finalizarEvaluacion: (id) =>
    rpc("finalizar_evaluacion", {
      p_intento_id: id,
    }),

  consultarResultado: (id) =>
    rpc("consultar_resultado", {
      p_intento_id: id,
    }),

  cancelarIntento: (id) =>
    rpc("cancelar_intento", {
      p_intento_id: id,
    }),

  // ==================================================
  // GESTIÓN DE PROGRAMAS
  // ==================================================

  listarProgramas: () =>
    rpc("listar_programas"),

  gestionarPrograma: (accion, id, datos = {}) =>
    rpc("gestionar_programa", {
      p_accion: accion,
      p_programa_id: id,
      p_datos: datos,
    }),

  // ==================================================
  // GESTIÓN DE TEMAS
  // ==================================================

  gestionarTema: (
    accion,
    programa,
    id,
    datos = {}
  ) =>
    rpc("gestionar_tema", {
      p_accion: accion,
      p_programa_id: programa,
      p_tema_id: id,
      p_datos: datos,
    }),

  // ==================================================
  // GESTIÓN DE LECCIONES
  // ==================================================

  gestionarLeccion: (
    accion,
    tema,
    id,
    datos = {}
  ) =>
    rpc("gestionar_leccion", {
      p_accion: accion,
      p_tema_id: tema,
      p_leccion_id: id,
      p_datos: datos,
    }),

  // ==================================================
  // GESTIÓN DE EVALUACIONES
  // ==================================================

  gestionarEvaluacion: (
    accion,
    programa,
    id,
    datos = {}
  ) =>
    rpc("gestionar_evaluacion", {
      p_accion: accion,
      p_programa_id: programa,
      p_evaluacion_id: id,
      p_datos: datos,
    }),

  gestionarPregunta: (
    accion,
    evaluacion,
    id,
    datos = {}
  ) =>
    rpc("gestionar_pregunta", {
      p_accion: accion,
      p_evaluacion_id: evaluacion,
      p_pregunta_id: id,
      p_datos: datos,
    }),

  consultarEvaluacion: (id) =>
    rpc("consultar_evaluacion", {
      p_programa_id: id,
    }),

  // ==================================================
  // PUBLICACIÓN
  // ==================================================

  publicarPrograma: (id) =>
    rpc("publicar_programa", {
      p_programa_id: id,
    }),
};

// ==================================================
// ALMACENAMIENTO DE MATERIALES
// ==================================================

const bucket = "brujula-capacitacion";

// ==================================================
// GENERAR ENLACE TEMPORAL DE ACCESO
// ==================================================

export async function enlaceMaterial(ruta) {
  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(ruta, 3600);

  if (error || !data?.signedUrl) {
    throw new Error(
      "No se pudo acceder al material."
    );
  }

  return data.signedUrl;
}

// ==================================================
// CARGA REANUDABLE DE ARCHIVOS
// ==================================================

export async function subirMaterial(
  programa,
  tipo,
  archivo,
  progreso
) {
  const video = tipo === "video";

  const mime = video
    ? "video/mp4"
    : "application/pdf";

  const ext = video ? "mp4" : "pdf";

  // Validar archivo.

  if (
    !archivo ||
    archivo.size === 0 ||
    archivo.size > 50 * 1024 * 1024 ||
    archivo.type !== mime ||
    !archivo.name.toLowerCase().endsWith(`.${ext}`)
  ) {
    throw new Error(
      `Seleccione un archivo ${ext.toUpperCase()} válido de hasta 50 MB.`
    );
  }

  // Verificar sesión.

  const { data, error } =
    await supabase.auth.getSession();

  if (error || !data.session) {
    throw new Error(
      "Inicie sesión nuevamente para cargar el material."
    );
  }

  // Generar una ruta única.

  const ruta = `programas/${programa}/${
    video ? "videos" : "documentos"
  }/${crypto.randomUUID()}.${ext}`;

  // Configurar almacenamiento.

  const endpoint = new URL(supabase.supabaseUrl);

  if (endpoint.hostname.endsWith(".supabase.co")) {
    endpoint.hostname = endpoint.hostname.replace(
      /\.supabase\.co$/,
      ".storage.supabase.co"
    );
  }

  endpoint.pathname = "/storage/v1/upload/resumable";

  // Ejecutar carga reanudable.

  await new Promise((resolve, reject) => {
    const upload = new Upload(archivo, {
      endpoint: endpoint.href,

      retryDelays: [
        0,
        1000,
        3000,
        5000,
        10000,
      ],

      headers: {
        authorization: `Bearer ${data.session.access_token}`,
        "x-upsert": "false",
      },

      uploadDataDuringCreation: true,

      removeFingerprintOnSuccess: true,

      chunkSize: 6 * 1024 * 1024,

      metadata: {
        bucketName: bucket,
        objectName: ruta,
        contentType: mime,
        cacheControl: "3600",
      },

      onError: () => {
        reject(
          new Error(
            "No se pudo cargar el archivo. Intente nuevamente."
          )
        );
      },

      onProgress: (bytes, total) => {
        progreso?.(
          Math.round((bytes * 100) / total)
        );
      },

      onSuccess: resolve,
    });

    upload.start();
  });

  return ruta;
}

// ==================================================
// ORDENAMIENTO DE CONTENIDOS — DRAG & DROP
// ==================================================

export function ordenarContenido(
  programa,
  tipo,
  grupo,
  anterior,
  nuevo
) {
  return rpc("ordenar", {
    p_programa_id: programa,
    p_tipo: tipo,
    p_grupo_id: grupo,
    p_anterior: anterior,
    p_nuevo: nuevo,
  });
}
