
"use client";

import { Suspense, useEffect, useState, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { CalendarDays, Maximize2, X, ImageOff, Eye } from "lucide-react";

import { supabase } from "@/lib/supabaseClient";
import {
  SeguimientoBase,
  useSeguimientoDetalle,
  fechaLegible,
} from "../SeguimientoBase";

import css from "./ProyectoVida.module.css";

const DURACION_TRANSFORMACION = 650;

function TarjetaVision({ vision, estudianteId }) {
  const tieneImagen = Boolean(vision.imagen_ruta);

  const [imagen, setImagen] = useState({
    estado: "cargando",
    url: null,
    orientacion: null,
    morphVertical: false,
  });

  const [intento, setIntento] = useState(0);

  const dialogRef = useRef(null);
  const botonRef = useRef(null);

  /* ==================================================
     DESCARGA Y PREPARACIÓN DE LA IMAGEN
     ================================================== */

  useEffect(() => {
    if (!tieneImagen) return;

    let activo = true;
    let precarga;
    let animacion;
    let frame;
    let frame2;

    function registrarError() {
      if (!activo) return;

      setImagen({
        estado: "error",
        url: null,
        orientacion: null,
        morphVertical: false,
      });
    }

    async function cargar() {
      setImagen({
        estado: "cargando",
        url: null,
        orientacion: null,
        morphVertical: false,
      });

      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!session?.access_token) {
          throw new Error("Sesión no disponible");
        }

        const { data, error } = await supabase.functions.invoke(
          "brujula-abrir-archivo",
          {
            headers: {
              Authorization: `Bearer ${session.access_token}`,
            },
            body: {
              recurso: "vision",
              registro_id: vision.id,
              estudiante_id: estudianteId,
            },
          }
        );

        if (error || !data?.ok || !data.url) {
          throw error || new Error("Imagen no disponible");
        }

        if (!activo) return;

        precarga = new window.Image();

        precarga.onload = async () => {
          try {
            /* Esperamos la decodificación real de la imagen. */

            if (precarga.decode) {
              await precarga.decode();
            }

            if (!activo) return;

            const orientacion =
              precarga.naturalWidth > precarga.naturalHeight
                ? "horizontal"
                : "vertical";

            const reducir = window.matchMedia(
              "(prefers-reduced-motion: reduce)"
            ).matches;

            const morphVertical =
              orientacion === "vertical" &&
              window.innerWidth > 900;

            function revelar() {
              if (!activo) return;

              setImagen({
                estado: "lista",
                url: data.url,
                orientacion,
                morphVertical: false,
              });
            }

            /* Accesibilidad: mostrar directamente el contenido. */

            if (reducir) {
              revelar();
              return;
            }

            /* ==============================================
               TRANSFORMACIÓN CROMÁTICA Y GEOMÉTRICA

               Vertical en escritorio:
               cambio cromático + cambio geométrico.

               Horizontal o pantalla pequeña:
               únicamente cambio cromático.
               ============================================== */

            frame = requestAnimationFrame(() => {
              frame2 = requestAnimationFrame(() => {
                if (!activo) return;

                setImagen({
                  estado: "transformando",
                  url: data.url,
                  orientacion,
                  morphVertical,
                });

                animacion = setTimeout(
                  revelar,
                  DURACION_TRANSFORMACION
                );
              });
            });
          } catch {
            registrarError();
          }
        };

        precarga.onerror = registrarError;
        precarga.src = data.url;
      } catch (error) {
        if (activo) {
          console.error(
            "Error cargando imagen de visión:",
            error
          );

          registrarError();
        }
      }
    }

    cargar();

    return () => {
      activo = false;

      clearTimeout(animacion);
      cancelAnimationFrame(frame);
      cancelAnimationFrame(frame2);

      if (precarga) {
        precarga.onload = null;
        precarga.onerror = null;
      }
    };
  }, [
    tieneImagen,
    vision.id,
    vision.imagen_ruta,
    estudianteId,
    intento,
  ]);

  /* ==================================================
     ESTADOS DE PRESENTACIÓN
     ================================================== */

  const lista =
    tieneImagen && imagen.estado === "lista";

  const transformando =
    tieneImagen && imagen.estado === "transformando";

  const cargando =
    tieneImagen &&
    ["cargando", "transformando"].includes(imagen.estado);

  const errorImagen =
    tieneImagen && imagen.estado === "error";

  const clase = lista
    ? css[imagen.orientacion]
    : errorImagen
      ? css.errorCard
      : css.sinImagen;

  const claseSkeleton = [
    css.skeleton,

    transformando
      ? css.skeletonTransformando
      : "",

    transformando && imagen.morphVertical
      ? css.skeletonVertical
      : "",
  ]
    .filter(Boolean)
    .join(" ");

  /* ==================================================
     VISOR DE IMAGEN
     ================================================== */

  function abrirVisor() {
    if (dialogRef.current && !dialogRef.current.open) {
      dialogRef.current.showModal();
    }
  }

  function cerrarVisor() {
    dialogRef.current?.close();
  }

  function falloImagen() {
    cerrarVisor();

    setImagen({
      estado: "error",
      url: null,
      orientacion: null,
      morphVertical: false,
    });
  }

  /* ==================================================
     INTERFAZ
     ================================================== */

  return (
    <>
      {cargando ? (
        <div
          className={claseSkeleton}
          role="status"
          aria-label="Cargando visión de vida"
          aria-busy="true"
        >
          <div
            className={`${css.skeletonFoto} ${css.shimmer}`}
            aria-hidden="true"
          />

          <div
            className={css.skeletonTexto}
            aria-hidden="true"
          >
            {[28, 100, 94, 98, 87, 96, 70, 82, 36].map(
              (ancho, i) => (
                <span
                  key={i}
                  className={`${css.skeletonLinea} ${css.shimmer}`}
                  style={{ width: `${ancho}%` }}
                />
              )
            )}
          </div>
        </div>
      ) : (
        <article
          className={`${css.visionCard} ${clase} ${
            lista ? css.revelar : ""
          }`}
        >
          {lista && (
            <button
              ref={botonRef}
              type="button"
              className={css.foto}
              onClick={abrirVisor}
              aria-label="Ampliar imagen de la visión de vida"
            >
              {/* ==========================================
                  FONDO DIFUMINADO

                  Exclusivo de imágenes horizontales.
                  Las verticales utilizan integración
                  editorial sin capas adicionales.
                  ========================================== */}

              {imagen.orientacion === "horizontal" && (
                <img
                  src={imagen.url}
                  alt=""
                  aria-hidden="true"
                  className={css.fondoDifuminado}
                  draggable={false}
                />
              )}

              {/* ==========================================
                  FOTOGRAFÍA PRINCIPAL

                  Vertical:
                  integración editorial con recorte centrado.

                  Horizontal:
                  fotografía completa sobre fondo difuminado.
                  ========================================== */}

              <img
                src={imagen.url}
                alt="Imagen de la visión de vida del estudiante"
                className={css.visionImg}
                onError={falloImagen}
              />

              <span className={css.ampliar}>
                <Maximize2
                  size={17}
                  aria-hidden="true"
                />

                <span>Ampliar imagen</span>
              </span>
            </button>
          )}

          {errorImagen && (
            <div
              className={css.estadoImagen}
              role="status"
            >
              <ImageOff
                size={20}
                aria-hidden="true"
              />

              <span>
                No se pudo cargar la imagen.
              </span>

              <button
                type="button"
                className={css.reintentar}
                onClick={() => setIntento((n) => n + 1)}
              >
                Reintentar
              </button>
            </div>
          )}

          <div className={css.visionContent}>
            <h2 className={css.visionEtiqueta}>
              Visión de vida
            </h2>

            <p className={css.visionText}>
              {vision.titulo?.trim() ||
                "Aún no se ha registrado una visión personal."}
            </p>

            {vision.creado_en && (
              <div className={css.visionDate}>
                <CalendarDays
                  size={14}
                  aria-hidden="true"
                />

                <span>
                  Registrada el{" "}
                  {fechaLegible(vision.creado_en)}
                </span>
              </div>
            )}
          </div>
        </article>
      )}

      {/* Visor de imagen ampliada.
          Siempre muestra la fotografía original completa. */}

      <dialog
        ref={dialogRef}
        className={css.visor}
        aria-labelledby="titulo-visor-vision"
        onClose={() => botonRef.current?.focus()}
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            cerrarVisor();
          }
        }}
      >
        <div className={css.visorInterior}>
          <header className={css.visorCabecera}>
            <h2 id="titulo-visor-vision">
              Imagen de la visión de vida
            </h2>

            <button
              type="button"
              className={css.cerrar}
              onClick={cerrarVisor}
              aria-label="Cerrar imagen"
            >
              <X
                size={22}
                aria-hidden="true"
              />
            </button>
          </header>

          {lista && (
            <img
              className={css.visorImagen}
              src={imagen.url}
              alt="Imagen ampliada de la visión de vida del estudiante"
              onError={falloImagen}
            />
          )}
        </div>
      </dialog>
    </>
  );
}

