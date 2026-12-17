"use client";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ArrowUpRight,
  Check,
  ChevronUp,
  UserRound,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  ClipboardList,
  Eye,
  FileCheck2,
  FileImage,
  FileText,
  FileType2,
  Flag,
  LayoutGrid,
  Link2,
  MessageSquareText,
  Paperclip,
  Search,
  X,
} from "lucide-react";
import {
  SeguimientoBase,
  useSeguimientoDetalle,
  fechaLegible,
} from "../SeguimientoBase";
import identidad from "../../../../components/BrujulaIdentidad.module.css";
import { tipografiaBrujula } from "../../../../components/BrujulaTipografia";
import css from "../Contenido.module.css";
import local from "./page.module.css";
import ModalEvidencia from "../ModalEvidencia";
import PanelRevisionEvidencia from "../PanelRevisionEvidencia";
import OrganizadorEvidencias from "../OrganizadorEvidencias";
const esCompletada = (actividad) =>
  ["completada", "completado"].includes(
    String(actividad.estado || "").toLowerCase(),
  );
const normalizar = (valor) =>
  String(valor ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("es")
    .trim();
const ORIGEN = "avance_actividad";
const mismoId = (a,b) => a != null && b != null && String(a) === String(b);
function porcentajeValido(valor) {
  if (valor == null || valor === "") return null;

  const numero = Number(valor);

  return Number.isFinite(numero) && numero >= 0 && numero <= 100
    ? numero
    : null;
}

function prepararEvidencia(evidencia, avance) {
  return {
    ...evidencia,
    origen: ORIGEN,
    actividad_id: avance.actividad_id,
    avance_id: avance.id,
    titulo:
      evidencia.titulo ||
      evidencia.archivo_nombre ||
      evidencia.enlace_titulo ||
      evidencia.enlace_nombre ||
      evidencia.enlace_url ||
      "Evidencia sin título",
  };
}

function claseEvidencia(evidencia) {
  const tipo = normalizar(evidencia.tipo);
  const titulo = normalizar(evidencia.titulo);
  const ruta = normalizar(evidencia.archivo_ruta);
  if (evidencia.enlace_url || tipo.includes("enlace") || tipo.includes("url")) {
    return "enlace";
  }
  if (
    /\.(jpe?g|png|webp|gif)$/i.test(ruta) ||
    /\.(jpe?g|png|webp|gif)$/i.test(titulo) ||
    tipo.includes("imagen")
  ) {
    return "imagen";
  }
  if (/\.pdf$/i.test(ruta) || /\.pdf$/i.test(titulo) || tipo.includes("pdf")) {
    return "pdf";
  }
  return "archivo";
}
function nombreRevision(valor) {
  const estado = normalizar(valor);
  if (estado === "validada") {
    return "Evidencia validada";
  }
  if (estado === "observada") {
    return "Con observaciones";
  }
  return "Pendiente de revisión";
}
/*
 * Organiza las ventanas utilizando las dimensiones
 * reales, sin modificar el tamaño de cada una.
 */
function distribuirVentanas(ventanas, geometrias) {
  const posiciones = new Map();
  if (typeof window === "undefined") {
    return posiciones;
  }
  if (window.innerWidth <= 500) {
    ventanas.forEach((ventana) => {
      posiciones.set(ventana.id, { x: 0, y: 0 });
    });
    return posiciones;
  }
  const margen = 12;
  const espacio = 16;
  const ancho = window.innerWidth;
  const alto = window.innerHeight;
  const inicioPrincipal = document
    .querySelector("main")
    ?.getBoundingClientRect().left;
  const inicio =
    ancho >= 1000 &&
    typeof inicioPrincipal === "number" &&
    inicioPrincipal >= 100 &&
    inicioPrincipal < ancho * 0.45
      ? inicioPrincipal + 12
      : ancho >= 1250
        ? 280
        : margen;
  const elementos = ventanas.map((ventana) => ({
    id: ventana.id,
    ancho: Math.min(
      geometrias[ventana.id]?.ancho || 460,
      650,
      ancho - margen * 2,
    ),
    alto: Math.min(
      geometrias[ventana.id]?.alto || 585,
      Math.floor(alto * 0.8),
      alto - margen * 2,
    ),
  }));
  let siguienteDerecha = ancho - margen;
  let siguienteArriba = margen;
  let altoFila = 0;
  for (const [indice, elemento] of elementos.entries()) {
    const debeCambiarFila =
      siguienteDerecha - elemento.ancho < inicio &&
      siguienteDerecha !== ancho - margen;
    if (debeCambiarFila) {
      siguienteDerecha = ancho - margen;
      siguienteArriba += altoFila + espacio;
      altoFila = 0;
    }
    const cabe = siguienteArriba + elemento.alto <= alto - margen;
    if (cabe) {
      posiciones.set(elemento.id, {
        x: Math.max(margen, siguienteDerecha - elemento.ancho),
        y: siguienteArriba,
      });
      siguienteDerecha -= elemento.ancho + espacio;
      altoFila = Math.max(altoFila, elemento.alto);
    } else {
      const nivel = indice % 5;
      posiciones.set(elemento.id, {
        x: Math.max(
          margen,
          ancho - elemento.ancho - margen - nivel * 32,
        ),
        y: Math.max(
          margen,
          Math.min(
            alto - elemento.alto - margen,
            margen + nivel * 26,
          ),
        ),
      });
    }
  }
  return posiciones;
}
function TarjetaEvidencia({
  evidencia,
  alVer,
  alRevisar,
  revisando,
}) {
  const clase = claseEvidencia(evidencia);
  const icono =
    clase === "pdf" ? (
      <FileText size={27} aria-hidden="true" />
    ) : clase === "imagen" ? (
      <FileImage size={27} aria-hidden="true" />
    ) : clase === "enlace" ? (
      <Link2 size={32} aria-hidden="true" />
    ) : (
      <FileType2 size={27} aria-hidden="true" />
    );

  const tipoTexto =
    clase === "pdf"
      ? "PDF"
      : clase === "imagen"
        ? "IMAGEN"
        : clase === "enlace"
          ? "ENLACE"
          : "ARCHIVO";

  const titulo = evidencia.titulo || "Evidencia sin título";
  const revision = normalizar(evidencia.estado_revision);
  const estadoClase =
    revision === "validada"
      ? css.mdRevisionValidada
      : revision === "observada"
        ? css.mdRevisionObservada
        : css.mdRevisionPendiente;

  const enlace =
    typeof evidencia.enlace_url === "string" &&
    /^https?:\/\//i.test(evidencia.enlace_url)
      ? evidencia.enlace_url
      : null;

  const puedeVerPDF =
    clase === "pdf" && Boolean(evidencia.archivo_ruta);

  return (
    <article className={css.mdEvidencia}>
      {/* Vista visual de recurso, siguiendo la composición de ProUNI. */}
      <div className={`${css.mdEvidenciaVisual} ${css[`mdVisual${clase}`]}`}>
        {/* El estado visible no se oculta a las tecnologías de asistencia. */}
        <span className={`${css.mdRevisionEstado} ${estadoClase}`}>
          {nombreRevision(evidencia.estado_revision)}
        </span>
        {clase === "enlace" ? (
          <span className={css.mdVistaEnlace} aria-hidden="true">{icono}</span>
        ) : (
          <span className={css.mdVistaHoja} aria-hidden="true">
            <span className={css.mdVistaLineas}>
              <span />
              <span />
              <span />
            </span>
            <span className={css.mdVistaIcono}>{icono}</span>
          </span>
        )}
        <span className={css.mdEvidenciaFormato}>{tipoTexto}</span>
      </div>

      {/* El nombre se presenta en hasta dos líneas; title conserva
          el nombre completo sin depender del visor PDF. */}
      <div className={css.mdEvidenciaCuerpo}>
        <div className={css.mdEvidenciaInformacion}>
          <h4 title={titulo}>{titulo}</h4>
          {evidencia.creado_en && (
            <p>Presentada: {fechaLegible(evidencia.creado_en)}</p>
          )}
          {evidencia.observaciones && (
            <p className={css.mdObservacionBreve}>
              Con observaciones registradas
            </p>
          )}
        </div>
      </div>

      {/* Acciones al pie, siempre con su denominación original. */}
      <div className={css.mdEvidenciaPie}>
        <div
          className={`${css.mdAccionesEvidencia} ${
            !puedeVerPDF && !enlace ? css.mdAccionesSoloRevision : ""
          }`}
        >
          {puedeVerPDF && (
            <button
              type="button"
              className={css.mdEvidenciaAccion}
              onClick={() => alVer(evidencia)}
            >
              <Eye size={14} aria-hidden="true" />
              Ver documento
            </button>
          )}
          {enlace && (
            <a
              className={css.mdEvidenciaAccion}
              href={enlace}
              target="_blank"
              rel="noopener noreferrer"
            >
              <ArrowUpRight size={14} aria-hidden="true" />
              Abrir enlace
            </a>
          )}
          <button
            type="button"
            className={css.mdEvidenciaRevisar}
            onClick={() => alRevisar(evidencia.id)}
            aria-pressed={revisando}
          >
            <FileCheck2 size={14} aria-hidden="true" />
            Revisar evidencia
          </button>
        </div>
      </div>
    </article>
  );
}
function IndicadorAvance({ avances, avance, alSeleccionar }) {
  const [abierto, setAbierto] = useState(false);
  const contenedor = useRef(null);
  const boton = useRef(null);
  const valor = porcentajeValido(avance?.porcentaje_avance);
  const desplegable = avances.length > 1;
  const esUltimo = mismoId(avance?.id, avances[0]?.id);

  useEffect(() => {
    if (!abierto) return;
    function fuera(evento) {
      if (!contenedor.current?.contains(evento.target)) {
        setAbierto(false);
      }
    }
    function teclado(evento) {
      if (evento.key === "Escape") {
        setAbierto(false);
        boton.current?.focus();
      }
    }
    document.addEventListener("pointerdown", fuera);
    document.addEventListener("keydown", teclado);
    return () => {
      document.removeEventListener("pointerdown", fuera);
      document.removeEventListener("keydown", teclado);
    };
  }, [abierto]);

  if (!avance) {
    return <div className={local.sinAvances}>Sin avances registrados</div>;
  }

  const contenido = (
    <>
      <span className={local.lineaAvance}>
        <span>Avance de la actividad</span>
        <strong>{valor == null ? "—" : `${valor}%`}</strong>
        {desplegable &&
          (abierto ? <ChevronUp size={16} /> : <ChevronDown size={16} />)}
      </span>
      {valor != null && (
        <span className={local.barraAvance} aria-hidden="true">
          <span style={{ width: `${valor}%` }} />
        </span>
      )}
    </>
  );

  return (
    <div className={local.indicadorAvance} ref={contenedor}>
      {desplegable ? (
        <button
          ref={boton}
          type="button"
          className={local.botonAvance}
          aria-expanded={abierto}
          aria-controls="ac-historial"
          onClick={() => setAbierto((actual) => !actual)}
        >
          {contenido}
        </button>
      ) : (
        <div className={local.avanceEstatico}>{contenido}</div>
      )}
      <div className={local.fechaAvance}>
        <CalendarDays size={13} aria-hidden="true" />
        <span>{fechaLegible(avance.creado_en, true)}</span>
      </div>
      {!esUltimo && <div className={local.tipoRegistro}>Registro anterior</div>}
      {abierto && desplegable && (
        <div
          id="ac-historial"
          className={local.historialFlotante}
          role="group"
          aria-label="Historial de avances"
        >
          <div className={local.cabeceraHistorial}>
            <strong>Historial de avances</strong>
            <span>{avances.length} registros</span>
          </div>
          <div className={local.listaHistorial}>
            {avances.map((registro, indice) => {
              const elegido = mismoId(avance?.id, registro.id);
              const porcentaje = porcentajeValido(registro.porcentaje_avance);
              return (
                <button
                  key={registro.id}
                  type="button"
                  className={`${local.registroHistorial} ${elegido ? local.registroElegido : ""}`}
                  aria-pressed={elegido}
                  onClick={() => {
                    alSeleccionar(registro.id);
                    setAbierto(false);
                    boton.current?.focus();
                  }}
                >
                  <span>
                    <strong>{fechaLegible(registro.creado_en)}</strong>
                    <small>
                      {indice === 0
                        ? "Último registro"
                        : new Intl.DateTimeFormat("es-PE", {
                            hour: "2-digit",
                            minute: "2-digit",
                            hour12: true,
                            timeZone: "America/Lima",
                          }).format(new Date(registro.creado_en))}
                    </small>
                  </span>
                  <b>{porcentaje == null ? "—" : `${porcentaje}%`}</b>
                  <span className={local.marcaRegistro}>
                    {elegido && <Check size={15} aria-hidden="true" />}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// ==================================================
// DETALLE DE LA META
// ==================================================

function AvatarEstudiante({ estudiante }) {
  const foto = typeof estudiante?.foto === "string" ? estudiante.foto.trim() : "";
  const [fotoFallida, setFotoFallida] = useState(null);
  const iniciales = [estudiante?.nombres, estudiante?.apellidos]
    .map((valor) => Array.from(String(valor ?? "").trim())[0] || "")
    .join("")
    .toLocaleUpperCase("es");
  const mostrarFoto = /^https?:\/\//i.test(foto) && fotoFallida !== foto;

  return (
    <span className={local.avatarEstudiante} aria-hidden="true">
      {mostrarFoto ? (
        <img src={foto} alt="" width={44} height={44}
          referrerPolicy="no-referrer" onError={() => setFotoFallida(foto)} />
      ) : iniciales ? (
        iniciales
      ) : (
        <UserRound size={22} />
      )}
    </span>
  );
}

function Contenido() {
  const consulta = useSeguimientoDetalle();
  const metas = consulta.detalle?.metas ?? [];
  const objetivos = consulta.detalle?.objetivos ?? [];
  const actividades = consulta.detalle?.actividades ?? [];
  const avances = [...(consulta.detalle?.avances_actividades ?? [])].sort((a,b) => new Date(b.creado_en) - new Date(a.creado_en) || Number(b.id)-Number(a.id));
  const evidencias = avances.flatMap(avance => (avance.evidencias ?? []).map(e => prepararEvidencia(e, avance)));
  const estudiante = consulta.detalle?.estudiante;
  const nombreEstudiante = [estudiante?.nombres, estudiante?.apellidos].filter(Boolean).join(" ") || "Estudiante";
  const [registroElegido, setRegistroElegido] = useState(null);
  const [metaAbierta, setMetaAbierta] = useState(false);
  const [estado, setEstado] = useState("todas");
  const [busqueda, setBusqueda] = useState("");
  const [seleccionId, setSeleccionId] = useState(null);
  // Las metas se muestran contraídas hasta que el administrador las abra.
  const [metasAbiertas, setMetasAbiertas] = useState(null);
  const [filtroAplicado, setFiltroAplicado] = useState(false);
  const [reflexionAbierta, setReflexionAbierta] = useState(true);
  const [visor, setVisor] = useState(null);
  const [origenVisor, setOrigenVisor] = useState(null);
  /*
   * Estado independiente por cada ventana.
   * Se conserva al minimizar y al consultar un PDF.
   */
  const [ventanasRevision, setVentanasRevision] = useState([]);
  const [geometrias, setGeometrias] = useState({});
  const abrirRevision = useCallback((id) => {
    const clave = String(id);
    setVentanasRevision((anteriores) => {
      const existente = anteriores.find((ventana) => ventana.id === clave);
      return [
        ...anteriores.filter((ventana) => ventana.id !== clave),
        existente
          ? {
              ...existente,
              minimizada: false,
            }
          : {
              id: clave,
              minimizada: false,
              cambiosPendientes: false,
              guardando: false,
              posicionOrganizada: null,
            },
      ];
    });
  }, []);
  const activarRevision = useCallback((id) => {
    const clave = String(id);
    setVentanasRevision((anteriores) => {
      const existente = anteriores.find((ventana) => ventana.id === clave);
      if (
        !existente ||
        existente.minimizada ||
        anteriores.at(-1)?.id === clave
      ) {
        return anteriores;
      }
      return [
        ...anteriores.filter((ventana) => ventana.id !== clave),
        existente,
      ];
    });
  }, []);
  const minimizarRevision = useCallback((id) => {
    const clave = String(id);
    setVentanasRevision((anteriores) =>
      anteriores.map((ventana) =>
        ventana.id === clave ? { ...ventana, minimizada: true } : ventana,
      ),
    );
  }, []);
  const cerrarRevision = useCallback((id) => {
    const clave = String(id);
    setVentanasRevision((anteriores) =>
      anteriores.filter((ventana) => ventana.id !== clave),
    );
    setGeometrias((anteriores) => {
      if (!(clave in anteriores)) {
        return anteriores;
      }
      const siguiente = { ...anteriores };
      delete siguiente[clave];
      return siguiente;
    });
  }, []);
  const registrarEstadoVentana = useCallback(
    (recibido) => {
      const clave = String(recibido.evidenciaId);
      setVentanasRevision((anteriores) => {
        let cambio = false;
        const siguientes = anteriores.map((ventana) => {
          if (ventana.id !== clave) {
            return ventana;
          }
          const nuevo = {
            cambiosPendientes: Boolean(recibido.cambiosPendientes),
            guardando: Boolean(recibido.guardando),
            estadoRevision: recibido.estadoRevision || "sin_revisar",
          };
          if (
            ventana.cambiosPendientes === nuevo.cambiosPendientes &&
            ventana.guardando === nuevo.guardando &&
            ventana.estadoRevision === nuevo.estadoRevision
          ) {
            return ventana;
          }
          cambio = true;
          return {
            ...ventana,
            ...nuevo,
          };
        });
        return cambio ? siguientes : anteriores;
      });
    },
    [],
  );
  const registrarGeometria = useCallback(
    (id, dimensiones) => {
      const clave = String(id);
      const ancho = Math.round(dimensiones.ancho);
      const alto = Math.round(dimensiones.alto);
      if (
        !Number.isFinite(ancho) ||
        !Number.isFinite(alto) ||
        ancho <= 0 ||
        alto <= 0
      ) {
        return;
      }
      setGeometrias((anteriores) => {
        if (
          anteriores[clave]?.ancho === ancho &&
          anteriores[clave]?.alto === alto
        ) {
          return anteriores;
        }
        return {
          ...anteriores,
          [clave]: { ancho, alto },
        };
      });
    },
    [],
  );
  const organizarAbiertas = useCallback(() => {
    const abiertas =
      ventanasRevision.filter((ventana) => !ventana.minimizada);
    if (!abiertas.length) {
      return;
    }
    const posiciones = distribuirVentanas(abiertas, geometrias);
    setVentanasRevision((anteriores) =>
      anteriores.map((ventana) => {
        const posicion = posiciones.get(ventana.id);
        if (!posicion) {
          return ventana;
        }
        return {
          ...ventana,
          posicionOrganizada: {
            x: posicion.x,
            y: posicion.y,
          },
        };
      }),
    );
  }, [ventanasRevision, geometrias]);
  const abrirVisor = useCallback(
    (evidencia, idOrigen = null) => {
      setOrigenVisor(idOrigen == null ? null : String(idOrigen));
      setVisor(evidencia);
    },
    [],
  );
  const cerrarVisor = useCallback(() => {
    const origen = origenVisor;
    setVisor(null);
    setOrigenVisor(null);
    if (origen) {
      activarRevision(origen);
    }
  }, [origenVisor, activarRevision]);
  const ventanaActivaId =
    [...ventanasRevision]
      .reverse()
      .find((ventana) => !ventana.minimizada)?.id ?? null;
  const cantidadAbiertas =
    ventanasRevision.filter((ventana) => !ventana.minimizada).length;
  /*
   * Metas, objetivos y actividades.
   * Se conserva el sistema de filtros existente.
   */
  const grupos = metas.map((meta) => ({
    meta,
    objetivo: objetivos.find(
      (objetivo) =>
        meta.objetivo_id != null &&
        String(objetivo.id) === String(meta.objetivo_id),
    ),
    actividades: actividades.filter(
      (actividad) => String(actividad.meta_id) === String(meta.id),
    ),
  }));
  const termino = normalizar(busqueda);
  const gruposVisibles = grupos
    .map((grupo) => {
      const coincideMeta = normalizar(grupo.meta.titulo).includes(termino);
      const visibles = grupo.actividades.filter(
        (actividad) =>
          (estado === "todas" ||
            (estado === "completadas"
              ? esCompletada(actividad)
              : !esCompletada(actividad))) &&
          (coincideMeta || normalizar(actividad.titulo).includes(termino)),
      );
      return { ...grupo, visibles, coincideMeta };
    })
    .filter((grupo) => {
      // Las metas sin actividades son visibles solo en «Todas».
      if (estado === "todas" && grupo.actividades.length === 0) {
        return !termino || grupo.coincideMeta;
      }
      return grupo.visibles.length > 0;
    });
  const actividadesVisibles =
    gruposVisibles.flatMap((grupo) => grupo.visibles);
  const seleccionada =
    actividadesVisibles.find(
      (actividad) => String(actividad.id) === seleccionId,
    ) ??
    (filtroAplicado
      ? null
      : (actividadesVisibles.find((actividad) =>
          evidencias.some(
            (evidencia) =>
              String(evidencia.actividad_id) === String(actividad.id),
          ),
        ) ??
        actividadesVisibles[0] ??
        null));
  const metaSeleccionada = seleccionada
    ? grupos.find(
        (grupo) => String(grupo.meta.id) === String(seleccionada.meta_id),
      )
    : null;
  const avancesSeleccionados = avances.filter(a => mismoId(a.actividad_id, seleccionada?.id));
  const avance = avancesSeleccionados.find(a => mismoId(a.id, registroElegido)) ?? avancesSeleccionados[0] ?? null;
  const evidenciasSeleccionadas = avance ? (avance.evidencias ?? []).map(e => prepararEvidencia(e, avance)) : [];
  const completadas = actividades.filter(esCompletada).length;
  const tieneFiltros = Boolean(termino) || estado !== "todas";
  const sinActividadesRegistradas = actividades.length === 0;
  const sinResultadosFiltrados = actividadesVisibles.length === 0;
  const tituloDetalleVacio = sinActividadesRegistradas
    ? "Aún no hay actividades registradas"
    : !sinResultadosFiltrados
      ? "Selecciona una actividad"
      : termino
        ? "No se encontraron actividades"
        : estado === "completadas"
          ? "No hay actividades realizadas"
          : estado === "pendientes"
            ? "No hay actividades por realizar"
            : "No hay actividades disponibles";
  const descripcionDetalleVacio = sinActividadesRegistradas
    ? "Cuando el estudiante registre actividades, podrás consultarlas aquí."
    : !sinResultadosFiltrados
      ? "Abre una meta y selecciona la actividad que deseas consultar."
      : termino
        ? "No hay actividades que coincidan con la búsqueda."
        : estado === "todas"
          ? "Todavía no hay actividades disponibles para consultar."
          : "Prueba con otro estado para consultar las actividades disponibles.";
  /*
   * Actualización local tras el guardado.
   * La lógica original del formulario no cambia.
   */
  function actualizarRevision(id, cambios) {
    if (cambios.origen && cambios.origen !== ORIGEN) return;
    consulta.setDetalle(actual => actual ? {
      ...actual,
      avances_actividades: (actual.avances_actividades ?? []).map(a => ({
        ...a, evidencias: (a.evidencias ?? []).map(e => mismoId(e.id,id) ? {...e,...cambios} : e)
      }))
    } : actual);
  }
  function cambiarBusqueda(nuevo) {
    setBusqueda(nuevo);
    // Mantener la actividad consultada cuando todavía coincide con la búsqueda.
    setSeleccionId(
      (actual) => actual ?? (seleccionada ? String(seleccionada.id) : null),
    );
    setMetasAbiertas(null);
    setFiltroAplicado(Boolean(nuevo.trim()) || estado !== "todas");
  }
  function cambiarEstado(nuevo) {
    if (nuevo === estado) return;
    // Si la actividad actual pertenece al nuevo filtro, sigue visible a la derecha.
    setSeleccionId(
      (actual) => actual ?? (seleccionada ? String(seleccionada.id) : null),
    );
    setEstado(nuevo);
    // Contrae las metas; las ventanas de evidencias no se modifican.
    setMetasAbiertas(null);
    setFiltroAplicado(true);
  }
  function limpiar() {
    setBusqueda("");
    setEstado("todas");
    setSeleccionId(null);
    setMetasAbiertas(null);
    setFiltroAplicado(false);
  }
  function elegirActividad(id) {
    setSeleccionId(String(id));
    setRegistroElegido(null);
    setMetaAbierta(false);
    setReflexionAbierta(true);
  }
  const ventanasMinimizadas = ventanasRevision
    .filter((ventana) => ventana.minimizada)
    .map((ventana) => {
      const evidencia = evidencias.find(
        (item) => String(item.id) === ventana.id,
      );
      if (!evidencia) {
        return null;
      }
      const actividad = actividades.find(
        (item) => String(item.id) === String(evidencia.actividad_id),
      );
      return {
        id: ventana.id,
        titulo: evidencia.titulo || "Evidencia sin título",
        actividad: actividad?.titulo || "Actividad",
        estadoRevision:
          evidencia.estado_revision || ventana.estadoRevision || "sin_revisar",
        cambiosPendientes: Boolean(ventana.cambiosPendientes),
        guardando: Boolean(ventana.guardando),
      };
    })
    .filter(Boolean);
  return (
    <SeguimientoBase
      seccion="actividades"
      consulta={consulta}
      proteccionCambio={{
        cambiosPendientes: ventanasRevision.some(
          (ventana) => ventana.cambiosPendientes,
        ),
        guardando: ventanasRevision.some(
          (ventana) => ventana.guardando,
        ),
      }}
    >
      {/* Cabecera institucional */}
      <div
        className={[css.mdCabecera, identidad.identidad, tipografiaBrujula]
          .filter(Boolean)
          .join(" ")}
      >
        <div>
          <h2>Actividades y avances</h2>
          <p>
            Explora las actividades del estudiante y las evidencias que ha
            presentado.
          </p>
        </div>
        <div className={css.mdCifras} aria-label="Resumen de actividades">
          <div>
            <strong>{actividades.length}</strong>
            <span>Actividades registradas</span>
          </div>
          <div>
            <strong>{completadas}</strong>
            <span>Actividades realizadas</span>
          </div>
          <div>
            <strong>{actividades.length - completadas}</strong>
            <span>Actividades por realizar</span>
          </div>
        </div>
      </div>
      {/* Navegador y detalle */}
      <div
        className={[css.mdEspacio, identidad.identidad, tipografiaBrujula]
          .filter(Boolean)
          .join(" ")}
      >
        <aside className={css.mdNavegador} aria-label="Metas y actividades">
          <div className={css.mdNavegadorCabecera}>
            <h3>Metas y actividades</h3>
            <p>Selecciona una actividad para consultar sus detalles.</p>
          </div>
          <div className={css.mdHerramientas}>
            <label
              className={`${css.acBusqueda} ${
                busqueda ? css.acBusquedaConValor : ""
              }`}
            >
              <Search size={17} aria-hidden="true" />
              <input
                type="search"
                aria-label="Buscar meta o actividad"
                value={busqueda}
                onChange={(evento) => cambiarBusqueda(evento.target.value)}
                placeholder=" "
              />
              <span className={css.acEtiquetaFlotante}>
                Buscar meta o actividad
              </span>
            </label>
            <div className={css.mdControlEstado}>
              <span className={css.mdControlEstadoTitulo}>
                Estado de las actividades
              </span>
              <div
                className={css.mdSegmentosEstado}
                role="group"
                aria-label="Estado de las actividades"
              >
                {[
                  { valor: "todas", texto: "Todas" },
                  { valor: "completadas", texto: "Realizadas" },
                  { valor: "pendientes", texto: "Por realizar" },
                ].map((opcion) => (
                  <button
                    key={opcion.valor}
                    type="button"
                    className={`${css.mdSegmentoEstado} ${
                      estado === opcion.valor
                        ? css.mdSegmentoEstadoActivo
                        : ""
                    }`}
                    onClick={() => cambiarEstado(opcion.valor)}
                    aria-pressed={estado === opcion.valor}
                  >
                    <span>{opcion.texto}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className={css.mdListaMetas}>
            {gruposVisibles.length === 0 ? (
              <div className={css.mdVacioNavegador}>
                <ClipboardList size={20} aria-hidden="true" />
                <p>
                  {termino
                    ? "No se encontraron metas ni actividades con esa búsqueda."
                    : estado === "completadas"
                      ? "No hay actividades realizadas."
                      : estado === "pendientes"
                        ? "No hay actividades por realizar."
                        : "No se han registrado metas."}
                </p>
                {tieneFiltros && (
                  <button type="button" onClick={limpiar}>
                    Limpiar filtros
                  </button>
                )}
              </div>
            ) : (
              gruposVisibles.map((grupo) => {
                const id = String(grupo.meta.id);
                const abiertas = metasAbiertas ?? (seleccionada ? [String(seleccionada.meta_id)] : []);
                const abierto = abiertas.includes(id);
                return (
                  <section key={id} className={css.mdGrupoMeta}>
                    <button
                      type="button"
                      className={css.mdMetaBoton}
                      aria-expanded={abierto}
                      aria-controls={`md-grupo-${id}`}
                      onClick={() =>
                        setMetasAbiertas((prev) =>
                          abierto
                            ? (prev ?? abiertas).filter((actual) => actual !== id)
                            : [...(prev ?? abiertas), id],
                        )
                      }
                    >
                      <span className={css.mdMetaTexto}>
                        <span className={css.mdMetaTipo}>
                          <Flag size={12} aria-hidden="true" />
                          Meta {String(metas.findIndex(m => mismoId(m.id, grupo.meta.id))+1).padStart(2,"0")}
                        </span>
                        <span className={css.mdMetaTitulo}>
                          {grupo.meta.titulo || "Meta sin título"}
                        </span>
                      </span>
                      <span className={css.mdMetaCantidad}>
                        {grupo.visibles.length}{" "}
                        {grupo.visibles.length === 1
                          ? "actividad"
                          : "actividades"}
                      </span>
                      {abierto ? (
                        <ChevronDown size={16} />
                      ) : (
                        <ChevronRight size={16} />
                      )}
                    </button>
                    {abierto && (
                      <div
                        id={`md-grupo-${id}`}
                        className={css.mdGrupoInterior}
                      >
                        {grupo.actividades.length === 0 ? (
                          <p className={css.mdSinActividad}>
                            Sin actividades registradas
                          </p>
                        ) : (
                          grupo.visibles.map((actividad) => {
                            const seleccion =
                              String(seleccionada?.id) ===
                              String(actividad.id);
                            const cantidad = evidencias.filter(
                              (evidencia) =>
                                String(evidencia.actividad_id) ===
                                String(actividad.id),
                            ).length;
                            return (
                              <button
                                type="button"
                                key={actividad.id}
                                className={`${css.mdActividadBoton} ${
                                  seleccion ? css.mdActividadElegida : ""
                                }`}
                                aria-pressed={seleccion}
                                onClick={() => elegirActividad(actividad.id)}
                              >
                                {esCompletada(actividad) ? (
                                  <CheckCircle2
                                    size={17}
                                    className={css.mdActividadCompletada}
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <Circle
                                    size={17}
                                    className={css.mdActividadPendiente}
                                    aria-hidden="true"
                                  />
                                )}
                                <span className={css.mdActividadTexto}>
                                  <strong>
                                    {actividad.titulo || "Actividad sin título"}
                                  </strong>
                                  <small>
                                    <span className={css.mdActividadTipo}>
                                      Actividad
                                    </span>
                                    {" · "}
                                    {esCompletada(actividad)
                                      ? "Realizada"
                                      : actividad.estado === "en_proceso" ? "En proceso" : "Por realizar"}
                                  </small>
                                </span>
                                {cantidad > 0 && (
                                  <span
                                    className={css.mdAdjuntos}
                                    aria-label={`${cantidad} evidencias`}
                                  >
                                    <Paperclip size={13} />
                                    {cantidad}
                                  </span>
                                )}
                              </button>
                            );
                          })
                        )}
                      </div>
                    )}
                  </section>
                );
              })
            )}
          </div>
        </aside>
        {/* Detalle de la actividad */}
        <section
          className={css.mdDetalle}
          aria-label="Detalle de actividad seleccionada"
        >
          {seleccionada ? (
            <>
              <div className={`${css.mdActividadEncabezado} ${local.encabezadoMeta}`}>
                <div className={css.mdActividadTitulos}>
                  <span className={css.mdSobretitulo}>
                    Actividad seleccionada
                  </span>
                  <h3>{seleccionada.titulo || "Actividad sin título"}</h3>

                </div>
                <span
                  className={
                    esCompletada(seleccionada)
                      ? css.mdEstadoCompletada
                      : css.mdEstadoOtro
                  }
                >
                  {esCompletada(seleccionada)
                    ? "Actividad realizada"
                    : seleccionada.estado === "en_proceso" ? "En proceso" : "Actividad por realizar"}
                </span>
              </div>
              <div className={local.referenciaObjetivo}>
                <div className={local.filaEncabezado}>
                  {metaSeleccionada && <button type="button" className={local.botonObjetivo} aria-expanded={metaAbierta} aria-controls="ac-meta-completa" onClick={() => setMetaAbierta(v => !v)}><Flag size={14}/> Meta {String(metas.findIndex(m => mismoId(m.id,metaSeleccionada.meta.id))+1).padStart(2,"0")} {metaAbierta ? <ChevronUp size={14}/> : <ChevronDown size={14}/>}</button>}
                  <IndicadorAvance key={seleccionada.id} avances={avancesSeleccionados} avance={avance} alSeleccionar={setRegistroElegido}/>
                </div>
                {metaAbierta && metaSeleccionada && <div id="ac-meta-completa" className={local.objetivoCompleto}><p>{metaSeleccionada.meta.titulo}</p>{metaSeleccionada.meta.descripcion && <p>{metaSeleccionada.meta.descripcion}</p>}</div>}
              </div>
              {(seleccionada.fecha_prevista || seleccionada.completada_en) && (
                <div className={css.mdFechas}>
                  {seleccionada.fecha_prevista && (
                    <span>
                      <CalendarDays size={15} />
                      Prevista: {fechaLegible(seleccionada.fecha_prevista)}
                    </span>
                  )}
                  {seleccionada.completada_en && (
                    <span>
                      <CheckCircle2 size={15} />
                      Realizada: {fechaLegible(seleccionada.completada_en)}
                    </span>
                  )}
                </div>
              )}
              {seleccionada.descripcion && (
                <div className={css.mdSeccion}>
                  <h4>Descripción de la actividad</h4>
                  <p className={css.mdParrafo}>{seleccionada.descripcion}</p>
                </div>
              )}
              {avance && (
          <div className={css.mdSeccion}>
            <button
              type="button"
              className={local.botonDescripcion}
              aria-expanded={reflexionAbierta}
              aria-controls="ac-descripcion-avance"
              onClick={() => setReflexionAbierta((actual) => !actual)}
            >
              <span className={local.tituloDescripcion}>
                <span className={local.iconoDescripcion}>
                  <MessageSquareText size={19} aria-hidden="true" />
                </span>
                Descripción del avance de la actividad
              </span>

              {reflexionAbierta ? (
                <ChevronDown size={18} />
              ) : (
                <ChevronRight size={18} />
              )}
            </button>

            {reflexionAbierta && (
              <div id="ac-descripcion-avance" className={local.registroEstudiante}>
                <div className={local.autorRegistro}>
                  <AvatarEstudiante estudiante={estudiante} />
                  <div className={local.datosAutor}>
                    <strong>{nombreEstudiante}</strong>
                    <span>{fechaLegible(avance.creado_en, true)}</span>
                  </div>
                </div>
                <p className={local.textoRegistro}>
                  {avance.comentario?.trim() ? avance.comentario : "No se ha registrado una descripción."}
                </p>
              </div>
            )}
          </div>

              )}
              <div className={css.mdSeccion}>
                <div className={css.mdEvidenciasCabecera}>
                  <div>
                    <h4>Evidencias presentadas</h4>
                    <p>
                      {evidenciasSeleccionadas.length}{" "}
                      {evidenciasSeleccionadas.length === 1
                        ? "evidencia asociada"
                        : "evidencias asociadas"}{" "}
                      a este avance
                    </p>
                  </div>
                  {cantidadAbiertas > 1 && (
                    <button
                      type="button"
                      className={css.mdOrganizarVentanas}
                      onClick={organizarAbiertas}
                      title="Organizar ventanas abiertas"
                      aria-label="Organizar ventanas abiertas"
                    >
                      <LayoutGrid size={15} aria-hidden="true" />
                      Organizar ventanas
                    </button>
                  )}
                </div>
                {evidenciasSeleccionadas.length ? (
                  <div className={css.mdGaleriaEvidencias}>
                    {evidenciasSeleccionadas.map((evidencia) => (
                      <TarjetaEvidencia
                        key={evidencia.id}
                        evidencia={evidencia}
                        alVer={(item) => abrirVisor(item)}
                        revisando={ventanasRevision.some(
                          (ventana) => ventana.id === String(evidencia.id),
                        )}
                        alRevisar={abrirRevision}
                      />
                    ))}
                  </div>
                ) : (
                  <div className={css.mdSinEvidencias}>
                    <Paperclip size={21} aria-hidden="true" />
                    <p>
                      {avance ? "El estudiante no ha presentado evidencias para este avance." : "No hay avances registrados para esta actividad."}
                    </p>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className={css.mdDetalleVacio} role="status">
              <ClipboardList size={28} aria-hidden="true" />
              <h3>{tituloDetalleVacio}</h3>
              <p>{descripcionDetalleVacio}</p>
            </div>
          )}
        </section>
      </div>
      {/* Ventanas flotantes independientes */}
      {ventanasRevision.map((ventana, indice) => {
        const evidencia = evidencias.find(
          (item) => String(item.id) === ventana.id,
        );
        if (!evidencia) {
          return null;
        }
        const actividad = actividades.find(
          (item) =>
            String(item.id) === String(evidencia.actividad_id),
        );
        return (
          <PanelRevisionEvidencia
            key={ventana.id}
            evidencia={evidencia}
            actividad={actividad}
            alGuardar={actualizarRevision}
            onVerDocumento={(item) => abrirVisor(item, ventana.id)}
            visorAbierto={Boolean(visor)}
            onCerrar={() => cerrarRevision(ventana.id)}
            onMinimizar={() => minimizarRevision(ventana.id)}
            onActivar={() => activarRevision(ventana.id)}
            onEstadoVentana={registrarEstadoVentana}
            onGeometriaVentana={(dimensiones) =>
              registrarGeometria(ventana.id, dimensiones)
            }
            posicionOrganizada={ventana.posicionOrganizada}
            minimizada={ventana.minimizada}
            activa={ventanaActivaId === ventana.id}
            orden={indice}
          />
        );
      })}
      {/* Organizador de ventanas minimizadas */}
      {!visor && (
        <OrganizadorEvidencias
          ventanas={ventanasMinimizadas}
          onRestaurar={abrirRevision}
        />
      )}
      {/* Visor de documentos PDF */}
      {visor && (
        <ModalEvidencia
          evidencia={visor}
          onCerrar={cerrarVisor}
        />
      )}
    </SeguimientoBase>
  );
}
// Reinicia los estados de Actividades al cambiar de expediente.
function ContenidoPorEstudiante() {
  const estudianteId =
    useSearchParams().get("estudianteId") ?? "";
  return <Contenido key={estudianteId} />;
}
export default function ActividadesPage() {
  return (
    <Suspense fallback={null}>
      <ContenidoPorEstudiante />
    </Suspense>
  );
}
