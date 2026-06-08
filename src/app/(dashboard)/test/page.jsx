"use client";
import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabaseClient";
import { ClipboardList, PlusCircle, Trash2, Edit3, Save, X } from "lucide-react";
import Link from "next/link";

export default function Page() {
  const [test, setTest] = useState([]);
  const [loading, setLoading] = useState(true);
  const [nombre, setNombre] = useState("");
  const [msg, setMsg] = useState("");
  const [editando, setEditando] = useState(null);
  const [nuevoNombre, setNuevoNombre] = useState("");

  useEffect(() => {
    cargarTests();
  }, []);

  async function cargarTests() {
    setLoading(true);
    const { data, error } = await supabase
      .from("test")
      .select("*")
      .order("id", { ascending: false });
    if (error) console.error(error);
    setTest(data || []);
    setLoading(false);
  }

  async function crearTest(e) {
    e.preventDefault();
    if (!nombre.trim())
      return setMsg("⚠️ Ingresa un nombre para la autoevaluación.");
    const { error } = await supabase.from("test").insert([{ nombre }]);
    if (error) {
      console.error(error);
      setMsg("❌ Error al crear el test");
    } else {
      setMsg("✅ Creado correctamente.");
      setNombre("");
      cargarTests();
    }
  }

  async function eliminarTest(id, nombre) {
    if (!confirm(`¿Seguro que deseas eliminar "${nombre}"?`)) return;
    const { error } = await supabase.from("test").delete().eq("id", id);
    if (error) {
      console.error(error);
      setMsg("❌ Error al eliminar el test.");
    } else {
      setMsg("🗑️ Test eliminado correctamente.");
      cargarTests();
    }
  }

  async function guardarEdicion(id) {
    if (!nuevoNombre.trim()) return;
    const { error } = await supabase
      .from("test")
      .update({ nombre: nuevoNombre })
      .eq("id", id);
    if (error) {
      console.error(error);
      setMsg("❌ Error al actualizar el nombre.");
    } else {
      setMsg("✅ Nombre actualizado.");
      setEditando(null);
      setNuevoNombre("");
      cargarTests();
    }
  }

  return (
    <div className="p-10 space-y-6">
      {/* Título */}
      <h1 className="text-2xl font-bold flex items-center gap-2">
        <ClipboardList size={24} /> Gestión de Autoevaluaciones
      </h1>

      {/* Formulario */}
      <form
        onSubmit={crearTest}
        className="flex flex-col md:flex-row items-center gap-4 bg-gray-50 p-4 rounded-xl shadow-sm border"
      >
        <label className="text-lg font-medium text-gray-700">Nombre</label>
        <input
          type="text"
          placeholder="Nombre del test"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          className="border border-gray-300 rounded-lg p-2 flex-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <button
          type="submit"
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg shadow transition"
        >
          <PlusCircle size={18} /> Crear
        </button>
      </form>

      {msg && (
        <p className="text-sm text-gray-700 bg-gray-100 p-2 rounded-md">
          {msg}
        </p>
      )}

      {/* Tabla */}
      <div className="bg-white rounded-xl shadow-md p-4 border">
        <h2 className="text-lg font-semibold mb-3 text-gray-700">
          Lista de Autoevaluaciones
        </h2>

        {loading ? (
          <p className="text-gray-500">Cargando...</p>
        ) : test.length === 0 ? (
          <p className="text-gray-500">No hay datos</p>
        ) : (
          <table className="min-w-full bg-white border border-gray-200 rounded-xl shadow-sm">
            <thead className="bg-gray-100 text-gray-700">
              <tr>
                <th className="text-left px-4 py-2 font-semibold">Nombre</th>
                <th className="text-left px-4 py-2 font-semibold">
                  Fecha de creación
                </th>
                <th className="text-center px-4 py-2 font-semibold">
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {test.map((t) => (
                <tr
                  key={t.id}
                  className="hover:bg-gray-50 transition text-gray-800"
                >
                  <td className="px-6 py-3">
                    {editando === t.id ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={nuevoNombre}
                          onChange={(e) => setNuevoNombre(e.target.value)}
                          className="border border-gray-300 rounded-lg p-1.5 flex-1 focus:ring-2 focus:ring-blue-500"
                        />
                        <button
                          onClick={() => guardarEdicion(t.id)}
                          className="bg-green-600 hover:bg-green-700 text-white p-1.5 rounded-lg"
                          title="Guardar"
                        >
                          <Save size={16} />
                        </button>
                        <button
                          onClick={() => {
                            setEditando(null);
                            setNuevoNombre("");
                          }}
                          className="bg-gray-400 hover:bg-gray-500 text-white p-1.5 rounded-lg"
                          title="Cancelar"
                        >
                          <X size={16} />
                        </button>
                      </div>
                    ) : (
                      <span>{t.nombre}</span>
                    )}
                  </td>
                  <td className="px-6 py-3 text-gray-500">
                    {t.fecha_creacion
                      ? new Date(t.fecha_creacion).toLocaleDateString()
                      : "-"}
                  </td>
                  <td className="px-6 py-3 flex flex-wrap justify-center gap-2">
                    <Link
                      href={`/test/opciones?id=${t.id}`}
                      className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded-lg text-sm shadow"
                    >
                      Preguntas
                    </Link>
                    <Link
                      href={`/test/consejo?id=${t.id}`}
                      className="bg-green-600 hover:bg-green-700 text-white px-3 py-2 rounded-lg text-sm shadow"
                    >
                      Consejos
                    </Link>
                    {editando === t.id ? null : (
                      <button
                        onClick={() => {
                          setEditando(t.id);
                          setNuevoNombre(t.nombre);
                        }}
                        className="bg-yellow-500 hover:bg-yellow-600 text-white px-3 py-2 rounded-lg text-sm shadow flex items-center gap-1"
                      >
                        <Edit3 size={16} /> Editar
                      </button>
                    )}
                    <button
                      onClick={() => eliminarTest(t.id, t.nombre)}
                      className="bg-red-600 hover:bg-red-700 text-white px-3 py-2 rounded-lg text-sm shadow flex items-center gap-1"
                    >
                      <Trash2 size={16} /> Eliminar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
