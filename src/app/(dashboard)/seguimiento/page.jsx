"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  BookOpenText,
  GraduationCap,
  RefreshCw,
  Search,
  SlidersHorizontal,
  UserRound,
  UsersRound,
} from "lucide-react";
import { supabase } from "@/lib/supabaseClient";

function normalizar(valor) {
  return String(valor ?? "")
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("es");
}

function nombreEstudiante(estudiante) {
  return (
    [estudiante?.nombres, estudiante?.apellidos].filter(Boolean).join(" ") ||
    "Estudiante sin nombre"
  );
}

const claseControl =
  "min-h-[46px] w-full rounded-lg border border-[#D7CABC] bg-white " +
  "px-4 text-[14px] text-[#292525] outline-none transition-colors " +
  "focus:border-[#81131B] focus:ring-2 focus:ring-[#81131B]/15";

export default function SeguimientoEstudiantilPage() {
  const router = useRouter();
  const [estudiantes, setEstudiantes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const [carreraFiltro, setCarreraFiltro] = useState("todas");

  const cargarEstudiantes = useCallback(async () => {
    setCargando(true);
    setError("");
    try {
      const {
        data: { user },
        error: errorUsuario,
      } = await supabase.auth.getUser();

      if (errorUsuario || !user) {
        throw new Error("Su sesión ha finalizado. Inicie sesión nuevamente.");
      }

      // La RPC existente comprueba el rol y las carreras asignadas.
      const { data, error: errorConsulta } = await supabase.rpc(
        "brujula_seguimiento_estudiantes",
      );

      if (errorConsulta || !Array.isArray(data)) {
        throw new Error("No se pudo consultar la información de los estudiantes.");
      }
      setEstudiantes(data);
    } catch (err) {
      console.error("Error al cargar estudiantes:", err);
      setEstudiantes([]);
      setError(err?.message || "No se pudo cargar la información.");
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargarEstudiantes();
  }, [cargarEstudiantes]);

  const carreras = useMemo(() => {
    const mapa = new Map();
    estudiantes.forEach((estudiante) => {
      if (estudiante.carrera_id != null) {
        mapa.set(String(estudiante.carrera_id), estudiante.carrera || "Sin nombre");
      }
    });
    return [...mapa.entries()].sort((a, b) => a[1].localeCompare(b[1], "es"));
  }, [estudiantes]);

  const estudiantesFiltrados = useMemo(() => {
    const consulta = normalizar(busqueda);
    return estudiantes.filter((estudiante) => {
      const coincideBusqueda =
        !consulta ||
        normalizar(nombreEstudiante(estudiante)).includes(consulta) ||
        normalizar(estudiante.carrera).includes(consulta);
      const coincideCarrera =
        carreraFiltro === "todas" ||
        String(estudiante.carrera_id) === carreraFiltro;
      return coincideBusqueda && coincideCarrera;
    });
  }, [estudiantes, busqueda, carreraFiltro]);

  const abrirProyectoDeVida = (estudiante) => {
    if (estudiante?.id == null) return;
    // Next.js aplica automáticamente el basePath /dashboard/brujula/uni.
    // Ruta fija: compatible con output: "export".
    router.push(
      `/seguimiento/proyecto-vida/?estudianteId=${encodeURIComponent(String(estudiante.id))}`,
    );
  };

  return (
    <main className="min-h-full bg-[#F7F4EC] px-5 py-8 text-[#292525] md:px-8 lg:px-10">
      <div className="mx-auto w-full max-w-[1250px]">
        <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-2 text-[12px] font-bold tracking-[0.08em] text-[#81131B]">
              GESTIÓN POR CARRERA
            </p>
            <h1 className="text-[28px] font-bold tracking-tight md:text-[32px]">
              Seguimiento estudiantil
            </h1>
            <p className="mt-2 max-w-[680px] text-[15px] leading-relaxed text-[#625C56]">
              Consulta el proyecto de vida de los estudiantes de tus carreras asignadas.
            </p>
          </div>
          <button
            type="button"
            onClick={cargarEstudiantes}
            disabled={cargando}
            className="inline-flex min-h-[43px] items-center justify-center gap-2 rounded-lg border border-[#D7CABC] bg-white px-4 text-[13px] font-semibold text-[#514943] transition-colors hover:bg-[#F1EAE1] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#81131B] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw size={17} className={cargando ? "animate-spin" : ""} />
            Actualizar
          </button>
        </header>

        <section className="overflow-hidden rounded-xl border border-[#E2D8CC] bg-[#FCFAF6]">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E6DDD2] px-5 py-5 md:px-6">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#F2E8E3] text-[#81131B]">
                <UsersRound size={21} aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-[19px] font-semibold">Estudiantes</h2>
                <p className="mt-1 text-[13px] text-[#756C64]" role="status" aria-live="polite">
                  {cargando
                    ? "Consultando estudiantes..."
                    : `${estudiantesFiltrados.length} ${estudiantesFiltrados.length === 1 ? "estudiante encontrado" : "estudiantes encontrados"}`}
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-2 text-[12px] text-[#756C64]">
              <BookOpenText size={16} aria-hidden="true" />
              Consulta del proyecto de vida
            </span>
          </div>

          <div className="grid gap-4 border-b border-[#E6DDD2] px-5 py-5 md:grid-cols-[minmax(0,1fr)_minmax(220px,300px)] md:px-6">
            <div>
              <label htmlFor="buscar-seguimiento" className="mb-2 block text-[13px] font-semibold text-[#514943]">
                Buscar estudiante
              </label>
              <div className="relative">
                <Search size={18} aria-hidden="true" className="pointer-events-none absolute left-4 top-[14px] text-[#81766A]" />
                <input
                  id="buscar-seguimiento"
                  type="search"
                  value={busqueda}
                  onChange={(evento) => setBusqueda(evento.target.value)}
                  placeholder="Nombre, apellido o carrera"
                  className={`${claseControl} pl-11`}
                />
              </div>
            </div>
            <div>
              <label htmlFor="carrera-seguimiento" className="mb-2 flex items-center gap-2 text-[13px] font-semibold text-[#514943]">
                <SlidersHorizontal size={15} aria-hidden="true" />
                Carrera profesional
              </label>
              <select
                id="carrera-seguimiento"
                value={carreraFiltro}
                onChange={(evento) => setCarreraFiltro(evento.target.value)}
                className={claseControl}
              >
                <option value="todas">Todas mis carreras</option>
                {carreras.map(([id, nombre]) => (
                  <option key={id} value={id}>{nombre}</option>
                ))}
              </select>
            </div>
          </div>

          {error && (
            <div role="alert" className="m-5 flex items-start gap-3 rounded-lg border border-[#E4C1C1] bg-[#FBEEEE] p-4 text-[#943B3B]">
              <AlertCircle size={19} className="shrink-0" aria-hidden="true" />
              <p className="text-[14px]">{error}</p>
            </div>
          )}

          {cargando ? (
            <div className="flex min-h-[185px] flex-col items-center justify-center gap-3 px-5 text-[#625C56]" role="status">
              <RefreshCw size={22} className="animate-spin text-[#81131B]" aria-hidden="true" />
              <span className="text-[14px]">Cargando estudiantes...</span>
            </div>
          ) : !error && estudiantesFiltrados.length === 0 ? (
            <div className="flex min-h-[185px] flex-col items-center justify-center gap-3 px-6 text-center">
              <GraduationCap size={32} className="text-[#81131B]" aria-hidden="true" />
              <p className="text-[15px] font-semibold">No se encontraron estudiantes.</p>
              <p className="text-[13px] text-[#756C64]">
                {estudiantes.length > 0
                  ? "Prueba con otro nombre o selecciona otra carrera."
                  : "No hay estudiantes disponibles para tus carreras asignadas."}
              </p>
            </div>
          ) : !error ? (
            <div className="divide-y divide-[#ECE4DA]">
              {estudiantesFiltrados.map((estudiante) => (
                <button
                  key={estudiante.id}
                  type="button"
                  onClick={() => abrirProyectoDeVida(estudiante)}
                  className="group flex w-full items-center gap-4 px-5 py-4 text-left transition-colors hover:bg-[#F5F0E9] focus-visible:bg-[#F5F0E9] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#81131B] md:px-6"
                  aria-label={`Ver proyecto de vida de ${nombreEstudiante(estudiante)}`}
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#F0E8DF] text-[#81131B]">
                    <UserRound size={21} aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[15px] font-semibold text-[#292525]">{nombreEstudiante(estudiante)}</p>
                    <p className="mt-1 text-[13px] text-[#625C56]">
                      {estudiante.carrera || "Carrera no disponible"}
                      {estudiante.facultad ? ` · ${estudiante.facultad}` : ""}
                    </p>
                  </div>
                  <span className="hidden shrink-0 items-center gap-2 text-[13px] font-semibold text-[#81131B] group-hover:underline sm:inline-flex">
                    Ver proyecto de vida <ArrowRight size={17} aria-hidden="true" />
                  </span>
                  <ArrowRight size={19} aria-hidden="true" className="shrink-0 text-[#81131B] sm:hidden" />
                </button>
              ))}
            </div>
          ) : null}
        </section>
      </div>
    </main>
  );
}
