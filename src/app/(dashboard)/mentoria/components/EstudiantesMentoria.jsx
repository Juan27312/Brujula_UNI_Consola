"use client";

import { useMemo, useState } from "react";

import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  flexRender,
} from "@tanstack/react-table";

import {
  History,
  UserPlus,
  UserMinus,
  ArrowLeftRight,
  UsersRound,
} from "lucide-react";

import styles from "../Mentoria.module.css";

import {
  Boton,
  Buscador,
  Filtro,
  EstadoEstudiante,
  EstadoVacio,
  ErrorConsulta,
  Cargando,
  Paginacion,
  CabeceraOrdenable,
  MenuAcciones,
  nombreEstudiante,
  normalizarTexto,
  formatearFecha,
} from "./MentoriaUI";

// ==================================================
// FILTROS
// ==================================================

const FILTROS = [
  {
    valor: "todos",
    etiqueta: "Todos los estados",
  },
  {
    valor: "con_mentor",
    etiqueta: "Con mentor",
  },
  {
    valor: "orientada_pendiente",
    etiqueta: "Por asignar",
  },
  {
    valor: "seleccion_personal",
    etiqueta: "Selección personal",
  },
  {
    valor: "modalidad_pendiente",
    etiqueta: "Por elegir modalidad",
  },
  {
    valor: "sin_solicitud",
    etiqueta: "Sin solicitud",
  },
];

// ==================================================
// ACCIONES DEL ESTUDIANTE
// ==================================================

function AccionesEstudiante({ estudiante, mentoria, oscuro }) {
  const tieneMentor = estudiante.asignacion_id != null;

  const puedeAsignar =
    !tieneMentor &&
    estudiante.puede_asignar === true &&
    estudiante.estado_mentoria === "orientada_pendiente";

  const otrosMentores = mentoria.obtenerMentoresDisponibles(
    estudiante.mentor_id,
  );

  const acciones = [
    {
      id: "historial",
      etiqueta: "Ver historial",
      icono: History,
      onSelect: () => mentoria.consultarHistorial(estudiante.id),
    },

    {
      id: "cambiar",
      etiqueta: "Cambiar mentor",
      icono: ArrowLeftRight,
      visible: tieneMentor,
      disabled:
        mentoria.cargando ||
        !!mentoria.errores.mentores ||
        otrosMentores.length === 0,
      onSelect: () =>
        mentoria.abrirPanel("cambiar", {
          estudianteId: estudiante.id,
        }),
    },

    {
      id: "separador",
      separador: true,
      visible: tieneMentor,
    },

    {
      id: "finalizar",
      etiqueta: "Finalizar acompañamiento",
      icono: UserMinus,
      peligro: true,
      visible: tieneMentor,
      disabled: mentoria.cargando,
      onSelect: () =>
        mentoria.abrirPanel("finalizar", {
          estudianteId: estudiante.id,
        }),
    },
  ];

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "flex-end",
        gap: 6,
      }}
    >
      {puedeAsignar && (
        <Boton
          variante="primario"
          icono={UserPlus}
          disabled={
            mentoria.ocupado ||
            mentoria.cargando ||
            !!mentoria.errores.mentores ||
            !!mentoria.errores.solicitudesOrientadas ||
            mentoria.mentoresDisponibles.length === 0
          }
          onClick={() =>
            mentoria.abrirPanel("asignar", {
              estudianteId: estudiante.id,
              solicitudId: estudiante.solicitud_id,
            })
          }
        >
          Asignar
        </Boton>
      )}

      <MenuAcciones
        acciones={acciones}
        etiqueta={`Acciones de ${nombreEstudiante(estudiante)}`}
        disabled={mentoria.ocupado || mentoria.cargando}
        oscuro={oscuro}
      />
    </div>
  );
}

// ==================================================
// COMPONENTE PRINCIPAL
// ==================================================

