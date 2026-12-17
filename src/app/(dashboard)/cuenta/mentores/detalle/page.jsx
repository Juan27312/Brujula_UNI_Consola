"use client";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  UserRound,
  GraduationCap,
  History,
  Pencil,
  RefreshCw,
  Trash2,
  UserCheck,
  LogOut,
} from "lucide-react";
import {
  solicitar,
  carrerasActivas,
  Aviso,
  Campo,
  Selector,
  Modal,
  Password,
  Estado,
  boton,
  principal,
  control,
  tarjeta,
} from "../GestionMentores";
const volver = "/cuenta?pestana=mentores";
const fecha = (v) => {
  if (!v) return "—";
  const d = new Date(v);
  return Number.isNaN(d.getTime())
    ? "—"
    : new Intl.DateTimeFormat("es-PE", {
        dateStyle: "medium",
        timeZone: "America/Lima",
      }).format(d);
};
function Detalle() {
  const id = useSearchParams().get("id"),
    router = useRouter();
  const [mentor, setMentor] = useState(null),
    [carreras, setCarreras] = useState([]),
    [historial, setHistorial] = useState([]),
    [validacion, setValidacion] = useState(null);
  const [cargando, setCargando] = useState(true),
    [error, setError] = useState(""),
    [errorHistorial, setErrorHistorial] = useState(""),
    [aviso, setAviso] = useState("");
  const [modal, setModal] = useState(null),
    [ocupado, setOcupado] = useState(false),
    [errorModal, setErrorModal] = useState("");
  const [nombre, setNombre] = useState(""),
    [correo, setCorreo] = useState(""),
    [password, setPassword] = useState(""),
    [carrera, setCarrera] = useState(""),
    [motivo, setMotivo] = useState(""),
    [confirmar, setConfirmar] = useState(false);
  const seq = useRef(0),
    lock = useRef(false);
  const cargar = useCallback(async () => {
    const n = ++seq.current;
    setCargando(true);
    setError("");
    setErrorHistorial("");
    setValidacion(null);
    setHistorial([]);
    try {
      if (
        !id ||
        !/^\d+$/.test(id) ||
        !Number.isSafeInteger(Number(id)) ||
        Number(id) <= 0
      )
        throw new Error("No se identificó la cuenta del mentor.");
      const datos = await solicitar({ accion: "listar" });
      if (n !== seq.current) return;
      const m = datos.mentores?.find((x) => String(x.id) === id);
      if (!m) throw new Error("No se encontró al mentor.");
      setMentor(m);
      setCarreras(carrerasActivas(datos));
      const [h, v] = await Promise.allSettled([
        solicitar({ accion: "historial", mentor_id: Number(id) }),
        solicitar({ accion: "validar_eliminacion", mentor_id: Number(id) }),
      ]);
      if (n !== seq.current) return;
      if (h.status === "fulfilled")
        setHistorial(Array.isArray(h.value.historial) ? h.value.historial : []);
      else setErrorHistorial(h.reason.message);
      if (v.status === "fulfilled") setValidacion(v.value);
    } catch (e) {
      if (n === seq.current) {
        setMentor(null);
        setError(e.message);
      }
    } finally {
      if (n === seq.current) setCargando(false);
    }
  }, [id]);
  useEffect(() => {
    cargar();
    return () => {
      seq.current++;
    };
  }, [cargar]);
  const bloqueado = ["Edición pendiente", "Eliminación pendiente"].includes(
      mentor?.estado,
    ),
    pendiente = mentor?.estado === "Eliminación pendiente";
  const enGestion = mentor?.carrera_id != null || mentor?.gestion_id != null;
  const puedeEliminar =
    !!mentor &&
    !enGestion &&
    !bloqueado &&
    validacion?.cumple_validacion_previa === true;
  const deshabilitado = cargando || ocupado || bloqueado;
  function abrir(tipo) {
    setModal(tipo);
    setNombre(mentor.nombre ?? "");
    setCorreo(mentor.correo ?? "");
    setPassword("");
    setCarrera("");
    setMotivo("");
    setConfirmar(false);
    setErrorModal("");
    setAviso("");
  }
  function cerrar() {
    if (lock.current) return;
    setModal(null);
    setPassword("");
  }
  async function guardar(e) {
    e.preventDefault();
    if (lock.current || !mentor || cargando) return;
    if (modal !== "editar" && modal !== "asignar_carrera" && !confirmar) return;
    lock.current = true;
    setOcupado(true);
    setErrorModal("");
    try {
      const body = { accion: modal, mentor_id: Number(id), confirmar };
      if (modal === "editar") {
        if (password && new TextEncoder().encode(password).length > 72)
          throw new Error("La contraseña no debe superar 72 bytes.");
        Object.assign(body, {
          nombre: nombre.trim(),
          correo: correo.trim().toLowerCase(),
          password,
        });
      }
      if (modal === "asignar_carrera") body.carrera_id = Number(carrera);
      if (modal === "desactivar" || modal === "finalizar_gestion")
        body.motivo = motivo.trim();
      const d = await solicitar(body);
      setModal(null);
      setPassword("");
      if (["eliminar", "recuperar_eliminacion"].includes(modal)) {
        router.push(volver);
        return;
      }
      setAviso(d.mensaje ?? "Operación realizada correctamente.");
      await cargar();
    } catch (e) {
      setErrorModal(e.message);
      await cargar();
    } finally {
      lock.current = false;
      setOcupado(false);
    }
  }
  const titulos = {
    editar: "Editar datos del mentor",
    asignar_carrera: "Asignar carrera",
    finalizar_gestion: "Finalizar gestión",
    desactivar: "Desactivar mentor",
    reactivar: "Reactivar mentor",
    eliminar: "Eliminar cuenta",
    recuperar_eliminacion: "Continuar eliminación",
  };
  return (
    <main className="min-h-full bg-[#F7F4EC] px-5 py-8 text-[#262525] md:px-8 lg:px-10">
      <div className="mx-auto max-w-[1200px] space-y-6">
        <Link
          href={volver}
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#716C65] hover:text-[#7D1914]"
        >
          <ArrowLeft size={19} />
          Volver a Gestión de cuentas
        </Link>
        <Aviso texto={aviso} exito />
        <Aviso texto={error} />
        {!mentor ? (
          <div className={`${tarjeta} p-10 text-center`} role="status">
            {cargando ? (
              "Cargando datos del mentor..."
            ) : (
              <button className={boton} onClick={cargar}>
                Reintentar
              </button>
            )}
          </div>
        ) : (
          <>
            <header className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-[#EFE7D4] text-[#7D1914]">
                  <UserRound size={30} />
                </div>
                <div>
                  <p className="text-xs font-bold tracking-wider text-[#7D1914]">
                    MENTOR
                  </p>
                  <h1 className="text-[28px] font-bold">{mentor.nombre}</h1>
                  <p className="text-sm text-[#716C65]">
                    {mentor.carrera ?? "Sin asignación"}
                  </p>
                </div>
              </div>
              <button
                className={boton}
                disabled={cargando || ocupado}
                onClick={cargar}
              >
                <RefreshCw
                  size={18}
                  className={cargando ? "animate-spin" : ""}
                />
                Actualizar
              </button>
            </header>
            {mentor.estado === "Edición pendiente" && (
              <Aviso texto="La cuenta tiene una edición pendiente. Requiere revisión administrativa antes de continuar." />
            )}
            {pendiente && (
              <Aviso texto="La eliminación quedó pendiente. Puede continuarla desde la sección inferior." />
            )}
            <div className="grid gap-5 lg:grid-cols-2">
              <section className={tarjeta}>
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E9E3D6] p-5">
                  <h2 className="flex items-center gap-2 text-lg font-semibold">
                    <UserRound size={22} className="text-[#7D1914]" />
                    Datos de la cuenta
                  </h2>
                  <button
                    className={boton}
                    disabled={deshabilitado}
                    onClick={() => abrir("editar")}
                  >
                    <Pencil size={17} />
                    Editar datos
                  </button>
                </div>
                <div className="space-y-5 p-6">
                  <div>
                    <p className="text-xs text-[#716C65]">Nombre completo</p>
                    <p className="mt-1 font-semibold">{mentor.nombre}</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#716C65]">Correo electrónico</p>
                    <p className="mt-1 break-all">{mentor.correo}</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#716C65]">Rol</p>
                    <p className="mt-1">Mentor</p>
                  </div>
                </div>
              </section>
              <section className={tarjeta}>
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E9E3D6] p-5">
                  <h2 className="flex items-center gap-2 text-lg font-semibold">
                    <GraduationCap size={22} className="text-[#7D1914]" />
                    Gestión actual
                  </h2>
                  <Estado mentor={mentor} />
                </div>
                <div className="space-y-5 p-6">
                  <div>
                    <p className="text-xs text-[#716C65]">Carrera asignada</p>
                    <p className="mt-1 text-lg font-semibold">
                      {mentor.carrera ?? "Sin asignación"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#716C65]">
                      Estudiantes asignados
                    </p>
                    <p className="mt-1 font-semibold">
                      {mentor.total_estudiantes ?? 0}
                    </p>
                  </div>
                  {enGestion && (
                    <div>
                      <p className="text-xs text-[#716C65]">
                        Inicio de gestión
                      </p>
                      <p>{fecha(mentor.fecha_inicio)}</p>
                    </div>
                  )}
                  <div className="border-t border-[#E9E3D6] pt-4">
                    {enGestion ? (
                      <>
                        <button
                          className={boton}
                          disabled={
                            deshabilitado ||
                            Number(mentor.total_estudiantes) > 0
                          }
                          onClick={() => abrir("finalizar_gestion")}
                        >
                          <LogOut size={18} />
                          Finalizar gestión
                        </button>
                        {Number(mentor.total_estudiantes) > 0 && (
                          <p className="mt-2 text-sm text-[#716C65]">
                            Primero debe gestionar el cambio de mentor de los
                            estudiantes asignados.
                          </p>
                        )}
                      </>
                    ) : mentor.estado === "Disponible" ? (
                      <button
                        className={principal}
                        disabled={deshabilitado || !carreras.length}
                        onClick={() => abrir("asignar_carrera")}
                      >
                        <UserCheck size={18} />
                        Asignar carrera
                      </button>
                    ) : (
                      <p className="text-sm text-[#716C65]">
                        No hay acciones de asignación disponibles.
                      </p>
                    )}
                  </div>
                </div>
              </section>
            </div>
            <section className={`${tarjeta} overflow-hidden`}>
              <h2 className="flex items-center gap-2 border-b border-[#E9E3D6] p-5 text-lg font-semibold">
                <History size={22} className="text-[#7D1914]" />
                Historial de gestiones
              </h2>
              {cargando ? (
                <p className="p-6">Cargando historial...</p>
              ) : errorHistorial ? (
                <div className="p-5">
                  <Aviso texto={errorHistorial} />
                </div>
              ) : !historial.length ? (
                <p className="p-6 text-sm text-[#716C65]">
                  Este mentor todavía no registra períodos de gestión.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[650px] text-left">
                    <thead className="bg-[#F3EDE0] text-sm text-[#716C65]">
                      <tr>
                        {["Carrera", "Inicio", "Finalización", "Estado"].map(
                          (x) => (
                            <th key={x} className="p-4">
                              {x}
                            </th>
                          ),
                        )}
                      </tr>
                    </thead>
                    <tbody>
                      {historial.map((h) => (
                        <tr key={h.id} className="border-t border-[#E9E3D6]">
                          <td className="p-4">
                            {h.carrera ??
                              carreras.find(
                                (c) => String(c.id) === String(h.carrera_id),
                              )?.nombre ??
                              "Carrera no disponible"}
                          </td>
                          <td className="p-4">{fecha(h.fecha_inicio)}</td>
                          <td className="p-4">{fecha(h.fecha_fin)}</td>
                          <td className="p-4">
                            {h.fecha_fin ? "Finalizada" : "En gestión"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
            <section
              className={`${tarjeta} flex flex-wrap items-center justify-between gap-4 p-6`}
            >
              <div className="max-w-[740px]">
                <h2 className="font-semibold">Estado de la cuenta</h2>
                <p className="mt-2 text-sm text-[#716C65]">
                  {mentor.activo
                    ? "Desactivar conserva la cuenta y el historial. Primero debe finalizar cualquier gestión vigente."
                    : (mentor.motivo_desactivacion ??
                      "La cuenta está desactivada.")}
                </p>
              </div>
              <button
                className={boton}
                disabled={
                  deshabilitado ||
                  enGestion ||
                  (!mentor.activo && !mentor.tiene_acceso)
                }
                onClick={() =>
                  abrir(mentor.activo ? "desactivar" : "reactivar")
                }
              >
                {mentor.activo ? "Desactivar cuenta" : "Reactivar cuenta"}
              </button>
            </section>
            <section
              className={`${tarjeta} flex flex-wrap items-center justify-between gap-4 p-6`}
            >
              <div className="max-w-[740px]">
                <h2 className="font-semibold">Eliminación de cuenta</h2>
                <p className="mt-2 text-sm text-[#716C65]">
                  {pendiente
                    ? "Continúe la eliminación pendiente."
                    : (validacion?.mensaje ??
                      "No se ha podido verificar la posibilidad de eliminar la cuenta.")}
                </p>
              </div>
              <button
                className={`${boton} text-[#943B3B]`}
                disabled={cargando || ocupado || (!pendiente && !puedeEliminar)}
                onClick={() =>
                  abrir(pendiente ? "recuperar_eliminacion" : "eliminar")
                }
              >
                <Trash2 size={18} />
                {pendiente ? "Continuar eliminación" : "Eliminar cuenta"}
              </button>
            </section>
          </>
        )}
        {modal && mentor && (
          <Modal titulo={titulos[modal]} cerrar={cerrar} ocupado={ocupado}>
            <form onSubmit={guardar}>
              <div className="space-y-6 p-6">
                {modal === "editar" ? (
                  <>
                    <Campo
                      id="editar-mentor-nombre"
                      etiqueta="Nombre completo *"
                      value={nombre}
                      onChange={(e) => setNombre(e.target.value)}
                      required
                      maxLength={150}
                      disabled={ocupado}
                    />
                    <Campo
                      id="editar-mentor-correo"
                      etiqueta="Correo electrónico *"
                      type="email"
                      value={correo}
                      onChange={(e) => setCorreo(e.target.value)}
                      required
                      maxLength={254}
                      disabled={ocupado || !mentor.tiene_acceso}
                    />
                    {mentor.tiene_acceso && (
                      <Password
                        valor={password}
                        cambiar={setPassword}
                        disabled={ocupado}
                      />
                    )}
                  </>
                ) : modal === "asignar_carrera" ? (
                  <Selector
                    id="asignar-mentor-carrera"
                    etiqueta="Carrera"
                    value={carrera}
                    onChange={(e) => setCarrera(e.target.value)}
                    required
                    disabled={ocupado}
                  >
                    <option value="">Seleccione una carrera</option>
                    {carreras.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nombre}
                      </option>
                    ))}
                  </Selector>
                ) : (
                  <>
                    <p className="leading-relaxed">
                      {modal === "finalizar_gestion"
                        ? `¿Desea finalizar la gestión de ${mentor.nombre}? Conservará su cuenta e historial.`
                        : modal === "desactivar"
                          ? `¿Desea desactivar la cuenta de ${mentor.nombre}? Se conservará su historial.`
                          : modal === "reactivar"
                            ? `¿Desea reactivar la cuenta de ${mentor.nombre}?`
                            : `Se eliminarán definitivamente la cuenta de ${mentor.nombre} y sus credenciales asociadas.`}
                    </p>
                    {["finalizar_gestion", "desactivar"].includes(modal) && (
                      <label className="block text-sm font-semibold">
                        Motivo {modal === "desactivar" ? "*" : "(opcional)"}
                        <textarea
                          className={`${control} mt-2 min-h-[100px] py-3`}
                          value={motivo}
                          onChange={(e) => setMotivo(e.target.value)}
                          required={modal === "desactivar"}
                          maxLength={2000}
                          disabled={ocupado}
                        />
                      </label>
                    )}
                    <label className="flex items-center gap-3 text-sm">
                      <input
                        type="checkbox"
                        checked={confirmar}
                        onChange={(e) => setConfirmar(e.target.checked)}
                        disabled={ocupado}
                        className="h-5 w-5 accent-[#7D1914]"
                      />
                      Confirmo esta operación.
                    </label>
                  </>
                )}
                <Aviso texto={errorModal} />
              </div>
              <div className="flex justify-end gap-3 border-t border-[#E9E3D6] p-5">
                <button
                  type="button"
                  className={boton}
                  onClick={cerrar}
                  disabled={ocupado}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className={principal}
                  disabled={
                    ocupado ||
                    cargando ||
                    (!["editar", "asignar_carrera"].includes(modal) &&
                      !confirmar)
                  }
                >
                  {ocupado
                    ? "Procesando..."
                    : modal === "editar"
                      ? "Guardar cambios"
                      : "Confirmar"}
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
    <Suspense fallback={<p className="p-8">Cargando información...</p>}>
      <Detalle />
    </Suspense>
  );
}
