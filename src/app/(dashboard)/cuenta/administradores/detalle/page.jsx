
"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import Link from "next/link";

import {
  useRouter,
  useSearchParams,
} from "next/navigation";

import { supabase } from "@/lib/supabaseClient";

import {
  ArrowLeft,
  UserRound,
  GraduationCap,
  History,
  Pencil,
  Trash2,
  UserCheck,
  CalendarDays,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Eye,
  EyeOff,
  X,
  Save,
  RefreshCw,
  Info,
  LogOut,
} from "lucide-react";

const control =
  "min-h-[52px] w-full rounded-lg border border-[#E9E3D6] " +
  "bg-white px-4 text-[15px] text-[#262525] outline-none " +
  "focus:border-[#7D1914] focus:ring-2 focus:ring-[#7D1914]/10 " +
  "disabled:cursor-not-allowed disabled:opacity-50";

const boton =
  "inline-flex min-h-[45px] items-center justify-center gap-2 " +
  "rounded-lg px-4 text-[14px] font-semibold transition " +
  "disabled:cursor-not-allowed disabled:opacity-50";

const principal =
  `${boton} bg-[#7D1914] text-white hover:bg-[#60110E]`;

const secundario =
  `${boton} border border-[#E9E3D6] bg-white ` +
  "text-[#514943] hover:border-[#7D1914] hover:text-[#7D1914]";

const peligro =
  `${boton} border border-[#DDBAB8] bg-white ` +
  "text-[#943B3B] hover:bg-[#FBEEEE]";

const tarjeta =
  "overflow-hidden rounded-xl border border-[#E9E3D6] bg-[#FCFAF6]";

function fecha(valor) {
  if (!valor) return "—";

  const dato = new Date(valor);

  if (Number.isNaN(dato.getTime())) return "—";

  return new Intl.DateTimeFormat("es-PE", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "America/Lima",
  }).format(dato);
}

function estadoCuenta(admin) {
  if (!admin) return "";

  if (admin.eliminacion_en_proceso) {
    return "Eliminación pendiente";
  }

  if (admin.edicion_en_proceso) {
    return "Actualización pendiente";
  }

  if (!(admin.tiene_acceso ?? admin.auth_uid)) {
    return "Acceso pendiente";
  }

  return admin.carrera_id != null ||
    admin.carrera_ids?.length > 0
    ? "En gestión"
    : "Disponible";
}

function mensajeSeguro(texto, status) {
  if (status === 401 || status === 403) {
    return "No tiene autorización para realizar esta operación.";
  }

  const mensaje = String(texto ?? "").trim();

  // La Edge Function devuelve mensajes de negocio.
  // No se presentan respuestas técnicas desconocidas.

  const patrones = [
    /^No se pudo /i,
    /^No se encontró /i,
    /^No tiene autorización/i,
    /^No existe una eliminación pendiente/i,
    /^Esta cuenta /i,
    /^La cuenta /i,
    /^El correo /i,
    /^Este correo /i,
    /^La carrera /i,
    /^El administrador /i,
    /^La eliminación /i,
    /^La actualización /i,
    /^La contraseña /i,
    /^Selecciona /i,
    /^Seleccione /i,
    /^Revisa los datos/i,
    /^Primero debe /i,
    /^Debe /i,
    /^Debes /i,
    /^Puede continuar /i,
    /^Su sesión /i,
  ];

  if (
    mensaje.length <= 350 &&
    !/sqlstate|postgres|violates|stack trace|auth_uid|constraint|relation public/i.test(mensaje) &&
    patrones.some(p => p.test(mensaje))
  ) {
    return mensaje;
  }

  return "No se pudo completar la operación. Actualice la información e inténtelo nuevamente.";
}

async function solicitar(body) {
  const { data: sesion, error: errorSesion } =
    await supabase.auth.getSession();

  const token = sesion.session?.access_token;

  if (errorSesion || !token) {
    throw new Error(
      "Su sesión ha finalizado. Inicie sesión nuevamente."
    );
  }

  const { data, error } =
    await supabase.functions.invoke(
      "brujula-administradores",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body,
      }
    );

  if (error) {
    let mensaje = "";

    try {
      const respuesta = await error.context?.json();
      mensaje = respuesta?.mensaje ?? "";
    } catch {
      // Mantener el mensaje general.
    }

    throw new Error(
      mensajeSeguro(
        mensaje,
        error.context?.status
      )
    );
  }

  if (!data?.ok) {
    throw new Error(mensajeSeguro(data?.mensaje));
  }

  return data;
}

