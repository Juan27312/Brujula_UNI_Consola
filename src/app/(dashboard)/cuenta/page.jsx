
"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useRef,
} from "react";

import Link from "next/link";
import GestionMentores from "./mentores/GestionMentores";
import { supabase } from "@/lib/supabaseClient";

import {
  UsersRound,
  ShieldCheck,
  GraduationCap,
  Plus,
  Search,
  RefreshCw,
  Pencil,
  Trash2,
  AlertCircle,
  CheckCircle2,
  UserRound,
  UserCheck,
  Building2,
  ChevronLeft,
  ChevronRight,
  X,
  Eye,
  EyeOff,
  Check,
  Info,
} from "lucide-react";

const POR_PAGINA = 10;
const FUNCION_ADMIN = "brujula-administradores";

const control =
  "min-h-[48px] w-full rounded-lg border border-[#E9E3D6] " +
  "bg-white px-4 text-[15px] text-[#262525] outline-none " +
  "transition focus:border-[#7D1914] focus:ring-2 " +
  "focus:ring-[#7D1914]/10 disabled:cursor-not-allowed " +
  "disabled:opacity-50";

const boton =
  "inline-flex min-h-[46px] items-center justify-center " +
  "gap-2 rounded-lg px-4 text-[14px] font-semibold " +
  "transition-colors disabled:cursor-not-allowed " +
  "disabled:opacity-50";

const principal =
  `${boton} bg-[#7D1914] text-white hover:bg-[#60110E]`;

const secundario =
  `${boton} border border-[#E9E3D6] bg-white ` +
  "text-[#514943] hover:border-[#7D1914] hover:text-[#7D1914]";

function normalizar(valor) {
  return String(valor ?? "")
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("es");
}

function relacion(valor) {
  return Array.isArray(valor)
    ? valor[0] ?? null
    : valor ?? null;
}

function estadoAdministrador(admin) {
  if (admin.rol === "admin_general") {
    return "Institucional";
  }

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

function mensajeAmigable(mensaje, codigo = "") {
  const texto = normalizar(mensaje);

  if (
    codigo === "401" ||
    codigo === "403" ||
    texto.includes("no autorizado") ||
    texto.includes("no tiene autorizacion")
  ) {
    return "No tiene autorización para realizar esta operación.";
  }

  if (
    texto.includes("sesion") ||
    texto.includes("session")
  ) {
    return "Su sesión ha finalizado. Inicie sesión nuevamente.";
  }

  if (
    texto.includes("correo ya esta registrado") ||
    texto.includes("already registered") ||
    texto.includes("already exists")
  ) {
    return "El correo electrónico ya está registrado.";
  }

  if (
    texto.includes("carrera ya cuenta") ||
    texto.includes("carrera ya tiene")
  ) {
    return "La carrera seleccionada ya tiene un administrador.";
  }

  if (
    texto.includes("carrera seleccionada") ||
    texto.includes("selecciona una carrera")
  ) {
    return "La carrera seleccionada no está disponible. Actualice el listado.";
  }

  if (texto.includes("eliminacion pendiente")) {
    return "La cuenta tiene una eliminación pendiente.";
  }

  if (
    texto.includes("registro quedo pendiente") ||
    texto.includes("no se pudo confirmar el registro")
  ) {
    return "No se pudo confirmar el registro. Actualice el listado antes de volver a intentarlo.";
  }

  if (texto.includes("gestion vigente")) {
    return "El administrador ya tiene una gestión vigente.";
  }

  if (codigo === "409") {
    return "La operación no pudo completarse. Actualice el listado y revise la disponibilidad.";
  }

  return "No se pudo completar la operación. Inténtelo nuevamente.";
}

async function invocarAdministradores(body) {
  const { data: sesion, error: errorSesion } =
    await supabase.auth.getSession();

  const token = sesion.session?.access_token;

  if (errorSesion || !token) {
    throw new Error(
      "Su sesión ha finalizado. Inicie sesión nuevamente."
    );
  }

  const { data, error } =
    await supabase.functions.invoke(FUNCION_ADMIN, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body,
    });

  if (error) {
    let detalle = "";

    try {
      const respuesta = await error.context?.json();
      detalle = respuesta?.mensaje || "";
    } catch {
      // Mantener el mensaje general.
    }

    throw new Error(
      mensajeAmigable(
        detalle || error.message,
        String(error.context?.status ?? "")
      )
    );
  }

  if (!data?.ok) {
    throw new Error(mensajeAmigable(data?.mensaje));
  }

  return data;
}

