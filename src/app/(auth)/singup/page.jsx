"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useRouter } from "next/navigation";

export default function SignupPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSignup = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `https://soporte2.intelectiasac.com/gestiona/ProUNI/Home`,
      }
    });


    if (error) {
      setError(error.message);
    } else {
      alert("Registro exitoso. Revisa tu correo.");
      router.push("/Home");
    }

    setLoading(false);
  };

 return (
  <div className="w-120 p-8 shadow-xl bg-white rounded-xl">
    {/* Título */}
    <div className="mb-6 text-center">
      <h1 className="text-3xl font-semibold text-red-900 tracking-wide">
        Crear cuenta
      </h1>
    </div>

    <form onSubmit={handleSignup} className="space-y-4">
      {/* Correo */}
      <div className="rounded-lg p-4">
        <label className="block text-sm font-semibold mb-1">
          Correo
        </label>
        <input
          type="email"
          placeholder="ejemplo@correo.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full rounded-md p-3 border border-black focus:outline-none focus:ring-2 focus:ring-[#5E0B0B]"
          required
        />
      </div>

      {/* Contraseña */}
      <div className="rounded-lg p-4">
        <label className="block text-sm font-semibold mb-1">
          Contraseña
        </label>
        <input
          type="password"
          placeholder="********"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full rounded-md p-3 border border-black focus:outline-none focus:ring-2 focus:ring-[#5E0B0B]"
          required
        />
      </div>

      {/* Error */}
      {error && (
        <p className="text-red-200 text-sm bg-red-900/40 p-2 rounded">
          {error}
        </p>
      )}

      {/* Botón */}
      <button
        type="submit"
        disabled={loading}
        className="w-full bg-[#5E0B0B] text-white py-3 rounded-lg font-semibold"
      >
        {loading ? "Registrando..." : "Registrarse"}
      </button>
    </form>

    {/* Link login */}
    <div className="mt-5 text-center">
      <a href="/gestiona/ProUNI/login" className="text-sm hover:underline">
        Ya tengo una cuenta
      </a>
    </div>
  </div>
);

}
