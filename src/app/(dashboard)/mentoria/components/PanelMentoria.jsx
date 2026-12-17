"use client";

import { useState, useId } from "react";

import styles from "../Mentoria.module.css";

import {
  Aviso,
  Boton,
  Campo,
  PanelLateral,
  SeccionDetalle,
  DatosDetalle,
  EstadoSolicitud,
  EstadoMentor,
  CapacidadMentor,
  EstadoVacio,
  Cargando,
  nombreEstudiante,
  formatearFecha,
  formatearNumero,
} from "./MentoriaUI";

function mismoId(a, b) {
  return a != null && b != null && String(a) === String(b);
}

const TITULOS = {
  capacidad: "Capacidad de acompañamiento",
  asignar: "Asignar mentor",
  cambiar: "Cambiar mentor",
  finalizar: "Finalizar acompañamiento",
  historial: "Historial de mentoría",
  mentor: "Información del mentor",
  solicitud_orientada: "Solicitud de asignación orientada",
  solicitud_cambio: "Solicitud de cambio de mentor",
};

// ==================================================
// SELECTOR DE MENTORES
// ==================================================

function SelectorMentores({ mentores, valor, onChange, disabled }) {
  return (
    <Campo
      etiqueta="Seleccionar mentor"
      obligatorio
      ayuda="Solo se muestran mentores con disponibilidad para nuevos estudiantes."
    >
      {(props) => (
        <select
          {...props}
          className={styles.selector}
          value={valor}
          disabled={disabled}
          onChange={(event) => onChange(event.target.value)}
        >
          <option value="">Selecciona un mentor</option>

          {mentores.map((mentor) => (
            <option key={mentor.id} value={String(mentor.id)}>
              {mentor.nombre}
              {" — "}
              {formatearNumero(mentor.disponibilidad)}
              {" disponibles"}
            </option>
          ))}
        </select>
      )}
    </Campo>
  );
}

// ==================================================
// CAMPO DE MOTIVO O RESPUESTA
// ==================================================

