
"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  useRouter,
  useSearchParams,
} from "next/navigation";

import { supabase } from "@/lib/supabaseClient";

import {
  ArrowLeft,
  UserRound,
  GraduationCap,
  LockKeyhole,
  Save,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  Info,
} from "lucide-react";

const FORM_INICIAL = {
  correo: "",
  password: "",
  nombres: "",
  apellidos: "",
  facultad_id: "",
  carrera_id: "",
};

const normalizar = (valor) =>
  String(valor ?? "")
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("es");

const inputClass =
  "mt-2 min-h-[48px] w-full rounded-lg border " +
  "border-[#D7CABC] bg-[#FFFEFB] px-4 " +
  "text-[16px] text-[#292525] outline-none " +
  "focus:border-[#81131B] " +
  "focus:ring-2 focus:ring-[#81131B]/15 " +
  "disabled:cursor-not-allowed disabled:opacity-50";

const labelClass =
  "block text-[15px] font-semibold text-[#514943]";

function Seccion({ numero, icono: Icono, titulo, children }) {
  return (
    <section className="rounded-xl border border-[#E4D9CD] bg-[#FCFAF6] p-5 md:p-7">
      <div className="mb-6 flex items-center gap-3 border-b border-[#E8DFD4] pb-5">
        <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#F1E6DC] text-[#81131B]">
          <Icono size={22} aria-hidden="true" />
        </div>

        <div>
          <p className="text-[12px] font-bold tracking-wider text-[#81131B]">
            SECCIÓN {numero}
          </p>
          <h2 className="text-[19px] font-semibold text-[#292525]">
            {titulo}
          </h2>
        </div>
      </div>

      {children}
    </section>
  );
}

function Aviso({ mensaje }) {
  if (!mensaje) return null;

  return (
    <div
      role={mensaje.tipo === "error" ? "alert" : "status"}
      className={`mb-6 flex items-start gap-3 rounded-xl border px-5 py-4 text-[15px] ${
        mensaje.tipo === "exito"
          ? "border-[#BED9C7] bg-[#EDF7F0] text-[#275D3D]"
          : mensaje.tipo === "aviso"
            ? "border-[#E4D5B0] bg-[#FBF5E7] text-[#78602B]"
            : "border-[#E4C0C0] bg-[#FBEEEE] text-[#953939]"
      }`}
    >
      {mensaje.tipo === "exito" ? (
        <CheckCircle2
          size={22}
          className="shrink-0"
          aria-hidden="true"
        />
      ) : (
        <AlertCircle
          size={22}
          className="shrink-0"
          aria-hidden="true"
        />
      )}

      <p className="leading-relaxed">{mensaje.texto}</p>
    </div>
  );
}

