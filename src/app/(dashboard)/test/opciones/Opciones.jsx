"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import { PlusCircle, ListChecks, Trash2, Edit3, Save } from "lucide-react";

export default function Page() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = searchParams.get("id");
  const [test, setTest] = useState(null);
  const [preguntas, setPreguntas] = useState([]);
  const [nuevaPregunta, setNuevaPregunta] = useState("");
  const [msg, setMsg] = useState("");
  const [nuevasOpciones, setNuevasOpciones] = useState({});

  useEffect(() => {
    cargarTest();
    cargarPreguntas();
  }, [id]);

  async function cargarTest() {
    const { data } = await supabase
      .from("test")
      .select("*")
      .eq("id", id)
      .single();
    setTest(data);
  }

  async function cargarPreguntas() {
    const { data: preguntas } = await supabase
      .from("pregunta")
      .select("id, pregunta,orden, opcion_respuesta(id, respuesta, puntaje)")
      .eq("test_id", id)
      .order("orden", { ascending: true });
    setPreguntas(preguntas || []);
  }

  async function crearPregunta(e) {
    e.preventDefault();
    if (!nuevaPregunta.trim())
      return setMsg("⚠️ Escribe una pregunta primero.");
    if (preguntas.length >= 10) {
      return setMsg("⚠️ No puedes agregar más de 10 preguntas.");
    }
    const nuevoOrden = (preguntas[preguntas.length - 1]?.orden || 0) + 1;

    const { error } = await supabase
      .from("pregunta")
      .insert([{ test_id: id, pregunta: nuevaPregunta, orden: nuevoOrden }]);
    if (error) {
      console.error(error);
      setMsg("❌ Error al crear la pregunta.");
    } else {
      setMsg("✅ Pregunta agregada.");
      setNuevaPregunta("");
      cargarPreguntas();
    }
  }
  async function actualizarPregunta(preguntaId, nuevoTexto, nuevoOrden) {
    if (!nuevoTexto?.trim() && !nuevoOrden) return;
    const { error } = await supabase
      .from("pregunta")
      .update({ pregunta: nuevoTexto, orden: nuevoOrden })
      .eq("id", preguntaId);
    if (error) {
      console.error(error);
      setMsg("❌ Error al actualizar la pregunta.");
    } else {
      setMsg("✅ Pregunta actualizada.");
      cargarPreguntas();
    }
  }

  async function crearOpcion(preguntaId) {
    const opcion = nuevasOpciones[preguntaId];
    if (!opcion?.respuesta || opcion.puntaje === "") return;

    const preguntaAct = preguntas.find((p) => p.id === preguntaId);
    const cantidadOpciones = preguntaAct?.opcion_respuesta?.length || 0;

    if (cantidadOpciones >= 5) {
      return setMsg("⚠️ No puedes agregar más de 5 opciones.");
    }

    const { error } = await supabase.from("opcion_respuesta").insert([
      {
        pregunta_id: preguntaId,
        respuesta: opcion.respuesta,
        puntaje: Number(opcion.puntaje),
      },
    ]);

    if (error) {
      console.error(error);
      setMsg("❌ Error al crear la opción.");
    } else {
      setMsg("✅ Opción agregada.");
      setNuevasOpciones((prev) => ({
        ...prev,
        [preguntaId]: { respuesta: "", puntaje: "" },
      }));
      cargarPreguntas();
    }
  }

  async function eliminarPregunta(preguntaId) {
    if (!confirm("¿Seguro que deseas eliminar esta pregunta y sus opciones?"))
      return;
    const { error } = await supabase
      .from("pregunta")
      .delete()
      .eq("id", preguntaId);
    if (error) {
      console.error(error);
      setMsg("❌ Error al eliminar la pregunta.");
    } else {
      setMsg("🗑️ Pregunta eliminada.");
      cargarPreguntas();
    }
  }

  async function eliminarOpcion(opcionId) {
    if (!confirm("¿Eliminar esta opción de respuesta?")) return;
    const { error } = await supabase
      .from("opcion_respuesta")
      .delete()
      .eq("id", opcionId);
    if (error) {
      console.error(error);
      setMsg("❌ Error al eliminar la opción.");
    } else {
      setMsg("🗑️ Opción eliminada.");
      cargarPreguntas();
    }
  }

  return (
    <div className="p-6 space-y-6">
      {test ? (
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <ListChecks size={24} /> {test.nombre}
        </h1>
      ) : (
        <p>Cargando test...</p>
      )}

      <button
        onClick={() => router.back()}
        className="bg-gray-700 hover:bg-gray-500 text-white px-4 py-1 rounded-lg shadow transition"
      >
        ← Volver
      </button>

      {/* Crear nueva pregunta */}
      <form
        onSubmit={crearPregunta}
        className="flex flex-col md:flex-row items-center gap-3 bg-gray-50 p-4 rounded-xl shadow-sm"
      >
        <label>Pregunta(10 maximo):</label>
        <input
          type="text"
          placeholder="Escribe una nueva pregunta"
          value={nuevaPregunta}
          onChange={(e) => setNuevaPregunta(e.target.value)}
          className="border border-gray-300 rounded-lg p-2 flex-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <button
          type="submit"
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition"
        >
          <PlusCircle size={18} /> Agregar
        </button>
      </form>

      {msg && <p className="text-x text-gray-900">{msg}</p>}

      {/* Lista de preguntas */}
      <div className="space-y-6">
        {preguntas.map((p) => (
          <div
            key={p.id}
            className="bg-white rounded-xl shadow-md p-4 border border-gray-100"
          >
            <div className="flex justify-between items-center mb-3 p-3 bg-gray-50 rounded-xl shadow-sm">
              {p.editando ? (
                <div className="flex flex-1 items-center gap-3">
                  <input
                    type="number"
                    value={p.orden ?? ""}
                    onChange={(e) =>
                      setPreguntas((prev) =>
                        prev.map((preg) =>
                          preg.id === p.id
                            ? { ...preg, orden: Number(e.target.value) }
                            : preg
                        )
                      )
                    }
                    className="w-20 px-3 py-2 border rounded-lg text-center focus:outline-none focus:ring-2 focus:ring-blue-300"
                  />
                  <input
                    type="text"
                    value={p.pregunta}
                    onChange={(e) =>
                      setPreguntas((prev) =>
                        prev.map((preg) =>
                          preg.id === p.id
                            ? { ...preg, pregunta: e.target.value }
                            : preg
                        )
                      )
                    }
                    className="flex-1 px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-300"
                  />
                  <button
                    onClick={() => {
                      actualizarPregunta(p.id, p.pregunta, p.orden);
                      setPreguntas((prev) =>
                        prev.map((preg) =>
                          preg.id === p.id ? { ...preg, editando: false } : preg
                        )
                      );
                    }}
                    className="bg-green-600 hover:bg-green-700 text-white p-2 rounded-lg"
                  >
                    <Save size={18} />
                  </button>
                </div>
              ) : (
                <div className="flex flex-1 items-center gap-3">
                  <span className="font-semibold text-gray-700 w-10 text-center">
                    {p.orden ?? "-"}
                  </span>
                  <span className="text-gray-800 text-lg flex-1">
                    {p.pregunta}
                  </span>
                  <button
                    onClick={() =>
                      setPreguntas((prev) =>
                        prev.map((preg) =>
                          preg.id === p.id ? { ...preg, editando: true } : preg
                        )
                      )
                    }
                    className="bg-blue-600 hover:bg-blue-700 text-white p-2 rounded-lg"
                  >
                    <Edit3 size={18} />
                  </button>
                </div>
              )}

              <button
                onClick={() => eliminarPregunta(p.id)}
                className="text-red-600 hover:text-red-800 p-2 ml-2"
              >
                <Trash2 size={20} />
              </button>
            </div>

            {/* Opciones existentes */}
            <ul className="space-y-1 mb-4">
              {p.opcion_respuesta?.length > 0 ? (
                p.opcion_respuesta.map((o) => (
                  <li
                    key={o.id}
                    className="flex justify-between items-center text-sm bg-gray-50 px-3 py-2 rounded-md"
                  >
                    <div>
                      <span className="font-medium">{o.respuesta}</span>{" "}
                      <span className="text-gray-600">
                        (Puntaje: {o.puntaje})
                      </span>
                    </div>
                    <button
                      onClick={() => eliminarOpcion(o.id)}
                      className="text-red-500 hover:text-red-700 transition"
                      title="Eliminar opción"
                    >
                      <Trash2 size={16} />
                    </button>
                  </li>
                ))
              ) : (
                <p className="text-gray-400 text-sm">Sin opciones todavía.</p>
              )}
            </ul>

            {/* Nueva opción */}
            <div className="flex flex-col md:flex-row gap-2">
              <input
                type="text"
                placeholder="Nueva opción"
                value={nuevasOpciones[p.id]?.respuesta || ""}
                onChange={(e) =>
                  setNuevasOpciones((prev) => ({
                    ...prev,
                    [p.id]: { ...prev[p.id], respuesta: e.target.value },
                  }))
                }
                className="border border-gray-300 rounded-lg p-2 flex-1"
              />
              <input
                type="number"
                placeholder="Puntaje"
                value={nuevasOpciones[p.id]?.puntaje || ""}
                onChange={(e) =>
                  setNuevasOpciones((prev) => ({
                    ...prev,
                    [p.id]: { ...prev[p.id], puntaje: e.target.value },
                  }))
                }
                className="border border-gray-300 rounded-lg p-2 w-24"
              />
              <button
                type="button"
                onClick={() => crearOpcion(p.id)}
                className="flex items-center gap-1 bg-green-600 hover:bg-green-700 text-white px-3 py-2 rounded-lg transition"
              >
                <PlusCircle size={16} /> Añadir opción
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
