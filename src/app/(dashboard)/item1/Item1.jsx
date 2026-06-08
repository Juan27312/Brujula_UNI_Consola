"use client";
import React, { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import ReactMarkdown from "react-markdown";

export default function Aprender() {
  const searchParams = useSearchParams();
  const tipo = searchParams.get("tipo");
  const itemParam = searchParams.get("item");

  const [items, setItems] = useState([]);
  const [aprender, setAprender] = useState(null);
  const [loading, setLoading] = useState(true);

  // ✅ Cargar datos
  useEffect(() => {
    const fetchData = async () => {
      if (!itemParam || !tipo) return;
      try {
        setLoading(true);

        // Item principal
        const { data: aprenderData, error: aprenderError } = await supabase
          .from(`item${itemParam}`)
          .select("*")
          .eq("id", tipo)
          .single();

        if (aprenderError) throw aprenderError;
        setAprender(aprenderData);

        // Subitems con conteo de likes

        const { data: itemsData, error: itemsError } = await supabase
          .from(`sub_items${itemParam}`)
          .select(
            `
    id, titulo, subtitulo, img, fecha_publicacion, descripcion, fuente, link,
    archivo, video,
    sub_items${itemParam}_likes (id),
    sub_items${itemParam}_comentarios(
      id, comentario, fecha_comentario,
      perfiles_estudiante(nombres, apellidos, foto)
    )` ).eq(`item${itemParam}_id`, tipo)
          .order("fecha_publicacion", { ascending: false });

        if (itemsError) throw itemsError;

        const itemsConInfo = itemsData.map((n) => ({
          ...n,
          totalLikes: n[`sub_items${itemParam}_likes`]?.length || 0,
          comentarios: n[`sub_items${itemParam}_comentarios`] || [],
        }));

        setItems(itemsConInfo || []);
      } catch (error) {
        console.error("Error cargando datos:", error.message);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [tipo, itemParam]);

  // ✅ Obtener link embebido de YouTube
  const getYoutubeEmbedUrl = (url) => {
    if (!url) return "";
    const regex =
      /(?:youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/;
    const match = url.match(regex);
    return match?.[1] ? `https://www.youtube.com/embed/${match[1]}` : url;
  };

  // ✅ Eliminar subitem
  const handleDelete = async (id) => {
    try {
      const { data: item } = await supabase
        .from(`sub_items${itemParam}`)
        .select("img, archivo")
        .eq("id", id)
        .single();

      await supabase.from(`sub_items${itemParam}`).delete().eq("id", id);

      const files = [item?.img, item?.archivo]
        .filter(Boolean)
        .map((url) => url.split("/").pop());

      if (files.length) {
        await supabase.storage.from("imagen").remove(files);
      }

      setItems((prev) => prev.filter((i) => i.id !== id));
    } catch {}
  };

  if (loading) return <p className="text-center py-10">Cargando...</p>;

  return (
    <div className="mx-auto mt-10 p-6 max-w-5xl">
      {/* Título principal */}
      {aprender && (
        <h1 className="text-2xl font-bold text-gray-800 mb-6">
          {aprender.descripcion}
        </h1>
      )}

      {/* Botón nuevo */}
      <div className="flex items-center justify-between mb-6">
        <Link
          href={`/item1/nuevo?tipo=${tipo}&item=${itemParam}`}
          className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-3 rounded-lg shadow transition"
        >
          ➕ Nuevo
        </Link>
      </div>

      {/* Lista subitems */}
      {items.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 gap-4">
          {items.map((item) => (
            <div
              key={item.id}
              className="bg-white shadow-md rounded-xl overflow-hidden hover:shadow-lg transition p-6"
            >
              {/* 1. Título */}
              <h2 className="text-lg font-semibold mb-1">{item.titulo}</h2>

              {/* 2. Subtítulo */}
              {item.subtitulo && (
                <p className="text-sm text-gray-500 mb-3">{item.subtitulo}</p>
              )}

              {/* 3. Imagen */}
              {item.img && (
                <img
                  src={item.img}
                  alt={item.titulo}
                  className="w-full h-48 object-cover rounded-md mb-4"
                />
              )}

              {/* 4. Fecha */}
              <p className="text-xs text-gray-400 mb-3">
                Publicado:{" "}
                {new Date(item.fecha_publicacion).toLocaleDateString()}
              </p>

              {/* 5. Descripción Markdown */}
              {item.descripcion && (
                <div className="prose prose-sm text-gray-600 mb-3">
                  <ReactMarkdown>{item.descripcion}</ReactMarkdown>
                </div>
              )}

              {/* 6. Fuente */}
              {item.fuente && (
                <p className="text-sm text-gray-500 mb-3">
                  Fuente: {item.fuente}
                </p>
              )}

              {/* 7. Link externo */}
              {item.link && (
                <div className="mb-3">
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    🔗 Enlace:
                  </label>
                  <a
                    href={item.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-blue-600 underline break-words"
                  >
                    {item.link}
                  </a>
                </div>
              )}

              {/* 8. Archivo */}
              {item.archivo && (
                <div className="mb-3">
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    📂 Archivo:
                  </label>
                  <a
                    href={item.archivo}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-green-600 underline break-words"
                  >
                    Descargar archivo
                  </a>
                </div>
              )}

              {/* 9. Video */}
              {item.video && (
                <div className="mt-4 w-full">
                  <p className="mb-2 font-semibold">🎬 Video:</p>
                  <div
                    className="relative w-full"
                    style={{ paddingBottom: "56.25%" }}
                  >
                    <iframe
                      className="absolute top-0 left-0 w-full h-full rounded-md"
                      src={getYoutubeEmbedUrl(item.video)}
                      title="YouTube video player"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    ></iframe>
                  </div>
                </div>
              )}

              {/* LIKES */}
              <div className="mt-2 flex items-center space-x-2">
                <span className="text-gray-700 font-semibold">
                  ❤️ {item.totalLikes} likes
                </span>
              </div>

              {/* comentarios */}
              <div className="mt-4 border-t pt-3">
                <h3 className="font-semibold text-gray-700 mb-2">
                  💬 Comentarios ({item.comentarios.length})
                </h3>

                {Array.isArray(item.comentarios) &&
                item.comentarios.length > 0 ? (
                  <ul className="space-y-2">
                    {item.comentarios.map((c) => (
                      <li
                        key={c.id}
                        className="border rounded-lg p-2 bg-gray-50 flex gap-2"
                      >
                        <img
                          src={
                            c.perfiles_estudiante?.foto || "/default-avatar.png"
                          }
                          alt="avatar"
                          className="w-8 h-8 rounded-full"
                        />
                        <div>
                          <p className="text-sm font-semibold">
                            {c.perfiles_estudiante?.nombres}{" "}
                            {c.perfiles_estudiante?.apellidos}
                          </p>
                          <p className="text-sm text-gray-700">
                            {c.comentario}
                          </p>
                          <p className="text-xs text-gray-400">
                            {new Date(c.fecha_comentario).toLocaleDateString()}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-gray-500 italic">
                    Sin comentarios aún.
                  </p>
                )}
              </div>

              {/* 🔘 Botones acciones */}
              <div className="flex justify-end gap-3 mt-4">
                <Link
                  href={`/item1/editar?id=${item.id}&item=${itemParam}`}
                  className="bg-yellow-500 hover:bg-yellow-600 text-white px-4 py-2 rounded-lg shadow"
                >
                  ✏️ Editar
                </Link>
                <button
                  onClick={() => handleDelete(item.id)}
                  className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg shadow"
                >
                  🗑 Eliminar
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-center text-gray-500 italic">
          No hay items registrados
        </p>
      )}
    </div>
  );
}
