"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";

import { useSearchParams } from "next/navigation";

import {
  ArrowUpRight,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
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
  Target,
  UserRound,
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

// ==================================================
// UTILIDADES
// ==================================================

const ORIGEN = "avance_meta";

const normalizar = (valor) =>
  String(valor ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("es")
    .trim();

const mismoId = (a, b) => a != null && b != null && String(a) === String(b);

const claveEvidencia = (id) => `${ORIGEN}-${id}`;

const esCumplida = (meta) => normalizar(meta.estado) === "cumplida";

const numeroObjetivo = (indice) => String(indice + 1).padStart(2, "0");

const DIMENSIONES = {
  desarrollo_profesional: "Desarrollo profesional",
  desarrollo_personal: "Desarrollo personal",
  desarrollo_ciudadano: "Desarrollo ciudadano",
  desarrollo_economico_laboral: "Desarrollo económico y laboral",
  especializacion_posgrado: "Especialización y posgrado",
  internacionalizacion: "Internacionalización",
};

function nombreDimension(valor) {
  return DIMENSIONES[valor] || "Dimensión no definida";
}

function nombreEstado(meta) {
  if (esCumplida(meta)) return "Meta cumplida";
  if (meta.estado === "archivada") return "Meta archivada";
  return "Meta activa";
}

function periodoLegible(valor) {
  if (!valor) return null;

  const fecha = new Date(`${String(valor).slice(0, 10)}T12:00:00-05:00`);

  if (Number.isNaN(fecha.getTime())) return null;

  const texto = new Intl.DateTimeFormat("es-PE", {
    month: "long",
    year: "numeric",
    timeZone: "America/Lima",
  }).format(fecha);

  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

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
    meta_id: avance.meta_id,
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

  const nombre = normalizar(evidencia.archivo_nombre || evidencia.titulo);

  const ruta = normalizar(evidencia.archivo_ruta);

  if (evidencia.enlace_url || tipo.includes("enlace")) {
    return "enlace";
  }

  if (
    /\.(jpe?g|png|webp|gif)$/i.test(ruta) ||
    /\.(jpe?g|png|webp|gif)$/i.test(nombre)
  ) {
    return "imagen";
  }

  if (/\.pdf$/i.test(ruta) || /\.pdf$/i.test(nombre) || tipo.includes("pdf")) {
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

// ==================================================
// DISTRIBUCIÓN DE VENTANAS
// ==================================================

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
        x: Math.max(margen, ancho - elemento.ancho - margen - nivel * 32),
        y: Math.max(
          margen,
          Math.min(alto - elemento.alto - margen, margen + nivel * 26),
        ),
      });
    }
  }

  return posiciones;
}

// ==================================================
// TARJETA DE EVIDENCIA
// ==================================================

