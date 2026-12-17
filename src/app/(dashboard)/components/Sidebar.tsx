"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import Image from "next/image";
import Link from "next/link";

import { usePathname, useSearchParams } from "next/navigation";

import {
  ArrowLeft,
  BookOpen,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Compass,
  GraduationCap,
  House,
  Landmark,
  ListTree,
  Menu,
  MessageCircleMore,
  PanelLeftClose,
  PanelLeftOpen,
  UsersRound,
  ChartNoAxesCombined,
  X,
  type LucideIcon,
} from "lucide-react";

import { supabase } from "@/lib/supabaseClient";

import "./SidebarPanel.css";
import "./SidebarResize.css";

const ASSET_BASE = "/dashboard/brujula/uni";

const STORAGE_KEY = "brujula-uni-sidebar-compact";
const PREVIOUS_STORAGE_KEY = "brujula-uni-sidebar-width";

type RolAdmin = "admin_general" | "admin_carrera" | "mentor";

type Panel = "inicio" | "publicaciones" | null;

type Dimension = {
  id: number;
  ambito: string;
  titulo: string;
  orden: number;
  activo: boolean;
};

type MenuConfig = {
  id: number;
  menu_id: number | null;
  slug: string;
  tipo_destino: "publicaciones" | "funcion" | "enlace";
  titulo: string;
  ruta: string | null;
  orden: number;
  activo: boolean;
};

type SubmenuConfig = {
  id: number;
  menu_id: number;
  titulo: string;
  ruta: string | null;
  orden: number;
  activo: boolean;
};

// =====================================================
// UTILIDADES DE NAVEGACIÓN
// =====================================================

function normalizarRuta(ruta: string) {
  return ruta.split("?")[0].replace(/\/+$/, "") || "/";
}

function rutaSegura(ruta: string | null): ruta is string {
  if (!ruta) return false;

  const valor = ruta.trim();

  return (
    (valor.startsWith("/") && !valor.startsWith("//")) ||
    /^https:\/\/[^\s]+$/i.test(valor)
  );
}

function rutaConSubmenu(
  ruta: string | null,
  submenuId: number,
  esPublicacion: boolean,
): string | null {
  if (!rutaSegura(ruta)) {
    return esPublicacion ? `/item1?submenu=${submenuId}` : null;
  }

  const destino = ruta.trim();

  if (!esPublicacion || /^https:\/\//i.test(destino)) {
    return destino;
  }

  const [camino, consulta] = destino.split("?");

  if (normalizarRuta(camino) !== "/item1") {
    return destino;
  }

  const parametros = new URLSearchParams(consulta || "");

  parametros.delete("sub_menu_id");
  parametros.set("submenu", String(submenuId));

  return `/item1?${parametros.toString()}`;
}

// =====================================================
// IDENTIFICACIÓN DE MENÚS DE PUBLICACIONES
// =====================================================

function esMenuPublicaciones(menu: MenuConfig) {
  return (
    menu.activo &&
    menu.slug !== "inicio-brujula" &&
    menu.tipo_destino === "publicaciones"
  );
}

// =====================================================
// COMPONENTES AUXILIARES
// =====================================================

function EnlacePrincipal({
  href,
  label,
  icon: Icono,
  active,
  compact,
  onNavigate,
}: {
  href: string;
  label: string;
  icon: LucideIcon;
  active: boolean;
  compact: boolean;
  onNavigate: () => void;
}) {
  return (
    <Link
      href={href}
      className={`brj-menu-link ${active ? "is-active" : ""}`}
      title={compact ? label : undefined}
      aria-label={compact ? label : undefined}
      aria-current={active ? "page" : undefined}
      onClick={onNavigate}
    >
      <Icono size={21} strokeWidth={1.8} aria-hidden="true" />

      <span className="brj-resizable-label">{label}</span>
    </Link>
  );
}

function MensajePanel({ children }: { children: ReactNode }) {
  return <p className="brj-depth-message">{children}</p>;
}

// =====================================================
// SIDEBAR PRINCIPAL
// =====================================================

