
"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

import {
  CheckCircle2,
  Clock3,
  FileText,
  MessageSquareText,
  Save,
} from "lucide-react";

import identidad from "../../../components/BrujulaIdentidad.module.css";
import { tipografiaBrujula } from "../../../components/BrujulaTipografia";
import css from "./OrganizadorEvidencias.module.css";

// ==================================================
// ESTADO DE REVISIÓN
// ==================================================

function datosEstado(ventana) {
  const estado = String(
    ventana.estadoRevision || "sin_revisar"
  ).toLowerCase();

  if (estado === "validada") {
    return {
      nombre: "Revisada",
      clase: css.estadoRevisada,
      Icono: CheckCircle2,
    };
  }

  if (estado === "observada") {
    return {
      nombre: "Con observaciones",
      clase: css.estadoObservada,
      Icono: MessageSquareText,
    };
  }

  return {
    nombre: "Pendiente",
    clase: css.estadoPendiente,
    Icono: Clock3,
  };
}

// ==================================================
// CONTEXTO DE LA EVIDENCIA
// ==================================================

function datosContexto(ventana) {
  const origen = ventana.origen ?? "actividad";

  const esMeta =
    origen === "avance_meta";

  const etiqueta = esMeta
    ? "Meta"
    : "Actividad";

  const titulo =
    ventana.contextoTitulo ||
    ventana.contexto?.titulo ||
    ventana.meta?.titulo ||
    (
      typeof ventana.meta === "string"
        ? ventana.meta
        : null
    ) ||
    ventana.actividad?.titulo ||
    (
      typeof ventana.actividad === "string"
        ? ventana.actividad
        : null
    ) ||
    `${etiqueta} sin título`;

  return {
    origen,
    etiqueta,
    titulo,
  };
}

// ==================================================
// ORGANIZADOR DE EVIDENCIAS
// ==================================================

export default function OrganizadorEvidencias({
  ventanas = [],
  onRestaurar,
}) {
  const [montado, setMontado] = useState(false);
  const [expandido, setExpandido] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setMontado(true);
  }, []);

  // Conservamos la animación de salida original.

  useEffect(() => {
    if (ventanas.length > 0) {
      setVisible(true);
      return;
    }

    setExpandido(false);

    const temporizador = window.setTimeout(
      () => setVisible(false),
      240
    );

    return () =>
      window.clearTimeout(temporizador);
  }, [ventanas.length]);

  // ==================================================
  // CONTADORES
  // ==================================================

  const pendientes = ventanas.filter(
    (ventana) =>
      ventana.cambiosPendientes &&
      !ventana.guardando
  ).length;

  const guardando = ventanas.filter(
    (ventana) => ventana.guardando
  ).length;

  if (!montado || !visible) return null;

  // ==================================================
  // INTERFAZ
  // ==================================================

  return createPortal(
    <aside
      className={[
        identidad.identidad,
        tipografiaBrujula,
        css.organizador,
        expandido ? css.expandido : "",
        ventanas.length === 0
          ? css.ocultando
          : "",
      ].filter(Boolean).join(" ")}
      aria-label="Evidencias minimizadas"
    >
      <div
        className={css.contenido}
        aria-hidden={!expandido}
        {...(!expandido ? { inert: true } : {})}
      >
        <div className={css.lista}>
          {ventanas.map((ventana) => {
            const estado = datosEstado(ventana);

            const IconoEstado = estado.Icono;

            const contexto = datosContexto(ventana);

            const titulo =
              ventana.titulo ||
              "Evidencia sin título";

            // El identificador de la ventana es
            // proporcionado por la pantalla principal.
            // Se conserva para restaurar la ventana
            // correspondiente sin alterar su estado.

            const identidadVentana =
              `${contexto.origen}-${ventana.id}`;

            return (
              <button
                key={identidadVentana}
                type="button"
                className={css.elemento}
                title={`Restaurar ${titulo}`}
                aria-label={[
                  `Restaurar ${titulo}`,
                  `${contexto.etiqueta}: ${contexto.titulo}`,
                  `Estado: ${estado.nombre}`,
                  ventana.guardando
                    ? "Guardando información"
                    : ventana.cambiosPendientes
                      ? "Cambios sin guardar"
                      : null,
                ].filter(Boolean).join(". ")}
                onClick={() => {
                  onRestaurar?.(ventana.id);

                  if (ventanas.length <= 1) {
                    setExpandido(false);
                  }
                }}
              >
                <span
                  className={css.icono}
                  aria-hidden="true"
                >
                  <FileText size={18} />
                </span>

                <span className={css.informacion}>
                  <strong
                    className={css.nombre}
                    title={titulo}
                  >
                    {titulo}
                  </strong>

                  <span
                    className={css.actividad}
                    title={`${contexto.etiqueta}: ${contexto.titulo}`}
                  >
                    {contexto.titulo}
                  </span>

                  <span className={css.metadatos}>
                    <span
                      className={`${css.estado} ${estado.clase}`}
                    >
                      <IconoEstado
                        size={12}
                        aria-hidden="true"
                      />

                      {estado.nombre}
                    </span>

                    {ventana.guardando ? (
                      <span
                        className={`${css.estadoGuardado} ${css.guardando}`}
                      >
                        <Save size={12} />

                        Guardando...
                      </span>
                    ) : ventana.cambiosPendientes ? (
                      <span
                        className={css.cambiosPendientes}
                      >
                        <span
                          className={css.puntoPendiente}
                          aria-hidden="true"
                        />

                        Sin guardar
                      </span>
                    ) : null}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Encabezado del organizador */}

      <button
        type="button"
        className={css.encabezado}
        aria-expanded={expandido}
        aria-label={
          expandido
            ? "Contraer evidencias minimizadas"
            : "Desplegar evidencias minimizadas"
        }
        onClick={() =>
          setExpandido((actual) => !actual)
        }
      >
        <span
          className={css.indicador}
          aria-hidden="true"
        />

        <span className={css.titulo}>
          Evidencias minimizadas
        </span>

        {pendientes > 0 && (
          <span
            className={css.indicadorPendientes}
            title={`${pendientes} con cambios sin guardar`}
          >
            <span aria-hidden="true" />

            {pendientes}
          </span>
        )}

        {guardando > 0 && (
          <span
            className={css.indicadorGuardando}
            title={`${guardando} guardando`}
          >
            <Save size={13} />
          </span>
        )}

        <span className={css.cantidad}>
          {ventanas.length}
        </span>
      </button>
    </aside>,
    document.body
  );
}
