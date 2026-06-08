"use client";
import { useState } from "react";
import Papa from "papaparse";

import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";

export default function GestionEstudiantesPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [modo, setModo] = useState("individual"); // 'individual' o 'masivo'
  const perfil = searchParams.get("perfil");
  const auth = searchParams.get("auth");
  // --- FORMULARIO INDIVIDUAL ---
  const [form, setForm] = useState({
    correo: "",
    password: "",
    nombres: "",
    apellidos: "",
    facultad: "",
    carrera: "",
  });
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMsg("");

    try {
      const { data: existingUser, error: findError } = await supabase
        .from(auth)
        .select("id")
        .eq("correo", form.correo)
        .maybeSingle();

      if (findError) throw findError;
      if (existingUser) {
        setMsg("⚠️ El correo ya está registrado.");
        setLoading(false);
        return;
      }

      const { data: authData, error: authError } = await supabase
        .from(auth)
        .insert([{ correo: form.correo, password: form.password }])
        .select("id")
        .single();

      if (authError) throw authError;

      const authId = authData.id;

      const { error: perfilError } = await supabase.from(perfil).insert([
        {
          nombres: form.nombres,
          apellidos: form.apellidos,
          facultad: form.facultad,
          carrera: form.carrera,
          auth_id: authId,
        },
      ]);

      if (perfilError) throw perfilError;

      setMsg("✅ Cuenta creada correctamente");
      setForm({
        correo: "",
        password: "",
        nombres: "",
        apellidos: "",
        facultad: "",
        carrera: "",
      });
    } catch (err) {
      console.error(err);
      setMsg("❌ Error al crear cuenta: " + err.message);
    } finally {
      setLoading(false);
      router.back();
    }
  };

  // --- CARGA MASIVA ---
  const [data, setData] = useState([]);
  const [status, setStatus] = useState("");
  const [massLoading, setMassLoading] = useState(false);

  const descargarPlantilla = async () => {
    const ejemplo = [
      {
        correo: "ejemplo1@universidad.edu",
        password: "123456",
        nombres: "ejemplo",
        apellidos: "Torres",
        facultad: "Ingeniería",
        carrera: "Sistemas",
      },
    ];
    const XLSXModule = await import("xlsx");
    const hoja = XLSXModule.utils.json_to_sheet(ejemplo);
    const libro = XLSXModule.utils.book_new();
    XLSXModule.utils.book_append_sheet(libro, hoja, "Cuentas");
    XLSXModule.writeFile(libro, "Plantilla_Cuenta.xlsx");
  };

  const handleFile = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    const ext = file.name.split(".").pop().toLowerCase();

    reader.onload = async (evt) => {
      if (ext === "csv") {
        const parsed = Papa.parse(evt.target.result, { header: true });
        setData(parsed.data);
      } else if (ext === "xlsx") {
        const XLSXModule = await import("xlsx");
        const workbook = XLSXModule.read(evt.target.result, { type: "binary" });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const parsed = XLSXModule.utils.sheet_to_json(sheet);
        setData(parsed);
      }
    };

    if (ext === "csv") reader.readAsText(file);
    else reader.readAsBinaryString(file);
  };

  const subirDatos = async () => {
    if (data.length === 0) {
      alert("No hay datos cargados");
      return;
    }

    setMassLoading(true);
    setStatus("Insertando registros...");

    try {
      const cleanData = data
        .filter((row) => row.correo && row.password && row.nombres)
        .map((r) => ({
          correo: r.correo.trim().toLowerCase(),
          password: r.password.trim(),
          nombres: r.nombres.trim(),
          apellidos: r.apellidos?.trim() || "",
          facultad: r.facultad?.trim() || "",
          carrera: r.carrera?.trim() || "",
        }));

      const uniqueMap = new Map();
      cleanData.forEach((r) => {
        if (!uniqueMap.has(r.correo)) uniqueMap.set(r.correo, r);
      });
      const uniqueData = Array.from(uniqueMap.values());
      let insertados = 0;
      let duplicados = 0;

      for (const row of uniqueData) {
        const { correo, password, nombres, apellidos, facultad, carrera } = row;

        // Verificar si ya existe en la base
        const { data: existingUser, error: checkError } = await supabase
          .from(auth)
          .select("id")
          .eq("correo", correo)
          .maybeSingle();

        if (checkError) {
          console.error("Error al verificar:", checkError);
          continue;
        }

        if (existingUser) {
          console.warn(`Correo duplicado: ${correo}`);
          duplicados++;
          continue; // saltar duplicados
        }

        // Insertar en auth
        const { data: authData, error: authError } = await supabase
          .from(auth)
          .insert([{ correo, password }])
          .select("id")
          .single();

        if (authError) {
          console.error("Error auth:", authError);
          continue;
        }

        const auth_id = authData.id;

        // Insertar perfil
        const { error: perfilError } = await supabase
          .from(perfil)
          .insert([{ nombres, apellidos, facultad, carrera, auth_id }]);

        if (perfilError) {
          console.error("Error perfil:", perfilError);
          continue;
        }

        insertados++;
      }

      setStatus(
        `✅ Carga completa: ${insertados} registros insertados, ${duplicados} duplicados omitidos.`
      );
      setData([]);
    } catch (error) {
      console.error("Error general:", error);
      setStatus("❌ Error durante la carga");
    } finally {
      setMassLoading(false);
      router.back();
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center py-10 px-4">
      <div className="w-full max-w-3xl bg-white rounded-2xl shadow-xl p-8 border border-gray-100">
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={() => router.back()}
            className="bg-gray-700 hover:bg-gray-500 text-white px-4 py-1 rounded-lg shadow transition"
          >
            ← Volver
          </button>
        </div>
        {/* Tabs de selección */}
        <div className="flex mb-8 border-b">
          <button
            className={`flex-1 py-2 font-medium ${
              modo === "individual"
                ? "border-b-4 border-blue-600 text-blue-600"
                : "text-gray-500"
            }`}
            onClick={() => setModo("individual")}
          >
            Crear Individual
          </button>
          <button
            className={`flex-1 py-2 font-medium ${
              modo === "masivo"
                ? "border-b-4 border-blue-600 text-blue-600"
                : "text-gray-500"
            }`}
            onClick={() => setModo("masivo")}
          >
            Carga Masiva
          </button>
        </div>

        {/* Contenido según el modo */}
        {modo === "individual" ? (
          <>
            <h2 className="text-2xl font-bold text-center mb-6 text-gray-800">
              Crear Cuenta
            </h2>

            <form onSubmit={handleRegister} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium text-gray-700">
                    Nombres
                  </label>
                  <input
                    type="text"
                    name="nombres"
                    value={form.nombres}
                    onChange={handleChange}
                    placeholder="Ej. Ana"
                    required
                    className="w-full border border-gray-300 rounded-lg p-2.5 mt-1 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">
                    Apellidos
                  </label>
                  <input
                    type="text"
                    name="apellidos"
                    value={form.apellidos}
                    onChange={handleChange}
                    placeholder="Ej. Torres"
                    required
                    className="w-full border border-gray-300 rounded-lg p-2.5 mt-1 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                  />
                </div>
              </div>

              <input
                type="text"
                name="facultad"
                value={form.facultad}
                onChange={handleChange}
                placeholder="Facultad"
                className="w-full border border-gray-300 rounded-lg p-2.5 mt-1 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
              />
              <input
                type="text"
                name="carrera"
                value={form.carrera}
                onChange={handleChange}
                placeholder="Carrera"
                className="w-full border border-gray-300 rounded-lg p-2.5 mt-1 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
              />
              <input
                type="email"
                name="correo"
                value={form.correo}
                onChange={handleChange}
                placeholder="Correo institucional"
                required
                className="w-full border border-gray-300 rounded-lg p-2.5 mt-1 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
              />
              <input
                type="password"
                name="password"
                value={form.password}
                onChange={handleChange}
                placeholder="Contraseña"
                required
                className="w-full border border-gray-300 rounded-lg p-2.5 mt-1 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
              />

              <button
                type="submit"
                disabled={loading}
                className={`w-full py-2.5 rounded-lg text-white font-medium ${
                  loading
                    ? "bg-blue-400 cursor-not-allowed"
                    : "bg-blue-600 hover:bg-blue-700"
                }`}
              >
                {loading ? "Creando..." : "Registrar"}
              </button>
            </form>

            {msg && <p className="text-center mt-4 text-sm">{msg}</p>}
          </>
        ) : (
          <>
            <h2 className="text-2xl font-bold mb-4 text-gray-800">
              Carga Masiva
            </h2>

            <button
              onClick={descargarPlantilla}
              className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg"
            >
              Descargar plantilla Excel
            </button>

            <div className="mt-4">
              <label className="block font-medium text-gray-700">
                Subir archivo (.csv o .xlsx)
              </label>
              <input
                type="file"
                accept=".csv, .xlsx"
                onChange={handleFile}
                className="border rounded-lg p-2 w-full mt-1"
              />
            </div>

            {data.length > 0 && (
              <div className="mt-4 border rounded-lg p-3 bg-gray-50 max-h-60 overflow-y-auto">
                <p className="font-semibold mb-2">
                  Previsualización ({data.length} registros):
                </p>
                <table className="w-full text-sm border">
                  <thead>
                    <tr className="bg-gray-200">
                      {Object.keys(data[0]).map((key) => (
                        <th key={key} className="border px-2 py-1 text-left">
                          {key}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {data.slice(0, 5).map((row, i) => (
                      <tr key={i}>
                        {Object.values(row).map((val, j) => (
                          <td key={j} className="border px-2 py-1">
                            {val}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="text-xs text-gray-500 mt-2">
                  Mostrando los primeros 5 registros...
                </p>
              </div>
            )}

            <button
              onClick={subirDatos}
              disabled={massLoading}
              className={`mt-3 px-4 py-2 rounded-lg text-white ${
                massLoading ? "bg-gray-400" : "bg-blue-600 hover:bg-blue-700"
              }`}
            >
              {massLoading ? "Cargando..." : "Subir a Base de Datos"}
            </button>

            {status && <p className="mt-4 text-sm font-medium">{status}</p>}
          </>
        )}
      </div>
    </div>
  );
}
