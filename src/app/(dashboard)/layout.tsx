"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import Sidebar from "./components/Sidebar";
import Header from "./components/Header";

const LOGIN_URL = "/dashboard/brujula/uni/login/";

type Perfil = {
  id: number;
  nombre: string;
  rol: "admin_general" | "admin_carrera" | "mentor";
  carrera_id: number | null;
  carrera?: string;
  gestion_id?: number | null;
};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [verificando, setVerificando] = useState(true);
  const [perfil, setPerfil] = useState<Perfil | null>(null);

  const pathname = usePathname();
  const router = useRouter();

  const ruta =
    (pathname || "/").replace(/\/+$/, "") || "/";

  const esMentor = perfil?.rol === "mentor";

  // ==================================================
  // RUTAS AUTORIZADAS PARA EL MENTOR
  // ==================================================

  const rutaMentorPermitida =
    ruta === "/seguimiento" ||
    ruta.startsWith("/seguimiento/") ||
    ruta === "/capacitacion" ||
    ruta.startsWith("/capacitacion/");

  // ==================================================
  // VERIFICACIÓN DE ACCESO
  // ==================================================

  useEffect(() => {
    let activo = true;

    const redirigirAlLogin = () => {
      document.cookie =
        "isLoggedIn=; Path=/; Max-Age=0; SameSite=Lax";

      window.location.replace(LOGIN_URL);
    };

    async function verificarAcceso() {
      try {
        const {
          data: { user },
          error: errorUsuario,
        } = await supabase.auth.getUser();

        if (errorUsuario || !user) {
          throw new Error(
            "No existe una sesión válida."
          );
        }

        const { data, error } = await supabase.rpc(
          "brujula_admin_actual"
        );

        let actual: Perfil | null = null;

        if (
          !error &&
          data &&
          ["admin_general", "admin_carrera"].includes(
            data.rol
          )
        ) {
          actual = data as Perfil;
        } else {
          const {
            data: mentor,
            error: errorMentor,
          } = await supabase.rpc(
            "brujula_mentor_actual"
          );

          if (
            !errorMentor &&
            mentor?.rol === "mentor" &&
            mentor.carrera_id != null &&
            mentor.gestion_id != null
          ) {
            actual = mentor as Perfil;
          }
        }

        if (!actual) {
          throw new Error("Cuenta no autorizada.");
        }

        if (!activo) return;

        setPerfil(actual);
        setVerificando(false);
      } catch (error) {
        console.error(
          "Error de acceso a Brújula UNI:",
          error
        );

        if (!activo) return;

        setPerfil(null);
        setVerificando(false);

        redirigirAlLogin();
      }
    }

    void verificarAcceso();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((evento) => {
      if (evento === "SIGNED_OUT" && activo) {
        setPerfil(null);
        setVerificando(false);

        redirigirAlLogin();
      }
    });

    return () => {
      activo = false;
      subscription.unsubscribe();
    };
  }, []);

  // ==================================================
  // PROTECCIÓN DE RUTAS DEL MENTOR
  // ==================================================

  useEffect(() => {
    if (esMentor && !rutaMentorPermitida) {
      router.replace("/seguimiento");
    }
  }, [esMentor, rutaMentorPermitida, router]);

  // ==================================================
  // ESTADO DE CARGA
  // ==================================================

  if (
    verificando ||
    !perfil ||
    (esMentor && !rutaMentorPermitida)
  ) {
    return (
      <div
        role="status"
        className="flex min-h-screen items-center justify-center bg-[#F7F4EC]"
      >
        <p className="text-[16px] font-medium text-[#625C56]">
          {verificando
            ? "Verificando acceso..."
            : "Redirigiendo..."}
        </p>
      </div>
    );
  }

  // ==================================================
  // ESTRUCTURA PRINCIPAL
  // ==================================================

  return (
    <div className="flex min-h-screen bg-[#F7F4EC]">
      <Sidebar />

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <Header />

        <main className="w-full min-w-0 flex-1 bg-[#F7F4EC]">
          <div className="w-full min-w-0">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}