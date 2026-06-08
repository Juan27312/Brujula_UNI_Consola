"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabaseClient";
import ReactMarkdown from "react-markdown";
import { Edit3, Trash2 } from "lucide-react";

export default function Foros() {
  const [foros, setForos] = useState([]);
  const [mensajes, setMensajes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchForos();
  }, []);

  const fetchForos = async () => {
    const { data, error } = await supabase
      .from("tema_foro")
      .select("id, titulo, descripcion, fecha")
      .order("id", true);

    if (error) {
      console.error(error);
    } else {
      setForos(data);
      data.forEach((tema) => fetchMensaje(tema.id));
    }
    setLoading(false);
  };

  const fetchMensaje = async (temaId) => {
    const { data, error } = await supabase
      .from("mensaje_foro")
      .select("id,contenido,fecha, user_id, perfiles_estudiante(nombres,apellidos)")
      .eq("tema_id", temaId);

    if (error) {
      console.error(error);
    } else {
      setMensajes((prev) => ({ ...prev, [temaId]: data }));
    }
  };

  const handleDelete = async (id) => {
    await supabase.from("tema_foro").delete().eq("id", id);
    setForos((prev) => prev.filter((f) => f.id !== id));
  };

  const handleDeleteMensaje = async (id, temaId) => {
    await supabase.from("mensaje_foro").delete().eq("id", id);
    setMensajes((prev) => ({
      ...prev,
      [temaId]: prev[temaId].filter((m) => m.id !== id),
    }));
  };

  if (loading) return <p className="text-center py-10 text-gray-500">Cargando...</p>;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 min-h-screen">
      {/* Header */}
      <div className="flex items-center justify-between pb-5 border-b border-gray-200 mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Comunidad de Foros 💡</h1>
        <Link
          href="/foros/nuevo"
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg text-white bg-blue-600 hover:bg-blue-700 transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
          </svg>
          Publicar nuevo
        </Link>
      </div>

      {foros.length > 0 ? (
        <div className="space-y-5">
          {foros.map((n) => (
            <div
              key={n.id}
              className="bg-white rounded-xl border border-gray-100 shadow-sm p-5"
            >
              {/* Título y descripción */}
              <h2 className="font-semibold text-lg text-gray-800 mb-1">{n.titulo}</h2>
              <div className="prose prose-sm text-gray-500 mb-3 ">
                <ReactMarkdown>{n.descripcion}</ReactMarkdown>
              </div>

              {/* Meta + acciones en la misma fila */}
              <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                <p className="text-xs text-gray-600">
                  {new Date(n.fecha).toLocaleString("es-ES", {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
                <div className="flex items-center gap-2">
                  <Link
                    href={`/foros/editar?id=${n.id}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-amber-100 text-amber-800 hover:bg-amber-200 transition-colors"
                  >
                    <Edit3 size={13} /> Editar
                  </Link>
                  <button
                    onClick={() => handleDelete(n.id)}
                    className="inline-flex items-center justify-center w-12 h-12 rounded-lg border border-red-600 text-red-600 hover:text-white hover:bg-red-600 hover:border-red-600 transition-colors"
                    aria-label="Eliminar tema"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>

              {/* Respuestas */}
              <div className="mt-4 bg-red-50 rounded-lg p-3">
                <p className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-2">
                  Respuestas
                </p>
                {mensajes[n.id]?.length > 0 ? (
                  <ul className="space-y-2">
                    {mensajes[n.id].map((m) => (
                      <li
                        key={m.id}
                        className="flex items-start justify-between gap-3 bg-white border border-gray-500 rounded-lg px-3 py-2"
                      >
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-gray-900 leading-snug">{m.contenido}</p>
                          <p className="text-xs text-gray-700 mt-1">
                            {m.perfiles_estudiante?.nombres} {m.perfiles_estudiante?.apellidos} ·{" "}
                            {new Date(m.fecha).toLocaleString("es-ES", {
                              day: "numeric",
                              month: "short",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </p>
                        </div>
                        <button
                          onClick={() => handleDeleteMensaje(m.id, n.id)}
                          className="flex-shrink-0 inline-flex items-center justify-center w-10 h-10 rounded-md border border-gray-200 text-red-600 hover:text-white hover:bg-red-600 hover:border-red-600 transition-colors"
                          aria-label="Eliminar respuesta"
                        >
                          <Trash2 size={18} />
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-gray-400 italic">Sin respuestas aún.</p>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center h-56 bg-white rounded-xl border border-dashed border-gray-200 p-8">
          <svg className="w-10 h-10 text-gray-300 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <p className="text-sm text-gray-500 font-medium">Aún no hay publicaciones en los foros.</p>
          <p className="text-xs text-gray-400 mt-1">Sé el primero en crear uno.</p>
        </div>
      )}
    </div>
  );
}