"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import ReactMarkdown from "react-markdown";

const Bienvenida = () => {
  const [bienvenida, setBinvenida] = useState(null);
  const [titulo, setTitulo] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const fetchBienvenida = async () => {
    const { data } = await supabase.from("bienvenida").select("*").single();
    setTitulo(data.titulo);
    setDescripcion(data.descripcion);
    console.log(data);
    setBinvenida(data || []);
  };

  useEffect(() => {
    fetchBienvenida();
  }, []);

  //Editar
  const editar = async (e) => {
    e.preventDefault();
    if (!bienvenida?.id) return;

    await supabase
      .from("bienvenida")
      .update({ titulo, descripcion })
      .eq("id", bienvenida.id);
    fetchBienvenida();
  };

  return (
    <div className="max-w-3xl mx-auto mt-10 p-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {bienvenida ? (
          <div className="bg-white p-4 rounded shadow">
            <h2 className="font-bold text-[20px] text-center">
              {bienvenida.titulo}
            </h2>
            <div className="prose prose-sm max-w-none">
              <ReactMarkdown
                components={{
                  h1: ({ children }) => (
                    <h1 className="text-2xl font-bold mb-4 mt-6">{children}</h1>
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
                    <p className="mb-3 leading-relaxed">{children}</p>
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
                {bienvenida.descripcion}
              </ReactMarkdown>
            </div>
          </div>
        ) : (
          <p>Escribir</p>
        )}

        {/* FORMUACIO DE EDICION */}
        {bienvenida && (
          <form
            onSubmit={editar}
            className="bg-white p-6 rounded shadow flex flex-col gap-4"
          >
            <h2 className="font-bold text-[20px] text-center">
              Editar Bienvenida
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
            <button
              type="submit"
              className="bg-[var(--colorBase)] text-white px-4 py-2 rounded "
            >
              Guardar cambios
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
export default Bienvenida;
