"use client";

import { useCallback, useEffect, useState } from "react";

import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  CircleAlert,
  Info,
  Eye,
  EyeOff,
  Award,
  BriefcaseBusiness,
  CalendarDays,
  ClipboardCheck,
  Compass,
  FileText,
  FlaskConical,
  HeartHandshake,
  House,
  Library,
  Lightbulb,
  Route,
  Target,
  UserRound,
  UsersRound,
  Newspaper,
  FolderOpen,
  GraduationCap,
  Landmark,
  LayoutGrid,
  LoaderCircle,
  LockKeyhole,
  MessagesSquare,
  Pencil,
  Plus,
  Save,
  Trash2,
  X,
} from "lucide-react";

import { supabase } from "@/lib/supabaseClient";

import "./GestionMenus.css";

// =====================================================
// TIPOS
// =====================================================

type Ambito = "universidad" | "carrera" | "proyecto_vida";

type Rol = "admin_general" | "admin_carrera" | null;

type Nivel = "menu" | "submenu";

type TipoDestino = "publicaciones" | "funcion" | "enlace";

type Dimension = {
  id: number;
  ambito: string;
  titulo: string;
};

type Menu = {
  id: number;
  menu_id: number | null;
  slug: string;
  titulo: string;
  orden: number;
  activo: boolean;
  icono: string;
  tipo_destino: TipoDestino;
  ruta: string | null;
};

type Submenu = {
  id: number;
  menu_id: number;
  titulo: string;
  orden: number;
  activo: boolean;
  ruta: string | null;
};

type Edicion = {
  nivel: Nivel;
  id: number | null;
  padreId: number;
  titulo: string;
  icono: string;
  tipoDestino: TipoDestino;
  ruta: string;
};

type ResumenEliminacion = {
  id: number;
  nivel: Nivel;
  titulo: string;
  activo: boolean;
  submenus: number;
  publicaciones: number;
  publicaciones_antiguas: number;
  comentarios: number;
  valoraciones: number;
};
type Eliminacion = {
  nivel: Nivel;
  id: number;
  titulo: string;
  resumen?: ResumenEliminacion;
};

type FuncionDisponible = {
  nombre: string;
  descripcion: string;
  ruta: string;
  ambito: Ambito;
  disponible: boolean;
};

// =====================================================
// CATÁLOGO DE FUNCIONALIDADES
// =====================================================

const FUNCIONALIDADES: FuncionDisponible[] = [
  {
    nombre: "Foro general UNI",
    descripcion: "Conversaciones dirigidas a toda la comunidad estudiantil.",
    ruta: "/foros/general",
    ambito: "universidad",
    disponible: true,
  },
  {
    nombre: "Foro de mi carrera",
    descripcion: "Conversaciones dirigidas a los estudiantes de su carrera.",
    ruta: "/foros/carrera",
    ambito: "carrera",
    disponible: true,
  },
  {
    nombre: "Mi Camino",
    descripcion:
      "Acceso a la visión, objetivos, metas, actividades y avances personales del estudiante.",
    ruta: "/mi-camino",
    ambito: "proyecto_vida",
    disponible: true,
  },
];

// =====================================================
// TIPOS DE ACCESO DISPONIBLES EN LA INTERFAZ
// =====================================================

const TIPOS_DESTINO = [
  {
    valor: "publicaciones" as TipoDestino,
    nombre: "Publicaciones",
    descripcion: "Contenidos informativos y formativos.",
    icono: BookOpen,
  },
  {
    valor: "funcion" as TipoDestino,
    nombre: "Funcionalidad del aplicativo",
    descripcion: "Acceso directo a un módulo de Brújula UNI.",
    icono: LayoutGrid,
  },
];

// =====================================================
// UTILIDADES
// =====================================================

const CATALOGO_ICONOS = [
  { id: "folder-open", nombre: "General", Icono: FolderOpen },
  { id: "house", nombre: "Inicio", Icono: House },
  { id: "book-open", nombre: "Educación", Icono: BookOpen },
  { id: "compass", nombre: "Orientación", Icono: Compass },
  { id: "users-round", nombre: "Comunidad", Icono: UsersRound },
  { id: "newspaper", nombre: "Noticias", Icono: Newspaper },
  { id: "messages-square", nombre: "Foros", Icono: MessagesSquare },
  { id: "graduation-cap", nombre: "Formación", Icono: GraduationCap },
  { id: "route", nombre: "Trayectorias", Icono: Route },
  {
    id: "briefcase-business",
    nombre: "Empleabilidad",
    Icono: BriefcaseBusiness,
  },
  { id: "clipboard-check", nombre: "Autoevaluación", Icono: ClipboardCheck },
  { id: "library", nombre: "Biblioteca", Icono: Library },
  { id: "calendar-days", nombre: "Calendario", Icono: CalendarDays },
  { id: "flask-conical", nombre: "Investigación", Icono: FlaskConical },
  { id: "award", nombre: "Reconocimientos", Icono: Award },
  { id: "heart-handshake", nombre: "Bienestar", Icono: HeartHandshake },
  { id: "lightbulb", nombre: "Innovación", Icono: Lightbulb },
  { id: "user-round", nombre: "Desarrollo personal", Icono: UserRound },
  { id: "target", nombre: "Objetivos", Icono: Target },
  { id: "file-text", nombre: "Documentos", Icono: FileText },
];

function obtenerIcono(id: string | null | undefined) {
  return CATALOGO_ICONOS.find((item) => item.id === id) ?? CATALOGO_ICONOS[0];
}

function esMenu(registro: Menu | Submenu): registro is Menu {
  return "tipo_destino" in registro;
}

function esInicio(menu: Menu) {
  return menu.slug === "inicio-brujula";
}

function esAccesoDirecto(menu: Menu) {
  return menu.tipo_destino !== "publicaciones";
}

function obtenerFuncion(ruta: string | null) {
  return FUNCIONALIDADES.find((funcion) => funcion.ruta === ruta);
}

