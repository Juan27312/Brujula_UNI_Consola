"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";

import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  Eye,
  FileText,
  Link2,
  Minus,
  X,
} from "lucide-react";

import RevisionEvidencia from "./RevisionEvidencia";
import { fechaLegible } from "./SeguimientoBase";

import identidad from "../../../components/BrujulaIdentidad.module.css";
import { tipografiaBrujula } from "../../../components/BrujulaTipografia";
import css from "./PanelRevisionEvidencia.module.css";

const MARGEN = 12;
const ANCHO_INICIAL = 460;
const ANCHO_MINIMO = 420;
const ANCHO_MAXIMO = 650;
const ALTO_MINIMO = 560;
const PORCENTAJE_ALTO_MAXIMO = 0.8;

const DIRECCIONES = ["n", "s", "e", "o", "ne", "no", "se", "so"];

const NOMBRES_DIRECCIONES = {
  n: "el borde superior",
  s: "el borde inferior",
  e: "el borde derecho",
  o: "el borde izquierdo",
  ne: "la esquina superior derecha",
  no: "la esquina superior izquierda",
  se: "la esquina inferior derecha",
  so: "la esquina inferior izquierda",
};

function limitar(numero, minimo, maximo) {
  return Math.max(minimo, Math.min(maximo, numero));
}

function obtenerLimites() {
  const disponibleAncho = Math.max(1, window.innerWidth - MARGEN * 2);

  const disponibleAlto = Math.max(1, window.innerHeight - MARGEN * 2);

  const anchoMax = Math.min(ANCHO_MAXIMO, disponibleAncho);

  const altoMax = Math.min(
    Math.floor(window.innerHeight * PORCENTAJE_ALTO_MAXIMO),
    disponibleAlto,
  );

  return {
    anchoMax,
    altoMax: Math.max(1, altoMax),
    anchoMin: Math.min(ANCHO_MINIMO, anchoMax),
    altoMin: Math.min(ALTO_MINIMO, Math.max(1, altoMax)),
  };
}

function ajustarPosicion(rectangulo) {
  return {
    ...rectangulo,
    x: limitar(
      rectangulo.x,
      MARGEN,
      Math.max(MARGEN, window.innerWidth - rectangulo.ancho - MARGEN),
    ),
    y: limitar(
      rectangulo.y,
      MARGEN,
      Math.max(MARGEN, window.innerHeight - rectangulo.alto - MARGEN),
    ),
  };
}

function redimensionarDesde(base, direccion, deltaX, deltaY) {
  const limites = obtenerLimites();

  const derechaOriginal = base.x + base.ancho;

  const inferiorOriginal = base.y + base.alto;

  let x = base.x;
  let y = base.y;
  let ancho = base.ancho;
  let alto = base.alto;

  if (direccion.includes("e")) {
    const maximo = Math.max(
      1,
      Math.min(limites.anchoMax, window.innerWidth - base.x - MARGEN),
    );

    ancho = limitar(
      base.ancho + deltaX,
      Math.min(limites.anchoMin, maximo),
      maximo,
    );
  }

  if (direccion.includes("o")) {
    const maximo = Math.max(
      1,
      Math.min(limites.anchoMax, derechaOriginal - MARGEN),
    );

    ancho = limitar(
      base.ancho - deltaX,
      Math.min(limites.anchoMin, maximo),
      maximo,
    );

    x = derechaOriginal - ancho;
  }

  if (direccion.includes("s")) {
    const maximo = Math.max(
      1,
      Math.min(limites.altoMax, window.innerHeight - base.y - MARGEN),
    );

    alto = limitar(
      base.alto + deltaY,
      Math.min(limites.altoMin, maximo),
      maximo,
    );
  }

  if (direccion.includes("n")) {
    const maximo = Math.max(
      1,
      Math.min(limites.altoMax, inferiorOriginal - MARGEN),
    );

    alto = limitar(
      base.alto - deltaY,
      Math.min(limites.altoMin, maximo),
      maximo,
    );

    y = inferiorOriginal - alto;
  }

  return ajustarPosicion({
    x,
    y,
    ancho: Math.round(ancho),
    alto: Math.round(alto),
  });
}

