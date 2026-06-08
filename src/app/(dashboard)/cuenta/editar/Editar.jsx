"use client";
import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";

export default function EditarCuenta() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = searchParams.get("id"); // ID del auth_estudiante
  const perfil = searchParams.get("perfil");
  const auth = searchParams.get("auth");

  const [form, setForm] = useState({
    correo: "",
    password: "",
    nombres: "",
    apellidos: "",
    facultad: "",
    carrera: "",
  });
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");

  // 🔹 Obtener datos del usuario
  useEffect(() => {
    const fetchData = async () => {
      if (!id) return;
      setLoading(true);

      // Buscar perfil + auth
      const { data, error } = await supabase
        .from(perfil)
        .select(`
          nombres,
          apellidos,
          facultad,
          carrera,
          ${auth} (correo, password)
        `)
        .eq("auth_id", id)
        .single();

      if (error) {
        console.error(error);
        setMsg("❌ Error al cargar los datos");
      } else {
        setForm({
          correo: data[auth]?.correo || "",
          password: data[auth]?.password || "",
          nombres: data.nombres || "",
          apellidos: data.apellidos || "",
          facultad: data.facultad || "",
          carrera: data.carrera || "",
        });
      }
      setLoading(false);
    };

    fetchData();
  }, [id]);

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  // 🔹 Actualizar datos
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMsg("");

    try {
      // Actualizar tabla auth_estudiante
      const { error: authError } = await supabase
        .from(auth)
        .update({
          correo: form.correo,
          password: form.password,
        })
        .eq("id", id);

      if (authError) throw authError;

      // Actualizar tabla perfiles_estudiante
      const { error: perfilError } = await supabase
        .from(perfil)
        .update({
          nombres: form.nombres,
          apellidos: form.apellidos,
          facultad: form.facultad,
          carrera: form.carrera,
        })
        .eq("auth_id", id);

      if (perfilError) throw perfilError;

      setMsg("✅ Cuenta actualizada correctamente");
      router.back();
    } catch (err) {
      console.error(err);
      setMsg("❌ Error al actualizar: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4 py-10">
      
      <div className="w-full max-w-md bg-white p-8 rounded-3xl shadow-xl border border-gray-100">
        <div className="flex items-center justify-between mb-6">
        <button
          onClick={() => router.back()}
          className="bg-gray-700 hover:bg-gray-500 text-white px-4 py-1 rounded-lg shadow transition"
        >
          ← Volver
        </button>
      </div>
        {/* Encabezado */}
        <div className="text-center mb-8">
          <div className="flex justify-center mb-3">
            <div className="h-12 w-12 bg-yellow-500 text-white flex items-center justify-center rounded-full text-xl font-bold shadow-md">
              ✏️
            </div>
          </div>
          <h2 className="text-2xl font-bold text-gray-800">
            Editar cuenta
          </h2>
          <p className="text-gray-500 text-sm mt-1">
            Modifica los datos y guarda los cambios
          </p>
        </div>

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-sm font-medium text-gray-700">
                Nombres
              </label>
              <input
                type="text"
                name="nombres"
                value={form.nombres}
                onChange={handleChange}
                required
                className="w-full border border-gray-300 rounded-lg p-2.5 mt-1 text-sm focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 outline-none"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">
                Apellidos
              </label>
              <input
                type="text"
                name="apellidos"
                value={form.apellidos}
                onChange={handleChange}
                required
                className="w-full border border-gray-300 rounded-lg p-2.5 mt-1 text-sm focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700">Facultad</label>
            <input
              type="text"
              name="facultad"
              value={form.facultad}
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-lg p-2.5 mt-1 text-sm focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 outline-none"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700">Carrera</label>
            <input
              type="text"
              name="carrera"
              value={form.carrera}
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-lg p-2.5 mt-1 text-sm focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 outline-none"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700">
              Correo institucional
            </label>
            <input
              type="email"
              name="correo"
              value={form.correo}
              onChange={handleChange}
              required
              className="w-full border border-gray-300 rounded-lg p-2.5 mt-1 text-sm focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 outline-none"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700">
              Contraseña
            </label>
            <input
              
              name="password"
              value={form.password}
              onChange={handleChange}
              required
              className="w-full border border-gray-300 rounded-lg p-2.5 mt-1 text-sm focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 outline-none"
            />
          </div>

          {/* Botón */}
          <button
            type="submit"
            disabled={loading}
            className={`w-full py-2.5 rounded-lg text-white font-medium transition-all duration-200 ${
              loading
                ? "bg-yellow-400 cursor-not-allowed"
                : "bg-yellow-500 hover:bg-yellow-600 shadow-md hover:shadow-lg"
            }`}
          >
            {loading ? "Guardando cambios..." : "Guardar cambios"}
          </button>
        </form>

        {/* Mensaje */}
        {msg && (
          <p
            className={`text-center mt-5 text-sm font-medium ${
              msg.startsWith("✅")
                ? "text-green-600"
                : msg.startsWith("❌")
                ? "text-red-600"
                : "text-gray-600"
            }`}
          >
            {msg}
          </p>
        )}
      </div>
    </div>
  );
}
