"use client";

import { useMemo, useState } from "react";

import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  flexRender,
} from "@tanstack/react-table";

import { UsersRound, Settings2, UserRound } from "lucide-react";

import styles from "../Mentoria.module.css";

import {
  Boton,
  Buscador,
  Filtro,
  EstadoMentor,
  CapacidadMentor,
  EstadoVacio,
  ErrorConsulta,
  Cargando,
  Paginacion,
  CabeceraOrdenable,
  MenuAcciones,
  normalizarTexto,
  formatearNumero,
} from "./MentoriaUI";

const FILTROS = [
  { valor: "todos", etiqueta: "Todos los mentores" },
  { valor: "disponibles", etiqueta: "Disponibles" },
  { valor: "sin_disponibilidad", etiqueta: "Sin disponibilidad" },
  { valor: "sin_capacidad", etiqueta: "Capacidad sin configurar" },
  { valor: "sin_gestion", etiqueta: "Sin gestión vigente" },
];

function AccionesMentor({ mentor, mentoria, oscuro, verEstudiantes }) {
  const enGestion = mentor.estado === "En gestión";

  return (
    <MenuAcciones
      etiqueta={`Acciones de ${mentor.nombre}`}
      oscuro={oscuro}
      disabled={mentoria.ocupado || mentoria.cargando}
      acciones={[
        {
          id: "capacidad",
          etiqueta: "Configurar capacidad",
          icono: Settings2,
          visible: enGestion,
          onSelect: () =>
            mentoria.abrirPanel("capacidad", {
              mentorId: mentor.id,
            }),
        },
        {
          id: "estudiantes",
          etiqueta: "Ver estudiantes",
          icono: UsersRound,
          onSelect: () => verEstudiantes(mentor.id),
        },
        {
          id: "perfil",
          etiqueta: "Ver información",
          icono: UserRound,
          onSelect: () =>
            mentoria.abrirPanel("mentor", {
              mentorId: mentor.id,
            }),
        },
      ]}
    />
  );
}