function Mensaje({ tipo = "error", texto, cerrar }) {
  if (!texto) return null;

  const exito = tipo === "exito";

  return (
    <div
      role={exito ? "status" : "alert"}
      className={`mb-5 flex items-start gap-3 rounded-xl border px-5 py-4 ${
        exito
          ? "border-[#BCD8C5] bg-[#EDF7F0] text-[#285D3E]"
          : "border-[#E4C1C1] bg-[#FBEEEE] text-[#943B3B]"
      }`}
    >
      {exito ? (
        <CheckCircle2 size={21} className="shrink-0" />
      ) : (
        <AlertCircle size={21} className="shrink-0" />
      )}

      <p className="flex-1 text-[15px] leading-relaxed">
        {texto}
      </p>

      {cerrar && (
        <button
          type="button"
          onClick={cerrar}
          aria-label="Cerrar mensaje"
          className="rounded-lg p-1 hover:bg-black/5"
        >
          <X size={19} />
        </button>
      )}
    </div>
  );
}

function EstadoVacio({
  icono: Icono,
  titulo,
  descripcion,
}) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-[#F3EDE0] text-[#7D1914]">
        <Icono size={27} />
      </div>

      <h3 className="text-[19px] font-semibold">
        {titulo}
      </h3>

      <p className="max-w-lg text-[15px] leading-relaxed text-[#716C65]">
        {descripcion}
      </p>
    </div>
  );
}

function Paginacion({
  pagina,
  totalPaginas,
  cambiarPagina,
}) {
  if (totalPaginas <= 1) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E9E3D6] px-5 py-4">
      <span className="text-[14px] text-[#716C65]">
        Página {pagina} de {totalPaginas}
      </span>

      <div className="flex gap-2">
        <button
          type="button"
          disabled={pagina === 1}
          onClick={() => cambiarPagina(pagina - 1)}
          className={secundario}
        >
          <ChevronLeft size={18} />
          Anterior
        </button>

        <button
          type="button"
          disabled={pagina === totalPaginas}
          onClick={() => cambiarPagina(pagina + 1)}
          className={secundario}
        >
          Siguiente
          <ChevronRight size={18} />
        </button>
      </div>
    </div>
  );
}

// Campo con etiqueta flotante.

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
        className={`${control} peer min-h-[54px] ${className}`}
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

function Selector({
  id,
  etiqueta,
  children,
  ...props
}) {
  return (
    <div className="relative">
      <label
        htmlFor={id}
        className="absolute -top-2.5 left-3 z-10 bg-white px-1 text-[12px] font-medium text-[#716C65]"
      >
        {etiqueta}
      </label>

      <select
        {...props}
        id={id}
        className={`${control} min-h-[54px]`}
      >
        {children}
      </select>
    </div>
  );
}

// Modal común con navegación por teclado.

function Modal({
  titulo,
  descripcion,
  cerrar,
  ocupado,
  children,
}) {
  const referencia = useRef(null);
  const ocupadoRef = useRef(ocupado);
  const cerrarRef = useRef(cerrar);

  ocupadoRef.current = ocupado;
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
        aria-labelledby="modal-titulo"
        className="my-auto w-full max-w-[650px] overflow-hidden rounded-2xl bg-white shadow-2xl outline-none"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E9E3D6] px-6 py-5">
          <div>
            <p className="mb-1 text-[12px] font-bold tracking-wider text-[#7D1914]">
              GESTIÓN DE ADMINISTRADORES
            </p>

            <h2
              id="modal-titulo"
              className="text-[23px] font-bold"
            >
              {titulo}
            </h2>

            <p className="mt-2 text-[14px] text-[#716C65]">
              {descripcion}
            </p>
          </div>

          <button
            type="button"
            aria-label="Cerrar"
            disabled={ocupado}
            onClick={cerrar}
            className="rounded-lg p-2 text-[#716C65] hover:bg-[#F3EDE0] disabled:opacity-50"
          >
            <X size={23} />
          </button>
        </div>

        {children}
      </section>
    </div>
  );
}

// Nuevo administrador.