function CampoMotivo({
  valor,
  onChange,
  etiqueta = "Motivo",
  obligatorio = true,
  disabled = false,
}) {
  return (
    <Campo
      etiqueta={etiqueta}
      obligatorio={obligatorio}
      ayuda={`${valor.length} de 2000 caracteres`}
    >
      {(props) => (
        <textarea
          {...props}
          className={styles.textarea}
          value={valor}
          disabled={disabled}
          maxLength={2000}
          rows={4}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
    </Campo>
  );
}

// ==================================================
// HISTORIAL DE MENTORÍA
// ==================================================

function HistorialMentoria({ mentoria }) {
  if (mentoria.cargandoHistorial) {
    return <Cargando mensaje="Consultando historial..." />;
  }

  if (mentoria.errorPanel) {
    return null;
  }

  if (!mentoria.historial.length) {
    return (
      <EstadoVacio
        titulo="Sin historial de mentoría"
        descripcion="El estudiante todavía no tiene asignaciones registradas."
      />
    );
  }

  return (
    <>
      {mentoria.historial.map((registro, index) => (
        <SeccionDetalle
          key={registro.asignacion_id ?? registro.id ?? index}
          titulo={
            registro.mentor ||
            registro.nombre_mentor ||
            registro.mentor_nombre ||
            "Registro de acompañamiento"
          }
        >
          <DatosDetalle
            datos={[
              {
                etiqueta: "Estado",
                valor: registro.fecha_fin ? "Finalizado" : "Vigente",
              },
              {
                etiqueta: "Fecha de inicio",
                valor: formatearFecha(registro.fecha_inicio),
              },
              {
                etiqueta: "Fecha de finalización",
                valor: registro.fecha_fin
                  ? formatearFecha(registro.fecha_fin)
                  : "Acompañamiento vigente",
              },
              {
                etiqueta: "Motivo de finalización",
                valor: registro.motivo_finalizacion,
              },
            ]}
          />
        </SeccionDetalle>
      ))}
    </>
  );
}

// ==================================================
// INFORMACIÓN DEL MENTOR
// ==================================================

function InformacionMentor({ mentor }) {
  if (!mentor) {
    return <Aviso mensaje="No se encontró el mentor seleccionado." />;
  }

  return (
    <>
      <SeccionDetalle titulo="Información general">
        <DatosDetalle
          datos={[
            {
              etiqueta: "Nombre",
              valor: mentor.nombre,
            },
            {
              etiqueta: "Correo electrónico",
              valor: mentor.correo,
            },
            {
              etiqueta: "Carrera",
              valor: mentor.carrera,
            },
            {
              etiqueta: "Estado",
              valor: <EstadoMentor mentor={mentor} />,
            },
            {
              etiqueta: "Inicio de gestión",
              valor: formatearFecha(mentor.fecha_inicio),
            },
          ]}
        />
      </SeccionDetalle>

      <SeccionDetalle titulo="Acompañamiento">
        <CapacidadMentor mentor={mentor} />

        <DatosDetalle
          datos={[
            {
              etiqueta: "Estudiantes acompañados",
              valor: formatearNumero(mentor.total_estudiantes),
            },
            {
              etiqueta: "Disponibilidad",
              valor: formatearNumero(mentor.disponibilidad),
            },
          ]}
        />
      </SeccionDetalle>

      <SeccionDetalle titulo="Perfil del mentor">
        <DatosDetalle
          datos={[
            {
              etiqueta: "Presentación",
              valor: mentor.presentacion || "Sin presentación registrada",
            },
            {
              etiqueta: "Especialidades",
              valor: mentor.especialidades || "Sin especialidades registradas",
            },
          ]}
        />
      </SeccionDetalle>
    </>
  );
}

// ==================================================
// DETALLE DE SOLICITUD
// ==================================================

function DetalleSolicitud({ solicitud, estudiante, esCambio }) {
  if (!solicitud) {
    return (
      <Aviso mensaje="La solicitud no se encuentra disponible. Actualiza la información." />
    );
  }

  return (
    <SeccionDetalle titulo="Información de la solicitud">
      <DatosDetalle
        datos={[
          {
            etiqueta: "Estudiante",
            valor: nombreEstudiante(estudiante || solicitud),
          },
          {
            etiqueta: "Fecha de solicitud",
            valor: formatearFecha(solicitud.fecha_solicitud),
          },
          {
            etiqueta: "Estado",
            valor: <EstadoSolicitud estado={solicitud.estado} />,
          },
          ...(esCambio
            ? [
                {
                  etiqueta: "Mentor relacionado",
                  valor:
                    solicitud.mentor_actual ||
                    solicitud.nombre_mentor_actual ||
                    solicitud.mentor_actual_nombre ||
                    (mismoId(estudiante?.mentor_id, solicitud.mentor_actual_id)
                      ? estudiante?.mentor
                      : null) ||
                    "—",
                },
              ]
            : []),
          {
            etiqueta: "Motivo de la solicitud",
            valor: solicitud.motivo || "Sin motivo registrado",
          },
          ...(solicitud.estado !== "pendiente"
            ? [
                {
                  etiqueta: "Respuesta",
                  valor: solicitud.respuesta || "Sin respuesta registrada",
                },
                {
                  etiqueta: "Fecha de atención",
                  valor: formatearFecha(
                    solicitud.fecha_resolucion ||
                      solicitud.fecha_asignacion ||
                      solicitud.fecha_cancelacion,
                  ),
                },
              ]
            : []),
        ]}
      />
    </SeccionDetalle>
  );
}

// ==================================================
// CONTENIDO Y FORMULARIOS
// ==================================================

function ContenidoPanel({ mentoria, oscuro }) {
  const formularioId = useId();

  const { panel, ocupado } = mentoria;

  const tipo = panel.tipo;

  const estudiante = mentoria.estudianteSeleccionado;

  const mentor = mentoria.mentorSeleccionado;

  const esOrientada = tipo === "solicitud_orientada";

  const esCambioSolicitud = tipo === "solicitud_cambio";

  const esSolicitud = esOrientada || esCambioSolicitud;

  const solicitud = esSolicitud
    ? (esOrientada
        ? mentoria.solicitudesOrientadas
        : mentoria.solicitudesCambio
      ).find((registro) => mismoId(registro.id, panel.solicitudId))
    : null;

  const [capacidad, setCapacidad] = useState(
    mentor?.capacidad_acompanamiento != null
      ? String(mentor.capacidad_acompanamiento)
      : "",
  );

  const [mentorId, setMentorId] = useState("");
  const [motivo, setMotivo] = useState("");
  const [decision, setDecision] = useState("");
  const [confirmado, setConfirmado] = useState(false);
  const [errorLocal, setErrorLocal] = useState("");

  const [asignacionOriginal] = useState(estudiante?.asignacion_id ?? null);

  const solicitudPendiente = solicitud?.estado === "pendiente";

  const esAsignacion =
    tipo === "asignar" || (esOrientada && solicitudPendiente);

  const esCambio = tipo === "cambiar";

  const esFinalizacion = tipo === "finalizar";

  const esResolucion = esCambioSolicitud && solicitudPendiente;

  const esCapacidad = tipo === "capacidad";

  const mentoresDisponibles = mentoria.obtenerMentoresDisponibles(
    esCambio || esResolucion ? estudiante?.mentor_id : null,
  );

  const requiereMentor =
    esAsignacion || esCambio || (esResolucion && decision === "aprobada");

  const requiereMotivo = esCambio || esFinalizacion || esResolucion;

  const puedeAsignar =
    estudiante != null &&
    estudiante.asignacion_id == null &&
    estudiante.puede_asignar === true &&
    estudiante.estado_mentoria === "orientada_pendiente" &&
    mismoId(estudiante.solicitud_id, panel.solicitudId);

  const asignacionVigente =
    estudiante != null && mismoId(estudiante.asignacion_id, asignacionOriginal);

  const mostrarFormulario =
    (esCapacidad && !!mentor) ||
    (esAsignacion && puedeAsignar) ||
    (esCambio && asignacionVigente) ||
    (esFinalizacion && asignacionVigente) ||
    (esResolucion && asignacionVigente);

  const bloqueado = ocupado || mentoria.cargando;

  const errorDatos =
    ((esCapacidad || requiereMentor) && mentoria.errores.mentores) ||
    (!esCapacidad && mentoria.errores.estudiantes) ||
    (esAsignacion && mentoria.errores.solicitudesOrientadas) ||
    (esResolucion && mentoria.errores.solicitudesCambio);

  const guardarDeshabilitado =
    bloqueado ||
    !!errorDatos ||
    (requiereMentor &&
      (!mentorId ||
        !mentoresDisponibles.some((registro) =>
          mismoId(registro.id, mentorId),
        ))) ||
    (requiereMotivo && !motivo.trim()) ||
    (esResolucion && !decision) ||
    (esFinalizacion && !confirmado) ||
    (esCapacidad && !capacidad.trim());

  function actualizarCampo(setter, valor) {
    setter(valor);
    setErrorLocal("");
    mentoria.limpiarErrorPanel();
  }

  async function guardar(event) {
    event.preventDefault();

    if (guardarDeshabilitado) return;

    setErrorLocal("");

    if (esCapacidad) {
      const cantidad = Number(capacidad);

      if (
        !/^\d+$/.test(capacidad.trim()) ||
        !Number.isSafeInteger(cantidad) ||
        cantidad > 2147483647
      ) {
        setErrorLocal("Ingresa una capacidad válida.");
        return;
      }

      if (
        mentor.total_estudiantes != null &&
        cantidad < Number(mentor.total_estudiantes)
      ) {
        setErrorLocal(
          "La capacidad no puede ser inferior a los estudiantes acompañados actualmente.",
        );
        return;
      }

      await mentoria.configurarCapacidad({
        mentorId: mentor.id,
        capacidad: cantidad,
      });

      return;
    }

    if (esAsignacion) {
      await mentoria.asignarMentor({
        estudianteId: estudiante.id,
        mentorId,
        motivo: motivo.trim() || null,
      });

      return;
    }

    if (esCambio) {
      await mentoria.cambiarMentor({
        estudianteId: estudiante.id,
        mentorId,
        asignacionActualId: asignacionOriginal,
        motivo: motivo.trim(),
      });

      return;
    }

    if (esFinalizacion) {
      await mentoria.finalizarAsignacion({
        estudianteId: estudiante.id,
        asignacionId: asignacionOriginal,
        motivo: motivo.trim(),
      });

      return;
    }

    if (esResolucion) {
      await mentoria.resolverSolicitudCambio({
        solicitudId: solicitud.id,
        decision,
        respuesta: motivo.trim(),
        nuevoMentorId: decision === "aprobada" ? mentorId : null,
      });
    }
  }

  const titulo = TITULOS[tipo] || "Gestión de mentoría";

  const descripcion = estudiante
    ? nombreEstudiante(estudiante)
    : mentor?.nombre || (solicitud ? nombreEstudiante(solicitud) : undefined);

  const textoGuardar = esCapacidad
    ? "Guardar capacidad"
    : esAsignacion
      ? "Asignar mentor"
      : esCambio
        ? "Confirmar cambio"
        : esFinalizacion
          ? "Finalizar acompañamiento"
          : "Registrar decisión";

  const pie = (
    <>
      <Boton disabled={ocupado} onClick={mentoria.cerrarPanel}>
        {mostrarFormulario ? "Cancelar" : "Cerrar"}
      </Boton>

      {mostrarFormulario && (
        <Boton
          type="submit"
          form={formularioId}
          variante={esFinalizacion ? "peligro" : "primario"}
          cargando={ocupado}
          disabled={guardarDeshabilitado}
        >
          {textoGuardar}
        </Boton>
      )}
    </>
  );

  return (
    <PanelLateral
      abierto
      titulo={titulo}
      descripcion={descripcion}
      cerrar={mentoria.cerrarPanel}
      ocupado={ocupado}
      oscuro={oscuro}
      pie={pie}
    >
      <Aviso mensaje={errorLocal || mentoria.errorPanel || errorDatos} />

      {tipo === "historial" && <HistorialMentoria mentoria={mentoria} />}

      {tipo === "mentor" && <InformacionMentor mentor={mentor} />}

      {esSolicitud && (
        <DetalleSolicitud
          solicitud={solicitud}
          estudiante={estudiante}
          esCambio={esCambioSolicitud}
        />
      )}

      {((esAsignacion && !puedeAsignar) ||
        ((esCambio || esFinalizacion || esResolucion) &&
          !asignacionVigente)) && (
        <Aviso
          tipo="advertencia"
          mensaje="La operación ya no está disponible para este estudiante. Actualiza la información."
        />
      )}

      {esCapacidad && !mentor && (
        <Aviso mensaje="El mentor seleccionado no está disponible." />
      )}

      {mostrarFormulario && (
        <form
          id={formularioId}
          className={styles.formulario}
          onSubmit={guardar}
        >
          {esCapacidad && (
            <>
              <DatosDetalle
                datos={[
                  {
                    etiqueta: "Estudiantes acompañados",
                    valor: formatearNumero(mentor.total_estudiantes),
                  },
                  {
                    etiqueta: "Capacidad actual",
                    valor: mentor.capacidad_configurada
                      ? formatearNumero(mentor.capacidad_acompanamiento)
                      : "Sin configurar",
                  },
                ]}
              />

              <Campo
                etiqueta="Capacidad máxima de acompañamiento"
                obligatorio
                ayuda="Indica el número máximo de estudiantes que este mentor puede acompañar simultáneamente."
              >
                {(props) => (
                  <input
                    {...props}
                    className={styles.entrada}
                    type="number"
                    min={mentor.total_estudiantes ?? 0}
                    max={2147483647}
                    step={1}
                    inputMode="numeric"
                    value={capacidad}
                    disabled={bloqueado}
                    onChange={(event) =>
                      actualizarCampo(setCapacidad, event.target.value)
                    }
                  />
                )}
              </Campo>

              <p className={styles.ayuda}>
                La disponibilidad se calcula restando los estudiantes
                acompañados de la capacidad máxima configurada.
              </p>
            </>
          )}

          {(esCambio || esFinalizacion) && (
            <DatosDetalle
              datos={[
                {
                  etiqueta: "Mentor actual",
                  valor: estudiante.mentor,
                },
                {
                  etiqueta: "Fecha de asignación",
                  valor: formatearFecha(estudiante.fecha_asignacion),
                },
              ]}
            />
          )}

          {esResolucion && (
            <Campo etiqueta="Decisión" obligatorio>
              {(props) => (
                <select
                  {...props}
                  className={styles.selector}
                  value={decision}
                  disabled={bloqueado}
                  onChange={(event) => {
                    actualizarCampo(setDecision, event.target.value);
                    setMentorId("");
                  }}
                >
                  <option value="">Selecciona una decisión</option>
                  <option value="aprobada">Aprobar solicitud</option>
                  <option value="rechazada">Rechazar solicitud</option>
                </select>
              )}
            </Campo>
          )}

          {requiereMentor &&
            (mentoresDisponibles.length > 0 ? (
              <SelectorMentores
                mentores={mentoresDisponibles}
                valor={mentorId}
                disabled={bloqueado}
                onChange={(valor) => actualizarCampo(setMentorId, valor)}
              />
            ) : (
              <Aviso
                tipo="advertencia"
                mensaje="Actualmente no hay mentores disponibles para realizar esta asignación."
              />
            ))}

          {(esAsignacion || esCambio || esFinalizacion || esResolucion) && (
            <CampoMotivo
              etiqueta={
                esResolucion
                  ? "Respuesta al estudiante"
                  : esAsignacion
                    ? "Observación (opcional)"
                    : "Motivo"
              }
              obligatorio={requiereMotivo}
              valor={motivo}
              disabled={bloqueado}
              onChange={(valor) => actualizarCampo(setMotivo, valor)}
            />
          )}

          {(esCambio ||
            esFinalizacion ||
            (esResolucion && decision === "aprobada")) && (
            <Aviso
              tipo="advertencia"
              mensaje="Al finalizar la asignación vigente, las citas futuras reservadas con el mentor actual serán canceladas."
            />
          )}

          {esFinalizacion && (
            <label
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: 10,
                fontSize: 13,
                cursor: "pointer",
              }}
            >
              <input
                type="checkbox"
                checked={confirmado}
                disabled={bloqueado}
                onChange={(event) => setConfirmado(event.target.checked)}
                required
              />

              <span>
                Confirmo la finalización del acompañamiento de este estudiante.
              </span>
            </label>
          )}
        </form>
      )}
    </PanelLateral>
  );
}

// ==================================================
// COMPONENTE PRINCIPAL
// ==================================================

export default function PanelMentoria({ mentoria, oscuro = false }) {
  const { panel } = mentoria;

  if (!panel.tipo) {
    return null;
  }

  const clave = [
    panel.tipo,
    panel.estudianteId,
    panel.mentorId,
    panel.solicitudId,
  ].join("-");

  return <ContenidoPanel key={clave} mentoria={mentoria} oscuro={oscuro} />;
}
