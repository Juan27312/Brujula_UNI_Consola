"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMsg("");

    // Buscar usuario por correo
    const { data, error } = await supabase
      .from("auth_admins")
      .select("*")
      .eq("correo", email)
      .single(); // retorna un solo registro

    if (error || !data) {
      setMsg("Correo no encontrado");
      setLoading(false);
      return;
    }

    // Validar contraseña
    if (data.password !== password) {
      setMsg("Contraseña incorrecta");
      setLoading(false);
      return;
    }

    document.cookie = "isLoggedIn=true; Path=/; Max-Age=3600"; // válida 1 hora para todas las rutas
    router.push("/Bienvenida");
  };

return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--colorBase)] antialiased overflow-y-auto font-sans">
      
      {/* CUADRO PRINCIPAL (MODAL CONTENT) */}
      <div className="max-w-6xl w-full bg-white rounded-3xl overflow-hidden shadow-2xl transform transition-all duration-300 scale-100">
        <div className="flex w-full min-h-[500px]">
          
          {/* Columna Izquierda: AHORA CON COLOR BASE */}
          <div className="hidden lg:flex lg:w-1/2 p-12 flex-col justify-center bg-[var(--colorBaseHover)] relative">
            
            {/* Decoración sutil de fondo (opcional, le da profundidad) */}
            <div className="absolute inset-0 bg-black/10 pointer-events-none"></div>

            {/* Imagen normal arriba con un borde blanco elegante */}
            <div className="relative z-10 mb-4">
              <img
                src="/dashboard/brujula/uniFIM/bannerFIM.jpg"
                alt="Banner uni"
                className="w-full h-full object-cover rounded-2xl shadow-2xl border-2 border-white/20"
              />
            </div>

            {/* Texto abajo de la imagen en blanco */}
            <div className="relative z-10">
             
              <p className="mt-4 text-sm font-bold tracking-widest uppercase text-white/80 pl-7">
               {/* Facultad de Ingeniería de Petróleo, Gas Natural y Petroquímica - UNI */}
             Administra publicaciones, supervisa el uso y toma decisiones informadas 
             desde una plataforma centralizada diseñada para la gestión eficiente de Brújula FIM UNI.
              </p>
            </div>
          </div>

          {/* Columna Derecha: Formulario */}
          <div className="w-full lg:w-1/2 flex items-center bg-white justify-center p-8 ">
            <div className="w-full max-w-sm text-center">
              
              {/* Identidad */}
              <div className="mb-12">
                <img
                  src="/dashboard/brujula/uniFIM/logoFIM.jpeg"
                  alt="Logo uni"
                  className="w-40 h-auto mx-auto rounded-[10] shadow-md mb-2 object-cover border border-gray-100"
                />
                <h1 className="text-3xl font-black text-gray-800 tracking-tight">
                 {/*BRÚJULA FIP*/}
                  CONSOLA DE GESTIÓN - BRÚJULA FIM UNI
                </h1>
                <p className="text-gray-400 text-xs mt-1 font-bold uppercase tracking-widest">
                   
                  {/* CONSOLA PARA GESTIÓN DEL APP   */}
                  Gestiona, monitorea y optimiza el aplicativo en tiempo real
                </p>
              </div>

              {/* Formulario */}
              <form onSubmit={handleLogin} className="space-y-2 flex flex-col items-center w-full">
                <div className="w-full text-left">
                  <label className="text-[10px] font-black uppercase text-gray-600 ml-1 mb-1 block tracking-wider">Usuario</label>
                  <input
                    type="email"
                    placeholder="correo@uni.edu.pe"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full p-4 bg-gray-50 placeholder-gray-300 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[var(--colorBase)] transition duration-300"
                    required
                  />
                </div>

                <div className="w-full text-left">
                  <label className="text-[10px] font-black uppercase text-gray-600 ml-1 mb-1 block tracking-wider">Contraseña</label>
                  <input
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full p-4 bg-gray-50 placeholder-gray-300 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[var(--colorBase)] transition duration-300"
                    required
                  />
                </div>

                {msg && (
                  <p className="text-red-500 text-xs font-bold bg-red-50 py-3 px-4 rounded-xl w-full border border-red-100">
                    {msg}
                  </p>
                )}

                <div className="pt-2 w-full">
                  <button
                    disabled={loading}
                    className={`w-full py-4 rounded-xl text-white font-bold shadow-xl transition-all duration-300 transform active:scale-95 flex justify-center items-center ${
                      loading
                        ? "bg-gray-400 cursor-not-allowed"
                        : "bg-[var(--colorBase)] hover:brightness-110 shadow-[var(--colorBase)]/30"
                    }`}
                  >
                    {loading ? (
                       <span className="flex items-center gap-2">
                        <svg className="animate-spin h-5 w-5 text-white" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        ACCEDIENDO...
                      </span>
                    ) : (
                      "INGRESAR AL SISTEMA"
                    )}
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
