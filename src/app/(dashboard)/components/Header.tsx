"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, LogOut, UserRound } from "lucide-react";
import { supabase } from "@/lib/supabaseClient";

const LOGIN_URL = "/dashboard/brujula/uni/login/";
const ROLES = {
  admin_general: "Administrador general",
  admin_carrera: "Administrador por carrera",
  mentor: "Mentor",
} as const;

type Rol = keyof typeof ROLES;
type Perfil = { nombre: string; rol: Rol; carrera_id?: number | null; carrera?: string; foto?: string | null };

// El registro actual almacena el nombre completo en un solo campo.
function nombreCorto(nombre: string) {
  const partes = nombre.trim().split(/\s+/).filter(Boolean);
  if (partes.length <= 2) return partes.join(" ");
  return `${partes[0]} ${partes[partes.length >= 4 ? partes.length - 2 : 1]}`;
}

export default function Header() {
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [cargando, setCargando] = useState(true);
  const [abierto, setAbierto] = useState(false);
  const [cerrando, setCerrando] = useState(false);
  const [error, setError] = useState("");
  const [fotoFallida, setFotoFallida] = useState(false);
  const contenedor = useRef<HTMLDivElement>(null);
  const boton = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    let vigente = true;
    async function cargar() {
      try {
        const { data, error } = await supabase.rpc("brujula_admin_actual");
        let actual = Array.isArray(data) ? data[0] : data;
        if (error || !["admin_general", "admin_carrera"].includes(actual?.rol)) {
          const { data: mentor, error: errorMentor } = await supabase.rpc("brujula_mentor_actual");
          actual = !errorMentor && mentor?.rol === "mentor" && mentor.carrera_id != null && mentor.gestion_id != null ? mentor : null;
        }
        if (!actual) throw new Error("Perfil no disponible");
        let carrera = typeof actual.carrera === "string" ? actual.carrera : "";
        if (!carrera && actual.carrera_id != null && actual.rol === "admin_carrera") {
          const { data: registro } = await supabase.from("carreras").select("nombre").eq("id", actual.carrera_id).maybeSingle();
          carrera = registro?.nombre ?? "";
        }
        if (vigente) {
          setPerfil({ ...actual, carrera });
          setFotoFallida(false);
        }
      } catch (err) {
        console.error("No se pudo consultar el perfil del encabezado:", err);
      } finally {
        if (vigente) setCargando(false);
      }
    }
    void cargar();
    return () => { vigente = false; };
  }, [pathname]);

  useEffect(() => { setAbierto(false); setError(""); }, [pathname]);

  useEffect(() => {
    if (!abierto) return;
    const fuera = (event: PointerEvent) => {
      if (!contenedor.current?.contains(event.target as Node)) setAbierto(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") { setAbierto(false); boton.current?.focus(); }
    };
    document.addEventListener("pointerdown", fuera);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", fuera);
      document.removeEventListener("keydown", escape);
    };
  }, [abierto]);

  async function cerrarSesion() {
    if (cerrando) return;
    setCerrando(true);
    setError("");
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      document.cookie = "isLoggedIn=; Path=/; Max-Age=0; SameSite=Lax";
      window.location.replace(LOGIN_URL);
    } catch (err) {
      console.error("No se pudo cerrar la sesión:", err);
      setError("No se pudo cerrar la sesión. Inténtelo nuevamente.");
      setCerrando(false);
    }
  }

  const completo = perfil?.nombre?.trim() || "";
  const nombre = nombreCorto(completo) || (cargando ? "Consultando..." : "Mi cuenta");
  const rol = perfil ? ROLES[perfil.rol] : "";
  const foto = !fotoFallida && perfil?.foto && /^https:\/\//i.test(perfil.foto) ? perfil.foto : null;

  return (
    <header className="brj-app-header" style={{ display: "flex", alignItems: "center", gap: "12px", overflow: "visible" }}>
      <h1 className="brj-header-title min-w-0 flex-1" style={{ margin: 0, textAlign: "center", overflowWrap: "anywhere" }}>
        CONSOLA PARA GESTIÓN DEL APLICATIVO - BRÚJULA UNI
      </h1>
      <div ref={contenedor} className="relative shrink-0 border-l border-[#DED7C9] pl-2 sm:pl-4">
        <button ref={boton} type="button" aria-label={`Opciones de cuenta: ${completo || "usuario"}`} aria-expanded={abierto} aria-controls="brj-cuenta-panel" onClick={() => { setAbierto(v => !v); setError(""); }} className="flex min-h-[48px] items-center gap-2 rounded-lg px-1.5 py-1.5 text-left transition hover:bg-[#EFE7D4]/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#7D1914] sm:px-2">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#E4DACA] bg-[#EFE7D4] text-[#7D1914]">
            {foto ? <img src={foto} alt="" className="h-full w-full object-cover" onError={() => setFotoFallida(true)} /> : <UserRound size={21} strokeWidth={1.7} aria-hidden="true" />}
          </span>
          <span className="hidden min-w-0 max-w-[180px] sm:block">
            <span title={completo} className="block truncate text-[14px] font-semibold leading-tight text-[#262525]">{nombre}</span>
            <span className="mt-1 block text-[12px] leading-tight text-[#716C65]">{rol}</span>
          </span>
          <ChevronDown size={15} aria-hidden="true" className={`shrink-0 text-[#716C65] transition-transform ${abierto ? "rotate-180" : ""}`} />
        </button>
        {abierto && (
          <div id="brj-cuenta-panel" className="absolute right-0 top-full z-[100] mt-2 w-[270px] max-w-[calc(100vw-24px)] rounded-xl border border-[#E9E3D6] bg-white p-2 text-left shadow-xl">
            <div className="px-3 py-3">
              <p className="break-words text-[15px] font-semibold text-[#262525]">{nombre}</p>
              {rol && <p className="mt-1 text-sm text-[#716C65]">{rol}</p>}
              {perfil?.carrera && <p className="mt-1 text-xs text-[#716C65]">{perfil.carrera}</p>}
            </div>
            <div className="border-t border-[#E9E3D6] pt-2">
              {perfil && perfil.rol !== "mentor" && (
                <Link href="/perfil" onClick={() => setAbierto(false)} className="flex min-h-[44px] items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-[#514943] hover:bg-[#F7F4EC] focus-visible:outline focus-visible:outline-[#7D1914]">
                  <UserRound size={18} aria-hidden="true" /> Mi perfil
                </Link>
              )}
              {perfil?.rol === "mentor" && <div className="px-3 py-2 text-xs text-[#716C65]">Mi perfil: próximamente disponible.</div>}
              <button type="button" disabled={cerrando} onClick={cerrarSesion} className="flex min-h-[44px] w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-medium text-[#7D1914] hover:bg-[#F7F4EC] disabled:opacity-50 focus-visible:outline focus-visible:outline-[#7D1914]">
                <LogOut size={18} aria-hidden="true" /> {cerrando ? "Cerrando sesión..." : "Cerrar sesión"}
              </button>
              {error && <p role="alert" className="px-3 py-2 text-xs text-[#943B3B]">{error}</p>}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