function TarjetaEvidencia({ evidencia, alVer, alRevisar, revisando }) {
  const clase = claseEvidencia(evidencia);

  const Icono =
    clase === "pdf"
      ? FileText
      : clase === "imagen"
        ? FileImage
        : clase === "enlace"
          ? Link2
          : FileType2;

  const tipoTexto = {
    pdf: "PDF",
    imagen: "IMAGEN",
    enlace: "ENLACE",
    archivo: "ARCHIVO",
  }[clase];

  const icono = (
    <Icono size={clase === "enlace" ? 32 : 27} aria-hidden="true" />
  );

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

  const puedeVerPDF = clase === "pdf" && Boolean(evidencia.archivo_ruta);

  return (
    <article className={css.mdEvidencia}>
      <div className={`${css.mdEvidenciaVisual} ${css[`mdVisual${clase}`]}`}>
        <span className={`${css.mdRevisionEstado} ${estadoClase}`}>
          {nombreRevision(evidencia.estado_revision)}
        </span>

        {clase === "enlace" ? (
          <span className={css.mdVistaEnlace} aria-hidden="true">
            {icono}
          </span>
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
            onClick={() => alRevisar(claveEvidencia(evidencia.id))}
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

// ==================================================
// INDICADOR HORIZONTAL E HISTORIAL FLOTANTE
// ==================================================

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
        <span>Avance de la meta</span>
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
          aria-controls="om-historial"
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
          id="om-historial"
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

function DetalleMeta({
  estudiante,
  meta,
  grupo,
  avances,
  ventanasRevision,
  cantidadAbiertas,
  abrirRevision,
  abrirVisor,
  organizarAbiertas,
}) {
  const [avanceId, setAvanceId] = useState(null);

  const [objetivoAbierto, setObjetivoAbierto] = useState(false);

  const [descripcionAbierta, setDescripcionAbierta] = useState(true);
  const nombreEstudiante = [estudiante?.nombres, estudiante?.apellidos]
    .map((valor) => String(valor ?? "").trim())
    .filter(Boolean)
    .join(" ") || "Estudiante";

  const avance =
    avances.find((item) => mismoId(item.id, avanceId)) ?? avances[0] ?? null;

  const evidencias = avance
    ? (avance.evidencias ?? []).map((item) => prepararEvidencia(item, avance))
    : [];

  return (
    <>
      <div className={`${css.mdActividadEncabezado} ${local.encabezadoMeta}`}>
        <div className={css.mdActividadTitulos}>
          <span className={css.mdSobretitulo}>Meta seleccionada</span>

          <h3>{meta.titulo || "Meta sin título"}</h3>

          <p>{nombreDimension(meta.dimension)}</p>
        </div>

        <span
          className={
            esCumplida(meta) ? css.mdEstadoCompletada : css.mdEstadoOtro
          }
        >
          {nombreEstado(meta)}
        </span>
      </div>

      <div className={local.referenciaObjetivo}>
        <div className={local.filaEncabezado}>
          {grupo && (
            <button
              type="button"
              className={local.botonObjetivo}
              aria-expanded={objetivoAbierto}
              aria-controls="om-objetivo-vinculado"
              onClick={() => setObjetivoAbierto((actual) => !actual)}
            >
              <Target size={15} aria-hidden="true" />

              <span>Objetivo {numeroObjetivo(grupo.indice)}</span>

              {objetivoAbierto ? (
                <ChevronUp size={15} />
              ) : (
                <ChevronDown size={15} />
              )}
            </button>
          )}
          <IndicadorAvance
            avances={avances}
            avance={avance}
            alSeleccionar={(id) => {
              setAvanceId(id);
              setDescripcionAbierta(true);
            }}
          />
        </div>
        {grupo && (
          <>
            {objetivoAbierto && (
              <div
                id="om-objetivo-vinculado"
                className={local.objetivoCompleto}
              >
                <p className={local.tituloObjetivo}>{grupo.objetivo.titulo || "Objetivo sin título"}</p>

                {grupo.objetivo.descripcion && (
                  <p>{grupo.objetivo.descripcion}</p>
                )}

                {(periodoLegible(grupo.objetivo.fecha_prevista) ||
                  ["corto", "mediano", "largo"].includes(grupo.objetivo.horizonte)) && (
                  <small className={local.datosObjetivo}>
                    {periodoLegible(grupo.objetivo.fecha_prevista) && (
                      <span><CalendarDays size={13} aria-hidden="true" />{periodoLegible(grupo.objetivo.fecha_prevista)}</span>
                    )}
                    {["corto", "mediano", "largo"].includes(grupo.objetivo.horizonte) && (
                      <span>{grupo.objetivo.horizonte.charAt(0).toUpperCase() + grupo.objetivo.horizonte.slice(1)} plazo</span>
                    )}
                  </small>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {meta.fecha_prevista && (
        <div className={css.mdFechas}>
          <span>
            <CalendarDays size={15} />
            Prevista: {fechaLegible(meta.fecha_prevista)}
          </span>
        </div>
      )}

      {meta.descripcion && (
        <div className={css.mdSeccion}>
          <h4>Descripción de la meta</h4>

          <p className={css.mdParrafo}>{meta.descripcion}</p>
        </div>
      )}

      {avance && (
        <>
          <div className={css.mdSeccion}>
            <button
              type="button"
              className={local.botonDescripcion}
              aria-expanded={descripcionAbierta}
              aria-controls="om-descripcion-avance"
              onClick={() => setDescripcionAbierta((actual) => !actual)}
            >
              <span className={local.tituloDescripcion}>
                <span className={local.iconoDescripcion}>
                  <MessageSquareText size={19} aria-hidden="true" />
                </span>
                Descripción del avance de la meta
              </span>

              {descripcionAbierta ? (
                <ChevronDown size={18} />
              ) : (
                <ChevronRight size={18} />
              )}
            </button>

            {descripcionAbierta && (
              <div id="om-descripcion-avance" className={local.registroEstudiante}>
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

          <div className={css.mdSeccion}>
            <div className={css.mdEvidenciasCabecera}>
              <div>
                <h4>Evidencias presentadas</h4>

                <p>
                  {evidencias.length}{" "}
                  {evidencias.length === 1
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
                >
                  <LayoutGrid size={15} aria-hidden="true" />
                  Organizar ventanas
                </button>
              )}
            </div>

            {evidencias.length > 0 ? (
              <div className={css.mdGaleriaEvidencias}>
                {evidencias.map((evidencia) => (
                  <TarjetaEvidencia
                    key={claveEvidencia(evidencia.id)}
                    evidencia={evidencia}
                    alVer={abrirVisor}
                    alRevisar={abrirRevision}
                    revisando={ventanasRevision.some(
                      (ventana) => ventana.id === claveEvidencia(evidencia.id),
                    )}
                  />
                ))}
              </div>
            ) : (
              <div className={css.mdSinEvidencias}>
                <Paperclip size={21} aria-hidden="true" />

                <p>
                  El estudiante no ha presentado evidencias para este avance.
                </p>
              </div>
            )}
          </div>
        </>
      )}
    </>
  );
}

// ==================================================
// CONTENIDO PRINCIPAL
// ==================================================

function Contenido() {
  const consulta = useSeguimientoDetalle();

  const objetivos = consulta.detalle?.objetivos ?? [];
  const metas = consulta.detalle?.metas ?? [];

  const avances = [...(consulta.detalle?.avances_metas ?? [])].sort(
    (a, b) =>
      new Date(b.creado_en).getTime() - new Date(a.creado_en).getTime() ||
      Number(b.id) - Number(a.id),
  );

  const evidencias = avances.flatMap((avance) =>
    (avance.evidencias ?? []).map((evidencia) =>
      prepararEvidencia(evidencia, avance),
    ),
  );

  const [busqueda, setBusqueda] = useState("");

  const [seleccionId, setSeleccionId] = useState(null);

  const [objetivosAbiertos, setObjetivosAbiertos] = useState(null);

  const [visor, setVisor] = useState(null);

  const [origenVisor, setOrigenVisor] = useState(null);

  const [ventanasRevision, setVentanasRevision] = useState([]);

  const [geometrias, setGeometrias] = useState({});

  // ==================================================
  // OBJETIVOS Y METAS
  // ==================================================

  const grupos = objetivos.map((objetivo, indice) => ({
    objetivo,
    indice,
    metas: metas.filter((meta) => mismoId(meta.objetivo_id, objetivo.id)),
  }));

  const primerGrupo = grupos.find((grupo) => grupo.metas.length > 0);

  const abiertos =
    objetivosAbiertos ?? (primerGrupo ? [String(primerGrupo.objetivo.id)] : []);

  const seleccionada =
    metas.find((meta) => mismoId(meta.id, seleccionId)) ??
    primerGrupo?.metas[0] ??
    null;

  const grupoSeleccionado = seleccionada
    ? grupos.find((grupo) =>
        mismoId(grupo.objetivo.id, seleccionada.objetivo_id),
      )
    : null;

  const avancesSeleccionados = seleccionada
    ? avances.filter((avance) => mismoId(avance.meta_id, seleccionada.id))
    : [];

  const termino = normalizar(busqueda);

  const gruposVisibles = grupos
    .map((grupo) => {
      const coincideObjetivo = normalizar(grupo.objetivo.titulo).includes(
        termino,
      );

      const visibles = grupo.metas.filter(
        (meta) => coincideObjetivo || normalizar(meta.titulo).includes(termino),
      );

      return {
        ...grupo,
        visibles,
        coincideObjetivo,
      };
    })
    .filter(
      (grupo) =>
        !termino || grupo.coincideObjetivo || grupo.visibles.length > 0,
    );

  const cumplidas = metas.filter(esCumplida).length;

  function cambiarBusqueda(valor) {
    setBusqueda(valor);
    setObjetivosAbiertos(null);
  }

  function alternarObjetivo(id) {
    const clave = String(id);

    setObjetivosAbiertos(
      abiertos.includes(clave)
        ? abiertos.filter((item) => item !== clave)
        : [...abiertos, clave],
    );
  }

  // ==================================================
  // VENTANAS DE REVISIÓN
  // ==================================================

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
      if (!(clave in anteriores)) return anteriores;

      const siguiente = { ...anteriores };

      delete siguiente[clave];

      return siguiente;
    });
  }, []);

  const registrarEstadoVentana = useCallback((recibido) => {
    const clave =
      recibido.identidadEvidencia || claveEvidencia(recibido.evidenciaId);

    setVentanasRevision((anteriores) => {
      let cambio = false;

      const siguientes = anteriores.map((ventana) => {
        if (ventana.id !== clave) return ventana;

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
  }, []);

  const registrarGeometria = useCallback((id, dimensiones) => {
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
  }, []);

  const organizarAbiertas = useCallback(() => {
    const abiertas = ventanasRevision.filter((ventana) => !ventana.minimizada);

    if (!abiertas.length) return;

    const posiciones = distribuirVentanas(abiertas, geometrias);

    setVentanasRevision((anteriores) =>
      anteriores.map((ventana) => {
        const posicion = posiciones.get(ventana.id);

        if (!posicion) return ventana;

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

  const abrirVisor = useCallback((evidencia, idOrigen = null) => {
    setOrigenVisor(idOrigen == null ? null : String(idOrigen));

    setVisor(evidencia);
  }, []);

  const cerrarVisor = useCallback(() => {
    const origen = origenVisor;

    setVisor(null);
    setOrigenVisor(null);

    if (origen) activarRevision(origen);
  }, [origenVisor, activarRevision]);

  const ventanaActivaId =
    [...ventanasRevision].reverse().find((ventana) => !ventana.minimizada)
      ?.id ?? null;

  const cantidadAbiertas = ventanasRevision.filter(
    (ventana) => !ventana.minimizada,
  ).length;

  // ==================================================
  // ACTUALIZACIÓN LOCAL DE LA REVISIÓN
  // ==================================================

  const actualizarRevision = useCallback(
    (id, cambios) => {
      if (cambios.origen && cambios.origen !== ORIGEN) {
        return;
      }

      consulta.setDetalle((actual) => {
        if (!actual) return actual;

        return {
          ...actual,
          avances_metas: (actual.avances_metas ?? []).map((avance) => ({
            ...avance,
            evidencias: (avance.evidencias ?? []).map((evidencia) =>
              mismoId(evidencia.id, id)
                ? {
                    ...evidencia,
                    ...cambios,
                  }
                : evidencia,
            ),
          })),
        };
      });
    },
    [consulta.setDetalle],
  );

  const ventanasMinimizadas = ventanasRevision
    .filter((ventana) => ventana.minimizada)
    .map((ventana) => {
      const evidencia = evidencias.find(
        (item) => claveEvidencia(item.id) === ventana.id,
      );

      if (!evidencia) return null;

      const meta = metas.find((item) => mismoId(item.id, evidencia.meta_id));

      return {
        id: ventana.id,
        origen: ORIGEN,
        titulo: evidencia.titulo,
        contextoTitulo: meta?.titulo || "Meta sin título",
        estadoRevision:
          evidencia.estado_revision || ventana.estadoRevision || "sin_revisar",
        cambiosPendientes: Boolean(ventana.cambiosPendientes),
        guardando: Boolean(ventana.guardando),
      };
    })
    .filter(Boolean);

  // ==================================================
  // INTERFAZ
  // ==================================================

  return (
    <SeguimientoBase
      seccion="objetivos-metas"
      consulta={consulta}
      proteccionCambio={{
        cambiosPendientes: ventanasRevision.some(
          (ventana) => ventana.cambiosPendientes,
        ),
        guardando: ventanasRevision.some((ventana) => ventana.guardando),
      }}
    >
      <div
        className={[css.mdCabecera, identidad.identidad, tipografiaBrujula]
          .filter(Boolean)
          .join(" ")}
      >
        <div>
          <h2>Objetivos y metas</h2>

          <p>
            Consulta los objetivos del estudiante y los avances de sus metas.
          </p>
        </div>

        <div className={css.mdCifras} aria-label="Resumen de objetivos y metas">
          <div>
            <strong>{objetivos.length}</strong>
            <span>Objetivos</span>
          </div>

          <div>
            <strong>{metas.length}</strong>
            <span>Metas registradas</span>
          </div>

          <div>
            <strong>{cumplidas}</strong>
            <span>Metas cumplidas</span>
          </div>
        </div>
      </div>

      <div
        className={[css.mdEspacio, identidad.identidad, tipografiaBrujula]
          .filter(Boolean)
          .join(" ")}
      >
        {/* NAVEGADOR LATERAL */}

        <aside className={css.mdNavegador} aria-label="Objetivos y metas">
          <div className={css.mdNavegadorCabecera}>
            <h3>Objetivos y metas</h3>

            <p>Abre un objetivo y selecciona una meta.</p>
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
                aria-label="Buscar objetivo o meta"
                value={busqueda}
                onChange={(evento) => cambiarBusqueda(evento.target.value)}
                placeholder=" "
              />

              <span className={css.acEtiquetaFlotante}>
                Buscar objetivo o meta
              </span>
            </label>
          </div>

          <div className={css.mdListaMetas}>
            {gruposVisibles.length === 0 ? (
              <div className={css.mdVacioNavegador}>
                <ClipboardList size={20} aria-hidden="true" />

                <p>
                  {termino
                    ? "No se encontraron objetivos ni metas."
                    : "No se han registrado objetivos."}
                </p>

                {termino && (
                  <button type="button" onClick={() => cambiarBusqueda("")}>
                    Limpiar búsqueda
                  </button>
                )}
              </div>
            ) : (
              gruposVisibles.map((grupo) => {
                const id = String(grupo.objetivo.id);

                const abierto =
                  objetivosAbiertos === null && termino
                    ? true
                    : abiertos.includes(id);

                const periodo = periodoLegible(grupo.objetivo.fecha_prevista);

                return (
                  <section key={id} className={css.mdGrupoMeta}>
                    <button
                      type="button"
                      className={css.mdMetaBoton}
                      aria-expanded={abierto}
                      aria-controls={`om-grupo-${id}`}
                      onClick={() => {
                        if (objetivosAbiertos === null && termino) {
                          setObjetivosAbiertos(
                            gruposVisibles
                              .map((item) => String(item.objetivo.id))
                              .filter((actual) => actual !== id),
                          );
                        } else {
                          alternarObjetivo(id);
                        }
                      }}
                    >
                      <span className={css.mdMetaTexto}>
                        <span className={css.mdMetaTipo}>
                          <Target size={12} aria-hidden="true" />
                          Objetivo {numeroObjetivo(grupo.indice)}
                        </span>

                        <span
                          className={`${css.mdMetaTitulo} ${local.tituloLimitado}`}
                          title={grupo.objetivo.titulo}
                        >
                          {grupo.objetivo.titulo || "Objetivo sin título"}
                        </span>

                        {periodo && (
                          <span className={local.periodo}>
                            <CalendarDays size={12} />
                            {periodo}
                          </span>
                        )}
                      </span>

                      <span className={css.mdMetaCantidad}>
                        {grupo.metas.length}{" "}
                        {grupo.metas.length === 1 ? "meta" : "metas"}
                      </span>

                      {abierto ? (
                        <ChevronDown size={16} />
                      ) : (
                        <ChevronRight size={16} />
                      )}
                    </button>

                    {abierto && (
                      <div
                        id={`om-grupo-${id}`}
                        className={css.mdGrupoInterior}
                      >
                        {grupo.visibles.length === 0 ? (
                          <p className={css.mdSinActividad}>
                            Sin metas registradas
                          </p>
                        ) : (
                          grupo.visibles.map((meta) => {
                            const seleccion = mismoId(
                              seleccionada?.id,
                              meta.id,
                            );

                            const cantidad = evidencias.filter((evidencia) =>
                              mismoId(evidencia.meta_id, meta.id),
                            ).length;

                            return (
                              <button
                                type="button"
                                key={meta.id}
                                className={`${css.mdActividadBoton} ${
                                  seleccion ? css.mdActividadElegida : ""
                                }`}
                                aria-pressed={seleccion}
                                onClick={() => setSeleccionId(String(meta.id))}
                              >
                                {esCumplida(meta) ? (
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
                                  <strong
                                    className={local.tituloLimitado}
                                    title={meta.titulo}
                                  >
                                    {meta.titulo || "Meta sin título"}
                                  </strong>

                                  <small>
                                    <span className={css.mdActividadTipo}>
                                      Meta
                                    </span>

                                    {" · "}

                                    {nombreEstado(meta)}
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

        {/* DETALLE DE LA META */}

        <section
          className={css.mdDetalle}
          aria-label="Detalle de la meta seleccionada"
        >
          {seleccionada ? (
            <DetalleMeta
              key={seleccionada.id}
              meta={seleccionada}
              estudiante={consulta.detalle?.estudiante}
              grupo={grupoSeleccionado}
              avances={avancesSeleccionados}
              ventanasRevision={ventanasRevision}
              cantidadAbiertas={cantidadAbiertas}
              abrirRevision={abrirRevision}
              abrirVisor={abrirVisor}
              organizarAbiertas={organizarAbiertas}
            />
          ) : (
            <div className={css.mdDetalleVacio} role="status">
              <Flag size={28} aria-hidden="true" />

              <h3>Aún no hay metas registradas</h3>

              <p>
                Cuando el estudiante registre metas vinculadas a sus objetivos,
                podrás consultar sus avances aquí.
              </p>
            </div>
          )}
        </section>
      </div>

      {/* VENTANAS FLOTANTES */}

      {ventanasRevision.map((ventana, indice) => {
        const evidencia = evidencias.find(
          (item) => claveEvidencia(item.id) === ventana.id,
        );

        if (!evidencia) return null;

        const meta = metas.find((item) => mismoId(item.id, evidencia.meta_id));

        return (
          <PanelRevisionEvidencia
            key={ventana.id}
            evidencia={evidencia}
            meta={meta}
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

      {!visor && (
        <OrganizadorEvidencias
          ventanas={ventanasMinimizadas}
          onRestaurar={abrirRevision}
        />
      )}

      {visor && <ModalEvidencia evidencia={visor} onCerrar={cerrarVisor} />}
    </SeguimientoBase>
  );
}

// ==================================================
// REINICIO AL CAMBIAR DE ESTUDIANTE
// ==================================================

function ContenidoPorEstudiante() {
  const estudianteId = useSearchParams().get("estudianteId") ?? "";

  return <Contenido key={estudianteId} />;
}

export default function ObjetivosMetasPage() {
  return (
    <Suspense fallback={null}>
      <ContenidoPorEstudiante />
    </Suspense>
  );
}