/* ==================================================
   CONTENIDO DE SEGUIMIENTO ESTUDIANTIL
   ================================================== */

function Contenido() {
  const consulta = useSeguimientoDetalle();

  const visiones =
    consulta.detalle?.visiones_vida ?? [];

  const vision = visiones.length
    ? visiones[visiones.length - 1]
    : null;

  const estudianteId = consulta.estudianteId
    ? Number(consulta.estudianteId)
    : null;

  return (
    <SeguimientoBase
      seccion="proyecto-vida"
      consulta={consulta}
    >
      {!vision ? (
        <div className={css.vacioContainer}>
          <span className={css.vacioIcono}>
            <Eye
              size={26}
              aria-hidden="true"
            />
          </span>

          <h2>
            Visión de vida aún no registrada
          </h2>

          <p className={css.vacio}>
            El estudiante aún no ha registrado
            su visión de vida.
          </p>
        </div>
      ) : (
        <TarjetaVision
          key={`${estudianteId}-${vision.id}-${
            vision.imagen_ruta || ""
          }`}
          vision={vision}
          estudianteId={estudianteId}
        />
      )}
    </SeguimientoBase>
  );
}

/* ==================================================
   CONTROL DE CAMBIO DE ESTUDIANTE
   ================================================== */

function ContenidoPorEstudiante() {
  const estudianteId =
    useSearchParams().get("estudianteId") ?? "";

  return <Contenido key={estudianteId} />;
}

/* ==================================================
   PÁGINA PRINCIPAL
   ================================================== */

export default function ProyectoVidaPage() {
  return (
    <Suspense
      fallback={
        <div className={css.cargando}>
          Cargando...
        </div>
      }
    >
      <ContenidoPorEstudiante />
    </Suspense>
  );
}
