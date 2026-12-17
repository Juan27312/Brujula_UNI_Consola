
"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { createPortal } from "react-dom";

import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";

import {
  FileText,
  Menu,
  Download,
  Printer,
  Minus,
  Plus,
  X,
  AlertCircle,
  LoaderCircle,
  RotateCw,
  Scan,
  EllipsisVertical,
  Rows3,
  Columns2,
  List,
  Images,
  Check,
} from "lucide-react";

import { supabase } from "@/lib/supabaseClient";
import styles from "./ModalEvidencia.module.css";

const FUNCION_ABRIR = "brujula-abrir-evidencia";

const LIMIT_ZOOM = {
  min: 0.4,
  max: 3,
};

function nombreArchivoPdf(evidencia) {
  const candidatos = [
    evidencia?.nombre_archivo_original,
    evidencia?.archivo_nombre_original,
    evidencia?.nombre_archivo,
    evidencia?.archivo_nombre,
    evidencia?.titulo,
    evidencia?.archivo_ruta?.split("/").pop(),
  ];

  const candidato = candidatos.find(
    (valor) =>
      typeof valor === "string" &&
      /\.pdf$/i.test(valor.trim())
  );

  const nombre = String(
    candidato || "Evidencia.pdf"
  ).split(/[\\/]/).pop();

  return (
    nombre
      .replace(/[\x00-\x1f\x7f<>:"|?*]/g, "_")
      .slice(0, 180) || "Evidencia.pdf"
  );
}

// ==================================================
// ACCESO SEGURO A LA EVIDENCIA
// ==================================================

async function obtenerEnlaceEvidencia(
  evidenciaId,
  origen
) {
  const {
    data: sesion,
    error: errorSesion,
  } = await supabase.auth.getSession();

  const token = sesion.session?.access_token;

  if (errorSesion || !token) {
    throw new Error(
      "Su sesión ha finalizado. Inicie sesión nuevamente."
    );
  }

  const { data, error } =
    await supabase.functions.invoke(FUNCION_ABRIR, {
      method: "POST",

      headers: {
        Authorization: `Bearer ${token}`,
      },

      body: {
        evidencia_id: evidenciaId,
        origen,
      },
    });

  if (error || !data?.ok || !data?.url) {
    console.error(
      "Error al solicitar evidencia:",
      error
    );

    throw new Error(
      "No se pudo abrir el documento. Verifique sus permisos e inténtelo nuevamente."
    );
  }

  return data.url;
}

function recorrerIndice(items, profundidad = 0) {
  if (!Array.isArray(items)) return [];

  return items.flatMap((item) => [
    {
      titulo: item.title || "Sin título",
      destino: item.dest,
      profundidad,
    },

    ...recorrerIndice(
      item.items,
      profundidad + 1
    ),
  ]);
}

// ==================================================
// IDENTIDAD DEL VISOR
// ==================================================

export default function ModalEvidencia({
  evidencia,
  onCerrar,
}) {
  if (!evidencia) return null;

  const origen =
    evidencia.origen ?? "actividad";

  const identidad =
    `${origen}-${evidencia.id}`;

  return (
    <VisorEvidencia
      key={identidad}
      evidencia={evidencia}
      origen={origen}
      onCerrar={onCerrar}
    />
  );
}

// ==================================================
// VISOR PDF
// ==================================================

function VisorEvidencia({
  evidencia,
  origen,
  onCerrar,
}) {
  const evidenciaId = evidencia.id;

  const nombre = useMemo(
    () => nombreArchivoPdf(evidencia),
    [evidencia]
  );

  const cerrarRef = useRef(null);
  const anteriorRef = useRef(null);
  const contenedorRef = useRef(null);
  const barraRef = useRef(null);
  const pdfRef = useRef(null);
  const urlRef = useRef(null);
  const menuRef = useRef(null);
  const seleccionadaRef = useRef(null);

  const [libreria, setLibreria] = useState(null);
  const [archivo, setArchivo] = useState(null);
  const [cargando, setCargando] = useState(true);

  const [
    primeraPaginaLista,
    setPrimeraPaginaLista,
  ] = useState(false);

  const [error, setError] = useState("");
  const [paginas, setPaginas] = useState(0);

  const [paginaVisible, setPaginaVisible] =
    useState(1);

  const [
    paginaSolicitada,
    setPaginaSolicitada,
  ] = useState("1");

  const [panelAbierto, setPanelAbierto] =
    useState(true);

  const [panelTipo, setPanelTipo] =
    useState("miniaturas");

  const [dosPaginas, setDosPaginas] =
    useState(false);

  const [menuAbierto, setMenuAbierto] =
    useState(false);

  const [modoAjuste, setModoAjuste] =
    useState("ancho");

  const [zoom, setZoom] = useState(1);
  const [rotacion, setRotacion] = useState(0);
  const [ancho, setAncho] = useState(850);
  const [alto, setAlto] = useState(650);

  const [proporcion, setProporcion] =
    useState(1.414);

  const [indice, setIndice] = useState([]);

  const [
    indiceDisponible,
    setIndiceDisponible,
  ] = useState(false);

  // ==================================================
  // ACCESIBILIDAD Y NAVEGACIÓN POR TECLADO
  // ==================================================

  useEffect(() => {
    anteriorRef.current = document.activeElement;

    cerrarRef.current?.focus();

    const overflowAnterior =
      document.body.style.overflow;

    document.body.style.overflow = "hidden";

    const manejarTeclado = (evento) => {
      if (evento.key === "Escape") {
        evento.preventDefault();

        if (
          menuRef.current?.contains(
            document.activeElement
          )
        ) {
          setMenuAbierto(false);
        } else {
          onCerrar();
        }
      }

      if (evento.key === "Tab") {
        const modal = document.getElementById(
          "brujula-modal-evidencia"
        );

        if (!modal) return;

        const focos = [
          ...modal.querySelectorAll(
            'button:not([disabled]), input:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
          ),
        ].filter(
          (el) => el.getClientRects().length > 0
        );

        if (!focos.length) return;

        const primero = focos[0];
        const ultimo = focos[focos.length - 1];

        if (
          evento.shiftKey &&
          document.activeElement === primero
        ) {
          evento.preventDefault();
          ultimo.focus();
        } else if (
          !evento.shiftKey &&
          document.activeElement === ultimo
        ) {
          evento.preventDefault();
          primero.focus();
        }
      }
    };

    document.addEventListener(
      "keydown",
      manejarTeclado
    );

    return () => {
      document.removeEventListener(
        "keydown",
        manejarTeclado
      );

      document.body.style.overflow =
        overflowAnterior;

      anteriorRef.current?.focus?.();
    };
  }, [onCerrar]);

  // ==================================================
  // CARGAR LIBRERÍA PDF
  // ==================================================

  useEffect(() => {
    let activo = true;

    import("react-pdf")
      .then(({ Document, Page, pdfjs }) => {
        pdfjs.GlobalWorkerOptions.workerSrc =
          new URL(
            "pdfjs-dist/build/pdf.worker.min.mjs",
            import.meta.url
          ).toString();

        if (activo) {
          setLibreria({
            Document,
            Page,
          });
        }
      })
      .catch((err) => {
        console.error(
          "No se pudo cargar react-pdf:",
          err
        );

        if (activo) {
          setError(
            "No se pudo iniciar el visor de documentos."
          );
        }
      });

    return () => {
      activo = false;
    };
  }, []);

  // ==================================================
  // RECUPERAR ARCHIVO PRIVADO
  // ==================================================

  useEffect(() => {
    let cancelado = false;

    const controlador = new AbortController();

    async function cargar() {
      setCargando(true);
      setPrimeraPaginaLista(false);
      setArchivo(null);
      setError("");

      try {
        const url = await obtenerEnlaceEvidencia(
          evidenciaId,
          origen
        );

        if (cancelado) return;

        const respuesta = await fetch(url, {
          cache: "no-store",
          signal: controlador.signal,
        });

        if (!respuesta.ok) {
          throw new Error(
            "No fue posible recuperar el archivo adjunto."
          );
        }

        const contenido = await respuesta.blob();

        if (!contenido.size) {
          throw new Error(
            "El documento está vacío."
          );
        }

        if (cancelado) return;

        const urlTemporal = URL.createObjectURL(
          new Blob([contenido], {
            type: "application/pdf",
          })
        );

        urlRef.current = urlTemporal;

        setArchivo(urlTemporal);
      } catch (err) {
        if (
          !cancelado &&
          err?.name !== "AbortError"
        ) {
          console.error(
            "Error al cargar evidencia:",
            err
          );

          setError(
            err?.message ||
              "No fue posible visualizar el documento."
          );
        }
      } finally {
        if (!cancelado) {
          setCargando(false);
        }
      }
    }

    cargar();

    return () => {
      cancelado = true;

      controlador.abort();

      if (urlRef.current) {
        URL.revokeObjectURL(urlRef.current);
        urlRef.current = null;
      }
    };
  }, [evidenciaId, origen]);

  // ==================================================
  // DIMENSIONES DEL VISOR
  // ==================================================

  useEffect(() => {
    const elemento = contenedorRef.current;

    if (!elemento) return;

    const medir = () => {
      const nuevoAncho = Math.round(
        elemento.clientWidth
      );

      const nuevoAlto = Math.round(
        elemento.clientHeight
      );

      setAncho((actual) =>
        Math.abs(actual - nuevoAncho) >= 4
          ? nuevoAncho
          : actual
      );

      setAlto((actual) =>
        Math.abs(actual - nuevoAlto) >= 4
          ? nuevoAlto
          : actual
      );
    };

    medir();

    const observador =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(medir)
        : null;

    observador?.observe(elemento);

    return () => observador?.disconnect();
  }, [panelAbierto]);

  useEffect(() => {
    const cerrarMenu = (evento) => {
      if (
        !menuRef.current?.contains(evento.target)
      ) {
        setMenuAbierto(false);
      }
    };

    document.addEventListener(
      "pointerdown",
      cerrarMenu
    );

    return () => {
      document.removeEventListener(
        "pointerdown",
        cerrarMenu
      );
    };
  }, []);

  // ==================================================
  // INFORMACIÓN DEL DOCUMENTO
  // ==================================================

  const cargarDocumento = useCallback(
    async (pdf) => {
      pdfRef.current = pdf;

      setPaginas(pdf.numPages);
      setPaginaVisible(1);
      setPaginaSolicitada("1");

      try {
        const primera = await pdf.getPage(1);

        const vista = primera.getViewport({
          scale: 1,
        });

        if (vista.width && vista.height) {
          setProporcion(
            vista.height / vista.width
          );
        }

        const esquema = await pdf.getOutline();

        if (
          Array.isArray(esquema) &&
          esquema.length
        ) {
          setIndice(recorrerIndice(esquema));
          setIndiceDisponible(true);
        } else {
          setIndice([]);
          setIndiceDisponible(false);
        }
      } catch (err) {
        console.warn(
          "No se pudieron leer todos los metadatos del PDF:",
          err
        );
      }
    },
    []
  );

  // ==================================================
  // DESCARGAR
  // ==================================================

  const descargar = useCallback(() => {
    if (!archivo) return;

    const enlace = document.createElement("a");

    enlace.href = archivo;
    enlace.download = nombre;

    document.body.appendChild(enlace);

    enlace.click();
    enlace.remove();
  }, [archivo, nombre]);

  // ==================================================
  // IMPRIMIR
  // ==================================================

  const imprimir = useCallback(() => {
    if (!archivo) return;

    const marco = document.createElement("iframe");

    marco.title = "Impresión de evidencia";

    marco.style.cssText =
      "position:fixed;width:1px;height:1px;opacity:0;pointer-events:none";

    const retirar = () => marco.remove();

    marco.onload = () => {
      window.setTimeout(() => {
        try {
          marco.contentWindow?.focus();
          marco.contentWindow?.print();
        } catch (err) {
          console.error(
            "Error al imprimir:",
            err
          );
        }
      }, 350);
    };

    document.body.appendChild(marco);

    marco.src = archivo;

    window.setTimeout(retirar, 60000);
  }, [archivo]);

  // ==================================================
  // CÁLCULO DE TAMAÑO DE PÁGINAS
  // ==================================================

  const dosColumnas =
    dosPaginas && ancho >= 690;

  const espacio = Math.max(
    240,
    ancho - 48
  );

  const anchoBase = dosColumnas
    ? Math.max(170, (espacio - 14) / 2)
    : Math.min(900, espacio);

  const aspectoRotado =
    rotacion % 180 === 0
      ? proporcion
      : 1 / proporcion;

  const anchoFitPage = Math.min(
    anchoBase,
    Math.max(
      160,
      (alto - 62) / aspectoRotado
    )
  );

  const anchoPagina = Math.round(
    Math.max(
      130,
      (
        modoAjuste === "pagina"
          ? anchoFitPage
          : anchoBase
      ) * zoom
    )
  );

  // ==================================================
  // NAVEGACIÓN ENTRE PÁGINAS
  // ==================================================

  const actualizarPaginaVisible = useCallback(() => {
    const visor = contenedorRef.current;

    if (!visor) return;

    const referencia =
      visor.getBoundingClientRect().top + 65;

    let encontrada = 1;
    let distanciaMin = Infinity;

    visor
      .querySelectorAll("[data-pagina-pdf]")
      .forEach((hoja) => {
        const rect =
          hoja.getBoundingClientRect();

        const distancia =
          rect.bottom >= referencia
            ? Math.max(
                0,
                rect.top - referencia
              )
            : referencia - rect.bottom;

        if (distancia < distanciaMin) {
          distanciaMin = distancia;

          encontrada = Number(
            hoja.dataset.paginaPdf
          );
        }
      });

    setPaginaVisible((actual) =>
      actual === encontrada
        ? actual
        : encontrada
    );

    setPaginaSolicitada(String(encontrada));
  }, []);

  const irAPagina = useCallback(
    (numero) => {
      const visor = contenedorRef.current;

      const numeroSeguro = Math.max(
        1,
        Math.min(
          paginas,
          Number(numero) || 1
        )
      );

      const destino = [
        ...(
          visor?.querySelectorAll(
            "[data-pagina-pdf]"
          ) || []
        ),
      ].find(
        (el) =>
          Number(el.dataset.paginaPdf) ===
          numeroSeguro
      );

      if (!visor || !destino) return;

      const posicion =
        destino.getBoundingClientRect().top -
        visor.getBoundingClientRect().top +
        visor.scrollTop -
        16;

      visor.scrollTo({
        top: Math.max(0, posicion),
        behavior: "auto",
      });

      setPaginaVisible(numeroSeguro);

      setPaginaSolicitada(
        String(numeroSeguro)
      );
    },
    [paginas]
  );

  const irAMarcador = useCallback(
    async (destino) => {
      const pdf = pdfRef.current;

      if (!pdf || !destino) return;

      try {
        const ref =
          typeof destino === "string"
            ? await pdf.getDestination(destino)
            : destino;

        if (!Array.isArray(ref)) return;

        const indicePagina =
          await pdf.getPageIndex(ref[0]);

        irAPagina(indicePagina + 1);
      } catch (err) {
        console.error(
          "No se pudo abrir la sección:",
          err
        );
      }
    },
    [irAPagina]
  );

  useEffect(() => {
    if (!panelAbierto) return;

    seleccionadaRef.current?.scrollIntoView({
      block: "nearest",
      behavior: "auto",
    });
  }, [
    paginaVisible,
    panelAbierto,
    panelTipo,
  ]);

  // ==================================================
  // CONTROLES DEL VISOR
  // ==================================================

  const incrementarZoom = (incremento) => {
    setZoom((actual) =>
      Math.min(
        LIMIT_ZOOM.max,
        Math.max(
          LIMIT_ZOOM.min,
          Math.round(
            (actual + incremento) * 10
          ) / 10
        )
      )
    );
  };

  const alternarAjuste = () => {
    setModoAjuste((m) =>
      m === "ancho"
        ? "pagina"
        : "ancho"
    );

    setZoom(1);
  };

  const Documento = libreria?.Document;
  const Pagina = libreria?.Page;

  const listo =
    archivo &&
    Documento &&
    Pagina &&
    !error;

  const preparando =
    !error &&
    (
      cargando ||
      !listo ||
      !paginas ||
      !primeraPaginaLista
    );

  const controlesVisibles =
    !preparando && !error;

  // ==================================================
  // INTERFAZ
  // ==================================================

  return createPortal(
    <div
      id="brujula-modal-evidencia"
      className={styles.overlay}
      role="presentation"
      onMouseDown={(evento) => {
        if (
          evento.target === evento.currentTarget
        ) {
          onCerrar();
        }
      }}
    >
      <section
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="brujula-visor-titulo"
      >
        <div
          className={styles.toolbar}
          ref={barraRef}
        >
          {controlesVisibles && (
            <button
              type="button"
              className={styles.iconButton}
              title={
                panelAbierto
                  ? "Ocultar panel lateral"
                  : "Mostrar panel lateral"
              }
              aria-label={
                panelAbierto
                  ? "Ocultar panel lateral"
                  : "Mostrar panel lateral"
              }
              aria-expanded={panelAbierto}
              onClick={() =>
                setPanelAbierto((v) => !v)
              }
            >
              <Menu size={19} />
            </button>
          )}

          <div
            className={styles.fileInfo}
            title={nombre}
          >
            <FileText
              size={18}
              aria-hidden="true"
            />

            <h2
              id="brujula-visor-titulo"
              className={styles.fileName}
            >
              {nombre}
            </h2>
          </div>

          {controlesVisibles && (
            <div className={styles.controls}>
              <form
                className={styles.pageControl}
                onSubmit={(e) => {
                  e.preventDefault();

                  irAPagina(paginaSolicitada);

                  e.currentTarget
                    .querySelector("input")
                    ?.blur();
                }}
              >
                <input
                  aria-label="Ir a la página"
                  title="Escriba el número de página y presione Enter"
                  type="number"
                  min={1}
                  max={paginas || 1}
                  value={paginaSolicitada}
                  onChange={(e) =>
                    setPaginaSolicitada(
                      e.target.value
                    )
                  }
                  disabled={!paginas}
                  className={styles.pageInput}
                />

                <span className={styles.pageCounter}>
                  / {paginas || "—"}
                </span>
              </form>

              <div className={styles.controlGroup}>
                <button
                  type="button"
                  className={styles.iconButton}
                  title="Reducir zoom"
                  aria-label="Reducir zoom"
                  onClick={() =>
                    incrementarZoom(-0.1)
                  }
                  disabled={
                    !listo ||
                    zoom <= LIMIT_ZOOM.min
                  }
                >
                  <Minus size={18} />
                </button>

                <span className={styles.zoomValue}>
                  {Math.round(zoom * 100)}%
                </span>

                <button
                  type="button"
                  className={styles.iconButton}
                  title="Aumentar zoom"
                  aria-label="Aumentar zoom"
                  onClick={() =>
                    incrementarZoom(0.1)
                  }
                  disabled={
                    !listo ||
                    zoom >= LIMIT_ZOOM.max
                  }
                >
                  <Plus size={18} />
                </button>
              </div>

              <button
                type="button"
                className={styles.iconButton}
                disabled={!listo}
                title={
                  modoAjuste === "ancho"
                    ? "Ajustar página completa"
                    : "Ajustar al ancho"
                }
                aria-label={
                  modoAjuste === "ancho"
                    ? "Ajustar página completa"
                    : "Ajustar al ancho"
                }
                onClick={alternarAjuste}
              >
                <Scan size={18} />
              </button>

              <button
                type="button"
                className={styles.iconButton}
                disabled={!listo}
                title="Girar 90 grados"
                aria-label="Girar 90 grados"
                onClick={() =>
                  setRotacion(
                    (actual) =>
                      (actual + 90) % 360
                  )
                }
              >
                <RotateCw size={18} />
              </button>
            </div>
          )}

          <div className={styles.actions}>
            {controlesVisibles && (
              <>
                <button
                  type="button"
                  onClick={descargar}
                  disabled={!archivo}
                  className={styles.actionButton}
                  title="Descargar PDF"
                  aria-label="Descargar PDF"
                >
                  <Download size={18} />
                  <span>Descargar</span>
                </button>

                <button
                  type="button"
                  onClick={imprimir}
                  disabled={!archivo}
                  className={styles.actionButton}
                  title="Imprimir PDF"
                  aria-label="Imprimir PDF"
                >
                  <Printer size={18} />
                  <span>Imprimir</span>
                </button>

                <div
                  className={styles.menuContainer}
                  ref={menuRef}
                >
                  <button
                    type="button"
                    className={styles.iconButton}
                    aria-label="Más opciones"
                    title="Más opciones"
                    aria-expanded={menuAbierto}
                    aria-haspopup="menu"
                    onClick={() =>
                      setMenuAbierto((v) => !v)
                    }
                  >
                    <EllipsisVertical size={19} />
                  </button>

                  {menuAbierto && (
                    <div
                      className={styles.dropdown}
                      role="menu"
                      aria-label="Opciones del visor"
                    >
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setModoAjuste("ancho");
                          setZoom(1);
                          setMenuAbierto(false);
                        }}
                      >
                        <Scan size={16} />

                        Ajustar al ancho

                        {modoAjuste === "ancho" && (
                          <Check size={15} />
                        )}
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setModoAjuste("pagina");
                          setZoom(1);
                          setMenuAbierto(false);
                        }}
                      >
                        <Scan size={16} />

                        Ajustar página

                        {modoAjuste === "pagina" && (
                          <Check size={15} />
                        )}
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setDosPaginas(false);
                          setMenuAbierto(false);
                        }}
                      >
                        <Rows3 size={16} />

                        Una página por fila

                        {!dosPaginas && (
                          <Check size={15} />
                        )}
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setDosPaginas(true);
                          setMenuAbierto(false);
                        }}
                      >
                        <Columns2 size={16} />

                        Dos páginas por fila

                        {dosPaginas && (
                          <Check size={15} />
                        )}
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setRotacion(
                            (r) => (r + 90) % 360
                          );

                          setMenuAbierto(false);
                        }}
                      >
                        <RotateCw size={16} />

                        Girar 90°
                      </button>
                    </div>
                  )}
                </div>

                <span
                  className={styles.actionDivider}
                  aria-hidden="true"
                />
              </>
            )}

            <button
              ref={cerrarRef}
              type="button"
              className={styles.closeButton}
              onClick={onCerrar}
              aria-label="Cerrar visor"
              title="Cerrar visor"
            >
              <X size={21} />
            </button>
          </div>
        </div>

        <div className={styles.reader}>
          {panelAbierto && (
            <aside
              id="brujula-miniaturas-pdf"
              className={`${styles.sidebar} ${
                preparando || error
                  ? styles.sidebarPreparando
                  : ""
              }`}
              aria-label="Panel del documento"
            >
              {controlesVisibles && (
                <>
                  <div className={styles.sideTabs}>
                    <button
                      className={
                        panelTipo === "miniaturas"
                          ? styles.sideTabActive
                          : styles.sideTab
                      }
                      type="button"
                      title="Miniaturas"
                      aria-label="Mostrar miniaturas"
                      aria-pressed={
                        panelTipo === "miniaturas"
                      }
                      onClick={() =>
                        setPanelTipo("miniaturas")
                      }
                    >
                      <Images size={17} />
                    </button>

                    <button
                      className={
                        panelTipo === "indice"
                          ? styles.sideTabActive
                          : styles.sideTab
                      }
                      type="button"
                      title="Índice"
                      aria-label="Mostrar índice"
                      aria-pressed={
                        panelTipo === "indice"
                      }
                      onClick={() =>
                        setPanelTipo("indice")
                      }
                    >
                      <List size={17} />
                    </button>
                  </div>

                  {panelTipo === "indice" ? (
                    indiceDisponible ? (
                      <nav
                        className={styles.outline}
                        aria-label="Índice del documento"
                      >
                        {indice.map((item, i) => (
                          <button
                            key={i}
                            type="button"
                            title={item.titulo}
                            style={{
                              paddingLeft: `${
                                12 +
                                Math.min(
                                  item.profundidad,
                                  6
                                ) * 13
                              }px`,
                            }}
                            onClick={() =>
                              irAMarcador(
                                item.destino
                              )
                            }
                          >
                            {item.titulo}
                          </button>
                        ))}
                      </nav>
                    ) : (
                      <p
                        className={
                          styles.sidebarNotice
                        }
                      >
                        Este documento no contiene
                        índice.
                      </p>
                    )
                  ) : (
                    listo &&
                    paginas > 0 && (
                      <Documento
                        file={archivo}
                        loading={null}
                        className={
                          styles.thumbnails
                        }
                      >
                        {Array.from(
                          { length: paginas },
                          (_, i) => {
                            const numero = i + 1;

                            const seleccionado =
                              paginaVisible === numero;

                            return (
                              <button
                                key={numero}
                                type="button"
                                ref={
                                  seleccionado
                                    ? seleccionadaRef
                                    : null
                                }
                                className={`${
                                  styles.thumbnailButton
                                } ${
                                  seleccionado
                                    ? styles.thumbnailActive
                                    : ""
                                }`}
                                onClick={() =>
                                  irAPagina(numero)
                                }
                                aria-label={`Ir a la página ${numero}`}
                                aria-current={
                                  seleccionado
                                    ? "page"
                                    : undefined
                                }
                              >
                                <span
                                  className={
                                    styles.thumbnailImage
                                  }
                                >
                                  <Pagina
                                    pageNumber={numero}
                                    width={118}
                                    rotate={rotacion}
                                    renderTextLayer={false}
                                    renderAnnotationLayer={
                                      false
                                    }
                                    loading={
                                      <span
                                        className={
                                          styles.thumbnailPlaceholder
                                        }
                                      />
                                    }
                                  />
                                </span>

                                <span
                                  className={
                                    styles.thumbnailNumber
                                  }
                                >
                                  {numero}
                                </span>
                              </button>
                            );
                          }
                        )}
                      </Documento>
                    )
                  )}
                </>
              )}
            </aside>
          )}

          <div
            ref={contenedorRef}
            className={styles.viewport}
            tabIndex={0}
            aria-label="Contenido del documento"
            onScroll={actualizarPaginaVisible}
          >
            {listo && (
              <Documento
                file={archivo}
                onLoadSuccess={cargarDocumento}
                onLoadError={(err) => {
                  console.error(
                    "Error al interpretar el PDF:",
                    err
                  );

                  setError(
                    "No se pudo interpretar el documento."
                  );
                }}
                loading={null}
                className={`${styles.document} ${
                  dosColumnas
                    ? styles.twoPageDocument
                    : ""
                }`}
              >
                {Array.from(
                  { length: paginas },
                  (_, i) => (
                    <div
                      key={i + 1}
                      data-pagina-pdf={i + 1}
                      className={styles.pageWrapper}
                    >
                      <Pagina
                        pageNumber={i + 1}
                        width={anchoPagina}
                        rotate={rotacion}
                        onRenderSuccess={() => {
                          if (i === 0) {
                            setPrimeraPaginaLista(
                              true
                            );
                          }
                        }}
                        renderTextLayer={true}
                        renderAnnotationLayer={true}
                        loading={
                          <div
                            className={
                              styles.pagePlaceholder
                            }
                            aria-hidden="true"
                          />
                        }
                        onRenderError={(err) => {
                          console.error(
                            "Error al representar el PDF:",
                            err
                          );

                          setError(
                            "No se pudo mostrar una página del documento."
                          );
                        }}
                        className={styles.pdfPage}
                      />
                    </div>
                  )
                )}
              </Documento>
            )}
          </div>

          {preparando && (
            <div
              className={styles.loadingLayer}
              role="status"
              aria-live="polite"
            >
              <div className={styles.loadingContent}>
                <LoaderCircle
                  size={24}
                  className={styles.spinner}
                  aria-hidden="true"
                />

                <span>
                  Abriendo documento...
                </span>
              </div>
            </div>
          )}

          {error && (
            <div className={styles.loadingLayer}>
              <div
                className={`${styles.notice} ${styles.errorNotice}`}
                role="alert"
              >
                <AlertCircle size={20} />

                <p>{error}</p>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>,

    document.body
  );
}
