"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { supabase } from "@/lib/supabaseClient";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleLogin = async (e) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setMsg("");
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });
      if (error || !data.user) {
        setMsg("Correo o contraseña incorrectos.");
        return;
      }
      const { data: administrador, error: errorPerfil } = await supabase.rpc(
        "brujula_admin_actual",
      );
      if (
        !errorPerfil &&
        administrador &&
        ["admin_general", "admin_carrera"].includes(administrador.rol)
      ) {
        router.replace("/Bienvenida");
        router.refresh();
        return;
      }
      const { data: mentor, error: errorMentor } = await supabase.rpc(
        "brujula_mentor_actual",
      );
      if (
        !errorMentor &&
        mentor?.rol === "mentor" &&
        mentor.carrera_id != null &&
        mentor.gestion_id != null
      ) {
        router.replace("/seguimiento");
        router.refresh();
        return;
      }
      await supabase.auth.signOut();
      setMsg(
        "Esta cuenta no tiene acceso habilitado a la consola de Brújula UNI.",
      );
    } catch (error) {
      console.error("Error de inicio de sesión:", error);
      setMsg("No se pudo iniciar sesión. Inténtalo nuevamente.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[var(--colorBase)] p-4 font-sans antialiased">
      <div className="w-full max-w-6xl overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className="flex min-h-[500px] w-full">
          {/* Columna izquierda */}
          <div className="relative hidden flex-col justify-center bg-[var(--colorBaseHover)] p-12 lg:flex lg:w-1/2">
            <div className="pointer-events-none absolute inset-0 bg-black/10" />
            <div className="relative z-10 mb-4">
              <Image
                src="/dashboard/brujula/uni/banner.jpeg"
                alt="Imagen institucional de la UNI"
                width={700}
                height={450}
                className="h-[280px] w-full rounded-2xl border-2 border-white/20 object-cover shadow-2xl"
                priority
              />
            </div>
            <div className="relative z-10">
              <p className="mt-4 pl-7 text-sm font-bold uppercase tracking-widest text-white/80">
                Gestiona Brújula UNI y contribuye al acompañamiento de los
                estudiantes en su trayectoria universitaria.
              </p>
            </div>
          </div>
          {/* Columna derecha */}
          <div className="flex w-full items-center justify-center bg-white p-8 lg:w-1/2">
            <div className="w-full max-w-sm text-center">
              <div className="mb-12">
                <Image
                  src="/dashboard/brujula/uni/uni_login.png"
                  alt="Identidad institucional"
                  width={100}
                  height={70}
                  className="mx-auto mb-2 h-auto w-[120px] object-contain"
                />
                <h1 className="text-3xl font-black tracking-tight text-gray-800">
                  CONSOLA DE GESTIÓN BRÚJULA UNI
                </h1>
                <p className="mt-1 text-xs font-bold uppercase tracking-widest text-gray-400">
                  Gestión y acompañamiento estudiantil
                </p>
              </div>
              <form
                onSubmit={handleLogin}
                className="flex w-full flex-col items-center space-y-3"
              >
                <div className="w-full text-left">
                  <label
                    htmlFor="correo-admin"
                    className="mb-1 ml-1 block text-sm font-bold text-gray-700"
                  >
                    Correo electrónico
                  </label>
                  <input
                    id="correo-admin"
                    type="email"
                    autoComplete="username"
                    placeholder="correo@uni.edu.pe"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-xl border border-gray-200 bg-gray-50 p-4 text-[16px] outline-none transition focus:ring-2 focus:ring-[var(--colorBase)]"
                    required
                    disabled={loading}
                  />
                </div>
                <div className="w-full text-left">
                  <label
                    htmlFor="clave-admin"
                    className="mb-1 ml-1 block text-sm font-bold text-gray-700"
                  >
                    Contraseña
                  </label>
                  <input
                    id="clave-admin"
                    type="password"
                    autoComplete="current-password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl border border-gray-200 bg-gray-50 p-4 text-[16px] outline-none transition focus:ring-2 focus:ring-[var(--colorBase)]"
                    required
                    disabled={loading}
                  />
                </div>
                {msg && (
                  <p
                    role="alert"
                    className="w-full rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-left text-sm font-semibold text-red-700"
                  >
                    {msg}
                  </p>
                )}
                <div className="w-full pt-3">
                  <button
                    type="submit"
                    disabled={loading}
                    className={`flex min-h-[52px] w-full items-center justify-center rounded-xl px-4 font-bold text-white shadow-lg transition ${loading ? "cursor-not-allowed bg-gray-400" : "bg-[var(--colorBase)] hover:brightness-110"}`}
                  >
                    {loading ? "ACCEDIENDO..." : "INGRESAR AL SISTEMA"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
