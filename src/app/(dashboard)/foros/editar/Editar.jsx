
import {supabase} from "@/lib/supabaseClient";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
export default function Editar(){
    const tabla = "tema_foro";
    const router = useRouter();
    const searchParams = useSearchParams();
    const id = searchParams.get("id");
    const nuevaFecha = new Date().toISOString();

    const [form, setForm] = useState({
        titulo: "",
        descripcion: "",
        fecha:"",
    });

    useEffect(()=>{
        const fetch = async ()=>{
            if(!id) return;
            const {data, error} = await supabase
            .from(tabla)
            .select("*")
            .eq("id",id)
            .single();

            if(error){
                console.log("Error:",error)
            }else{
                setForm(data);
            }
        }
        fetch();
    },[id]);
    const handleChange = (e)=>
        setForm({...form, [e.target.name]: e.target.value});


    const editar = async (e) =>{
        e.preventDefault();

        const {error} = await supabase
        .from(tabla)
        .update({...form, fecha: nuevaFecha})
        .eq("id",id);

        if(error){
            console.error(error.message);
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
      Editar tema ✏️
    </h1>

    <form onSubmit={editar} className="space-y-6">
      {/* Título */}
      <div>
        <label
          htmlFor="titulo"
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          Título del tema
        </label>
        <input
          name="titulo"
          type="text"
          id="titulo"
          onChange={handleChange}
          value={form.titulo}
          placeholder="Actualiza el título del tema"
          className="w-full px-4 py-2 border border-gray-400 rounded-lg shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition duration-150 ease-in-out"
          required
        />
      </div>

      {/* Contenido */}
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
          placeholder="Modifica el contenido del tema..."
          rows="10"
          className="w-full px-4 py-2 border border-gray-400 rounded-lg shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition duration-150 ease-in-out resize-none"
          required
        />
      </div>

      {/* Botón */}
      <div className="flex justify-end">
        <button
          type="submit"
          className="px-5 py-2.5 bg-yellow-500 text-white font-medium rounded-lg shadow hover:bg-yellow-600 transition duration-150 ease-in-out"
        >
          Guardar cambios
        </button>
      </div>
    </form>
  </div>
);


}