export default function Sidebar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const rutaActual = normalizarRuta(pathname);

  const subActual = searchParams.get("submenu");
  const itemActual = searchParams.get("item");
  const tipoActual = searchParams.get("tipo");

  const ultimaRutaProcesada = useRef<string | null>(null);
  const ultimaExpansionAutomatica = useRef<string | null>(null);

  const [rol, setRol] = useState<RolAdmin | null>(null);

  const [adminId, setAdminId] = useState<number | null>(null);

  const [verificandoRol, setVerificandoRol] = useState(true);

  const [preferenciaCompacta, setPreferenciaCompacta] = useState(false);

  const [mobileOpen, setMobileOpen] = useState(false);

  const [panel, setPanel] = useState<Panel>(null);

  const [revision, setRevision] = useState(0);

  const [cargandoMenu, setCargandoMenu] = useState(true);

  const [errorMenu, setErrorMenu] = useState(false);

  const [dimensiones, setDimensiones] = useState<Dimension[]>([]);

  const [bloquesAutorizados, setBloquesAutorizados] = useState<number[]>([]);

  const [menus, setMenus] = useState<MenuConfig[]>([]);

  const [submenus, setSubmenus] = useState<SubmenuConfig[]>([]);

  const [dimensionAbierta, setDimensionAbierta] = useState<string | null>(null);

  const [menuAbierto, setMenuAbierto] = useState<number | null>(null);

  const [otrasAbiertas, setOtrasAbiertas] = useState(false);

  const [otroMenuAbierto, setOtroMenuAbierto] = useState<number | null>(null);

  const compact = preferenciaCompacta;

  // =====================================================
  // PREFERENCIA DE VISUALIZACIÓN
  // =====================================================

  useEffect(() => {
    try {
      const guardado = localStorage.getItem(STORAGE_KEY);

      if (guardado === "true" || guardado === "false") {
        setPreferenciaCompacta(guardado === "true");
      } else {
        const anterior = localStorage.getItem(PREVIOUS_STORAGE_KEY);

        if (anterior !== null && Number.isFinite(Number(anterior))) {
          setPreferenciaCompacta(Number(anterior) < 180);
        }
      }
    } catch {
      setPreferenciaCompacta(false);
    }
  }, []);

  // =====================================================
  // IDENTIFICACIÓN DEL ADMINISTRADOR
  // =====================================================

  useEffect(() => {
    let vigente = true;

    async function identificar() {
      try {
        const { data, error } = await supabase.rpc("brujula_admin_actual");
        let admin = Array.isArray(data) ? data[0] : data;
        if (error || !["admin_general", "admin_carrera"].includes(admin?.rol)) {
          const { data: mentor, error: errorMentor } = await supabase.rpc(
            "brujula_mentor_actual",
          );
          admin =
            !errorMentor &&
            mentor?.rol === "mentor" &&
            mentor.carrera_id != null &&
            mentor.gestion_id != null
              ? mentor
              : null;
        }
        if (!vigente) return;
        setAdminId(
          Number.isSafeInteger(Number(admin?.id)) && admin?.id != null
            ? Number(admin.id)
            : null,
        );
        setRol(
          admin?.rol === "admin_general" ||
            admin?.rol === "admin_carrera" ||
            admin?.rol === "mentor"
            ? admin.rol
            : null,
        );
      } catch (error) {
        console.error("No se pudo identificar al administrador:", error);

        if (vigente) {
          setRol(null);
        }
      } finally {
        if (vigente) {
          setVerificandoRol(false);
        }
      }
    }

    void identificar();

    return () => {
      vigente = false;
    };
  }, []);

  // =====================================================
  // CONSULTAR NAVEGACIÓN
  // =====================================================

  useEffect(() => {
    if (!rol || rol === "mentor") return;

    let vigente = true;

    async function cargarNavegacion() {
      setCargandoMenu(true);
      setErrorMenu(false);

      try {
        const [d, m, s, acceso] = await Promise.all([
          supabase
            .from("brujula_menu_config")
            .select("id,ambito,titulo,orden,activo")
            .order("orden")
            .order("id"),

          supabase
            .from("brujula_submenu_config")
            .select("id,menu_id,slug,titulo,tipo_destino,ruta,orden,activo")
            .eq("activo", true)
            .order("orden")
            .order("id"),

          supabase
            .from("brujula_submenu_detalle_config")
            .select("id,menu_id,titulo,ruta,orden,activo")
            .eq("activo", true)
            .order("orden")
            .order("id"),

          supabase.rpc("brujula_consultar_gestion_bloques"),
        ]);

        if (!vigente) return;

        if (d.error || m.error || s.error) {
          throw d.error ?? m.error ?? s.error;
        }

        const bloquesVisibles =
          !acceso.error && Array.isArray(acceso.data?.bloques)
            ? acceso.data.bloques
            : [];

        const idsPermitidos = bloquesVisibles
          .filter(
            (b: { id: number; ambito: string; admin_ids?: number[] }) =>
              !["universidad", "carrera", "proyecto_vida"].includes(b.ambito) &&
              (rol === "admin_general" ||
                (adminId !== null &&
                  (b.admin_ids ?? []).map(Number).includes(adminId))),
          )
          .map((b: { id: number }) => Number(b.id));

        setBloquesAutorizados(idsPermitidos);

        const dimensionesBase = (d.data ?? []) as Dimension[];

        const idsDimension = new Set(dimensionesBase.map((b) => Number(b.id)));

        const adicionales = bloquesVisibles
          .filter(
            (b: Dimension) =>
              idsPermitidos.includes(Number(b.id)) &&
              !idsDimension.has(Number(b.id)),
          )
          .map((b: Dimension) => ({
            id: Number(b.id),
            ambito: b.ambito,
            titulo: b.titulo,
            orden: Number(b.orden ?? 0),
            activo: Boolean(b.activo),
          }));

        setDimensiones(
          [...dimensionesBase, ...adicionales].sort(
            (a, b) => a.orden - b.orden || a.id - b.id,
          ),
        );

        setMenus((m.data ?? []) as MenuConfig[]);

        setSubmenus((s.data ?? []) as SubmenuConfig[]);
      } catch (error) {
        if (!vigente) return;

        console.error("No se pudieron cargar las secciones:", error);

        setErrorMenu(true);
      } finally {
        if (vigente) {
          setCargandoMenu(false);
        }
      }
    }

    void cargarNavegacion();

    return () => {
      vigente = false;
    };
  }, [rol, adminId, revision]);

  // =====================================================
  // SINCRONIZACIÓN DE CAMBIOS
  // =====================================================

  useEffect(() => {
    const actualizar = () => setRevision((n) => n + 1);

    window.addEventListener("brujula:inicio-actualizado", actualizar);

    window.addEventListener("brujula:publicaciones-actualizadas", actualizar);

    return () => {
      window.removeEventListener("brujula:inicio-actualizado", actualizar);

      window.removeEventListener(
        "brujula:publicaciones-actualizadas",
        actualizar,
      );
    };
  }, []);

  // =====================================================
  // MENÚ ESPECIAL DE INICIO
  // =====================================================

  const menuInicio = useMemo(
    () => menus.find((menu) => menu.slug === "inicio-brujula" && menu.activo),
    [menus],
  );

  const submenusInicio = useMemo(
    () => submenus.filter((submenu) => submenu.menu_id === menuInicio?.id),
    [submenus, menuInicio],
  );

  // =====================================================
  // MENÚS EXCLUSIVOS DE PUBLICACIONES
  // =====================================================

  const menusPublicaciones = useMemo(
    () => menus.filter(esMenuPublicaciones),
    [menus],
  );

  const otrosMenus =
    rol === "admin_general"
      ? menusPublicaciones.filter((menu) => menu.menu_id === null)
      : [];

  // =====================================================
  // IDENTIFICACIÓN DE LA RUTA ACTUAL
  // =====================================================

  const perteneceAInicio =
    rol === "admin_general" &&
    subActual !== null &&
    submenusInicio.some((submenu) => String(submenu.id) === subActual);

  const rutaInicio = rutaActual === "/inicio" || perteneceAInicio;

  const rutaPublicacion =
    rutaActual === "/item1" || rutaActual.startsWith("/item1/");

  const rutaPrincipalPublicaciones =
    rutaActual === "/publicaciones" || rutaActual.startsWith("/publicaciones/");

  // =====================================================
  // PANEL CONTEXTUAL SEGÚN RUTA
  // =====================================================

  useEffect(() => {
    if (!rol || rol === "mentor") return;

    if (rutaPublicacion && subActual && cargandoMenu) {
      return;
    }

    const clave = `${rutaActual}::${subActual ?? ""}`;

    if (ultimaRutaProcesada.current === clave) {
      return;
    }

    ultimaRutaProcesada.current = clave;

    if (rutaActual === "/inicio" && rol === "admin_general") {
      setPanel("inicio");
    } else if (rutaPrincipalPublicaciones) {
      setPanel("publicaciones");
    } else if (rutaPublicacion) {
      setPanel(perteneceAInicio ? "inicio" : "publicaciones");
    } else {
      setPanel(null);
    }
  }, [
    rol,
    rutaActual,
    rutaPrincipalPublicaciones,
    rutaPublicacion,
    subActual,
    perteneceAInicio,
    cargandoMenu,
  ]);

  // =====================================================
  // EXPANDIR MENÚ DE PUBLICACIONES ACTUAL
  // =====================================================

  useEffect(() => {
    if (panel !== "publicaciones" || cargandoMenu) {
      return;
    }

    if (dimensiones.length === 0) return;

    const claveExpansion = `${rutaActual}::${subActual ?? ""}`;
    if (ultimaExpansionAutomatica.current === claveExpansion) return;
    ultimaExpansionAutomatica.current = claveExpansion;

    const detalle = submenus.find(
      (submenu) => String(submenu.id) === subActual,
    );

    const menu = menusPublicaciones.find(
      (registro) => registro.id === detalle?.menu_id,
    );

    const dimension = dimensiones.find(
      (registro) => registro.id === menu?.menu_id,
    );

    if (
      dimension &&
      (dimension.ambito === "carrera" ||
        (["universidad", "proyecto_vida"].includes(dimension.ambito) &&
          rol === "admin_general") ||
        bloquesAutorizados.includes(dimension.id))
    ) {
      setDimensionAbierta(dimension.ambito);

      setMenuAbierto(menu?.id ?? null);
    } else if (menu && menu.menu_id === null) {
      setOtrasAbiertas(true);
      setOtroMenuAbierto(menu.id);
    }
  }, [
    panel,
    cargandoMenu,
    subActual,
    menusPublicaciones,
    submenus,
    dimensiones,
    rol,
    bloquesAutorizados,
    rutaActual,
  ]);
  // =====================================================
  // CERRAR NAVEGACIÓN MEDIANTE ESCAPE
  // =====================================================

  useEffect(() => {
    if (!mobileOpen && !panel) return;

    const alPulsar = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;

      if (panel) {
        setPanel(null);
      } else if (mobileOpen) {
        setMobileOpen(false);
      }
    };

    document.addEventListener("keydown", alPulsar);

    return () => {
      document.removeEventListener("keydown", alPulsar);
    };
  }, [mobileOpen, panel]);

  // =====================================================
  // CONTROLES DEL SIDEBAR
  // =====================================================

  const alternarCompacto = useCallback(() => {
    setPreferenciaCompacta((previo) => {
      const siguiente = !previo;

      try {
        localStorage.setItem(STORAGE_KEY, String(siguiente));
      } catch {
        // Mantener el estado de la sesión.
      }

      return siguiente;
    });
  }, []);

  const cerrarMovil = useCallback(() => {
    setMobileOpen(false);
  }, []);

  const cerrarNavegacion = useCallback(() => {
    setPanel(null);
    setMobileOpen(false);
  }, []);

  // =====================================================
  // ESTADOS DE NAVEGACIÓN
  // =====================================================

  const activa = (ruta: string) => {
    const destino = normalizarRuta(ruta);

    return rutaActual === destino || rutaActual.startsWith(`${destino}/`);
  };

  const enlaceActivo = (ruta: string) => {
    if (/^https:\/\//i.test(ruta)) {
      return false;
    }

    const [camino, consulta] = ruta.split("?");

    const destino = normalizarRuta(camino);

    if (
      rutaActual !== destino &&
      !(destino === "/item1" && rutaActual.startsWith("/item1/"))
    ) {
      return false;
    }

    if (!consulta) return true;

    const parametros = new URLSearchParams(consulta);

    if (parametros.has("submenu")) {
      return (
        parametros.get("submenu") === subActual &&
        (!parametros.has("item") || parametros.get("item") === itemActual) &&
        (!parametros.has("tipo") || parametros.get("tipo") === tipoActual)
      );
    }

    return (
      parametros.get("item") === itemActual &&
      parametros.get("tipo") === tipoActual &&
      subActual === null
    );
  };

  // =====================================================
  // BLOQUES VISIBLES SEGÚN PERMISOS
  // =====================================================

  const dimensionesVisibles = dimensiones.filter((dimension) => {
    if (
      ["universidad", "carrera", "proyecto_vida"].includes(dimension.ambito)
    ) {
      return (
        dimension.activo &&
        (rol === "admin_general" || dimension.ambito === "carrera")
      );
    }

    return bloquesAutorizados.includes(dimension.id);
  });

  // =====================================================
  // ENLACES DE LOS PANELES CONTEXTUALES
  // =====================================================

  const enlaceContexto = (
    titulo: string,
    ruta: string | null,
    id: number,
    esPublicacion: boolean,
    contexto: "inicio" | "publicaciones",
  ) => {
    const destino = rutaConSubmenu(ruta, id, esPublicacion);

    if (!rutaSegura(destino)) {
      return (
        <span key={id} className="brj-depth-subitem is-unavailable">
          {titulo}
        </span>
      );
    }

    if (/^https:\/\//i.test(destino)) {
      return (
        <a
          key={id}
          href={destino}
          target="_blank"
          rel="noopener noreferrer"
          className="brj-depth-subitem"
          onClick={cerrarMovil}
        >
          <span>{titulo}</span>

          <ChevronRight size={15} aria-hidden="true" />
        </a>
      );
    }

    const seleccionado = enlaceActivo(destino);

    return (
      <Link
        key={id}
        href={destino}
        className={`brj-depth-subitem ${seleccionado ? "is-current" : ""}`}
        aria-current={seleccionado ? "page" : undefined}
        onClick={() => {
          setPanel(contexto);
          cerrarMovil();
        }}
      >
        <span>{titulo}</span>

        <ChevronRight size={15} aria-hidden="true" />
      </Link>
    );
  };

  // =====================================================
  // MENÚ CONTEXTUAL DE PUBLICACIONES
  // =====================================================

  const menuContextual = (menu: MenuConfig) => {
    if (!esMenuPublicaciones(menu)) {
      return null;
    }

    const abierto = menuAbierto === menu.id || otroMenuAbierto === menu.id;

    const perteneceDimension = menu.menu_id !== null;

    const hijos = submenus.filter((submenu) => submenu.menu_id === menu.id);

    const alternar = () => {
      if (perteneceDimension) {
        setMenuAbierto(abierto ? null : menu.id);
      } else {
        setOtroMenuAbierto(abierto ? null : menu.id);
      }
    };

    return (
      <div key={menu.id} className="brj-depth-menu-group">
        <button
          type="button"
          className="brj-depth-menu-trigger"
          aria-expanded={abierto}
          aria-controls={`brj-depth-menu-${menu.id}`}
          onClick={alternar}
        >
          <span>{menu.titulo}</span>

          <ChevronDown size={15} aria-hidden="true" />
        </button>

        {abierto && (
          <div id={`brj-depth-menu-${menu.id}`} className="brj-depth-nested">
            {hijos.length ? (
              hijos.map((submenu) =>
                enlaceContexto(
                  submenu.titulo,
                  submenu.ruta,
                  submenu.id,
                  true,
                  "publicaciones",
                ),
              )
            ) : (
              <MensajePanel>Sin submenús disponibles.</MensajePanel>
            )}

            {rutaSegura(menu.ruta) &&
              (/^https:\/\//i.test(menu.ruta) ? (
                <a
                  className="brj-depth-direct"
                  href={menu.ruta}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={cerrarMovil}
                >
                  Ver sección
                  <ChevronRight size={14} aria-hidden="true" />
                </a>
              ) : (
                <Link
                  className="brj-depth-direct"
                  href={menu.ruta}
                  onClick={cerrarMovil}
                >
                  Ver sección
                  <ChevronRight size={14} aria-hidden="true" />
                </Link>
              ))}
          </div>
        )}
      </div>
    );
  };

  // =====================================================
  // ESTADOS VISUALES
  // =====================================================

  const visible = panel !== null && !!rol && rol !== "mentor";

  const seleccionInicio = panel === "inicio" || (panel === null && rutaInicio);

  const seleccionPublicaciones =
    panel === "publicaciones" ||
    rutaPrincipalPublicaciones ||
    (panel === null && rutaPublicacion && !perteneceAInicio);

  // =====================================================
  // INTERFAZ PRINCIPAL
  // =====================================================

  return (
    <>
      {/* NAVEGACIÓN MÓVIL */}

      <button
        type="button"
        className="brj-depth-mobile-open"
        aria-label="Abrir navegación"
        aria-expanded={mobileOpen}
        aria-controls="brj-sidebar"
        onClick={() => {
          setPanel(null);
          setMobileOpen(true);
        }}
      >
        <Menu size={23} aria-hidden="true" />
      </button>

      {mobileOpen && (
        <button
          type="button"
          className="brj-depth-backdrop"
          aria-label="Cerrar navegación"
          onClick={cerrarNavegacion}
        />
      )}

      {/* SIDEBAR PRINCIPAL */}

      <aside
        id="brj-sidebar"
        className={`brj-sidebar brj-vintage-sidebar ${
          compact ? "brj-is-compact" : ""
        } ${mobileOpen ? "is-mobile-open" : ""}`}
        aria-label="Navegación principal"
      >
        {/* IDENTIDAD INSTITUCIONAL */}

        <div className="brj-sidebar-brand">
          <div className="brj-brand-wrap">
            <Image
              src={`${ASSET_BASE}/LogoUNI3.png`}
              alt="Universidad Nacional de Ingeniería"
              width={112}
              height={140}
              priority
              className="brj-vintage-crest"
            />
          </div>

          <button
            type="button"
            className="brj-depth-collapse"
            onClick={alternarCompacto}
            title={compact ? "Expandir navegación" : "Contraer navegación"}
            aria-label={compact ? "Expandir navegación" : "Contraer navegación"}
            aria-expanded={!compact}
          >
            {compact ? (
              <PanelLeftOpen size={19} />
            ) : (
              <PanelLeftClose size={19} />
            )}
          </button>

          <button
            type="button"
            className="brj-depth-mobile-close"
            onClick={cerrarNavegacion}
            aria-label="Cerrar navegación"
          >
            <X size={19} />
          </button>
        </div>

        {/* NAVEGACIÓN ADMINISTRATIVA */}

        <nav className="brj-menu" aria-label="Secciones de la consola">
          {/* ADMINISTRADOR GENERAL */}

          {rol === "admin_general" && (
            <div className="brj-menu-section">
              <p className="brj-menu-heading">Administración</p>

              <EnlacePrincipal
                href="/cuenta"
                icon={UsersRound}
                label="Gestión de cuentas"
                compact={compact}
                active={activa("/cuenta")}
                onNavigate={cerrarNavegacion}
              />

              <EnlacePrincipal
                href="/carreras"
                icon={GraduationCap}
                label="Facultades y carreras"
                compact={compact}
                active={activa("/carreras")}
                onNavigate={cerrarNavegacion}
              />

              <EnlacePrincipal
                href="/menus"
                icon={ListTree}
                label="Gestionar menús"
                compact={compact}
                active={activa("/menus")}
                onNavigate={cerrarNavegacion}
              />
            </div>
          )}

          {/* ADMINISTRADOR POR CARRERA */}

          {rol === "admin_carrera" && (
            <div className="brj-menu-section">
              <p className="brj-menu-heading">Gestión académica</p>

              <EnlacePrincipal
                href="/seguimiento"
                icon={UsersRound}
                label="Seguimiento estudiantil"
                compact={compact}
                active={activa("/seguimiento")}
                onNavigate={cerrarNavegacion}
              />
              <EnlacePrincipal
                href="/mentoria"
                icon={UsersRound}
                label="Gestión de mentoría"
                compact={compact}
                active={activa("/mentoria")}
                onNavigate={cerrarNavegacion}
              />
            </div>
          )}

          {rol === "mentor" && (
            <div className="brj-menu-section">
              <p className="brj-menu-heading">Acompañamiento estudiantil</p>
              <EnlacePrincipal
                href="/seguimiento"
                icon={UsersRound}
                label="Seguimiento estudiantil"
                compact={compact}
                active={activa("/seguimiento")}
                onNavigate={cerrarNavegacion}
              />
            </div>
          )}

          {/* CAPACITACIÓN */}

          {(rol === "admin_general" ||
            rol === "admin_carrera" ||
            rol === "mentor") && (
            <div className="brj-menu-section">
              <p className="brj-menu-heading">Formación</p>

              <EnlacePrincipal
                href="/capacitacion"
                icon={BookOpen}
                label="Capacitación"
                compact={compact}
                active={activa("/capacitacion")}
                onNavigate={cerrarNavegacion}
              />
            </div>
          )}

          {/* CONTENIDO */}

          {(rol === "admin_general" || rol === "admin_carrera") && (
            <>
              <div className="brj-menu-section">
                <p className="brj-menu-heading">Contenido</p>

                {rol === "admin_general" && (
                  <Link
                    href="/inicio"
                    className={`brj-menu-link ${
                      seleccionInicio ? "is-active" : ""
                    }`}
                    title={compact ? "Inicio" : undefined}
                    aria-label={compact ? "Inicio" : undefined}
                    aria-current={rutaActual === "/inicio" ? "page" : undefined}
                    onClick={() => setPanel("inicio")}
                  >
                    <House size={21} strokeWidth={1.8} aria-hidden="true" />

                    <span className="brj-resizable-label">Inicio</span>

                    <ChevronRight
                      className="brj-main-arrow"
                      size={16}
                      aria-hidden="true"
                    />
                  </Link>
                )}

                <EnlacePrincipal
                  href="/Bienvenida"
                  icon={House}
                  label="Bienvenida"
                  compact={compact}
                  active={activa("/Bienvenida")}
                  onNavigate={cerrarNavegacion}
                />

                {/* PUBLICACIONES */}

                <Link
                  href="/publicaciones"
                  className={`brj-menu-link ${
                    seleccionPublicaciones ? "is-active" : ""
                  }`}
                  title={compact ? "Publicaciones" : undefined}
                  aria-label={compact ? "Publicaciones" : undefined}
                  aria-current={
                    rutaActual === "/publicaciones" ? "page" : undefined
                  }
                  onClick={() => {
                    setPanel("publicaciones");
                    cerrarMovil();

                    if (dimensionAbierta === null) {
                      setDimensionAbierta(
                        rol === "admin_carrera" ? "carrera" : "universidad",
                      );
                    }
                  }}
                >
                  <BookOpen size={21} strokeWidth={1.8} aria-hidden="true" />

                  <span className="brj-resizable-label">Publicaciones</span>

                  <ChevronRight
                    className="brj-main-arrow"
                    size={16}
                    aria-hidden="true"
                  />
                </Link>

                {/* AUTOEVALUACIONES */}

                <EnlacePrincipal
                  href="/test"
                  icon={ClipboardList}
                  label="Autoevaluaciones"
                  compact={compact}
                  active={activa("/test")}
                  onNavigate={cerrarNavegacion}
                />

                {/* FOROS */}

                <EnlacePrincipal
                  href="/foros"
                  icon={MessageCircleMore}
                  label="Foros"
                  compact={compact}
                  active={activa("/foros")}
                  onNavigate={cerrarNavegacion}
                />
              </div>

              {/* RESULTADOS */}

              <div className="brj-menu-section">
                <p className="brj-menu-heading">Resultados</p>

                <EnlacePrincipal
                  href="/metricas"
                  icon={ChartNoAxesCombined}
                  label="Indicadores"
                  compact={compact}
                  active={activa("/metricas")}
                  onNavigate={cerrarNavegacion}
                />
              </div>
            </>
          )}
        </nav>
      </aside>

      {/* PANEL CONTEXTUAL */}

      {visible && (
        <aside
          id="brj-depth-contextual"
          className={`brj-depth-contextual ${
            mobileOpen ? "is-mobile-open" : ""
          }`}
          aria-label={
            panel === "inicio"
              ? "Submenús de Inicio"
              : "Secciones de publicaciones"
          }
        >
          {/* ENCABEZADO */}

          <header className="brj-depth-header">
            <div className="brj-depth-header-top">
              <button
                type="button"
                className="brj-depth-mobile-back"
                onClick={() => setPanel(null)}
                aria-label="Volver a navegación principal"
              >
                <ArrowLeft size={18} aria-hidden="true" />
              </button>

              <span className="brj-depth-kicker">Contenido</span>

              <button
                type="button"
                className="brj-depth-close"
                title="Ocultar secciones"
                aria-label="Ocultar secciones"
                onClick={() => setPanel(null)}
              >
                <PanelLeftClose size={19} aria-hidden="true" />
              </button>
            </div>

            <h2>{panel === "inicio" ? "Inicio" : "Publicaciones"}</h2>

            <p>
              {panel === "inicio"
                ? "Seleccione un submenú para consultar sus publicaciones."
                : "Seleccione un bloque y la sección que desea consultar."}
            </p>
          </header>

          {/* CONTENIDO CONTEXTUAL */}

          <div className="brj-depth-body">
            {verificandoRol || cargandoMenu ? (
              <MensajePanel>Consultando secciones...</MensajePanel>
            ) : errorMenu ? (
              <div className="brj-depth-error" role="alert">
                <p>No se pudieron consultar las secciones.</p>

                <button type="button" onClick={() => setRevision((n) => n + 1)}>
                  Intentar nuevamente
                </button>
              </div>
            ) : panel === "inicio" ? (
              <>
                <p className="brj-depth-section-label">Submenús</p>

                {submenusInicio.length ? (
                  <div className="brj-depth-link-stack">
                    {submenusInicio.map((submenu) =>
                      enlaceContexto(
                        submenu.titulo,
                        submenu.ruta,
                        submenu.id,
                        true,
                        "inicio",
                      ),
                    )}
                  </div>
                ) : (
                  <MensajePanel>Aún no hay submenús registrados.</MensajePanel>
                )}
              </>
            ) : (
              <>
                {/* BLOQUES DE PUBLICACIONES */}

                {dimensionesVisibles.map((dimension) => {
                  const abierta = dimensionAbierta === dimension.ambito;

                  const Icono =
                    dimension.ambito === "universidad"
                      ? Landmark
                      : dimension.ambito === "carrera"
                        ? GraduationCap
                        : dimension.ambito === "proyecto_vida"
                          ? Compass
                          : ListTree;

                  const menusDimension = menusPublicaciones.filter(
                    (menu) => menu.menu_id === dimension.id,
                  );

                  return (
                    <section key={dimension.id} className="brj-depth-group">
                      <button
                        type="button"
                        className={`brj-depth-group-trigger ${
                          abierta ? "is-open" : ""
                        }`}
                        aria-expanded={abierta}
                        aria-controls={`brj-depth-dim-${dimension.id}`}
                        onClick={() => {
                          setDimensionAbierta(
                            abierta ? null : dimension.ambito,
                          );

                          setMenuAbierto(null);
                        }}
                      >
                        <Icono size={18} aria-hidden="true" />

                        <span>{dimension.titulo}</span>

                        <ChevronDown size={17} aria-hidden="true" />
                      </button>

                      {abierta && (
                        <div
                          id={`brj-depth-dim-${dimension.id}`}
                          className="brj-depth-group-content"
                        >
                          {menusDimension.length ? (
                            menusDimension.map(menuContextual)
                          ) : (
                            <MensajePanel>
                              No hay secciones disponibles.
                            </MensajePanel>
                          )}

                          {dimension.ambito === "carrera" &&
                            rol === "admin_general" && (
                              <p className="brj-depth-note">
                                Consulta de contenidos por carrera.
                              </p>
                            )}
                        </div>
                      )}
                    </section>
                  );
                })}

                {/* OTRAS SECCIONES */}

                {otrosMenus.length > 0 && (
                  <section className="brj-depth-group">
                    <button
                      type="button"
                      className={`brj-depth-group-trigger ${
                        otrasAbiertas ? "is-open" : ""
                      }`}
                      aria-expanded={otrasAbiertas}
                      aria-controls="brj-depth-otras"
                      onClick={() => setOtrasAbiertas((previo) => !previo)}
                    >
                      <ListTree size={18} aria-hidden="true" />

                      <span>Otras secciones</span>

                      <ChevronDown size={17} aria-hidden="true" />
                    </button>

                    {otrasAbiertas && (
                      <div
                        id="brj-depth-otras"
                        className="brj-depth-group-content"
                      >
                        {otrosMenus.map(menuContextual)}
                      </div>
                    )}
                  </section>
                )}
              </>
            )}
          </div>
        </aside>
      )}
    </>
  );
}
