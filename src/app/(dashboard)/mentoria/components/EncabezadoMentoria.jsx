
"use client";

import {
  RefreshCw,
} from "lucide-react";

import styles from "../Mentoria.module.css";

import {
  Boton,
  formatearNumero,
} from "./MentoriaUI";

// ==================================================
// INDICADOR OPERATIVO
// ==================================================

function Indicador({
  valor,
  etiqueta,
  detalle,
  cargando,
}) {
  return (
    <div className={styles.indicador}>
      {cargando ? (
        <span
          className={styles.skeleton}
          style={{
            width: 48,
            height: 28,
          }}
          aria-hidden="true"
        />
      ) : (
        <span className={styles.indicadorValor}>
          {formatearNumero(valor)}
        </span>
      )}

      <span className={styles.indicadorEtiqueta}>
        {etiqueta}
      </span>

      {detalle && !cargando && (
        <span className={styles.indicadorDetalle}>
          {detalle}
        </span>
      )}
    </div>
  );
}

// ==================================================
// ENCABEZADO PRINCIPAL
// ==================================================

export default function EncabezadoMentoria({
  carrera,
  resumen,
  cargando = false,
  ocupado = false,
  actualizar,
}) {
  const {
    estudiantesConMentor,
    estudiantesPorAsignar,
    mentoresEnGestion,
    mentoresDisponibles,
    mentoresSinCapacidad,
    disponibilidadTotal,
    totalEstudiantes,
  } = resumen || {};

  const detalleEstudiantes =
    totalEstudiantes != null
      ? `De ${formatearNumero(totalEstudiantes)} estudiantes`
      : null;

  const detalleMentores =
    mentoresDisponibles != null
      ? `${formatearNumero(mentoresDisponibles)} con disponibilidad`
      : null;

  const detalleDisponibilidad =
    mentoresSinCapacidad > 0
      ? `${formatearNumero(mentoresSinCapacidad)} sin configurar capacidad`
      : null;

  return (
    <>
      <header className={styles.encabezado}>
        <div className={styles.encabezadoTexto}>
          <div className={styles.ruta}>
            Gestión académica
          </div>

          <h1 className={styles.titulo}>
            Gestión de mentoría
          </h1>

          <p className={styles.subtitulo}>
            {carrera ||
              (cargando
                ? "Cargando carrera..."
                : "Mi carrera")}
          </p>
        </div>

        <div className={styles.encabezadoAcciones}>
          <Boton
            icono={RefreshCw}
            cargando={cargando}
            disabled={ocupado}
            onClick={actualizar}
          >
            {cargando
              ? "Actualizando..."
              : "Actualizar"}
          </Boton>
        </div>
      </header>

      <section
        className={styles.resumen}
        aria-label="Resumen de mentoría"
        aria-busy={cargando}
      >
        <Indicador
          valor={estudiantesConMentor}
          etiqueta="Estudiantes con mentor"
          detalle={detalleEstudiantes}
          cargando={cargando}
        />

        <Indicador
          valor={estudiantesPorAsignar}
          etiqueta="Por asignar"
          detalle="Solicitudes orientadas"
          cargando={cargando}
        />

        <Indicador
          valor={mentoresEnGestion}
          etiqueta="Mentores en gestión"
          detalle={detalleMentores}
          cargando={cargando}
        />

        <Indicador
          valor={disponibilidadTotal}
          etiqueta="Disponibilidad total"
          detalle={detalleDisponibilidad}
          cargando={cargando}
        />
      </section>
    </>
  );
}
