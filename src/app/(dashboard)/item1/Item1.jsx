"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import ReactMarkdown from "react-markdown";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { supabase } from "@/lib/supabaseClient";
import {
  ArrowUpRight,
  CalendarDays,
  FileText,
  Globe2,
  GripVertical,
  LoaderCircle,
  MessageCircle,
  Plus,
  Star,
  Trash2,
  UsersRound,
  X,
  Video,
  ExternalLink,
} from "lucide-react";
import "./Item1.css";
import "./DetallePublicacion.css";

function fechaPeru(valor) {
  if (!valor) return "Sin fecha";
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return "Sin fecha";
  return fecha.toLocaleDateString("es-PE", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}
function youtubeEmbed(url) {
  if (!url) return null;
  try {
    const enlace = new URL(url);
    const host = enlace.hostname.replace(/^www\./, "");
    if (!["https:", "http:"].includes(enlace.protocol)) return null;
    let id = null;
    if (host === "youtu.be") {
      id = enlace.pathname.split("/")[1];
    } else if (["youtube.com", "m.youtube.com", "music.youtube.com", "youtube-nocookie.com"].includes(host)) {
      if (enlace.pathname === "/watch") {
        id = enlace.searchParams.get("v");
      } else if (
        enlace.pathname.startsWith("/live/") ||
        enlace.pathname.startsWith("/shorts/") ||
        enlace.pathname.startsWith("/embed/")
      ) {
        id = enlace.pathname.split("/")[2];
      }
    }
    return /^[a-zA-Z0-9_-]{11}$/.test(id || "")
      ? `https://www.youtube-nocookie.com/embed/${id}`
      : null;
  } catch {
    return null;
  }
}
function recursoSeguro(valor) {
  if (typeof valor !== "string") return null;
  try {
    const url = new URL(valor.trim());
    return ["https:", "http:"].includes(url.protocol) &&
      !url.username && !url.password ? valor.trim() : null;
  } catch {
    return null;
  }
}

function listaRecursos(lista, anterior) {
  const valores = Array.isArray(lista) && lista.length > 0
    ? lista : [anterior];
  return [...new Set(valores.map(recursoSeguro).filter(Boolean))];
}

function Estrellas({ promedio, size = 16 }) {
  return (
    <span
      className="bpl-stars"
      aria-label={`Valoración promedio: ${promedio.toFixed(1)} de 5`}
    >
      {Array.from({ length: 5 }, (_, indice) => {
        const porcentaje = Math.max(
          0,
          Math.min(100, (promedio - indice) * 100),
        );
        return (
          <span key={indice} className="bpl-star">
            <Star size={size} className="bpl-star-empty" />
            <span
              className="bpl-star-filled-wrap"
              style={{ width: `${porcentaje}%` }}
            >
              <Star size={size} className="bpl-star-filled" />
            </span>
          </span>
        );
      })}
    </span>
  );
}
function Comentarios({ comentarios }) {
  return (
    <section className="bdp-comments">
      <div className="bdp-section-heading">
        <h3>Comentarios</h3>
        <span>{comentarios.length}</span>
      </div>
      {comentarios.length === 0 ? (
        <p className="bdp-empty-comments">
          Esta publicación aún no tiene comentarios.
        </p>
      ) : (
        <div className="bdp-comment-list">
          {comentarios.map((comentario) => {
            const perfil = comentario.perfiles_estudiante;
            const nombre =
              [perfil?.nombres, perfil?.apellidos].filter(Boolean).join(" ") ||
              "Estudiante";
            return (
              <div key={comentario.id} className="bdp-comment">
                {perfil?.foto ? (
                  <img src={perfil.foto} alt="" className="bdp-avatar" />
                ) : (
                  <span className="bdp-avatar bdp-avatar-fallback">
                    {nombre[0]?.toUpperCase() || "E"}
                  </span>
                )}
                <div className="bdp-comment-content">
                  <div className="bdp-comment-heading">
                    <strong>{nombre}</strong>
                    <time>{fechaPeru(comentario.fecha_comentario)}</time>
                  </div>
                  <p>{comentario.comentario}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
function ModalDetalle({ publicacion, onClose }) {
  const closeRef = useRef(null);
  const modalRef = useRef(null);
  const imagenes = listaRecursos(publicacion.imagenes)
    .filter((url) => url !== publicacion.img);
  const videos = listaRecursos(publicacion.videos, publicacion.video);
  const enlaces = listaRecursos(publicacion.enlaces, publicacion.link);
  const archivo = recursoSeguro(publicacion.archivo);
  const metadata = publicacion.metadata;
  const esAnterior = metadata.es_contenido_anterior === true;
  useEffect(() => {
    const anteriorOverflow = document.body.style.overflow;
    const elementoAnterior = document.activeElement;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    function onKeyDown(evento) {
      if (evento.key === "Escape") {
        onClose();
      }
      if (evento.key === "Tab" && modalRef.current) {
        const controles = Array.from(
          modalRef.current.querySelectorAll(
            'a[href], button:not([disabled]), iframe, [tabindex="0"]',
          ),
        ).filter((el) => el.getClientRects().length > 0);
        if (!controles.length) return;
        const primero = controles[0];
        const ultimo = controles[controles.length - 1];
        if (evento.shiftKey && document.activeElement === primero) {
          evento.preventDefault();
          ultimo.focus();
        } else if (!evento.shiftKey && document.activeElement === ultimo) {
          evento.preventDefault();
          primero.focus();
        }
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = anteriorOverflow;
      document.removeEventListener("keydown", onKeyDown);
      elementoAnterior?.focus?.();
    };
  }, [onClose]);
  return (
    <div
      className="bdp-overlay"
      onMouseDown={(evento) => {
        if (evento.target === evento.currentTarget) {
          onClose();
        }
      }}
    >
      <section
        ref={modalRef}
        className="bdp-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="bdp-modal-title"
      >
        <header className="bdp-topbar">
          <div className="bdp-topbar-title">
            <FileText size={19} />
            <span>Detalle de publicación</span>
          </div>
          <button
            ref={closeRef}
            type="button"
            className="bdp-close"
            onClick={onClose}
          >
            <X size={19} />
            <span>Cerrar</span>
          </button>
        </header>
        <div className="bdp-scroll">
          <div className="bdp-article">
            {publicacion.img && (
              <img
                src={publicacion.img}
                alt={publicacion.titulo || "Imagen de la publicación"}
                className="bdp-cover"
              />
            )}
            <div className="bdp-meta">
              <span className="bdp-date">
                <CalendarDays size={15} />
                {fechaPeru(publicacion.fecha_publicacion)}
              </span>
              <span className="bdp-scope">
                {metadata.es_contenido_anterior === true
                  ? "Contenido anterior"
                  : metadata.alcance === "carreras"
                    ? "Publicación por carrera"
                    : "Publicación institucional"}
              </span>
            </div>
            <h2 id="bdp-modal-title" className="bdp-title">
              {publicacion.titulo}
            </h2>
            {publicacion.subtitulo && (
              <p className="bdp-subtitle">{publicacion.subtitulo}</p>
            )}
            <div className="bdp-author">
              {!esAnterior ? (
                <span>
                  Publicado por <strong>{metadata.autor}</strong>
                </span>
              ) : (
                <span>Contenido registrado anteriormente</span>
              )}
              {metadata.carreras?.length > 0 && (
                <span>
                  Dirigido a:{" "}
                  {metadata.carreras
                    .map((carrera) => carrera.nombre)
                    .join(", ")}
                </span>
              )}
            </div>
            {publicacion.descripcion && (
              <div className="bdp-description">
                <ReactMarkdown>{publicacion.descripcion}</ReactMarkdown>
              </div>
            )}
            {(publicacion.fuente || archivo || imagenes.length > 0 ||
              videos.length > 0 || enlaces.length > 0) && (
              <section className="bdp-resources">
                <h3>Información complementaria</h3>
                {publicacion.fuente && (
                  <p className="bdp-source">
                    <strong>Fuente de información:</strong> {publicacion.fuente}
                  </p>
                )}
                {imagenes.length > 0 && (
                  <div className="bdp-media-group">
                    <h4>Galería de imágenes ({imagenes.length})</h4>
                    <div className="bdp-gallery">
                      {imagenes.map((url, indice) => (
                        <a key={url} href={url} target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Abrir imagen ${indice + 1}`}>
                          <img src={url} alt={`Imagen adicional ${indice + 1}`} loading="lazy" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}
                {videos.length > 0 && (
                  <div className="bdp-media-group">
                    <h4>Videos de YouTube ({videos.length})</h4>
                    {videos.map((url, indice) => {
                      const embed = youtubeEmbed(url);
                      return (
                        <div key={url} className="bdp-video-item">
                          {embed && (
                            <div className="bdp-video">
                              <iframe src={embed}
                                title={`Video ${indice + 1} de ${publicacion.titulo}`}
                                loading="lazy"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                allowFullScreen />
                            </div>
                          )}
                          <div className="bdp-resource-links">
                            <a href={url} target="_blank" rel="noopener noreferrer">
                              <Video size={17} />
                              {`Ver video ${indice + 1}`}
                              <ExternalLink size={14} />
                            </a>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
                {enlaces.length > 0 && (
                  <div className="bdp-media-group">
                    <h4>Enlaces de referencia ({enlaces.length})</h4>
                    <div className="bdp-resource-links">
                      {enlaces.map((url, indice) => (
                        <a key={url} href={url} target="_blank" rel="noopener noreferrer">
                          <ArrowUpRight size={17} />
                          <span className="bdp-link-text">
                            <span>{`Referencia ${indice + 1}`}</span>
                            <small>{url}</small>
                          </span>
                          <ExternalLink size={14} />
                        </a>
                      ))}
                    </div>
                  </div>
                )}
                {archivo && (
                  <div className="bdp-resource-links">
                    <a href={archivo} target="_blank" rel="noopener noreferrer">
                      <FileText size={17} /> Abrir documento <ExternalLink size={14} />
                    </a>
                  </div>
                )}
              </section>
            )}
            {publicacion.origen !== "brujula" && (
              <section className="bdp-feedback">
                <div className="bdp-section-heading">
                  <h3>Valoraciones</h3>
                  <span>{publicacion.totalValoraciones}</span>
                </div>
                {publicacion.totalValoraciones > 0 ? (
                  <div className="bdp-rating">
                    <Estrellas
                      promedio={publicacion.promedioValoraciones}
                      size={16}
                    />
                    <strong>
                      {publicacion.promedioValoraciones.toFixed(1)}/5
                    </strong>
                    <span>
                      {publicacion.totalValoraciones === 1
                        ? "1 valoración"
                        : `${publicacion.totalValoraciones} valoraciones`}
                    </span>
                  </div>
                ) : (
                  <p className="bdp-empty-comments">
                    Esta publicación aún no tiene valoraciones.
                  </p>
                )}
              </section>
            )}
            {publicacion.origen !== "brujula" && (
              <Comentarios comentarios={publicacion.comentarios} />
            )}
          </div>
        </div>
        <footer className="bdp-footer">
          <button type="button" className="bdp-footer-close" onClick={onClose}>
            Cerrar
          </button>
        </footer>
      </section>
    </div>
  );
}

// Orden editorial: las publicaciones nuevas (sin posición) se muestran
// primero por fecha; las ordenadas conservan la posición asignada.
function ordenarPublicaciones(publicaciones, posiciones) {
  return [...publicaciones].sort((a, b) => {
    const posicionA = posiciones.get(Number(a.id));
    const posicionB = posiciones.get(Number(b.id));
    if (posicionA !== undefined && posicionB !== undefined) {
      return posicionA - posicionB;
    }
    if (posicionA !== undefined) return 1;
    if (posicionB !== undefined) return -1;
    const fechaA = new Date(a.fecha_publicacion || 0).getTime() || 0;
    const fechaB = new Date(b.fecha_publicacion || 0).getTime() || 0;
    return fechaB - fechaA || Number(b.id) - Number(a.id);
  });
}

// El arrastre se activa exclusivamente desde el controlador de seis puntos.
function PublicacionOrdenable({ id, habilitado, children }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: String(id), disabled: !habilitado });

  return (
    <div
      ref={setNodeRef}
      className={`bpl-sort-row${isDragging ? " bpl-sort-row-dragging" : ""}`}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
      }}
    >
      {children({
        ref: setActivatorNodeRef,
        ...(habilitado ? attributes : {}),
        ...(habilitado ? listeners : {}),
        disabled: !habilitado,
      })}
    </div>
  );
}

async function consultarBloqueAutorizado(dimension, admin) {
  if (dimension.ambito === "proyecto_vida") {
    if (!dimension.activo) {
      throw new Error("La sección solicitada no está disponible.");
    }
    if (admin.rol !== "admin_general") {
      throw new Error("No tiene autorización para consultar esta sección.");
    }
    return {
      ambito: "universidad",
      alcance: "institucional",
      carrera_ids: [],
      admin_ids: [],
    };
  }

  if (["universidad", "carrera"].includes(dimension.ambito)) {
    if (!dimension.activo) {
      throw new Error("La sección solicitada no está disponible.");
    }
    return {
      ambito: dimension.ambito,
      alcance:
        dimension.ambito === "universidad" ? "institucional" : "carreras",
      carrera_ids: [],
      admin_ids: [],
    };
  }

  const { data, error } = await supabase.rpc(
    "brujula_consultar_gestion_bloques",
  );
  if (error || !Array.isArray(data?.bloques)) {
    throw new Error("No se pudo verificar el acceso a esta sección.");
  }
  const bloque = data.bloques.find(
    (b) => Number(b.id) === Number(dimension.id),
  );
  if (!bloque || bloque.ambito !== dimension.ambito) {
    throw new Error("No tiene autorización para consultar esta sección.");
  }
  const alcance =
    bloque.alcance === "institucional" ? "institucional" : "carreras";
  if (alcance === "carreras" && !(bloque.carrera_ids ?? []).length) {
    throw new Error("Esta sección no tiene carreras destinatarias asignadas.");
  }
  const adminIds = (bloque.admin_ids ?? []).map(Number);
  if (alcance === "institucional" && admin.rol !== "admin_general") {
    throw new Error("No tiene autorización para consultar esta sección.");
  }
  if (
    alcance === "carreras" &&
    admin.rol === "admin_carrera" &&
    !adminIds.includes(Number(admin.id))
  ) {
    throw new Error("No tiene autorización para consultar esta sección.");
  }
  return {
    ambito: alcance === "institucional" ? "universidad" : "carrera",
    alcance,
    carrera_ids: (bloque.carrera_ids ?? []).map(Number),
    admin_ids: adminIds,
  };
}

export default function Aprender() {
  const searchParams = useSearchParams();
  const itemParam = searchParams.get("item");
  const tipo = searchParams.get("tipo");
  const numeroItem = Number(itemParam);
  const numeroTipo = Number(tipo);
  const submenuParam = searchParams.get("submenu");
  const nuevaOrganizacion = submenuParam !== null;
  const numeroSubmenu = Number(submenuParam);
  const submenuValido =
    !nuevaOrganizacion ||
    (Number.isSafeInteger(numeroSubmenu) && numeroSubmenu > 0);
  const hayReferenciaAnterior = itemParam !== null || tipo !== null;
  const parametrosAnterioresValidos =
    itemParam !== null &&
    tipo !== null &&
    Number.isInteger(numeroItem) &&
    numeroItem >= 1 &&
    numeroItem <= 10 &&
    Number.isSafeInteger(numeroTipo) &&
    numeroTipo > 0;
  const parametrosValidos =
    submenuValido &&
    (nuevaOrganizacion
      ? !hayReferenciaAnterior || parametrosAnterioresValidos
      : parametrosAnterioresValidos);
  const parametrosRutaNueva = hayReferenciaAnterior
    ? `item=${numeroItem}&tipo=${numeroTipo}&submenu=${numeroSubmenu}`
    : `submenu=${numeroSubmenu}`;
  const [administrador, setAdministrador] = useState(null);
  const [items, setItems] = useState([]);
  const [tituloSeccion, setTituloSeccion] = useState("");
  const [ambitoSeccion, setAmbitoSeccion] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorCarga, setErrorCarga] = useState("");
  const [errorAccion, setErrorAccion] = useState("");
  const [filtro, setFiltro] = useState("todas");
  const [detalleId, setDetalleId] = useState(null);
  const [eliminarId, setEliminarId] = useState(null);
  const [eliminando, setEliminando] = useState(false);
  const [guardandoOrden, setGuardandoOrden] = useState(false);
  const [avisoOrden, setAvisoOrden] = useState("");
  const [arrastreActivo, setArrastreActivo] = useState(null);
  const sensoresOrden = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const esGeneral = administrador?.rol === "admin_general";
  const esDirector = administrador?.rol === "admin_carrera";
  useEffect(() => {
    let activo = true;
    async function cargarPublicaciones() {
      setLoading(true);
      setErrorCarga("");
      try {
        if (!parametrosValidos) {
          throw new Error("No se encontró la sección solicitada.");
        }
        const { data: usuario, error: errorUsuario } =
          await supabase.auth.getUser();
        if (errorUsuario || !usuario?.user) {
          throw new Error("Su sesión ha finalizado. Inicie sesión nuevamente.");
        }
        const { data: adminResultado, error: adminError } = await supabase.rpc(
          "brujula_admin_actual",
        );
        if (adminError) {
          throw new Error("No se pudo verificar el perfil del administrador.");
        }
        const admin = Array.isArray(adminResultado)
          ? adminResultado[0]
          : adminResultado;
        if (!admin || !["admin_general", "admin_carrera"].includes(admin.rol)) {
          throw new Error("No tiene autorización para consultar esta sección.");
        }
        if (nuevaOrganizacion) {
          const respuestaSeccion = await supabase
            .from("brujula_submenu_detalle_config")
            .select("id,titulo,ruta,activo,menu_id")
            .eq("id", numeroSubmenu)
            .eq("activo", true)
            .single();
          // Una sección no visible por RLS no puede consultarse desde esta cuenta.
          // No distinguimos públicamente entre una sección inexistente y una no autorizada.
          if (respuestaSeccion.error || !respuestaSeccion.data) {
            if (
              !respuestaSeccion.data &&
              (!respuestaSeccion.error ||
                respuestaSeccion.error.code === "PGRST116")
            ) {
              throw new Error("No tiene acceso a esta sección.");
            }
            if (
              respuestaSeccion.error?.code === "42501" ||
              respuestaSeccion.error?.status === 403
            ) {
              throw new Error("No tiene acceso a esta sección.");
            }
            throw new Error("No fue posible consultar esta sección.");
          }
          const detalle = respuestaSeccion.data;
          const [rutaSeccion, consultaSeccion] = (detalle.ruta || "").split(
            "?",
          );
          const parametrosSeccion = new URLSearchParams(consultaSeccion || "");
          if (
            hayReferenciaAnterior &&
            (rutaSeccion !== "/item1" ||
              Number(parametrosSeccion.get("item")) !== numeroItem ||
              Number(parametrosSeccion.get("tipo")) !== numeroTipo)
          ) {
            throw new Error(
              "La sección solicitada no corresponde a la dirección seleccionada.",
            );
          }
          const respuestaMenu = await supabase
            .from("brujula_submenu_config")
            .select("id,menu_id,tipo_destino,activo")
            .eq("id", detalle.menu_id)
            .eq("activo", true)
            .single();
          if (
            respuestaMenu.error ||
            !respuestaMenu.data ||
            respuestaMenu.data.tipo_destino !== "publicaciones" ||
            !respuestaMenu.data.menu_id
          ) {
            throw new Error("La sección solicitada no está disponible.");
          }
          const respuestaDimension = await supabase
            .from("brujula_menu_config")
            .select("id,ambito,activo")
            .eq("id", respuestaMenu.data.menu_id)
            .single();
          if (respuestaDimension.error || !respuestaDimension.data) {
            throw new Error("La sección solicitada no está disponible.");
          }
          const accesoBloque = await consultarBloqueAutorizado(
            respuestaDimension.data,
            admin,
          );

          const { data: publicacionesNuevasDatos, error: errorNuevas } =
            await supabase.rpc("brujula_listar_contenidos_admin", {
              p_submenu_id: numeroSubmenu,
            });
          if (errorNuevas || !Array.isArray(publicacionesNuevasDatos)) {
            throw (
              errorNuevas ||
              new Error("No se pudieron consultar las publicaciones.")
            );
          }
          const publicacionesNuevas = publicacionesNuevasDatos.map(
            (registro) => ({
              ...registro,
              origen: "brujula",
              metadata: {
                alcance: registro.alcance,
                autor: registro.autor || "Administrador",
                autor_admin_id: registro.autor_admin_id,
                carreras: Array.isArray(registro.carreras)
                  ? registro.carreras
                  : [],
                es_contenido_anterior: false,
                puede_editar: registro.puede_editar === true,
                puede_eliminar: registro.puede_eliminar === true,
              },
              comentarios: [],
              totalValoraciones: 0,
              promedioValoraciones: 0,
            }),
          );
          // La función de lectura comprueba en Supabase los permisos del rol.
          // Un error no habilita el reordenamiento ni se oculta silenciosamente.
          const rolOrdenador =
            (accesoBloque.ambito === "universidad" && admin.rol === "admin_general") ||
            (accesoBloque.ambito === "carrera" && admin.rol === "admin_carrera");
          let publicacionesOrdenadas = publicacionesNuevas;
          if (rolOrdenador) {
            const { data: ordenes, error: errorOrden } = await supabase.rpc(
              "brujula_obtener_orden_contenidos_admin",
              { p_submenu_id: numeroSubmenu },
            );
            if (errorOrden || !Array.isArray(ordenes)) {
              throw errorOrden || new Error("No se pudo consultar el orden de las publicaciones.");
            }
            const posiciones = new Map(
              ordenes
                .filter((fila) => fila.posicion_manual !== null && fila.posicion_manual !== undefined)
                .map((fila) => [Number(fila.contenido_id), Number(fila.posicion_manual)]),
            );
            publicacionesOrdenadas = ordenarPublicaciones(publicacionesNuevas, posiciones);
          }
          if (!activo) return;
          setAdministrador(admin);
          setAmbitoSeccion(accesoBloque.ambito);
          setTituloSeccion(detalle.titulo || "Publicaciones");
          setItems(publicacionesOrdenadas);
          setFiltro("todas");
          setAvisoOrden("");
          setDetalleId(null);
          return;
        }
        const tabla = `sub_items${numeroItem}`;
        const tablaLikes = `${tabla}_likes`;
        const tablaComentarios = `${tabla}_comentarios`;
        const [respuestaSeccion, respuestaPublicaciones, respuestaMetadatos] =
          await Promise.all([
            supabase
              .from(`item${numeroItem}`)
              .select("id, descripcion")
              .eq("id", numeroTipo)
              .single(),
            supabase
              .from(tabla)
              .select(
                `
              id,
              titulo,
              subtitulo,
              img,
              fecha_publicacion,
              descripcion,
              fuente,
              link,
              archivo,
              video,
              ${tablaLikes} (
                valoracion
              ),
              ${tablaComentarios} (
                id,
                comentario,
                fecha_comentario,
                estudiante_id
              )
            `,
              )
              .eq(`item${numeroItem}_id`, numeroTipo)
              .order("fecha_publicacion", { ascending: false }),
            supabase.rpc("brujula_listar_publicaciones_admin", {
              p_tabla: tabla,
            }),
          ]);
        if (respuestaSeccion.error) {
          throw respuestaSeccion.error;
        }
        if (respuestaPublicaciones.error) {
          throw respuestaPublicaciones.error;
        }
        if (respuestaMetadatos.error) {
          throw respuestaMetadatos.error;
        }
        const { data: autores, error: errorAutores } = await supabase.rpc(
          "brujula_autores_foro",
        );
        if (errorAutores) {
          throw new Error(
            "No se pudieron consultar los autores de los comentarios.",
          );
        }
        const autoresPorId = new Map(
          (autores || []).map((autor) => [Number(autor.id), autor]),
        );
        const metadatos = new Map(
          (respuestaMetadatos.data || []).map((dato) => [
            Number(dato.id),
            dato,
          ]),
        );
        const publicaciones = (respuestaPublicaciones.data || [])
          .filter((publicacion) => metadatos.has(Number(publicacion.id)))
          .map((publicacion) => {
            const valoraciones = (publicacion[tablaLikes] || [])
              .map((registro) => Number(registro.valoracion))
              .filter(
                (valor) => Number.isInteger(valor) && valor >= 1 && valor <= 5,
              );
            const totalValoraciones = valoraciones.length;
            const promedioValoraciones = totalValoraciones
              ? valoraciones.reduce((a, b) => a + b, 0) / totalValoraciones
              : 0;
            return {
              ...publicacion,
              origen: "anterior",
              metadata: metadatos.get(Number(publicacion.id)),
              comentarios: (publicacion[tablaComentarios] || []).map(
                (comentario) => ({
                  ...comentario,
                  perfiles_estudiante:
                    autoresPorId.get(Number(comentario.estudiante_id)) ?? null,
                }),
              ),
              totalValoraciones,
              promedioValoraciones,
            };
          });
        if (!activo) return;
        setAdministrador(admin);
        setAmbitoSeccion(null);
        setTituloSeccion(respuestaSeccion.data?.descripcion || "Publicaciones");
        setItems(publicaciones);
        setFiltro("todas");
        setDetalleId(null);
      } catch (error) {
        // La denegación de acceso es un resultado esperado de las políticas RLS.
        const mensaje =
          error?.message || "No se pudieron cargar las publicaciones.";
        const accesoRestringido =
          mensaje === "No tiene acceso a esta sección." ||
          mensaje.startsWith(
            "No tiene autorización para consultar esta sección.",
          );

        if (!accesoRestringido) {
          console.error("Error cargando publicaciones:", error);
        }

        if (activo) {
          setAdministrador(null);
          setErrorCarga(
            accesoRestringido
              ? "No tiene acceso a esta sección."
              : nuevaOrganizacion
                ? mensaje === "No se encontró la sección solicitada." ||
                  mensaje === "La sección solicitada no está disponible."
                  ? "Esta sección no está disponible."
                  : "No fue posible consultar las publicaciones de esta sección. Inténtelo nuevamente."
                : mensaje,
          );
        }
      } finally {
        if (activo) setLoading(false);
      }
    }
    void cargarPublicaciones();
    return () => {
      activo = false;
    };
  }, [
    numeroItem,
    numeroTipo,
    numeroSubmenu,
    nuevaOrganizacion,
    hayReferenciaAnterior,
    parametrosValidos,
  ]);
  const puedeOrdenar =
    nuevaOrganizacion &&
    ((ambitoSeccion === "universidad" && esGeneral) ||
      (ambitoSeccion === "carrera" && esDirector));
  const modoOrdenActivo = puedeOrdenar && filtro === "todas" && items.length > 1;

  async function manejarFinArrastre({ active, over }) {
    setArrastreActivo(null);
    if (!modoOrdenActivo || guardandoOrden || !over || active.id === over.id) return;
    const indiceAnterior = items.findIndex((item) => String(item.id) === String(active.id));
    const indiceNuevo = items.findIndex((item) => String(item.id) === String(over.id));
    if (indiceAnterior < 0 || indiceNuevo < 0) return;

    const originales = items;
    const reordenadas = arrayMove(items, indiceAnterior, indiceNuevo);
    setItems(reordenadas);
    setGuardandoOrden(true);
    setErrorAccion("");
    setAvisoOrden("");
    try {
      const { data: usuario, error: errorUsuario } = await supabase.auth.getUser();
      if (errorUsuario || !usuario?.user) {
        throw new Error("Su sesión ha finalizado. Inicie sesión nuevamente.");
      }
      const { data, error } = await supabase.rpc(
        "brujula_guardar_orden_contenidos_admin",
        {
          p_submenu_id: numeroSubmenu,
          p_ids: reordenadas.map((item) => Number(item.id)),
        },
      );
      if (error || data !== true) throw error || new Error("No se confirmó el orden.");
      setAvisoOrden("Orden guardado correctamente.");
    } catch (error) {
      console.error("Error al reordenar las publicaciones:", error);
      setItems(originales);
      setErrorAccion(
        "No se pudo guardar el orden. Las publicaciones volvieron a su posición anterior.",
      );
    } finally {
      setGuardandoOrden(false);
    }
  }

  async function confirmarEliminacion() {
    if (eliminarId === null || eliminando) return;
    setEliminando(true);
    setErrorAccion("");
    try {
      const publicacion = items.find((registro) => registro.id === eliminarId);
      if (!publicacion?.metadata?.puede_eliminar) {
        throw new Error(
          "No tiene autorización para eliminar esta publicación.",
        );
      }
      const { data: usuario, error: errorUsuario } =
        await supabase.auth.getUser();
      if (errorUsuario || !usuario?.user) {
        throw new Error("Su sesión ha finalizado. Inicie sesión nuevamente.");
      }
      const { data, error } = nuevaOrganizacion
        ? await supabase.rpc("brujula_eliminar_contenido", {
            p_contenido_id: eliminarId,
          })
        : await supabase.rpc("brujula_eliminar_publicacion", {
            p_tabla: `sub_items${numeroItem}`,
            p_publicacion_id: eliminarId,
          });
      if (error) throw error;
      if (data !== true) {
        throw new Error("No se pudo confirmar la eliminación.");
      }
      setItems((actual) =>
        actual.filter((registro) => registro.id !== eliminarId),
      );
      setEliminarId(null);
    } catch (error) {
      console.error("Error al eliminar:", error);
      setErrorAccion(
        nuevaOrganizacion
          ? "No fue posible eliminar la publicación. Verifique sus permisos e inténtelo nuevamente."
          : error?.message || "No se pudo eliminar la publicación.",
      );
    } finally {
      setEliminando(false);
    }
  }
  const cantidadPropias = items.filter(
    (publicacion) =>
      Number(publicacion.metadata.autor_admin_id) === Number(administrador?.id),
  ).length;
  const cantidadCarreras = items.filter(
    (publicacion) => publicacion.metadata.alcance === "carreras",
  ).length;
  const cantidadAnteriores = items.filter(
    (publicacion) => publicacion.metadata.es_contenido_anterior === true,
  ).length;
  const filtros =
    nuevaOrganizacion && esGeneral
      ? [
          {
            id: "todas",
            label: "Todas",
            cantidad: items.length,
          },
          ...(ambitoSeccion === "universidad"
            ? [
                {
                  id: "mias",
                  label: "Mis publicaciones",
                  cantidad: cantidadPropias,
                },
              ]
            : []),
        ]
      : esDirector
        ? [
            {
              id: "todas",
              label: "Todas",
              cantidad: items.length,
            },
            {
              id: "mias",
              label: "Mis publicaciones",
              cantidad: cantidadPropias,
            },
          ]
        : [
            {
              id: "todas",
              label: "Todas",
              cantidad: items.length,
            },
            {
              id: "carreras",
              label: "Por carrera",
              cantidad: cantidadCarreras,
            },
            {
              id: "anteriores",
              label: "Contenido anterior",
              cantidad: cantidadAnteriores,
            },
          ];
  const visibles = items.filter((publicacion) => {
    if (filtro === "mias") {
      return (
        Number(publicacion.metadata.autor_admin_id) ===
        Number(administrador?.id)
      );
    }
    if (filtro === "carreras") {
      return publicacion.metadata.alcance === "carreras";
    }
    if (filtro === "anteriores") {
      return publicacion.metadata.es_contenido_anterior === true;
    }
    return true;
  });
  const publicacionDetalle =
    items.find((registro) => registro.id === detalleId) || null;
  function renderTarjeta(publicacion, controlador = null) {
    const meta = publicacion.metadata;
    const institucional = meta.alcance === "institucional";
    const anterior = meta.es_contenido_anterior === true;
    return (
                <article className="bpl-card">
                  <div className="bpl-card-main">
                    {publicacion.img ? (
                      <img
                        className="bpl-cover"
                        src={publicacion.img}
                        alt={publicacion.titulo || "Portada"}
                      />
                    ) : (
                      <div className="bpl-cover bpl-cover-empty">
                        <FileText size={27} />
                      </div>
                    )}
                    <div className="bpl-card-content">
                      <div className="bpl-card-meta">
                        <span
                          className={`bpl-scope ${
                            anterior
                              ? "bpl-scope-legacy"
                              : institucional
                                ? "bpl-scope-global"
                                : "bpl-scope-career"
                          }`}
                        >
                          {anterior ? (
                            <FileText size={13} />
                          ) : institucional ? (
                            <Globe2 size={13} />
                          ) : (
                            <UsersRound size={13} />
                          )}
                          {anterior
                            ? "Contenido anterior"
                            : institucional
                              ? "Institucional"
                              : "Por carrera"}
                        </span>
                        <span className="bpl-meta-date">
                          <CalendarDays size={13} />
                          {fechaPeru(publicacion.fecha_publicacion)}
                        </span>
                      </div>
                      <h2>{publicacion.titulo}</h2>
                      {publicacion.subtitulo && (
                        <p className="bpl-subtitle">{publicacion.subtitulo.replace(/[|｜¦]/g, "").trim()}</p>
                      )}
                      <div className="bpl-author">
                        {!anterior && (
                          <span>
                            Publicado por <strong>{meta.autor}</strong>
                          </span>
                        )}
                        {!institucional && meta.carreras?.length > 0 && (
                          <span className="bpl-career-names">
                            {meta.carreras
                              .map((carrera) => carrera.nombre)
                              .join(", ")}
                          </span>
                        )}
                      </div>
                      <div className="bpl-card-bottom">
                        <div className="bpl-rating-line">
                          {publicacion.origen !== "brujula" && (
                            <>
                              {publicacion.totalValoraciones > 0 ? (
                                <>
                                  <Estrellas
                                    promedio={publicacion.promedioValoraciones}
                                  />
                                  <strong>
                                    {publicacion.promedioValoraciones.toFixed(
                                      1,
                                    )}
                                  </strong>
                                  <span>({publicacion.totalValoraciones})</span>
                                </>
                              ) : (
                                <span className="bpl-muted">
                                  <Star size={15} />
                                  Sin valoraciones
                                </span>
                              )}
                              <span className="bpl-comment-count">
                                <MessageCircle size={15} />
                                {publicacion.comentarios.length}
                              </span>
                            </>
                          )}
                        </div>
                        <div className="bpl-card-actions">
                          <button
                            type="button"
                            className="bpl-action-details"
                            onClick={() => setDetalleId(publicacion.id)}
                          >
                            Ver detalles
                          </button>
                          {meta.puede_editar === true &&
                            (nuevaOrganizacion || esDirector) && (
                              <Link
                                href={
                                  nuevaOrganizacion
                                    ? `/item1/editar?id=${publicacion.id}&${parametrosRutaNueva}`
                                    : `/item1/editar?id=${publicacion.id}&item=${numeroItem}`
                                }
                                className="bpl-action-edit"
                              >
                                Editar
                              </Link>
                            )}
                          {(nuevaOrganizacion || esDirector) &&
                            meta.puede_eliminar === true && (
                              <button
                                type="button"
                                className="bpl-action-delete"
                                onClick={() => {
                                  setEliminarId(publicacion.id);
                                  setErrorAccion("");
                                }}
                              >
                                Eliminar
                              </button>
                            )}
                        </div>
                      </div>
                    </div>
                    {modoOrdenActivo && (
                      <div className="bpl-card-drag-column">
                        {controlador ? (
                          <button
                            type="button"
                            className="bpl-card-drag-handle"
                            title="Arrastrar para cambiar el orden"
                            aria-label={`Mover publicación: ${publicacion.titulo}`}
                            {...controlador}
                          >
                            <GripVertical size={21} aria-hidden="true" />
                          </button>
                        ) : (
                          <span className="bpl-card-drag-handle bpl-card-drag-decorative" aria-hidden="true">
                            <GripVertical size={21} />
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </article>
    );
  }

  if (loading) {
    return (
      <main className="bpl-page">
        <div className="bpl-state">
          <LoaderCircle size={21} className="bpl-spinner" />
          Cargando publicaciones...
        </div>
      </main>
    );
  }
  if (errorCarga) {
    return (
      <main className="bpl-page">
        <div className="bpl-state bpl-state-error">{errorCarga}</div>
      </main>
    );
  }
  return (
    <main className="bpl-page">
      <div className="bpl-shell">
        <header className="bpl-header">
          <div className="bpl-header-text">
            <h1>{tituloSeccion}</h1>
            <p>
              {esGeneral && ambitoSeccion === "universidad"
                ? "Consulte y gestione las publicaciones institucionales de esta sección."
                : esGeneral
                  ? "Supervise las publicaciones de esta sección."
                  : "Consulte y gestione las publicaciones de sus carreras."}
            </p>
          </div>
          {((nuevaOrganizacion &&
            ((ambitoSeccion === "universidad" && esGeneral) ||
              (ambitoSeccion === "carrera" && esDirector))) ||
            (!nuevaOrganizacion && esDirector)) && (
            <Link
              className="bpl-create"
              href={
                nuevaOrganizacion
                  ? `/item1/nuevo?${parametrosRutaNueva}`
                  : `/item1/nuevo?tipo=${numeroTipo}&item=${numeroItem}`
              }
            >
              <Plus size={17} />
              Nueva publicación
            </Link>
          )}
        </header>
        <div className="bpl-toolbar">
          <div className="bpl-filters" aria-label="Filtrar publicaciones">
            {filtros.map((opcion) => (
              <button
                key={opcion.id}
                type="button"
                className={filtro === opcion.id ? "bpl-filter-active" : ""}
                onClick={() => {
                  setFiltro(opcion.id);
                  setAvisoOrden("");
                }}
                disabled={guardandoOrden}
                aria-pressed={filtro === opcion.id}
              >
                {opcion.label}
                <span>{opcion.cantidad}</span>
              </button>
            ))}
          </div>
        </div>
        {modoOrdenActivo && (guardandoOrden || avisoOrden) && (
          <div className="bpl-sort-help" role="status" aria-live="polite">
            {guardandoOrden ? "Guardando el orden..." : avisoOrden}
          </div>
        )}
        {errorAccion && (
          <div className="bpl-alert" role="alert">
            <span>{errorAccion}</span>
            <button
              type="button"
              aria-label="Cerrar aviso"
              onClick={() => setErrorAccion("")}
            >
              <X size={17} />
            </button>
          </div>
        )}
        {visibles.length === 0 ? (
          <div className="bpl-empty">
            <FileText size={28} />
            <h2>No hay publicaciones</h2>
            <p>
              {filtro === "mias"
                ? "Todavía no ha creado publicaciones en esta sección."
                : "No se encontraron publicaciones para este filtro."}
            </p>
          </div>
        ) : (
          <DndContext
            sensors={sensoresOrden}
            collisionDetection={closestCenter}
            onDragStart={({ active }) => {
              setArrastreActivo(String(active.id));
              setAvisoOrden("");
            }}
            onDragCancel={() => setArrastreActivo(null)}
            onDragEnd={manejarFinArrastre}
          >
            <SortableContext
              items={visibles.map((publicacion) => String(publicacion.id))}
              strategy={verticalListSortingStrategy}
            >
              <div className="bpl-list">
                {visibles.map((publicacion) => (
                  <PublicacionOrdenable
                    key={publicacion.id}
                    id={publicacion.id}
                    habilitado={modoOrdenActivo && !guardandoOrden}
                  >
                    {(controlador) => renderTarjeta(publicacion, controlador)}
                  </PublicacionOrdenable>
                ))}
              </div>
            </SortableContext>
            <DragOverlay adjustScale={false}>
              {arrastreActivo ? (
                <div className="bpl-sort-overlay" aria-hidden="true">
                  {items.find((item) => String(item.id) === arrastreActivo)
                    ? renderTarjeta(items.find((item) => String(item.id) === arrastreActivo))
                    : null}
                </div>
              ) : null}
            </DragOverlay>
          </DndContext>
        )}
        {publicacionDetalle && (
          <ModalDetalle
            publicacion={publicacionDetalle}
            onClose={() => setDetalleId(null)}
          />
        )}
        {eliminarId !== null && (
          <div className="bpl-modal-backdrop">
            <div
              className="bpl-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="bpl-delete-title"
            >
              <div className="bpl-modal-icon">
                <Trash2 size={21} />
              </div>
              <h2 id="bpl-delete-title">¿Eliminar publicación?</h2>
              <p>
                La publicación se eliminará permanentemente. Esta acción no se
                puede deshacer.
              </p>
              <div className="bpl-modal-actions">
                <button
                  type="button"
                  className="bpl-modal-cancel"
                  disabled={eliminando}
                  onClick={() => setEliminarId(null)}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  className="bpl-modal-delete"
                  disabled={eliminando}
                  onClick={confirmarEliminacion}
                >
                  {eliminando ? (
                    <LoaderCircle size={16} className="bpl-spinner" />
                  ) : (
                    <Trash2 size={16} />
                  )}
                  {eliminando ? "Eliminando..." : "Eliminar"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
