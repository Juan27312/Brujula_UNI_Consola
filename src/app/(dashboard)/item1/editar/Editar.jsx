"use client";

import { useEffect, useState } from "react";
import EditorContenido from "../nuevo/EditorContenido";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  FileText,
  ImagePlus,
  Link2,
  LoaderCircle,
  Paperclip,
  Save,
  UsersRound,
  X,
} from "lucide-react";
import "../nuevo/Nuevo.css";

const INITIAL_FORM = {
  titulo: "",
  subtitulo: "",
  descripcion: "",
  fuente: "",
  link: "",
  img: "",
  archivo: "",
  video: "",
  imagenes: [],
  videos: [],
  enlaces: [],
};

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

async function consultarSeccionBrujula(submenuId, numeroItem, tipoId, admin) {
  const { data: detalle, error: errorDetalle } = await supabase
    .from("brujula_submenu_detalle_config")
    .select("id,titulo,ruta,menu_id,activo")
    .eq("id", submenuId)
    .eq("activo", true)
    .single();

  if (errorDetalle || !detalle) {
    throw new Error("La sección seleccionada no está disponible.");
  }

  const [rutaBase, consulta] = (detalle.ruta || "").split("?");

  const parametros = new URLSearchParams(consulta || "");

  if (
    numeroItem !== null &&
    tipoId !== null &&
    (rutaBase !== "/item1" ||
      Number(parametros.get("item")) !== numeroItem ||
      Number(parametros.get("tipo")) !== tipoId)
  ) {
    throw new Error("La sección solicitada no corresponde a esta publicación.");
  }

  const { data: menu, error: errorMenu } = await supabase
    .from("brujula_submenu_config")
    .select("id,menu_id,tipo_destino,activo")
    .eq("id", detalle.menu_id)
    .eq("activo", true)
    .single();

  if (
    errorMenu ||
    !menu ||
    menu.tipo_destino !== "publicaciones" ||
    !menu.menu_id
  ) {
    throw new Error("La sección seleccionada no admite publicaciones.");
  }

  const { data: dimension, error: errorDimension } = await supabase
    .from("brujula_menu_config")
    .select("id,ambito,activo")
    .eq("id", menu.menu_id)
    .single();

  if (errorDimension || !dimension) {
    throw new Error("La sección seleccionada no está disponible.");
  }

  const acceso = await consultarBloqueAutorizado(dimension, admin);
  return {
    titulo: detalle.titulo,
    ...acceso,
  };
}

