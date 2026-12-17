"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Papa from "papaparse";
import { supabase } from "@/lib/supabaseClient";

import {
  ArrowLeft,
  UserRoundPlus,
  UsersRound,
  Upload,
  Download,
  Check,
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  FileSpreadsheet,
  Info,
} from "lucide-react";

const FORM_INICIAL = {
  nombres: "",
  apellidos: "",
  facultad_id: "",
  carrera_id: "",
  correo: "",
  password: "",
};

const COLUMNAS_IMPORTACION = [
  "correo",
  "password",
  "nombres",
  "apellidos",
  "facultad",
  "carrera",
];

const normalizar = (valor) =>
  String(valor ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase("es");

const correoValido = (correo) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo);

const mensajeError = (texto) => ({
  tipo: "error",
  texto,
});

const mensajeExito = (texto) => ({
  tipo: "exito",
  texto,
});

const inputClass =
  "mt-2 h-[50px] w-full rounded-[9px] border " +
  "border-[#D8CEC3] bg-[#FCFAF6] px-4 " +
  "text-[16px] text-[#292525] outline-none " +
  "transition focus:border-[#81131B] " +
  "focus:ring-2 focus:ring-[#81131B]/15 " +
  "disabled:cursor-not-allowed disabled:opacity-60";

const labelClass = "block text-[15px] font-semibold text-[#48413C]";

const botonPrincipal =
  "inline-flex min-h-[48px] items-center justify-center " +
  "gap-2 rounded-lg bg-[#81131B] px-6 " +
  "text-[16px] font-semibold text-white transition " +
  "hover:bg-[#650D14] disabled:cursor-not-allowed " +
  "disabled:opacity-50";

function Aviso({ mensaje }) {
  if (!mensaje) return null;

  const esError = mensaje.tipo === "error";

  return (
    <div
      role={esError ? "alert" : "status"}
      className={`flex items-start gap-3 rounded-lg border
        px-4 py-4 text-[15px] ${
          esError
            ? "border-[#E4C6C6] bg-[#FAEEEE] text-[#943737]"
            : "border-[#BED5C4] bg-[#EDF6EF] text-[#275B3A]"
        }`}
    >
      {esError ? (
        <AlertCircle size={21} className="shrink-0" aria-hidden="true" />
      ) : (
        <CheckCircle2 size={21} className="shrink-0" aria-hidden="true" />
      )}

      <span className="leading-relaxed">{mensaje.texto}</span>
    </div>
  );
}

