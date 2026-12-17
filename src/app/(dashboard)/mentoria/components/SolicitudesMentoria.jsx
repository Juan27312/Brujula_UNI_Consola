
"use client";

import { useMemo, useState } from "react";

import {
  useReactTable,
  getCoreRowModel,
  getPaginationRowModel,
} from "@tanstack/react-table";

import {
  Inbox,
  UserPlus,
  Eye,
  ArrowLeftRight,
} from "lucide-react";

import styles from "../Mentoria.module.css";

import {
  Boton,
  Buscador,
  Filtro,
  EstadoSolicitud,
  EstadoVacio,
  ErrorConsulta,
  Cargando,
  Paginacion,
  nombreEstudiante,
  normalizarTexto,
  formatearFecha,
} from "./MentoriaUI";

const TIPOS = [
  { valor: "todos", etiqueta: "Todas las solicitudes" },
  { valor: "orientada", etiqueta: "Asignación orientada" },
  { valor: "cambio", etiqueta: "Cambio de mentor" },
];

const ESTADOS = [
  { valor: "pendiente", etiqueta: "Pendientes" },
  { valor: "todos", etiqueta: "Todos los estados" },
  { valor: "asignada", etiqueta: "Asignadas" },
  { valor: "aprobada", etiqueta: "Aprobadas" },
  { valor: "rechazada", etiqueta: "Rechazadas" },
  { valor: "cancelada", etiqueta: "Canceladas" },
];

const COLUMNAS = [
  { accessorKey: "clave" },
];