export default function EditarSubItem() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const item = searchParams.get("item");
  const id = searchParams.get("id");
  const tipo = searchParams.get("tipo");
  const submenuParam = searchParams.get("submenu");

  const nuevaOrganizacion = submenuParam !== null;

  const numeroSubmenu = Number(submenuParam);
  const numeroTipoRuta = Number(tipo);
  const numeroItem = Number(item);
  const publicacionId = Number(id);

  const hayReferenciaAnterior = item !== null || tipo !== null;

  const parametrosAnterioresValidos =
    item !== null &&
    Number.isInteger(numeroItem) &&
    numeroItem >= 1 &&
    numeroItem <= 10;

  const referenciaAnteriorCompleta =
    parametrosAnterioresValidos &&
    tipo !== null &&
    Number.isSafeInteger(numeroTipoRuta) &&
    numeroTipoRuta > 0;

  const parametrosValidos =
    id !== null &&
    Number.isSafeInteger(publicacionId) &&
    publicacionId > 0 &&
    (nuevaOrganizacion
      ? Number.isSafeInteger(numeroSubmenu) &&
        numeroSubmenu > 0 &&
        (!hayReferenciaAnterior || referenciaAnteriorCompleta)
      : parametrosAnterioresValidos);

  const parametrosRutaNueva = hayReferenciaAnterior
    ? `item=${numeroItem}&tipo=${numeroTipoRuta}&submenu=${numeroSubmenu}`
    : `submenu=${numeroSubmenu}`;

  const [form, setForm] = useState(INITIAL_FORM);
  const [tipoId, setTipoId] = useState(null);
  const [seccionActual, setSeccionActual] = useState(null);

  const [administrador, setAdministrador] = useState(null);
  const [carreras, setCarreras] = useState([]);
  const [carrerasSeleccionadas, setCarrerasSeleccionadas] = useState([]);

  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [subiendoImagen, setSubiendoImagen] = useState(false);
  const [subiendoArchivo, setSubiendoArchivo] = useState(false);

  const [errorMsg, setErrorMsg] = useState("");
  const [destinatariosAbiertos, setDestinatariosAbiertos] = useState(false);

  const esGeneral = administrador?.rol === "admin_general";

  const esDirector = administrador?.rol === "admin_carrera";

  const [subiendoGaleria, setSubiendoGaleria] = useState(false);
  const ocupado = guardando || subiendoImagen || subiendoArchivo || subiendoGaleria;

  const puedeGuardar =
    !cargando &&
    !ocupado &&
    !!administrador &&
    !!tipoId &&
    !!seccionActual &&
    !!form.titulo.trim() &&
    (!esDirector || carrerasSeleccionadas.length > 0);

  const carrerasElegidas = carreras.filter((carrera) =>
    carrerasSeleccionadas.includes(carrera.id),
  );

  const textoDestinatarios = esGeneral
    ? "Todos los estudiantes de la UNI"
    : carrerasSeleccionadas.length === 0
      ? "Seleccionar carreras"
      : carrerasSeleccionadas.length === 1
        ? carrerasElegidas[0]?.nombre || "Una carrera"
        : `${carrerasSeleccionadas.length} carreras seleccionadas`;

  useEffect(() => {
    let cancelado = false;

    async function cargarPublicacion() {
      setCargando(true);
      setErrorMsg("");
      setSeccionActual(null);

      try {
        if (!parametrosValidos) {
          throw new Error("No se pudo identificar la publicación.");
        }

        const { data: usuario, error: errorUsuario } =
          await supabase.auth.getUser();

        if (errorUsuario || !usuario?.user) {
          throw new Error("Su sesión ha finalizado. Inicie sesión nuevamente.");
        }

        const { data: resultadoAdmin, error: errorAdmin } = await supabase.rpc(
          "brujula_admin_actual",
        );

        if (errorAdmin) {
          throw new Error("No se pudo verificar su perfil de administrador.");
        }

        const admin = Array.isArray(resultadoAdmin)
          ? resultadoAdmin[0]
          : resultadoAdmin;

        if (!admin || !["admin_general", "admin_carrera"].includes(admin.rol)) {
          throw new Error("No tiene autorización para editar publicaciones.");
        }

        const { data: resultado, error: errorPublicacion } = nuevaOrganizacion
          ? await supabase.rpc("brujula_obtener_contenido_edicion", {
              p_contenido_id: publicacionId,
            })
          : await supabase.rpc("brujula_obtener_publicacion_edicion", {
              p_tabla: `sub_items${numeroItem}`,
              p_publicacion_id: publicacionId,
            });

        if (errorPublicacion) {
          throw new Error(
            errorPublicacion.message || "No se pudo cargar la publicación.",
          );
        }

        if (!resultado?.publicacion) {
          throw new Error("No se encontró la publicación.");
        }

        const publicacion = resultado.publicacion;

        let seccion;
        let seccionId;

        if (nuevaOrganizacion) {
          if (Number(publicacion.submenu_id) !== numeroSubmenu) {
            throw new Error(
              "Esta publicación no corresponde a la sección seleccionada.",
            );
          }

          seccion = await consultarSeccionBrujula(
            numeroSubmenu,
            hayReferenciaAnterior ? numeroItem : null,
            hayReferenciaAnterior ? numeroTipoRuta : null,
            admin,
          );

          const rolAutorizado =
            (seccion.ambito === "universidad" &&
              admin.rol === "admin_general") ||
            (seccion.ambito === "carrera" && admin.rol === "admin_carrera");

          if (!rolAutorizado) {
            throw new Error(
              "No tiene autorización para editar esta publicación.",
            );
          }

          seccionId = numeroSubmenu;
        } else {
          const campoItem = `item${numeroItem}_id`;

          seccionId = Number(publicacion[campoItem]);

          if (!Number.isSafeInteger(seccionId) || seccionId <= 0) {
            throw new Error("La publicación no tiene una sección válida.");
          }

          seccion = {
            titulo: "Publicaciones",
            ambito: "carrera",
          };

          if (admin.rol !== "admin_carrera") {
            throw new Error(
              "No tiene autorización para modificar esta publicación anterior.",
            );
          }
        }

        const datosFormulario = {
          titulo: publicacion.titulo ?? "",
          subtitulo: publicacion.subtitulo ?? "",
          descripcion: publicacion.descripcion ?? "",
          fuente: publicacion.fuente ?? "",
          link: publicacion.link ?? "",
          img: publicacion.img ?? "",
          archivo: publicacion.archivo ?? "",
          video: publicacion.video ?? "",
          imagenes: Array.isArray(publicacion.imagenes) ? publicacion.imagenes : [],
          videos: Array.isArray(publicacion.videos) && publicacion.videos.length
            ? publicacion.videos : publicacion.video ? [publicacion.video] : [],
          enlaces: Array.isArray(publicacion.enlaces) && publicacion.enlaces.length
            ? publicacion.enlaces : publicacion.link ? [publicacion.link] : [],
        };

        const idsOriginales = [
          ...new Set((resultado.carrera_ids || []).map(Number)),
        ];

        if (admin.rol === "admin_general") {
          if (resultado.alcance !== "institucional") {
            throw new Error(
              "No tiene autorización para editar esta publicación.",
            );
          }

          if (!cancelado) {
            setAdministrador(admin);
            setTipoId(seccionId);
            setSeccionActual(seccion);
            setForm(datosFormulario);
            setCarreras([]);
            setCarrerasSeleccionadas([]);
          }

          return;
        }

        if (
          resultado.alcance !== "carreras" ||
          Number(resultado.autor_admin_id) !== Number(admin.id)
        ) {
          throw new Error(
            "No tiene autorización para editar esta publicación.",
          );
        }

        const { data: asignaciones, error: errorAsignaciones } = await supabase
          .from("admin_carreras")
          .select("carrera_id")
          .eq("admin_id", admin.id);

        if (errorAsignaciones) {
          throw new Error("No se pudieron consultar sus carreras asignadas.");
        }

        const idsAsignados = [
          ...new Set(
            (asignaciones || [])
              .map((registro) => Number(registro.carrera_id))
              .filter((valor) => Number.isSafeInteger(valor)),
          ),
        ];

        const permitidas = seccion.carrera_ids ?? [];
        const idsAutorizados =
          permitidas.length > 0
            ? idsAsignados.filter((carreraId) => permitidas.includes(carreraId))
            : idsAsignados;
        if (!idsAutorizados.length) {
          throw new Error("No tiene carreras asignadas a esta sección.");
        }

        const { data: datosCarreras, error: errorCarreras } = await supabase
          .from("carreras")
          .select("id, nombre")
          .in("id", idsAutorizados)
          .order("nombre", {
            ascending: true,
          });

        if (
          errorCarreras ||
          !datosCarreras ||
          datosCarreras.length !== idsAutorizados.length
        ) {
          throw new Error("No se pudieron cargar sus carreras.");
        }

        const algunaNoAutorizada = idsOriginales.some(
          (carreraId) => !idsAutorizados.includes(carreraId),
        );

        if (algunaNoAutorizada) {
          throw new Error(
            "Esta publicación contiene destinatarios que ya no tiene asignados. Comuníquese con el administrador general.",
          );
        }

        if (!cancelado) {
          setAdministrador(admin);
          setTipoId(seccionId);
          setSeccionActual(seccion);
          setForm(datosFormulario);
          setCarreras(datosCarreras);
          setCarrerasSeleccionadas(idsOriginales);
        }
      } catch (error) {
        if (!cancelado) {
          setAdministrador(null);
          setTipoId(null);
          setSeccionActual(null);

          setErrorMsg(error?.message || "No se pudo cargar la publicación.");
        }
      } finally {
        if (!cancelado) {
          setCargando(false);
        }
      }
    }

    void cargarPublicacion();

    return () => {
      cancelado = true;
    };
  }, [
    parametrosValidos,
    numeroItem,
    publicacionId,
    nuevaOrganizacion,
    numeroSubmenu,
    numeroTipoRuta,
    hayReferenciaAnterior,
  ]);

  function handleChange(e) {
    const { name, value } = e.target;

    setForm((actual) => ({
      ...actual,
      [name]: value,
    }));
  }

  function agregarRecurso(campo) {
    setForm(actual => ({ ...actual, [campo]: [...actual[campo], ""] }));
  }

  function cambiarRecurso(campo, indice, valor) {
    setForm(actual => ({ ...actual, [campo]: actual[campo].map((v, i) => i === indice ? valor : v) }));
  }

  function quitarRecurso(campo, indice) {
    setForm(actual => ({ ...actual, [campo]: actual[campo].filter((_, i) => i !== indice) }));
  }

  async function subirGaleria(e) {
    const archivos = Array.from(e.target.files || []);
    e.target.value = "";
    if (!archivos.length || ocupado) return;
    setErrorMsg("");
    if (archivos.some(file => !file.type.startsWith("image/"))) {
      setErrorMsg("Seleccione únicamente imágenes válidas.");
      return;
    }
    setSubiendoGaleria(true);
    try {
      for (const file of archivos) {
        const url = await subirArchivo(file);
        if (url) setForm(actual => ({ ...actual, imagenes: [...actual.imagenes, url] }));
      }
    } catch (error) {
      setErrorMsg(error?.message || "No se pudo completar la carga de imágenes.");
    } finally {
      setSubiendoGaleria(false);
    }
  }

  function validarRecursos(campo) {
    const lista = [...new Set(form[campo].map(v => v.trim()).filter(Boolean))];
    for (const valor of lista) {
      let url;
      try { url = new URL(valor); } catch { throw new Error("Ingrese enlaces válidos en " + campo + "."); }
      if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) {
        throw new Error("Ingrese enlaces HTTP o HTTPS válidos.");
      }
      if (campo === "videos" && !/^(?:(?:www|m|music)\.)?(?:youtube\.com|youtu\.be|youtube-nocookie\.com)$/i.test(url.hostname)) {
        throw new Error("Los videos deben corresponder a YouTube.");
      }
    }
    return lista;
  }

  function seleccionarCarrera(id) {
    setCarrerasSeleccionadas((actual) =>
      actual.includes(id)
        ? actual.filter((carreraId) => carreraId !== id)
        : [...actual, id],
    );
  }

  function seleccionarTodas() {
    setCarrerasSeleccionadas(carreras.map((carrera) => carrera.id));
  }

  function limpiarSeleccion() {
    setCarrerasSeleccionadas([]);
  }

  async function subirArchivo(file) {
    if (!file) return null;

    const extension = file.name.split(".").pop()?.toLowerCase();

    if (!extension || !/^[a-z0-9]+$/.test(extension)) {
      throw new Error("El archivo seleccionado no es válido.");
    }

    const nombre = `${crypto.randomUUID()}.${extension}`;

    const { error } = await supabase.storage
      .from("imagen")
      .upload(nombre, file, {
        upsert: false,
      });

    if (error) {
      throw new Error("No se pudo subir el archivo.");
    }

    const { data } = supabase.storage.from("imagen").getPublicUrl(nombre);

    return data.publicUrl;
  }

  async function handleImageUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMsg("");
    setSubiendoImagen(true);

    try {
      if (!file.type.startsWith("image/")) {
        throw new Error("Seleccione una imagen válida.");
      }

      const url = await subirArchivo(file);

      if (url) {
        setForm((actual) => ({
          ...actual,
          img: url,
        }));
      }
    } catch (error) {
      setErrorMsg(error?.message || "No se pudo subir la imagen.");
    } finally {
      setSubiendoImagen(false);
      e.target.value = "";
    }
  }

  async function handleArchivoUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMsg("");
    setSubiendoArchivo(true);

    try {
      const url = await subirArchivo(file);

      if (url) {
        setForm((actual) => ({
          ...actual,
          archivo: url,
        }));
      }
    } catch (error) {
      setErrorMsg(error?.message || "No se pudo subir el archivo.");
    } finally {
      setSubiendoArchivo(false);
      e.target.value = "";
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setErrorMsg("");

    if (!administrador || !parametrosValidos || !tipoId || !seccionActual) {
      setErrorMsg("No tiene autorización para editar esta publicación.");
      return;
    }

    if (!form.titulo.trim()) {
      setErrorMsg("Ingrese el título de la publicación.");
      return;
    }

    if (esDirector && carrerasSeleccionadas.length === 0) {
      setDestinatariosAbiertos(true);
      setErrorMsg("Seleccione al menos una carrera destinataria.");
      return;
    }

    if (ocupado) return;

    setGuardando(true);

    try {
      const { data: usuario, error: errorUsuario } =
        await supabase.auth.getUser();

      if (errorUsuario || !usuario?.user) {
        throw new Error("Su sesión ha finalizado. Inicie sesión nuevamente.");
      }

      const videos = nuevaOrganizacion ? validarRecursos("videos") : [];
      const enlaces = nuevaOrganizacion ? validarRecursos("enlaces") : [];
      const datos = {
        titulo: form.titulo.trim(),
        subtitulo: form.subtitulo.trim(),
        descripcion: form.descripcion.trim(),
        fuente: form.fuente.trim(),
        link: nuevaOrganizacion ? (enlaces[0] || "") : form.link.trim(),
        img: form.img,
        archivo: form.archivo,
        video: nuevaOrganizacion ? (videos[0] || "") : form.video.trim(),
        ...(nuevaOrganizacion ? { imagenes: form.imagenes, videos, enlaces } : {}),
      };

      const { error } = nuevaOrganizacion
        ? await supabase.rpc("brujula_guardar_contenido", {
            p_submenu_id: numeroSubmenu,
            p_datos: datos,
            p_contenido_id: publicacionId,
            p_carrera_ids: esDirector ? carrerasSeleccionadas : [],
          })
        : await supabase.rpc("brujula_guardar_publicacion", {
            p_tabla: `sub_items${numeroItem}`,
            p_publicacion_id: publicacionId,
            p_item_id: tipoId,
            p_datos: datos,
            p_carrera_ids: esDirector ? carrerasSeleccionadas : [],
          });

      if (error) throw error;

      if (nuevaOrganizacion) {
        router.replace(`/item1?${parametrosRutaNueva}`);
      } else {
        router.back();
      }
    } catch (error) {
      console.error("Error al guardar cambios:", error);

      setErrorMsg(error?.message || "No se pudieron guardar los cambios.");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <main className="brp-page">
      <div className="brp-shell">
        <button
          type="button"
          onClick={() => router.back()}
          className="brp-back"
        >
          <ArrowLeft size={16} />
          Volver a publicaciones
        </button>

        <header className="brp-header">
          <h1>Editar publicación</h1>
          <p>
            {seccionActual && nuevaOrganizacion
              ? `Sección: ${seccionActual.titulo}. Actualice la información y los destinatarios de esta publicación.`
              : "Actualice la información y los destinatarios de esta publicación."}
          </p>
        </header>

        {cargando ? (
          <div className="brp-loading">
            <LoaderCircle className="brp-spin" size={20} />
            Cargando publicación...
          </div>
        ) : !administrador ? (
          <div className="brp-alert" role="alert">
            {errorMsg || "No se pudo abrir esta publicación."}
          </div>
        ) : (
          <form className="brp-form" onSubmit={handleSubmit}>
            {errorMsg && (
              <div
                className="brp-alert"
                role="alert"
                style={{ margin: "16px 30px 0" }}
              >
                {errorMsg}
              </div>
            )}

            <div className="brp-block">
              <div className="brp-block-heading">
                <h2>Contenido principal</h2>
                <span>Información visible para los estudiantes</span>
              </div>

              <div className="brp-content-grid">
                <div className="brp-field">
                  <label htmlFor="titulo">
                    Título
                    <span className="brp-required"> *</span>
                  </label>

                  <input
                    id="titulo"
                    name="titulo"
                    value={form.titulo}
                    onChange={handleChange}
                    placeholder="Título de la publicación"
                    required
                    maxLength={250}
                  />
                </div>

                <div className="brp-field">
                  <label htmlFor="subtitulo">
                    Subtítulo
                    <span className="brp-optional">Opcional</span>
                  </label>

                  <input
                    id="subtitulo"
                    name="subtitulo"
                    value={form.subtitulo}
                    onChange={handleChange}
                    placeholder="Breve introducción"
                  />
                </div>

                <div className="brp-field brp-full">
                  <label htmlFor="descripcion">Contenido</label>

                  <EditorContenido
                    value={form.descripcion}
                    disabled={ocupado}
                    onChange={(descripcion) =>
                      setForm((actual) => ({ ...actual, descripcion }))
                    }
                  />
                </div>
              </div>
            </div>

            <div className="brp-block brp-block-separated">
              <div className="brp-block-heading">
                <h2>Recursos adicionales</h2>
                <span>Opcionales</span>
              </div>

              <div className="brp-resources-grid">
                <div className="brp-field">
                  <label>Imagen de portada</label>

                  {form.img ? (
                    <div className="brp-uploaded-image">
                      <img src={form.img} alt="Imagen de la publicación" />

                      <button
                        type="button"
                        title="Quitar imagen"
                        aria-label="Quitar imagen"
                        disabled={ocupado}
                        onClick={() =>
                          setForm((actual) => ({
                            ...actual,
                            img: "",
                          }))
                        }
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ) : (
                    <label
                      className={`brp-upload ${ocupado ? "brp-disabled" : ""}`}
                    >
                      {subiendoImagen ? (
                        <LoaderCircle size={18} className="brp-spin" />
                      ) : (
                        <ImagePlus size={19} />
                      )}

                      <span>
                        {subiendoImagen
                          ? "Subiendo imagen..."
                          : "Seleccionar imagen"}
                      </span>

                      <input
                        type="file"
                        accept="image/*"
                        disabled={ocupado}
                        onChange={handleImageUpload}
                        className="brp-file-input"
                      />
                    </label>
                  )}
                </div>

                <div className="brp-field">
                  <label>Archivo adjunto</label>

                  {form.archivo ? (
                    <div className="brp-uploaded-file">
                      <a
                        href={form.archivo}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <FileText size={18} />
                        Ver archivo adjunto
                      </a>

                      <button
                        type="button"
                        title="Quitar archivo"
                        aria-label="Quitar archivo"
                        disabled={ocupado}
                        onClick={() =>
                          setForm((actual) => ({
                            ...actual,
                            archivo: "",
                          }))
                        }
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ) : (
                    <label
                      className={`brp-upload ${ocupado ? "brp-disabled" : ""}`}
                    >
                      {subiendoArchivo ? (
                        <LoaderCircle size={18} className="brp-spin" />
                      ) : (
                        <Paperclip size={18} />
                      )}

                      <span>
                        {subiendoArchivo
                          ? "Subiendo archivo..."
                          : "Adjuntar archivo"}
                      </span>

                      <input
                        type="file"
                        disabled={ocupado}
                        onChange={handleArchivoUpload}
                        className="brp-file-input"
                      />
                    </label>
                  )}
                </div>

                {!nuevaOrganizacion && (
                <div className="brp-field">
                  <label htmlFor="video">Enlace de video</label>

                  <input
                    id="video"
                    name="video"
                    type="url"
                    value={form.video}
                    onChange={handleChange}
                    placeholder="https://..."
                  />
                </div>
                )}

                <div className="brp-field">
                  <label htmlFor="fuente">Fuente de información</label>

                  <input
                    id="fuente"
                    name="fuente"
                    value={form.fuente}
                    onChange={handleChange}
                    placeholder="Autor o institución de origen"
                  />
                </div>

                {!nuevaOrganizacion && (
                <div className="brp-field brp-reference">
                  <label htmlFor="link">Enlace de referencia</label>

                  <div className="brp-input-icon">
                    <Link2 size={16} />

                    <input
                      id="link"
                      name="link"
                      type="url"
                      value={form.link}
                      onChange={handleChange}
                      placeholder="https://..."
                    />
                  </div>
                </div>
                )}
                {nuevaOrganizacion && (
                  <>
                    <div className="brp-field brp-full" style={{ gridColumn: "1 / -1" }}>
                      <label>Galería de imágenes ({form.imagenes.length})</label>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(120px, 1fr))", gap: 12 }}>
                        {form.imagenes.map((url, i) => (
                          <div className="brp-uploaded-image" key={url + i}>
                            <img src={url} alt={`Imagen adicional ${i + 1}`} style={{ width: "100%", height: 110, objectFit: "cover" }} />
                            <button type="button" disabled={ocupado} title="Quitar imagen" aria-label={`Quitar imagen ${i + 1}`} onClick={() => quitarRecurso("imagenes", i)}><X size={16} /></button>
                          </div>
                        ))}
                      </div>
                      <label className={`brp-upload ${ocupado ? "brp-disabled" : ""}`}>
                        {subiendoGaleria ? <LoaderCircle size={18} className="brp-spin" /> : <ImagePlus size={19} />}
                        <span>{subiendoGaleria ? "Subiendo imágenes..." : "Agregar imágenes"}</span>
                        <input type="file" accept="image/*" multiple disabled={ocupado} onChange={subirGaleria} className="brp-file-input" />
                      </label>
                    </div>
                    {[
                      { campo: "videos", titulo: "Videos de YouTube", singular: "video", placeholder: "https://www.youtube.com/watch?v=..." },
                      { campo: "enlaces", titulo: "Enlaces de referencia", singular: "enlace", placeholder: "https://..." },
                    ].map(({ campo, titulo, singular, placeholder }) => (
                      <div className="brp-field brp-full" key={campo} style={{ gridColumn: "1 / -1" }}>
                        <label>{titulo}</label>
                        {form[campo].map((valor, i) => (
                          <div key={i} style={{ display: "flex", gap: 8, alignItems: "center" }}>
                            <div className="brp-input-icon" style={{ flex: 1, minWidth: 0 }}>
                              <Link2 size={16} />
                              <input type="url" aria-label={`${singular} ${i + 1}`} value={valor} disabled={ocupado} placeholder={placeholder} onChange={e => cambiarRecurso(campo, i, e.target.value)} />
                            </div>
                            <button type="button" className="brp-btn-cancel" disabled={ocupado} aria-label={`Quitar ${singular} ${i + 1}`} onClick={() => quitarRecurso(campo, i)}><X size={16} /></button>
                          </div>
                        ))}
                        <button type="button" className="brp-btn-cancel" disabled={ocupado} style={{ alignSelf: "flex-start" }} onClick={() => agregarRecurso(campo)}>+ Agregar {singular}</button>
                      </div>
                    ))}
                  </>
                )}
              </div>
            </div>

            <div className="brp-audience">
              <div className="brp-audience-label">
                <span className="brp-audience-icon">
                  <UsersRound size={18} />
                </span>

                <div>
                  <h2>Destinatarios</h2>
                  <p>¿Quiénes podrán ver la publicación?</p>
                </div>
              </div>

              {esGeneral || carreras.length === 1 ? (
                <div className="brp-audience-selected">
                  <Check size={15} />
                  <span>{textoDestinatarios}</span>
                </div>
              ) : (
                <div className="brp-audience-multiple">
                  <button
                    type="button"
                    className="brp-audience-toggle"
                    onClick={() =>
                      setDestinatariosAbiertos((actual) => !actual)
                    }
                    aria-expanded={destinatariosAbiertos}
                  >
                    <span>{textoDestinatarios}</span>

                    <ChevronDown
                      size={17}
                      className={destinatariosAbiertos ? "brp-rotated" : ""}
                    />
                  </button>

                  {destinatariosAbiertos && (
                    <div className="brp-audience-options">
                      <div className="brp-audience-tools">
                        <button type="button" onClick={seleccionarTodas}>
                          Seleccionar todas
                        </button>

                        <button type="button" onClick={limpiarSeleccion}>
                          Limpiar
                        </button>
                      </div>

                      <div className="brp-audience-list">
                        {carreras.map((carrera) => (
                          <label key={carrera.id}>
                            <input
                              type="checkbox"
                              checked={carrerasSeleccionadas.includes(
                                carrera.id,
                              )}
                              onChange={() => seleccionarCarrera(carrera.id)}
                            />

                            <span>{carrera.nombre}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            <footer className="brp-footer">
              <button
                type="button"
                className="brp-btn-cancel"
                onClick={() => router.back()}
                disabled={ocupado}
              >
                Cancelar
              </button>

              <button
                type="submit"
                className="brp-btn-publish"
                disabled={!puedeGuardar}
              >
                {guardando ? (
                  <>
                    <LoaderCircle size={17} className="brp-spin" />
                    Guardando...
                  </>
                ) : (
                  <>
                    <Save size={17} />
                    Guardar cambios
                  </>
                )}
              </button>
            </footer>
          </form>
        )}
      </div>
    </main>
  );
}
