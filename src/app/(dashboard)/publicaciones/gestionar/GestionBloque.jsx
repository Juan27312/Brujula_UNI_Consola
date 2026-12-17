"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  FileText,
  FolderOpen,
  LoaderCircle,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";

import { supabase } from "@/lib/supabaseClient";

import "../Publicaciones.css";
import "../PublicacionesAjustes.css";
import "./GestionBloque.css";

function cantidad(numero, singular, plural) {
  return `${numero} ${numero === 1 ? singular : plural}`;
}

export default function GestionBloque() {
  const searchParams = useSearchParams();
  const parametro = searchParams.get("bloque");

  const bloqueId =
    parametro !== null && /^\d+$/.test(parametro) ? Number(parametro) : NaN;

  const idValido = Number.isSafeInteger(bloqueId) && bloqueId > 0;

  const [bloque, setBloque] = useState(null);
  const [rol, setRol] = useState(null);

  const [menus, setMenus] = useState([]);
  const [submenus, setSubmenus] = useState([]);

  const [cargando, setCargando] = useState(true);
  const [procesando, setProcesando] = useState(false);

  const [error, setError] = useState("");
  const [errorFormulario, setErrorFormulario] = useState("");
  const [aviso, setAviso] = useState("");

  const [menuExpandido, setMenuExpandido] = useState(null);

  const [formulario, setFormulario] = useState(null);

  const [nombre, setNombre] = useState("");

  const [confirmacion, setConfirmacion] = useState(null);

  // ==========================================
  // CONSULTA DE INFORMACIÓN
  // ==========================================

  const cargar = useCallback(async () => {
    setCargando(true);
    setError("");

    try {
      if (!idValido) {
        throw new Error("No se encontró la sección solicitada.");
      }

      const { data, error: errorBloques } = await supabase.rpc(
        "brujula_consultar_gestion_bloques",
      );

      if (errorBloques) {
        throw errorBloques;
      }

      if (data?.rol !== "admin_general") {
        throw new Error("No tiene autorización para administrar esta sección.");
      }

      const seleccionado = (
        Array.isArray(data.bloques) ? data.bloques : []
      ).find((registro) => Number(registro.id) === bloqueId);

      if (!seleccionado) {
        throw new Error("No se encontró la sección solicitada.");
      }

      if (["universidad", "carrera"].includes(seleccionado.ambito)) {
        throw new Error("Esta sección se administra desde Gestionar menús.");
      }

      const { data: registrosMenus, error: errorMenus } = await supabase
        .from("brujula_submenu_config")
        .select("id,menu_id,slug,titulo,tipo_destino,ruta,orden,activo")
        .eq("menu_id", bloqueId)
        .order("orden", { ascending: true })
        .order("id", { ascending: true });

      if (errorMenus) {
        throw errorMenus;
      }

      const listaMenus = registrosMenus ?? [];

      const idsMenus = listaMenus.map((menu) => menu.id);

      let listaSubmenus = [];

      if (idsMenus.length > 0) {
        const { data: registrosSubmenus, error: errorSubmenus } = await supabase
          .from("brujula_submenu_detalle_config")
          .select("id,menu_id,titulo,ruta,orden,activo")
          .in("menu_id", idsMenus)
          .order("orden", { ascending: true })
          .order("id", { ascending: true });

        if (errorSubmenus) {
          throw errorSubmenus;
        }

        listaSubmenus = registrosSubmenus ?? [];
      }

      setBloque(seleccionado);
      setRol(data.rol);
      setMenus(listaMenus);
      setSubmenus(listaSubmenus);

      setMenuExpandido((anterior) => {
        if (listaMenus.some((menu) => menu.id === anterior)) {
          return anterior;
        }

        return listaMenus[0]?.id ?? null;
      });
    } catch (fallo) {
      console.error("No se pudo consultar la sección:", fallo);

      setBloque(null);
      setRol(null);
      setMenus([]);
      setSubmenus([]);

      setError(fallo?.message || "No se pudo consultar la información.");
    } finally {
      setCargando(false);
    }
  }, [bloqueId, idValido]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  // ==========================================
  // AUTORIZACIONES
  // ==========================================

  const puedeGestionar =
    rol === "admin_general" && bloque !== null && !bloque.activo;

  // ==========================================
  // ORGANIZACIÓN DE SUBMENÚS
  // ==========================================

  const submenusPorMenu = useMemo(() => {
    const agrupados = new Map();

    for (const menu of menus) {
      agrupados.set(menu.id, []);
    }

    for (const submenu of submenus) {
      const grupo = agrupados.get(submenu.menu_id);

      if (grupo) {
        grupo.push(submenu);
      }
    }

    return agrupados;
  }, [menus, submenus]);

  // ==========================================
  // NOTIFICAR CAMBIOS
  // ==========================================

  function notificarCambios() {
    window.dispatchEvent(new Event("brujula:publicaciones-actualizadas"));
  }

  // ==========================================
  // FORMULARIOS
  // ==========================================

  function abrirFormulario(tipo, accion, registro = null, menuId = null) {
    if (!puedeGestionar || procesando) {
      return;
    }

    setError("");
    setErrorFormulario("");
    setAviso("");

    setFormulario({
      tipo,
      accion,
      registro,
      menuId: tipo === "submenu" ? (menuId ?? registro?.menu_id) : null,
    });

    setNombre(registro?.titulo ?? "");
  }

  function cerrarFormulario() {
    if (procesando) {
      return;
    }

    setFormulario(null);
    setNombre("");
    setErrorFormulario("");
  }

  // ==========================================
  // CREAR / EDITAR MENÚ O SUBMENÚ
  // ==========================================

  async function guardar(evento) {
    evento.preventDefault();

    if (!formulario || !puedeGestionar || procesando) {
      return;
    }

    const titulo = nombre.trim();

    if (titulo.length < 2 || titulo.length > 160) {
      setErrorFormulario("Ingrese un nombre de entre 2 y 160 caracteres.");
      return;
    }

    const esMenu = formulario.tipo === "menu";

    const registros = esMenu
      ? menus
      : submenus.filter((submenu) => submenu.menu_id === formulario.menuId);

    const duplicado = registros.some(
      (registro) =>
        registro.id !== formulario.registro?.id &&
        registro.titulo.trim().toLocaleLowerCase("es") ===
          titulo.toLocaleLowerCase("es"),
    );

    if (duplicado) {
      setErrorFormulario("Ya existe un nombre igual en esta sección.");
      return;
    }

    setProcesando(true);
    setErrorFormulario("");
    setError("");

    try {
      const { error: fallo } = esMenu
        ? await supabase.rpc("brujula_gestionar_menu_bloque", {
            p_accion: formulario.accion,
            p_bloque_id: bloqueId,
            p_menu_id: formulario.registro?.id ?? null,
            p_titulo: titulo,
          })
        : await supabase.rpc("brujula_gestionar_submenu_bloque", {
            p_accion: formulario.accion,
            p_menu_id: formulario.menuId,
            p_submenu_id: formulario.registro?.id ?? null,
            p_titulo: titulo,
          });

      if (fallo) {
        throw fallo;
      }

      const tipo = formulario.tipo;
      const accion = formulario.accion;
      const menuId = formulario.menuId;

      setFormulario(null);
      setNombre("");

      await cargar();

      if (tipo === "submenu") {
        setMenuExpandido(menuId);
      }

      setAviso(
        accion === "crear"
          ? tipo === "menu"
            ? "El menú se creó correctamente."
            : "El submenú se creó correctamente."
          : "Los cambios se guardaron correctamente.",
      );

      notificarCambios();
    } catch (fallo) {
      console.error("No se pudo guardar:", fallo);

      setErrorFormulario(
        fallo?.message || "No se pudieron guardar los cambios.",
      );
    } finally {
      setProcesando(false);
    }
  }

  // ==========================================
  // ORDENAR MENÚS Y SUBMENÚS
  // ==========================================

  async function mover(tipo, registro, direccion) {
    if (!puedeGestionar || procesando || ![-1, 1].includes(direccion)) {
      return;
    }

    setProcesando(true);
    setError("");
    setAviso("");

    try {
      const esMenu = tipo === "menu";

      const { data: resultado, error: fallo } = esMenu
        ? await supabase.rpc("brujula_mover_submenu", {
            p_id: registro.id,
            p_direccion: direccion,
          })
        : await supabase.rpc("brujula_mover_detalle_submenu", {
            p_id: registro.id,
            p_direccion: direccion,
          });

      if (fallo) {
        throw fallo;
      }

      if (resultado !== true) {
        throw new Error("No fue posible cambiar la posición.");
      }

      const menuRelacionado = esMenu ? registro.id : registro.menu_id;

      await cargar();

      if (!esMenu) {
        setMenuExpandido(menuRelacionado);
      }

      setAviso("El orden se actualizó correctamente.");

      notificarCambios();
    } catch (fallo) {
      console.error("No se pudo cambiar el orden:", fallo);

      setError(fallo?.message || "No fue posible cambiar el orden.");
    } finally {
      setProcesando(false);
    }
  }

  // ==========================================
  // ELIMINAR
  // ==========================================

  async function eliminar() {
    if (!confirmacion || !puedeGestionar || procesando) {
      return;
    }

    setProcesando(true);
    setError("");
    setAviso("");

    try {
      const esMenu = confirmacion.tipo === "menu";

      const { error: fallo } = esMenu
        ? await supabase.rpc("brujula_gestionar_menu_bloque", {
            p_accion: "eliminar",
            p_bloque_id: bloqueId,
            p_menu_id: confirmacion.registro.id,
            p_titulo: null,
          })
        : await supabase.rpc("brujula_gestionar_submenu_bloque", {
            p_accion: "eliminar",
            p_menu_id: confirmacion.registro.menu_id,
            p_submenu_id: confirmacion.registro.id,
            p_titulo: null,
          });

      if (fallo) {
        throw fallo;
      }

      const tipo = confirmacion.tipo;

      setConfirmacion(null);

      await cargar();

      setAviso(
        tipo === "menu"
          ? "El menú se eliminó correctamente."
          : "El submenú se eliminó correctamente.",
      );

      notificarCambios();
    } catch (fallo) {
      console.error("No se pudo eliminar:", fallo);

      setConfirmacion(null);

      setError(fallo?.message || "No fue posible eliminar el registro.");
    } finally {
      setProcesando(false);
    }
  }

  // ==========================================
  // CARGA INICIAL
  // ==========================================

  if (cargando && !bloque) {
    return (
      <main className="bp-page">
        <div className="bp-state" role="status">
          <LoaderCircle className="bp-spin" size={21} />
          Consultando contenido...
        </div>
      </main>
    );
  }

  // ==========================================
  // SECCIÓN NO DISPONIBLE
  // ==========================================

  if (!bloque) {
    return (
      <main className="bp-page">
        <div className="gb-shell">
          <Link className="gb-back" href="/publicaciones">
            <ArrowLeft size={17} />
            Volver a Publicaciones
          </Link>

          <div className="gb-alert" role="alert">
            {error || "No se encontró la sección solicitada."}
          </div>
        </div>
      </main>
    );
  }

  // ==========================================
  // INTERFAZ PRINCIPAL
  // ==========================================

  return (
    <main className="bp-page gb-page">
      <div className="gb-shell">
        {/* RUTA DE NAVEGACIÓN */}

        <nav className="gb-breadcrumb" aria-label="Ruta de navegación">
          <BookOpen size={15} aria-hidden="true" />

          <Link href="/publicaciones">Publicaciones</Link>

          <ChevronRight size={14} aria-hidden="true" />

          <strong>{bloque.titulo}</strong>
        </nav>

        {/* ENCABEZADO */}

        <header className="gb-heading">
          <div>
            <p className="bp-eyebrow">ORGANIZACIÓN DE CONTENIDOS</p>

            <h1>{bloque.titulo}</h1>

            <p>Organice los menús y submenús de esta sección.</p>
          </div>

          {puedeGestionar && (
            <button
              type="button"
              className="bp-primary"
              onClick={() => abrirFormulario("menu", "crear")}
              disabled={procesando}
            >
              <Plus size={18} />
              Nuevo menú
            </button>
          )}
        </header>

        {/* AVISOS DE OPERACIONES */}

        {error && (
          <div className="gb-alert" role="alert">
            <span>{error}</span>

            <button
              type="button"
              onClick={() => setError("")}
              aria-label="Cerrar aviso"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {aviso && (
          <div className="gb-success" role="status">
            <Check size={17} />

            <span>{aviso}</span>

            <button
              type="button"
              onClick={() => setAviso("")}
              aria-label="Cerrar aviso"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* LISTADO */}

        <section className="gb-panel">
          <header className="gb-panel-heading">
            <div>
              <h2>Menús</h2>

              <p>{cantidad(menus.length, "menú", "menús")}</p>
            </div>
          </header>

          {menus.length === 0 ? (
            <div className="gb-empty">
              <FolderOpen size={30} aria-hidden="true" />

              <h3>Aún no hay menús</h3>

              <p>
                Cree el primer menú para organizar las secciones de contenido.
              </p>

              {puedeGestionar && (
                <button
                  type="button"
                  className="gb-outline"
                  onClick={() => abrirFormulario("menu", "crear")}
                >
                  <Plus size={16} />
                  Crear primer menú
                </button>
              )}
            </div>
          ) : (
            <div className="gb-menu-list">
              {menus.map((menu, indiceMenu) => {
                const hijos = submenusPorMenu.get(menu.id) ?? [];

                const abierto = menuExpandido === menu.id;

                return (
                  <article key={menu.id} className="gb-menu">
                    {/* MENÚ */}

                    <div className="gb-menu-main">
                      <button
                        type="button"
                        className="gb-menu-toggle"
                        onClick={() =>
                          setMenuExpandido(abierto ? null : menu.id)
                        }
                        aria-expanded={abierto}
                        aria-controls={`gb-menu-${menu.id}`}
                      >
                        <span className="gb-folder">
                          <FolderOpen size={19} aria-hidden="true" />
                        </span>

                        <span className="gb-menu-info">
                          <strong>{menu.titulo}</strong>

                          <small>
                            {cantidad(hijos.length, "submenú", "submenús")}
                          </small>
                        </span>

                        <ChevronDown
                          size={17}
                          className={abierto ? "gb-chevron-open" : ""}
                          aria-hidden="true"
                        />
                      </button>

                      {/* ACCIONES DEL MENÚ */}

                      {puedeGestionar && (
                        <div className="gb-actions">
                          <button
                            type="button"
                            className="gb-outline"
                            disabled={procesando}
                            onClick={() =>
                              abrirFormulario("submenu", "crear", null, menu.id)
                            }
                          >
                            <Plus size={15} />
                            Submenú
                          </button>

                          <div
                            className="gb-order-actions"
                            aria-label="Orden del menú"
                          >
                            <button
                              type="button"
                              disabled={procesando || indiceMenu === 0}
                              title="Subir menú"
                              aria-label={`Subir ${menu.titulo}`}
                              onClick={() => mover("menu", menu, -1)}
                            >
                              <ArrowUp size={16} />
                            </button>

                            <button
                              type="button"
                              disabled={
                                procesando || indiceMenu === menus.length - 1
                              }
                              title="Bajar menú"
                              aria-label={`Bajar ${menu.titulo}`}
                              onClick={() => mover("menu", menu, 1)}
                            >
                              <ArrowDown size={16} />
                            </button>
                          </div>

                          <button
                            type="button"
                            disabled={procesando}
                            title="Editar menú"
                            aria-label={`Editar ${menu.titulo}`}
                            onClick={() =>
                              abrirFormulario("menu", "editar", menu)
                            }
                          >
                            <Pencil size={16} />
                          </button>

                          <button
                            type="button"
                            disabled={procesando || hijos.length > 0}
                            title={
                              hijos.length > 0
                                ? "Este menú contiene submenús."
                                : "Eliminar menú"
                            }
                            aria-label={`Eliminar ${menu.titulo}`}
                            onClick={() =>
                              setConfirmacion({
                                tipo: "menu",
                                registro: menu,
                              })
                            }
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* SUBMENÚS */}

                    {abierto && (
                      <div
                        id={`gb-menu-${menu.id}`}
                        className="gb-submenu-panel"
                      >
                        {hijos.length === 0 ? (
                          <p className="gb-no-submenu">
                            Este menú todavía no tiene submenús.
                          </p>
                        ) : (
                          hijos.map((submenu, indiceSubmenu) => (
                            <div className="gb-submenu" key={submenu.id}>
                              <div className="gb-submenu-info">
                                <FileText size={17} aria-hidden="true" />

                                <span>{submenu.titulo}</span>
                              </div>

                              {puedeGestionar && (
                                <div className="gb-actions">
                                  <div
                                    className="gb-order-actions"
                                    aria-label="Orden del submenú"
                                  >
                                    <button
                                      type="button"
                                      disabled={
                                        procesando || indiceSubmenu === 0
                                      }
                                      title="Subir submenú"
                                      aria-label={`Subir ${submenu.titulo}`}
                                      onClick={() =>
                                        mover("submenu", submenu, -1)
                                      }
                                    >
                                      <ArrowUp size={15} />
                                    </button>

                                    <button
                                      type="button"
                                      disabled={
                                        procesando ||
                                        indiceSubmenu === hijos.length - 1
                                      }
                                      title="Bajar submenú"
                                      aria-label={`Bajar ${submenu.titulo}`}
                                      onClick={() =>
                                        mover("submenu", submenu, 1)
                                      }
                                    >
                                      <ArrowDown size={15} />
                                    </button>
                                  </div>

                                  <button
                                    type="button"
                                    disabled={procesando}
                                    title="Editar submenú"
                                    aria-label={`Editar ${submenu.titulo}`}
                                    onClick={() =>
                                      abrirFormulario(
                                        "submenu",
                                        "editar",
                                        submenu,
                                      )
                                    }
                                  >
                                    <Pencil size={15} />
                                  </button>

                                  <button
                                    type="button"
                                    disabled={procesando}
                                    title="Eliminar submenú"
                                    aria-label={`Eliminar ${submenu.titulo}`}
                                    onClick={() =>
                                      setConfirmacion({
                                        tipo: "submenu",
                                        registro: submenu,
                                      })
                                    }
                                  >
                                    <Trash2 size={15} />
                                  </button>
                                </div>
                              )}
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <Link className="gb-back gb-footer-back" href="/publicaciones">
          <ArrowLeft size={17} />
          Volver a Publicaciones
        </Link>
      </div>

      {/* CREAR / EDITAR */}

      {formulario && (
        <div className="gb-overlay">
          <form
            className="gb-dialog"
            onSubmit={guardar}
            aria-labelledby="gb-form-title"
            aria-modal="true"
            role="dialog"
          >
            <div className="gb-dialog-top">
              <div>
                <p className="bp-eyebrow">
                  {formulario.tipo === "menu"
                    ? "GESTIÓN DE MENÚS"
                    : "GESTIÓN DE SUBMENÚS"}
                </p>

                <h2 id="gb-form-title">
                  {formulario.accion === "crear" ? "Nuevo" : "Editar"}{" "}
                  {formulario.tipo === "menu" ? "menú" : "submenú"}
                </h2>
              </div>

              <button
                type="button"
                disabled={procesando}
                aria-label="Cerrar ventana"
                onClick={cerrarFormulario}
              >
                <X size={19} />
              </button>
            </div>

            <div className="gb-dialog-content">
              <label htmlFor="gb-nombre">
                Nombre del {formulario.tipo === "menu" ? "menú" : "submenú"}
              </label>

              <input
                id="gb-nombre"
                autoFocus
                required
                maxLength={160}
                minLength={2}
                disabled={procesando}
                value={nombre}
                onChange={(evento) => {
                  setNombre(evento.target.value);

                  setErrorFormulario("");
                }}
                placeholder={
                  formulario.tipo === "menu"
                    ? "Nombre del menú"
                    : "Nombre del submenú"
                }
              />

              {errorFormulario && (
                <div className="gb-alert gb-form-alert" role="alert">
                  {errorFormulario}
                </div>
              )}
            </div>

            <footer className="gb-dialog-footer">
              <button
                type="button"
                className="gb-outline"
                disabled={procesando}
                onClick={cerrarFormulario}
              >
                Cancelar
              </button>

              <button
                type="submit"
                className="bp-primary"
                disabled={procesando || nombre.trim().length < 2}
              >
                {procesando ? (
                  <LoaderCircle size={16} className="bp-spin" />
                ) : (
                  <Check size={16} />
                )}

                {formulario.accion === "crear" ? "Crear" : "Guardar cambios"}
              </button>
            </footer>
          </form>
        </div>
      )}

      {/* CONFIRMACIÓN DE ELIMINACIÓN */}

      {confirmacion && (
        <div className="gb-overlay">
          <section
            className="gb-dialog gb-confirm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="gb-confirm-title"
          >
            <div className="gb-dialog-content">
              <div className="gb-danger-icon">
                <Trash2 size={22} />
              </div>

              <h2 id="gb-confirm-title">
                Eliminar {confirmacion.tipo === "menu" ? "menú" : "submenú"}
              </h2>

              <p>
                ¿Desea eliminar «{confirmacion.registro.titulo}
                »? Esta acción no se puede deshacer.
              </p>
            </div>

            <footer className="gb-dialog-footer">
              <button
                type="button"
                className="gb-outline"
                disabled={procesando}
                onClick={() => setConfirmacion(null)}
              >
                Cancelar
              </button>

              <button
                type="button"
                className="gb-danger-button"
                disabled={procesando}
                onClick={eliminar}
              >
                {procesando ? (
                  <LoaderCircle size={16} className="bp-spin" />
                ) : (
                  <Trash2 size={16} />
                )}
                Eliminar
              </button>
            </footer>
          </section>
        </div>
      )}
    </main>
  );
}
