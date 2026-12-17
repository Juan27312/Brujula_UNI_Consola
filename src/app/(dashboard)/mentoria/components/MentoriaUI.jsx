"use client";

import { useId, useRef } from "react";

import { Dialog, DropdownMenu } from "radix-ui";

import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Search,
  X,
  MoreHorizontal,
  Inbox,
  RefreshCw,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
} from "lucide-react";

import styles from "../Mentoria.module.css";

import identidad from "@/components/BrujulaIdentidad.module.css";

import { tipografiaBrujula } from "@/components/BrujulaTipografia";

// ==================================================
// UTILIDADES
// ==================================================

export function unirClases(...clases) {
  return clases.filter(Boolean).join(" ");
}

export function normalizarTexto(valor) {
  return String(valor ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function nombreEstudiante(estudiante) {
  return (
    [estudiante?.nombres, estudiante?.apellidos]
      .filter(Boolean)
      .join(" ")
      .trim() || "Estudiante"
  );
}

export function formatearFecha(valor) {
  if (!valor) return "—";

  const fecha = new Date(valor);

  if (Number.isNaN(fecha.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat("es-PE", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "America/Lima",
  }).format(fecha);
}

export function formatearNumero(valor) {
  if (valor == null || valor === "") {
    return "—";
  }

  const numero = Number(valor);

  if (!Number.isFinite(numero)) {
    return "—";
  }

  return new Intl.NumberFormat("es-PE").format(numero);
}

// ==================================================
// BOTÓN
// ==================================================

export function Boton({
  children,
  icono: Icono,
  variante = "secundario",
  cargando = false,
  disabled = false,
  className,
  type = "button",
  ...props
}) {
  const variantes = {
    secundario: styles.boton,
    primario: styles.botonPrimario,
    texto: styles.botonTexto,
    peligro: styles.botonPeligro,
    icono: styles.botonIcono,
  };

  return (
    <button
      {...props}
      type={type}
      disabled={disabled || cargando}
      aria-busy={cargando || undefined}
      className={unirClases(variantes[variante] || styles.boton, className)}
    >
      {cargando ? (
        <RefreshCw size={16} className={styles.girando} aria-hidden="true" />
      ) : (
        Icono && <Icono size={16} aria-hidden="true" />
      )}

      {children}
    </button>
  );
}

// ==================================================
// AVISOS
// ==================================================

export function Aviso({ mensaje, tipo = "error", cerrar }) {
  if (!mensaje) return null;

  const configuracion = {
    error: {
      icono: AlertCircle,
      clase: styles.avisoError,
      role: "alert",
    },

    exito: {
      icono: CheckCircle2,
      clase: styles.avisoExito,
      role: "status",
    },

    advertencia: {
      icono: AlertTriangle,
      clase: styles.avisoAdvertencia,
      role: "alert",
    },
  };

  const config = configuracion[tipo] || configuracion.error;

  const Icono = config.icono;

  return (
    <div role={config.role} className={unirClases(styles.aviso, config.clase)}>
      <Icono size={18} className={styles.avisoIcono} aria-hidden="true" />

      <div className={styles.avisoTexto}>{mensaje}</div>

      {cerrar && (
        <Boton
          variante="icono"
          icono={X}
          aria-label="Cerrar aviso"
          onClick={cerrar}
        />
      )}
    </div>
  );
}

// ==================================================
// ESTADOS SEMÁNTICOS
// ==================================================

export function Estado({ children, tipo = "neutro" }) {
  const variantes = {
    positivo: styles.estadoPositivo,
    pendiente: styles.estadoPendiente,
    neutro: styles.estadoNeutro,
    negativo: styles.estadoNegativo,
    informativo: styles.estadoInformativo,
  };

  return (
    <span
      className={unirClases(
        styles.estado,
        variantes[tipo] || styles.estadoNeutro,
      )}
    >
      {children}
    </span>
  );
}

// ==================================================
// ESTADO DE MENTORÍA DEL ESTUDIANTE
// ==================================================

export function EstadoEstudiante({ estudiante }) {
  if (estudiante?.asignacion_id != null) {
    return <Estado tipo="positivo">Con mentor</Estado>;
  }

  switch (estudiante?.estado_mentoria) {
    case "orientada_pendiente":
      return <Estado tipo="pendiente">Por asignar</Estado>;

    case "seleccion_personal":
      return <Estado tipo="informativo">Selección personal</Estado>;

    case "modalidad_pendiente":
      return <Estado tipo="pendiente">Por elegir modalidad</Estado>;

    case "sin_solicitud":
      return <Estado>Sin solicitud</Estado>;

    default:
      return <Estado>Estado no disponible</Estado>;
  }
}

// ==================================================
// ESTADO DEL MENTOR
// ==================================================

export function EstadoMentor({ mentor }) {
  if (mentor?.activo === false) {
    return <Estado tipo="negativo">Desactivado</Estado>;
  }

  if (mentor?.estado !== "En gestión") {
    return <Estado>{mentor?.estado || "Sin gestión vigente"}</Estado>;
  }

  if (mentor?.tiene_acceso !== true) {
    return <Estado tipo="pendiente">Sin acceso</Estado>;
  }

  if (mentor?.capacidad_configurada !== true) {
    return <Estado tipo="pendiente">Capacidad sin configurar</Estado>;
  }

  const disponibilidad = Number(mentor.disponibilidad);

  if (mentor.disponibilidad == null || !Number.isFinite(disponibilidad)) {
    return <Estado>Disponibilidad no determinada</Estado>;
  }

  if (disponibilidad <= 0) {
    return <Estado tipo="neutro">Sin disponibilidad</Estado>;
  }

  return <Estado tipo="positivo">Disponible</Estado>;
}

// ==================================================
// ESTADO DE SOLICITUD
// ==================================================

export function EstadoSolicitud({ estado }) {
  const configuracion = {
    pendiente: {
      texto: "Pendiente",
      tipo: "pendiente",
    },

    asignada: {
      texto: "Asignada",
      tipo: "positivo",
    },

    aprobada: {
      texto: "Aprobada",
      tipo: "positivo",
    },

    rechazada: {
      texto: "Rechazada",
      tipo: "negativo",
    },

    cancelada: {
      texto: "Cancelada",
      tipo: "neutro",
    },
  };

  const config = configuracion[estado] || {
    texto: "Estado no disponible",
    tipo: "neutro",
  };

  return <Estado tipo={config.tipo}>{config.texto}</Estado>;
}

// ==================================================
// BUSCADOR
// ==================================================

export function Buscador({
  valor,
  onChange,
  placeholder = "Buscar...",
  etiqueta = "Buscar registros",
  disabled = false,
}) {
  const id = useId();
  const inputRef = useRef(null);

  function limpiar() {
    onChange("");
    inputRef.current?.focus();
  }

  return (
    <div className={styles.busqueda}>
      <label htmlFor={id} className={styles.soloLectores}>
        {etiqueta}
      </label>

      <Search size={17} className={styles.busquedaIcono} aria-hidden="true" />

      <input
        ref={inputRef}
        id={id}
        type="search"
        value={valor}
        disabled={disabled}
        placeholder={placeholder}
        autoComplete="off"
        onChange={(event) => onChange(event.target.value)}
        className={styles.entrada}
      />

      {valor && (
        <Boton
          variante="icono"
          icono={X}
          disabled={disabled}
          aria-label="Limpiar búsqueda"
          className={styles.limpiarBusqueda}
          onClick={limpiar}
        />
      )}
    </div>
  );
}

// ==================================================
// FILTRO SELECTOR
// ==================================================

export function Filtro({
  valor,
  onChange,
  opciones = [],
  etiqueta = "Filtrar registros",
  disabled = false,
}) {
  const id = useId();

  return (
    <>
      <label htmlFor={id} className={styles.soloLectores}>
        {etiqueta}
      </label>

      <select
        id={id}
        value={valor}
        disabled={disabled}
        className={styles.selector}
        onChange={(event) => onChange(event.target.value)}
      >
        {opciones.map((opcion) => (
          <option key={opcion.valor} value={opcion.valor}>
            {opcion.etiqueta}
          </option>
        ))}
      </select>
    </>
  );
}

// ==================================================
// ESTADO VACÍO
// ==================================================

export function EstadoVacio({
  titulo = "No hay registros",
  descripcion,
  icono: Icono = Inbox,
  accion,
  textoAccion,
}) {
  return (
    <div className={styles.estadoVacio}>
      <Icono
        size={30}
        strokeWidth={1.5}
        className={styles.estadoVacioIcono}
        aria-hidden="true"
      />

      <p className={styles.estadoVacioTitulo}>{titulo}</p>

      {descripcion && <p className={styles.estadoVacioTexto}>{descripcion}</p>}

      {accion && textoAccion && <Boton onClick={accion}>{textoAccion}</Boton>}
    </div>
  );
}

// ==================================================
// ESTADO DE CARGA
// ==================================================

export function Cargando({ mensaje = "Cargando información..." }) {
  return (
    <div role="status" aria-busy="true" className={styles.estadoVacio}>
      <RefreshCw
        size={24}
        strokeWidth={1.5}
        className={unirClases(styles.girando, styles.estadoVacioIcono)}
        aria-hidden="true"
      />

      <p className={styles.estadoVacioTexto}>{mensaje}</p>
    </div>
  );
}

// ==================================================
// ERROR DE CONSULTA
// ==================================================

export function ErrorConsulta({ mensaje, reintentar }) {
  return (
    <EstadoVacio
      icono={AlertCircle}
      titulo="No se pudo cargar la información"
      descripcion={mensaje || "Intenta actualizar el listado."}
      accion={reintentar}
      textoAccion="Volver a intentar"
    />
  );
}

// ==================================================
// PAGINACIÓN
// Compatible con TanStack Table
// ==================================================

export function Paginacion({ tabla, totalRegistros, entidad = "registros" }) {
  const { pageIndex, pageSize } = tabla.getState().pagination;

  const total = totalRegistros ?? tabla.getFilteredRowModel().rows.length;

  const paginas = Math.max(1, tabla.getPageCount());

  const desde = total === 0 ? 0 : pageIndex * pageSize + 1;

  const hasta = Math.min(total, (pageIndex + 1) * pageSize);

  return (
    <nav aria-label="Paginación del listado" className={styles.paginacion}>
      <span aria-live="polite">
        {total === 0
          ? `0 ${entidad}`
          : `${formatearNumero(desde)}–${formatearNumero(hasta)} de ${formatearNumero(total)} ${entidad}`}
      </span>

      <div className={styles.paginacionAcciones}>
        <Boton
          variante="icono"
          icono={ChevronLeft}
          aria-label="Página anterior"
          disabled={!tabla.getCanPreviousPage()}
          onClick={() => tabla.previousPage()}
        />

        <span className={styles.paginaActual}>
          {pageIndex + 1} de {paginas}
        </span>

        <Boton
          variante="icono"
          icono={ChevronRight}
          aria-label="Página siguiente"
          disabled={!tabla.getCanNextPage()}
          onClick={() => tabla.nextPage()}
        />
      </div>
    </nav>
  );
}

// ==================================================
// ENCABEZADO ORDENABLE DE TABLA
// ==================================================

export function CabeceraOrdenable({ columna, children }) {
  if (!columna.getCanSort()) {
    return children;
  }

  const orden = columna.getIsSorted();

  const Icono =
    orden === "asc" ? ArrowUp : orden === "desc" ? ArrowDown : ArrowUpDown;

  const estadoOrden =
    orden === "asc"
      ? "orden ascendente"
      : orden === "desc"
        ? "orden descendente"
        : "sin ordenar";

  return (
    <button
      type="button"
      className={styles.cabeceraOrdenable}
      onClick={columna.getToggleSortingHandler()}
    >
      {children}

      <span className={styles.soloLectores}>
        {`, ${estadoOrden}. Cambiar orden.`}
      </span>

      <Icono size={13} aria-hidden="true" />
    </button>
  );
}

// ==================================================
// CAPACIDAD DE ACOMPAÑAMIENTO
// ==================================================

export function CapacidadMentor({ mentor }) {
  if (mentor?.capacidad_configurada !== true) {
    return <span className={styles.celdaVacia}>Sin configurar</span>;
  }

  const capacidad = Number(mentor.capacidad_acompanamiento);

  const asignados = Number(mentor.total_estudiantes);

  if (
    mentor.capacidad_acompanamiento == null ||
    mentor.total_estudiantes == null ||
    !Number.isSafeInteger(capacidad) ||
    !Number.isSafeInteger(asignados) ||
    capacidad < 0 ||
    asignados < 0
  ) {
    return <span className={styles.celdaVacia}>No disponible</span>;
  }

  const porcentaje =
    capacidad > 0 ? Math.min(100, (asignados / capacidad) * 100) : 0;

  return (
    <div className={styles.capacidad}>
      <div className={styles.capacidadTexto}>
        <span>
          <strong>{formatearNumero(asignados)}</strong>

          {" / "}

          {formatearNumero(capacidad)}
        </span>

        <span className={styles.capacidadDetalle}>Estudiantes</span>
      </div>

      {capacidad > 0 && (
        <div
          role="progressbar"
          aria-label="Capacidad de acompañamiento utilizada"
          aria-valuemin={0}
          aria-valuemax={capacidad}
          aria-valuenow={Math.min(asignados, capacidad)}
          aria-valuetext={`${asignados} de ${capacidad} estudiantes`}
          className={styles.capacidadBarra}
        >
          <div
            className={styles.capacidadProgreso}
            style={{
              width: `${porcentaje}%`,
            }}
          />
        </div>
      )}
    </div>
  );
}

// ==================================================
// IDENTIDAD VISUAL PARA PORTALES RADIX
// ==================================================

function obtenerClasesPortal(clase, oscuro) {
  return unirClases(
    identidad.identidad,
    oscuro && identidad.oscuro,
    tipografiaBrujula,
    clase,
  );
}

// ==================================================
// MENÚ CONTEXTUAL
// ==================================================

export function MenuAcciones({
  acciones = [],
  etiqueta = "Más acciones",
  disabled = false,
  oscuro = false,
}) {
  const accionesVisibles = acciones.filter(
    (accion) => accion.visible !== false,
  );

  if (!accionesVisibles.length) {
    return null;
  }

  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          disabled={disabled}
          aria-label={etiqueta}
          className={styles.botonIcono}
        >
          <MoreHorizontal size={20} aria-hidden="true" />
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={6}
          collisionPadding={12}
          className={obtenerClasesPortal(styles.menuContextual, oscuro)}
        >
          {accionesVisibles.map((accion, index) => {
            if (accion.separador) {
              return (
                <DropdownMenu.Separator
                  key={accion.id || `separador-${index}`}
                  className={styles.menuSeparador}
                />
              );
            }

            const Icono = accion.icono;

            return (
              <DropdownMenu.Item
                key={accion.id}
                disabled={accion.disabled}
                className={unirClases(
                  styles.menuItem,
                  accion.peligro && styles.menuItemPeligro,
                )}
                onSelect={() => {
                  accion.onSelect?.();
                }}
              >
                {Icono && <Icono size={16} aria-hidden="true" />}

                {accion.etiqueta}
              </DropdownMenu.Item>
            );
          })}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

// ==================================================
// PANEL LATERAL ACCESIBLE
// ==================================================

export function PanelLateral({
  abierto,
  cerrar,
  titulo,
  descripcion,
  children,
  pie,
  ocupado = false,
  oscuro = false,
}) {
  const focoAnteriorRef = useRef(null);
  const tituloRef = useRef(null);

  function controlarApertura(valor) {
    if (!valor && !ocupado) {
      cerrar?.();
    }
  }

  return (
    <Dialog.Root open={abierto} onOpenChange={controlarApertura} modal>
      <Dialog.Portal>
        <Dialog.Overlay className={styles.overlay} />

        <Dialog.Content
          className={obtenerClasesPortal(styles.panel, oscuro)}
          onEscapeKeyDown={(event) => {
            if (ocupado) {
              event.preventDefault();
            }
          }}
          onInteractOutside={(event) => {
            event.preventDefault();
          }}
          onOpenAutoFocus={(event) => {
            focoAnteriorRef.current = document.activeElement;

            event.preventDefault();
            tituloRef.current?.focus();
          }}
          onCloseAutoFocus={(event) => {
            const anterior = focoAnteriorRef.current;

            if (
              anterior instanceof HTMLElement &&
              anterior.isConnected &&
              !anterior.closest('[role="menu"]')
            ) {
              event.preventDefault();
              anterior.focus();
            }
          }}
        >
          <header className={styles.panelEncabezado}>
            <div>
              <Dialog.Title
                ref={tituloRef}
                tabIndex={-1}
                className={styles.panelTitulo}
              >
                {titulo}
              </Dialog.Title>

              <Dialog.Description
                className={
                  descripcion ? styles.panelDescripcion : styles.soloLectores
                }
              >
                {descripcion || titulo}
              </Dialog.Description>
            </div>

            <Dialog.Close asChild>
              <button
                type="button"
                disabled={ocupado}
                aria-label="Cerrar panel"
                className={styles.botonIcono}
              >
                <X size={21} aria-hidden="true" />
              </button>
            </Dialog.Close>
          </header>

          <div className={styles.panelCuerpo} aria-busy={ocupado || undefined}>
            {children}
          </div>

          {pie && <footer className={styles.panelPie}>{pie}</footer>}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

// ==================================================
// CAMPOS DE FORMULARIO
// ==================================================

export function Campo({ etiqueta, ayuda, obligatorio = false, children }) {
  const id = useId();
  const ayudaId = `${id}-ayuda`;

  return (
    <div className={styles.campo}>
      <label htmlFor={id} className={styles.etiqueta}>
        {etiqueta}

        {obligatorio && <span aria-hidden="true">{" *"}</span>}
      </label>

      {children({
        id,
        required: obligatorio,
        "aria-describedby": ayuda ? ayudaId : undefined,
      })}

      {ayuda && (
        <p id={ayudaId} className={styles.ayuda}>
          {ayuda}
        </p>
      )}
    </div>
  );
}

// ==================================================
// SECCIONES DE DETALLE
// ==================================================

export function SeccionDetalle({ titulo, children }) {
  return (
    <section className={styles.seccionPanel}>
      {titulo && <h3 className={styles.seccionTitulo}>{titulo}</h3>}

      {children}
    </section>
  );
}

export function DatosDetalle({ datos = [] }) {
  return (
    <dl className={styles.datosDetalle}>
      {datos.map((dato, index) => (
        <div key={dato.id || index} className={styles.datoDetalle}>
          <dt>{dato.etiqueta}</dt>

          <dd>{dato.valor ?? "—"}</dd>
        </div>
      ))}
    </dl>
  );
}
