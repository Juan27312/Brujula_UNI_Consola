"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabaseClient";
import {
  Plus,
  UsersRound,
  UserCheck,
  Eye,
  EyeOff,
  Search,
  X,
  RefreshCw,
} from "lucide-react";

export const control =
  "min-h-[48px] w-full rounded-lg border border-[#E9E3D6] bg-white px-4 text-[15px] text-[#262525] outline-none focus:border-[#7D1914] focus:ring-2 focus:ring-[#7D1914]/10 disabled:opacity-50";
export const boton =
  "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[#E9E3D6] bg-white px-4 text-[14px] font-semibold text-[#514943] hover:border-[#7D1914] disabled:opacity-50 disabled:cursor-not-allowed";
export const principal =
  "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#7D1914] px-4 text-[14px] font-semibold text-white hover:bg-[#60110E] disabled:opacity-50 disabled:cursor-not-allowed";
export const tarjeta = "rounded-xl border border-[#E9E3D6] bg-[#FCFAF6]";
export async function solicitar(body) {
  const {
    data: { session },
    error: e,
  } = await supabase.auth.getSession();
  if (e || !session?.access_token)
    throw new Error("Su sesión ha finalizado. Inicie sesión nuevamente.");
  const { data, error } = await supabase.functions.invoke("brujula-mentores", {
    method: "POST",
    headers: { Authorization: `Bearer ${session.access_token}` },
    body,
  });
  if (error || data?.ok !== true) {
    let mensaje = data?.mensaje;
    try {
      if (error?.context) mensaje = (await error.context.json())?.mensaje;
    } catch {}
    throw new Error(
      typeof mensaje === "string" &&
        mensaje.length < 500 &&
        !/sqlstate|constraint|postgres|stack trace|auth_uid/i.test(mensaje)
        ? mensaje
        : "No se pudo completar la operación. Actualice el listado e inténtelo nuevamente.",
    );
  }
  return data;
}
export function carrerasActivas(datos) {
  const ids = new Set(
    (datos.facultades ?? []).filter((f) => f.activo).map((f) => String(f.id)),
  );
  return (datos.carreras ?? []).filter(
    (c) => c.activo && ids.has(String(c.facultad_id)),
  );
}
export function Aviso({ texto, exito = false }) {
  return texto ? (
    <p
      role={exito ? "status" : "alert"}
      className={`rounded-lg border p-4 text-sm ${exito ? "border-[#BCD8C5] bg-[#EDF7F0] text-[#285D3E]" : "border-[#E4C1C1] bg-[#FBEEEE] text-[#943B3B]"}`}
    >
      {texto}
    </p>
  ) : null;
}
export function Campo({ id, etiqueta, ...props }) {
  return (
    <div className="relative">
      <input
        {...props}
        id={id}
        placeholder=" "
        className={`${control} peer min-h-[54px]`}
      />
      <label
        htmlFor={id}
        className="pointer-events-none absolute -top-2.5 left-3 bg-white px-1 text-[12px] text-[#716C65] transition-all peer-placeholder-shown:top-4 peer-placeholder-shown:text-[15px] peer-focus:-top-2.5 peer-focus:text-[12px] peer-focus:text-[#7D1914]"
      >
        {etiqueta}
      </label>
    </div>
  );
}
export function Selector({ id, etiqueta, children, ...props }) {
  return (
    <div className="relative">
      <label
        htmlFor={id}
        className="absolute -top-2.5 left-3 bg-white px-1 text-xs text-[#716C65]"
      >
        {etiqueta}
      </label>
      <select id={id} {...props} className={control}>
        {children}
      </select>
    </div>
  );
}
export function Modal({ titulo, cerrar, ocupado, children }) {
  const ref = useRef(null);
  const bloqueado = useRef(ocupado);
  bloqueado.current = ocupado;
  useEffect(() => {
    const dialog = ref.current;
    const anterior = document.activeElement;
    dialog.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      dialog.close();
      document.body.style.overflow = overflow;
      anterior?.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        if (!bloqueado.current) cerrar();
      }}
      className="m-auto max-h-[90vh] w-[calc(100%-2rem)] max-w-[620px] overflow-y-auto rounded-2xl bg-white p-0 text-[#262525] shadow-2xl backdrop:bg-black/60"
      aria-labelledby="mentor-modal-titulo"
    >
      <div className="flex items-center justify-between border-b border-[#E9E3D6] p-6">
        <h2 id="mentor-modal-titulo" className="text-xl font-bold">
          {titulo}
        </h2>
        <button
          type="button"
          aria-label="Cerrar"
          disabled={ocupado}
          onClick={cerrar}
        >
          <X size={22} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function Estado({ mentor }) {
  return (
    <span
      className={`inline-flex rounded-md px-3 py-2 text-xs font-semibold ${mentor.estado === "En gestión" ? "bg-[#E7F1E9] text-[#285D3E]" : mentor.estado === "Disponible" ? "bg-[#F5ECD8] text-[#87662F]" : "bg-[#F3EDE0] text-[#716C65]"}`}
    >
      {mentor.estado}
    </span>
  );
}
export function Password({ valor, cambiar, disabled, required = false }) {
  const [visible, setVisible] = useState(false);
  return (
    <div>
      <div className="relative">
        <Campo
          id="mentor-password"
          etiqueta={
            required ? "Contraseña inicial *" : "Nueva contraseña (opcional)"
          }
          type={visible ? "text" : "password"}
          value={valor}
          onChange={(e) => cambiar(e.target.value)}
          minLength={8}
          maxLength={72}
          required={required}
          disabled={disabled}
          autoComplete="new-password"
        />
        <button
          type="button"
          disabled={disabled}
          aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
          onClick={() => setVisible((v) => !v)}
          className="absolute right-3 top-4 bg-white text-[#716C65]"
        >
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
      <p className="mt-2 text-xs text-[#716C65]">
        {required
          ? "Mínimo 8 caracteres."
          : "Deje vacío para conservar la contraseña actual."}
      </p>
    </div>
  );
}
const normalizar = (v) =>
  String(v ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
export default function GestionMentores() {
  const [datos, setDatos] = useState({
    mentores: [],
    carreras: [],
    facultades: [],
  });
  const [cargando, setCargando] = useState(true),
    [error, setError] = useState(""),
    [aviso, setAviso] = useState("");
  const [busqueda, setBusqueda] = useState(""),
    [filtro, setFiltro] = useState(""),
    [estado, setEstado] = useState(""),
    [pagina, setPagina] = useState(1);
  const [modal, setModal] = useState(null),
    [ocupado, setOcupado] = useState(false),
    [errorModal, setErrorModal] = useState("");
  const [nombre, setNombre] = useState(""),
    [correo, setCorreo] = useState(""),
    [password, setPassword] = useState(""),
    [carrera, setCarrera] = useState(""),
    [mentor, setMentor] = useState("");
  const secuencia = useRef(0),
    lock = useRef(false);
  const cargar = useCallback(async () => {
    const n = ++secuencia.current;
    setCargando(true);
    setError("");
    try {
      const d = await solicitar({ accion: "listar" });
      if (n === secuencia.current) setDatos(d);
    } catch (e) {
      if (n === secuencia.current) setError(e.message);
    } finally {
      if (n === secuencia.current) setCargando(false);
    }
  }, []);
  useEffect(() => {
    cargar();
    window.addEventListener("brujula:mentores-actualizar", cargar);
    return () => {
      secuencia.current++;
      window.removeEventListener("brujula:mentores-actualizar", cargar);
    };
  }, [cargar]);
  const mentores = datos.mentores ?? [],
    disponibles = mentores.filter(
      (m) => m.estado === "Disponible" && m.activo && m.tiene_acceso,
    ),
    carreras = carrerasActivas(datos);
  const filtrados = mentores.filter(
    (m) =>
      (!busqueda ||
        normalizar(`${m.nombre} ${m.correo} ${m.carrera ?? ""}`).includes(
          normalizar(busqueda),
        )) &&
      (!filtro || String(m.carrera_id) === filtro) &&
      (!estado || m.estado === estado),
  );
  const total = Math.max(1, Math.ceil(filtrados.length / 10)),
    actual = Math.min(pagina, total);
  function abrir(tipo) {
    setModal(tipo);
    setNombre("");
    setCorreo("");
    setPassword("");
    setCarrera("");
    setMentor("");
    setErrorModal("");
    setAviso("");
  }
  async function guardar(e) {
    e.preventDefault();
    if (lock.current) return;
    lock.current = true;
    setOcupado(true);
    setErrorModal("");
    try {
      if (modal === "nuevo" && new TextEncoder().encode(password).length > 72)
        throw new Error("La contraseña no debe superar 72 bytes.");
      const d = await solicitar(
        modal === "nuevo"
          ? {
              accion: "registrar",
              nombre: nombre.trim(),
              correo: correo.trim().toLowerCase(),
              password,
              carrera_id: carrera ? Number(carrera) : null,
            }
          : {
              accion: "asignar_carrera",
              mentor_id: Number(mentor),
              carrera_id: Number(carrera),
            },
      );
      setModal(null);
      setPassword("");
      setAviso(d.mensaje ?? "Operación realizada correctamente.");
      await cargar();
    } catch (e) {
      setErrorModal(e.message);
    } finally {
      lock.current = false;
      setOcupado(false);
    }
  }
  return (
    <section className={`${tarjeta} overflow-hidden`}>
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E9E3D6] p-6">
        <div>
          <h2 className="text-[21px] font-semibold">Cuentas de mentores</h2>
          <p className="mt-1 text-sm text-[#716C65]">
            {cargando
              ? "Cargando cuentas..."
              : `${filtrados.length} registros encontrados`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            className={boton}
            onClick={() => abrir("asignar")}
            disabled={
              cargando || !!error || !disponibles.length || !carreras.length
            }
          >
            <UserCheck size={18} />
            Asignar mentor
          </button>
          <button
            className={principal}
            onClick={() => abrir("nuevo")}
            disabled={cargando || !!error}
          >
            <Plus size={18} />
            Nuevo mentor
          </button>
        </div>
      </div>
      <div className="grid gap-4 border-b border-[#E9E3D6] p-6 md:grid-cols-[minmax(0,1fr)_240px_200px]">
        <label className="text-sm font-semibold">
          Buscar cuenta
          <div className="relative mt-2">
            <Search
              size={19}
              className="absolute left-3 top-3.5 text-[#716C65]"
            />
            <input
              className={`${control} pl-10`}
              value={busqueda}
              onChange={(e) => {
                setBusqueda(e.target.value);
                setPagina(1);
              }}
              placeholder="Nombre, correo o carrera"
              type="search"
            />
          </div>
        </label>
        <label className="text-sm font-semibold">
          Carrera
          <select
            className={`${control} mt-2`}
            value={filtro}
            onChange={(e) => {
              setFiltro(e.target.value);
              setPagina(1);
            }}
          >
            <option value="">Todas las carreras</option>
            {(datos.carreras ?? []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-semibold">
          Estado
          <select
            className={`${control} mt-2`}
            value={estado}
            onChange={(e) => {
              setEstado(e.target.value);
              setPagina(1);
            }}
          >
            <option value="">Todos los estados</option>
            {[
              "Disponible",
              "En gestión",
              "Desactivado",
              "Sin acceso",
              "Edición pendiente",
              "Eliminación pendiente",
            ].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
      </div>
      {aviso && (
        <div className="p-4">
          <Aviso texto={aviso} exito />
        </div>
      )}
      {cargando ? (
        <p role="status" className="p-12 text-center text-[#716C65]">
          Cargando información...
        </p>
      ) : error ? (
        <div className="space-y-3 p-6">
          <Aviso texto={error} />
          <button className={boton} onClick={cargar}>
            <RefreshCw size={16} />
            Reintentar
          </button>
        </div>
      ) : !filtrados.length ? (
        <div className="flex flex-col items-center gap-3 p-12 text-center">
          <UsersRound size={32} className="text-[#7D1914]" />
          <h3 className="font-semibold">No se encontraron mentores</h3>
          <p className="text-sm text-[#716C65]">
            Registre un mentor o modifique los filtros.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[800px] text-left">
            <thead className="bg-[#F3EDE0] text-sm text-[#716C65]">
              <tr>
                {[
                  "Mentor",
                  "Carrera asignada",
                  "Estudiantes",
                  "Estado",
                  "Acciones",
                ].map((t) => (
                  <th key={t} className="px-5 py-4 font-semibold">
                    {t}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtrados.slice((actual - 1) * 10, actual * 10).map((m) => (
                <tr key={m.id} className="border-t border-[#E9E3D6]">
                  <td className="px-5 py-5">
                    <p className="font-semibold">{m.nombre}</p>
                    <p className="break-all text-sm text-[#716C65]">
                      {m.correo}
                    </p>
                  </td>
                  <td className="px-5 py-5">{m.carrera ?? "Sin asignación"}</td>
                  <td className="px-5 py-5">{m.total_estudiantes ?? 0}</td>
                  <td className="px-5 py-5">
                    <Estado mentor={m} />
                  </td>
                  <td className="px-5 py-5">
                    <Link
                      className={boton}
                      href={`/cuenta/mentores/detalle?id=${encodeURIComponent(m.id)}`}
                    >
                      <Eye size={17} />
                      Ver detalle
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {total > 1 && (
        <div className="flex items-center justify-between border-t border-[#E9E3D6] p-4">
          <span className="text-sm">
            Página {actual} de {total}
          </span>
          <div className="flex gap-2">
            <button
              className={boton}
              disabled={actual === 1}
              onClick={() => setPagina(actual - 1)}
            >
              Anterior
            </button>
            <button
              className={boton}
              disabled={actual === total}
              onClick={() => setPagina(actual + 1)}
            >
              Siguiente
            </button>
          </div>
        </div>
      )}
      {modal && (
        <Modal
          titulo={
            modal === "nuevo" ? "Nuevo mentor" : "Asignar mentor a carrera"
          }
          cerrar={() => {
            setModal(null);
            setPassword("");
          }}
          ocupado={ocupado}
        >
          <form onSubmit={guardar}>
            <div className="space-y-6 p-6">
              {modal === "nuevo" ? (
                <>
                  <Campo
                    id="mentor-nombre"
                    etiqueta="Nombre completo *"
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                    required
                    maxLength={150}
                    disabled={ocupado}
                  />
                  <Campo
                    id="mentor-correo"
                    etiqueta="Correo electrónico *"
                    type="email"
                    value={correo}
                    onChange={(e) => setCorreo(e.target.value)}
                    required
                    maxLength={254}
                    disabled={ocupado}
                  />
                  <Password
                    valor={password}
                    cambiar={setPassword}
                    disabled={ocupado}
                    required
                  />
                </>
              ) : (
                <Selector
                  id="mentor-disponible"
                  etiqueta="Mentor disponible"
                  value={mentor}
                  onChange={(e) => setMentor(e.target.value)}
                  required
                  disabled={ocupado}
                >
                  <option value="">Seleccione un mentor</option>
                  {disponibles.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.nombre} — {m.correo}
                    </option>
                  ))}
                </Selector>
              )}
              <Selector
                id="mentor-carrera"
                etiqueta={
                  modal === "nuevo" ? "Carrera asignada (opcional)" : "Carrera"
                }
                value={carrera}
                onChange={(e) => setCarrera(e.target.value)}
                required={modal !== "nuevo"}
                disabled={ocupado}
              >
                <option value="">
                  {modal === "nuevo"
                    ? "Sin asignación"
                    : "Seleccione una carrera"}
                </option>
                {carreras.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre}
                  </option>
                ))}
              </Selector>
              <p className="text-sm text-[#716C65]">
                Una carrera puede tener varios mentores.
              </p>
              <Aviso texto={errorModal} />
            </div>
            <div className="flex justify-end gap-3 border-t border-[#E9E3D6] p-5">
              <button
                className={boton}
                type="button"
                disabled={ocupado}
                onClick={() => {
                  setModal(null);
                  setPassword("");
                }}
              >
                Cancelar
              </button>
              <button className={principal} disabled={ocupado} type="submit">
                {ocupado
                  ? "Guardando..."
                  : modal === "nuevo"
                    ? "Guardar mentor"
                    : "Confirmar asignación"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </section>
  );
}