export default function PanelRevisionEvidencia({
  evidencia,
  actividad,
  meta,
  alGuardar,
  onCerrar,
  onVerDocumento,
  onMinimizar,
  onActivar,
  onEstadoVentana,
  onGeometriaVentana,
  posicionOrganizada,
  visorAbierto = false,
  minimizada = false,
  activa = false,
  orden = 0,
}) {
  const tituloId = useId();
  const confirmacionId = useId();

  const panelRef = useRef(null);
  const geometriaRef = useRef(null);
  const operacionRef = useRef(null);
  const inicializadoRef = useRef(false);
  const cierreRef = useRef(null);

  const activarRef = useRef(onActivar);
  const cerrarVentanaRef = useRef(onCerrar);
  const informarEstadoRef = useRef(onEstadoVentana);
  const informarGeometriaRef = useRef(onGeometriaVentana);

  activarRef.current = onActivar;
  cerrarVentanaRef.current = onCerrar;
  informarEstadoRef.current = onEstadoVentana;
  informarGeometriaRef.current = onGeometriaVentana;

  const formularioRef = useRef({
    cambios: false,
    guardando: false,
  });

  const [montado, setMontado] = useState(false);
  const [geometria, setGeometria] = useState(null);

  const [interaccion, setInteraccion] = useState(null);

  const [confirmando, setConfirmando] = useState(false);

  const [cerrando, setCerrando] = useState(false);

  const [aviso, setAviso] = useState(null);

  const [formulario, setFormulario] = useState({
    cambios: false,
    guardando: false,
  });

  const origen = evidencia.origen ?? "actividad";
  const identidadEvidencia = `${origen}-${evidencia.id}`;
  const esMeta = origen === "avance_meta";
  const contextoTipo = esMeta ? "Meta" : "Actividad";

  const titulo =
    evidencia.titulo ||
    evidencia.archivo_nombre ||
    evidencia.enlace_titulo ||
    evidencia.enlace_nombre ||
    evidencia.enlace_url ||
    "Evidencia sin título";

  const actividadTitulo = esMeta
    ? meta?.titulo || actividad?.titulo || "Meta sin título"
    : actividad?.titulo || "Actividad sin título";

  const nombreArchivo =
    evidencia.nombre_archivo_original ||
    evidencia.archivo_nombre_original ||
    evidencia.nombre_archivo ||
    evidencia.archivo_nombre ||
    titulo;

  const ruta =
    typeof evidencia.archivo_ruta === "string" ? evidencia.archivo_ruta : "";

  const enlace =
    typeof evidencia.enlace_url === "string" &&
    /^https?:\/\//i.test(evidencia.enlace_url)
      ? evidencia.enlace_url
      : null;

  const esPDF =
    Boolean(ruta) &&
    (/\.pdf(?:$|[?#])/i.test(ruta) ||
      /\.pdf$/i.test(nombreArchivo) ||
      /\.pdf$/i.test(titulo) ||
      /pdf/i.test(evidencia.tipo || ""));

  const establecerGeometria = useCallback((nueva) => {
    const ajustada = {
      x: Math.round(nueva.x),
      y: Math.round(nueva.y),
      ancho: Math.round(nueva.ancho),
      alto: nueva.alto == null ? null : Math.round(nueva.alto),
    };

    geometriaRef.current = ajustada;
    setGeometria(ajustada);
  }, []);

  const actualizarFormulario = useCallback((nuevo) => {
    const siguiente = {
      cambios: Boolean(nuevo?.cambios),
      guardando: Boolean(nuevo?.guardando),
    };

    formularioRef.current = siguiente;

    setFormulario((anterior) => {
      if (
        anterior.cambios === siguiente.cambios &&
        anterior.guardando === siguiente.guardando
      ) {
        return anterior;
      }

      return siguiente;
    });
  }, []);

  const notificar = useCallback((mensaje, tipo = "exito") => {
    setAviso({
      id: `${Date.now()}-${Math.random()}`,
      mensaje,
      tipo,
    });
  }, []);

  useEffect(() => {
    setMontado(true);

    return () => {
      if (cierreRef.current !== null) {
        window.clearTimeout(cierreRef.current);
      }
    };
  }, []);

  /*
   * Posición inicial de la ventana.
   * Se respeta el alto natural del formulario.
   */
  useLayoutEffect(() => {
    if (!montado || inicializadoRef.current) {
      return;
    }

    const elemento = panelRef.current;
    if (!elemento) return;

    inicializadoRef.current = true;

    const limites = obtenerLimites();

    const ancho = Math.min(ANCHO_INICIAL, limites.anchoMax);

    const altoNatural = Math.min(elemento.offsetHeight || 585, limites.altoMax);

    const desplazamiento = orden % 4;

    const posicionInicial = ajustarPosicion({
      x: (window.innerWidth - ancho) / 2 - 40 + desplazamiento * 28,
      y: (window.innerHeight - altoNatural) / 2 + desplazamiento * 24,
      ancho,
      alto: altoNatural,
    });

    establecerGeometria({
      ...posicionInicial,
      alto: null,
    });

    informarGeometriaRef.current?.({
      ancho,
      alto: altoNatural,
    });
  }, [montado, orden, establecerGeometria]);

  /*
   * El organizador recibe las dimensiones reales
   * de las ventanas, no medidas estimadas.
   */
  useEffect(() => {
    if (!montado) return;

    const elemento = panelRef.current;
    if (!elemento) return;

    let ultimoAncho = 0;
    let ultimoAlto = 0;

    const medir = () => {
      const ancho = Math.round(elemento.offsetWidth);

      const alto = Math.round(elemento.offsetHeight);

      if (
        ancho <= 0 ||
        alto <= 0 ||
        (ancho === ultimoAncho && alto === ultimoAlto)
      ) {
        return;
      }

      ultimoAncho = ancho;
      ultimoAlto = alto;

      informarGeometriaRef.current?.({
        ancho,
        alto,
      });
    };

    medir();

    if (typeof ResizeObserver !== "undefined") {
      const observador = new ResizeObserver(medir);

      observador.observe(elemento);

      return () => observador.disconnect();
    }

    window.addEventListener("resize", medir);

    return () => window.removeEventListener("resize", medir);
  }, [montado]);

  /*
   * Estado independiente del formulario.
   */
  useEffect(() => {
    informarEstadoRef.current?.({
      evidenciaId: evidencia.id,
      origen,
      identidadEvidencia,
      contextoTipo,
      estadoRevision: evidencia.estado_revision || "sin_revisar",
      cambiosPendientes: formulario.cambios,
      guardando: formulario.guardando,
      minimizada,
      titulo,
      actividad: actividadTitulo,
    });
  }, [
    evidencia.id,
    origen,
    identidadEvidencia,
    contextoTipo,
    evidencia.estado_revision,
    formulario.cambios,
    formulario.guardando,
    minimizada,
    titulo,
    actividadTitulo,
  ]);

  /*
   * Organización explícita de ventanas.
   * Cambia solamente la posición.
   */
  useEffect(() => {
    if (!posicionOrganizada || !geometriaRef.current || operacionRef.current) {
      return;
    }

    const actual = geometriaRef.current;
    const altoReal = panelRef.current?.offsetHeight || 585;

    const posicion = ajustarPosicion({
      ...actual,
      x: posicionOrganizada.x,
      y: posicionOrganizada.y,
      alto: altoReal,
    });

    establecerGeometria({
      ...actual,
      x: posicion.x,
      y: posicion.y,
    });
  }, [posicionOrganizada, establecerGeometria]);

  /*
   * Cuando cambia el tamaño de la pantalla,
   * la ventana se mantiene en un área accesible.
   */
  useEffect(() => {
    if (!montado) return;

    const reajustar = () => {
      if (window.innerWidth <= 500) return;

      const actual = geometriaRef.current;
      const elemento = panelRef.current;

      if (!actual || !elemento) return;

      const limites = obtenerLimites();

      const ancho = limitar(actual.ancho, 1, limites.anchoMax);

      const alto = limitar(
        actual.alto ?? elemento.offsetHeight,
        1,
        limites.altoMax,
      );

      const ajustada = ajustarPosicion({
        ...actual,
        ancho,
        alto,
      });

      establecerGeometria({
        ...ajustada,
        alto: actual.alto === null ? null : alto,
      });
    };

    window.addEventListener("resize", reajustar);

    return () => window.removeEventListener("resize", reajustar);
  }, [montado, establecerGeometria]);

  /*
   * Los mensajes de error permanecen visibles;
   * los positivos se retiran automáticamente.
   */
  useEffect(() => {
    if (!aviso || aviso.tipo === "error") {
      return;
    }

    const temporizador = window.setTimeout(() => {
      setAviso((actual) => (actual?.id === aviso.id ? null : actual));
    }, 3200);

    return () => window.clearTimeout(temporizador);
  }, [aviso]);

  /*
   * Movimiento flotante y redimensionamiento
   * manual: funcionamiento independiente.
   */
  const iniciarInteraccion = useCallback(
    (evento, tipo, direccion = null) => {
      if (
        evento.button !== 0 ||
        window.innerWidth <= 500 ||
        minimizada ||
        visorAbierto ||
        cerrando ||
        confirmando
      ) {
        return;
      }

      const elemento = panelRef.current;
      if (!elemento) return;

      const rect = elemento.getBoundingClientRect();

      const actual = geometriaRef.current || {
        x: rect.left,
        y: rect.top,
        ancho: rect.width,
        alto: null,
      };

      const captura = evento.currentTarget;

      operacionRef.current = {
        pointerId: evento.pointerId,
        captura,
        tipo,
        direccion,
        inicioX: evento.clientX,
        inicioY: evento.clientY,
        base: {
          x: actual.x,
          y: actual.y,
          ancho: rect.width,
          alto: rect.height,
        },
        altoEraNatural: actual.alto == null,
      };

      activarRef.current?.();
      setInteraccion(tipo);

      captura.setPointerCapture(evento.pointerId);

      evento.preventDefault();
      evento.stopPropagation();
    },
    [minimizada, visorAbierto, cerrando, confirmando],
  );

  const moverInteraccion = useCallback(
    (evento) => {
      const operacion = operacionRef.current;

      if (!operacion || operacion.pointerId !== evento.pointerId) {
        return;
      }

      const deltaX = evento.clientX - operacion.inicioX;

      const deltaY = evento.clientY - operacion.inicioY;

      if (operacion.tipo === "mover") {
        const nueva = ajustarPosicion({
          ...operacion.base,
          x: operacion.base.x + deltaX,
          y: operacion.base.y + deltaY,
        });

        establecerGeometria({
          ...nueva,
          alto: operacion.altoEraNatural ? null : nueva.alto,
        });

        return;
      }

      const nueva = redimensionarDesde(
        operacion.base,
        operacion.direccion,
        deltaX,
        deltaY,
      );

      establecerGeometria(nueva);
    },
    [establecerGeometria],
  );

  const terminarInteraccion = useCallback((evento) => {
    const operacion = operacionRef.current;

    if (!operacion || operacion.pointerId !== evento.pointerId) {
      return;
    }

    operacionRef.current = null;
    setInteraccion(null);

    if (operacion.captura?.hasPointerCapture?.(evento.pointerId)) {
      operacion.captura.releasePointerCapture(evento.pointerId);
    }
  }, []);

  /*
   * Movimiento accesible por teclado.
   */
  const manejarTeclado = useCallback(
    (evento, direccion = null) => {
      if (window.innerWidth <= 500) return;

      const vectores = {
        ArrowLeft: [-1, 0],
        ArrowRight: [1, 0],
        ArrowUp: [0, -1],
        ArrowDown: [0, 1],
      };

      const vector = vectores[evento.key];

      if (!vector) return;

      evento.preventDefault();

      const elemento = panelRef.current;
      const actual = geometriaRef.current;

      if (!elemento || !actual) return;

      const paso = evento.shiftKey ? 30 : 10;

      const base = {
        ...actual,
        alto: elemento.offsetHeight,
      };

      if (direccion) {
        establecerGeometria(
          redimensionarDesde(
            base,
            direccion,
            vector[0] * paso,
            vector[1] * paso,
          ),
        );
      } else {
        const nueva = ajustarPosicion({
          ...base,
          x: base.x + vector[0] * paso,
          y: base.y + vector[1] * paso,
        });

        establecerGeometria({
          ...nueva,
          alto: actual.alto,
        });
      }

      activarRef.current?.();
    },
    [establecerGeometria],
  );

  /* Cierre con protección de borradores */

  const cerrarDefinitivamente = useCallback(() => {
    if (formularioRef.current.guardando || cierreRef.current !== null) {
      return;
    }

    setConfirmando(false);
    setCerrando(true);

    const reducido =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

    cierreRef.current = window.setTimeout(
      () => cerrarVentanaRef.current?.(),
      reducido ? 0 : 170,
    );
  }, []);

  const solicitarCierre = useCallback(() => {
    if (formularioRef.current.guardando || cierreRef.current !== null) {
      return;
    }

    activarRef.current?.();

    if (formularioRef.current.cambios) {
      setConfirmando(true);
    } else {
      cerrarDefinitivamente();
    }
  }, [cerrarDefinitivamente]);

  /* Escape solo sobre la revisión activa */

  useEffect(() => {
    if (!activa || minimizada || visorAbierto || cerrando) {
      return;
    }

    const manejar = (evento) => {
      if (evento.key !== "Escape") return;

      evento.preventDefault();

      if (confirmando) {
        setConfirmando(false);
      } else {
        solicitarCierre();
      }
    };

    document.addEventListener("keydown", manejar);

    return () => document.removeEventListener("keydown", manejar);
  }, [
    activa,
    minimizada,
    visorAbierto,
    cerrando,
    confirmando,
    solicitarCierre,
  ]);

  if (!montado) return null;

  const oculta = minimizada || visorAbierto;

  return createPortal(
    <div
      className={[css.capa, oculta ? css.oculta : ""].filter(Boolean).join(" ")}
      style={{ zIndex: 8100 + orden }}
    >
      <aside
        ref={panelRef}
        role="dialog"
        aria-modal="false"
        aria-labelledby={tituloId}
        aria-hidden={oculta}
        {...(oculta ? { inert: true } : {})}
        className={[
          identidad.identidad,
          tipografiaBrujula,
          css.panel,
          activa ? css.activa : css.inactiva,
          geometria ? css.posicionada : "",
          geometria?.alto != null ? css.alturaManual : "",
          interaccion === "mover" ? css.arrastrando : "",
          interaccion === "redimensionar" ? css.redimensionando : "",
          cerrando ? css.cerrando : "",
        ]
          .filter(Boolean)
          .join(" ")}
        style={{
          left: geometria?.x ?? -10000,
          top: geometria?.y ?? 0,
          width:
            geometria?.ancho ?? `min(${ANCHO_INICIAL}px, calc(100vw - 24px))`,
          height: geometria?.alto ?? undefined,
        }}
        onPointerDownCapture={() => {
          if (!activa && !oculta) {
            activarRef.current?.();
          }
        }}
        onPointerMove={moverInteraccion}
        onPointerUp={terminarInteraccion}
        onPointerCancel={terminarInteraccion}
        onLostPointerCapture={terminarInteraccion}
      >
        {/* Franja de arrastre original */}

        <div
          className={css.frenteSuperior}
          onPointerDown={(evento) => iniciarInteraccion(evento, "mover")}
        >
          <button
            type="button"
            className={css.asidero}
            aria-label={`Mover ventana: ${titulo}`}
            title="Mover ventana"
            onKeyDown={(evento) => manejarTeclado(evento)}
          >
            <svg
              className={css.geometria}
              viewBox="0 0 74 36"
              width="74"
              height="36"
              aria-hidden="true"
            >
              <g className={css.puntos}>
                <circle cx="29" cy="9" r="2.1" />
                <circle cx="37" cy="9" r="2.1" />
                <circle cx="45" cy="9" r="2.1" />

                <circle cx="29" cy="17" r="2.1" />
                <circle cx="37" cy="17" r="2.1" />
                <circle cx="45" cy="17" r="2.1" />
              </g>

              <path
                className={css.baseGeometrica}
                d="M 11 23 L 20 31 Q 23 34 28 34 H 46 Q 51 34 54 31 L 63 23"
              />
            </svg>
          </button>
        </div>

        {/* Minimizar y cerrar */}

        <div className={css.controles}>
          <button
            type="button"
            title="Minimizar"
            aria-label={`Minimizar ${titulo}`}
            disabled={cerrando || confirmando}
            onClick={() => onMinimizar?.()}
          >
            <Minus size={18} />
          </button>

          <button
            type="button"
            title="Cerrar"
            aria-label={`Cerrar ${titulo}`}
            disabled={cerrando || formulario.guardando}
            onClick={solicitarCierre}
          >
            <X size={18} />
          </button>
        </div>

        {/* Encabezado blanco aprobado */}

        <header
          className={css.encabezado}
          onPointerDown={(evento) => iniciarInteraccion(evento, "mover")}
        >
          <p className={css.sobretitulo}>REVISIÓN DE EVIDENCIA</p>

          <h2 id={tituloId} title={titulo}>
            {titulo}
          </h2>

          <p className={css.actividad} title={`${contextoTipo}: ${actividadTitulo}`}>
            {actividadTitulo}
          </p>

          {formulario.cambios && (
            <span className={css.pendiente}>
              <span aria-hidden="true" />
              Cambios sin guardar
            </span>
          )}
        </header>

        {/* Documento presentado */}

        <section className={css.documento} aria-label="Documento presentado">
          <div className={css.documentoResumen}>
            <span className={css.iconoDocumento} aria-hidden="true">
              {enlace && !ruta ? <Link2 size={19} /> : <FileText size={19} />}
            </span>

            <div className={css.informacionDocumento}>
              <strong title={nombreArchivo}>{nombreArchivo}</strong>

              {evidencia.creado_en && (
                <span>Presentada: {fechaLegible(evidencia.creado_en)}</span>
              )}
            </div>

            {esPDF ? (
              <button
                type="button"
                className={css.verDocumento}
                title="Ver documento PDF"
                aria-label={`Ver documento ${nombreArchivo}`}
                onClick={() => onVerDocumento?.(evidencia)}
              >
                <Eye size={19} />
              </button>
            ) : enlace ? (
              <a
                className={css.verDocumento}
                href={enlace}
                target="_blank"
                rel="noopener noreferrer"
                title="Abrir enlace"
              >
                <ArrowUpRight size={19} />
              </a>
            ) : null}
          </div>
        </section>

        {/* Formulario funcional existente */}

        <div className={css.zonaFormulario}>
          <RevisionEvidencia
            evidencia={evidencia}
            alGuardar={alGuardar}
            onEstadoFormulario={actualizarFormulario}
            notificar={notificar}
          />
        </div>

        {/* Notificaciones */}

        {aviso && (
          <div
            className={[css.aviso, aviso.tipo === "error" ? css.avisoError : ""]
              .filter(Boolean)
              .join(" ")}
            role={aviso.tipo === "error" ? "alert" : "status"}
          >
            {aviso.tipo === "error" ? (
              <AlertCircle size={17} />
            ) : (
              <CheckCircle2 size={17} />
            )}

            <span>{aviso.mensaje}</span>

            <button
              type="button"
              aria-label="Cerrar aviso"
              onClick={() => setAviso(null)}
            >
              <X size={15} />
            </button>
          </div>
        )}

        {/* Confirmación antes de cerrar */}

        {confirmando && (
          <div className={css.confirmacionFondo}>
            <section
              className={css.confirmacion}
              role="alertdialog"
              aria-modal="true"
              aria-labelledby={confirmacionId}
            >
              <AlertCircle className={css.alertaIcono} size={24} />

              <h3 id={confirmacionId}>¿Cerrar sin guardar?</h3>

              <p>
                Hay cambios pendientes en esta revisión. Al cerrar, podrías
                perder los cambios que aún no se han guardado.
              </p>

              <div className={css.accionesConfirmacion}>
                <button
                  type="button"
                  className={css.cancelar}
                  onClick={() => setConfirmando(false)}
                >
                  Continuar escribiendo
                </button>

                <button
                  type="button"
                  className={css.cerrarSinGuardar}
                  onClick={cerrarDefinitivamente}
                >
                  Cerrar sin guardar
                </button>
              </div>
            </section>
          </div>
        )}

        {/* Redimensionamiento desde ocho zonas */}

        {!oculta &&
          DIRECCIONES.map((direccion) => (
            <div
              key={direccion}
              className={`${css.bordeRedimension} ${css[`borde_${direccion}`]}`}
              role="separator"
              tabIndex={0}
              aria-label={`Redimensionar ventana desde ${NOMBRES_DIRECCIONES[direccion]}`}
              onPointerDown={(evento) =>
                iniciarInteraccion(evento, "redimensionar", direccion)
              }
              onKeyDown={(evento) => manejarTeclado(evento, direccion)}
            />
          ))}
      </aside>
    </div>,
    document.body,
  );
}
