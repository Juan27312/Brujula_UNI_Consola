"use client";
import {supabase} from "@/lib/supabaseClient";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function Nuevo(){

    const router = useRouter();
    const [form, setForm] = useState({
        titulo:"",
        descripcion:"",
    });

    const handleChange = (e)=>
        setForm({...form, [e.target.name]: e.target.value });

    const crear = async (e)=>{
        e.preventDefault();
    
        const {error} = await supabase.from("tema_foro").insert([form]);
        if (error){
            console.error("Error:", error);
            
        }else{
            router.back();
        }
    };

    return (
  <div className="max-w-2xl mx-auto bg-white shadow-lg rounded-xl p-8 mt-10 border border-gray-100">
    <button
          onClick={() => router.back()}
          className="bg-gray-700 hover:bg-gray-500 text-white px-4 py-1 mb-10 rounded-lg shadow transition"
        >
          ← Volver
        </button>
    <h1 className="text-2xl font-bold text-gray-800 mb-6">
      Crear nuevo tema 💬
    </h1>

    <form onSubmit={crear} className="space-y-6">
      {/* Título */}
      <div>
        <label
          htmlFor="titulo"
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          Título del tema
        </label>
        <input
          type="text"
          name="titulo"
          id="titulo"
          onChange={handleChange}
          value={form.titulo}
          placeholder="Ej. La IA como herramienta de estudio"
          className="w-full px-4 py-2 border border-gray-400 rounded-lg shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition duration-150 ease-in-out"
          required
        />
      </div>

      {/* Descripción */}
      <div>
        <label
          htmlFor="descripcion"
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          Contenido
        </label>
        <textarea
          name="descripcion"
          id="descripcion"
          onChange={handleChange}
          value={form.descripcion}
          placeholder="Escribe aquí tu pregunta o tema de discusión..."
          rows="10"
          className="w-full px-4 py-2 border border-gray-400 rounded-lg shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition duration-150 ease-in-out resize-none"
          required
        />
      </div>

      {/* Botón */}
      <div className="flex justify-end">
        <button
          type="submit"
          className="px-5 py-2.5 bg-blue-600 text-white font-medium rounded-lg shadow hover:bg-blue-700 transition duration-150 ease-in-out"
        >
          Guardar tema
        </button>
      </div>
    </form>
  </div>
);

}