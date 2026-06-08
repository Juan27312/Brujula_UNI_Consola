"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import ReactMarkdown from "react-markdown";

const MensajeSemanal = () => {
  const [mensaje, setMensaje] = useState(null);
  const [titulo, setTitulo] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [imagen, setImagen] = useState("");

  const [file, setFile] = useState(null);

  const fetch = async () => {
    const { data } = await supabase
      .from("mensaje_semanal")
      .select("*")
      .single();
    setTitulo(data.titulo);
    setDescripcion(data.descripcion);
    setImagen(data.img_url || "");
    console.log(data);
    setMensaje(data || []);
  };

  useEffect(() => {
    fetch();
  }, []);

  // Subir archivo al bucket "mensajes"
  const subirImagen = async () => {
    if (!file) return imagen; // si no se selecciona nueva imagen, mantener la actual

    const fileName = `mensaje_semanal/${Date.now()}-${file.name}`;
    const { error: uploadError } = await supabase.storage
      .from("img") // asegúrate de tener creado el bucket en Supabase Storage
      .upload(fileName, file);

    if (uploadError) {
      console.error(uploadError);
      return imagen;
    }

    // Obtener URL pública
    const { data } = supabase.storage.from("img").getPublicUrl(fileName);
    return data.publicUrl;
  };

  //Editar
  const editar = async (e) => {
    e.preventDefault();
    if (!mensaje?.id) return;

    const nuevaURL = await subirImagen();
    await supabase
      .from("mensaje_semanal")
      .update({ titulo, descripcion, img_url: nuevaURL })
      .eq("id", mensaje.id);
    fetch();
  };

  return (
    <div className="max-w-3xl mx-auto mt-10 p-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {mensaje ? (
          <div className="bg-white p-4 rounded shadow">
            {mensaje.img_url && (
              <img
                src={mensaje.img_url}
                alt="Imagen mensaje"
                className="w-full h-60 object-cover rounded mb-4"
              />
            )}
            <h2 className="font-bold text-[22px] text-center">
              {mensaje.titulo}
            </h2>

            <div className="prose prose-sm max-w-none">
              <ReactMarkdown
                components={{
                  h1: ({ children }) => (
                    <h1 className="text-xl font-bold mb-4 mt-6">{children}</h1>
                  ),
                  h2: ({ children }) => (
                    <h2 className="text-xl font-bold mb-3 mt-5">{children}</h2>
                  ),
                  h3: ({ children }) => (
                    <h3 className="text-lg font-bold mb-2 mt-4">{children}</h3>
                  ),
                  h4: ({ children }) => (
                    <h4 className="text-base font-bold mb-2 mt-3">
                      {children}
                    </h4>
                  ),
                  p: ({ children }) => (
                    <p className="mb-2 leading-relaxed">{children}</p>
                  ),
                  ul: ({ children }) => (
                    <ul className="list-disc list-inside mb-3 space-y-1">
                      {children}
                    </ul>
                  ),
                  ol: ({ children }) => (
                    <ol className="list-decimal list-inside mb-3 space-y-1">
                      {children}
                    </ol>
                  ),
                  li: ({ children }) => <li className="ml-4">{children}</li>,
                  blockquote: ({ children }) => (
                    <blockquote className="border-l-4 border-gray-300 pl-4 italic my-4 text-gray-600">
                      {children}
                    </blockquote>
                  ),
                  code: ({ children }) => (
                    <code className="bg-gray-100 px-2 py-1 rounded text-sm font-mono">
                      {children}
                    </code>
                  ),
                  strong: ({ children }) => (
                    <strong className="font-bold">{children}</strong>
                  ),
                  em: ({ children }) => <em className="italic">{children}</em>,
                  del: ({ children }) => (
                    <del className="line-through">{children}</del>
                  ),
                }}
              >
                {mensaje.descripcion}
              </ReactMarkdown>
            </div>
          </div>
        ) : (
          <p>Escribir</p>
        )}

        {/* FORMUACIO DE EDICION */}
        {mensaje && (
          <form
            onSubmit={editar}
            className="bg-white p-6 rounded shadow flex flex-col gap-4"
          >
            <h2 className="font-bold text-[20px] text-center">
              Editar Mensaje Semanal
            </h2>
            <input
              type="text"
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              className="border rounded p-2"
              placeholder="Nuevo título"
            />
            <textarea
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              className="border rounded p-2 min-h-[350px]"
              placeholder="Nueva descripción"
            />
            <div className="flex flex-col gap-2">
              <label className="font-semibold text-gray-700">Imagen</label>

             
              <label className="cursor-pointer bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg text-center transition duration-200">
                Seleccionar imagen
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setFile(e.target.files[0])}
                  className="hidden"
                />
              </label>

              {/* Vista previa */}
              {imagen && (
                <div className="mt-2">
                  <img
                    src={imagen}
                    alt="preview"
                    className="w-full h-40 object-cover rounded-lg shadow-md border"
                  />
                </div>
              )}
            </div>

            <button
              type="submit"
              className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
            >
              Guardar cambios
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
export default MensajeSemanal;