export default function GestionEstudiantesPage() {
  const router = useRouter();

  const [modo, setModo] = useState("individual");
  const [form, setForm] = useState(FORM_INICIAL);

  const [facultades, setFacultades] = useState([]);
  const [carreras, setCarreras] = useState([]);

  const [cargandoCatalogos, setCargandoCatalogos] = useState(true);

  const [errorCatalogos, setErrorCatalogos] = useState("");

  const [autorizado, setAutorizado] = useState(false);
  const [verificandoAcceso, setVerificandoAcceso] = useState(true);

  const [loading, setLoading] = useState(false);
  const [mensaje, setMensaje] = useState(null);
  const [mostrarPassword, setMostrarPassword] = useState(false);

  const [archivoNombre, setArchivoNombre] = useState("");
  const [data, setData] = useState([]);

  const [massLoading, setMassLoading] = useState(false);
  const [status, setStatus] = useState(null);

  const [progreso, setProgreso] = useState({
    procesados: 0,
    total: 0,
  });

  // ============================================
  // COMPROBAR AUTORIZACIÓN ADMINISTRATIVA
  // ============================================

  useEffect(() => {
    let activo = true;

    async function verificarAcceso() {
      try {
        const { data: usuario, error: errorUsuario } =
          await supabase.auth.getUser();

        if (errorUsuario || !usuario.user) {
          throw new Error("Sin sesión.");
        }

        const { data: admin, error: errorAdmin } = await supabase.rpc(
          "brujula_admin_actual",
        );

        if (errorAdmin || !admin || admin.rol !== "admin_general") {
          throw new Error("Acceso no autorizado.");
        }

        if (activo) {
          setAutorizado(true);
        }
      } catch {
        if (activo) {
          setAutorizado(false);
        }
      } finally {
        if (activo) {
          setVerificandoAcceso(false);
        }
      }
    }

    verificarAcceso();

    return () => {
      activo = false;
    };
  }, []);

  // ============================================
  // CARGAR FACULTADES Y CARRERAS
  // ============================================

  const cargarCatalogos = useCallback(async () => {
    setCargandoCatalogos(true);
    setErrorCatalogos("");

    try {
      const [resultadoFacultades, resultadoCarreras] = await Promise.all([
        supabase
          .from("facultades")
          .select("id,nombre,sigla")
          .eq("activo", true)
          .order("nombre"),

        supabase
          .from("carreras")
          .select("id,nombre,facultad_id")
          .eq("activo", true)
          .order("nombre"),
      ]);

      if (resultadoFacultades.error) {
        throw resultadoFacultades.error;
      }

      if (resultadoCarreras.error) {
        throw resultadoCarreras.error;
      }

      setFacultades(resultadoFacultades.data ?? []);
      setCarreras(resultadoCarreras.data ?? []);
    } catch (error) {
      console.error("Consulta de facultades y carreras:", error);

      setErrorCatalogos("No fue posible mostrar las facultades y carreras.");
    } finally {
      setCargandoCatalogos(false);
    }
  }, []);

  useEffect(() => {
    if (autorizado) {
      cargarCatalogos();
    }
  }, [autorizado, cargarCatalogos]);

  const carrerasDisponibles = useMemo(() => {
    if (!form.facultad_id) return [];

    return carreras.filter(
      (carrera) => String(carrera.facultad_id) === String(form.facultad_id),
    );
  }, [carreras, form.facultad_id]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((anterior) => ({
      ...anterior,
      [name]: value,
      ...(name === "facultad_id" ? { carrera_id: "" } : {}),
    }));

    setMensaje(null);
  };

  // ============================================
  // REGISTRO PROTEGIDO DEL ESTUDIANTE
  // ============================================

  const crearEstudiante = async (registro) => {
    const { data: sesion, error: errorSesion } =
      await supabase.auth.getSession();

    const token = sesion.session?.access_token;

    if (errorSesion || !token) {
      throw new Error("Su sesión ha finalizado. Inicie sesión nuevamente.");
    }

    const { data: respuesta, error } = await supabase.functions.invoke(
      "brujula-estudiantes",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: {
          accion: "registrar",
          nombres: registro.nombres.trim(),
          apellidos: registro.apellidos.trim(),
          correo: registro.correo.trim().toLowerCase(),
          password: registro.password,
          carrera_id: Number(registro.carrera_id),
        },
      },
    );

    if (error) {
      let detalle = "";
      const estado = error.context?.status;

      try {
        if (error.context) {
          const cuerpo = await error.context.json();
          detalle = String(cuerpo?.mensaje ?? "");
        }
      } catch {
        // Se conserva el mensaje general.
      }

      if (
        estado === 409 ||
        detalle === "El correo electrónico ya está registrado."
      ) {
        return { resultado: "duplicado" };
      }

      if (estado === 401 || estado === 403) {
        throw new Error("No tiene autorización para registrar estudiantes.");
      }

      if (
        detalle.includes("registro quedó incompleto") ||
        detalle.includes("Revise la cuenta antes")
      ) {
        throw new Error(
          "No fue posible completar el registro. " +
            "Revise la cuenta antes de intentarlo nuevamente.",
        );
      }

      throw new Error(
        "No fue posible registrar al estudiante. " + "Inténtelo nuevamente.",
      );
    }

    if (!respuesta?.ok) {
      if (respuesta?.mensaje === "El correo electrónico ya está registrado.") {
        return { resultado: "duplicado" };
      }

      throw new Error("No fue posible completar el registro.");
    }

    return { resultado: "creado" };
  };

  // ============================================
  // REGISTRO INDIVIDUAL
  // ============================================

  const handleRegister = async (event) => {
    event.preventDefault();

    if (loading || !autorizado) return;

    setMensaje(null);

    const facultad = facultades.find(
      (item) => String(item.id) === String(form.facultad_id),
    );

    const carrera = carrerasDisponibles.find(
      (item) => String(item.id) === String(form.carrera_id),
    );

    if (!form.nombres.trim() || !form.apellidos.trim()) {
      setMensaje(
        mensajeError("Complete los nombres y apellidos del estudiante."),
      );
      return;
    }

    if (!facultad || !carrera) {
      setMensaje(
        mensajeError("Seleccione una facultad y una carrera válidas."),
      );
      return;
    }

    if (!correoValido(form.correo.trim())) {
      setMensaje(mensajeError("Ingrese un correo electrónico válido."));
      return;
    }

    if (form.password.length < 8 || form.password.length > 72) {
      setMensaje(
        mensajeError("La contraseña debe tener entre 8 y 72 caracteres."),
      );
      return;
    }

    setLoading(true);

    try {
      const resultado = await crearEstudiante({
        nombres: form.nombres,
        apellidos: form.apellidos,
        facultad_nombre: facultad.nombre,
        carrera_nombre: carrera.nombre,
        carrera_id: carrera.id,
        correo: form.correo,
        password: form.password,
      });

      if (resultado.resultado === "duplicado") {
        setMensaje(mensajeError("El correo electrónico ya está registrado."));
        return;
      }

      setMensaje(mensajeExito("El estudiante fue registrado correctamente."));

      setForm(FORM_INICIAL);
      setMostrarPassword(false);
    } catch (error) {
      console.error("Registro de estudiante:", error);

      setMensaje(
        mensajeError(
          error.message || "No fue posible registrar al estudiante.",
        ),
      );
    } finally {
      setLoading(false);
    }
  };

  // ============================================
  // PLANTILLA DE IMPORTACIÓN
  // ============================================

  const descargarPlantilla = async () => {
    try {
      const XLSX = await import("xlsx");

      const ejemploFacultad = facultades[0];

      const ejemploCarrera = carreras.find(
        (item) => String(item.facultad_id) === String(ejemploFacultad?.id),
      );

      const ejemplo = [
        {
          correo: "estudiante@uni.edu.pe",
          password: "clave_ejemplo",
          nombres: "María",
          apellidos: "Torres",
          facultad: ejemploFacultad?.nombre ?? "",
          carrera: ejemploCarrera?.nombre ?? "",
        },
      ];

      const hoja = XLSX.utils.json_to_sheet(ejemplo, {
        header: COLUMNAS_IMPORTACION,
      });

      hoja["!cols"] = [
        { wch: 29 },
        { wch: 20 },
        { wch: 24 },
        { wch: 24 },
        { wch: 38 },
        { wch: 38 },
      ];

      const libro = XLSX.utils.book_new();

      XLSX.utils.book_append_sheet(libro, hoja, "Estudiantes");

      XLSX.writeFile(libro, "Plantilla_Estudiantes_Brujula_UNI.xlsx");
    } catch (error) {
      console.error("Plantilla de estudiantes:", error);

      setStatus(mensajeError("No fue posible generar la plantilla de Excel."));
    }
  };

  // ============================================
  // LEER ARCHIVOS EXCEL Y CSV
  // ============================================

  const handleFile = async (event) => {
    const archivo = event.target.files?.[0];

    setData([]);
    setStatus(null);
    setArchivoNombre("");
    setProgreso({ procesados: 0, total: 0 });

    if (!archivo) return;

    const extension = archivo.name.split(".").pop()?.toLowerCase();

    if (!["csv", "xlsx"].includes(extension)) {
      setStatus(mensajeError("Seleccione un archivo Excel o CSV válido."));

      event.target.value = "";
      return;
    }

    try {
      let registros = [];

      if (extension === "csv") {
        const texto = await archivo.text();

        const resultado = Papa.parse(texto, {
          header: true,
          skipEmptyLines: "greedy",
          transformHeader: (encabezado) =>
            encabezado
              .replace(/^\uFEFF/, "")
              .trim()
              .toLowerCase(),
        });

        if (resultado.errors.length > 0) {
          throw new Error(
            "El archivo contiene información que debe revisarse.",
          );
        }

        registros = resultado.data;
      } else {
        const XLSX = await import("xlsx");
        const buffer = await archivo.arrayBuffer();

        const libro = XLSX.read(buffer, {
          type: "array",
        });

        const primeraHoja = libro.Sheets[libro.SheetNames[0]];

        if (!primeraHoja) {
          throw new Error("El archivo no contiene información.");
        }

        registros = XLSX.utils.sheet_to_json(primeraHoja, {
          defval: "",
          raw: false,
        });

        registros = registros.map((registro) =>
          Object.fromEntries(
            Object.entries(registro).map(([clave, valor]) => [
              clave.trim().toLowerCase(),
              valor,
            ]),
          ),
        );
      }

      const columnas = registros.length ? Object.keys(registros[0]) : [];

      const faltantes = COLUMNAS_IMPORTACION.filter(
        (columna) => !columnas.includes(columna),
      );

      if (faltantes.length > 0) {
        throw new Error(
          "La plantilla no contiene todas las columnas requeridas.",
        );
      }

      if (registros.length === 0) {
        throw new Error("El archivo no contiene estudiantes para registrar.");
      }

      setData(registros);
      setArchivoNombre(archivo.name);

      setStatus(
        mensajeExito(
          `Se encontraron ${registros.length} estudiantes. ` +
            "Revise la información antes de continuar.",
        ),
      );
    } catch (error) {
      console.error("Lectura de estudiantes:", error);

      setStatus(
        mensajeError(
          error.message || "No fue posible leer el archivo seleccionado.",
        ),
      );
    }
  };

  // ============================================
  // IDENTIFICAR FACULTAD Y CARRERA
  // ============================================

  const resolverDatosAcademicos = (registro) => {
    const nombreFacultad = normalizar(registro.facultad);

    const nombreCarrera = normalizar(registro.carrera);

    const facultad = facultades.find(
      (item) =>
        normalizar(item.nombre) === nombreFacultad ||
        (item.sigla && normalizar(item.sigla) === nombreFacultad),
    );

    if (!facultad) return null;

    const carrera = carreras.find(
      (item) =>
        String(item.facultad_id) === String(facultad.id) &&
        normalizar(item.nombre) === nombreCarrera,
    );

    if (!carrera) return null;

    return {
      facultad_nombre: facultad.nombre,
      carrera_nombre: carrera.nombre,
      carrera_id: carrera.id,
    };
  };

  // ============================================
  // IMPORTACIÓN MASIVA
  // ============================================

  const subirDatos = async () => {
    if (massLoading || !autorizado) return;

    if (data.length === 0) {
      setStatus(mensajeError("Seleccione primero un archivo de estudiantes."));
      return;
    }

    if (
      cargandoCatalogos ||
      errorCatalogos ||
      facultades.length === 0 ||
      carreras.length === 0
    ) {
      setStatus(
        mensajeError("No fue posible consultar las facultades y carreras."),
      );
      return;
    }

    const confirmado = window.confirm(
      `¿Desea registrar ${data.length} estudiantes?\n\n` +
        "Los correos repetidos y los registros incompletos " +
        "no serán incorporados.",
    );

    if (!confirmado) return;

    setMassLoading(true);
    setStatus(null);

    setProgreso({
      procesados: 0,
      total: data.length,
    });

    let insertados = 0;
    let duplicados = 0;
    let invalidos = 0;
    let errores = 0;

    const correosArchivo = new Set();

    try {
      for (let i = 0; i < data.length; i++) {
        const fila = data[i];

        const correo = String(fila.correo ?? "")
          .trim()
          .toLowerCase();

        const password = String(fila.password ?? "");

        const nombres = String(fila.nombres ?? "").trim();

        const apellidos = String(fila.apellidos ?? "").trim();

        const datosAcademicos = resolverDatosAcademicos(fila);

        if (
          !correoValido(correo) ||
          password.length < 8 ||
          password.length > 72 ||
          !nombres ||
          !apellidos ||
          !datosAcademicos
        ) {
          invalidos++;
        } else if (correosArchivo.has(correo)) {
          duplicados++;
        } else {
          correosArchivo.add(correo);

          try {
            const resultado = await crearEstudiante({
              correo,
              password,
              nombres,
              apellidos,
              ...datosAcademicos,
            });

            if (resultado.resultado === "duplicado") {
              duplicados++;
            } else {
              insertados++;
            }
          } catch (error) {
            errores++;
            console.error(`Registro ${i + 1}:`, error);
          }
        }

        setProgreso({
          procesados: i + 1,
          total: data.length,
        });
      }

      const resumen =
        `${insertados} registrados, ` +
        `${duplicados} duplicados, ` +
        `${invalidos} incompletos y ` +
        `${errores} no registrados.`;

      setStatus(
        errores > 0 || invalidos > 0
          ? mensajeError(`La importación ha finalizado. ${resumen}`)
          : mensajeExito(`La importación ha finalizado. ${resumen}`),
      );

      if (errores === 0 && invalidos === 0) {
        setData([]);
        setArchivoNombre("");
      }
    } catch (error) {
      console.error("Importación de estudiantes:", error);

      setStatus(mensajeError("No fue posible completar la importación."));
    } finally {
      setMassLoading(false);
    }
  };

  // ============================================
  // CONTROL DE ACCESO
  // ============================================

  if (verificandoAcceso) {
    return (
      <main className="flex min-h-[65vh] items-center justify-center bg-[#F7F4EC] px-6">
        <p className="text-[16px] text-[#625C56]">Comprobando acceso...</p>
      </main>
    );
  }

  if (!autorizado) {
    return (
      <main className="min-h-[65vh] bg-[#F7F4EC] px-6 py-12">
        <div className="mx-auto max-w-[600px] rounded-xl border border-[#E2D9CE] bg-[#FCFAF6] p-8 text-center">
          <AlertCircle size={30} className="mx-auto mb-4 text-[#81131B]" />

          <h1 className="text-[23px] font-bold text-[#292525]">
            Acceso no disponible
          </h1>

          <p className="mt-3 text-[15px] text-[#625C56]">
            No tiene autorización para registrar estudiantes.
          </p>

          <button
            type="button"
            onClick={() => router.push("/cuenta")}
            className={`${botonPrincipal} mt-6`}
          >
            Volver a Gestión de cuentas
          </button>
        </div>
      </main>
    );
  }

  // ============================================
  // PANTALLA DE REGISTRO
  // ============================================

  return (
    <main className="min-h-full bg-[#F7F4EC] px-5 py-8 text-[#292525] md:px-8 lg:px-10">
      <div className="mx-auto max-w-[1150px]">
        <button
          type="button"
          onClick={() => router.push("/cuenta")}
          className="mb-7 inline-flex min-h-[44px] items-center gap-2 text-[15px] font-semibold text-[#625C56] transition hover:text-[#81131B]"
        >
          <ArrowLeft size={20} aria-hidden="true" />
          Volver a Gestión de cuentas
        </button>

        <div className="mb-8 flex items-start gap-4">
          <div className="flex h-[58px] w-[58px] shrink-0 items-center justify-center rounded-xl bg-[#EFE3D8] text-[#81131B]">
            <UserRoundPlus size={28} strokeWidth={1.8} aria-hidden="true" />
          </div>

          <div>
            <p className="mb-1 text-[13px] font-semibold tracking-[0.06em] text-[#81131B]">
              GESTIÓN INSTITUCIONAL
            </p>

            <h1 className="text-[28px] font-bold tracking-tight md:text-[32px]">
              Registrar estudiantes
            </h1>

            <p className="mt-2 text-[16px] leading-relaxed text-[#625C56]">
              Registre estudiantes individualmente o mediante un archivo.
            </p>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-[#E2D9CE] bg-[#FCFAF6]">
          {/* MODALIDAD DE REGISTRO */}

          <div className="flex flex-col border-b border-[#E2D9CE] bg-[#F5F0E9] p-3 sm:flex-row">
            <button
              type="button"
              disabled={loading || massLoading}
              aria-pressed={modo === "individual"}
              onClick={() => setModo("individual")}
              className={`flex min-h-[52px] flex-1 items-center justify-center gap-3 rounded-lg px-4 py-3 text-[16px] font-semibold transition ${
                modo === "individual"
                  ? "bg-[#81131B] text-white"
                  : "text-[#625C56] hover:bg-[#EBE3DA]"
              }`}
            >
              <UserRoundPlus size={20} />
              Registro individual
            </button>

            <button
              type="button"
              disabled={loading || massLoading}
              aria-pressed={modo === "masivo"}
              onClick={() => setModo("masivo")}
              className={`flex min-h-[52px] flex-1 items-center justify-center gap-3 rounded-lg px-4 py-3 text-[16px] font-semibold transition ${
                modo === "masivo"
                  ? "bg-[#81131B] text-white"
                  : "text-[#625C56] hover:bg-[#EBE3DA]"
              }`}
            >
              <UsersRound size={20} />
              Importación masiva
            </button>
          </div>

          {modo === "individual" ? (
            <form onSubmit={handleRegister} className="p-5 md:p-8">
              {/* INFORMACIÓN PERSONAL */}

              <section className="mb-8">
                <div className="mb-5 border-b border-[#E8DFD5] pb-3">
                  <h2 className="text-[20px] font-bold">
                    01. Información personal
                  </h2>

                  <p className="mt-1 text-[15px] text-[#625C56]">
                    Datos de identificación del estudiante.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  <div>
                    <label htmlFor="nombres" className={labelClass}>
                      Nombres *
                    </label>

                    <input
                      id="nombres"
                      name="nombres"
                      type="text"
                      required
                      autoComplete="given-name"
                      value={form.nombres}
                      onChange={handleChange}
                      maxLength={150}
                      placeholder="Ingrese los nombres"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="apellidos" className={labelClass}>
                      Apellidos *
                    </label>

                    <input
                      id="apellidos"
                      name="apellidos"
                      type="text"
                      required
                      autoComplete="family-name"
                      value={form.apellidos}
                      onChange={handleChange}
                      maxLength={150}
                      placeholder="Ingrese los apellidos"
                      className={inputClass}
                    />
                  </div>
                </div>
              </section>

              {/* INFORMACIÓN ACADÉMICA */}

              <section className="mb-8">
                <div className="mb-5 border-b border-[#E8DFD5] pb-3">
                  <h2 className="text-[20px] font-bold">
                    02. Información académica
                  </h2>

                  <p className="mt-1 text-[15px] text-[#625C56]">
                    Seleccione la facultad y carrera profesional.
                  </p>
                </div>

                {errorCatalogos && (
                  <div
                    role="alert"
                    className="mb-5 rounded-lg border border-[#E4C6C6] bg-[#FAEEEE] px-4 py-3 text-[15px] text-[#943737]"
                  >
                    {errorCatalogos}

                    <button
                      type="button"
                      onClick={cargarCatalogos}
                      className="ml-3 font-semibold underline"
                    >
                      Reintentar
                    </button>
                  </div>
                )}

                {!cargandoCatalogos &&
                  !errorCatalogos &&
                  facultades.length === 0 && (
                    <div className="mb-5 flex gap-3 rounded-lg border border-[#DCD0BC] bg-[#F5EEDF] p-4">
                      <Info size={21} className="shrink-0 text-[#795C2C]" />

                      <p className="text-[15px] leading-relaxed text-[#614E33]">
                        No hay facultades disponibles para registrar
                        estudiantes.
                      </p>
                    </div>
                  )}

                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  <div>
                    <label htmlFor="facultad_id" className={labelClass}>
                      Facultad *
                    </label>

                    <select
                      id="facultad_id"
                      name="facultad_id"
                      required
                      value={form.facultad_id}
                      onChange={handleChange}
                      disabled={
                        cargandoCatalogos || loading || facultades.length === 0
                      }
                      className={inputClass}
                    >
                      <option value="">
                        {cargandoCatalogos
                          ? "Cargando facultades..."
                          : "Seleccione una facultad"}
                      </option>

                      {facultades.map((facultad) => (
                        <option key={facultad.id} value={facultad.id}>
                          {facultad.nombre}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="carrera_id" className={labelClass}>
                      Carrera profesional *
                    </label>

                    <select
                      id="carrera_id"
                      name="carrera_id"
                      required
                      value={form.carrera_id}
                      onChange={handleChange}
                      disabled={
                        !form.facultad_id ||
                        loading ||
                        carrerasDisponibles.length === 0
                      }
                      className={inputClass}
                    >
                      <option value="">
                        {!form.facultad_id
                          ? "Seleccione primero una facultad"
                          : "Seleccione una carrera"}
                      </option>

                      {carrerasDisponibles.map((carrera) => (
                        <option key={carrera.id} value={carrera.id}>
                          {carrera.nombre}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </section>

              {/* DATOS DE ACCESO */}

              <section className="mb-8">
                <div className="mb-5 border-b border-[#E8DFD5] pb-3">
                  <h2 className="text-[20px] font-bold">03. Datos de acceso</h2>

                  <p className="mt-1 text-[15px] text-[#625C56]">
                    Establezca los datos que utilizará el estudiante para
                    ingresar.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  <div>
                    <label htmlFor="correo" className={labelClass}>
                      Correo electrónico *
                    </label>

                    <input
                      id="correo"
                      name="correo"
                      type="email"
                      required
                      autoComplete="off"
                      value={form.correo}
                      onChange={handleChange}
                      maxLength={254}
                      placeholder="estudiante@uni.edu.pe"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="password" className={labelClass}>
                      Contraseña inicial *
                    </label>

                    <div className="relative">
                      <input
                        id="password"
                        name="password"
                        type={mostrarPassword ? "text" : "password"}
                        required
                        minLength={8}
                        maxLength={72}
                        autoComplete="new-password"
                        value={form.password}
                        onChange={handleChange}
                        placeholder="Mínimo 8 caracteres"
                        className={`${inputClass} pr-14`}
                      />

                      <button
                        type="button"
                        onClick={() =>
                          setMostrarPassword((anterior) => !anterior)
                        }
                        aria-label={
                          mostrarPassword
                            ? "Ocultar contraseña"
                            : "Mostrar contraseña"
                        }
                        className="absolute right-2 top-[10px] flex h-[42px] w-[42px] items-center justify-center rounded-lg text-[#625C56] hover:bg-[#F0E8DE]"
                      >
                        {mostrarPassword ? (
                          <EyeOff size={20} />
                        ) : (
                          <Eye size={20} />
                        )}
                      </button>
                    </div>

                    <p className="mt-2 text-[12px] text-[#71695F]">
                      Entre 8 y 72 caracteres.
                    </p>
                  </div>
                </div>
              </section>

              {mensaje && (
                <div className="mb-6">
                  <Aviso mensaje={mensaje} />
                </div>
              )}

              <div className="flex flex-col-reverse gap-3 border-t border-[#E8DFD5] pt-6 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => router.push("/cuenta")}
                  className="min-h-[48px] rounded-lg border border-[#D8CEC3] px-5 text-[16px] font-semibold text-[#514A43] transition hover:bg-[#F0E8DE]"
                >
                  Volver
                </button>

                <button
                  type="submit"
                  disabled={
                    loading ||
                    cargandoCatalogos ||
                    !!errorCatalogos ||
                    facultades.length === 0 ||
                    carreras.length === 0
                  }
                  className={botonPrincipal}
                >
                  {loading ? (
                    "Registrando..."
                  ) : (
                    <>
                      <Check size={20} />
                      Registrar estudiante
                    </>
                  )}
                </button>
              </div>
            </form>
          ) : (
            /* IMPORTACIÓN MASIVA */

            <div className="p-5 md:p-8">
              <div className="mb-7">
                <h2 className="text-[22px] font-bold">Importación masiva</h2>

                <p className="mt-2 text-[16px] leading-relaxed text-[#625C56]">
                  Registre varios estudiantes utilizando una plantilla Excel o
                  un archivo CSV.
                </p>
              </div>

              {/* PASO 1 */}

              <section className="mb-7 rounded-xl border border-[#E3D9CE] bg-[#F8F4EE] p-5">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div>
                    <h3 className="text-[18px] font-semibold">
                      01. Descargar plantilla
                    </h3>

                    <p className="mt-1 text-[15px] text-[#625C56]">
                      Utilice el formato establecido para registrar a los
                      estudiantes.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={descargarPlantilla}
                    className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg border border-[#CFC2B4] bg-[#FCFAF6] px-5 text-[15px] font-semibold text-[#81131B] hover:bg-[#EEE7DD]"
                  >
                    <Download size={20} />
                    Descargar Excel
                  </button>
                </div>
              </section>

              {/* PASO 2 */}

              <section className="mb-7 rounded-xl border border-[#E3D9CE] bg-[#F8F4EE] p-5">
                <h3 className="text-[18px] font-semibold">
                  02. Seleccionar archivo
                </h3>

                <p className="mt-1 text-[15px] text-[#625C56]">
                  Se admiten archivos Excel (.xlsx) y CSV.
                </p>

                <div className="mt-5 rounded-lg border border-dashed border-[#C9BEB1] bg-[#FCFAF6] p-5">
                  <label
                    htmlFor="archivo-estudiantes"
                    className="mb-3 flex items-center gap-3 text-[15px] font-semibold text-[#48413C]"
                  >
                    <Upload size={21} className="text-[#81131B]" />
                    Archivo de estudiantes
                  </label>

                  <input
                    id="archivo-estudiantes"
                    type="file"
                    accept=".csv,.xlsx"
                    onChange={handleFile}
                    disabled={massLoading}
                    className="block w-full text-[15px] text-[#625C56] file:mr-4 file:rounded-lg file:border-0 file:bg-[#EEE4DA] file:px-4 file:py-3 file:text-[15px] file:font-semibold file:text-[#81131B] hover:file:bg-[#E5D7CA]"
                  />

                  {archivoNombre && (
                    <p className="mt-3 flex items-center gap-2 text-[14px] text-[#625C56]">
                      <FileSpreadsheet size={18} />
                      {archivoNombre}
                    </p>
                  )}
                </div>
              </section>

              {/* REVISIÓN */}

              {data.length > 0 && (
                <section className="mb-7 overflow-hidden rounded-xl border border-[#E3D9CE]">
                  <div className="bg-[#F1E9E0] px-5 py-4">
                    <h3 className="text-[18px] font-semibold">
                      03. Revisar estudiantes
                    </h3>

                    <p className="mt-1 text-[15px] text-[#625C56]">
                      {data.length} registros encontrados. Se muestran los
                      primeros cinco.
                    </p>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[750px] border-collapse text-left">
                      <thead>
                        <tr className="bg-[#F8F4EE]">
                          {[
                            "Nombres",
                            "Apellidos",
                            "Correo",
                            "Facultad",
                            "Carrera",
                          ].map((titulo) => (
                            <th
                              key={titulo}
                              className="px-4 py-3 text-[14px] font-semibold"
                            >
                              {titulo}
                            </th>
                          ))}
                        </tr>
                      </thead>

                      <tbody>
                        {data.slice(0, 5).map((fila, i) => (
                          <tr key={i} className="border-t border-[#EAE3DB]">
                            <td className="px-4 py-4 text-[15px]">
                              {fila.nombres}
                            </td>

                            <td className="px-4 py-4 text-[15px]">
                              {fila.apellidos}
                            </td>

                            <td className="px-4 py-4 text-[15px]">
                              {fila.correo}
                            </td>

                            <td className="px-4 py-4 text-[15px]">
                              {fila.facultad}
                            </td>

                            <td className="px-4 py-4 text-[15px]">
                              {fila.carrera}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              {/* PROGRESO */}

              {massLoading && (
                <div className="mb-5 rounded-lg bg-[#F3EAE1] p-4" role="status">
                  <p className="text-[15px] font-semibold text-[#48413C]">
                    Registrando {progreso.procesados} de {progreso.total}{" "}
                    estudiantes
                  </p>

                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#DED0C3]">
                    <div
                      className="h-full rounded-full bg-[#81131B] transition-all"
                      style={{
                        width: `${
                          progreso.total > 0
                            ? Math.round(
                                (progreso.procesados / progreso.total) * 100,
                              )
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>
              )}

              {status && (
                <div className="mb-5">
                  <Aviso mensaje={status} />
                </div>
              )}

              <div className="flex justify-end border-t border-[#E8DFD5] pt-6">
                <button
                  type="button"
                  onClick={subirDatos}
                  disabled={
                    massLoading ||
                    data.length === 0 ||
                    cargandoCatalogos ||
                    !!errorCatalogos ||
                    facultades.length === 0 ||
                    carreras.length === 0
                  }
                  className={botonPrincipal}
                >
                  <Upload size={20} />
                  {massLoading ? "Importando..." : "Importar estudiantes"}
                </button>
              </div>
            </div>
          )}
        </div>

        <p className="mt-5 flex items-start gap-2 text-[14px] leading-relaxed text-[#71695F]">
          <Info size={18} className="mt-0.5 shrink-0" />
          Las facultades y carreras deben estar registradas previamente en el
          catálogo institucional.
        </p>
      </div>
    </main>
  );
}