export default function SolicitudesMentoria({
  mentoria,
}) {
  const [buscar, setBuscar] = useState("");
  const [tipo, setTipo] = useState("todos");
  const [estado, setEstado] = useState("pendiente");

  const [paginacion, setPaginacion] = useState({
    pageIndex: 0,
    pageSize: 10,
  });

  const solicitudes = useMemo(() => {
    const texto = normalizarTexto(buscar);

    const orientadas =
      mentoria.solicitudesOrientadas.map(
        (solicitud) => ({
          ...solicitud,
          tipoSolicitud: "orientada",
          clave: `orientada-${solicitud.id}`,
        })
      );

    const cambios =
      mentoria.solicitudesCambio.map(
        (solicitud) => ({
          ...solicitud,
          tipoSolicitud: "cambio",
          clave: `cambio-${solicitud.id}`,
        })
      );

    return [...orientadas, ...cambios]
      .filter((solicitud) => {
        if (
          tipo !== "todos" &&
          solicitud.tipoSolicitud !== tipo
        ) return false;

        if (
          estado !== "todos" &&
          solicitud.estado !== estado
        ) return false;

        const estudiante =
          mentoria.obtenerEstudiante(
            solicitud.estudiante_id
          );

        const contenido = normalizarTexto(
          [
            nombreEstudiante(
              estudiante || solicitud
            ),
            solicitud.motivo,
          ].join(" ")
        );

        return texto
          .split(/\s+/)
          .every((palabra) =>
            contenido.includes(palabra)
          );
      })
      .sort((a, b) => {
        const prioridadA =
          a.estado === "pendiente" ? 0 : 1;

        const prioridadB =
          b.estado === "pendiente" ? 0 : 1;

        if (prioridadA !== prioridadB) {
          return prioridadA - prioridadB;
        }

        return (
          (Date.parse(b.fecha_solicitud) || 0) -
          (Date.parse(a.fecha_solicitud) || 0)
        );
      });
  }, [
    mentoria.solicitudesOrientadas,
    mentoria.solicitudesCambio,
    mentoria.obtenerEstudiante,
    buscar,
    tipo,
    estado,
  ]);

  // eslint-disable-next-line react-hooks/incompatible-library
  const tabla = useReactTable({
    data: solicitudes,
    columns: COLUMNAS,
    state: { pagination: paginacion },
    onPaginationChange: setPaginacion,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getRowId: (solicitud) => solicitud.clave,
    autoResetPageIndex: true,
  });

  const error =
    tipo === "orientada"
      ? mentoria.errores.solicitudesOrientadas
      : tipo === "cambio"
        ? mentoria.errores.solicitudesCambio
        : mentoria.errores.solicitudesOrientadas ||
          mentoria.errores.solicitudesCambio;

  function limpiarFiltros() {
    setBuscar("");
    setTipo("todos");
    setEstado("pendiente");
    tabla.setPageIndex(0);
  }

  function abrirSolicitud(solicitud) {
    mentoria.abrirPanel(
      solicitud.tipoSolicitud === "orientada"
        ? "solicitud_orientada"
        : "solicitud_cambio",
      {
        estudianteId: solicitud.estudiante_id,
        solicitudId: solicitud.id,
      }
    );
  }

  return (
    <section
      className={styles.superficie}
      aria-label="Bandeja de solicitudes"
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
            placeholder="Buscar solicitud..."
            etiqueta="Buscar solicitud"
            disabled={mentoria.cargando}
          />

          <Filtro
            valor={tipo}
            onChange={(valor) => {
              setTipo(valor);
              tabla.setPageIndex(0);
            }}
            opciones={TIPOS}
            etiqueta="Tipo de solicitud"
            disabled={mentoria.cargando}
          />

          <Filtro
            valor={estado}
            onChange={(valor) => {
              setEstado(valor);
              tabla.setPageIndex(0);
            }}
            opciones={ESTADOS}
            etiqueta="Estado de solicitud"
            disabled={mentoria.cargando}
          />
        </div>

        {(buscar ||
          tipo !== "todos" ||
          estado !== "pendiente") && (
          <Boton
            variante="texto"
            onClick={limpiarFiltros}
          >
            Limpiar filtros
          </Boton>
        )}
      </div>

      {mentoria.cargando ? (
        <Cargando mensaje="Cargando solicitudes..." />
      ) : error ? (
        <ErrorConsulta
          mensaje={error}
          reintentar={mentoria.actualizar}
        />
      ) : solicitudes.length === 0 ? (
        <EstadoVacio
          icono={Inbox}
          titulo={
            estado === "pendiente" && !buscar
              ? "No hay solicitudes pendientes"
              : "No se encontraron solicitudes"
          }
          descripcion={
            estado === "pendiente" && !buscar
              ? "Las nuevas solicitudes de los estudiantes aparecerán aquí."
              : "Prueba con otros criterios de búsqueda."
          }
          accion={
            estado === "pendiente"
              ? () => setEstado("todos")
              : limpiarFiltros
          }
          textoAccion={
            estado === "pendiente"
              ? "Ver todas las solicitudes"
              : "Limpiar filtros"
          }
        />
      ) : (
        <>
          <div
            className={styles.tablaContenedor}
            role="region"
            tabIndex={0}
            aria-label="Listado de solicitudes"
          >
            <table className={styles.tabla}>
              <caption className={styles.soloLectores}>
                Solicitudes de mentoría
              </caption>

              <thead>
                <tr>
                  <th scope="col">Estudiante</th>
                  <th scope="col">Tipo de solicitud</th>
                  <th scope="col">Fecha</th>
                  <th scope="col">Estado</th>
                  <th
                    scope="col"
                    className={styles.celdaAcciones}
                  >
                    Acciones
                  </th>
                </tr>
              </thead>

              <tbody>
                {tabla.getRowModel().rows.map((fila) => {
                  const solicitud = fila.original;

                  const estudiante =
                    mentoria.obtenerEstudiante(
                      solicitud.estudiante_id
                    );

                  const orientada =
                    solicitud.tipoSolicitud === "orientada";

                  const pendiente =
                    solicitud.estado === "pendiente";

                  return (
                    <tr key={fila.id}>
                      <td>
                        <span className={styles.celdaPrincipal}>
                          {nombreEstudiante(
                            estudiante || solicitud
                          )}
                        </span>
                      </td>

                      <td>
                        {orientada
                          ? "Asignación orientada"
                          : "Cambio de mentor"}
                      </td>

                      <td>
                        {formatearFecha(
                          solicitud.fecha_solicitud
                        )}
                      </td>

                      <td>
                        <EstadoSolicitud
                          estado={solicitud.estado}
                        />
                      </td>

                      <td className={styles.celdaAcciones}>
                        <Boton
                          variante={
                            pendiente
                              ? "primario"
                              : "secundario"
                          }
                          icono={
                            pendiente
                              ? orientada
                                ? UserPlus
                                : ArrowLeftRight
                              : Eye
                          }
                          disabled={mentoria.ocupado}
                          onClick={() =>
                            abrirSolicitud(solicitud)
                          }
                        >
                          {pendiente
                            ? "Atender"
                            : "Ver detalle"}
                        </Boton>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <Paginacion
            tabla={tabla}
            totalRegistros={solicitudes.length}
            entidad="solicitudes"
          />
        </>
      )}
    </section>
  );
}
