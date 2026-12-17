"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import {
  GraduationCap,
  Building2,
  Plus,
  Search,
  Pencil,
  CheckCircle2,
  AlertCircle,
  X,
  Save,
  RefreshCw,
  ChevronDown,
  ChevronRight,
  CircleCheck,
  CirclePause,
} from "lucide-react";

const FACULTAD_INICIAL = {
  id: null,
  nombre: "",
  sigla: "",
};

const CARRERA_INICIAL = {
  id: null,
  nombre: "",
  facultad_id: "",
};

const limpiar = (valor) => String(valor ?? "").trim();

const normalizar = (valor) =>
  limpiar(valor)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("es");

const inputClass =
  "mt-2 h-[50px] w-full rounded-lg border border-[#D5C9BC] " +
  "bg-[#FFFEFB] px-4 text-[16px] text-[#292525] outline-none " +
  "focus:border-[#81131B] focus:ring-2 focus:ring-[#81131B]/15 " +
  "disabled:cursor-not-allowed disabled:opacity-60";

const labelClass = "block text-[15px] font-semibold text-[#49423B]";

const botonPrincipal =
  "inline-flex min-h-[48px] items-center justify-center gap-2 " +
  "rounded-lg bg-[#81131B] px-5 py-3 text-[15px] font-semibold " +
  "text-white transition-colors hover:bg-[#610D14] " +
  "disabled:cursor-not-allowed disabled:opacity-50";

const botonSecundario =
  "inline-flex min-h-[48px] items-center justify-center gap-2 " +
  "rounded-lg border border-[#D5C9BC] bg-[#FCFAF6] px-5 py-3 " +
  "text-[15px] font-semibold text-[#514943] " +
  "hover:bg-[#EFE7DC] disabled:cursor-not-allowed disabled:opacity-50";

function Mensaje({ mensaje, onClose }) {
  if (!mensaje) return null;

  const exito = mensaje.tipo === "exito";
  const Icono = exito ? CheckCircle2 : AlertCircle;

  return (
    <div
      role={exito ? "status" : "alert"}
      className={`mb-6 flex items-start gap-3 rounded-xl border px-4 py-4 ${
        exito
          ? "border-[#BFD7C8] bg-[#EEF7F0] text-[#285D3E]"
          : "border-[#E3C0C0] bg-[#FBEEEE] text-[#953939]"
      }`}
    >
      <Icono size={22} className="mt-0.5 shrink-0" />

      <p className="flex-1 text-[15px] leading-relaxed">{mensaje.texto}</p>

      <button
        type="button"
        onClick={onClose}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg hover:bg-black/5"
        aria-label="Cerrar mensaje"
      >
        <X size={19} />
      </button>
    </div>
  );
}

function Dialogo({ titulo, descripcion, onClose, children }) {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-[#201A19]/55 px-4 py-6">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="brj-dialog-title"
        aria-describedby="brj-dialog-description"
        className="my-auto w-full max-w-[560px] rounded-2xl border border-[#E3D9CD] bg-[#FCFAF6] shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E4DAD0] px-6 py-5">
          <div className="min-w-0">
            <h2
              id="brj-dialog-title"
              className="text-[23px] font-bold text-[#292525]"
            >
              {titulo}
            </h2>

            <p
              id="brj-dialog-description"
              className="mt-1 text-[15px] leading-relaxed text-[#625C56]"
            >
              {descripcion}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar formulario"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-[#625C56] hover:bg-[#EFE6DB]"
          >
            <X size={22} />
          </button>
        </div>

        {children}
      </section>
    </div>
  );
}

