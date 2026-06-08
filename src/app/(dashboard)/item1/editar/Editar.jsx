"use client";
import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";

export default function EditarSubItem() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  const tipo = searchParams.get("tipo"); 
  const item = searchParams.get("item");
  const id = searchParams.get("id");       // id del sub_item

  const [errorMsg, setErrorMsg] = useState("");
  const [uploadingImg, setUploadingImg] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);
const idField = `item${item}_id`;

  const [form, setForm] = useState({
    titulo: "",
    subtitulo: "",
    descripcion: "",
    fuente: "",
    link: "",
    img: "",
    archivo: "",
    video: "",
    [idField]: null,
  });

  // cargar sub_item desde la BD
  useEffect(() => {
    const fetchItem = async () => {
      if (!id) return;
      const { data, error } = await supabase
        .from(`sub_items${item}`)
        .select("*")
        .eq("id", id)
        .single();

      if (error) {
        console.error("Error cargando sub_item:", error);
        setErrorMsg("No se pudo cargar el sub_item");
      } else if (data) {
        setForm(data);
      }
    };

    fetchItem();
  }, [id]);

  useEffect(() => {
    if (item) {
      const itemId = Number(item);
      setForm((prev) => ({ ...prev, [idField]: itemId }));
    }
  }, [item]);

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  // actualizar
  const handleSubmit = async (e) => {
    e.preventDefault();

    const { error } = await supabase
      .from(`sub_items${item}`)
      .update(form)
      .eq("id", id);

    if (error) {
      console.error("Error:", error);
      setErrorMsg(error.message);
    } else {
      router.back();
    }
  };

  // subir a storage -> bucket: imagen
const uploadFile = async (file) => {
  if (!file) return null;

  const fileExt = file.name.split(".").pop();
  const fileName = `${Date.now()}.${fileExt}`;
  const filePath = `${fileName}`; // 👈 directo en la raíz del bucket

  const { error } = await supabase.storage
    .from("imagen") // 👈 bucket correcto
    .upload(filePath, file);

  if (error) {
    console.error("Error subiendo archivo:", error);
    return null;
  }

  // obtener URL pública
  const { data } = supabase.storage.from("imagen").getPublicUrl(filePath);

  return data.publicUrl;
};


  const handleImageUpload = async (e) => {
    try {
      setUploadingImg(true);
      const file = e.target.files[0];
      const url = await uploadFile(file);
      if (url) setForm((prev) => ({ ...prev, img: url }));
    } finally {
      setUploadingImg(false);
    }
  };

  const handleArchivoUpload = async (e) => {
    try {
      setUploadingFile(true);
      const file = e.target.files[0];
      const url = await uploadFile(file);
      if (url) setForm((prev) => ({ ...prev, archivo: url }));
    } finally {
      setUploadingFile(false);
    }
  };

  return (
    <div className="p-8 max-w-lg mx-auto bg-white rounded-xl shadow">
      <div className="flex items-center justify-between mb-6">
        <button
          onClick={() => router.back()}
          className="bg-gray-700 hover:bg-gray-500 text-white px-4 py-1 rounded-lg shadow transition"
        >
          ← Volver
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {errorMsg && (
          <div className="bg-red-100 text-red-700 px-4 py-2 rounded-lg text-sm">
            {errorMsg}
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-gray-700">Título</label>
          <input
            name="titulo"
            value={form.titulo}
            onChange={handleChange}
            className="mt-1 border rounded-lg p-2 w-full"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">Subtítulo</label>
          <input
            name="subtitulo"
            value={form.subtitulo}
            onChange={handleChange}
            className="mt-1 border rounded-lg p-2 w-full"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">Descripción</label>
          <textarea
            name="descripcion"
            value={form.descripcion}
            onChange={handleChange}
            className="mt-1 border rounded-lg p-2 w-full"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">Fuente</label>
          <input
            name="fuente"
            value={form.fuente}
            onChange={handleChange}
            className="mt-1 border rounded-lg p-2 w-full"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">Link</label>
          <input
            name="link"
            value={form.link}
            onChange={handleChange}
            className="mt-1 border rounded-lg p-2 w-full"
          />
        </div>

        {/* Imagen */}
        <div>
          <label className="block text-sm font-medium text-gray-700">Imagen</label>
          <div className="mt-2 flex items-center gap-4">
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
        <div>
          <label className="block text-sm font-medium text-gray-700">Archivo</label>
          <div className="mt-2 flex items-center gap-4">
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
            {form.archivo && (
              <a
                href={form.archivo}
                target="_blank"
                className="text-sm text-blue-600 underline"
              >
                Ver archivo
              </a>
            )}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">Video (URL)</label>
          <input
            name="video"
            value={form.video}
            onChange={handleChange}
            className="mt-1 border rounded-lg p-2 w-full"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="bg-blue-700 hover:bg-blue-600 text-white px-5 py-2 rounded-lg shadow transition"
          >
            💾 Guardar Cambios
          </button>
        </div>
      </form>
    </div>
  );
}