export default function MentoresMentoria({
  mentoria,
  oscuro = false,
  verEstudiantes,
}) {
  const [buscar, setBuscar] = useState("");
  const [filtro, setFiltro] = useState("todos");

  const [orden, setOrden] = useState([{ id: "nombre", desc: false }]);

  const [paginacion, setPaginacion] = useState({
    pageIndex: 0,
    pageSize: 10,
  });

  const mentores = useMemo(() => {
    const texto = normalizarTexto(buscar);

    const disponibles = new Set(
      mentoria.mentoresDisponibles.map((mentor) => String(mentor.id)),
    );

    return mentoria.mentores.filter((mentor) => {
      const enGestion = mentor.estado === "En gestión";

      const disponible = disponibles.has(String(mentor.id));

      if (filtro === "disponibles" && !disponible) return false;

      if (
        filtro === "sin_disponibilidad" &&
        !(
          enGestion &&
          mentor.activo === true &&
          mentor.tiene_acceso === true &&
          mentor.capacidad_configurada === true &&
          mentor.disponibilidad != null &&
          Number(mentor.disponibilidad) <= 0
        )
      )
        return false;

      if (
        filtro === "sin_capacidad" &&
        !(enGestion && mentor.capacidad_configurada !== true)
      )
        return false;

      if (filtro === "sin_gestion" && enGestion) return false;

      const contenido = normalizarTexto(
        [mentor.nombre, mentor.correo, mentor.especialidades].join(" "),
      );

      return texto.split(/\s+/).every((palabra) => contenido.includes(palabra));
    });
  }, [mentoria.mentores, mentoria.mentoresDisponibles, buscar, filtro]);

  const columnas = useMemo(
    () => [
      {
        accessorKey: "nombre",
        header: ({ column }) => (
          <CabeceraOrdenable columna={column}>Mentor</CabeceraOrdenable>
        ),
        cell: ({ row }) => (
          <div>
            <span className={styles.celdaPrincipal}>{row.original.nombre}</span>
            <span className={styles.celdaSecundaria}>
              {row.original.correo || "—"}
            </span>
          </div>
        ),
      },
      {
        id: "estado",
        header: "Estado",
        enableSorting: false,
        cell: ({ row }) => <EstadoMentor mentor={row.original} />,
      },
      {
        id: "capacidad",
        accessorFn: (mentor) => mentor.capacidad_acompanamiento,
        header: ({ column }) => (
          <CabeceraOrdenable columna={column}>Acompañamiento</CabeceraOrdenable>
        ),
        cell: ({ row }) => <CapacidadMentor mentor={row.original} />,
      },
      {
        accessorKey: "disponibilidad",
        header: ({ column }) => (
          <CabeceraOrdenable columna={column}>Disponibilidad</CabeceraOrdenable>
        ),
        cell: ({ row }) => {
          const mentor = row.original;

          if (
            mentor.estado !== "En gestión" ||
            mentor.activo !== true ||
            mentor.tiene_acceso !== true ||
            mentor.capacidad_configurada !== true
          ) {
            return <span className={styles.celdaVacia}>—</span>;
          }

          return (
            <span className={styles.celdaPrincipal}>
              {formatearNumero(mentor.disponibilidad)}
            </span>
          );
        },
      },
      {
        id: "acciones",
        header: "Acciones",
        enableSorting: false,
        cell: ({ row }) => (
          <AccionesMentor
            mentor={row.original}
            mentoria={mentoria}
            oscuro={oscuro}
            verEstudiantes={verEstudiantes}
          />
        ),
      },
    ],
    [mentoria, oscuro, verEstudiantes],
  );

  // eslint-disable-next-line react-hooks/incompatible-library
  const tabla = useReactTable({
    data: mentores,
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
    getRowId: (mentor) => String(mentor.id),
    autoResetPageIndex: true,
  });

  function limpiarFiltros() {
    setBuscar("");
    setFiltro("todos");
    tabla.setPageIndex(0);
  }

  const hayFiltros = buscar !== "" || filtro !== "todos";

  return (
    <section
      className={styles.superficie}
      aria-label="Mentores de la carrera"
      aria-busy={mentoria.cargando}
    >
      <div className={styles.barraHerramientas}>
        <div className={styles.grupoHerramientas}>
          <Buscador
            valor={buscar}
            onChange={(valor) => {
              setBuscar(valor);
              tabla.setPageIndex(0);
            }}
            placeholder="Buscar mentor..."
            etiqueta="Buscar mentor"
            disabled={mentoria.cargando}
          />

          <Filtro
            valor={filtro}
            onChange={(valor) => {
              setFiltro(valor);
              tabla.setPageIndex(0);
            }}
            opciones={FILTROS}
            etiqueta="Estado del mentor"
            disabled={mentoria.cargando}
          />
        </div>

        {hayFiltros && (
          <Boton variante="texto" onClick={limpiarFiltros}>
            Limpiar filtros
          </Boton>
        )}
      </div>

      {mentoria.cargando ? (
        <Cargando mensaje="Cargando mentores..." />
      ) : mentoria.errores.mentores ? (
        <ErrorConsulta
          mensaje={mentoria.errores.mentores}
          reintentar={mentoria.actualizar}
        />
      ) : mentores.length === 0 ? (
        <EstadoVacio
          icono={UsersRound}
          titulo={
            hayFiltros
              ? "No se encontraron mentores"
              : "No hay mentores registrados"
          }
          descripcion={
            hayFiltros
              ? "Prueba con otros criterios de búsqueda."
              : "Los mentores de tu carrera aparecerán aquí."
          }
          accion={hayFiltros ? limpiarFiltros : undefined}
          textoAccion="Limpiar filtros"
        />
      ) : (
        <>
          <div
            className={styles.tablaContenedor}
            role="region"
            tabIndex={0}
            aria-label="Listado de mentores"
          >
            <table className={styles.tabla}>
              <caption className={styles.soloLectores}>
                Mentores y capacidad de acompañamiento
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
            totalRegistros={mentores.length}
            entidad="mentores"
          />
        </>
      )}
    </section>
  );
}