export default function CarrerasPage() {
  const [facultades, setFacultades] = useState([]);
  const [carreras, setCarreras] = useState([]);

  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [cambiandoEstado, setCambiandoEstado] = useState(null);

  const [mensaje, setMensaje] = useState(null);

  const [busqueda, setBusqueda] = useState("");
  const [filtroFacultad, setFiltroFacultad] = useState("todas");
  const [filtroEstado, setFiltroEstado] = useState("todos");

  const [facultadesAbiertas, setFacultadesAbiertas] = useState({});

  const [modal, setModal] = useState(null);
  const [formFacultad, setFormFacultad] = useState(FACULTAD_INICIAL);
  const [formCarrera, setFormCarrera] = useState(CARRERA_INICIAL);
  const [errorFormulario, setErrorFormulario] = useState("");

  // ====================================================
  // CARGAR FACULTADES Y CARRERAS
  // ====================================================

  const cargarDatos = useCallback(async () => {
    setCargando(true);

    try {
      const [
        { data: datosFacultades, error: errorFacultades },
        { data: datosCarreras, error: errorCarreras },
      ] = await Promise.all([
        supabase
          .from("facultades")
          .select("id, nombre, sigla, activo")
          .order("nombre", { ascending: true }),

        supabase
          .from("carreras")
          .select("id, nombre, facultad_id, activo")
          .order("nombre", { ascending: true }),
      ]);

      if (errorFacultades) throw errorFacultades;
      if (errorCarreras) throw errorCarreras;

      setFacultades(datosFacultades ?? []);
      setCarreras(datosCarreras ?? []);

      return true;
    } catch (error) {
      console.error("Error al cargar catálogos:", error);

      setMensaje({
        tipo: "error",
        texto: "No se pudieron cargar las facultades y carreras.",
      });

      return false;
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  // ====================================================
  // RESUMEN
  // ====================================================

  const resumen = useMemo(
    () => ({
      facultades: facultades.length,
      carreras: carreras.length,
      activas: carreras.filter((carrera) => carrera.activo).length,
      inactivas: carreras.filter((carrera) => !carrera.activo).length,
    }),
    [facultades, carreras],
  );

  // ====================================================
  // BÚSQUEDA Y FILTROS
  // ====================================================

  const carrerasFiltradas = useMemo(() => {
    const consulta = normalizar(busqueda);

    return carreras.filter((carrera) => {
      const facultad = facultades.find(
        (item) => String(item.id) === String(carrera.facultad_id),
      );

      const coincideTexto =
        !consulta ||
        normalizar(carrera.nombre).includes(consulta) ||
        normalizar(facultad?.nombre).includes(consulta) ||
        normalizar(facultad?.sigla).includes(consulta);

      const coincideFacultad =
        filtroFacultad === "todas" ||
        String(carrera.facultad_id) === filtroFacultad;

      const coincideEstado =
        filtroEstado === "todos" ||
        (filtroEstado === "activas" && carrera.activo) ||
        (filtroEstado === "inactivas" && !carrera.activo);

      return coincideTexto && coincideFacultad && coincideEstado;
    });
  }, [carreras, facultades, busqueda, filtroFacultad, filtroEstado]);

  const grupos = useMemo(() => {
    return facultades
      .filter(
        (facultad) =>
          filtroFacultad === "todas" || String(facultad.id) === filtroFacultad,
      )
      .map((facultad) => ({
        ...facultad,
        carreras: carrerasFiltradas.filter(
          (carrera) => String(carrera.facultad_id) === String(facultad.id),
        ),
      }))
      .filter(
        (grupo) =>
          grupo.carreras.length > 0 ||
          (!busqueda &&
            filtroEstado === "todos" &&
            (filtroFacultad === "todas" ||
              filtroFacultad === String(grupo.id))),
      );
  }, [facultades, carrerasFiltradas, busqueda, filtroEstado, filtroFacultad]);

  const grupoAbierto = (id) => facultadesAbiertas[id] !== false;

  const alternarFacultad = (id) => {
    setFacultadesAbiertas((anterior) => ({
      ...anterior,
      [id]: anterior[id] === false,
    }));
  };

  // ====================================================
  // REGISTRO Y EDICIÓN DE FACULTADES
  // ====================================================

  const abrirNuevaFacultad = () => {
    setFormFacultad({ ...FACULTAD_INICIAL });
    setErrorFormulario("");
    setModal("facultad");
  };

  const editarFacultad = (facultad) => {
    setFormFacultad({
      id: facultad.id,
      nombre: facultad.nombre,
      sigla: facultad.sigla ?? "",
    });

    setErrorFormulario("");
    setModal("facultad");
  };

  const guardarFacultad = async (evento) => {
    evento.preventDefault();
    if (guardando) return;

    const nombre = limpiar(formFacultad.nombre);
    const sigla = limpiar(formFacultad.sigla).toUpperCase();

    if (!nombre) {
      setErrorFormulario("Ingresa el nombre de la facultad.");
      return;
    }

    const nombreDuplicado = facultades.some(
      (facultad) =>
        String(facultad.id) !== String(formFacultad.id) &&
        normalizar(facultad.nombre) === normalizar(nombre),
    );

    if (nombreDuplicado) {
      setErrorFormulario("Esta facultad ya está registrada.");
      return;
    }

    const siglaDuplicada =
      sigla &&
      facultades.some(
        (facultad) =>
          String(facultad.id) !== String(formFacultad.id) &&
          normalizar(facultad.sigla) === normalizar(sigla),
      );

    if (siglaDuplicada) {
      setErrorFormulario("Esta sigla ya está registrada.");
      return;
    }

    setGuardando(true);
    setErrorFormulario("");

    try {
      const registro = {
        nombre,
        sigla: sigla || null,
      };

      const consulta = formFacultad.id
        ? supabase.from("facultades").update(registro).eq("id", formFacultad.id)
        : supabase.from("facultades").insert([registro]);

      const { error } = await consulta.select("id").single();

      if (error) throw error;

      setModal(null);

      setMensaje({
        tipo: "exito",
        texto: formFacultad.id
          ? "Facultad actualizada correctamente."
          : "Facultad registrada correctamente.",
      });

      await cargarDatos();
    } catch (error) {
      console.error("Error al guardar facultad:", error);

      setErrorFormulario(
        error?.code === "23505"
          ? "La facultad o su sigla ya están registradas."
          : "No se pudo guardar la facultad. Inténtalo nuevamente.",
      );
    } finally {
      setGuardando(false);
    }
  };

  // ====================================================
  // REGISTRO Y EDICIÓN DE CARRERAS
  // ====================================================

  const abrirNuevaCarrera = (facultadId = "") => {
    setFormCarrera({
      ...CARRERA_INICIAL,
      facultad_id: String(facultadId),
    });

    setErrorFormulario("");
    setModal("carrera");
  };

  const editarCarrera = (carrera) => {
    setFormCarrera({
      id: carrera.id,
      nombre: carrera.nombre,
      facultad_id: String(carrera.facultad_id),
    });

    setErrorFormulario("");
    setModal("carrera");
  };

  const guardarCarrera = async (evento) => {
    evento.preventDefault();
    if (guardando) return;

    const nombre = limpiar(formCarrera.nombre);
    const facultadId = Number(formCarrera.facultad_id);

    const facultad = facultades.find((item) => Number(item.id) === facultadId);

    if (!facultad) {
      setErrorFormulario("Selecciona una facultad.");
      return;
    }

    if (!facultad.activo) {
      setErrorFormulario("La facultad seleccionada debe estar activa.");
      return;
    }

    if (!nombre) {
      setErrorFormulario("Ingresa el nombre de la carrera profesional.");
      return;
    }

    const duplicada = carreras.some(
      (carrera) =>
        String(carrera.id) !== String(formCarrera.id) &&
        Number(carrera.facultad_id) === facultadId &&
        normalizar(carrera.nombre) === normalizar(nombre),
    );

    if (duplicada) {
      setErrorFormulario("Esta carrera ya está registrada en la facultad.");
      return;
    }

    setGuardando(true);
    setErrorFormulario("");

    try {
      // Únicamente guardamos nombre y facultad.
      // La columna codigo no se utiliza.
      const registro = {
        nombre,
        facultad_id: facultadId,
      };

      const consulta = formCarrera.id
        ? supabase.from("carreras").update(registro).eq("id", formCarrera.id)
        : supabase.from("carreras").insert([registro]);

      const { error } = await consulta.select("id").single();

      if (error) throw error;

      setModal(null);

      setMensaje({
        tipo: "exito",
        texto: formCarrera.id
          ? "Carrera actualizada correctamente."
          : "Carrera registrada correctamente.",
      });

      await cargarDatos();
    } catch (error) {
      console.error("Error al guardar carrera:", error);

      setErrorFormulario(
        error?.code === "23505"
          ? "Esta carrera ya está registrada."
          : "No se pudo guardar la carrera. Inténtalo nuevamente.",
      );
    } finally {
      setGuardando(false);
    }
  };

  // ====================================================
  // CAMBIAR ESTADO
  // ====================================================

  const cambiarEstado = async (tipo, registro) => {
    if (cambiandoEstado !== null) return;

    const activar = !registro.activo;

    if (
      tipo === "facultad" &&
      !activar &&
      carreras.some(
        (carrera) =>
          String(carrera.facultad_id) === String(registro.id) && carrera.activo,
      )
    ) {
      setMensaje({
        tipo: "error",
        texto: "Desactiva primero las carreras activas de esta facultad.",
      });
      return;
    }

    if (tipo === "carrera" && activar) {
      const facultad = facultades.find(
        (item) => String(item.id) === String(registro.facultad_id),
      );

      if (!facultad?.activo) {
        setMensaje({
          tipo: "error",
          texto: "Activa primero la facultad correspondiente.",
        });
        return;
      }
    }

    const confirmar = window.confirm(
      `¿Deseas ${activar ? "activar" : "desactivar"} ${
        tipo === "facultad" ? "la facultad" : "la carrera"
      } "${registro.nombre}"?`,
    );

    if (!confirmar) return;

    const operacionId = `${tipo}-${registro.id}`;
    setCambiandoEstado(operacionId);
    setMensaje(null);

    try {
      const tabla = tipo === "facultad" ? "facultades" : "carreras";

      const { data, error } = await supabase
        .from(tabla)
        .update({ activo: activar })
        .eq("id", registro.id)
        .select("id, activo")
        .single();

      if (error) throw error;

      if (data.activo !== activar) {
        throw new Error("El estado no se actualizó.");
      }

      setMensaje({
        tipo: "exito",
        texto: `${
          tipo === "facultad" ? "Facultad" : "Carrera"
        } ${activar ? "activada" : "desactivada"} correctamente.`,
      });

      await cargarDatos();
    } catch (error) {
      console.error("Error al cambiar estado:", error);

      setMensaje({
        tipo: "error",
        texto: "No se pudo actualizar el estado.",
      });
    } finally {
      setCambiandoEstado(null);
    }
  };

  // ====================================================
  // INTERFAZ PRINCIPAL
  // ====================================================

  return (
    <main className="min-h-full bg-[#F7F4EC] px-5 py-8 text-[#292525] md:px-8 lg:px-10">
      <div className="mx-auto w-full max-w-[1400px]">
        {/* ENCABEZADO */}
        <div className="mb-8 flex flex-col justify-between gap-5 xl:flex-row xl:items-end">
          <div>
            <p className="mb-2 text-[13px] font-bold tracking-[0.06em] text-[#81131B]">
              GESTIÓN INSTITUCIONAL
            </p>

            <h1 className="text-[28px] font-bold tracking-[-0.025em] md:text-[32px]">
              Facultades y carreras
            </h1>

            <p className="mt-2 max-w-[760px] text-[16px] leading-relaxed text-[#625C56]">
              Administra la organización académica de Brújula UNI. Las carreras
              registradas se utilizarán para asignar estudiantes y
              administradores.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={abrirNuevaFacultad}
              className={botonSecundario}
            >
              <Building2 size={19} />
              Nueva facultad
            </button>

            <button
              type="button"
              onClick={() => abrirNuevaCarrera()}
              disabled={!facultades.some((facultad) => facultad.activo)}
              className={botonPrincipal}
            >
              <Plus size={20} />
              Nueva carrera
            </button>
          </div>
        </div>

        {/* TARJETAS DE RESUMEN */}
        <div className="mb-7 grid grid-cols-2 gap-4 xl:grid-cols-4">
          {[
            {
              titulo: "Facultades",
              valor: resumen.facultades,
              icono: Building2,
            },
            {
              titulo: "Carreras",
              valor: resumen.carreras,
              icono: GraduationCap,
            },
            {
              titulo: "Activas",
              valor: resumen.activas,
              icono: CircleCheck,
            },
            {
              titulo: "Inactivas",
              valor: resumen.inactivas,
              icono: CirclePause,
            },
          ].map((dato) => {
            const Icono = dato.icono;

            return (
              <div
                key={dato.titulo}
                className="flex min-h-[105px] items-center gap-4 rounded-xl border border-[#E2D8CC] bg-[#FCFAF6] px-5 py-5"
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#F0E5DB] text-[#81131B]">
                  <Icono size={23} strokeWidth={1.8} />
                </div>

                <div>
                  <p className="text-[14px] font-medium text-[#625C56]">
                    {dato.titulo}
                  </p>

                  <p className="mt-1 text-[27px] font-bold leading-none tabular-nums text-[#292525]">
                    {cargando ? "—" : dato.valor}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <Mensaje mensaje={mensaje} onClose={() => setMensaje(null)} />

        {/* FILTROS */}
        <div className="mb-6 rounded-xl border border-[#E2D8CC] bg-[#FCFAF6] p-5">
          <div className="grid grid-cols-1 items-end gap-4 lg:grid-cols-[minmax(0,1fr)_270px_190px_auto]">
            <div>
              <label htmlFor="buscar-carrera" className={labelClass}>
                Buscar
              </label>

              <div className="relative">
                <Search
                  size={20}
                  className="pointer-events-none absolute left-4 top-[25px] text-[#6B625A]"
                />

                <input
                  id="buscar-carrera"
                  type="search"
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  placeholder="Carrera o facultad"
                  className={`${inputClass} pl-12`}
                />
              </div>
            </div>

            <div>
              <label htmlFor="filtro-facultad" className={labelClass}>
                Facultad
              </label>

              <select
                id="filtro-facultad"
                value={filtroFacultad}
                onChange={(e) => setFiltroFacultad(e.target.value)}
                className={inputClass}
              >
                <option value="todas">Todas las facultades</option>

                {facultades.map((facultad) => (
                  <option key={facultad.id} value={String(facultad.id)}>
                    {facultad.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="filtro-estado" className={labelClass}>
                Estado
              </label>

              <select
                id="filtro-estado"
                value={filtroEstado}
                onChange={(e) => setFiltroEstado(e.target.value)}
                className={inputClass}
              >
                <option value="todos">Todos</option>
                <option value="activas">Activas</option>
                <option value="inactivas">Inactivas</option>
              </select>
            </div>

            <button
              type="button"
              onClick={cargarDatos}
              disabled={cargando}
              className={botonSecundario}
            >
              <RefreshCw size={19} className={cargando ? "animate-spin" : ""} />
              Actualizar
            </button>
          </div>
        </div>

        {/* CATÁLOGO */}
        <section className="overflow-hidden rounded-xl border border-[#E2D8CC] bg-[#FCFAF6]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6DED4] px-5 py-5 md:px-6">
            <div>
              <h2 className="text-[21px] font-semibold">
                Catálogo institucional
              </h2>

              <p className="mt-1 text-[14px] text-[#625C56]">
                {cargando
                  ? "Cargando información..."
                  : `${carrerasFiltradas.length} ${
                      carrerasFiltradas.length === 1
                        ? "carrera encontrada"
                        : "carreras encontradas"
                    }`}
              </p>
            </div>
          </div>

          {cargando ? (
            <div
              role="status"
              className="px-6 py-16 text-center text-[16px] text-[#625C56]"
            >
              Cargando facultades y carreras...
            </div>
          ) : facultades.length === 0 ? (
            <div className="flex flex-col items-center gap-4 px-6 py-16 text-center">
              <Building2 size={36} className="text-[#8B7A6D]" />

              <h3 className="text-[20px] font-semibold">
                Aún no hay facultades registradas
              </h3>

              <p className="max-w-lg text-[16px] leading-relaxed text-[#625C56]">
                Registra primero una facultad. Después podrás agregar las
                carreras profesionales correspondientes.
              </p>

              <button
                type="button"
                onClick={abrirNuevaFacultad}
                className={botonPrincipal}
              >
                <Plus size={19} />
                Registrar facultad
              </button>
            </div>
          ) : grupos.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <p className="text-[18px] font-semibold">
                No se encontraron resultados
              </p>

              <p className="mt-2 text-[15px] text-[#625C56]">
                Modifica los criterios de búsqueda.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#E6DED4]">
              {grupos.map((facultad) => {
                const abierta = grupoAbierto(facultad.id);

                const totalFacultad = carreras.filter(
                  (carrera) =>
                    String(carrera.facultad_id) === String(facultad.id),
                ).length;

                return (
                  <div key={facultad.id}>
                    {/* FACULTAD */}
                    <div className="flex flex-col gap-3 bg-[#F5F0E9] px-5 py-4 lg:flex-row lg:items-center lg:justify-between lg:px-6">
                      <button
                        type="button"
                        aria-expanded={abierta}
                        aria-controls={`facultad-${facultad.id}`}
                        onClick={() => alternarFacultad(facultad.id)}
                        className="flex min-h-[48px] min-w-0 flex-1 items-center gap-3 rounded-lg text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#81131B]"
                      >
                        {abierta ? (
                          <ChevronDown
                            size={21}
                            className="shrink-0 text-[#81131B]"
                          />
                        ) : (
                          <ChevronRight
                            size={21}
                            className="shrink-0 text-[#81131B]"
                          />
                        )}

                        <Building2
                          size={22}
                          className="shrink-0 text-[#81131B]"
                        />

                        <span className="min-w-0">
                          <span className="block text-[17px] font-semibold leading-relaxed text-[#292525]">
                            {facultad.nombre}
                          </span>

                          <span className="block text-[14px] text-[#625C56]">
                            {facultad.sigla ? `${facultad.sigla} · ` : ""}
                            {totalFacultad}{" "}
                            {totalFacultad === 1 ? "carrera" : "carreras"}
                            {!facultad.activo && " · Facultad inactiva"}
                          </span>
                        </span>
                      </button>

                      <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                        <button
                          type="button"
                          onClick={() => editarFacultad(facultad)}
                          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg px-3 text-[14px] font-semibold text-[#81131B] hover:bg-[#EAE0D5]"
                        >
                          <Pencil size={17} />
                          Editar
                        </button>

                        <button
                          type="button"
                          onClick={() => cambiarEstado("facultad", facultad)}
                          disabled={cambiandoEstado !== null}
                          className="inline-flex min-h-[44px] items-center rounded-lg px-3 text-[14px] font-semibold text-[#514943] hover:bg-[#EAE0D5] disabled:opacity-50"
                        >
                          {facultad.activo ? "Desactivar" : "Activar"}
                        </button>

                        {facultad.activo && (
                          <button
                            type="button"
                            onClick={() => abrirNuevaCarrera(facultad.id)}
                            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#D5C9BC] px-3 text-[14px] font-semibold text-[#81131B] hover:bg-[#EAE0D5]"
                          >
                            <Plus size={18} />
                            Agregar carrera
                          </button>
                        )}
                      </div>
                    </div>

                    {/* CARRERAS DE LA FACULTAD */}
                    {abierta && (
                      <div
                        id={`facultad-${facultad.id}`}
                        className="overflow-x-auto"
                      >
                        {facultad.carreras.length === 0 ? (
                          <p className="px-7 py-7 text-[15px] text-[#625C56]">
                            No hay carreras registradas en esta facultad.
                          </p>
                        ) : (
                          <table className="w-full min-w-[590px] border-collapse text-left">
                            <thead>
                              <tr className="border-b border-[#E8DFD5] bg-[#FCFAF6] text-[14px] text-[#625C56]">
                                <th
                                  scope="col"
                                  className="px-7 py-4 font-semibold"
                                >
                                  Carrera profesional
                                </th>

                                <th
                                  scope="col"
                                  className="px-5 py-4 font-semibold"
                                >
                                  Estado
                                </th>

                                <th
                                  scope="col"
                                  className="px-7 py-4 text-right font-semibold"
                                >
                                  Acciones
                                </th>
                              </tr>
                            </thead>

                            <tbody>
                              {facultad.carreras.map((carrera) => (
                                <tr
                                  key={carrera.id}
                                  className="border-b border-[#EEE7DE] last:border-b-0 hover:bg-[#F8F4EE]"
                                >
                                  <td className="px-7 py-5 text-[16px] font-medium">
                                    {carrera.nombre}
                                  </td>

                                  <td className="px-5 py-5">
                                    <span
                                      className={`inline-flex items-center gap-2 rounded-md px-3 py-2 text-[14px] font-semibold ${
                                        carrera.activo
                                          ? "bg-[#E6F1E9] text-[#245E3B]"
                                          : "bg-[#EEE9E3] text-[#665F58]"
                                      }`}
                                    >
                                      <span
                                        className={`h-2 w-2 rounded-full ${
                                          carrera.activo
                                            ? "bg-[#348252]"
                                            : "bg-[#918A83]"
                                        }`}
                                      />

                                      {carrera.activo ? "Activa" : "Inactiva"}
                                    </span>
                                  </td>

                                  <td className="px-7 py-4">
                                    <div className="flex justify-end gap-2">
                                      <button
                                        type="button"
                                        onClick={() => editarCarrera(carrera)}
                                        className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#DED4C8] px-3 text-[14px] font-semibold text-[#81131B] hover:bg-[#F1E8DF]"
                                      >
                                        <Pencil size={17} />
                                        Editar
                                      </button>

                                      <button
                                        type="button"
                                        onClick={() =>
                                          cambiarEstado("carrera", carrera)
                                        }
                                        disabled={cambiandoEstado !== null}
                                        className="inline-flex min-h-[44px] items-center rounded-lg border border-[#DED4C8] px-3 text-[14px] font-semibold text-[#514943] hover:bg-[#F1E8DF] disabled:opacity-50"
                                      >
                                        {carrera.activo
                                          ? "Desactivar"
                                          : "Activar"}
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* MODAL FACULTAD */}
      {modal === "facultad" && (
        <Dialogo
          titulo={formFacultad.id ? "Editar facultad" : "Registrar facultad"}
          descripcion="Ingrese los datos institucionales de la facultad."
          onClose={() => !guardando && setModal(null)}
        >
          <form onSubmit={guardarFacultad} className="p-6">
            <div className="mb-5">
              <label htmlFor="nombre-facultad" className={labelClass}>
                Nombre de la facultad *
              </label>

              <input
                id="nombre-facultad"
                required
                autoFocus
                maxLength={180}
                value={formFacultad.nombre}
                onChange={(e) =>
                  setFormFacultad((anterior) => ({
                    ...anterior,
                    nombre: e.target.value,
                  }))
                }
                placeholder="Ingrese el nombre oficial"
                className={inputClass}
              />
            </div>

            <div className="mb-6">
              <label htmlFor="sigla-facultad" className={labelClass}>
                Sigla
              </label>

              <input
                id="sigla-facultad"
                maxLength={20}
                value={formFacultad.sigla}
                onChange={(e) =>
                  setFormFacultad((anterior) => ({
                    ...anterior,
                    sigla: e.target.value,
                  }))
                }
                placeholder="Ej. FIC"
                className={inputClass}
              />
            </div>

            {errorFormulario && (
              <p role="alert" className="mb-5 text-[15px] text-[#953939]">
                {errorFormulario}
              </p>
            )}

            <div className="flex flex-wrap justify-end gap-3 border-t border-[#E5DBD0] pt-5">
              <button
                type="button"
                onClick={() => setModal(null)}
                disabled={guardando}
                className={botonSecundario}
              >
                Cancelar
              </button>

              <button
                type="submit"
                disabled={guardando}
                className={botonPrincipal}
              >
                <Save size={19} />
                {guardando ? "Guardando..." : "Guardar facultad"}
              </button>
            </div>
          </form>
        </Dialogo>
      )}

      {/* MODAL CARRERA */}
      {modal === "carrera" && (
        <Dialogo
          titulo={formCarrera.id ? "Editar carrera" : "Registrar carrera"}
          descripcion="La carrera quedará vinculada a la facultad seleccionada."
          onClose={() => !guardando && setModal(null)}
        >
          <form onSubmit={guardarCarrera} className="p-6">
            <div className="mb-5">
              <label htmlFor="facultad-carrera" className={labelClass}>
                Facultad *
              </label>

              <select
                id="facultad-carrera"
                required
                value={formCarrera.facultad_id}
                onChange={(e) =>
                  setFormCarrera((anterior) => ({
                    ...anterior,
                    facultad_id: e.target.value,
                  }))
                }
                className={inputClass}
              >
                <option value="">Seleccione una facultad</option>

                {facultades
                  .filter((facultad) => facultad.activo)
                  .map((facultad) => (
                    <option key={facultad.id} value={String(facultad.id)}>
                      {facultad.nombre}
                    </option>
                  ))}
              </select>
            </div>

            <div className="mb-6">
              <label htmlFor="nombre-carrera" className={labelClass}>
                Carrera profesional *
              </label>

              <input
                id="nombre-carrera"
                required
                autoFocus
                maxLength={180}
                value={formCarrera.nombre}
                onChange={(e) =>
                  setFormCarrera((anterior) => ({
                    ...anterior,
                    nombre: e.target.value,
                  }))
                }
                placeholder="Ingrese el nombre de la carrera"
                className={inputClass}
              />
            </div>

            {errorFormulario && (
              <p role="alert" className="mb-5 text-[15px] text-[#953939]">
                {errorFormulario}
              </p>
            )}

            <div className="flex flex-wrap justify-end gap-3 border-t border-[#E5DBD0] pt-5">
              <button
                type="button"
                onClick={() => setModal(null)}
                disabled={guardando}
                className={botonSecundario}
              >
                Cancelar
              </button>

              <button
                type="submit"
                disabled={guardando}
                className={botonPrincipal}
              >
                <Save size={19} />

                {guardando ? "Guardando..." : "Guardar carrera"}
              </button>
            </div>
          </form>
        </Dialogo>
      )}
    </main>
  );
}
