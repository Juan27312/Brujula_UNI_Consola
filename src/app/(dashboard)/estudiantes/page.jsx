"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  UsersRound,
  Search,
  RefreshCw,
  GraduationCap,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import { supabase } from "@/lib/supabaseClient";

const POR_PAGINA = 10;

function normalizar(valor) {
  return String(valor ?? "")
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("es");
}

export default function EstudiantesCarreraPage() {
  const [estudiantes, setEstudiantes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  const [busqueda, setBusqueda] = useState("");
  const [carreraFiltro, setCarreraFiltro] = useState("todas");
  const [pagina, setPagina] = useState(1);

  const cargarDatos = useCallback(async () => {
    setCargando(true);
    setError("");

    try {
      const {
        data: { user },
        error: errorUsuario,
      } = await supabase.auth.getUser();

      if (errorUsuario || !user) {
        throw new Error("Su sesión ha finalizado.");
      }

      const { data, error: errorConsulta } = await supabase.rpc(
        "brujula_estudiantes_carrera",
      );

      if (errorConsulta) {
        throw new Error(
          "No se pudo consultar la información de los estudiantes.",
        );
      }

      setEstudiantes(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Error en estudiantes por carrera:", err);
      setEstudiantes([]);
      setError(err?.message || "No se pudo cargar la información.");
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  const carreras = useMemo(() => {
    const mapa = new Map();

    estudiantes.forEach((estudiante) => {
      if (estudiante.carrera_id != null) {
        mapa.set(
          String(estudiante.carrera_id),
          estudiante.carrera || "Sin nombre",
        );
      }
    });

    return [...mapa.entries()].sort((a, b) => a[1].localeCompare(b[1], "es"));
  }, [estudiantes]);

  const filtrados = useMemo(() => {
    const consulta = normalizar(busqueda);

    return estudiantes.filter((estudiante) => {
      const nombre = [estudiante.nombres, estudiante.apellidos].join(" ");

      const coincideBusqueda =
        !consulta ||
        normalizar(nombre).includes(consulta) ||
        normalizar(estudiante.carrera).includes(consulta);

      const coincideCarrera =
        carreraFiltro === "todas" ||
        String(estudiante.carrera_id) === carreraFiltro;

      return coincideBusqueda && coincideCarrera;
    });
  }, [estudiantes, busqueda, carreraFiltro]);

  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / POR_PAGINA));

  const paginaActual = Math.min(pagina, totalPaginas);

  const registrosPagina = filtrados.slice(
    (paginaActual - 1) * POR_PAGINA,
    paginaActual * POR_PAGINA,
  );

  const claseControl =
    "min-h-[48px] w-full rounded-lg border border-[#D7CABC] " +
    "bg-[#FFFEFB] px-4 text-[16px] text-[#292525] outline-none " +
    "focus:border-[#81131B] focus:ring-2 focus:ring-[#81131B]/15";

  const claseBoton =
    "inline-flex min-h-[44px] items-center justify-center gap-2 " +
    "rounded-lg border border-[#D7CABC] bg-[#FCFAF6] px-4 " +
    "text-[14px] font-semibold text-[#514943] " +
    "hover:bg-[#EFE7DC] disabled:opacity-50";

  return (
    <main className="min-h-full bg-[#F7F4EC] px-5 py-8 text-[#292525] md:px-8 lg:px-10">
      <div className="mx-auto w-full max-w-[1400px]">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-2 text-[13px] font-bold tracking-[0.06em] text-[#81131B]">
              GESTIÓN POR CARRERA
            </p>

            <h1 className="text-[28px] font-bold tracking-tight md:text-[32px]">
              Estudiantes
            </h1>

            <p className="mt-2 text-[16px] text-[#625C56]">
              Consulta de estudiantes de las carreras asignadas.
            </p>
          </div>

          <button
            type="button"
            onClick={cargarDatos}
            disabled={cargando}
            className={claseBoton}
          >
            <RefreshCw size={19} className={cargando ? "animate-spin" : ""} />
            Actualizar
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-3 rounded-xl border border-[#E4C1C1] bg-[#FBEEEE] px-5 py-4 text-[#943B3B]"
          >
            <AlertCircle size={21} className="shrink-0" />
            <p className="text-[15px]">{error}</p>
          </div>
        )}

        <section className="overflow-hidden rounded-xl border border-[#E2D8CC] bg-[#FCFAF6]">
          <div className="flex items-center gap-3 border-b border-[#E6DDD2] px-6 py-5">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-[#F0E8DF] text-[#81131B]">
              <UsersRound size={24} />
            </div>

            <div>
              <h2 className="text-[20px] font-semibold">
                Directorio de estudiantes
              </h2>

              <p className="text-[14px] text-[#625C56]">
                {cargando
                  ? "Cargando información..."
                  : `${filtrados.length} estudiantes encontrados`}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 border-b border-[#E6DDD2] p-5 md:grid-cols-[minmax(0,1fr)_300px] md:p-6">
            <div>
              <label
                htmlFor="buscar-estudiantes-carrera"
                className="mb-2 block text-[15px] font-semibold"
              >
                Buscar estudiante
              </label>

              <div className="relative">
                <Search
                  size={20}
                  className="pointer-events-none absolute left-4 top-[14px] text-[#81766A]"
                />

                <input
                  id="buscar-estudiantes-carrera"
                  type="search"
                  value={busqueda}
                  onChange={(e) => {
                    setBusqueda(e.target.value);
                    setPagina(1);
                  }}
                  placeholder="Nombre o carrera"
                  className={`${claseControl} pl-12`}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="filtrar-carrera"
                className="mb-2 block text-[15px] font-semibold"
              >
                Carrera profesional
              </label>

              <select
                id="filtrar-carrera"
                value={carreraFiltro}
                onChange={(e) => {
                  setCarreraFiltro(e.target.value);
                  setPagina(1);
                }}
                className={claseControl}
              >
                <option value="todas">Todas mis carreras</option>

                {carreras.map(([id, nombre]) => (
                  <option key={id} value={id}>
                    {nombre}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {cargando ? (
            <div
              role="status"
              className="px-6 py-16 text-center text-[#625C56]"
            >
              Cargando estudiantes...
            </div>
          ) : filtrados.length === 0 ? (
            <div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
              <GraduationCap size={35} className="text-[#81131B]" />

              <h3 className="text-[18px] font-semibold">
                No se encontraron estudiantes
              </h3>

              <p className="text-[15px] text-[#625C56]">
                No hay estudiantes que coincidan con los filtros.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] border-collapse text-left">
                <thead className="bg-[#F5F0E9] text-[14px] text-[#625C56]">
                  <tr>
                    <th className="px-6 py-4 font-semibold">Estudiante</th>

                    <th className="px-6 py-4 font-semibold">
                      Carrera profesional
                    </th>

                    <th className="px-6 py-4 font-semibold">Facultad</th>
                  </tr>
                </thead>

                <tbody>
                  {registrosPagina.map((estudiante) => (
                    <tr
                      key={estudiante.id}
                      className="border-t border-[#ECE4DA]"
                    >
                      <td className="px-6 py-5 text-[16px] font-semibold">
                        {[estudiante.nombres, estudiante.apellidos]
                          .filter(Boolean)
                          .join(" ") || "Sin nombre"}
                      </td>

                      <td className="px-6 py-5 text-[15px]">
                        {estudiante.carrera || "Sin asignar"}
                      </td>

                      <td className="px-6 py-5 text-[15px] text-[#625C56]">
                        {estudiante.facultad || "Sin asignar"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {totalPaginas > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E6DDD2] px-5 py-4">
              <p className="text-[14px] text-[#625C56]">
                Página {paginaActual} de {totalPaginas}
              </p>

              <div className="flex gap-2">
                <button
                  type="button"
                  className={claseBoton}
                  disabled={paginaActual <= 1}
                  onClick={() => setPagina((actual) => actual - 1)}
                >
                  <ChevronLeft size={18} />
                  Anterior
                </button>

                <button
                  type="button"
                  className={claseBoton}
                  disabled={paginaActual >= totalPaginas}
                  onClick={() => setPagina((actual) => actual + 1)}
                >
                  Siguiente
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
