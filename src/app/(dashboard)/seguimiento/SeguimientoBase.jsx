"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  GraduationCap,
  RefreshCw,
  UsersRound,
} from "lucide-react";

import { supabase } from "@/lib/supabaseClient";
import ExploradorEstudiantes from "./ExploradorEstudiantes";
import styles from "./SeguimientoBase.module.css";

export const SECCIONES = [
  { id: "proyecto-vida", nombre: "Visión de vida" },
  { id: "objetivos-metas", nombre: "Objetivos y metas" },
  { id: "actividades", nombre: "Actividades" },
];

export function fechaLegible(valor, incluirHora = false) {
  if (!valor) return null;

  const fecha = /^\d{4}-\d{2}-\d{2}$/.test(String(valor))
    ? new Date(`${valor}T12:00:00-05:00`)
    : new Date(valor);

  if (Number.isNaN(fecha.getTime())) return null;

  return fecha.toLocaleDateString("es-PE", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    ...(incluirHora ? { hour: "2-digit", minute: "2-digit" } : {}),
    timeZone: "America/Lima",
  });
}

export function estadoTexto(estado) {
  return String(estado || "Sin estado").replaceAll("_", " ");
}

export function useSeguimientoDetalle() {
  const parametros = useSearchParams();
  const estudianteId = parametros.get("estudianteId") ?? "";

  const [detalle, setDetalle] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  const cargar = useCallback(async () => {
    const id = Number(estudianteId);

    if (!Number.isSafeInteger(id) || id <= 0) {
      setDetalle(null);
      setError("No se pudo identificar al estudiante.");
      setCargando(false);
      return;
    }

    setCargando(true);
    setError("");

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

      const { data, error: errorConsulta } = await supabase.rpc(
        "brujula_seguimiento_detalle",
        { p_estudiante_id: id }
      );

      if (errorConsulta || !data?.estudiante) {
        throw new Error(
          "No fue posible consultar la información del estudiante."
        );
      }

      setDetalle(data);
    } catch (err) {
      console.error("Error al consultar seguimiento:", err);
      setDetalle(null);
      setError(
        err?.message || "No fue posible cargar la información."
      );
    } finally {
      setCargando(false);
    }
  }, [estudianteId]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  return {
    detalle,
    setDetalle,
    cargando,
    error,
    cargar,
    estudianteId,
  };
}

export function SeguimientoBase({
  seccion,
  consulta,
  children,
  proteccionCambio = null,
}) {
  const router = useRouter();

  const [exploradorAbierto, setExploradorAbierto] =
    useState(false);

  const {
    detalle,
    cargando,
    error,
    cargar,
    estudianteId,
  } = consulta;

  const estudiante = detalle?.estudiante;

  const nombre =
    [estudiante?.nombres, estudiante?.apellidos]
      .filter(Boolean)
      .join(" ") || "Estudiante";

  const ruta = (id, siguienteEstudianteId = estudianteId) =>
    `/seguimiento/${id}/?estudianteId=${encodeURIComponent(
      String(siguienteEstudianteId)
    )}`;

  const seleccionarEstudiante = useCallback(
    (nuevoId) => {
      const destino = String(nuevoId);

      if (!destino || destino === estudianteId) return;

      setExploradorAbierto(false);

      router.push(
        `/seguimiento/${seccion}/?estudianteId=${encodeURIComponent(
          destino
        )}`
      );
    },
    [router, seccion, estudianteId]
  );

  return (
    <main className={styles.pagina}>
      <div className={styles.marco}>
        <div className={styles.encabezado}>
          <div className={styles.identificacion}>
            <div className={styles.persona}>
              <span
                className={styles.emblema}
                aria-hidden="true"
              >
                <GraduationCap size={23} />
              </span>

              <div>
                <h1>
                  {!cargando && !error
                    ? nombre
                    : "Seguimiento estudiantil"}
                </h1>

                <p>
                  {!cargando && !error
                    ? estudiante?.carrera ||
                      "Carrera no disponible"
                    : "Expediente del estudiante"}
                </p>
              </div>
            </div>

            <button
              type="button"
              className={styles.cambiarEstudiante}
              onClick={() => setExploradorAbierto(true)}
              aria-haspopup="dialog"
            >
              <UsersRound size={17} aria-hidden="true" />
              Cambiar estudiante
            </button>
          </div>
        </div>

        {!cargando && !error && (
          <nav
            className={styles.navegacion}
            aria-label="Secciones del expediente"
          >
            {SECCIONES.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`${styles.pestana} ${
                  seccion === item.id ? styles.activa : ""
                }`}
                aria-current={
                  seccion === item.id ? "page" : undefined
                }
                onClick={() => {
                  if (seccion !== item.id) {
                    router.push(ruta(item.id));
                  }
                }}
              >
                {item.nombre}
              </button>
            ))}
          </nav>
        )}

        <div className={styles.contenido}>
          {cargando ? (
            <div
              className={styles.estadoPantalla}
              role="status"
            >
              <RefreshCw
                size={22}
                className={styles.girando}
              />
              Consultando expediente...
            </div>
          ) : error ? (
            <div className={styles.error} role="alert">
              <AlertCircle size={22} />

              <div>
                <strong>
                  No se pudo cargar la información
                </strong>
                <p>{error}</p>
              </div>

              <button
                type="button"
                className={styles.regresar}
                onClick={cargar}
              >
                Reintentar
              </button>
            </div>
          ) : (
            children
          )}
        </div>
      </div>

      <ExploradorEstudiantes
        abierto={exploradorAbierto}
        estudianteActualId={estudianteId}
        nombreSeccion={
          SECCIONES.find((item) => item.id === seccion)
            ?.nombre || "Expediente"
        }
        proteccionCambio={proteccionCambio}
        onCerrar={() => setExploradorAbierto(false)}
        onSeleccionar={seleccionarEstudiante}
      />
    </main>
  );
}