function ModalNuevoAdministrador({
  carreras,
  cerrar,
  registrado,
}) {
  const [nombre, setNombre] = useState("");
  const [correo, setCorreo] = useState("");
  const [password, setPassword] = useState("");
  const [carrera, setCarrera] = useState("");
  const [visible, setVisible] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  async function guardar(e) {
    e.preventDefault();

    if (guardando) return;

    if (
      !nombre.trim() ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo.trim())
    ) {
      setError("Complete los datos del administrador.");
      return;
    }

    if (
      password.length < 8 ||
      new TextEncoder().encode(password).length > 72
    ) {
      setError(
        "Ingrese una contraseña válida de al menos 8 caracteres."
      );
      return;
    }

    if (
      carrera &&
      !carreras.some(c => String(c.id) === carrera)
    ) {
      setError("La carrera seleccionada no está disponible.");
      return;
    }

    setGuardando(true);
    setError("");

    try {
      await invocarAdministradores({
        accion: "registrar",
        nombre: nombre.trim(),
        correo: correo.trim().toLowerCase(),
        password,
        carrera_id: carrera ? Number(carrera) : null,
      });

      await registrado(
        "Administrador registrado correctamente."
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Modal
      titulo="Nuevo administrador"
      descripcion="Complete los datos de la cuenta administrativa."
      cerrar={cerrar}
      ocupado={guardando}
    >
      <form onSubmit={guardar}>
        <div className="max-h-[65vh] space-y-6 overflow-y-auto px-6 py-7">
          <Campo
            id="admin-nombre"
            etiqueta="Nombre completo *"
            required
            maxLength={150}
            value={nombre}
            onChange={e => setNombre(e.target.value)}
            disabled={guardando}
            autoComplete="name"
          />

          <div className="grid gap-6 sm:grid-cols-2">
            <Campo
              id="admin-correo"
              etiqueta="Correo electrónico *"
              type="email"
              required
              maxLength={254}
              value={correo}
              onChange={e => setCorreo(e.target.value)}
              disabled={guardando}
              autoComplete="off"
            />

            <div>
              <div className="relative">
                <Campo
                  id="admin-password"
                  etiqueta="Contraseña *"
                  type={visible ? "text" : "password"}
                  required
                  minLength={8}
                  maxLength={72}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  disabled={guardando}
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
                  onClick={() => setVisible(v => !v)}
                  className="absolute right-2 top-2 flex h-9 w-9 items-center justify-center rounded-lg text-[#716C65] hover:bg-[#F3EDE0]"
                >
                  {visible ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>
              </div>

              <p className="mt-2 text-[12px] text-[#716C65]">
                Mínimo 8 caracteres.
              </p>
            </div>
          </div>

          <div className="border-t border-[#E9E3D6] pt-6">
            <Selector
              id="admin-carrera"
              etiqueta="Carrera asignada (opcional)"
              value={carrera}
              onChange={e => setCarrera(e.target.value)}
              disabled={guardando}
            >
              <option value="">Sin asignación</option>

              {carreras.map(c => (
                <option key={c.id} value={String(c.id)}>
                  {c.nombre}
                </option>
              ))}
            </Selector>

            <p className="mt-3 flex items-start gap-2 text-[13px] leading-relaxed text-[#716C65]">
              <Info size={16} className="mt-0.5 shrink-0" />

              {carreras.length === 0
                ? "No hay carreras disponibles. Puede registrar la cuenta y asignarla posteriormente."
                : "Puede dejar la cuenta sin asignación y asignarle una carrera posteriormente."}
            </p>
          </div>

          <Mensaje texto={error} />
        </div>

        <div className="flex flex-wrap justify-end gap-3 border-t border-[#E9E3D6] bg-[#F7F4EC]/50 px-6 py-5">
          <button
            type="button"
            className={secundario}
            onClick={cerrar}
            disabled={guardando}
          >
            Cancelar
          </button>

          <button
            type="submit"
            className={principal}
            disabled={guardando}
          >
            <Check size={18} />

            {guardando
              ? "Guardando..."
              : "Guardar administrador"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

// Asignar administrador.

function ModalAsignarAdministrador({
  administradores,
  carreras,
  cerrar,
  registrado,
}) {
  const [admin, setAdmin] = useState("");
  const [carrera, setCarrera] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  async function guardar(e) {
    e.preventDefault();

    if (guardando) return;

    if (
      !administradores.some(a => String(a.id) === admin) ||
      !carreras.some(c => String(c.id) === carrera)
    ) {
      setError(
        "Seleccione un administrador y una carrera disponibles."
      );
      return;
    }

    setGuardando(true);
    setError("");

    try {
      await invocarAdministradores({
        accion: "asignar_carrera",
        admin_id: Number(admin),
        carrera_id: Number(carrera),
      });

      await registrado(
        "La asignación se realizó correctamente."
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setGuardando(false);
    }
  }

  const disponible =
    administradores.length > 0 &&
    carreras.length > 0;

  return (
    <Modal
      titulo="Asignar administrador"
      descripcion="Seleccione el administrador que iniciará una nueva gestión."
      cerrar={cerrar}
      ocupado={guardando}
    >
      <form onSubmit={guardar}>
        <div className="space-y-6 px-6 py-7">
          {!disponible && (
            <div className="flex items-start gap-3 rounded-lg bg-[#F3EDE0] p-4 text-[14px] text-[#716C65]">
              <Info
                size={20}
                className="shrink-0 text-[#7D1914]"
              />

              {administradores.length === 0
                ? "No hay administradores disponibles para asignar. Puede registrar una cuenta o finalizar una gestión existente."
                : "No hay carreras disponibles para una nueva asignación."}
            </div>
          )}

          <Selector
            id="asignar-admin"
            etiqueta="Administrador disponible"
            value={admin}
            onChange={e => setAdmin(e.target.value)}
            required
            disabled={guardando || !disponible}
          >
            <option value="">
              Seleccione un administrador
            </option>

            {administradores.map(a => (
              <option key={a.id} value={String(a.id)}>
                {a.nombre} — {a.correo}
              </option>
            ))}
          </Selector>

          <Selector
            id="asignar-carrera"
            etiqueta="Carrera disponible"
            value={carrera}
            onChange={e => setCarrera(e.target.value)}
            required
            disabled={guardando || !disponible}
          >
            <option value="">
              Seleccione una carrera
            </option>

            {carreras.map(c => (
              <option key={c.id} value={String(c.id)}>
                {c.nombre}
              </option>
            ))}
          </Selector>

          {admin && carrera && (
            <div className="rounded-lg border border-[#E9E3D6] bg-[#F7F4EC] p-4">
              <p className="text-[14px] font-medium">
                Nueva gestión
              </p>

              <p className="mt-2 text-[14px] leading-relaxed text-[#716C65]">
                {administradores.find(
                  a => String(a.id) === admin
                )?.nombre}
                {" asumirá la gestión de "}
                {carreras.find(
                  c => String(c.id) === carrera
                )?.nombre}
                .
              </p>
            </div>
          )}

          <Mensaje texto={error} />
        </div>

        <div className="flex flex-wrap justify-end gap-3 border-t border-[#E9E3D6] px-6 py-5">
          <button
            type="button"
            className={secundario}
            onClick={cerrar}
            disabled={guardando}
          >
            Cancelar
          </button>

          <button
            type="submit"
            className={principal}
            disabled={
              guardando ||
              !disponible ||
              !admin ||
              !carrera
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
  );
}

function EstadoGestion({ admin }) {
  const estado = estadoAdministrador(admin);

  const colores =
    estado === "En gestión"
      ? "bg-[#E7F1E9] text-[#285D3E]"
      : estado === "Institucional"
        ? "bg-[#F3EDE0] text-[#716C65]"
        : estado === "Disponible"
          ? "bg-[#F5ECD8] text-[#87662F]"
          : "bg-[#FBEEEE] text-[#943B3B]";

  return (
    <span
      className={`inline-flex rounded-md px-3 py-2 text-[13px] font-semibold ${colores}`}
    >
      {estado}
    </span>
  );
}

// Pantalla principal.

export default function GestionCuentasPage() {
  const [perfilAdmin, setPerfilAdmin] = useState(null);
  const [administradores, setAdministradores] = useState([]);
  const [estudiantes, setEstudiantes] = useState([]);
  const [carreras, setCarreras] = useState([]);
  const [facultades, setFacultades] = useState([]);

  const [pestana, setPestana] = useState("estudiantes");

  const [busqueda, setBusqueda] = useState("");
  const [carreraFiltro, setCarreraFiltro] = useState("todas");
  const [estadoFiltro, setEstadoFiltro] = useState("todos");
  const [pagina, setPagina] = useState(1);

  const [cargando, setCargando] = useState(true);
  const [modal, setModal] = useState(null);

  const [error, setError] = useState("");
  const [aviso, setAviso] = useState(null);
  const [errorAdministradores, setErrorAdministradores] = useState("");
  const [errorEstudiantes, setErrorEstudiantes] = useState("");

  const esGeneral =
    perfilAdmin?.rol === "admin_general";

  const cargaRef = useRef(0);

  const cargarDatos = useCallback(async () => {
    const solicitud = ++cargaRef.current;

    setCargando(true);
    setError("");
    setErrorAdministradores("");
    setErrorEstudiantes("");

    let correcto = true;

    try {
      const {
        data: { user },
        error: errorUsuario,
      } = await supabase.auth.getUser();

      if (errorUsuario || !user) {
        throw new Error("Sesión no válida.");
      }

      const { data: admin, error: errorPerfil } =
        await supabase.rpc("brujula_admin_actual");

      if (
        errorPerfil ||
        !admin ||
        !["admin_general", "admin_carrera"].includes(admin.rol)
      ) {
        throw new Error("Acceso no autorizado.");
      }

      if (solicitud !== cargaRef.current) return false;

      setPerfilAdmin(admin);

      const general = admin.rol === "admin_general";

      if (!general) {
        setPestana("estudiantes");
        setCarreraFiltro("todas");
        setAdministradores([]);
      }

      const [
        resultadoCarreras,
        resultadoFacultades,
        resultadoEstudiantes,
      ] = await Promise.all([
        supabase
          .from("carreras")
          .select("id,nombre,facultad_id,activo")
          .order("nombre"),

        supabase
          .from("facultades")
          .select("id,nombre,sigla,activo")
          .order("nombre"),

        supabase.rpc("brujula_listar_cuentas_estudiantes"),
      ]);

      if (solicitud !== cargaRef.current) return false;

      if (
        resultadoCarreras.error ||
        resultadoFacultades.error
      ) {
        throw new Error("No se pudo consultar el catálogo.");
      }

      setCarreras(resultadoCarreras.data ?? []);
      setFacultades(resultadoFacultades.data ?? []);

      if (resultadoEstudiantes.error) {
        setEstudiantes([]);
        setErrorEstudiantes(
          "No se pudieron cargar los estudiantes."
        );

        correcto = false;
      } else {
        setEstudiantes(
          Array.isArray(resultadoEstudiantes.data)
            ? resultadoEstudiantes.data
            : []
        );
      }

      if (general) {
        try {
          const datos =
            await invocarAdministradores({
              accion: "listar",
            });

          if (solicitud !== cargaRef.current) return false;

          setAdministradores(datos.administradores ?? []);
        } catch {
          if (solicitud !== cargaRef.current) return false;

          setAdministradores([]);
          setErrorAdministradores(
            "No se pudieron cargar los administradores."
          );

          correcto = false;
        }
      }
    } catch {
      if (solicitud === cargaRef.current) {
        setPerfilAdmin(null);
        setAdministradores([]);
        setEstudiantes([]);
        setCarreras([]);
        setFacultades([]);
        setModal(null);

        setError(
          "No se pudo cargar la información. Inténtelo nuevamente."
        );
      }

      correcto = false;
    } finally {
      if (solicitud === cargaRef.current) {
        setCargando(false);
      }
    }

    return correcto;
  }, []);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("pestana") === "mentores") {
      setPestana("mentores");
    }
    cargarDatos();

    return () => {
      cargaRef.current++;
    };
  }, [cargarDatos]);

  useEffect(() => {
    setPagina(1);
  }, [pestana, busqueda, carreraFiltro, estadoFiltro]);

  const nombreCarrera = useCallback(
    (id, anterior = "") =>
      carreras.find(
        c => String(c.id) === String(id)
      )?.nombre ||
      anterior ||
      "Sin asignación",
    [carreras]
  );

  const nombreFacultad = useCallback(
    id =>
      facultades.find(
        f => String(f.id) === String(id)
      )?.nombre || "Facultad no identificada",
    [facultades]
  );

  // Carreras activas y sin administrador.

  const carrerasDisponibles = useMemo(() => {
    if (errorAdministradores || cargando) return [];

    const ocupadas = new Set(
      administradores
        .filter(a => a.rol === "admin_carrera")
        .flatMap(a =>
          (a.carrera_ids ?? (
            a.carrera_id != null
              ? [a.carrera_id]
              : []
          )).map(String)
        )
    );

    const facultadesActivas = new Set(
      facultades
        .filter(f => f.activo)
        .map(f => String(f.id))
    );

    return carreras.filter(
      c =>
        c.activo &&
        facultadesActivas.has(String(c.facultad_id)) &&
        !ocupadas.has(String(c.id))
    );
  }, [
    administradores,
    carreras,
    facultades,
    cargando,
    errorAdministradores,
  ]);

  const administradoresDisponibles = useMemo(
    () =>
      administradores.filter(
        a =>
          a.rol === "admin_carrera" &&
          estadoAdministrador(a) === "Disponible"
      ),
    [administradores]
  );

  const administradoresFiltrados = useMemo(() => {
    const consulta = normalizar(busqueda);

    return administradores.filter(a => {
      const ids = a.carrera_ids ?? [];

      const coincideBusqueda =
        !consulta ||
        normalizar(a.nombre).includes(consulta) ||
        normalizar(a.correo).includes(consulta) ||
        ids.some(id =>
          normalizar(nombreCarrera(id)).includes(consulta)
        );

      const coincideCarrera =
        carreraFiltro === "todas" ||
        ids.some(id => String(id) === carreraFiltro);

      const coincideEstado =
        estadoFiltro === "todos" ||
        estadoAdministrador(a) === estadoFiltro;

      return (
        coincideBusqueda &&
        coincideCarrera &&
        coincideEstado
      );
    });
  }, [
    administradores,
    busqueda,
    carreraFiltro,
    estadoFiltro,
    nombreCarrera,
  ]);

  // Se conserva la lógica de consulta de estudiantes.

  const estudiantesFiltrados = useMemo(() => {
    const consulta = normalizar(busqueda);

    return estudiantes.filter(estudiante => {
      const acceso = relacion(estudiante.auth_estudiante);

      const nombreCompleto = [
        estudiante.nombres,
        estudiante.apellidos,
      ].join(" ");

      const carrera = nombreCarrera(
        estudiante.carrera_id,
        estudiante.carrera
      );

      const coincideBusqueda =
        !consulta ||
        normalizar(nombreCompleto).includes(consulta) ||
        normalizar(acceso?.correo).includes(consulta) ||
        normalizar(carrera).includes(consulta);

      const coincideCarrera =
        carreraFiltro === "todas" ||
        String(estudiante.carrera_id) === carreraFiltro;

      return coincideBusqueda && coincideCarrera;
    });
  }, [
    estudiantes,
    busqueda,
    carreraFiltro,
    nombreCarrera,
  ]);

  const listaActual =
    pestana === "administradores"
      ? administradoresFiltrados
      : estudiantesFiltrados;

  const totalPaginas = Math.max(
    1,
    Math.ceil(listaActual.length / POR_PAGINA)
  );

  const paginaSegura = Math.min(pagina, totalPaginas);

  const registrosPagina = listaActual.slice(
    (paginaSegura - 1) * POR_PAGINA,
    paginaSegura * POR_PAGINA
  );

  function cambiarPestana(valor) {
    setPestana(valor);
    setBusqueda("");
    setCarreraFiltro("todas");
    setEstadoFiltro("todos");
    setPagina(1);
    setAviso(null);
  }

  async function operacionCorrecta(mensaje) {
    setModal(null);
    setPestana("administradores");
    setBusqueda("");
    setCarreraFiltro("todas");
    setEstadoFiltro("todos");
    setPagina(1);

    const correcto = await cargarDatos();

    setAviso({
      tipo: "exito",
      texto: correcto
        ? mensaje
        : `${mensaje} Actualice el listado.`,
    });
  }

  const esAdministradores =
    pestana === "administradores";

  const accionesBloqueadas =
    cargando ||
    Boolean(error) ||
    Boolean(errorAdministradores);

  return (
    <main className="min-h-full bg-[#F7F4EC] px-5 py-8 text-[#262525] md:px-8 lg:px-10">
      <div className="mx-auto w-full max-w-[1400px]">

        {/* Encabezado */}

        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-2 text-[13px] font-bold tracking-[0.06em] text-[#7D1914]">
              ADMINISTRACIÓN
            </p>

            <h1 className="text-[28px] font-bold tracking-tight md:text-[32px]">
              Gestión de cuentas
            </h1>

            <p className="mt-2 text-[16px] text-[#716C65]">
              Administración de usuarios de Brújula UNI.
            </p>
          </div>

          <button
            type="button"
            onClick={() => { if (pestana === "mentores") window.dispatchEvent(new Event("brujula:mentores-actualizar")); else cargarDatos(); }}
            disabled={cargando}
            className={secundario}
          >
            <RefreshCw
              size={19}
              className={cargando ? "animate-spin" : ""}
            />

            Actualizar
          </button>
        </div>

        <Mensaje texto={error} />

        {aviso && (
          <Mensaje
            tipo={aviso.tipo}
            texto={aviso.texto}
            cerrar={() => setAviso(null)}
          />
        )}

        {/* Pestañas */}

        <div className="mb-6 flex flex-wrap gap-2 border-b border-[#E9E3D6] pb-3">
          {esGeneral && (
            <button
              type="button"
              onClick={() =>
                cambiarPestana("administradores")
              }
              aria-pressed={esAdministradores}
              className={`${boton} ${
                esAdministradores
                  ? "bg-[#7D1914] text-white"
                  : "text-[#514943] hover:bg-[#F3EDE0]"
              }`}
            >
              <ShieldCheck size={19} />
              Administradores
            </button>
          )}

          {esGeneral && (
            <button type="button" onClick={() => cambiarPestana("mentores")}
              aria-pressed={pestana === "mentores"}
              className={`${boton} ${pestana === "mentores" ? "bg-[#7D1914] text-white" : "text-[#514943] hover:bg-[#F3EDE0]"}`}>
              <UsersRound size={19} /> Mentores
            </button>
          )}

          <button
            type="button"
            onClick={() => cambiarPestana("estudiantes")}
            aria-pressed={pestana === "estudiantes"}
            className={`${boton} ${
              pestana === "estudiantes"
                ? "bg-[#7D1914] text-white"
                : "text-[#514943] hover:bg-[#F3EDE0]"
            }`}
          >
            <GraduationCap size={19} />
            Estudiantes
          </button>
        </div>

        {pestana === "mentores" && esGeneral ? (
          <GestionMentores />
        ) : (<>
        {/* Listado */}

        <section className="overflow-hidden rounded-xl border border-[#E9E3D6] bg-[#FCFAF6]">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E9E3D6] px-5 py-5 md:px-6">
            <div>
              <h2 className="text-[21px] font-semibold">
                {esAdministradores
                  ? "Cuentas administrativas"
                  : "Cuentas de estudiantes"}
              </h2>

              <p className="mt-1 text-[14px] text-[#716C65]">
                {cargando
                  ? "Cargando cuentas..."
                  : `${listaActual.length} registros encontrados`}
              </p>
            </div>

            {esAdministradores && esGeneral && (
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  className={secundario}
                  disabled={accionesBloqueadas}
                  onClick={() => setModal("asignar")}
                >
                  <UserCheck size={18} />
                  Asignar administrador
                </button>

                <button
                  type="button"
                  className={principal}
                  disabled={accionesBloqueadas}
                  onClick={() => setModal("nuevo")}
                >
                  <Plus size={19} />
                  Nuevo administrador
                </button>
              </div>
            )}

            {!esAdministradores && esGeneral && (
              <Link
                href="/cuenta/nuevo?perfil=perfiles_estudiante&auth=auth_estudiante"
                className={principal}
              >
                <Plus size={19} />
                Nuevo estudiante
              </Link>
            )}
          </div>

          {/* Búsqueda y filtros */}

          <div
            className={`grid grid-cols-1 gap-4 border-b border-[#E9E3D6] p-5 md:p-6 ${
              esAdministradores
                ? "lg:grid-cols-[minmax(0,1fr)_260px_210px]"
                : "md:grid-cols-[minmax(0,1fr)_290px]"
            }`}
          >
            <div>
              <label
                htmlFor="buscar-cuentas"
                className="mb-2 block text-[14px] font-semibold"
              >
                Buscar cuenta
              </label>

              <div className="relative">
                <Search
                  size={20}
                  className="pointer-events-none absolute left-4 top-[14px] text-[#716C65]"
                />

                <input
                  id="buscar-cuentas"
                  type="search"
                  value={busqueda}
                  onChange={e => setBusqueda(e.target.value)}
                  placeholder="Nombre, correo o carrera"
                  className={`${control} pl-12`}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="filtro-carrera"
                className="mb-2 block text-[14px] font-semibold"
              >
                Carrera
              </label>

              {esGeneral ? (
                <select
                  id="filtro-carrera"
                  value={carreraFiltro}
                  onChange={e =>
                    setCarreraFiltro(e.target.value)
                  }
                  className={control}
                >
                  <option value="todas">
                    Todas las carreras
                  </option>

                  {carreras.map(carrera => (
                    <option
                      key={carrera.id}
                      value={String(carrera.id)}
                    >
                      {carrera.nombre}
                    </option>
                  ))}
                </select>
              ) : (
                <div className="flex min-h-[48px] items-center gap-2 rounded-lg border border-[#E9E3D6] bg-[#F3EDE0] px-4 text-[14px]">
                  <GraduationCap
                    size={18}
                    className="shrink-0 text-[#7D1914]"
                  />

                  {perfilAdmin
                    ? nombreCarrera(perfilAdmin.carrera_id)
                    : "Mi carrera"}
                </div>
              )}
            </div>

            {esAdministradores && (
              <div>
                <label
                  htmlFor="filtro-estado"
                  className="mb-2 block text-[14px] font-semibold"
                >
                  Estado de gestión
                </label>

                <select
                  id="filtro-estado"
                  value={estadoFiltro}
                  onChange={e =>
                    setEstadoFiltro(e.target.value)
                  }
                  className={control}
                >
                  <option value="todos">
                    Todos los estados
                  </option>

                  <option value="En gestión">
                    En gestión
                  </option>

                  <option value="Disponible">
                    Disponible
                  </option>

                  <option value="Institucional">
                    Institucional
                  </option>

                  <option value="Acceso pendiente">
                    Acceso pendiente
                  </option>

                  <option value="Actualización pendiente">
                    Actualización pendiente
                  </option>

                  <option value="Eliminación pendiente">
                    Eliminación pendiente
                  </option>
                </select>
              </div>
            )}
          </div>

          {/* Contenido */}

          {cargando ? (
            <div
              role="status"
              className="px-6 py-16 text-center text-[#716C65]"
            >
              Cargando información...
            </div>
          ) : !perfilAdmin ? (
            <EstadoVacio
              icono={ShieldCheck}
              titulo="Información no disponible"
              descripcion="Actualice la página o vuelva a iniciar sesión."
            />
          ) : esAdministradores ? (
            errorAdministradores ? (
              <div className="p-6">
                <Mensaje texto={errorAdministradores} />
              </div>
            ) : administradoresFiltrados.length === 0 ? (
              <EstadoVacio
                icono={ShieldCheck}
                titulo="No se encontraron administradores"
                descripcion="Registre un administrador o modifique los filtros."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[800px] border-collapse text-left">
                  <thead className="bg-[#F3EDE0] text-[14px] text-[#716C65]">
                    <tr>
                      <th className="px-6 py-4 font-semibold">
                        Administrador
                      </th>

                      <th className="px-5 py-4 font-semibold">
                        Carrera asignada
                      </th>

                      <th className="px-5 py-4 font-semibold">
                        Estado de gestión
                      </th>

                      <th className="px-6 py-4 text-right font-semibold">
                        Acciones
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    {registrosPagina.map(admin => {
                      const general =
                        admin.rol === "admin_general";

                      const asignadas =
                        admin.carrera_ids ?? [];

                      return (
                        <tr
                          key={admin.id}
                          className="border-t border-[#E9E3D6] transition-colors hover:bg-[#F3EDE0]/40"
                        >
                          <td className="px-6 py-5">
                            <div className="flex items-center gap-3">
                              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#F2ECE2] text-[#7D1914]">
                                {general ? (
                                  <ShieldCheck size={21} />
                                ) : (
                                  <UserRound size={21} />
                                )}
                              </div>

                              <div className="min-w-0">
                                <p className="text-[16px] font-semibold">
                                  {admin.nombre || "Sin nombre"}
                                </p>

                                <p className="break-all text-[14px] text-[#716C65]">
                                  {admin.correo}
                                </p>

                                <p className="mt-1 text-[12px] text-[#716C65]">
                                  {general
                                    ? "Administrador general"
                                    : "Administrador por carrera"}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="px-5 py-5">
                            {general ? (
                              <span className="text-[14px]">
                                Ámbito institucional
                              </span>
                            ) : asignadas.length > 0 ? (
                              <div className="flex flex-wrap gap-2">
                                {asignadas.map(id => (
                                  <span
                                    key={id}
                                    className="rounded-md border border-[#E6D9CB] bg-[#F3EDE0] px-3 py-2 text-[13px]"
                                  >
                                    {nombreCarrera(id)}
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <span className="text-[14px] text-[#716C65]">
                                Sin asignación
                              </span>
                            )}
                          </td>

                          <td className="px-5 py-5">
                            <EstadoGestion admin={admin} />
                          </td>

                          <td className="px-6 py-5 text-right">
                            {!general ? (
                              <Link
                                href={`/cuenta/administradores/detalle?id=${encodeURIComponent(admin.id)}`}
                                className={secundario}
                              >
                                <Eye size={17} />
                                Ver detalle
                              </Link>
                            ) : (
                              <span className="text-[#716C65]">
                                —
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )
          ) : errorEstudiantes ? (
            <div className="p-6">
              <Mensaje texto={errorEstudiantes} />
            </div>
          ) : estudiantesFiltrados.length === 0 ? (
            <EstadoVacio
              icono={UsersRound}
              titulo="No se encontraron estudiantes"
              descripcion="Modifique los filtros de búsqueda."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] border-collapse text-left">
                <thead className="bg-[#F5F0E9] text-[14px] text-[#625C56]">
                  <tr>
                    <th className="px-6 py-4 font-semibold">
                      Estudiante
                    </th>

                    <th className="px-5 py-4 font-semibold">
                      Carrera profesional
                    </th>

                    <th className="px-5 py-4 font-semibold">
                      Vinculación
                    </th>

                    <th className="px-6 py-4 text-right font-semibold">
                      Acciones
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {registrosPagina.map(estudiante => {
                    const acceso = relacion(
                      estudiante.auth_estudiante
                    );

                    const carrera = carreras.find(
                      c =>
                        String(c.id) ===
                        String(estudiante.carrera_id)
                    );

                    const vinculado =
                      estudiante.carrera_id != null &&
                      Boolean(carrera);

                    const authId =
                      acceso?.id ?? estudiante.auth_id;

                    return (
                      <tr
                        key={estudiante.id}
                        className="border-t border-[#ECE4DA]"
                      >
                        <td className="px-6 py-5">
                          <p className="text-[16px] font-semibold">
                            {estudiante.nombres}{" "}
                            {estudiante.apellidos}
                          </p>

                          <p className="mt-1 text-[14px] text-[#625C56]">
                            {acceso?.correo || "Sin correo"}
                          </p>
                        </td>

                        <td className="px-5 py-5 text-[15px]">
                          <p>
                            {nombreCarrera(
                              estudiante.carrera_id,
                              estudiante.carrera
                            )}
                          </p>

                          <p className="mt-1 text-[13px] text-[#625C56]">
                            {carrera
                              ? nombreFacultad(
                                  carrera.facultad_id
                                )
                              : estudiante.facultad ||
                                "Sin facultad"}
                          </p>
                        </td>

                        <td className="px-5 py-5">
                          <span
                            className={`inline-flex rounded-md px-3 py-2 text-[13px] font-semibold ${
                              vinculado
                                ? "bg-[#E7F1E9] text-[#285D3E]"
                                : "bg-[#F3EBDD] text-[#79612A]"
                            }`}
                          >
                            {vinculado
                              ? "Carrera asignada"
                              : "Pendiente"}
                          </span>
                        </td>

                        <td className="px-6 py-5">
                          <div className="flex justify-end gap-2">
                            {authId && (
                              <Link
                                href={`/cuenta/editar?id=${encodeURIComponent(authId)}&perfil=perfiles_estudiante&auth=auth_estudiante`}
                                className={`${secundario} text-[#7D1914]`}
                              >
                                <Pencil size={17} />
                                Editar
                              </Link>
                            )}

                            <button
                              type="button"
                              disabled
                              title="La eliminación de cuentas se encuentra temporalmente deshabilitada."
                              className={secundario}
                            >
                              <Trash2 size={17} />
                              Eliminar
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <Paginacion
            pagina={paginaSegura}
            totalPaginas={totalPaginas}
            cambiarPagina={setPagina}
          />
        </section>

        {esAdministradores && esGeneral && (
          <div className="mt-5 flex items-start gap-3 rounded-xl border border-[#E9E3D6] bg-[#FCFAF6] px-5 py-4">
            <Building2
              size={21}
              className="mt-0.5 shrink-0 text-[#7D1914]"
            />

            <p className="text-[14px] leading-relaxed text-[#716C65]">
              Cada administrador podrá gestionar una carrera
              a la vez. Las cuentas sin asignación permanecerán
              disponibles para futuras gestiones.
            </p>
          </div>
        )}

        </>)}

        {modal === "nuevo" && esGeneral && (
          <ModalNuevoAdministrador
            carreras={carrerasDisponibles}
            cerrar={() => setModal(null)}
            registrado={operacionCorrecta}
          />
        )}

        {modal === "asignar" && esGeneral && (
          <ModalAsignarAdministrador
            administradores={administradoresDisponibles}
            carreras={carrerasDisponibles}
            cerrar={() => setModal(null)}
            registrado={operacionCorrecta}
          />
        )}

      </div>
    </main>
  );
}