function nombreDestino(menu: Menu) {
  if (menu.tipo_destino === "funcion") {
    const funcion = obtenerFuncion(menu.ruta);

    return funcion
      ? `Acceso funcional · ${funcion.nombre}`
      : "Acceso funcional";
  }

  // Compatibilidad con configuraciones existentes.
  if (menu.tipo_destino === "enlace") {
    return "Enlace externo";
  }

  return "Publicaciones";
}

// =====================================================
// PÁGINA PRINCIPAL
// =====================================================

export default function GestionMenusPage() {
  const [rol, setRol] = useState<Rol>(null);
  const [verificando, setVerificando] = useState(true);
  const [cargando, setCargando] = useState(true);
  const [ocupado, setOcupado] = useState(false);

  const [ambito, setAmbito] = useState<Ambito>("universidad");

  const [dimensiones, setDimensiones] = useState<Dimension[]>([]);
  const [menus, setMenus] = useState<Menu[]>([]);
  const [submenus, setSubmenus] = useState<Submenu[]>([]);

  const [abiertos, setAbiertos] = useState<number[]>([]);

  const [edicion, setEdicion] = useState<Edicion | null>(null);

  const [eliminacion, setEliminacion] = useState<Eliminacion | null>(null);

  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");
  const [errorEliminacion, setErrorEliminacion] = useState("");

  useEffect(() => {
    if (!mensaje) return;
    const timer = window.setTimeout(() => setMensaje(""), 5000);
    return () => window.clearTimeout(timer);
  }, [mensaje]);

  // =====================================================
  // IDENTIFICAR ADMINISTRADOR
  // =====================================================

  useEffect(() => {
    let vigente = true;

    async function identificar() {
      try {
        const { data, error: fallo } = await supabase.rpc(
          "brujula_admin_actual",
        );

        if (!vigente) return;

        const admin = Array.isArray(data) ? data[0] : data;

        setRol(
          !fallo && ["admin_general", "admin_carrera"].includes(admin?.rol)
            ? admin.rol
            : null,
        );
      } catch {
        if (vigente) setRol(null);
      } finally {
        if (vigente) {
          setVerificando(false);
        }
      }
    }

    void identificar();

    return () => {
      vigente = false;
    };
  }, []);

  // =====================================================
  // CONSULTAR ESTRUCTURA DE NAVEGACIÓN
  // =====================================================

  const cargar = useCallback(async () => {
    setCargando(true);

    try {
      const [a, b, c] = await Promise.all([
        supabase
          .from("brujula_menu_config")
          .select("id,ambito,titulo")
          .order("orden")
          .order("id"),

        supabase
          .from("brujula_submenu_config")
          .select("id,menu_id,slug,titulo,orden,activo,tipo_destino,ruta,icono")
          .order("orden")
          .order("id"),

        supabase
          .from("brujula_submenu_detalle_config")
          .select("id,menu_id,titulo,orden,activo,ruta")
          .order("orden")
          .order("id"),
      ]);

      if (a.error || b.error || c.error) {
        throw a.error ?? b.error ?? c.error;
      }

      setDimensiones((a.data ?? []) as Dimension[]);
      setMenus((b.data ?? []) as Menu[]);
      setSubmenus((c.data ?? []) as Submenu[]);

      return true;
    } catch (fallo) {
      console.error("Error al consultar los menús:", fallo);

      setError("No fue posible consultar los menús. Inténtelo nuevamente.");

      return false;
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    if (rol === "admin_general") {
      void cargar();
    } else if (!verificando) {
      setCargando(false);
    }
  }, [rol, verificando, cargar]);

  // =====================================================
  // ORGANIZACIÓN DE LOS MENÚS
  // =====================================================

  const dimension = dimensiones.find((d) => d.ambito === ambito);

  const menusVisibles = dimension
    ? menus.filter((m) => m.menu_id === dimension.id)
    : [];

  const gestionIntegral = ambito === "universidad" || ambito === "carrera";

  const pendientes = menus.filter((m) => m.menu_id === null);

  const hijos = (id: number) => submenus.filter((s) => s.menu_id === id);

  const menuEnEdicion =
    edicion?.nivel === "menu" && edicion.id !== null
      ? menus.find((menu) => menu.id === edicion.id)
      : undefined;

  const dimensionEdicion = dimensiones.find((d) => d.id === edicion?.padreId);

  const funcionalidadesEdicion = FUNCIONALIDADES.filter(
    (funcion) => funcion.ambito === dimensionEdicion?.ambito,
  );

  // Los menús especiales y aquellos que contienen
  // submenús conservan su configuración actual.

  const destinoProtegido = Boolean(
    menuEnEdicion &&
    (esInicio(menuEnEdicion) ||
      hijos(menuEnEdicion.id).length > 0 ||
      menuEnEdicion.tipo_destino === "enlace" ||
      (menuEnEdicion.tipo_destino === "publicaciones" &&
        Boolean(menuEnEdicion.ruta?.trim())) ||
      (menuEnEdicion.tipo_destino === "funcion" &&
        !obtenerFuncion(menuEnEdicion.ruta))),
  );

  const destinoModificado = Boolean(
    edicion?.nivel === "menu" &&
    (edicion.tipoDestino !== (menuEnEdicion?.tipo_destino ?? "publicaciones") ||
      edicion.ruta.trim() !== (menuEnEdicion?.ruta ?? "")),
  );

  const funcionElegida = obtenerFuncion(edicion?.ruta ?? null);

  const destinoPendiente = Boolean(
    edicion?.nivel === "menu" &&
    destinoModificado &&
    ((edicion.tipoDestino === "funcion" && !funcionElegida?.disponible) ||
      edicion.tipoDestino === "enlace"),
  );

  function limpiarAvisos() {
    setError("");
    setMensaje("");
  }

  // =====================================================
  // ABRIR EDITOR
  // =====================================================

  function abrirEditor(
    nivel: Nivel,
    padreId: number,
    registro?: Menu | Submenu,
  ) {
    if (ocupado) return;

    limpiarAvisos();

    if (nivel === "submenu" && !registro) {
      const padre = menus.find((menu) => menu.id === padreId);

      if (!padre || esAccesoDirecto(padre) || (gestionIntegral && !padre.activo)) {
        setError("Active el menú para añadir submenús, si admite contenidos.");
        return;
      }
    }

    setEdicion({
      nivel,
      padreId,
      id: registro?.id ?? null,
      titulo: registro?.titulo ?? "",
      icono: registro && esMenu(registro) ? registro.icono : "folder-open",
      tipoDestino:
        registro && esMenu(registro) ? registro.tipo_destino : "publicaciones",
      ruta: registro?.ruta ?? "",
    });
  }

  function alternar(id: number) {
    setAbiertos((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  // =====================================================
  // CAMBIAR TIPO DE DESTINO
  // =====================================================

  function cambiarTipoDestino(tipo: TipoDestino) {
    if (!edicion || ocupado || destinoProtegido || edicion.nivel !== "menu") {
      return;
    }

    // Los enlaces externos no se configuran
    // desde esta versión del formulario.
    if (tipo === "enlace") return;

    limpiarAvisos();

    const funcionInicial =
      funcionalidadesEdicion.length === 1 ? funcionalidadesEdicion[0].ruta : "";

    setEdicion({
      ...edicion,
      tipoDestino: tipo,
      ruta: tipo === "funcion" ? funcionInicial : "",
    });
  }

  // =====================================================
  // GUARDAR MENÚ O SUBMENÚ
  // =====================================================

  async function guardar() {
    if (!edicion || ocupado || rol !== "admin_general") {
      return;
    }

    const titulo = edicion.titulo.trim();

    if (
      edicion.nivel === "menu" &&
      !CATALOGO_ICONOS.some((item) => item.id === edicion.icono) &&
      edicion.icono !== menuEnEdicion?.icono
    ) {
      setError("Seleccione un icono del catálogo.");
      return;
    }

    if (titulo.length < 2 || titulo.length > 160) {
      setError("El nombre debe contener entre 2 y 160 caracteres.");

      return;
    }

    // VALIDACIONES DEL DESTINO

    if (edicion.nivel === "menu") {
      if (destinoProtegido && destinoModificado) {
        setError("Este menú debe conservar su destino actual.");
        return;
      }

      if (
        edicion.tipoDestino !== "publicaciones" &&
        edicion.id !== null &&
        hijos(edicion.id).length > 0 &&
        destinoModificado
      ) {
        setError("No se puede convertir un menú que contiene submenús.");

        return;
      }

      if (destinoModificado) {
        if (edicion.tipoDestino === "funcion") {
          const funcion = obtenerFuncion(edicion.ruta.trim());

          if (!funcion) {
            setError("Seleccione una funcionalidad del aplicativo.");

            return;
          }

          if (funcion.ambito !== dimensionEdicion?.ambito) {
            setError("La funcionalidad no corresponde a esta sección.");

            return;
          }

          if (!funcion.disponible) {
            setError("Esta funcionalidad aún no está disponible.");

            return;
          }

          const duplicado = menus.some(
            (menu) =>
              menu.id !== edicion.id &&
              menu.tipo_destino === "funcion" &&
              menu.ruta === funcion.ruta,
          );

          if (duplicado) {
            setError("Ya existe un acceso asociado a esta funcionalidad.");

            return;
          }
        }

        if (edicion.tipoDestino === "enlace") {
          setError("Este tipo de acceso no está disponible.");
          return;
        }
      }
    }

    if (edicion.nivel === "submenu" && edicion.id === null) {
      const padre = menus.find((menu) => menu.id === edicion.padreId);

      if (!padre || esAccesoDirecto(padre) || (gestionIntegral && !padre.activo)) {
        setError("Active el menú para añadir submenús, si admite contenidos.");
        return;
      }
    }

    setOcupado(true);
    limpiarAvisos();

    try {
      const tabla =
        edicion.nivel === "menu"
          ? "brujula_submenu_config"
          : "brujula_submenu_detalle_config";

      let consulta;

      const datosDestino =
        edicion.nivel === "menu"
          ? {
              tipo_destino: edicion.tipoDestino,
              ruta: edicion.ruta.trim() || null,
            }
          : {};

      // CREAR

      if (edicion.id === null) {
        const hermanos =
          edicion.nivel === "menu"
            ? menus.filter((menu) => menu.menu_id === edicion.padreId)
            : hijos(edicion.padreId);

        const orden = Math.max(0, ...hermanos.map((item) => item.orden)) + 1;

        consulta = supabase
          .from(tabla)
          .insert({
            menu_id: edicion.padreId,
            titulo,
            orden,
            activo: true,
            ...(edicion.nivel === "menu"
              ? {
                  slug: `menu-${crypto.randomUUID()}`,
                  icono: edicion.icono,
                  ...datosDestino,
                }
              : {}),
          })
          .select("id")
          .single();
      } else {
        // EDITAR
        // No modificar el destino cuando solamente
        // se actualiza el nombre.

        consulta = supabase
          .from(tabla)
          .update({
            titulo,
            ...(edicion.nivel === "menu" ? { icono: edicion.icono } : {}),
            ...(destinoModificado ? datosDestino : {}),
          })
          .eq("id", edicion.id)
          .eq("menu_id", edicion.padreId)
          .select("id")
          .single();
      }

      const { error: fallo } = await consulta;

      if (fallo) throw fallo;

      if (await cargar()) {
        if (edicion.nivel === "submenu") {
          setAbiertos((prev) => [...new Set([...prev, edicion.padreId])]);
        }

        if (
          edicion.nivel === "menu" &&
          edicion.id !== null &&
          edicion.tipoDestino !== "publicaciones"
        ) {
          setAbiertos((prev) => prev.filter((id) => id !== edicion.id));
        }

        setEdicion(null);

        setMensaje("Los cambios se guardaron correctamente.");
      }
    } catch (fallo) {
      console.error("Error al guardar:", fallo);
      setError("No fue posible guardar los cambios.");
    } finally {
      setOcupado(false);
    }
  }

  // =====================================================
  // CAMBIAR UBICACIÓN DEL MENÚ
  // =====================================================

  async function cambiarUbicacion(menu: Menu, destinoId: number) {
    if (ocupado || menu.menu_id === destinoId || rol !== "admin_general") {
      return;
    }

    const destino = dimensiones.find((d) => d.id === destinoId);

    if (!destino) return;

    if (esInicio(menu)) {
      setError("El acceso Inicio debe conservar su ubicación.");

      return;
    }

    if (menu.tipo_destino === "funcion") {
      const funcion = obtenerFuncion(menu.ruta);

      if (!funcion || funcion.ambito !== destino.ambito) {
        setError(
          "La funcionalidad debe permanecer en su sección correspondiente.",
        );

        return;
      }
    }

    setOcupado(true);
    limpiarAvisos();

    try {
      const ordenDestino =
        Math.max(
          0,
          ...menus.filter((m) => m.menu_id === destinoId).map((m) => m.orden),
        ) + 1;

      const { error: fallo } = await supabase
        .from("brujula_submenu_config")
        .update({
          menu_id: destinoId,
          orden: ordenDestino,
        })
        .eq("id", menu.id)
        .select("id")
        .single();

      if (fallo) throw fallo;

      if (await cargar()) {
        setMensaje(`«${menu.titulo}» se ubicó en ${destino.titulo}.`);
      }
    } catch (fallo) {
      console.error("Error al cambiar ubicación:", fallo);

      setError("No fue posible cambiar la ubicación del menú.");
    } finally {
      setOcupado(false);
    }
  }

  // =====================================================
  // SELECTOR DE UBICACIÓN
  // =====================================================

  function SelectorUbicacion({ menu }: { menu: Menu }) {
    const ubicacionProtegida =
      esInicio(menu) || menu.tipo_destino === "funcion";

    return (
      <label className="gm-location">
        <span className="gm-location-label">Mover a</span>

        <select
          value={menu.menu_id ?? ""}
          disabled={ocupado || ubicacionProtegida}
          title={
            ubicacionProtegida
              ? "Este acceso conserva su ubicación."
              : "Cambiar ubicación"
          }
          aria-label={`Mover ${menu.titulo} a otra sección`}
          onChange={(e) => void cambiarUbicacion(menu, Number(e.target.value))}
        >
          <option value="" disabled>
            Elegir ubicación
          </option>

          {dimensiones.map((d) => (
            <option key={d.id} value={d.id}>
              {d.titulo}
            </option>
          ))}
        </select>
      </label>
    );
  }

  // =====================================================
  // ACTIVAR O DESACTIVAR
  // =====================================================

  async function alternarActivo(nivel: Nivel, registro: Menu | Submenu) {
    if (ocupado || rol !== "admin_general") {
      return;
    }

    setOcupado(true);
    limpiarAvisos();

    try {
      if (gestionIntegral) {
        const { data, error: fallo } = await supabase.rpc("brujula_gm_cambiar_estado", {
          p_nivel: nivel,
          p_id: registro.id,
          p_activo: !registro.activo,
        });
        if (fallo || data !== true) throw fallo ?? new Error("Sin cambios");
      } else {
      const tabla =
        nivel === "menu"
          ? "brujula_submenu_config"
          : "brujula_submenu_detalle_config";

      const { error: fallo } = await supabase
        .from(tabla)
        .update({
          activo: !registro.activo,
        })
        .eq("id", registro.id)
        .select("id")
        .single();

      if (fallo) throw fallo;

      }

      if (await cargar()) {
        setMensaje("La visibilidad se actualizó correctamente.");
      }
    } catch (fallo) {
      console.error("Error al cambiar visibilidad:", fallo);

      setError("No fue posible actualizar la visibilidad.");
    } finally {
      setOcupado(false);
    }
  }

  // =====================================================
  // CAMBIAR ORDEN
  // =====================================================

  async function mover(nivel: Nivel, id: number, direccion: -1 | 1) {
    if (ocupado || rol !== "admin_general") {
      return;
    }

    setOcupado(true);
    limpiarAvisos();

    try {
      const funcion =
        nivel === "menu"
          ? "brujula_mover_submenu"
          : "brujula_mover_detalle_submenu";

      const { data, error: fallo } = await supabase.rpc(funcion, {
        p_id: id,
        p_direccion: direccion,
      });

      if (fallo || data !== true) {
        throw fallo ?? new Error("Sin cambio de posición");
      }

      await cargar();
    } catch (fallo) {
      console.error("Error al cambiar orden:", fallo);

      setError("No fue posible cambiar el orden.");
    } finally {
      setOcupado(false);
    }
  }

  // =====================================================
  // ELIMINAR MENÚ O SUBMENÚ
  // =====================================================

  async function solicitarEliminacion(nivel: Nivel, registro: Menu | Submenu) {
    if (ocupado || rol !== "admin_general") return;
    limpiarAvisos();
    setErrorEliminacion("");
    if (!gestionIntegral) {
      setEliminacion({ nivel, id: registro.id, titulo: registro.titulo });
      return;
    }
    if (registro.activo !== false) return;
    setOcupado(true);
    try {
      // Normalizar menús desactivados antes de esta actualización.
      if (nivel === "menu" && hijos(registro.id).some((sub) => sub.activo !== false)) {
        const { data, error: fallo } = await supabase.rpc("brujula_gm_cambiar_estado", {
          p_nivel: nivel, p_id: registro.id, p_activo: false,
        });
        if (fallo || data !== true) throw fallo ?? new Error("Sin cambios");
        await cargar();
      }
      const { data, error: fallo } = await supabase.rpc("brujula_gm_resumen_eliminacion", {
        p_nivel: nivel, p_id: registro.id,
      });
      if (fallo || !data) throw fallo ?? new Error("Sin resumen");
      const resumen = data as ResumenEliminacion;
      setEliminacion({ nivel, id: registro.id, titulo: resumen.titulo, resumen });
    } catch (fallo) {
      console.error("Error al consultar eliminación:", fallo);
      setError("No fue posible preparar la eliminación. Inténtelo nuevamente.");
    } finally {
      setOcupado(false);
    }
  }

  async function eliminar() {
    if (!eliminacion || ocupado || rol !== "admin_general") return;
    if (!eliminacion.resumen) {
      await eliminarAnterior();
      return;
    }
    const objetivo = eliminacion;
    const resumen = objetivo.resumen!;
    if (resumen.publicaciones_antiguas > 0) return;
    setOcupado(true);
    setErrorEliminacion("");
    limpiarAvisos();
    try {
      const { data, error: fallo } = await supabase.rpc("brujula_gm_eliminar", {
        p_nivel: objetivo.nivel,
        p_id: objetivo.id,
        p_confirmacion: resumen,
      });
      if (fallo || data !== true) throw fallo ?? new Error("Sin eliminación");
      setEliminacion(null);
      if (objetivo.nivel === "menu") {
        setMenus((prev) => prev.filter((m) => m.id !== objetivo.id));
        setSubmenus((prev) => prev.filter((sub) => sub.menu_id !== objetivo.id));
        setAbiertos((prev) => prev.filter((id) => id !== objetivo.id));
      } else {
        setSubmenus((prev) => prev.filter((sub) => sub.id !== objetivo.id));
      }
      setMensaje(`«${objetivo.titulo}» se eliminó correctamente.`);
      await cargar();
    } catch (fallo) {
      console.error("Error al eliminar:", fallo);
      setErrorEliminacion("No se pudo completar la eliminación. Cierre esta ventana y vuelva a consultar los contenidos antes de intentarlo nuevamente.");
    } finally {
      setOcupado(false);
    }
  }

  async function eliminarAnterior() {
    if (!eliminacion || ocupado || rol !== "admin_general") {
      return;
    }

    const registro =
      eliminacion.nivel === "menu"
        ? menus.find((m) => m.id === eliminacion.id)
        : submenus.find((s) => s.id === eliminacion.id);

    if (!registro) return;

    if (
      registro.ruta?.trim() ||
      (esMenu(registro) && (esInicio(registro) || esAccesoDirecto(registro)))
    ) {
      setEliminacion(null);

      setError("Este elemento tiene un acceso asociado. Puede desactivarlo.");

      return;
    }

    if (eliminacion.nivel === "menu" && hijos(registro.id).length > 0) {
      setEliminacion(null);

      setError(
        "Este menú contiene submenús. Puede desactivarlo o reorganizar sus contenidos.",
      );

      return;
    }

    setOcupado(true);
    limpiarAvisos();

    try {
      const tabla =
        eliminacion.nivel === "menu"
          ? "brujula_submenu_config"
          : "brujula_submenu_detalle_config";

      const { error: fallo } = await supabase
        .from(tabla)
        .delete()
        .eq("id", eliminacion.id)
        .select("id")
        .single();

      if (fallo) throw fallo;

      if (await cargar()) {
        setEliminacion(null);
        setMensaje("Se eliminó correctamente.");
      }
    } catch (fallo) {
      console.error("Error al eliminar:", fallo);

      setError("No fue posible eliminar el elemento seleccionado.");

      setEliminacion(null);
    } finally {
      setOcupado(false);
    }
  }

  // =====================================================
  // ESTADOS INICIALES
  // =====================================================

  if (
    verificando ||
    (rol === "admin_general" && cargando && dimensiones.length === 0 && !error)
  ) {
    return (
      <main className="gm-page identidad">
        <div className="gm-state">
          <LoaderCircle className="gm-spin" size={20} />
          Cargando gestión de menús...
        </div>
      </main>
    );
  }

  if (rol !== "admin_general") {
    return (
      <main className="gm-page identidad">
        <div className="gm-state">
          <CircleAlert size={20} />
          No tiene autorización para gestionar los menús.
        </div>
      </main>
    );
  }

  // =====================================================
  // INTERFAZ PRINCIPAL
  // =====================================================

  return (
    <main className="gm-page identidad">
      <div className="gm-container">
        {/* ENCABEZADO */}

        <header className="gm-heading">
          <div>
            <p className="gm-eyebrow">Administración del aplicativo</p>

            <h1>Gestionar menús</h1>

            <p>
              Define qué opciones aparecen en la aplicación de los estudiantes y en qué orden.
            </p>
          </div>
        </header>

        {/* BLOQUES PRINCIPALES */}

        <div className="gm-tabs" aria-label="Seleccionar sección">
          <button
            type="button"
            className={ambito === "universidad" ? "is-active" : ""}
            aria-pressed={ambito === "universidad"}
            onClick={() => {
              setAmbito("universidad");
              limpiarAvisos();
            }}
          >
            <Landmark size={18} />
            Mi universidad
          </button>

          <button
            type="button"
            className={ambito === "carrera" ? "is-active" : ""}
            aria-pressed={ambito === "carrera"}
            onClick={() => {
              setAmbito("carrera");
              limpiarAvisos();
            }}
          >
            <GraduationCap size={18} />
            Mi carrera
          </button>

          <button
            type="button"
            className={ambito === "proyecto_vida" ? "is-active" : ""}
            aria-pressed={ambito === "proyecto_vida"}
            onClick={() => {
              setAmbito("proyecto_vida");
              limpiarAvisos();
            }}
          >
            <Compass size={18} />
            Mi Proyecto de Vida
          </button>
        </div>

        <div className="gm-guide">
          <Info size={18} aria-hidden="true" />
          <p>Selecciona un menú para ver sus submenús. Usa las flechas para cambiar su orden.{gestionIntegral && <> <strong>Para eliminar, primero desactiva el menú o submenú.</strong></>}</p>
        </div>

        {/* AVISOS */}

        {error && (
          <p className="gm-feedback gm-error" role="alert">
            {error}
          </p>
        )}

        {mensaje && (
          <div className="gm-toast">
            <p role="status"><Check size={18} aria-hidden="true" /> {mensaje}</p>
            <button type="button" aria-label="Cerrar aviso" onClick={() => setMensaje("")}><X size={17} /></button>
          </div>
        )}

        {/* HERRAMIENTAS */}

        <div className="gm-toolbar">
          <div>
            <h2>
              {dimension?.titulo ??
                (ambito === "universidad"
                  ? "Mi universidad"
                  : ambito === "carrera"
                    ? "Mi carrera"
                    : "Mi Proyecto de Vida")}
            </h2>

            <p>{menusVisibles.length} menús registrados</p>
          </div>

          <button
            type="button"
            className="gm-primary"
            disabled={!dimension || ocupado}
            onClick={() => dimension && abrirEditor("menu", dimension.id)}
          >
            <Plus size={17} />
            Nuevo menú
          </button>
        </div>

        {/* TARJETAS DE MENÚS */}

        <div className="gm-cards">
          {menusVisibles.map((menu, index) => {
            const entradas = hijos(menu.id);

            const abierto = abiertos.includes(menu.id);

            const accesoDirecto = esAccesoDirecto(menu);

            const permiteExpandir = !accesoDirecto || entradas.length > 0;

            const IconoMenu = obtenerIcono(menu.icono).Icono;

            return (
              <section
                key={menu.id}
                className={`gm-card ${!menu.activo ? "is-off" : ""} ${
                  accesoDirecto ? "gm-card-directa" : ""
                }`}
              >
                <div className="gm-card-head">
                  {/* IDENTIFICACIÓN DEL MENÚ */}

                  {permiteExpandir ? (
                    <button
                      type="button"
                      className="gm-card-title"
                      aria-expanded={abierto}
                      title={abierto ? "Ocultar submenús" : "Ver submenús"}
                      aria-controls={`gm-hijos-${menu.id}`}
                      onClick={() => alternar(menu.id)}
                    >
                      <span className="gm-folder">
                        <IconoMenu size={19} />
                      </span>

                      <span>
                        <strong>
                          {index + 1}. {menu.titulo}
                        </strong>

                        <small>
                          {accesoDirecto
                            ? nombreDestino(menu)
                            : `${entradas.length} ${
                                entradas.length === 1 ? "submenú" : "submenús"
                              }`}
                          <span className="gm-state-separator"> · </span><span className={`gm-visibility ${menu.activo ? "is-visible" : "is-hidden"}`}>{menu.activo ? <Eye size={13} /> : <EyeOff size={13} />}{menu.activo ? "Visible" : "Oculto"}</span>
                        </small>
                      </span>

                      {abierto ? (
                        <ChevronUp size={18} />
                      ) : (
                        <ChevronDown size={18} />
                      )}
                    </button>
                  ) : (
                    <div className="gm-card-title gm-card-title-static">
                      <span className="gm-folder gm-folder-directa">
                        <IconoMenu size={19} />
                      </span>

                      <span>
                        <strong>
                          {index + 1}. {menu.titulo}
                        </strong>

                        <small className="gm-destino-caption">
                          {nombreDestino(menu)}
                          <span className="gm-state-separator"> · </span><span className={`gm-visibility ${menu.activo ? "is-visible" : "is-hidden"}`}>{menu.activo ? <Eye size={13} /> : <EyeOff size={13} />}{menu.activo ? "Visible" : "Oculto"}</span>
                        </small>
                      </span>
                    </div>
                  )}

                  {/* ACCIONES */}

                  <div className="gm-card-actions">
                    <SelectorUbicacion menu={menu} />

                    {!accesoDirecto && (
                      <button
                        type="button"
                        className="gm-add"
                        title={gestionIntegral && !menu.activo ? "Activa el menú para añadir submenús" : "Añadir submenú"}
                        disabled={ocupado || (gestionIntegral && !menu.activo)}
                        onClick={() => abrirEditor("submenu", menu.id)}
                      >
                        <Plus size={15} />
                        Submenú
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={ocupado || index === 0}
                      title="Subir"
                      aria-label={`Subir ${menu.titulo}`}
                      onClick={() => void mover("menu", menu.id, -1)}
                    >
                      <ArrowUp size={16} />
                    </button>

                    <button
                      type="button"
                      disabled={ocupado || index === menusVisibles.length - 1}
                      title="Bajar"
                      aria-label={`Bajar ${menu.titulo}`}
                      onClick={() => void mover("menu", menu.id, 1)}
                    >
                      <ArrowDown size={16} />
                    </button>

                    <button
                      type="button"
                      disabled={ocupado}
                      onClick={() => abrirEditor("menu", menu.menu_id!, menu)}
                    >
                      <Pencil size={15} />
                      Editar
                    </button>

                    <button
                      type="button"
                      disabled={ocupado}
                      className="gm-visibility-action"
                      title={menu.activo ? "Ocultar menú en la aplicación" : "Mostrar menú en la aplicación"}
                      onClick={() => void alternarActivo("menu", menu)}
                    >
                      {menu.activo ? "Desactivar" : "Activar"}
                    </button>

                    <button
                      type="button"
                      className="gm-danger"
                      disabled={ocupado || (gestionIntegral ? menu.activo !== false : accesoDirecto || esInicio(menu) || Boolean(menu.ruta?.trim()))}
                      title={gestionIntegral ? (menu.activo ? "Primero desactive el menú" : "Eliminar menú") : "Eliminar menú"}
                      onClick={() => void solicitarEliminacion("menu", menu)}
                    >
                      <Trash2 size={15} />
                      Eliminar
                    </button>
                  </div>
                </div>

                {/* SUBMENÚS */}

                {abierto && permiteExpandir && (
                  <div id={`gm-hijos-${menu.id}`} className="gm-card-body">
                    {entradas.length === 0 ? (
                      <p className="gm-empty">
                        Este menú aún no tiene submenús.
                      </p>
                    ) : (
                      entradas.map((sub, j) => (
                        <div className="gm-subrow" key={sub.id}>
                          <div className="gm-subname">
                            <span className="gm-subnum">{j + 1}.</span>

                            <span>{sub.titulo}</span>

                            <small className={`gm-visibility ${menu.activo && sub.activo ? "is-visible" : "is-hidden"}`}>{menu.activo && sub.activo ? <Eye size={13} /> : <EyeOff size={13} />}{menu.activo && sub.activo ? "Visible" : "Oculto"}</small>
                          </div>

                          <div className="gm-subactions">
                            <button
                              type="button"
                              disabled={ocupado || j === 0}
                              title="Subir"
                              aria-label={`Subir ${sub.titulo}`}
                              onClick={() => void mover("submenu", sub.id, -1)}
                            >
                              <ArrowUp size={15} />
                            </button>

                            <button
                              type="button"
                              disabled={ocupado || j === entradas.length - 1}
                              title="Bajar"
                              aria-label={`Bajar ${sub.titulo}`}
                              onClick={() => void mover("submenu", sub.id, 1)}
                            >
                              <ArrowDown size={15} />
                            </button>

                            <button
                              type="button"
                              disabled={ocupado}
                              onClick={() =>
                                abrirEditor("submenu", menu.id, sub)
                              }
                            >
                              <Pencil size={14} />
                              Editar
                            </button>

                            <button
                              type="button"
                              className="gm-visibility-action"
                              title={gestionIntegral && !menu.activo && !sub.activo ? "Activa primero el menú principal" : sub.activo ? "Ocultar submenú" : "Mostrar submenú"}
                              disabled={ocupado || (gestionIntegral && !menu.activo && !sub.activo)}
                              onClick={() =>
                                void alternarActivo("submenu", sub)
                              }
                            >
                              {sub.activo ? "Desactivar" : "Activar"}
                            </button>

                            <button
                              type="button"
                              className="gm-danger"
                              disabled={ocupado || (gestionIntegral ? sub.activo !== false : Boolean(sub.ruta?.trim()))}
                              title={gestionIntegral && sub.activo ? "Primero desactive el submenú" : "Eliminar submenú"}
                              onClick={() => void solicitarEliminacion("submenu", sub)}
                            >
                              <Trash2 size={14} />
                              Eliminar
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </section>
            );
          })}

          {!cargando && menusVisibles.length === 0 && (
            <p className="gm-empty gm-empty-page">
              Todavía no hay menús en esta sección.
            </p>
          )}
        </div>

        {/* MENÚS PENDIENTES DE UBICACIÓN */}

        {pendientes.length > 0 && (
          <section className="gm-pending">
            <div className="gm-pending-head">
              <h2>Menús pendientes de ubicar</h2>

              <p>Seleccione la sección a la que pertenece cada menú.</p>
            </div>

            {pendientes.map((menu) => (
              <div className="gm-pending-row" key={menu.id}>
                <div className="gm-pending-title">
                  <strong>{menu.titulo}</strong>

                  <small>
                    {esAccesoDirecto(menu)
                      ? nombreDestino(menu)
                      : `${hijos(menu.id).length} submenús existentes`}
                  </small>
                </div>

                <SelectorUbicacion menu={menu} />
              </div>
            ))}
          </section>
        )}
      </div>

      {/* =================================================
          MODAL DE CREACIÓN Y EDICIÓN
          ================================================= */}

      {edicion && (
        <div
          className="gm-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !ocupado) {
              setEdicion(null);
            }
          }}
        >
          <section
            className={`gm-modal ${
              edicion.nivel === "menu" ? "gm-modal-destino" : ""
            }`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="gm-modal-title"
          >
            <div className="gm-modal-head">
              <h2 id="gm-modal-title">
                {edicion.id === null ? "Nuevo" : "Editar"}{" "}
                {edicion.nivel === "menu" ? "menú" : "submenú"}
              </h2>

              <button
                type="button"
                disabled={ocupado}
                aria-label="Cerrar"
                onClick={() => setEdicion(null)}
              >
                <X size={19} />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void guardar();
              }}
            >
              <label className="gm-field">
                Nombre del {edicion.nivel === "menu" ? "menú" : "submenú"}
                <input
                  autoFocus
                  maxLength={160}
                  value={edicion.titulo}
                  disabled={ocupado}
                  onChange={(e) =>
                    setEdicion({
                      ...edicion,
                      titulo: e.target.value,
                    })
                  }
                  placeholder="Escriba el nombre"
                  required
                />
              </label>

              {edicion.nivel === "menu" && (
                <fieldset className="gm-icon-picker" disabled={ocupado}>
                  <legend>Icono del menú</legend>
                  <div className="gm-icon-options">
                    {CATALOGO_ICONOS.map(({ id, nombre, Icono }) => (
                      <label
                        key={id}
                        className={`gm-icon-option ${edicion.icono === id ? "is-selected" : ""}`}
                      >
                        <input
                          type="radio"
                          name="icono-menu"
                          value={id}
                          checked={edicion.icono === id}
                          onChange={() => setEdicion({ ...edicion, icono: id })}
                        />
                        <Icono
                          size={23}
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                        <span>{nombre}</span>
                      </label>
                    ))}
                  </div>
                  {!CATALOGO_ICONOS.some(
                    (item) => item.id === edicion.icono,
                  ) && (
                    <p className="gm-destino-ayuda">
                      Icono existente fuera del catálogo. Puede conservarlo o
                      elegir otro.
                    </p>
                  )}
                  <div className="gm-icon-preview">
                    <span>Vista previa en la aplicación</span>
                    <div className="gm-icon-preview-card">
                      <span className="gm-icon-preview-symbol">
                        {(() => {
                          const Icono = obtenerIcono(edicion.icono).Icono;
                          return (
                            <Icono
                              size={30}
                              strokeWidth={1.75}
                              aria-hidden="true"
                            />
                          );
                        })()}
                      </span>
                      <strong>
                        {edicion.titulo.trim() || "Nombre del menú"}
                      </strong>
                    </div>
                  </div>
                </fieldset>
              )}

              {/* CONFIGURACIÓN DEL DESTINO */}

              {edicion.nivel === "menu" && (
                <div className="gm-destino-editor">
                  {/* TIPOS DE ACCESO */}

                  {edicion.tipoDestino !== "enlace" && (
                    <fieldset
                      className="gm-tipos-destino"
                      disabled={ocupado || destinoProtegido}
                    >
                      <legend>Tipo de acceso</legend>

                      {TIPOS_DESTINO.map((tipo) => {
                        const Icono = tipo.icono;

                        const seleccionado = edicion.tipoDestino === tipo.valor;

                        return (
                          <label
                            key={tipo.valor}
                            className={`gm-tipo-option ${
                              seleccionado ? "is-selected" : ""
                            }`}
                          >
                            <input
                              type="radio"
                              name="tipo-destino"
                              value={tipo.valor}
                              checked={seleccionado}
                              onChange={() => cambiarTipoDestino(tipo.valor)}
                            />

                            <span className="gm-tipo-icono">
                              <Icono size={20} />
                            </span>

                            <span className="gm-tipo-texto">
                              <strong>{tipo.nombre}</strong>

                              <small>{tipo.descripcion}</small>
                            </span>

                            <span className="gm-tipo-radio" aria-hidden="true">
                              {seleccionado && <Check size={13} />}
                            </span>
                          </label>
                        );
                      })}
                    </fieldset>
                  )}

                  {/* DESTINO PROTEGIDO */}

                  {destinoProtegido && (
                    <div className="gm-destino-nota">
                      <LockKeyhole size={16} />

                      <span>
                        {edicion.tipoDestino === "enlace"
                          ? "Este acceso conserva su configuración existente."
                          : "Este menú conserva su configuración actual para proteger los accesos y contenidos existentes."}
                      </span>
                    </div>
                  )}

                  {/* FUNCIONALIDADES */}

                  {edicion.tipoDestino === "funcion" && (
                    <div className="gm-destino-campo">
                      <label htmlFor="gm-funcion">Funcionalidad asociada</label>

                      <select
                        id="gm-funcion"
                        value={edicion.ruta}
                        disabled={ocupado || destinoProtegido}
                        onChange={(e) =>
                          setEdicion({
                            ...edicion,
                            ruta: e.target.value,
                          })
                        }
                      >
                        <option value="">Seleccione una funcionalidad</option>

                        {edicion.ruta &&
                          !funcionalidadesEdicion.some(
                            (funcion) => funcion.ruta === edicion.ruta,
                          ) && (
                            <option value={edicion.ruta}>
                              Funcionalidad existente
                            </option>
                          )}

                        {funcionalidadesEdicion.map((funcion) => (
                          <option key={funcion.ruta} value={funcion.ruta}>
                            {funcion.nombre}
                          </option>
                        ))}
                      </select>

                      {funcionElegida && (
                        <p className="gm-destino-ayuda">
                          {funcionElegida.descripcion}
                        </p>
                      )}

                      {funcionalidadesEdicion.length === 0 &&
                        !destinoProtegido && (
                          <p className="gm-destino-ayuda">
                            No hay funcionalidades disponibles para esta
                            sección.
                          </p>
                        )}
                    </div>
                  )}

                  {/* DISPONIBILIDAD */}

                  {destinoPendiente && (
                    <div className="gm-destino-nota gm-destino-pendiente">
                      <CircleAlert size={17} />

                      <span>
                        {edicion.tipoDestino === "funcion" && !funcionElegida
                          ? "Seleccione una funcionalidad para continuar."
                          : "Esta funcionalidad aún no está disponible."}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* ERRORES */}

              {error && (
                <p className="gm-feedback gm-error gm-modal-error" role="alert">
                  {error}
                </p>
              )}

              {/* ACCIONES DEL MODAL */}

              <div className="gm-modal-actions">
                <button
                  type="button"
                  className="gm-secondary"
                  disabled={ocupado}
                  onClick={() => setEdicion(null)}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="gm-primary"
                  disabled={
                    ocupado || !edicion.titulo.trim() || destinoPendiente
                  }
                >
                  {ocupado ? (
                    <LoaderCircle className="gm-spin" size={16} />
                  ) : (
                    <Save size={16} />
                  )}
                  Guardar
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* =================================================
          CONFIRMACIÓN DE ELIMINACIÓN
          ================================================= */}

      {eliminacion && (
        <div className="gm-backdrop">
          <section
            className="gm-modal"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="gm-delete-title"
            aria-describedby="gm-delete-desc"
          >
            <div className="gm-modal-head">
              <h2 id="gm-delete-title">
                ¿Eliminar {eliminacion.nivel === "menu" ? "menú" : "submenú"}?
              </h2>

              <button
                type="button"
                disabled={ocupado}
                aria-label="Cerrar"
                onClick={() => setEliminacion(null)}
              >
                <X size={19} />
              </button>
            </div>

            <div id="gm-delete-desc" className="gm-confirm gm-delete-body">
              <p>Se eliminará definitivamente <strong>{eliminacion.titulo}</strong>{eliminacion.resumen ? " y todos sus contenidos asociados." : "."}</p>
              {eliminacion.resumen && (
                <div className="gm-delete-summary">
                  {eliminacion.nivel === "menu" && <span><FolderOpen size={17} /> {eliminacion.resumen.submenus} submenús</span>}
                  <span><FileText size={17} /> {eliminacion.resumen.publicaciones} publicaciones</span>
                  {eliminacion.resumen.comentarios > 0 && <span><MessagesSquare size={17} /> {eliminacion.resumen.comentarios} comentarios</span>}
                  {eliminacion.resumen.valoraciones > 0 && <span><Award size={17} /> {eliminacion.resumen.valoraciones} valoraciones</span>}
                </div>
              )}
              <p className="gm-delete-warning"><CircleAlert size={17} /> Esta acción es permanente y no se puede deshacer.</p>
              {Boolean(eliminacion.resumen?.publicaciones_antiguas) && <p className="gm-delete-error" role="alert">Existen publicaciones antiguas que requieren revisión previa.</p>}
              {errorEliminacion && <p className="gm-delete-error" role="alert">{errorEliminacion}</p>}
            </div>

            <div className="gm-modal-actions">
              <button
                type="button"
                className="gm-secondary"
                disabled={ocupado}
                onClick={() => setEliminacion(null)}
              >
                Cancelar
              </button>

              <button
                type="button"
                className="gm-primary"
                disabled={ocupado || Boolean(eliminacion.resumen?.publicaciones_antiguas) || Boolean(errorEliminacion)}
                onClick={() => void eliminar()}
              >
                {ocupado ? (
                  <LoaderCircle className="gm-spin" size={16} />
                ) : (
                  <Trash2 size={16} />
                )}
                {ocupado ? "Eliminando..." : eliminacion.resumen ? "Eliminar todo" : "Eliminar"}
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