function Aviso({ mensaje, cerrar }) {
  if (!mensaje) return null;

  const exito = mensaje.tipo === "exito";
  const advertencia = mensaje.tipo === "aviso";

  return (
    <div
      role={exito ? "status" : "alert"}
      className={`mb-5 flex items-start gap-3 rounded-lg border p-4 text-[14px] ${
        exito
          ? "border-[#BCD8C5] bg-[#EDF7F0] text-[#285D3E]"
          : advertencia
            ? "border-[#E4D5B0] bg-[#FBF5E7] text-[#78602B]"
            : "border-[#E4C1C1] bg-[#FBEEEE] text-[#943B3B]"
      }`}
    >
      {exito ? (
        <CheckCircle2 size={20} className="shrink-0" />
      ) : (
        <AlertCircle size={20} className="shrink-0" />
      )}

      <p className="flex-1 leading-relaxed">
        {mensaje.texto}
      </p>

      {cerrar && (
        <button
          type="button"
          aria-label="Cerrar mensaje"
          onClick={cerrar}
        >
          <X size={18} />
        </button>
      )}
    </div>
  );
}

function EncabezadoSeccion({
  icono: Icono,
  titulo,
  accion,
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E9E3D6] px-5 py-5 md:px-6">
      <div className="flex items-center gap-3">
        <Icono
          size={22}
          className="text-[#7D1914]"
        />

        <h2 className="text-[19px] font-semibold">
          {titulo}
        </h2>
      </div>

      {accion}
    </div>
  );
}

function Campo({
  id,
  etiqueta,
  className = "",
  ...props
}) {
  return (
    <div className="relative">
      <input
        {...props}
        id={id}
        placeholder=" "
        className={`${control} peer ${className}`}
      />

      <label
        htmlFor={id}
        className="pointer-events-none absolute -top-2.5 left-3 bg-white px-1 text-[12px] font-medium text-[#716C65] transition-all peer-placeholder-shown:top-4 peer-placeholder-shown:text-[15px] peer-focus:-top-2.5 peer-focus:text-[12px] peer-focus:text-[#7D1914]"
      >
        {etiqueta}
      </label>
    </div>
  );
}

function Modal({
  titulo,
  cerrar,
  guardando,
  children,
}) {
  const referencia = useRef(null);
  const ocupadoRef = useRef(guardando);
  const cerrarRef = useRef(cerrar);

  ocupadoRef.current = guardando;
  cerrarRef.current = cerrar;

  useEffect(() => {
    const anterior = document.activeElement;
    const overflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";
    referencia.current?.focus();

    function teclado(e) {
      if (
        e.key === "Escape" &&
        !ocupadoRef.current
      ) {
        cerrarRef.current();
      }

      if (e.key !== "Tab") return;

      const elementos = Array.from(
        referencia.current?.querySelectorAll(
          "button:not([disabled]), input:not([disabled]), select:not([disabled]), a[href]"
        ) ?? []
      );

      if (!elementos.length) {
        e.preventDefault();
        return;
      }

      const primero = elementos[0];
      const ultimo = elementos[elementos.length - 1];

      if (
        e.shiftKey &&
        (
          document.activeElement === primero ||
          document.activeElement === referencia.current
        )
      ) {
        e.preventDefault();
        ultimo.focus();
      } else if (
        !e.shiftKey &&
        (
          document.activeElement === ultimo ||
          document.activeElement === referencia.current
        )
      ) {
        e.preventDefault();
        primero.focus();
      }
    }

    document.addEventListener("keydown", teclado);

    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", teclado);
      anterior?.focus();
    };
  }, []);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-[#201A19]/60 p-4">
      <section
        ref={referencia}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="detalle-modal-titulo"
        className="my-auto w-full max-w-[620px] overflow-hidden rounded-2xl bg-white shadow-2xl outline-none"
      >
        <div className="flex items-center justify-between gap-3 border-b border-[#E9E3D6] px-6 py-5">
          <h2
            id="detalle-modal-titulo"
            className="text-[22px] font-bold"
          >
            {titulo}
          </h2>

          <button
            type="button"
            aria-label="Cerrar"
            disabled={guardando}
            onClick={cerrar}
            className="rounded-lg p-2 text-[#716C65] hover:bg-[#F3EDE0]"
          >
            <X size={22} />
          </button>
        </div>

        {children}
      </section>
    </div>
  );
}

