"use client";
import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import { ListChecks, PlusCircle, Lightbulb, Trash2, Edit3 } from "lucide-react";

import ReactMarkdown from "react-markdown";
export default function ConsejosPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = searchParams.get("id");

  const [consejos, setConsejos] = useState([]);
  const [test, setTest] = useState(null);
  const [totalPuntaje, setTotalPuntaje] = useState(0);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);

  const [form, setForm] = useState({
    id: null,
    rango_min: "",
    rango_max: "",
    consejo: "",
    link: "",
    img: "",
    doc: "",
  });
  const [msg, setMsg] = useState({ text: "", type: "info" });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) {
      cargarTest();
      cargarConsejos();
      calcularTotalPuntaje();
    }
  }, [id]);

  // 🔹 Cargar información del test
  async function cargarTest() {
    const { data, error } = await supabase
      .from("test")
      .select("*")
      .eq("id", id)
      .single();
    if (!error) setTest(data);
  }

  // 🔹 Cargar consejos existentes
  async function cargarConsejos() {
    setLoading(true);
    const { data, error } = await supabase
      .from("consejo_resultado")
      .select("*")
      .eq("test_id", id)
      .order("rango_min", { ascending: true });
    if (!error) setConsejos(data || []);
    setLoading(false);
  }

  // 🔹 Calcular el total de puntajes del test
  async function calcularTotalPuntaje() {
    const { data, error } = await supabase.rpc("total_max_puntaje", {
      test_id: id,
    });
    if (error) return console.error(error);
    setTotalPuntaje(data || 0);
  }

  // 🔹 Crear o editar consejo con validaciones mejoradas
  async function guardarConsejo(e) {
    e.preventDefault();
    setMsg({ text: "", type: "info" });

    const min = Number(form.rango_min);
    const max = Number(form.rango_max);

    // Validaciones
    if (!form.consejo.trim())
      return setMsg({ text: "⚠️ Escribe el consejo primero.", type: "error" });
    if (!min || !max)
      return setMsg({
        text: "⚠️ Define los rangos de puntaje.",
        type: "error",
      });
    if (min < 0 || max < 0)
      return setMsg({
        text: "⚠️ Los rangos deben ser números positivos.",
        type: "error",
      });
    if (min > max)
      return setMsg({
        text: "⚠️ El rango mínimo no puede ser mayor que el máximo.",
        type: "error",
      });
    if (max > totalPuntaje)
      return setMsg({
        text: `⚠️ El rango máximo no puede superar el total (${totalPuntaje}).`,
        type: "error",
      });

    if (form.id) {
      // Editar
      const { error } = await supabase
        .from("consejo_resultado")
        .update({
          rango_min: min,
          rango_max: max,
          consejo: form.consejo.trim(),
          link: form.link.trim() || null,
          img: form.img.trim() || null,
          doc: form.doc.trim() || null,
        })
        .eq("id", form.id);
      if (error)
        setMsg({ text: "❌ Error al actualizar el consejo.", type: "error" });
      else
        setMsg({
          text: "✅ Consejo actualizado correctamente.",
          type: "success",
        });
    } else {
      // Crear
      const { error } = await supabase.from("consejo_resultado").insert([
        {
          test_id: id,
          rango_min: min,
          rango_max: max,
          consejo: form.consejo.trim(),
          link: form.link.trim() || null,
          img: form.img.trim() || null,
          doc: form.doc.trim() || null,
        },
      ]);
      if (error)
        setMsg({ text: "❌ Error al guardar el consejo.", type: "error" });
      else
        setMsg({ text: "✅ Consejo agregado correctamente.", type: "success" });
    }

    setForm({
      id: null,
      rango_min: "",
      rango_max: "",
      consejo: "",
      link: "",
      img: "",
      doc: "",
    });
    cargarConsejos();
  }

  function editarConsejo(c) {
    setForm({
      id: c.id,
      rango_min: c.rango_min,
      rango_max: c.rango_max,
      consejo: c.consejo,
      link: c.link || "",
      img: c.img || "",
      doc: c.doc || "",
    });
    setMsg({
      text: "✏️ Editando consejo (guarda para aplicar cambios).",
      type: "info",
    });
  }

  async function eliminarConsejo(id) {
    if (!confirm("¿Seguro que deseas eliminar este consejo?")) return;
    const {data: consejo} = await supabase
    .from("consejo_resultado")
    .select("img, doc")
    .eq("id",id)
    .single();
    const { error } = await supabase
      .from("consejo_resultado")
      .delete()
      .eq("id", id);

    const files = [consejo?.img, consejo?.doc]
    .filter(Boolean)
    .map((url) => url.split("/").pop());
    if (files.length){
      await supabase.storage.from("imagen").remove(files);
    }
    
    if (error)
      setMsg({ text: "❌ Error al eliminar el consejo.", type: "error" });
    else {
      setMsg({ text: "🗑️ Consejo eliminado correctamente.", type: "success" });
      cargarConsejos();
    }


  }

  // Subir Storage
  const handleImageUpload = async (e) => {
    try {
      setUploadingImg(true);
      const file = e.target.files[0];
      const url = await UploadFile(file);
      if (url) setForm((prev) => ({ ...prev, img: url }));
    } finally {
      setUploadingImg(false);
    }
  };
  const handleArchivoUpload = async (e) => {
    try {
      setUploadingFile(true);
      const file = e.target.files[0];
      const url = await UploadFile(file);
      if (url) setForm((prev) => ({ ...prev, doc: url }));
    } finally {
      setUploadingFile(false);
    }
  };

  const UploadFile = async (file) => {
    if (!file) return null;

    const fileExt = file.name.split(".").pop();
    const fileName = `${Date.now()}.${fileExt}`;
    const filePath = `${fileName}`;
    const { error } = await supabase.storage
      .from("imagen")
      .upload(filePath, file);

    if (error) {
      console.error("Error subiendo archivo:", error);
      return null;
    }
    const {data} = supabase.storage.from("imagen").getPublicUrl(filePath);
    return data.publicUrl;
  };

  return (
  <div className="min-h-screen bg-gray-100 p-6 space-y-6">
    {/* 🔹 Encabezado */}
    <div className="flex items-center justify-between">
      <h1 className="text-2xl font-bold flex items-center gap-2 text-gray-800">
        <ListChecks size={24} /> {test ? test.nombre : "Cargando test..."}
      </h1>
      <button
        onClick={() => router.back()}
        className="bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded-lg shadow transition"
      >
        ← Volver
      </button>
    </div>

    {/* 🔹 Info general */}
    <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 rounded-lg flex items-center gap-3">
      <Lightbulb className="text-yellow-500" size={20} />
      <p className="text-gray-700">
        Puntaje total posible del test:{" "}
        <span className="font-bold text-yellow-700">{totalPuntaje}</span>
      </p>
    </div>

    {/* 🔹 Formulario */}
    <form
      onSubmit={guardarConsejo}
      className="bg-white p-5 rounded-xl shadow-md border space-y-4"
    >
      <div className="flex flex-wrap gap-3">
        <input
          type="number"
          placeholder="Rango mínimo"
          value={form.rango_min}
          onChange={(e) => setForm({ ...form, rango_min: e.target.value })}
          className="border border-gray-300 rounded-lg p-2 w-36"
        />
        <input
          type="number"
          placeholder="Rango máximo"
          value={form.rango_max}
          onChange={(e) => setForm({ ...form, rango_max: e.target.value })}
          className="border border-gray-300 rounded-lg p-2 w-36"
        />
        <input
          type="url"
          placeholder="Link (opcional)"
          value={form.link}
          onChange={(e) => setForm({ ...form, link: e.target.value })}
          className="border border-gray-300 rounded-lg p-2 flex-1"
        />
      </div>

      <textarea
        placeholder="Consejo o recomendación"
        value={form.consejo}
        onChange={(e) => setForm({ ...form, consejo: e.target.value })}
        className="border border-gray-300 rounded-lg p-2 w-full h-24 resize-none"
      />

      {/* Subida de archivos */}
      <div className="flex flex-wrap gap-6">
        {/* Imagen */}
        <div className="flex-1">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Imagen
          </label>
          <div className="flex items-center gap-3">
            <input
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="hidden"
              id="imgUpload"
            />
            <label
              htmlFor="imgUpload"
              className="cursor-pointer bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg shadow transition"
            >
              {uploadingImg ? "Subiendo..." : "📤 Subir Imagen"}
            </label>
            {form.img && (
              <img
                src={form.img}
                alt="preview"
                className="w-16 h-16 object-cover rounded-lg border"
              />
            )}
          </div>
        </div>

        {/* Archivo */}
        <div className="flex-1">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Archivo
          </label>
          <div className="flex items-center gap-3">
            <input
              type="file"
              onChange={handleArchivoUpload}
              className="hidden"
              id="fileUpload"
            />
            <label
              htmlFor="fileUpload"
              className="cursor-pointer bg-green-600 hover:bg-green-500 text-white px-4 py-2 rounded-lg shadow transition"
            >
              {uploadingFile ? "Subiendo..." : "📎 Subir Archivo"}
            </label>
            {form.doc && (
              <a
                href={form.doc}
                target="_blank"
                className="text-sm text-blue-600 underline"
              >
                Ver archivo
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Botón principal */}
      <button
        type="submit"
        className={`flex items-center gap-2 w-fit ${
          form.id
            ? "bg-green-600 hover:bg-green-700"
            : "bg-blue-600 hover:bg-blue-700"
        } text-white px-4 py-2 rounded-lg shadow transition`}
      >
        <PlusCircle size={18} /> {form.id ? "Actualizar" : "Guardar"}
      </button>
    </form>

    {/* 🔹 Mensajes */}
    {msg.text && (
      <p
        className={`text-sm p-3 rounded-lg text-center font-medium ${
          msg.type === "error"
            ? "bg-red-100 text-red-700"
            : msg.type === "success"
            ? "bg-green-100 text-green-700"
            : "bg-yellow-100 text-yellow-700"
        }`}
      >
        {msg.text}
      </p>
    )}

    {/* 🔹 Lista visual de consejos */}
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-2">
      {loading ? (
        <div className="col-span-full text-center text-gray-500 py-6">
          Cargando consejos...
        </div>
      ) : consejos.length === 0 ? (
        <div className="col-span-full text-center text-gray-500 py-6">
          No hay consejos todavía.
        </div>
      ) : (
        consejos.map((c) => (
          <div
            key={c.id}
            className="bg-white border rounded-xl shadow-sm p-4 flex flex-col justify-between hover:shadow-md hover:-translate-y-1 transition-all duration-200"
          >
            <h3 className="font-semibold text-gray-800 text-lg my-3">
                {c.rango_min} – {c.rango_max} pts
            </h3>
            {/* Imagen */}
            {c.img && (
              <img
                src={c.img}
                alt="Imagen consejo"
                className="w-full h-40 object-cover rounded-lg my-3"
              />
            )}

            {/* Contenido */}
            <div className="flex-1 space-y-2 ">
              
              <p className="text-gray-700 whitespace-pre-wrap text-sm leading-relaxed">
                 <ReactMarkdown>{c.consejo}</ReactMarkdown>
              </p>

              {c.link && (
                <>
                <label>🌐Link : </label>
                <a
                  href={c.link}
                  target="_blank"
                  rel="noreferrer"
                  className="text-blue-600 text-sm underline"
                >
                   Ver enlace
                </a>
                </>
              )}
              <br></br>

              {c.doc && (
                <>
                <label>📎 Archivo : </label>
                <a
                  href={c.doc}
                  target="_blank"
                  rel="noreferrer"
                  className="text-green-600 text-sm underline "
                >
                  Ver archivo adjunto
                </a>
                </>
              )}
            </div>

            {/* Footer */}
            <div className="flex justify-between items-center mt-4 text-sm text-gray-500">
              <span>{new Date(c.fecha_creacion).toLocaleDateString()}</span>
              <div className="flex gap-2">
                <button
                  onClick={() => editarConsejo(c)}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded-lg flex items-center gap-1"
                >
                  <Edit3 size={14} /> Editar
                </button>
                <button
                  onClick={() => eliminarConsejo(c.id)}
                  className="bg-red-600 hover:bg-red-700 text-white px-3 py-1 rounded-lg flex items-center gap-1"
                >
                  <Trash2 size={14} /> Eliminar
                </button>
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  </div>
);

}
