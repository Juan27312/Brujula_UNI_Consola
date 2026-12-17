
"use client";

import {
  Suspense,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  Eye,
  FileText,
  Link2,
  Save,
  Check,
  Circle,
} from "lucide-react";

import { supabase } from "@/lib/supabaseClient";
import ModalEvidencia from "../ModalEvidencia";

import {
  SeguimientoBase,
  useSeguimientoDetalle,
  fechaLegible,
} from "../SeguimientoBase";

import css from "../Contenido.module.css";

const ESTADOS = [
  {
    valor: "sin_revisar",
    etiqueta: "Pendiente",
  },
  {
    valor: "validada",
    etiqueta: "Validada",
  },
  {
    valor: "observada",
    etiqueta: "Observada",
  },
];

function nombreEstado(valor) {
  return (
    ESTADOS.find(
      (item) => item.valor === valor
    )?.etiqueta || "Pendiente"
  );
}

function FormularioRevision({
  evidencia,
  alGuardar,
}) {
  const [estado, setEstado] = useState(
    evidencia.estado_revision || "sin_revisar"
  );

  const [
    observaciones,
    setObservaciones,
  ] = useState(
    evidencia.observaciones || ""
  );

  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [exito, setExito] = useState("");

  useEffect(() => {
    setEstado(
      evidencia.estado_revision || "sin_revisar"
    );
    setObservaciones(
      evidencia.observaciones || ""
    );
    setError("");
    setExito("");
  }, [
    evidencia.id,
    evidencia.estado_revision,
    evidencia.observaciones,
  ]);

  const cambios =
    estado !==
      (evidencia.estado_revision || "sin_revisar") ||
    observaciones.trim() !==
      (evidencia.observaciones || "").trim();

  async function guardar(evento) {
    evento.preventDefault();

    if (guardando || !cambios) return;

    setError("");
    setExito("");

    if (
      estado === "observada" &&
      !observaciones.trim()
    ) {
      setError(
        "Ingrese una observación para esta evidencia."
      );
      return;
    }

    if (
      observaciones.trim().length > 3000
    ) {
      setError(
        "La observación no puede superar los 3000 caracteres."
      );
      return;
    }

    setGuardando(true);

    try {
      const {
        data: { user },
        error: errorSesion,
      } = await supabase.auth.getUser();

      if (errorSesion || !user) {
        throw new Error(
          "Su sesión ha finalizado. Inicie sesión nuevamente."
        );
      }

      const {
        data,
        error: errorRevision,
      } = await supabase.rpc(
        "brujula_revisar_evidencia",
        {
          p_evidencia_id: evidencia.id,
          p_estado: estado,
          p_observaciones:
            observaciones.trim(),
        }
      );

      if (
        errorRevision ||
        !data?.ok
      ) {
        throw new Error(
          "No se pudo guardar la revisión."
        );
      }

      alGuardar(evidencia.id, {
        estado_revision:
          data.estado_revision,
        observaciones:
          data.observaciones,
      });

      setExito(
        "Revisión guardada correctamente."
      );
    } catch (err) {
      console.error(
        "Error al revisar evidencia:",
        err
      );

      setError(
        err?.message ||
          "No se pudo guardar la revisión."
      );
    } finally {
      setGuardando(false);
    }
  }

  return (
    <form
      className={css.revision}
      onSubmit={guardar}
    >
      <h3>
        Revisión de la evidencia seleccionada
      </h3>

      <span className={css.campoTitulo}>
        Estado de revisión
      </span>

      <div
        className={css.radios}
        role="radiogroup"
        aria-label="Estado de revisión"
      >
        {ESTADOS.map((item) => (
          <label
            className={css.radio}
            key={item.valor}
          >
            <input
              type="radio"
              name={`revision-${evidencia.id}`}
              value={item.valor}
              checked={
                estado === item.valor
              }
              disabled={guardando}
              onChange={() => {
                setEstado(item.valor);
                setError("");
                setExito("");
              }}
            />
            {item.etiqueta}
          </label>
        ))}
      </div>

      <label
        className={css.campoTitulo}
        htmlFor={`observacion-${evidencia.id}`}
      >
        Observaciones{" "}
        {estado === "observada"
          ? "(obligatorias)"
          : ""}
      </label>

      <textarea
        id={`observacion-${evidencia.id}`}
        className={css.textarea}
        rows={3}
        maxLength={3000}
        disabled={guardando}
        value={observaciones}
        placeholder="Escriba una observación, si corresponde."
        onChange={(e) => {
          setObservaciones(
            e.target.value
          );
          setError("");
          setExito("");
        }}
      />

      {error && (
        <p
          className={css.feedbackError}
          role="alert"
        >
          {error}
        </p>
      )}

      {exito && (
        <p
          className={css.feedbackExito}
          role="status"
        >
          {exito}
        </p>
      )}

      <div className={css.revisionPie}>
        <span className={css.contador}>
          {observaciones.length}/3000
          caracteres
        </span>

        <button
          type="submit"
          className={css.botonGuardar}
          disabled={
            guardando || !cambios
          }
        >
          <Save size={16} />
          {guardando
            ? "Guardando..."
            : "Guardar revisión"}
        </button>
      </div>
    </form>
  );
}

