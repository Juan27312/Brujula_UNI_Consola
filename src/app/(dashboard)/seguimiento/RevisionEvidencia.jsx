
"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { RotateCcw, Save } from "lucide-react";

import { supabase } from "@/lib/supabaseClient";
import css from "./RevisionEvidencia.module.css";

const ESTADOS = [
  {
    valor: "sin_revisar",
    etiqueta: "Pendiente",
  },
  {
    valor: "validada",
    etiqueta: "Revisada",
  },
  {
    valor: "observada",
    etiqueta: "Con observaciones",
  },
];

const MAX_CARACTERES = 3000;

function normalizar(texto) {
  return String(texto ?? "").trim();
}

export default function RevisionEvidencia(props) {
  const origen = props.evidencia.origen ?? "actividad";
  const identidad = `${origen}-${props.evidencia.id}`;

  return (
    <FormularioRevision
      key={identidad}
      {...props}
      origen={origen}
      identidad={identidad}
    />
  );
}

function FormularioRevision({
  evidencia,
  alGuardar,
  onEstadoFormulario,
  notificar,
  origen,
  identidad,
}) {
  const inicial = {
    estado: evidencia.estado_revision || "sin_revisar",
    observaciones: evidencia.observaciones || "",
  };

  const [estado, setEstado] = useState(inicial.estado);
  const [observaciones, setObservaciones] = useState(
    inicial.observaciones
  );

  const [confirmado, setConfirmado] = useState(inicial);
  const [operaciones, setOperaciones] = useState(0);
  const [guardandoTexto, setGuardandoTexto] = useState(false);
  const [borradorRecuperable, setBorradorRecuperable] =
    useState(null);

  const servidorRef = useRef(inicial);
  const estadoRef = useRef(inicial.estado);
  const textoRef = useRef(inicial.observaciones);

  const colaRef = useRef(Promise.resolve());
  const operacionesRef = useRef(0);
  const sincronizacionEnColaRef = useRef(false);

  const montadoRef = useRef(false);
  const guardandoTextoRef = useRef(false);

  const claveRef = useRef(null);
  const editadoRef = useRef(false);
  const textareaRef = useRef(null);

  const alGuardarRef = useRef(alGuardar);
  const notificarRef = useRef(notificar);

  alGuardarRef.current = alGuardar;
  notificarRef.current = notificar;

  const id = evidencia.id;

  const cambiosTexto =
    normalizar(observaciones) !==
    normalizar(confirmado.observaciones);

  const estadoPendiente =
    estado !== confirmado.estado;

  const requiereOrientacion =
    estado === "observada" &&
    !normalizar(confirmado.observaciones);

  const hayCambios =
    cambiosTexto ||
    estadoPendiente ||
    requiereOrientacion;

  const guardando = operaciones > 0 || guardandoTexto;

  // ==================================================
  // RECUPERACIÓN DE BORRADORES
  // ==================================================

  // Recuperar una orientación únicamente para
  // el usuario, origen y evidencia correspondientes.

  useEffect(() => {
    montadoRef.current = true;
    let cancelado = false;

    async function prepararBorrador() {
      try {
        const {
          data: { user },
          error,
        } = await supabase.auth.getUser();

        if (cancelado || error || !user) return;

        // Conservar los borradores anteriores y evitar
        // conflictos entre evidencias de distintas tablas.

        const clave =
          origen === "actividad"
            ? `brujula:revision:${user.id}:${id}`
            : `brujula:revision:${user.id}:${origen}:${id}`;

        claveRef.current = clave;

        const almacenado =
          window.sessionStorage.getItem(clave);

        const guardado =
          servidorRef.current.observaciones;

        if (editadoRef.current) {
          const actual = textoRef.current;

          if (
            normalizar(actual) === normalizar(guardado)
          ) {
            window.sessionStorage.removeItem(clave);
          } else {
            window.sessionStorage.setItem(
              clave,
              actual
            );
          }

          return;
        }

        if (almacenado === null) return;

        if (
          normalizar(almacenado) ===
          normalizar(guardado)
        ) {
          window.sessionStorage.removeItem(clave);
          return;
        }

        setBorradorRecuperable(almacenado);
      } catch {
        // Si no se permite almacenar el borrador,
        // la edición del formulario continúa.
      }
    }

    prepararBorrador();

    return () => {
      cancelado = true;
      montadoRef.current = false;
    };
  }, [id, origen]);

  // ==================================================
  // ESTADO DEL FORMULARIO
  // ==================================================

  useEffect(() => {
    onEstadoFormulario?.({
      cambios: hayCambios,
      guardando,
    });
  }, [
    hayCambios,
    guardando,
    onEstadoFormulario,
  ]);

  // Protección ante el cierre de la pestaña.

  useEffect(() => {
    if (!hayCambios && !guardando) return;

    function prevenirSalida(evento) {
      evento.preventDefault();
      evento.returnValue = "";
    }

    window.addEventListener(
      "beforeunload",
      prevenirSalida
    );

    return () => {
      window.removeEventListener(
        "beforeunload",
        prevenirSalida
      );
    };
  }, [hayCambios, guardando]);

  // ==================================================
  // GUARDAR REVISIÓN EN SUPABASE
  // ==================================================

  const ejecutarRPC = useCallback(
    async (nuevoEstado, nuevasObservaciones) => {
      const {
        data: { user },
        error: errorSesion,
      } = await supabase.auth.getUser();

      if (errorSesion || !user) {
        throw new Error(
          "Tu sesión ha finalizado. Ingresa nuevamente."
        );
      }

      // Función exclusiva del mentor.
      // Admite evidencias de actividades anteriores,
      // avances de metas y avances de actividades.

      const { data, error } = await supabase.rpc(
        "brujula_mentor_revisar_evidencia",
        {
          p_origen: origen,
          p_evidencia_id: id,
          p_estado: nuevoEstado,
          p_observaciones: nuevasObservaciones,
        }
      );

      if (error || !data?.ok) {
        throw new Error(
          error?.message ||
            data?.message ||
            "No se pudo guardar la revisión."
        );
      }

      const resultado = {
        estado: data.estado_revision,
        observaciones: data.observaciones || "",
      };

      // Solo una respuesta confirmada actualiza
      // la evidencia de la pantalla principal.

      servidorRef.current = resultado;

      if (montadoRef.current) {
        setConfirmado(resultado);

        alGuardarRef.current?.(id, {
          origen,
          estado_revision: resultado.estado,
          observaciones: resultado.observaciones,
          revisado_por: data.revisado_por,
          revisado_en: data.revisado_en,
        });
      }

      return resultado;
    },
    [id, origen]
  );

  // ==================================================
  // COLA DE OPERACIONES
  // ==================================================

  // Ordenar todas las escrituras de esta evidencia.

  const encolar = useCallback((operacion) => {
    operacionesRef.current += 1;

    if (montadoRef.current) {
      setOperaciones(operacionesRef.current);
    }

    const tarea = colaRef.current
      .catch(() => {})
      .then(operacion)
      .finally(() => {
        operacionesRef.current = Math.max(
          0,
          operacionesRef.current - 1
        );

        if (montadoRef.current) {
          setOperaciones(operacionesRef.current);
        }
      });

    colaRef.current = tarea.catch(() => {});

    return tarea;
  }, []);

  // ==================================================
  // SINCRONIZACIÓN DEL BORRADOR
  // ==================================================

  function sincronizarBorrador(texto) {
    if (!claveRef.current) return;

    try {
      const guardado =
        servidorRef.current.observaciones;

      if (
        normalizar(texto) === normalizar(guardado)
      ) {
        window.sessionStorage.removeItem(
          claveRef.current
        );
      } else {
        window.sessionStorage.setItem(
          claveRef.current,
          texto
        );
      }
    } catch {
      // La orientación continúa disponible
      // en el formulario.
    }
  }

  // ==================================================
  // SINCRONIZACIÓN DEL ESTADO DE REVISIÓN
  // ==================================================

  // Reconciliar la última selección del mentor
  // con el estado confirmado en Supabase.

  async function reconciliarEstado() {
    while (montadoRef.current) {
      const elegido = estadoRef.current;
      const guardado = servidorRef.current;

      if (elegido === guardado.estado) {
        return;
      }

      if (
        elegido === "observada" &&
        !normalizar(guardado.observaciones)
      ) {
        // La orientación debe guardarse
        // mediante el botón correspondiente.
        return;
      }

      try {
        const resultado = await ejecutarRPC(
          elegido,
          guardado.observaciones
        );

        if (!montadoRef.current) return;

        // Si cambió otra vez la selección,
        // el bucle registra la elección más reciente.

        if (estadoRef.current !== resultado.estado) {
          continue;
        }

        notificarRef.current?.(
          "Estado actualizado.",
          "exito"
        );

        return;
      } catch {
        if (!montadoRef.current) return;

        // Recuperar el estado confirmado solo si
        // no existe otra selección más reciente.

        if (estadoRef.current === elegido) {
          estadoRef.current =
            servidorRef.current.estado;

          setEstado(servidorRef.current.estado);

          notificarRef.current?.(
            "No se pudo actualizar el estado. Inténtalo nuevamente.",
            "error"
          );

          return;
        }

        // Si ya seleccionó otro estado, intentar
        // registrar esa elección en la siguiente vuelta.
      }
    }
  }

  function solicitarSincronizacion() {
    if (sincronizacionEnColaRef.current) return;

    sincronizacionEnColaRef.current = true;

    encolar(async () => {
      try {
        await reconciliarEstado();
      } finally {
        sincronizacionEnColaRef.current = false;
      }
    }).catch(() => {
      sincronizacionEnColaRef.current = false;

      if (montadoRef.current) {
        notificarRef.current?.(
          "No se pudo actualizar el estado.",
          "error"
        );
      }
    });
  }

  // ==================================================
  // SELECCIONAR ESTADO
  // ==================================================

  function seleccionarEstado(nuevoEstado) {
    if (estadoRef.current === nuevoEstado) return;

    estadoRef.current = nuevoEstado;
    setEstado(nuevoEstado);

    if (
      nuevoEstado === "observada" &&
      !normalizar(servidorRef.current.observaciones)
    ) {
      textareaRef.current?.focus({
        preventScroll: true,
      });

      return;
    }

    solicitarSincronizacion();
  }

  // ==================================================
  // EDITAR ORIENTACIÓN
  // ==================================================

  function escribirObservacion(valor) {
    editadoRef.current = true;

    textoRef.current = valor;
    setObservaciones(valor);

    setBorradorRecuperable(null);
    sincronizarBorrador(valor);
  }

  function recuperarBorrador() {
    if (borradorRecuperable === null) return;

    escribirObservacion(borradorRecuperable);

    textareaRef.current?.focus({
      preventScroll: true,
    });
  }

  function descartarBorrador() {
    try {
      if (claveRef.current) {
        window.sessionStorage.removeItem(
          claveRef.current
        );
      }
    } catch {
      // No afecta al formulario.
    }

    setBorradorRecuperable(null);
  }

  // ==================================================
  // GUARDAR OBSERVACIONES
  // ==================================================

  async function guardarObservaciones(evento) {
    evento.preventDefault();

    if (guardandoTextoRef.current) return;

    const texto = normalizar(textoRef.current);

    if (texto.length > MAX_CARACTERES) {
      notificarRef.current?.(
        "La orientación supera la extensión permitida.",
        "error"
      );

      return;
    }

    if (
      estadoRef.current === "observada" &&
      !texto
    ) {
      notificarRef.current?.(
        "Escribe una orientación para continuar.",
        "error"
      );

      textareaRef.current?.focus({
        preventScroll: true,
      });

      return;
    }

    const textoYaGuardado =
      texto ===
      normalizar(servidorRef.current.observaciones);

    const requiereGuardarEstado =
      estadoRef.current === "observada" &&
      servidorRef.current.estado !== "observada";

    if (textoYaGuardado && !requiereGuardarEstado) {
      return;
    }

    guardandoTextoRef.current = true;
    setGuardandoTexto(true);

    try {
      await encolar(async () => {
        const elegido = estadoRef.current;

        if (elegido === "observada" && !texto) {
          throw new Error(
            "Escribe una orientación para continuar."
          );
        }

        return ejecutarRPC(elegido, texto);
      });

      if (!montadoRef.current) return;

      // Conserva cualquier modificación realizada
      // mientras se procesaba el guardado.

      sincronizarBorrador(textoRef.current);

      if (normalizar(textoRef.current) === texto) {
        setBorradorRecuperable(null);
      }

      notificarRef.current?.(
        "Observaciones guardadas.",
        "exito"
      );

      // Puede haber cambiado la selección mientras
      // se guardaba la orientación.

      if (
        estadoRef.current !==
        servidorRef.current.estado
      ) {
        solicitarSincronizacion();
      }
    } catch (error) {
      if (montadoRef.current) {
        notificarRef.current?.(
          error?.message ||
            "No se pudieron guardar las observaciones.",
          "error"
        );
      }
    } finally {
      guardandoTextoRef.current = false;

      if (montadoRef.current) {
        setGuardandoTexto(false);
      }
    }
  }

  // ==================================================
  // ESTADO DEL BOTÓN DE GUARDADO
  // ==================================================

  const botonHabilitado =
    (cambiosTexto || requiereOrientacion) &&
    !guardandoTexto &&
    !(
      estado === "observada" &&
      !normalizar(observaciones)
    );

  // ==================================================
  // INTERFAZ
  // ==================================================

  return (
    <form
      className={css.formulario}
      onSubmit={guardarObservaciones}
    >
      <div className={css.contenido}>
        <fieldset
          className={css.estados}
          aria-label="Estado de revisión"
        >
          <div className={css.tituloEstado}>
            <span>Estado de revisión</span>

            {operaciones > 0 && estadoPendiente && (
              <span
                className={css.estadoTransitorio}
                role="status"
                aria-live="polite"
              >
                Actualizando…
              </span>
            )}
          </div>

          <div className={css.opciones}>
            {ESTADOS.map((item) => (
              <label
                key={item.valor}
                className={css.opcion}
              >
                <input
                  type="radio"
                  name={`revision-${identidad}`}
                  value={item.valor}
                  checked={estado === item.valor}
                  onChange={() =>
                    seleccionarEstado(item.valor)
                  }
                />

                <span className={css.opcionTexto}>
                  {item.etiqueta}
                </span>

                <span
                  className={css.acentoInferior}
                  aria-hidden="true"
                />
              </label>
            ))}
          </div>
        </fieldset>

        <section className={css.seccionOrientacion}>
          <div className={css.encabezadoOrientacion}>
            <h3>
              Orientaciones para el estudiante
            </h3>

            {requiereOrientacion && (
              <span className={css.orientacionObligatoria}>
                Orientación obligatoria
              </span>
            )}
          </div>

          {borradorRecuperable !== null && (
            <div className={css.recuperacion}>
              <div className={css.recuperacionMensaje}>
                <RotateCcw
                  size={15}
                  aria-hidden="true"
                />

                <span>
                  Tienes una orientación anterior sin guardar.
                </span>
              </div>

              <div className={css.recuperacionAcciones}>
                <button
                  type="button"
                  onClick={descartarBorrador}
                >
                  Descartar
                </button>

                <button
                  type="button"
                  onClick={recuperarBorrador}
                >
                  Recuperar
                </button>
              </div>
            </div>
          )}

          <div
            className={`${css.campo} ${
              observaciones ? css.campoConValor : ""
            }`}
          >
            <textarea
              ref={textareaRef}
              id={`observacion-${identidad}`}
              className={css.textarea}
              value={observaciones}
              rows={6}
              maxLength={MAX_CARACTERES}
              placeholder=" "
              aria-required={requiereOrientacion}
              onChange={(evento) =>
                escribirObservacion(
                  evento.target.value
                )
              }
            />

            <label
              htmlFor={`observacion-${identidad}`}
              className={css.etiqueta}
            >
              Escribe tu orientación
            </label>
          </div>

          <div className={css.infoCampo}>
            <span className={css.contador}>
              {observaciones.length} / {MAX_CARACTERES}
            </span>
          </div>
        </section>
      </div>

      <footer className={css.pie}>
        <button
          type="submit"
          className={css.guardar}
          disabled={!botonHabilitado}
        >
          <Save size={16} aria-hidden="true" />

          {guardandoTexto
            ? "Guardando…"
            : "Guardar observaciones"}
        </button>
      </footer>
    </form>
  );
}