export default function EstudiantesMentoria({
  mentoria,
  oscuro = false,
  mentorFiltro = null,
  limpiarMentorFiltro,
}) {
  const [buscar, setBuscar] = useState("");
  const [filtro, setFiltro] = useState("todos");

  const [orden, setOrden] = useState([
    {
      id: "estudiante",
      desc: false,
    },
  ]);

  const [paginacion, setPaginacion] = useState({
    pageIndex: 0,
    pageSize: 10,
  });

  // ==================================================
  // FILTRADO
  // ==================================================

  const estudiantes = useMemo(() => {
    const texto = normalizarTexto(buscar);

    return mentoria.estudiantes.filter((estudiante) => {
      const estado =
        estudiante.asignacion_id != null
          ? "con_mentor"
          : estudiante.estado_mentoria;

      if (filtro !== "todos" && estado !== filtro) {
        return false;
      }

      if (
        mentorFiltro != null &&
        (estudiante.asignacion_id == null ||
          String(estudiante.mentor_id) !== String(mentorFiltro))
      ) {
        return false;
      }

      if (!texto) return true;

      const contenido = normalizarTexto(
        [nombreEstudiante(estudiante), estudiante.mentor].join(" "),
      );

      return texto.split(/\s+/).every((palabra) => contenido.includes(palabra));
    });
  }, [mentoria.estudiantes, buscar, filtro, mentorFiltro]);

  // ==================================================
  // COLUMNAS
  // ==================================================

  const columnas = useMemo(
    () => [
      {
        id: "estudiante",
        accessorFn: nombreEstudiante,
        header: ({ column }) => (
          <CabeceraOrdenable columna={column}>Estudiante</CabeceraOrdenable>
        ),
        cell: ({ row }) => (
          <span className={styles.celdaPrincipal}>
            {nombreEstudiante(row.original)}
          </span>
        ),
      },

      {
        id: "estado",
        accessorFn: (estudiante) =>
          estudiante.asignacion_id != null
            ? "con_mentor"
            : estudiante.estado_mentoria,
        header: "Estado de mentoría",
        cell: ({ row }) => <EstadoEstudiante estudiante={row.original} />,
      },

      {
        accessorKey: "mentor",
        header: ({ column }) => (
          <CabeceraOrdenable columna={column}>
            Mentor asignado
          </CabeceraOrdenable>
        ),
        cell: ({ getValue }) => (
          <span className={getValue() ? undefined : styles.celdaVacia}>
            {getValue() || "—"}
          </span>
        ),
      },

      {
        accessorKey: "fecha_asignacion",
        header: ({ column }) => (
          <CabeceraOrdenable columna={column}>
            Fecha de asignación
          </CabeceraOrdenable>
        ),
        cell: ({ getValue }) => formatearFecha(getValue()),
      },

      {
        id: "acciones",
        header: "Acciones",
        enableSorting: false,
        cell: ({ row }) => (
          <AccionesEstudiante
            estudiante={row.original}
            mentoria={mentoria}
            oscuro={oscuro}
          />
        ),
      },
    ],
    [mentoria, oscuro],
  );

  // ==================================================
  // TABLA
  // ==================================================

  // eslint-disable-next-line react-hooks/incompatible-library
  const tabla = useReactTable({
    data: estudiantes,
    columns: columnas,

    state: {
      sorting: orden,
      pagination: paginacion,
    },

    onSortingChange: setOrden,
    onPaginationChange: setPaginacion,

    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),

    getRowId: (estudiante) => String(estudiante.id),

    autoResetPageIndex: true,
  });

  function cambiarBusqueda(valor) {
    setBuscar(valor);
    tabla.setPageIndex(0);
  }

  function cambiarFiltro(valor) {
    setFiltro(valor);
    tabla.setPageIndex(0);
  }

  function limpiarFiltros() {
    setBuscar("");
    setFiltro("todos");
    limpiarMentorFiltro?.();
    tabla.setPageIndex(0);
  }

  const mentorSeleccionado =
    mentorFiltro != null ? mentoria.obtenerMentor(mentorFiltro) : null;

  const hayFiltros =
    buscar !== "" || filtro !== "todos" || mentorFiltro != null;

  // ==================================================
  // INTERFAZ
  // ==================================================

  return (
    <section
      className={styles.superficie}
      aria-label="Estudiantes de la carrera"
      aria-busy={mentoria.cargando}
    >
      <div className={styles.barraHerramientas}>
        <div className={styles.grupoHerramientas}>
          <Buscador
            valor={buscar}
            onChange={cambiarBusqueda}
            placeholder="Buscar estudiante..."
            etiqueta="Buscar estudiante o mentor"
            disabled={mentoria.cargando}
          />

          <Filtro
            valor={filtro}
            onChange={cambiarFiltro}
            opciones={FILTROS}
            etiqueta="Estado de mentoría"
            disabled={mentoria.cargando}
          />
        </div>

        {hayFiltros && (
          <Boton variante="texto" onClick={limpiarFiltros}>
            Limpiar filtros
          </Boton>
        )}
      </div>

      {mentorFiltro != null && (
        <div
          className={styles.barraHerramientas}
          style={{
            paddingTop: 0,
          }}
        >
          <span className={styles.ayuda}>
            Mentor:{" "}
            <strong>
              {mentorSeleccionado?.nombre || "Mentor seleccionado"}
            </strong>
          </span>

          <Boton
            variante="texto"
            onClick={() => {
              limpiarMentorFiltro?.();
              tabla.setPageIndex(0);
            }}
          >
            Ver todos
          </Boton>
        </div>
      )}

      {mentoria.cargando ? (
        <Cargando mensaje="Cargando estudiantes..." />
      ) : mentoria.errores.estudiantes ? (
        <ErrorConsulta
          mensaje={mentoria.errores.estudiantes}
          reintentar={mentoria.actualizar}
        />
      ) : estudiantes.length === 0 ? (
        <EstadoVacio
          icono={UsersRound}
          titulo={
            hayFiltros
              ? "No se encontraron estudiantes"
              : "No hay estudiantes registrados"
          }
          descripcion={
            hayFiltros
              ? "Prueba con otros criterios de búsqueda."
              : "Los estudiantes de tu carrera aparecerán aquí."
          }
          accion={hayFiltros ? limpiarFiltros : undefined}
          textoAccion="Limpiar filtros"
        />
      ) : (
        <>
          <div
            className={styles.tablaContenedor}
            tabIndex={0}
            role="region"
            aria-label="Listado de estudiantes"
          >
            <table className={styles.tabla}>
              <caption className={styles.soloLectores}>
                Estudiantes y estado de mentoría
              </caption>

              <thead>
                {tabla.getHeaderGroups().map((grupo) => (
                  <tr key={grupo.id}>
                    {grupo.headers.map((header) => {
                      const ordenActual = header.column.getIsSorted();

                      return (
                        <th
                          key={header.id}
                          scope="col"
                          aria-sort={
                            ordenActual === "asc"
                              ? "ascending"
                              : ordenActual === "desc"
                                ? "descending"
                                : undefined
                          }
                          className={
                            header.column.id === "acciones"
                              ? styles.celdaAcciones
                              : undefined
                          }
                        >
                          {!header.isPlaceholder &&
                            flexRender(
                              header.column.columnDef.header,
                              header.getContext(),
                            )}
                        </th>
                      );
                    })}
                  </tr>
                ))}
              </thead>

              <tbody>
                {tabla.getRowModel().rows.map((fila) => (
                  <tr key={fila.id}>
                    {fila.getVisibleCells().map((celda) => (
                      <td
                        key={celda.id}
                        className={
                          celda.column.id === "acciones"
                            ? styles.celdaAcciones
                            : undefined
                        }
                      >
                        {flexRender(
                          celda.column.columnDef.cell,
                          celda.getContext(),
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Paginacion
            tabla={tabla}
            totalRegistros={estudiantes.length}
            entidad="estudiantes"
          />
        </>
      )}
    </section>
  );
}