function Contenido() {
  const consulta =
    useSeguimientoDetalle();

  const evidencias = useMemo(
    () =>
      consulta.detalle?.evidencias ?? [],
    [consulta.detalle]
  );

  const [filtro, setFiltro] =
    useState("todas");

  const [
    seleccion,
    setSeleccion,
  ] = useState(null);

  const [visor, setVisor] =
    useState(null);

  const actividades = useMemo(
    () =>
      new Map(
        (
          consulta.detalle?.actividades ??
          []
        ).map((a) => [
          String(a.id),
          a,
        ])
      ),
    [consulta.detalle]
  );

  const metas = useMemo(
    () =>
      new Map(
        (
          consulta.detalle?.metas ?? []
        ).map((m) => [
          String(m.id),
          m,
        ])
      ),
    [consulta.detalle]
  );

  const objetivos = useMemo(
    () =>
      new Map(
        (
          consulta.detalle?.objetivos ??
          []
        ).map((o) => [
          String(o.id),
          o,
        ])
      ),
    [consulta.detalle]
  );

  const visibles = useMemo(
    () =>
      filtro === "todas"
        ? evidencias
        : evidencias.filter(
            (e) =>
              e.estado_revision ===
              filtro
          ),
    [evidencias, filtro]
  );

  const seleccionada =
    visibles.find(
      (e) =>
        String(e.id) ===
        String(seleccion)
    ) ||
    visibles[0] ||
    null;

  const pendientes =
    evidencias.filter(
      (e) =>
        e.estado_revision ===
        "sin_revisar"
    ).length;

  function actualizarRevision(
    id,
    cambios
  ) {
    consulta.setDetalle(
      (actual) =>
        actual
          ? {
              ...actual,
              evidencias: (
                actual.evidencias ??
                []
              ).map((e) =>
                String(e.id) ===
                String(id)
                  ? {
                      ...e,
                      ...cambios,
                    }
                  : e
              ),
            }
          : actual
    );
  }

  const grupos = [];

  for (const evidencia of visibles) {
    const clave = String(
      evidencia.actividad_id ??
        `sin-actividad-${evidencia.id}`
    );

    let grupo = grupos.find(
      (g) => g.clave === clave
    );

    if (!grupo) {
      const actividad =
        actividades.get(
          String(
            evidencia.actividad_id
          )
        );

      const meta = actividad
        ? metas.get(
            String(
              actividad.meta_id
            )
          )
        : null;

      const objetivo =
        meta?.objetivo_id != null
          ? objetivos.get(
              String(
                meta.objetivo_id
              )
            )
          : null;

      grupo = {
        clave,
        actividad,
        meta,
        objetivo,
        evidencias: [],
      };

      grupos.push(grupo);
    }

    grupo.evidencias.push(
      evidencia
    );
  }

  return (
    <SeguimientoBase
      seccion="evidencias"
      consulta={consulta}
    >
      <header
        className={css.cabecera}
      >
        <div>
          <h2>
            Revisión de evidencias
          </h2>

          <p>
            Documentos y enlaces
            asociados a las actividades.
          </p>
        </div>

        <div
          className={css.indicador}
        >
          <strong>
            {pendientes}
          </strong>

          <span>
            Por revisar de{" "}
            {evidencias.length}
          </span>
        </div>
      </header>

      <div
        className={css.filtros}
        role="group"
        aria-label="Filtrar evidencias"
      >
        {[
          {
            id: "todas",
            nombre: "Todas",
          },
          {
            id: "sin_revisar",
            nombre: "Pendientes",
          },
          {
            id: "validada",
            nombre: "Validadas",
          },
          {
            id: "observada",
            nombre: "Observadas",
          },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            className={`${
              css.filtro
            } ${
              filtro === item.id
                ? css.filtroActivo
                : ""
            }`}
            aria-pressed={
              filtro === item.id
            }
            onClick={() => {
              setFiltro(item.id);
              setSeleccion(null);
            }}
          >
            {item.nombre}
          </button>
        ))}
      </div>

      {grupos.length === 0 && (
        <p className={css.vacio}>
          {evidencias.length
            ? "No hay evidencias con el estado seleccionado."
            : "El estudiante todavía no ha presentado evidencias."}
        </p>
      )}

      {grupos.map((grupo) => (
        <section
          className={
            css.grupoEvidencia
          }
          key={grupo.clave}
        >
          <h3
            className={
              css.filaTitulo
            }
          >
            Actividad:{" "}
            {grupo.actividad?.titulo ||
              "Actividad relacionada"}
          </h3>

          <p
            className={
              css.secundario
            }
          >
            Meta:{" "}
            {grupo.meta?.titulo ||
              "No disponible"}

            {grupo.objetivo
              ? ` · Objetivo: ${grupo.objetivo.titulo}`
              : grupo.meta
                  ?.objetivo_id == null
                ? " · Meta personal independiente"
                : ""}
          </p>

          {grupo.evidencias.map(
            (e) => {
              const activa =
                seleccionada &&
                String(
                  seleccionada.id
                ) ===
                  String(e.id);

              const tieneArchivo =
                Boolean(
                  e.archivo_ruta
                );

              const tieneEnlace =
                typeof e.enlace_url ===
                  "string" &&
                /^https?:\/\//i.test(
                  e.enlace_url
                );

              return (
                <div key={e.id}>
                  <button
                    type="button"
                    className={`${
                      css.recurso
                    } ${
                      activa
                        ? css.recursoSeleccionado
                        : ""
                    }`}
                    aria-pressed={
                      Boolean(activa)
                    }
                    onClick={() =>
                      setSeleccion(e.id)
                    }
                  >
                    {tieneArchivo ? (
                      <FileText
                        size={20}
                        color="#756c64"
                      />
                    ) : tieneEnlace ? (
                      <Link2
                        size={20}
                        color="#756c64"
                      />
                    ) : (
                      <Circle
                        size={20}
                        color="#756c64"
                      />
                    )}

                    <span
                      className={
                        css.recursoTexto
                      }
                    >
                      <span
                        className={
                          css.recursoTitulo
                        }
                      >
                        {e.titulo ||
                          "Evidencia"}
                      </span>

                      <span
                        className={
                          css.recursoSubtitulo
                        }
                      >
                        {e.tipo
                          ? `${e.tipo} · `
                          : ""}

                        {nombreEstado(
                          e.estado_revision
                        )}

                        {e.creado_en
                          ? ` · ${fechaLegible(
                              e.creado_en
                            )}`
                          : ""}
                      </span>
                    </span>

                    {activa && (
                      <Check
                        size={17}
                        color="#81131b"
                      />
                    )}
                  </button>

                  {activa && (
                    <div
                      className={
                        css.acciones
                      }
                    >
                      {tieneArchivo && (
                        <button
                          className={
                            css.accion
                          }
                          type="button"
                          onClick={() =>
                            setVisor(e)
                          }
                        >
                          <Eye
                            size={16}
                          />
                          Ver PDF
                        </button>
                      )}

                      {tieneEnlace && (
                        <a
                          className={
                            css.accion
                          }
                          href={
                            e.enlace_url
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <Link2
                            size={16}
                          />
                          Abrir enlace
                          registrado
                        </a>
                      )}

                      {e.descripcion && (
                        <p
                          className={
                            css.parrafo
                          }
                        >
                          {
                            e.descripcion
                          }
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            }
          )}
        </section>
      ))}

      {seleccionada && (
        <FormularioRevision
          key={
            seleccionada.id
          }
          evidencia={
            seleccionada
          }
          alGuardar={
            actualizarRevision
          }
        />
      )}

      {visor && (
        <ModalEvidencia
          evidencia={visor}
          onCerrar={() =>
            setVisor(null)
          }
        />
      )}
    </SeguimientoBase>
  );
}

export default function EvidenciasPage() {
  return (
    <Suspense fallback={null}>
      <Contenido />
    </Suspense>
  );
}