function DetalleAdministrador() {
  const router = useRouter();
  const params = useSearchParams();
  const id = params.get("id");

  const [admin, setAdmin] = useState(null);
  const [historial, setHistorial] = useState([]);
  const [carreras, setCarreras] = useState([]);
  const [disponibles, setDisponibles] = useState([]);

  const [validacion, setValidacion] = useState(null);

  const [errorHistorial, setErrorHistorial] = useState("");
  const [mensaje, setMensaje] = useState(null);

  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);

  const [modal, setModal] = useState(null);
  const [errorModal, setErrorModal] = useState("");

  const [nombre, setNombre] = useState("");
  const [correo, setCorreo] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [carreraSeleccionada, setCarreraSeleccionada] = useState("");

  const [confirmacion, setConfirmacion] = useState(false);

  const solicitudRef = useRef(0);
  const operacionRef = useRef(false);

  const cargar = useCallback(async () => {
    const solicitud = ++solicitudRef.current;

    setCargando(true);
    setAdmin(null);
    setValidacion(null);
    setErrorHistorial("");
    setHistorial([]);
    setDisponibles([]);

    try {
      if (
        !id ||
        !/^[1-9]\d*$/.test(id) ||
        !Number.isSafeInteger(Number(id))
      ) {
        throw new Error(
          "No se identificó la cuenta administrativa."
        );
      }

      const { data: perfil, error } =
        await supabase.rpc("brujula_admin_actual");

      if (error || perfil?.rol !== "admin_general") {
        throw new Error(
          "No tiene autorización para consultar esta cuenta."
        );
      }

      const datos = await solicitar({
        accion: "listar",
      });

      if (solicitud !== solicitudRef.current) return false;

      const administradores =
        datos.administradores ?? [];

      const encontrado = administradores.find(
        a =>
          String(a.id) === id &&
          a.rol === "admin_carrera"
      );

      if (!encontrado) {
        throw new Error(
          "No se encontró al administrador."
        );
      }

      const catalogo = datos.carreras ?? [];

      const ocupadas = new Set(
        administradores
          .filter(a => a.rol === "admin_carrera")
          .flatMap(a => (a.carrera_ids ?? []).map(String))
      );

      const facultadesActivas = new Set(
        (datos.facultades ?? [])
          .filter(f => f.activo)
          .map(f => String(f.id))
      );

      setAdmin(encontrado);
      setCarreras(catalogo);

      setDisponibles(
        catalogo.filter(
          c =>
            c.activo &&
            facultadesActivas.has(String(c.facultad_id)) &&
            !ocupadas.has(String(c.id))
        )
      );

      const [resultadoHistorial, resultadoValidacion] =
        await Promise.allSettled([
          solicitar({
            accion: "historial",
            admin_id: Number(id),
          }),

          solicitar({
            accion: "validar_eliminacion",
            admin_id: Number(id),
          }),
        ]);

      if (solicitud !== solicitudRef.current) return false;

      if (resultadoHistorial.status === "fulfilled") {
        setHistorial(
          resultadoHistorial.value.historial ?? []
        );
      } else {
        setErrorHistorial(
          "No se pudo consultar el historial de gestiones."
        );
      }

      if (resultadoValidacion.status === "fulfilled") {
        setValidacion(resultadoValidacion.value);
      }

      return true;

    } catch (error) {
      if (solicitud === solicitudRef.current) {
        setAdmin(null);

        setMensaje({
          tipo: "error",
          texto: error.message ||
            "No se pudo consultar la cuenta.",
        });
      }

      return false;
    } finally {
      if (solicitud === solicitudRef.current) {
        setCargando(false);
      }
    }
  }, [id]);

  useEffect(() => {
    cargar();

    return () => {
      solicitudRef.current++;
    };
  }, [cargar]);

  const estado = estadoCuenta(admin);

  const carreraActualId =
    admin?.carrera_id ??
    admin?.carrera_ids?.[0] ??
    null;

  const carreraActual = carreras.find(
    c => String(c.id) === String(carreraActualId)
  );

  const gestionActual = historial.find(
    h => h.fecha_fin === null
  );

  const pendienteEdicion =
    Boolean(admin?.edicion_en_proceso);

  const pendienteEliminacion =
    Boolean(admin?.eliminacion_en_proceso);

  const bloqueado =
    pendienteEdicion ||
    pendienteEliminacion;

  const puedeEliminar =
    carreraActualId === null &&
    !bloqueado &&
    validacion?.cumple_validacion_previa === true;

  function abrirModal(tipo) {
    if (guardando || cargando || !admin) return;

    setErrorModal("");
    setConfirmacion(false);
    setPassword("");
    setVisible(false);
    setCarreraSeleccionada("");

    if (tipo === "editar") {
      setNombre(admin.nombre ?? "");
      setCorreo(admin.correo ?? "");
    }

    setModal(tipo);
  }

  function cerrarModal() {
    if (operacionRef.current) return;

    setModal(null);
    setPassword("");
    setVisible(false);
    setErrorModal("");
    setConfirmacion(false);
  }

  async function ejecutar(body, textoExito, eliminar = false) {
    if (operacionRef.current) return;

    operacionRef.current = true;

    setGuardando(true);
    setErrorModal("");
    setMensaje(null);

    try {
      await solicitar({
        ...body,
        admin_id: Number(id),
      });

      setModal(null);
      setPassword("");

      if (eliminar) {
        router.push("/cuenta");
        return;
      }

      const correcto = await cargar();

      setMensaje({
        tipo: "exito",
        texto: correcto
          ? textoExito
          : `${textoExito} Actualice la información.`,
      });
    } catch (error) {
      setErrorModal(error.message);

      // Una operación interrumpida puede haber modificado
      // el estado de la cuenta. Se vuelve a consultar.

      await cargar();
    } finally {
      operacionRef.current = false;
      setGuardando(false);
    }
  }

  async function guardarEdicion(e) {
    e.preventDefault();

    if (!admin || bloqueado) return;

    if (
      !nombre.trim() ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo.trim())
    ) {
      setErrorModal(
        "Complete correctamente el nombre y el correo."
      );
      return;
    }

    if (
      password &&
      (
        password.length < 8 ||
        new TextEncoder().encode(password).length > 72
      )
    ) {
      setErrorModal(
        "Ingrese una contraseña válida de al menos 8 caracteres."
      );
      return;
    }

    await ejecutar(
      {
        accion: "editar",
        nombre: nombre.trim(),
        correo: correo.trim().toLowerCase(),
        password,
      },
      "Los datos del administrador se actualizaron correctamente."
    );
  }

  async function asignar(e) {
    e.preventDefault();

    if (
      !admin ||
      estado !== "Disponible" ||
      !disponibles.some(
        c => String(c.id) === carreraSeleccionada
      )
    ) {
      setErrorModal(
        "Seleccione una carrera disponible."
      );
      return;
    }

    await ejecutar(
      {
        accion: "asignar_carrera",
        carrera_id: Number(carreraSeleccionada),
      },
      "La asignación se realizó correctamente."
    );
  }

  async function finalizar(e) {
    e.preventDefault();

    if (
      !admin ||
      !confirmacion ||
      bloqueado ||
      carreraActualId === null
    ) return;

    await ejecutar(
      {
        accion: "finalizar_asignacion",
      },
      "La gestión ha finalizado. El administrador se encuentra disponible."
    );
  }

  async function eliminar(e) {
    e.preventDefault();

    if (!confirmacion || !admin) return;

    if (modal === "recuperar" && !pendienteEliminacion) {
      setErrorModal(
        "No existe una eliminación pendiente."
      );
      return;
    }

    if (modal === "eliminar" && !puedeEliminar) {
      setErrorModal(
        "La cuenta no cumple las condiciones de eliminación."
      );
      return;
    }

    await ejecutar(
      {
        accion:
          modal === "recuperar"
            ? "recuperar_eliminacion"
            : "eliminar",
        confirmar: true,
      },
      "Administrador eliminado correctamente.",
      true
    );
  }

  return (
    <main className="min-h-full bg-[#F7F4EC] px-5 py-8 text-[#262525] md:px-8 lg:px-10">
      <div className="mx-auto max-w-[1200px]">

        <Link
          href="/cuenta"
          className="mb-6 inline-flex min-h-[40px] items-center gap-2 text-[14px] font-semibold text-[#716C65] hover:text-[#7D1914]"
        >
          <ArrowLeft size={19} />
          Volver a Gestión de cuentas
        </Link>

        <Aviso
          mensaje={mensaje}
          cerrar={() => setMensaje(null)}
        />

        {cargando && !admin ? (
          <div
            role="status"
            className={`${tarjeta} px-6 py-16 text-center text-[#716C65]`}
          >
            Cargando datos del administrador...
          </div>
        ) : !admin ? (
          <div className={`${tarjeta} p-8 text-center`}>
            <ShieldCheck
              size={32}
              className="mx-auto mb-4 text-[#7D1914]"
            />

            <h1 className="text-[21px] font-bold">
              Cuenta no disponible
            </h1>

            <button
              type="button"
              className={`${secundario} mt-5`}
              onClick={cargar}
            >
              <RefreshCw size={17} />
              Reintentar
            </button>
          </div>
        ) : (
          <>
            {/* Cabecera */}

            <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="flex h-[62px] w-[62px] shrink-0 items-center justify-center rounded-xl bg-[#EFE7D4] text-[#7D1914]">
                  <UserRound size={31} strokeWidth={1.7} />
                </div>

                <div>
                  <p className="mb-1 text-[12px] font-bold tracking-wider text-[#7D1914]">
                    ADMINISTRADOR POR CARRERA
                  </p>

                  <h1 className="text-[26px] font-bold tracking-tight md:text-[30px]">
                    {admin.nombre}
                  </h1>

                  <p className="mt-1 text-[14px] text-[#716C65]">
                    {carreraActual?.nombre ||
                      (carreraActualId !== null
                        ? "Carrera asignada"
                        : "Sin asignación")}
                  </p>
                </div>
              </div>

              <button
                type="button"
                className={secundario}
                disabled={cargando || guardando}
                onClick={() => {
                  setMensaje(null);
                  cargar();
                }}
              >
                <RefreshCw
                  size={18}
                  className={cargando ? "animate-spin" : ""}
                />
                Actualizar
              </button>
            </header>

            {pendienteEdicion && (
              <Aviso
                mensaje={{
                  tipo: "aviso",
                  texto:
                    "Existe una actualización pendiente. La cuenta requiere una revisión antes de realizar nuevas operaciones.",
                }}
              />
            )}

            {pendienteEliminacion && (
              <Aviso
                mensaje={{
                  tipo: "aviso",
                  texto:
                    "La eliminación de esta cuenta quedó pendiente. Puede continuar el proceso desde la sección inferior.",
                }}
              />
            )}

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">

              {/* Datos de la cuenta */}

              <section className={tarjeta}>
                <EncabezadoSeccion
                  icono={UserRound}
                  titulo="Datos de la cuenta"
                  accion={
                    <button
                      type="button"
                      className={secundario}
                      disabled={
                        bloqueado ||
                        guardando ||
                        cargando
                      }
                      onClick={() => abrirModal("editar")}
                    >
                      <Pencil size={17} />
                      Editar datos
                    </button>
                  }
                />

                <div className="space-y-5 px-6 py-6">
                  <div>
                    <p className="text-[13px] text-[#716C65]">
                      Nombre completo
                    </p>

                    <p className="mt-1 text-[16px] font-semibold">
                      {admin.nombre}
                    </p>
                  </div>

                  <div>
                    <p className="text-[13px] text-[#716C65]">
                      Correo electrónico
                    </p>

                    <p className="mt-1 break-all text-[15px]">
                      {admin.correo}
                    </p>
                  </div>

                  <div>
                    <p className="text-[13px] text-[#716C65]">
                      Rol
                    </p>

                    <p className="mt-1 text-[15px]">
                      Administrador por carrera
                    </p>
                  </div>
                </div>
              </section>

              {/* Gestión actual */}

              <section className={tarjeta}>
                <EncabezadoSeccion
                  icono={GraduationCap}
                  titulo="Gestión actual"
                  accion={
                    <span
                      className={`rounded-md px-3 py-2 text-[13px] font-semibold ${
                        estado === "En gestión"
                          ? "bg-[#E7F1E9] text-[#285D3E]"
                          : estado === "Disponible"
                            ? "bg-[#F5ECD8] text-[#87662F]"
                            : "bg-[#FBEEEE] text-[#943B3B]"
                      }`}
                    >
                      {estado}
                    </span>
                  }
                />

                <div className="flex flex-col gap-5 px-6 py-6">
                  <div>
                    <p className="text-[13px] text-[#716C65]">
                      Carrera asignada
                    </p>

                    <p className="mt-1 text-[19px] font-semibold">
                      {carreraActual?.nombre ||
                        (carreraActualId !== null
                          ? "Carrera asignada"
                          : "Sin asignación")}
                    </p>
                  </div>

                  {carreraActualId !== null && (
                    <div className="flex items-start gap-3">
                      <CalendarDays
                        size={19}
                        className="mt-1 text-[#7D1914]"
                      />

                      <div>
                        <p className="text-[13px] text-[#716C65]">
                          Inicio de gestión
                        </p>

                        <p className="mt-1 text-[15px] font-medium">
                          {gestionActual
                            ? fecha(gestionActual.fecha_inicio)
                            : "No disponible"}
                        </p>
                      </div>
                    </div>
                  )}

                  {estado === "Disponible" && (
                    <p className="text-[14px] leading-relaxed text-[#716C65]">
                      La cuenta está disponible para asumir una
                      nueva gestión.
                    </p>
                  )}

                  <div className="mt-1 border-t border-[#E9E3D6] pt-4">
                    {carreraActualId !== null ? (
                      <button
                        type="button"
                        className={secundario}
                        disabled={
                          bloqueado ||
                          guardando ||
                          cargando
                        }
                        onClick={() =>
                          abrirModal("finalizar")
                        }
                      >
                        <LogOut size={18} />
                        Finalizar gestión
                      </button>
                    ) : estado === "Disponible" ? (
                      <button
                        type="button"
                        className={principal}
                        disabled={guardando || cargando}
                        onClick={() =>
                          abrirModal("asignar")
                        }
                      >
                        <UserCheck size={18} />
                        Asignar carrera
                      </button>
                    ) : (
                      <p className="text-[14px] text-[#716C65]">
                        No hay acciones de asignación disponibles.
                      </p>
                    )}
                  </div>
                </div>
              </section>
            </div>

            {/* Historial */}

            <section className={`${tarjeta} mt-5`}>
              <EncabezadoSeccion
                icono={History}
                titulo="Historial de gestiones"
              />

              {errorHistorial ? (
                <div className="p-6">
                  <Aviso
                    mensaje={{
                      tipo: "error",
                      texto: errorHistorial,
                    }}
                  />
                </div>
              ) : cargando ? (
                <p className="px-6 py-8 text-[#716C65]">
                  Cargando historial...
                </p>
              ) : historial.length === 0 ? (
                <div className="flex items-center gap-3 px-6 py-7 text-[14px] text-[#716C65]">
                  <History
                    size={23}
                    className="shrink-0 text-[#7D1914]"
                  />

                  Este administrador todavía no registra
                  períodos de gestión.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[650px] border-collapse text-left">
                    <thead className="bg-[#F3EDE0] text-[13px] text-[#716C65]">
                      <tr>
                        <th className="px-6 py-4 font-semibold">
                          Carrera
                        </th>
                        <th className="px-5 py-4 font-semibold">
                          Inicio
                        </th>
                        <th className="px-5 py-4 font-semibold">
                          Finalización
                        </th>
                        <th className="px-6 py-4 font-semibold">
                          Estado
                        </th>
                      </tr>
                    </thead>

                    <tbody>
                      {historial.map(gestion => (
                        <tr
                          key={gestion.id}
                          className="border-t border-[#E9E3D6]"
                        >
                          <td className="px-6 py-5 text-[15px] font-medium">
                            {gestion.carrera}
                          </td>

                          <td className="px-5 py-5 text-[14px]">
                            {fecha(gestion.fecha_inicio)}
                          </td>

                          <td className="px-5 py-5 text-[14px]">
                            {fecha(gestion.fecha_fin)}
                          </td>

                          <td className="px-6 py-5">
                            <span
                              className={`inline-flex rounded-md px-3 py-2 text-[13px] font-medium ${
                                gestion.fecha_fin === null
                                  ? "bg-[#E7F1E9] text-[#285D3E]"
                                  : "bg-[#F3EDE0] text-[#716C65]"
                              }`}
                            >
                              {gestion.fecha_fin === null
                                ? "En gestión"
                                : "Finalizada"}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* Eliminación */}

            <section className={`${tarjeta} mt-6`}>
              <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-5">
                <div className="max-w-[760px]">
                  <h2 className="text-[16px] font-semibold">
                    Eliminación de cuenta
                  </h2>

                  <p className="mt-2 text-[14px] leading-relaxed text-[#716C65]">
                    {pendienteEliminacion
                      ? "Continúe la eliminación pendiente de esta cuenta."
                      : puedeEliminar
                        ? "Esta cuenta cumple las condiciones para su eliminación definitiva."
                        : pendienteEdicion
                          ? "Primero debe resolverse la actualización pendiente de la cuenta."
                          : carreraActualId !== null
                            ? "Una cuenta con gestión vigente no puede eliminarse."
                            : historial.length > 0
                              ? "La cuenta conserva un historial de gestiones y no puede eliminarse."
                              : validacion
                                ? "Esta cuenta no cumple las condiciones de eliminación."
                                : "No se ha podido verificar si la cuenta puede eliminarse."}
                  </p>
                </div>

                {pendienteEliminacion ? (
                  <button
                    type="button"
                    className={peligro}
                    disabled={guardando || cargando}
                    onClick={() =>
                      abrirModal("recuperar")
                    }
                  >
                    <RefreshCw size={17} />
                    Continuar eliminación
                  </button>
                ) : (
                  <button
                    type="button"
                    className={peligro}
                    disabled={
                      !puedeEliminar ||
                      guardando ||
                      cargando
                    }
                    onClick={() =>
                      abrirModal("eliminar")
                    }
                  >
                    <Trash2 size={17} />
                    Eliminar cuenta
                  </button>
                )}
              </div>
            </section>
          </>
        )}

        {/* Modal de edición */}

        {modal === "editar" && (
          <Modal
            titulo="Editar administrador"
            cerrar={cerrarModal}
            guardando={guardando}
          >
            <form onSubmit={guardarEdicion}>
              <div className="space-y-6 px-6 py-7">
                <Campo
                  id="editar-nombre"
                  etiqueta="Nombre completo *"
                  value={nombre}
                  onChange={e => setNombre(e.target.value)}
                  required
                  maxLength={150}
                  disabled={guardando}
                />

                <Campo
                  id="editar-correo"
                  etiqueta="Correo electrónico *"
                  type="email"
                  value={correo}
                  onChange={e => setCorreo(e.target.value)}
                  required
                  maxLength={254}
                  disabled={
                    guardando ||
                    !(admin?.tiene_acceso ?? admin?.auth_uid)
                  }
                  autoComplete="off"
                />

                <div>
                  <div className="relative">
                    <Campo
                      id="editar-password"
                      etiqueta="Nueva contraseña"
                      type={visible ? "text" : "password"}
                      value={password}
                      onChange={e =>
                        setPassword(e.target.value)
                      }
                      minLength={8}
                      maxLength={72}
                      disabled={
                        guardando ||
                        !(admin?.tiene_acceso ?? admin?.auth_uid)
                      }
                      autoComplete="new-password"
                      className="pr-12"
                    />

                    <button
                      type="button"
                      aria-label={
                        visible
                          ? "Ocultar contraseña"
                          : "Mostrar contraseña"
                      }
                      onClick={() =>
                        setVisible(v => !v)
                      }
                      className="absolute right-2 top-2 rounded-lg p-2 text-[#716C65] hover:bg-[#F3EDE0]"
                    >
                      {visible ? (
                        <EyeOff size={19} />
                      ) : (
                        <Eye size={19} />
                      )}
                    </button>
                  </div>

                  <p className="mt-2 text-[13px] text-[#716C65]">
                    Deje este campo vacío para conservar la contraseña actual.
                  </p>
                </div>

                {errorModal && (
                  <Aviso
                    mensaje={{
                      tipo: "error",
                      texto: errorModal,
                    }}
                  />
                )}
              </div>

              <div className="flex flex-wrap justify-end gap-3 border-t border-[#E9E3D6] px-6 py-5">
                <button
                  type="button"
                  className={secundario}
                  disabled={guardando}
                  onClick={cerrarModal}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className={principal}
                  disabled={
                    guardando ||
                    cargando ||
                    bloqueado ||
                    !admin
                  }
                >
                  <Save size={18} />

                  {guardando
                    ? "Guardando..."
                    : "Guardar cambios"}
                </button>
              </div>
            </form>
          </Modal>
        )}

        {/* Modal de asignación */}

        {modal === "asignar" && (
          <Modal
            titulo="Asignar carrera"
            cerrar={cerrarModal}
            guardando={guardando}
          >
            <form onSubmit={asignar}>
              <div className="space-y-6 px-6 py-7">
                <p className="text-[15px] text-[#716C65]">
                  Seleccione la carrera que administrará{" "}
                  <strong className="text-[#262525]">
                    {admin?.nombre}
                  </strong>
                  .
                </p>

                <div className="relative">
                  <label
                    htmlFor="nueva-carrera"
                    className="absolute -top-2.5 left-3 bg-white px-1 text-[12px] text-[#716C65]"
                  >
                    Carrera disponible
                  </label>

                  <select
                    id="nueva-carrera"
                    className={control}
                    required
                    value={carreraSeleccionada}
                    disabled={guardando}
                    onChange={e =>
                      setCarreraSeleccionada(e.target.value)
                    }
                  >
                    <option value="">
                      Seleccione una carrera
                    </option>

                    {disponibles.map(c => (
                      <option
                        key={c.id}
                        value={String(c.id)}
                      >
                        {c.nombre}
                      </option>
                    ))}
                  </select>
                </div>

                {disponibles.length === 0 && (
                  <p className="flex gap-2 text-[14px] text-[#716C65]">
                    <Info size={19} className="shrink-0" />
                    No hay carreras disponibles.
                  </p>
                )}

                {errorModal && (
                  <Aviso
                    mensaje={{
                      tipo: "error",
                      texto: errorModal,
                    }}
                  />
                )}
              </div>

              <div className="flex flex-wrap justify-end gap-3 border-t border-[#E9E3D6] px-6 py-5">
                <button
                  type="button"
                  className={secundario}
                  onClick={cerrarModal}
                  disabled={guardando}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className={principal}
                  disabled={
                    guardando ||
                    cargando ||
                    !carreraSeleccionada ||
                    estado !== "Disponible"
                  }
                >
                  <UserCheck size={18} />

                  {guardando
                    ? "Asignando..."
                    : "Confirmar asignación"}
                </button>
              </div>
            </form>
          </Modal>
        )}

        {/* Modal de finalización */}

        {modal === "finalizar" && (
          <Modal
            titulo="Finalizar gestión"
            cerrar={cerrarModal}
            guardando={guardando}
          >
            <form onSubmit={finalizar}>
              <div className="space-y-5 px-6 py-6">
                <p className="text-[15px] leading-relaxed">
                  ¿Desea finalizar la gestión de{" "}
                  <strong>{admin?.nombre}</strong> en{" "}
                  <strong>
                    {carreraActual?.nombre || "su carrera"}
                  </strong>
                  ?
                </p>

                <div className="space-y-3 rounded-lg bg-[#F7F4EC] p-4 text-[14px] leading-relaxed text-[#716C65]">
                  <p>
                    El administrador conservará su cuenta y
                    quedará disponible para una futura asignación.
                  </p>

                  <p>
                    La carrera quedará disponible para una
                    nueva gestión. Sus publicaciones, contenidos
                    e historial permanecerán registrados.
                  </p>
                </div>

                <label className="flex cursor-pointer items-start gap-3 text-[14px]">
                  <input
                    type="checkbox"
                    checked={confirmacion}
                    onChange={e =>
                      setConfirmacion(e.target.checked)
                    }
                    disabled={guardando}
                    className="mt-0.5 h-5 w-5 shrink-0 accent-[#7D1914]"
                  />

                  Confirmo la finalización de esta gestión.
                </label>

                {errorModal && (
                  <Aviso
                    mensaje={{
                      tipo: "error",
                      texto: errorModal,
                    }}
                  />
                )}
              </div>

              <div className="flex flex-wrap justify-end gap-3 border-t border-[#E9E3D6] px-6 py-5">
                <button
                  type="button"
                  className={secundario}
                  disabled={guardando}
                  onClick={cerrarModal}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className={principal}
                  disabled={
                    !confirmacion ||
                    guardando ||
                    cargando ||
                    bloqueado ||
                    carreraActualId === null
                  }
                >
                  {guardando
                    ? "Finalizando..."
                    : "Finalizar gestión"}
                </button>
              </div>
            </form>
          </Modal>
        )}

        {/* Modal de eliminación */}

        {(modal === "eliminar" || modal === "recuperar") && (
          <Modal
            titulo={
              modal === "recuperar"
                ? "Continuar eliminación"
                : "Eliminar administrador"
            }
            cerrar={cerrarModal}
            guardando={guardando}
          >
            <form onSubmit={eliminar}>
              <div className="space-y-5 px-6 py-6">
                <div className="flex items-start gap-3 rounded-lg border border-[#E4C1C1] bg-[#FBEEEE] p-4 text-[#943B3B]">
                  <AlertCircle
                    size={23}
                    className="shrink-0"
                  />

                  <div>
                    <p className="font-semibold">
                      Esta acción es definitiva
                    </p>

                    <p className="mt-2 text-[14px] leading-relaxed">
                      Se eliminará la cuenta administrativa y
                      su acceso a Brújula UNI.
                    </p>
                  </div>
                </div>

                <div>
                  <p className="font-semibold">
                    {admin?.nombre}
                  </p>

                  <p className="break-all text-[14px] text-[#716C65]">
                    {admin?.correo}
                  </p>
                </div>

                <label className="flex cursor-pointer items-start gap-3 text-[14px]">
                  <input
                    type="checkbox"
                    checked={confirmacion}
                    onChange={e =>
                      setConfirmacion(e.target.checked)
                    }
                    disabled={guardando}
                    className="mt-0.5 h-5 w-5 shrink-0 accent-[#7D1914]"
                  />

                  Confirmo que deseo eliminar definitivamente esta cuenta.
                </label>

                {errorModal && (
                  <Aviso
                    mensaje={{
                      tipo: "error",
                      texto: errorModal,
                    }}
                  />
                )}
              </div>

              <div className="flex flex-wrap justify-end gap-3 border-t border-[#E9E3D6] px-6 py-5">
                <button
                  type="button"
                  className={secundario}
                  disabled={guardando}
                  onClick={cerrarModal}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className={principal}
                  disabled={
                    !confirmacion ||
                    guardando ||
                    cargando ||
                    (
                      modal === "eliminar"
                        ? !puedeEliminar
                        : !pendienteEliminacion
                    )
                  }
                >
                  <Trash2 size={18} />

                  {guardando
                    ? "Procesando..."
                    : "Eliminar definitivamente"}
                </button>
              </div>
            </form>
          </Modal>
        )}
      </div>
    </main>
  );
}

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-[#716C65]">
          Cargando información...
        </div>
      }
    >
      <DetalleAdministrador />
    </Suspense>
  );
}