export default function EditarCuenta() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const id = searchParams.get("id");

  const [form, setForm] = useState(FORM_INICIAL);
  const [facultades, setFacultades] = useState([]);
  const [carreras, setCarreras] = useState([]);

  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [mostrarPassword, setMostrarPassword] =
    useState(false);

  const [mensaje, setMensaje] = useState(null);
  const [datosOriginales, setDatosOriginales] =
    useState(null);

  const [habilitada, setHabilitada] = useState(false);

  const solicitar = useCallback(async (datos) => {
    const { data: sesion, error: errorSesion } =
      await supabase.auth.getSession();

    const token = sesion.session?.access_token;

    if (errorSesion || !token) {
      throw new Error(
        "Su sesión ha finalizado. Inicie sesión nuevamente.",
      );
    }

    const { data, error } =
      await supabase.functions.invoke(
        "brujula-editar-estudiante",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: datos,
        },
      );

    if (error) {
      let texto = "No fue posible completar la operación.";

      try {
        if (error.context) {
          const detalle = await error.context.json();
          if (typeof detalle?.mensaje === "string") {
            texto = detalle.mensaje;
          }
        }
      } catch {
        // Mantener el mensaje general.
      }

      throw new Error(texto);
    }

    if (!data?.ok) {
      throw new Error(
        data?.mensaje || "No fue posible completar la operación.",
      );
    }

    return data;
  }, []);

  const cargarDatos = useCallback(async () => {
    setCargando(true);
    setMensaje(null);

    if (!id || !/^\d+$/.test(id)) {
      setMensaje({
        tipo: "error",
        texto: "No se identificó la cuenta del estudiante.",
      });
      setCargando(false);
      return;
    }

    try {
      const [
        resultadoFacultades,
        resultadoCarreras,
        resultadoEstudiante,
      ] = await Promise.all([
        supabase
          .from("facultades")
          .select("id,nombre,sigla,activo")
          .order("nombre"),

        supabase
          .from("carreras")
          .select("id,nombre,facultad_id,activo")
          .order("nombre"),

        solicitar({
          accion: "consultar",
          auth_id: Number(id),
        }),
      ]);

      if (
        resultadoFacultades.error ||
        resultadoCarreras.error
      ) {
        throw new Error(
          "No fue posible consultar las facultades y carreras.",
        );
      }

      const listaFacultades =
        resultadoFacultades.data ?? [];

      const listaCarreras =
        resultadoCarreras.data ?? [];

      const estudiante =
        resultadoEstudiante.estudiante;

      if (!estudiante) {
        throw new Error("No se encontró al estudiante.");
      }

      setFacultades(listaFacultades);
      setCarreras(listaCarreras);

      let carreraEncontrada = listaCarreras.find(
        (carrera) =>
          String(carrera.id) ===
          String(estudiante.carrera_id),
      );

      if (!carreraEncontrada && estudiante.carrera) {
        const coincidencias = listaCarreras.filter(
          (carrera) =>
            normalizar(carrera.nombre) ===
            normalizar(estudiante.carrera),
        );

        if (coincidencias.length === 1) {
          carreraEncontrada = coincidencias[0];
        } else if (coincidencias.length > 1) {
          const facultadAntigua =
            listaFacultades.find(
              (facultad) =>
                normalizar(facultad.nombre) ===
                  normalizar(estudiante.facultad) ||
                normalizar(facultad.sigla) ===
                  normalizar(estudiante.facultad),
            );

          if (facultadAntigua) {
            carreraEncontrada = coincidencias.find(
              (carrera) =>
                String(carrera.facultad_id) ===
                String(facultadAntigua.id),
            );
          }
        }
      }

      const facultadEncontrada =
        carreraEncontrada
          ? listaFacultades.find(
              (facultad) =>
                String(facultad.id) ===
                String(carreraEncontrada.facultad_id),
            )
          : null;

      setForm({
        correo: estudiante.correo ?? "",
        password: "",
        nombres: estudiante.nombres ?? "",
        apellidos: estudiante.apellidos ?? "",
        facultad_id: facultadEncontrada
          ? String(facultadEncontrada.id)
          : "",
        carrera_id: carreraEncontrada
          ? String(carreraEncontrada.id)
          : "",
      });

      setHabilitada(Boolean(estudiante.habilitada));

      setDatosOriginales({
        correo: estudiante.correo ?? "",
        carrera_id: estudiante.carrera_id,
      });

      if (!carreraEncontrada) {
        setMensaje({
          tipo: "aviso",
          texto:
            "Este estudiante todavía no tiene una carrera asignada. " +
            "Seleccione su facultad y carrera antes de guardar.",
        });
      } else if (!estudiante.habilitada) {
        setMensaje({
          tipo: "aviso",
          texto:
            "Esta cuenta está pendiente de habilitación. " +
            "Puede actualizar los datos personales y académicos.",
        });
      }
    } catch (error) {
      console.error("Consultar estudiante:", error);

      setDatosOriginales(null);
      setMensaje({
        tipo: "error",
        texto:
          error.message ||
          "No fue posible mostrar los datos del estudiante.",
      });
    } finally {
      setCargando(false);
    }
  }, [id, solicitar]);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  const facultadSeleccionada = useMemo(
    () =>
      facultades.find(
        (facultad) =>
          String(facultad.id) ===
          String(form.facultad_id),
      ),
    [facultades, form.facultad_id],
  );

  const carrerasDisponibles = useMemo(() => {
    if (!form.facultad_id) return [];

    return carreras.filter(
      (carrera) =>
        String(carrera.facultad_id) ===
          String(form.facultad_id) &&
        (
          carrera.activo ||
          String(carrera.id) === form.carrera_id
        ),
    );
  }, [
    carreras,
    form.facultad_id,
    form.carrera_id,
  ]);

  const carreraSeleccionada = useMemo(
    () =>
      carreras.find(
        (carrera) =>
          String(carrera.id) ===
          String(form.carrera_id),
      ),
    [carreras, form.carrera_id],
  );

  const actualizarCampo = (campo, valor) => {
    setForm((anterior) => ({
      ...anterior,
      [campo]: valor,
    }));

    if (mensaje?.tipo === "error") {
      setMensaje(null);
    }
  };

  const cambiarFacultad = (valor) => {
    setForm((anterior) => ({
      ...anterior,
      facultad_id: valor,
      carrera_id: "",
    }));

    setMensaje(null);
  };

  const guardarCambios = async (evento) => {
    evento.preventDefault();

    if (guardando || !datosOriginales) return;

    setMensaje(null);

    const nombres = form.nombres.trim();
    const apellidos = form.apellidos.trim();
    const correo = form.correo.trim().toLowerCase();

    if (!nombres || !apellidos || !correo) {
      setMensaje({
        tipo: "error",
        texto: "Complete los campos obligatorios.",
      });
      return;
    }

    if (
      !facultadSeleccionada ||
      !carreraSeleccionada ||
      String(carreraSeleccionada.facultad_id) !==
        String(form.facultad_id)
    ) {
      setMensaje({
        tipo: "error",
        texto:
          "Seleccione una facultad y una carrera válidas.",
      });
      return;
    }

    if (
      !facultadSeleccionada.activo ||
      !carreraSeleccionada.activo
    ) {
      setMensaje({
        tipo: "error",
        texto:
          "La facultad y carrera seleccionadas deben estar disponibles.",
      });
      return;
    }

    if (
      form.password &&
      (form.password.length < 8 ||
        form.password.length > 72)
    ) {
      setMensaje({
        tipo: "error",
        texto:
          "La nueva contraseña debe tener entre 8 y 72 caracteres.",
      });
      return;
    }

    setGuardando(true);

    try {
      await solicitar({
        accion: "editar",
        auth_id: Number(id),
        nombres,
        apellidos,
        correo,
        password: habilitada ? form.password : "",
        carrera_id: Number(form.carrera_id),
      });

      setDatosOriginales({
        correo,
        carrera_id: Number(form.carrera_id),
      });

      setForm((anterior) => ({
        ...anterior,
        correo,
        password: "",
      }));

      setMostrarPassword(false);

      setMensaje({
        tipo: "exito",
        texto: "Los cambios se guardaron correctamente.",
      });
    } catch (error) {
      console.error("Actualizar estudiante:", error);

      setMensaje({
        tipo: "error",
        texto:
          error.message ||
          "No fue posible guardar los cambios.",
      });
    } finally {
      setGuardando(false);
    }
  };

  return (
    <main className="min-h-full bg-[#F7F4EC] px-5 py-8 text-[#292525] md:px-8 lg:px-10">
      <div className="mx-auto w-full max-w-[850px]">

        <button
          type="button"
          onClick={() => router.push("/cuenta")}
          className="mb-7 inline-flex min-h-[44px] items-center gap-2 rounded-lg px-2 text-[15px] font-semibold text-[#625C56] hover:text-[#81131B]"
        >
          <ArrowLeft size={20} />
          Volver a Gestión de cuentas
        </button>

        <div className="mb-7">
          <p className="mb-2 text-[13px] font-bold tracking-[0.06em] text-[#81131B]">
            ADMINISTRACIÓN / ESTUDIANTES
          </p>

          <h1 className="text-[30px] font-bold tracking-tight">
            Editar cuenta de estudiante
          </h1>

          <p className="mt-2 text-[16px] text-[#625C56]">
            Actualice los datos personales, académicos
            y de acceso del estudiante.
          </p>
        </div>

        <Aviso mensaje={mensaje} />

        {cargando ? (
          <div
            role="status"
            className="rounded-xl border border-[#E4D9CD] bg-[#FCFAF6] px-6 py-16 text-center text-[#625C56]"
          >
            Cargando datos del estudiante...
          </div>
        ) : !datosOriginales ? (
          <div className="rounded-xl border border-[#E4D9CD] bg-[#FCFAF6] px-6 py-8 text-[16px] text-[#625C56]">
            No es posible editar esta cuenta.
          </div>
        ) : (
          <form
            onSubmit={guardarCambios}
            className="space-y-5"
          >
            <Seccion
              numero="01"
              icono={UserRound}
              titulo="Datos personales"
            >
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="nombres"
                    className={labelClass}
                  >
                    Nombres *
                  </label>

                  <input
                    id="nombres"
                    required
                    maxLength={150}
                    value={form.nombres}
                    onChange={(e) =>
                      actualizarCampo(
                        "nombres",
                        e.target.value,
                      )
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label
                    htmlFor="apellidos"
                    className={labelClass}
                  >
                    Apellidos *
                  </label>

                  <input
                    id="apellidos"
                    required
                    maxLength={150}
                    value={form.apellidos}
                    onChange={(e) =>
                      actualizarCampo(
                        "apellidos",
                        e.target.value,
                      )
                    }
                    className={inputClass}
                  />
                </div>
              </div>
            </Seccion>

            <Seccion
              numero="02"
              icono={GraduationCap}
              titulo="Información académica"
            >
              <div className="space-y-5">
                <div>
                  <label
                    htmlFor="facultad"
                    className={labelClass}
                  >
                    Facultad *
                  </label>

                  <select
                    id="facultad"
                    required
                    value={form.facultad_id}
                    onChange={(e) =>
                      cambiarFacultad(e.target.value)
                    }
                    className={inputClass}
                  >
                    <option value="">
                      Seleccione una facultad
                    </option>

                    {facultades
                      .filter(
                        (facultad) =>
                          facultad.activo ||
                          String(facultad.id) ===
                            form.facultad_id,
                      )
                      .map((facultad) => (
                        <option
                          key={facultad.id}
                          value={String(facultad.id)}
                        >
                          {facultad.nombre}
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="carrera"
                    className={labelClass}
                  >
                    Carrera profesional *
                  </label>

                  <select
                    id="carrera"
                    required
                    value={form.carrera_id}
                    disabled={!form.facultad_id}
                    onChange={(e) =>
                      actualizarCampo(
                        "carrera_id",
                        e.target.value,
                      )
                    }
                    className={inputClass}
                  >
                    <option value="">
                      Seleccione una carrera
                    </option>

                    {carrerasDisponibles.map(
                      (carrera) => (
                        <option
                          key={carrera.id}
                          value={String(carrera.id)}
                        >
                          {carrera.nombre}
                        </option>
                      ),
                    )}
                  </select>

                  <p className="mt-2 text-[14px] text-[#625C56]">
                    La carrera seleccionada determinará
                    la vinculación académica del estudiante.
                  </p>
                </div>
              </div>
            </Seccion>

            <Seccion
              numero="03"
              icono={LockKeyhole}
              titulo="Datos de acceso"
            >
              <div className="space-y-5">
                <div>
                  <label
                    htmlFor="correo"
                    className={labelClass}
                  >
                    Correo electrónico *
                  </label>

                  <input
                    id="correo"
                    type="email"
                    autoComplete="off"
                    required
                    maxLength={254}
                    disabled={!habilitada}
                    value={form.correo}
                    onChange={(e) =>
                      actualizarCampo(
                        "correo",
                        e.target.value,
                      )
                    }
                    className={inputClass}
                  />
                </div>

                {habilitada ? (
                  <div>
                    <label
                      htmlFor="password"
                      className={labelClass}
                    >
                      Nueva contraseña
                    </label>

                    <div className="relative">
                      <input
                        id="password"
                        type={
                          mostrarPassword
                            ? "text"
                            : "password"
                        }
                        autoComplete="new-password"
                        minLength={8}
                        maxLength={72}
                        value={form.password}
                        onChange={(e) =>
                          actualizarCampo(
                            "password",
                            e.target.value,
                          )
                        }
                        placeholder="Dejar vacío para conservar la actual"
                        className={`${inputClass} pr-14`}
                      />

                      <button
                        type="button"
                        onClick={() =>
                          setMostrarPassword(
                            (anterior) => !anterior,
                          )
                        }
                        className="absolute right-2 top-[10px] flex h-[48px] w-[44px] items-center justify-center rounded-lg text-[#625C56] hover:bg-[#F1E9E0]"
                        aria-label={
                          mostrarPassword
                            ? "Ocultar contraseña"
                            : "Mostrar contraseña"
                        }
                      >
                        {mostrarPassword ? (
                          <EyeOff size={20} />
                        ) : (
                          <Eye size={20} />
                        )}
                      </button>
                    </div>

                    <p className="mt-2 text-[14px] text-[#625C56]">
                      Este campo es opcional. Si no se modifica,
                      el estudiante conservará su contraseña actual.
                    </p>
                  </div>
                ) : (
                  <div className="flex items-start gap-3 rounded-lg border border-[#E4D5B0] bg-[#FBF5E7] p-4 text-[14px] text-[#78602B]">
                    <Info
                      size={20}
                      className="shrink-0"
                    />
                    <p>
                      Esta cuenta está pendiente de habilitación.
                      Por el momento, puede actualizar los datos
                      personales y académicos.
                    </p>
                  </div>
                )}
              </div>
            </Seccion>

            <div className="flex flex-wrap justify-end gap-3 pb-8 pt-2">
              <button
                type="button"
                disabled={guardando}
                onClick={() => router.push("/cuenta")}
                className="inline-flex min-h-[48px] items-center justify-center rounded-lg border border-[#D7CABC] px-5 text-[15px] font-semibold text-[#514943] hover:bg-[#EEE6DC] disabled:opacity-50"
              >
                Cancelar
              </button>

              <button
                type="submit"
                disabled={guardando}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-[#81131B] px-6 text-[15px] font-semibold text-white hover:bg-[#610D14] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Save size={19} />
                {guardando
                  ? "Guardando cambios..."
                  : "Guardar cambios"}
              </button>
            </div>
          </form>
        )}
      </div>
    </main>
  );
}
