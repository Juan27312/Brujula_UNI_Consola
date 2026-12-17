"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import {
  UserRound,
  Mail,
  ShieldCheck,
  GraduationCap,
  Building2,
  RefreshCw,
  AlertCircle,
} from "lucide-react";

export default function MiPerfilPage() {
  const [perfil, setPerfil] = useState(null);
  const [carreras, setCarreras] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  const cargarPerfil = useCallback(async () => {
    setCargando(true);
    setError("");

    try {
      const { data: usuario, error: errorUsuario } =
        await supabase.auth.getUser();

      if (errorUsuario || !usuario?.user) {
        throw new Error("No se encontró una sesión activa.");
      }

      const { data: admin, error: errorAdmin } = await supabase.rpc(
        "brujula_admin_actual",
      );

      if (errorAdmin || !admin) {
        throw new Error("No se pudo consultar el perfil.");
      }

      if (admin.rol !== "admin_general" && admin.rol !== "admin_carrera") {
        throw new Error("No tiene acceso a esta sección.");
      }

      setPerfil({
        id: admin.id,
        nombre: admin.nombre || "Administrador",
        correo: usuario.user.email || "",
        rol: admin.rol,
      });

      if (admin.rol === "admin_general") {
        setCarreras([]);
        return;
      }

      const { data: asignaciones, error: errorAsignaciones } = await supabase
        .from("admin_carreras")
        .select("carrera_id")
        .eq("admin_id", admin.id);

      if (errorAsignaciones) {
        throw new Error("No se pudieron consultar las carreras asignadas.");
      }

      const ids = (asignaciones ?? []).map((item) => item.carrera_id);

      if (ids.length === 0) {
        setCarreras([]);
        return;
      }

      const { data: listaCarreras, error: errorCarreras } = await supabase
        .from("carreras")
        .select("id,nombre,facultad_id")
        .in("id", ids)
        .order("nombre");

      if (errorCarreras) {
        throw new Error("No se pudieron consultar las carreras.");
      }

      const { data: facultades, error: errorFacultades } = await supabase
        .from("facultades")
        .select("id,nombre");

      if (errorFacultades) {
        throw new Error("No se pudieron consultar las facultades.");
      }

      const lista = (listaCarreras ?? []).map((carrera) => {
        const facultad = (facultades ?? []).find(
          (item) => String(item.id) === String(carrera.facultad_id),
        );

        return {
          id: carrera.id,
          nombre: carrera.nombre,
          facultad: facultad?.nombre || "",
        };
      });

      setCarreras(lista);
    } catch (err) {
      console.error("Error al consultar perfil:", err);
      setError(err?.message || "No se pudo cargar la información.");
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargarPerfil();
  }, [cargarPerfil]);

  const esGeneral = perfil?.rol === "admin_general";

  const nombreRol = esGeneral
    ? "Administrador general"
    : "Administrador por carrera";

  return (
    <main className="min-h-full bg-[#F7F4EC] px-5 py-8 text-[#292525] md:px-8 lg:px-10">
      <div className="mx-auto w-full max-w-[1000px]">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-2 text-[13px] font-bold tracking-[0.06em] text-[#81131B]">
              MI CUENTA
            </p>

            <h1 className="text-[30px] font-bold">Mi perfil</h1>

            <p className="mt-2 text-[16px] text-[#625C56]">
              Consulta tu información y las funciones asignadas.
            </p>
          </div>

          <button
            type="button"
            onClick={cargarPerfil}
            disabled={cargando}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-lg border border-[#D7CABC] bg-[#FCFAF6] px-4 text-[15px] font-semibold text-[#514943] hover:bg-[#EFE7DC] disabled:opacity-50"
          >
            <RefreshCw size={19} className={cargando ? "animate-spin" : ""} />
            Actualizar
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-3 rounded-xl border border-[#E4C1C1] bg-[#FBEEEE] p-4 text-[15px] text-[#943B3B]"
          >
            <AlertCircle size={21} className="shrink-0" />
            {error}
          </div>
        )}

        {cargando ? (
          <div className="rounded-xl border border-[#E2D8CC] bg-[#FCFAF6] p-12 text-center text-[#625C56]">
            Cargando perfil...
          </div>
        ) : perfil ? (
          <div className="space-y-5">
            <section className="overflow-hidden rounded-xl border border-[#E2D8CC] bg-[#FCFAF6]">
              <div className="flex flex-wrap items-center gap-5 border-b border-[#E8DFD4] p-6 md:p-8">
                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-[#F0E8DF] text-[#81131B]">
                  <UserRound size={39} strokeWidth={1.6} />
                </div>

                <div className="min-w-0">
                  <h2 className="text-[25px] font-bold">{perfil.nombre}</h2>

                  <div className="mt-2 inline-flex items-center gap-2 rounded-lg bg-[#F0E8DF] px-3 py-2 text-[14px] font-semibold text-[#81131B]">
                    <ShieldCheck size={17} />
                    {nombreRol}
                  </div>
                </div>
              </div>

              <div className="grid gap-6 p-6 md:grid-cols-2 md:p-8">
                <div>
                  <p className="mb-2 text-[14px] font-semibold text-[#625C56]">
                    Nombre completo
                  </p>
                  <div className="flex items-center gap-3 text-[16px]">
                    <UserRound size={20} className="text-[#81131B]" />
                    {perfil.nombre}
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-[14px] font-semibold text-[#625C56]">
                    Correo electrónico
                  </p>
                  <div className="flex min-w-0 items-center gap-3 text-[16px]">
                    <Mail size={20} className="shrink-0 text-[#81131B]" />
                    <span className="break-all">
                      {perfil.correo || "No disponible"}
                    </span>
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-[14px] font-semibold text-[#625C56]">
                    Tipo de administrador
                  </p>
                  <div className="flex items-center gap-3 text-[16px]">
                    <ShieldCheck size={20} className="text-[#81131B]" />
                    {nombreRol}
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-[14px] font-semibold text-[#625C56]">
                    Ámbito de gestión
                  </p>
                  <div className="flex items-center gap-3 text-[16px]">
                    <Building2 size={20} className="text-[#81131B]" />
                    {esGeneral
                      ? "Institucional"
                      : `${carreras.length} ${
                          carreras.length === 1
                            ? "carrera asignada"
                            : "carreras asignadas"
                        }`}
                  </div>
                </div>
              </div>
            </section>

            <section className="rounded-xl border border-[#E2D8CC] bg-[#FCFAF6] p-6 md:p-8">
              <div className="mb-5 flex items-center gap-3">
                {esGeneral ? (
                  <Building2 size={24} className="text-[#81131B]" />
                ) : (
                  <GraduationCap size={24} className="text-[#81131B]" />
                )}

                <h2 className="text-[21px] font-semibold">
                  {esGeneral ? "Ámbito institucional" : "Carreras asignadas"}
                </h2>
              </div>

              {esGeneral ? (
                <p className="text-[16px] leading-relaxed text-[#514943]">
                  Cuenta con funciones de administración general de Brújula UNI.
                </p>
              ) : carreras.length === 0 ? (
                <p className="text-[15px] text-[#625C56]">
                  No tiene carreras asignadas. Consulte con el administrador
                  general.
                </p>
              ) : (
                <div className="space-y-3">
                  {carreras.map((carrera) => (
                    <div
                      key={carrera.id}
                      className="flex items-start gap-3 rounded-lg border border-[#E4D9CD] bg-white px-4 py-4"
                    >
                      <GraduationCap
                        size={22}
                        className="mt-0.5 shrink-0 text-[#81131B]"
                      />

                      <div>
                        <p className="text-[16px] font-semibold">
                          {carrera.nombre}
                        </p>

                        {carrera.facultad && (
                          <p className="mt-1 text-[14px] text-[#625C56]">
                            {carrera.facultad}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        ) : null}
      </div>
    </main>
  );
}
