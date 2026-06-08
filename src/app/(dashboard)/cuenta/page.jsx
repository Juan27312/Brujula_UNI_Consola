"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import Link from "next/link";

export default function CuentasPage() {
  const [estudiantes, setEstudiantes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");

  const tablaPerfil = 'perfiles_estudiante';
  
  const tablaAuth = 'auth_estudiante';

  // 🔹 Cargar datos con JOIN
  const fetchEstudiantes = async () => {
    setLoading(true);
    setMsg("");

    const { data, error } = await supabase.from(tablaPerfil).select(`
        id,
        nombres,
        apellidos,
        carrera,
        facultad,
        ${tablaAuth} ( id, correo,password )
      `);

    if (error) {
      console.error(error);
      setMsg("❌ Error al cargar estudiantes");
    } else {
      setEstudiantes(data);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchEstudiantes();
  }, []);

  // 🔹 Eliminar cuenta (auth + perfil)
  const handleDelete = async (authId) => {
    if (!confirm("¿Deseas eliminar esta cuenta permanentemente?")) return;

    const { error } = await supabase
      .from(tablaAuth)
      .delete()
      .eq("id", authId);

    if (error) {
      console.error(error);
      setMsg("❌ Error al eliminar");
    } else {
      setMsg("✅ Cuenta eliminada correctamente");
      fetchEstudiantes();
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 px-6 py-10">
      <div className="max-w-5xl mx-auto bg-white p-6 rounded-2xl shadow-md">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-semibold text-gray-800">
            Gestión de Cuentas
          </h2>
          
          <Link
            href={`/cuenta/nuevo?perfil=${tablaPerfil}&auth=${tablaAuth}`}
            className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg shadow"
          >
            + Registrar
          </Link>
        </div>

        {msg && (
          <p
            className={`mb-4 text-sm text-center ${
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

        {loading ? (
          <p className="text-center text-gray-500">Cargando estudiantes...</p>
        ) : estudiantes.length === 0 ? (
          <p className="text-center text-gray-500">
            No hay cuentas registradas.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full border border-gray-200 rounded-lg overflow-hidden">
              <thead className="bg-gray-100">
                <tr className="text-left text-gray-700">
                  <th className="py-3 px-4">Nombre</th>
                  <th className="py-3 px-4">Carrera</th>
                  <th className="py-3 px-4">Correo</th>
                  <th className="py-3 px-4 text-center">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {estudiantes.map((est) => (
                  <tr
                    key={est.id}
                    className="border-t hover:bg-gray-50 transition"
                  >
                    <td className="py-3 px-4">
                      {est.nombres} {est.apellidos}
                    </td>
                    <td className="py-3 px-4">{est.carrera}</td>
                    <td className="py-3 px-4">{est[tablaAuth]?.correo}</td>

                    <td className="py-3 px-4 text-center space-x-2">
                      <Link
                        href={`/cuenta/editar?id=${est[tablaAuth]?.id}&perfil=${tablaPerfil}&auth=${tablaAuth}`}
                        className="bg-yellow-500 hover:bg-yellow-600 text-white px-4 py-2 rounded-lg shadow"
                      >
                        ✏️ Editar
                      </Link>
                      <button
                        onClick={() => handleDelete(est[tablaAuth]?.id)}
                        className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg shadow"
                      >
                        🗑Eliminar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
