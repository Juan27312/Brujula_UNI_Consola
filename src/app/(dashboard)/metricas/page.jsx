
"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { supabase } from "@/lib/supabaseClient";
import { motion } from "motion/react";
import { Tooltip as RadixTooltip } from "radix-ui";

import {
  useReactTable,
  getCoreRowModel,
  getPaginationRowModel,
} from "@tanstack/react-table";

import {
  Clock3,
  GraduationCap,
  RefreshCw,
  Search,
  Star,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import "./metricas.css";

const PERIODOS = [
  { value: "gestion", label: "Gestión actual" },
  { value: "7", label: "Últimos 7 días" },
  { value: "30", label: "Últimos 30 días" },
  { value: "90", label: "Últimos 90 días" },
  { value: "year", label: "Año actual" },
  { value: "all", label: "Historial completo" },
  { value: "custom", label: "Elegir fechas" },
];

const ORDENES = [
  { value: "mejor", label: "Mejor puntuación" },
  { value: "valoraciones", label: "Más valoraciones" },
  { value: "comentarios", label: "Más comentarios" },
  { value: "recientes", label: "Más recientes" },
];

const AGRUPACIONES = [
  { value: "auto", label: "Automático" },
  { value: "day", label: "Día" },
  { value: "week", label: "Semana" },
  { value: "month", label: "Mes" },
];

const nf = new Intl.NumberFormat("es-PE", {
  maximumFractionDigits: 0,
});

const formatoNumero = v =>
  nf.format(Number(v) || 0);

const formatoDecimal = v =>
  new Intl.NumberFormat("es-PE", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(Number(v) || 0);

function formatoDuracion(minutos) {
  const valor = Number(minutos);

  if (!Number.isFinite(valor) || valor < 0) {
    return "—";
  }

  const segundos = Math.round(valor * 60);
  const dias = Math.floor(segundos / 86400);
  const horas = Math.floor(
    (segundos % 86400) / 3600
  );
  const mins = Math.floor(
    (segundos % 3600) / 60
  );
  const segs = segundos % 60;

  if (dias > 0) {
    return `${formatoNumero(dias)} d${
      horas ? ` ${horas} h` : ""
    }${mins ? ` ${mins} min` : ""}`;
  }

  if (horas > 0) {
    return `${horas} h${mins ? ` ${mins} min` : ""}`;
  }

  if (mins > 0) {
    return `${mins} min${segs ? ` ${segs} s` : ""}`;
  }

  return `${segs} s`;
}

function etiquetaEjeTiempo(minutos) {
  const valor = Number(minutos) || 0;

  if (valor >= 1440) {
    return `${formatoDecimal(valor / 1440)} d`;
  }

  if (valor >= 60) {
    return `${formatoDecimal(valor / 60)} h`;
  }

  return `${formatoNumero(valor)} min`;
}

function fechaVisible(valor) {
  if (!valor) return "—";

  if (/^\d{4}-\d{2}-\d{2}$/.test(valor)) {
    return valor.split("-").reverse().join("/");
  }

  const fecha = new Date(valor);

  if (Number.isNaN(fecha.getTime())) {
    return "—";
  }

  return fecha.toLocaleDateString("es-PE", {
    timeZone: "America/Lima",
  });
}

function calcularRango(
  periodo,
  contexto,
  desde,
  hasta
) {
  if (!contexto?.fecha_actual) return null;

  const hoy = contexto.fecha_actual;

  if (periodo === "all") {
    return {
      p_desde: null,
      p_hasta: hoy,
    };
  }

  if (periodo === "gestion") {
    if (!contexto.fecha_inicio_gestion) {
      return null;
    }

    return {
      p_desde: contexto.fecha_inicio_gestion,
      p_hasta: hoy,
    };
  }

  if (periodo === "year") {
    return {
      p_desde: `${hoy.slice(0, 4)}-01-01`,
      p_hasta: hoy,
    };
  }

  if (periodo === "custom") {
    if (
      !desde ||
      !hasta ||
      desde > hasta ||
      hasta > hoy
    ) {
      return null;
    }

    return {
      p_desde: desde,
      p_hasta: hasta,
    };
  }

  const cantidad = Number(periodo);

  if (![7, 30, 90].includes(cantidad)) {
    return null;
  }

  const inicio = new Date(
    `${hoy}T00:00:00Z`
  );

  inicio.setUTCDate(
    inicio.getUTCDate() - cantidad + 1
  );

  return {
    p_desde: inicio.toISOString().slice(0, 10),
    p_hasta: hoy,
  };
}

function agrupacionEfectiva(
  seleccion,
  fechas
) {
  if (seleccion !== "auto") {
    return seleccion;
  }

  if (!fechas?.p_desde) {
    return "month";
  }

  const inicio = Date.parse(
    `${fechas.p_desde}T00:00:00Z`
  );

  const fin = Date.parse(
    `${fechas.p_hasta}T00:00:00Z`
  );

  const dias =
    Math.floor((fin - inicio) / 86400000) + 1;

  if (dias > 120) return "month";
  if (dias > 30) return "week";

  return "day";
}

function estadoVacio(texto) {
  return (
    <div className="rounded-xl border border-dashed border-[#DDD4C9] bg-[#FCFAF7] px-5 py-12 text-center text-sm text-[#6E655D]">
      {texto}
    </div>
  );
}

function Indicador({
  nombre,
  valor,
  nota,
}) {
  return (
    <div className="metricas-kpi">
      <p className="metricas-kpi-title">
        {nombre}
      </p>

      <p className="metricas-kpi-value">
        {valor}
      </p>

      <p className="metricas-kpi-detail">
        {nota}
      </p>
    </div>
  );
}

const columnasDetalle = [
  { accessorKey: "titulo", header: "Publicación" },
  { accessorKey: "categoria_nombre", header: "Categoría" },
  { accessorKey: "carreras", header: "Destinatarios" },
  { accessorKey: "promedio_estrellas", header: "Puntuación" },
  { accessorKey: "total_valoraciones", header: "Valoraciones" },
  { accessorKey: "total_comentarios", header: "Comentarios" },
  { accessorKey: "fecha_publicacion", header: "Fecha" },
];

const VACIO = [];

export default function Metricas() {
  const [admin, setAdmin] = useState(null);
  const [carreras, setCarreras] = useState([]);

  const [seccion, setSeccion] =
    useState("institucional");

  const [periodo, setPeriodo] = useState("year");
  const [carrera, setCarrera] = useState("all");
  const [orden, setOrden] = useState("mejor");
  const [categoria, setCategoria] = useState("all");
  const [busqueda, setBusqueda] = useState("");

  const [paginacion, setPaginacion] = useState({
    pageIndex: 0,
    pageSize: 3,
  });

  const [agrupacion, setAgrupacion] =
    useState("auto");

  const [
    agrupacionParticipacion,
    setAgrupacionParticipacion,
  ] = useState("auto");

  const [fechaDesde, setFechaDesde] = useState("");
  const [fechaHasta, setFechaHasta] = useState("");

  const [compararPor, setCompararPor] =
    useState("minutos");

  const [detalleAbierto, setDetalleAbierto] =
    useState(false);

  const [
    estudiantesRegistrados,
    setEstudiantesRegistrados,
  ] = useState(null);

  const [resultado, setResultado] = useState(null);
  const [errorConsulta, setErrorConsulta] =
    useState(null);

  const [cargandoPerfil, setCargandoPerfil] =
    useState(true);

  const [errorPerfil, setErrorPerfil] =
    useState("");

  const [revision, setRevision] = useState(0);

  const perfilAnterior = useRef(null);

  const esGeneral =
    admin?.rol === "admin_general";

  // =============================================
  // CONTEXTO ADMINISTRATIVO
  // =============================================

  useEffect(() => {
    let vigente = true;

    async function iniciar() {
      setCargandoPerfil(true);
      setErrorPerfil("");
      setErrorConsulta(null);
      setAdmin(null);
      setResultado(null);
      setEstudiantesRegistrados(null);

      try {
        const {
          data: perfil,
          error: errorAdmin,
        } = await supabase.rpc(
          "brujula_contexto_metricas"
        );

        if (
          errorAdmin ||
          !perfil ||
          !["admin_general", "admin_carrera"]
            .includes(perfil.rol)
        ) {
          throw new Error(
            "No fue posible verificar el acceso administrativo."
          );
        }

        const general =
          perfil.rol === "admin_general";

        let consulta = supabase
          .from("carreras")
          .select("id,nombre")
          .order("nombre");

        if (!general) {
          consulta = consulta.eq(
            "id",
            perfil.carrera_id
          );
        }

        const {
          data: catalogo,
          error: errorCarreras,
        } = await consulta;

        if (errorCarreras) {
          throw new Error(
            "No fue posible consultar las carreras."
          );
        }

        if (!vigente) return;

        const clave = [
          perfil.id,
          perfil.rol,
          perfil.carrera_id ?? "",
          perfil.fecha_inicio_gestion ?? "",
        ].join(":");

        if (perfilAnterior.current !== clave) {
          setSeccion(
            general ? "institucional" : "carreras"
          );

          setPeriodo(
            general ? "year" : "gestion"
          );

          setCarrera("all");
          setCategoria("all");
          setBusqueda("");
          setFechaDesde("");
          setFechaHasta("");
          setDetalleAbierto(false);

          perfilAnterior.current = clave;
        } else {
          setCategoria("all");

          setCarrera(anterior =>
            anterior === "all" ||
            (catalogo ?? []).some(
              c => String(c.id) === anterior
            )
              ? anterior
              : "all"
          );
        }

        setPaginacion({
          pageIndex: 0,
          pageSize: 3,
        });

        setCarreras(catalogo ?? []);

        if (general) {
          const {
            data: total,
            error: errorTotal,
          } = await supabase.rpc(
            "brujula_total_estudiantes"
          );

          if (!vigente) return;

          if (!errorTotal) {
            setEstudiantesRegistrados(total ?? 0);
          }
        }

        if (!vigente) return;

        setAdmin(perfil);

      } catch (error) {
        if (vigente) {
          setErrorPerfil(
            error.message ||
            "No fue posible cargar las métricas."
          );
        }
      } finally {
        if (vigente) {
          setCargandoPerfil(false);
        }
      }
    }

    iniciar();

    return () => {
      vigente = false;
    };
  }, [revision]);

  // =============================================
  // FILTROS AUTORIZADOS
  // =============================================

  const carreraEfectiva = !admin
    ? "all"
    : esGeneral
      ? seccion === "institucional"
        ? "all"
        : carrera
      : String(admin.carrera_id);

  const fechas = useMemo(
    () => calcularRango(
      periodo,
      admin,
      fechaDesde,
      fechaHasta
    ),
    [periodo, admin, fechaDesde, fechaHasta]
  );

  const mostrarComparacion =
    esGeneral &&
    seccion === "uso" &&
    carreraEfectiva === "all";

  const consulta = useMemo(() => {
    if (!admin || !fechas) {
      return null;
    }

    if (
      admin.rol === "admin_carrera" &&
      seccion === "institucional"
    ) {
      return null;
    }

    const carreraId =
      carreraEfectiva === "all"
        ? null
        : Number(carreraEfectiva);

    const configuracion = {
      revision,
      adminId: admin.id,
      rol: admin.rol,
      seccion,
      fechas,
      carreraId,

      categoria:
        seccion === "uso"
          ? "all"
          : categoria,

      agrupacion:
        agrupacionEfectiva(
          seccion === "uso"
            ? agrupacion
            : agrupacionParticipacion,
          fechas
        ),

      comparar: mostrarComparacion,
    };

    return {
      ...configuracion,
      clave: JSON.stringify(configuracion),
    };

  }, [
    admin,
    fechas,
    revision,
    seccion,
    carreraEfectiva,
    categoria,
    agrupacion,
    agrupacionParticipacion,
    mostrarComparacion,
  ]);

  // =============================================
  // CONSULTAR MÉTRICAS
  // =============================================

  useEffect(() => {
    if (!consulta) return;

    let vigente = true;

    async function cargar() {
      setErrorConsulta(null);

      try {
        const argumentosUso = {
          ...consulta.fechas,
          p_carrera_id: consulta.carreraId,
        };

        let datos;

        if (consulta.seccion === "uso") {

          const [
            usoRes,
            resumenRes,
            comparacionRes,
          ] = await Promise.all([

            supabase.rpc(
              "brujula_metricas_uso",
              {
                ...argumentosUso,
                p_agrupacion:
                  consulta.agrupacion,
              }
            ),

            supabase.rpc(
              "brujula_metricas_uso_resumen",
              argumentosUso
            ),

            consulta.comparar
              ? supabase.rpc(
                  "brujula_metricas_uso_carreras",
                  argumentosUso
                )
              : Promise.resolve({
                  data: [],
                  error: null,
                }),

          ]);

          if (
            usoRes.error ||
            resumenRes.error ||
            comparacionRes.error
          ) {
            throw new Error(
              "No fue posible consultar el uso del aplicativo."
            );
          }

          datos = {
            publicaciones: [],
            interacciones: [],
            uso: usoRes.data ?? [],
            usoConsolidado:
              resumenRes.data?.[0] ?? null,
            comparacionCarreras:
              comparacionRes.data ?? [],
          };

        } else {

          const grupo =
            consulta.categoria === "all"
              ? null
              : consulta.categoria.split(":")[0];

          const categoriaId =
            consulta.categoria === "all"
              ? null
              : Number(
                  consulta.categoria.split(":")[1]
                );

          const [
            publicacionesRes,
            interaccionesRes,
          ] = await Promise.all([

            supabase.rpc(
              "brujula_metricas_publicaciones_categorias",
              consulta.fechas
            ),

            supabase.rpc(
              "brujula_metricas_interacciones",
              {
                ...consulta.fechas,

                p_alcance:
                  consulta.seccion === "institucional"
                    ? "institucional"
                    : "carreras",

                p_carrera_id:
                  consulta.seccion === "carreras"
                    ? consulta.carreraId
                    : null,

                p_categoria_grupo: grupo,
                p_categoria_id: categoriaId,

                p_agrupacion:
                  consulta.agrupacion,
              }
            ),

          ]);

          if (
            publicacionesRes.error ||
            interaccionesRes.error
          ) {
            throw new Error(
              "No fue posible consultar las métricas de publicaciones."
            );
          }

          datos = {
            publicaciones:
              publicacionesRes.data ?? [],

            interacciones:
              interaccionesRes.data ?? [],

            uso: [],
            usoConsolidado: null,
            comparacionCarreras: [],
          };

        }

        if (!vigente) return;

        setResultado({
          clave: consulta.clave,
          ...datos,
        });

      } catch (error) {
        if (!vigente) return;

        setErrorConsulta({
          clave: consulta.clave,

          mensaje:
            error.message ||
            "No fue posible consultar las métricas.",
        });
      }
    }

    cargar();

    return () => {
      vigente = false;
    };

  }, [consulta]);

  const resultadoActual =
    consulta &&
    resultado?.clave === consulta.clave
      ? resultado
      : null;

  const error =
    errorPerfil ||
    (
      consulta &&
      errorConsulta?.clave === consulta.clave
        ? errorConsulta.mensaje
        : ""
    );

  const cargando =
    cargandoPerfil ||
    Boolean(
      consulta &&
      !resultadoActual &&
      !error
    );

  const mostrarResultados =
    Boolean(
      admin &&
      consulta &&
      resultadoActual &&
      !error &&
      !cargando
    );

  // =============================================
  // CAMBIOS DE FILTROS
  // =============================================

  function reiniciarPagina() {
    setPaginacion({
      pageIndex: 0,
      pageSize: 3,
    });
  }

  function cambiarSeccion(valor) {
    setSeccion(valor);
    setCategoria("all");
    setBusqueda("");
    setDetalleAbierto(false);
    reiniciarPagina();
  }

  function cambiarPeriodo(valor) {
    setPeriodo(valor);
    setCategoria("all");
    reiniciarPagina();
  }

  function cambiarCarrera(valor) {
    setCarrera(valor);
    setCategoria("all");
    reiniciarPagina();
  }

  function cambiarFechaDesde(valor) {
    setFechaDesde(valor);
    setCategoria("all");
    reiniciarPagina();
  }

  function cambiarFechaHasta(valor) {
    setFechaHasta(valor);
    setCategoria("all");
    reiniciarPagina();
  }

  // =============================================
  // PUBLICACIONES Y CATEGORÍAS
  // =============================================

  const publicaciones =
    resultado?.publicaciones ?? VACIO;

  const publicacionesBase = useMemo(() => {
    let lista = publicaciones.filter(p =>
      seccion === "institucional"
        ? p.alcance === "institucional"
        : p.alcance === "carreras"
    );

    if (
      esGeneral &&
      seccion === "carreras" &&
      carreraEfectiva !== "all"
    ) {
      const nombre = carreras.find(
        c => String(c.id) === carreraEfectiva
      )?.nombre;

      lista = lista.filter(p =>
        nombre &&
        String(p.carreras || "")
          .split(", ")
          .includes(nombre)
      );
    }

    return lista;

  }, [
    publicaciones,
    seccion,
    esGeneral,
    carreraEfectiva,
    carreras,
  ]);

  const categoriasDisponibles = useMemo(() => {
    const mapa = new Map();

    publicacionesBase.forEach(p => {
      if (
        p.categoria_grupo == null ||
        p.categoria_id == null
      ) {
        return;
      }

      const clave =
        `${p.categoria_grupo}:${p.categoria_id}`;

      if (!mapa.has(clave)) {
        mapa.set(clave, {
          clave,
          nombre:
            p.categoria_nombre || "Sin categoría",
        });
      }
    });

    return [...mapa.values()].sort((a, b) =>
      a.nombre.localeCompare(
        b.nombre,
        "es",
        { sensitivity: "base" }
      )
    );

  }, [publicacionesBase]);

  const publicacionesVisibles = useMemo(() => {
    const lista =
      categoria === "all"
        ? publicacionesBase
        : publicacionesBase.filter(
            p =>
              `${p.categoria_grupo}:${p.categoria_id}`
              === categoria
          );

    return [...lista].sort((a, b) => {
      if (orden === "comentarios") {
        return Number(b.total_comentarios) -
          Number(a.total_comentarios);
      }

      if (orden === "valoraciones") {
        return Number(b.total_valoraciones) -
          Number(a.total_valoraciones);
      }

      if (orden === "recientes") {
        return new Date(b.fecha_publicacion) -
          new Date(a.fecha_publicacion);
      }

      if (
        !Number(a.total_valoraciones) &&
        Number(b.total_valoraciones)
      ) {
        return 1;
      }

      if (
        !Number(b.total_valoraciones) &&
        Number(a.total_valoraciones)
      ) {
        return -1;
      }

      return (
        Number(b.promedio_estrellas || 0) -
        Number(a.promedio_estrellas || 0)
      ) || (
        Number(b.total_valoraciones) -
        Number(a.total_valoraciones)
      );
    });

  }, [publicacionesBase, categoria, orden]);

  const publicacionesEncontradas = useMemo(() => {
    const termino =
      busqueda.trim().toLocaleLowerCase("es");

    if (!termino) {
      return publicacionesVisibles;
    }

    return publicacionesVisibles.filter(p =>
      String(p.titulo || "")
        .toLocaleLowerCase("es")
        .includes(termino)
    );

  }, [publicacionesVisibles, busqueda]);

  const tablaPublicaciones = useReactTable({
    data: publicacionesEncontradas,
    columns: columnasDetalle,

    state: {
      pagination: paginacion,
    },

    onPaginationChange: setPaginacion,

    getCoreRowModel: getCoreRowModel(),

    getPaginationRowModel:
      getPaginationRowModel(),

    autoResetPageIndex: false,
  });

  const totalPaginas = Math.max(
    1,
    tablaPublicaciones.getPageCount()
  );

  const paginaActual = Math.min(
    paginacion.pageIndex + 1,
    totalPaginas
  );

  const publicacionesPagina =
    tablaPublicaciones
      .getRowModel()
      .rows
      .map(fila => fila.original);

  const rankingCompleto = useMemo(
    () =>
      publicacionesVisibles
        .filter(
          p => Number(p.total_valoraciones) > 0
        )
        .sort(
          (a, b) =>
            Number(b.promedio_estrellas) -
            Number(a.promedio_estrellas) ||
            Number(b.total_valoraciones) -
            Number(a.total_valoraciones)
        ),
    [publicacionesVisibles]
  );

  const estadisticas = useMemo(() => {
    const valoraciones =
      publicacionesVisibles.reduce(
        (acc, p) =>
          acc + Number(p.total_valoraciones || 0),
        0
      );

    const suma =
      publicacionesVisibles.reduce(
        (acc, p) =>
          acc +
          Number(p.promedio_estrellas || 0) *
          Number(p.total_valoraciones || 0),
        0
      );

    const comentarios =
      publicacionesVisibles.reduce(
        (acc, p) =>
          acc + Number(p.total_comentarios || 0),
        0
      );

    return {
      valoraciones,
      promedio:
        valoraciones
          ? suma / valoraciones
          : null,
      comentarios,
    };

  }, [publicacionesVisibles]);

  // =============================================
  // PARTICIPACIÓN
  // =============================================

  const interacciones =
    resultadoActual?.interacciones ?? VACIO;

  const participacionGrafico = useMemo(() => {
    const periodos = new Map();

    interacciones.forEach(fila => {
      const fecha = String(fila.periodo || "");

      if (!fecha) return;

      const actual = periodos.get(fecha) || {
        periodo: fecha,
        valoraciones: 0,
        comentarios: 0,
      };

      actual.valoraciones +=
        Number(fila.total_valoraciones || 0);

      actual.comentarios +=
        Number(fila.total_comentarios || 0);

      periodos.set(fecha, actual);
    });

    return [...periodos.values()]
      .sort((a, b) =>
        a.periodo.localeCompare(b.periodo)
      )
      .map(p => ({
        ...p,
        etiqueta: fechaVisible(p.periodo),
      }));

  }, [interacciones]);

  const totalParticipacion = useMemo(
    () => participacionGrafico.reduce(
      (total, fila) => ({
        valoraciones:
          total.valoraciones + fila.valoraciones,
        comentarios:
          total.comentarios + fila.comentarios,
      }),
      {
        valoraciones: 0,
        comentarios: 0,
      }
    ),
    [participacionGrafico]
  );

  // =============================================
  // USO DEL APLICATIVO
  // =============================================

  const usoVisible =
    resultadoActual?.uso ?? VACIO;

  const usoConsolidado =
    resultadoActual?.usoConsolidado ?? null;

  const usoResumen = useMemo(() => ({
    sesiones:
      Number(usoConsolidado?.total_sesiones ?? 0),

    sinCierre:
      Number(usoConsolidado?.sesiones_sin_cierre ?? 0),

    minutos:
      Number(usoConsolidado?.minutos_uso ?? 0),

    promedio:
      usoConsolidado?.promedio_minutos_sesion == null
        ? null
        : Number(
            usoConsolidado.promedio_minutos_sesion
          ),

    estudiantes:
      Number(usoConsolidado?.estudiantes_activos ?? 0),

    promedioEstudiante:
      Number(
        usoConsolidado?.promedio_minutos_estudiante ?? 0
      ),

  }), [usoConsolidado]);

  const usoGrafico = useMemo(() => {
    const mapa = new Map();

    usoVisible.forEach(fila => {
      const clave = String(fila.periodo);

      mapa.set(
        clave,
        (mapa.get(clave) || 0) +
          Number(fila.minutos_uso || 0)
      );
    });

    return [...mapa]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([dia, minutos]) => ({
        periodo: dia,
        etiqueta: fechaVisible(dia),
        minutos,
      }));

  }, [usoVisible]);

  const comparacionCarreras =
    resultadoActual?.comparacionCarreras ?? VACIO;

  const comparacionGrafico = useMemo(() => {
    const clave =
      compararPor === "estudiantes"
        ? "estudiantes_activos"
        : compararPor === "sesiones"
          ? "total_sesiones"
          : compararPor === "promedio"
            ? "promedio_minutos_estudiante"
            : "minutos_uso";

    return comparacionCarreras
      .map(fila => ({
        id: fila.carrera_id,

        carrera:
          fila.carrera || "Sin carrera",

        valor:
          Number(fila[clave] ?? 0),

        estudiantes:
          Number(fila.estudiantes_activos ?? 0),

        sesiones:
          Number(fila.total_sesiones ?? 0),

        minutos:
          Number(fila.minutos_uso ?? 0),

        promedio:
          Number(
            fila.promedio_minutos_estudiante ?? 0
          ),
      }))
      .sort(
        (a, b) =>
          b.valor - a.valor ||
          a.carrera.localeCompare(b.carrera, "es")
      );

  }, [comparacionCarreras, compararPor]);

  const compararTiempo =
    compararPor === "minutos" ||
    compararPor === "promedio";

  const maximoComparacion = Math.max(
    1,
    ...comparacionGrafico.map(f => f.valor)
  );

  const campo = "metricas-control";
  const panel = "metricas-panel";
  const tabla = "metricas-table";
  const celda = "metricas-cell";
  const cabecera = "metricas-table-head";
  const etiqueta = "metricas-label";

  // =============================================
  // INTERFAZ
  // =============================================

  return (
    <main className="metricas-page">
      <div className="metricas-container">

        {/* ENCABEZADO */}

        <header className="metricas-header">
          <div className="metricas-title-block">
            <h1 className="metricas-title">
              Portafolio de Métricas
            </h1>

            <p className="metricas-subtitle">
              {!admin
                ? "Resultados de Brújula UNI"
                : esGeneral
                  ? "Análisis institucional y por carrera"
                  : `Resultados de ${admin.carrera_nombre || "mi carrera"}`}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setRevision(n => n + 1)}
            disabled={cargando}
            className="metricas-refresh"
          >
            <RefreshCw
              size={15}
              className={
                cargando ? "animate-spin" : ""
              }
            />

            Actualizar
          </button>
        </header>

        {admin && (
          <>
            {/* NAVEGACIÓN */}

            <nav
              className="metricas-tabs"
              role="tablist"
              aria-label="Ámbitos de métricas"
            >
              {[
                ...(esGeneral
                  ? [{
                      id: "institucional",
                      label: "Publicaciones generales",
                      icono: Star,
                    }]
                  : []),

                {
                  id: "carreras",

                  label: esGeneral
                    ? "Publicaciones por carrera"
                    : "Publicaciones de mi carrera",

                  icono: GraduationCap,
                },

                {
                  id: "uso",
                  label: "Uso del aplicativo",
                  icono: Clock3,
                },

              ].map(
                ({ id, label, icono: Icono }) => (
                  <button
                    type="button"
                    key={id}
                    role="tab"
                    aria-selected={seccion === id}
                    onClick={() =>
                      cambiarSeccion(id)
                    }
                    className={`metricas-tab ${
                      seccion === id
                        ? "metricas-tab--active"
                        : ""
                    }`}
                  >
                    <Icono size={16} />
                    {label}
                  </button>
                )
              )}
            </nav>

            {/* FILTROS */}

            <section
              aria-label="Filtros de análisis"
              className={`${panel} metricas-filter-panel`}
            >
              <div
                className={`metricas-filter-grid ${
                  seccion === "uso"
                    ? "metricas-filter-grid--uso"
                    : ""
                }`}
              >
                <div className="min-w-0">
                  <label
                    className={etiqueta}
                    htmlFor="met-periodo"
                  >
                    Período
                  </label>

                  <select
                    id="met-periodo"
                    className={campo}
                    value={periodo}
                    onChange={e =>
                      cambiarPeriodo(e.target.value)
                    }
                  >
                    {PERIODOS
                      .filter(
                        p =>
                          p.value !== "gestion" ||
                          !esGeneral
                      )
                      .map(p => (
                        <option
                          key={p.value}
                          value={p.value}
                        >
                          {p.label}
                        </option>
                      ))}
                  </select>
                </div>

                {/* ÁMBITO O CARRERA */}

                {esGeneral &&
                seccion !== "institucional" ? (
                  <div className="min-w-0">
                    <label
                      className={etiqueta}
                      htmlFor="met-carrera"
                    >
                      Carrera
                    </label>

                    <select
                      id="met-carrera"
                      className={campo}
                      value={carrera}
                      onChange={e =>
                        cambiarCarrera(e.target.value)
                      }
                    >
                      <option value="all">
                        Todas las carreras
                      </option>

                      {carreras.map(c => (
                        <option
                          key={c.id}
                          value={String(c.id)}
                        >
                          {c.nombre}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div className="min-w-0">
                    <p className={etiqueta}>
                      {esGeneral
                        ? "Ámbito"
                        : "Mi carrera"}
                    </p>

                    <div className="flex min-h-[41px] items-center gap-2 rounded-md border border-[#E9E3D6] bg-[#F3EDE0] px-3 py-2 text-[13px] font-semibold text-[#514943]">
                      {esGeneral ? (
                        <Star
                          size={16}
                          className="shrink-0 text-[#7D1914]"
                        />
                      ) : (
                        <GraduationCap
                          size={17}
                          className="shrink-0 text-[#7D1914]"
                        />
                      )}

                      <span className="min-w-0 break-words">
                        {esGeneral
                          ? "Toda la UNI"
                          : admin.carrera_nombre}
                      </span>
                    </div>
                  </div>
                )}

                {seccion === "uso" ? (
                  <div className="min-w-0">
                    <label
                      className={etiqueta}
                      htmlFor="met-agrupacion"
                    >
                      Agrupar uso por
                    </label>

                    <select
                      id="met-agrupacion"
                      className={campo}
                      value={agrupacion}
                      onChange={e =>
                        setAgrupacion(e.target.value)
                      }
                    >
                      {AGRUPACIONES.map(a => (
                        <option
                          key={a.value}
                          value={a.value}
                        >
                          {a.label}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <>
                    <div className="min-w-0">
                      <label
                        className={etiqueta}
                        htmlFor="met-categoria"
                      >
                        Tipo de contenido
                      </label>

                      <select
                        id="met-categoria"
                        className={campo}
                        value={categoria}
                        disabled={!fechas}
                        onChange={e => {
                          setCategoria(e.target.value);
                          reiniciarPagina();
                        }}
                      >
                        <option value="all">
                          Todas las categorías
                        </option>

                        {categoria !== "all" &&
                          !categoriasDisponibles.some(
                            c => c.clave === categoria
                          ) && (
                            <option value={categoria}>
                              Categoría seleccionada
                            </option>
                          )}

                        {categoriasDisponibles.map(c => (
                          <option
                            key={c.clave}
                            value={c.clave}
                          >
                            {c.nombre}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="min-w-0">
                      <label
                        className={etiqueta}
                        htmlFor="met-orden"
                      >
                        Ordenar publicaciones
                      </label>

                      <select
                        id="met-orden"
                        className={campo}
                        value={orden}
                        onChange={e => {
                          setOrden(e.target.value);
                          reiniciarPagina();
                        }}
                      >
                        {ORDENES.map(o => (
                          <option
                            key={o.value}
                            value={o.value}
                          >
                            {o.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </>
                )}
              </div>

              {/* PERÍODO PERSONALIZADO */}

              {periodo === "custom" && (
                <div className="mt-3 flex flex-wrap gap-3 border-t border-[#EEEAE4] pt-3">
                  <div>
                    <label
                      htmlFor="met-desde"
                      className={etiqueta}
                    >
                      Desde
                    </label>

                    <input
                      id="met-desde"
                      type="date"
                      className={campo}
                      value={fechaDesde}
                      max={
                        fechaHasta ||
                        admin.fecha_actual
                      }
                      onChange={e =>
                        cambiarFechaDesde(
                          e.target.value
                        )
                      }
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="met-hasta"
                      className={etiqueta}
                    >
                      Hasta
                    </label>

                    <input
                      id="met-hasta"
                      type="date"
                      className={campo}
                      value={fechaHasta}
                      min={fechaDesde || undefined}
                      max={admin.fecha_actual}
                      onChange={e =>
                        cambiarFechaHasta(
                          e.target.value
                        )
                      }
                    />
                  </div>
                </div>
              )}

              {periodo === "custom" && !fechas && (
                <p
                  className="metricas-date-notice"
                  role="status"
                >
                  {!fechaDesde || !fechaHasta
                    ? "Seleccione ambas fechas para consultar las métricas."
                    : "Revise el intervalo de fechas seleccionado."}
                </p>
              )}

              {fechas && (
                <p className="mt-3 text-[12px] leading-relaxed text-[#716C65]">
                  <strong className="text-[#514943]">
                    {periodo === "gestion"
                      ? "Gestión actual: "
                      : "Período consultado: "}
                  </strong>

                  {fechas.p_desde
                    ? `Del ${fechaVisible(fechas.p_desde)} al ${fechaVisible(fechas.p_hasta)}.`
                    : `Todo el historial hasta el ${fechaVisible(fechas.p_hasta)}.`}
                </p>
              )}

              <p className="mt-2 text-[11px] leading-relaxed text-[#827D77]">
                {seccion === "uso"
                  ? "Las sesiones se agrupan según su fecha de inicio."
                  : "Las publicaciones se filtran por fecha de creación. Las valoraciones y comentarios del detalle son acumulados; el gráfico de participación utiliza las fechas de las interacciones."}
              </p>
            </section>
          </>
        )}

        {/* MENSAJES */}

        {error && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            {error}

            <button
              type="button"
              className="ml-3 font-semibold underline"
              onClick={() => setRevision(n => n + 1)}
            >
              Reintentar
            </button>
          </div>
        )}

        {cargando && (
          <div
            role="status"
            className="rounded-lg border border-[#E4E1DB] bg-white px-4 py-3 text-sm text-[#77716A]"
          >
            Consultando información de Brújula UNI…
          </div>
        )}

        {/* PUBLICACIONES */}

        {mostrarResultados &&
        seccion !== "uso" && (
          <>
            <section
              aria-label="Resumen de publicaciones"
              className={`${panel} metricas-kpis metricas-kpis--publicaciones`}
            >
              <Indicador
                nombre="Publicaciones"
                valor={formatoNumero(
                  publicacionesVisibles.length
                )}
                nota="Creadas en el período"
              />

              <Indicador
                nombre="Valoración promedio"
                valor={
                  estadisticas.promedio == null
                    ? "—"
                    : `${formatoDecimal(estadisticas.promedio)} / 5`
                }
                nota="Ponderada por valoraciones"
              />

              <Indicador
                nombre="Valoraciones"
                valor={formatoNumero(
                  estadisticas.valoraciones
                )}
                nota="Acumuladas en estas publicaciones"
              />

              <Indicador
                nombre="Comentarios"
                valor={formatoNumero(
                  estadisticas.comentarios
                )}
                nota="Acumulados en estas publicaciones"
              />
            </section>

            {/* DETALLE DE PUBLICACIONES */}

            <section
              className={`${panel} metricas-detail-panel`}
            >
              <div className="metricas-detail-head">
                <div>
                  <h2 className="text-[15px] font-bold">
                    Detalle de publicaciones
                  </h2>

                  <p className="mt-1 text-[11px] text-[#8A847D]">
                    {formatoNumero(
                      publicacionesEncontradas.length
                    )} publicaciones
                  </p>
                </div>

                <div className="metricas-search-wrap metricas-search-inline">
                  <Search
                    size={17}
                    className="metricas-search-icon"
                    aria-hidden="true"
                  />

                  <input
                    type="search"
                    aria-label="Buscar publicación"
                    placeholder="Buscar por título"
                    value={busqueda}
                    onChange={e => {
                      setBusqueda(e.target.value);
                      reiniciarPagina();
                    }}
                    className={`${campo} metricas-search-input`}
                  />
                </div>
              </div>

              <div className="metricas-detail-content">
                <div className="metricas-detail-body">

                  {!publicacionesEncontradas.length
                    ? estadoVacio(
                        "No hay publicaciones que coincidan con los filtros."
                      )
                    : (
                      <>
                        <div className="metricas-table-scroll">
                          <table className={tabla}>
                            <thead className={cabecera}>
                              <tr>
                                <th className={celda}>
                                  Publicación
                                </th>

                                <th className={celda}>
                                  Categoría
                                </th>

                                {esGeneral &&
                                  seccion === "carreras" && (
                                    <th className={celda}>
                                      Destinatarios
                                    </th>
                                  )}

                                <th className={`${celda} text-right`}>
                                  Puntuación
                                </th>

                                <th className={`${celda} text-right`}>
                                  Valoraciones
                                </th>

                                <th className={`${celda} text-right`}>
                                  Comentarios
                                </th>

                                <th className={`${celda} text-right`}>
                                  Fecha
                                </th>
                              </tr>
                            </thead>

                            <tbody className="divide-y divide-[#EEEAE5]">
                              {publicacionesPagina.map(p => (
                                <tr
                                  key={`${p.origen_tabla}-${p.publicacion_id}`}
                                  className="hover:bg-[#FCFAF7]"
                                >
                                  <td className={`${celda} metricas-title-cell max-w-[290px] font-semibold`}>
                                    {p.titulo ||
                                      "Publicación sin título"}
                                  </td>

                                  <td className={`${celda} text-[#756E67]`}>
                                    {p.categoria_nombre ||
                                      "Sin categoría"}
                                  </td>

                                  {esGeneral &&
                                    seccion === "carreras" && (
                                      <td className={celda}>
                                        {p.carreras || "—"}
                                      </td>
                                    )}

                                  <td className={`${celda} metricas-rating-cell text-right`}>
                                    {Number(p.total_valoraciones)
                                      ? `★ ${formatoDecimal(p.promedio_estrellas)}`
                                      : "Sin valorar"}
                                  </td>

                                  <td className={`${celda} text-right tabular-nums`}>
                                    {formatoNumero(
                                      p.total_valoraciones
                                    )}
                                  </td>

                                  <td className={`${celda} text-right tabular-nums`}>
                                    {formatoNumero(
                                      p.total_comentarios
                                    )}
                                  </td>

                                  <td className={`${celda} whitespace-nowrap text-right`}>
                                    {fechaVisible(
                                      p.fecha_publicacion
                                    )}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>

                        <div className="metricas-pagination-bar">
                          <span>
                            Mostrando{" "}
                            {Math.min(
                              publicacionesEncontradas.length,
                              paginacion.pageIndex * 3 + 1
                            )}
                            –
                            {Math.min(
                              publicacionesEncontradas.length,
                              (paginacion.pageIndex + 1) * 3
                            )}{" "}
                            de{" "}
                            {formatoNumero(
                              publicacionesEncontradas.length
                            )}
                          </span>

                          <div className="metricas-pagination">
                            <button
                              type="button"
                              disabled={
                                !tablaPublicaciones
                                  .getCanPreviousPage()
                              }
                              onClick={() =>
                                tablaPublicaciones
                                  .previousPage()
                              }
                              className="metricas-pagination-button"
                            >
                              Anterior
                            </button>

                            <span
                              className="metricas-pagination-current"
                              aria-current="page"
                            >
                              {paginaActual} / {totalPaginas}
                            </span>

                            <button
                              type="button"
                              disabled={
                                !tablaPublicaciones
                                  .getCanNextPage()
                              }
                              onClick={() =>
                                tablaPublicaciones
                                  .nextPage()
                              }
                              className="metricas-pagination-button"
                            >
                              Siguiente
                            </button>
                          </div>
                        </div>
                      </>
                    )}
                </div>
              </div>
            </section>

            {/* RANKING Y PARTICIPACIÓN */}

            <div className="metricas-insights-grid">

              <div className="metricas-publishing-sections">
                <section
                  className={`${panel} metricas-chart-panel metricas-ranking-panel`}
                >
                  <div className="metricas-ranking-head">
                    <div>
                      <h2 className="text-[16px] font-bold">
                        Publicaciones más valoradas
                      </h2>

                      <p className="mt-1 text-[11px] text-[#827D77]">
                        Puntuación acumulada de las publicaciones seleccionadas.
                      </p>
                    </div>

                    <span className="metricas-ranking-count">
                      {formatoNumero(
                        rankingCompleto.length
                      )} con valoraciones
                    </span>
                  </div>

                  {!rankingCompleto.length ? (
                    <div className="metricas-no-ratings">
                      Aún no hay valoraciones en las publicaciones seleccionadas.
                    </div>
                  ) : (
                    <ol className="divide-y divide-[#EEEAE5]">
                      {rankingCompleto.map((p, i) => (
                        <motion.li
                          initial={{ opacity: 0, y: 5 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{
                            duration: 0.18,
                            delay: Math.min(
                              i * 0.025,
                              0.15
                            ),
                          }}
                          key={`${p.origen_tabla}-${p.publicacion_id}`}
                          className="flex items-center gap-3 py-3"
                        >
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#F6EEEA] text-xs font-bold text-[#8B141A]">
                            {i + 1}
                          </span>

                          <div className="min-w-0 flex-1">
                            <p
                              className="truncate text-xs font-semibold"
                              title={p.titulo}
                            >
                              {p.titulo ||
                                "Publicación sin título"}
                            </p>

                            <p className="mt-1 text-[10px] text-[#918880]">
                              {formatoNumero(
                                p.total_valoraciones
                              )}{" "}
                              {Number(p.total_valoraciones) === 1
                                ? "valoración"
                                : "valoraciones"}
                            </p>

                            <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-[#F0EBE6]">
                              <div
                                className="h-full rounded-full bg-[#8B141A]"
                                style={{
                                  width: `${Math.max(
                                    0,
                                    Math.min(
                                      100,
                                      Number(
                                        p.promedio_estrellas || 0
                                      ) * 20
                                    )
                                  )}%`,
                                }}
                              />
                            </div>
                          </div>

                          <span className="shrink-0 text-sm font-bold text-[#915D12]">
                            ★ {formatoDecimal(
                              p.promedio_estrellas
                            )}
                          </span>
                        </motion.li>
                      ))}
                    </ol>
                  )}
                </section>
              </div>

              {/* EVOLUCIÓN DE PARTICIPACIÓN */}

              <div className="metricas-history-section">
                <section
                  className={`${panel} metricas-chart-panel`}
                >
                  <div className="metricas-chart-heading">
                    <div className="metricas-heading-with-help">
                      <h2 className="metricas-section-title">
                        Evolución de la participación
                      </h2>

                      <RadixTooltip.Provider delayDuration={250}>
                        <RadixTooltip.Root>
                          <RadixTooltip.Trigger asChild>
                            <button
                              type="button"
                              className="metricas-help"
                              aria-label="Información sobre la evolución de la participación"
                            >
                              i
                            </button>
                          </RadixTooltip.Trigger>

                          <RadixTooltip.Portal>
                            <RadixTooltip.Content
                              side="top"
                              sideOffset={6}
                              className="metricas-tooltip"
                            >
                              Las interacciones se agrupan
                              según su fecha de registro,
                              incluso en publicaciones
                              creadas anteriormente.

                              <RadixTooltip.Arrow className="metricas-tooltip-arrow" />
                            </RadixTooltip.Content>
                          </RadixTooltip.Portal>
                        </RadixTooltip.Root>
                      </RadixTooltip.Provider>
                    </div>

                    <p className="metricas-section-note">
                      Valoraciones y comentarios registrados en el período.
                    </p>
                  </div>

                  <div className="metricas-participation-toolbar">
                    <div
                      className="metricas-chart-legend"
                      aria-label="Referencias de colores"
                    >
                      <span className="metricas-legend-item">
                        <span
                          className="metricas-legend-mark metricas-legend-mark--ratings"
                          aria-hidden="true"
                        />

                        <span>
                          <strong>Valoraciones</strong>{" "}
                          <small>
                            ({formatoNumero(
                              totalParticipacion.valoraciones
                            )})
                          </small>
                        </span>
                      </span>

                      <span className="metricas-legend-item">
                        <span
                          className="metricas-legend-mark metricas-legend-mark--comments"
                          aria-hidden="true"
                        />

                        <span>
                          <strong>Comentarios</strong>{" "}
                          <small>
                            ({formatoNumero(
                              totalParticipacion.comentarios
                            )})
                          </small>
                        </span>
                      </span>
                    </div>

                    <label className="metricas-chart-grouping">
                      <span>Agrupar por</span>

                      <select
                        aria-label="Agrupar participación por"
                        value={agrupacionParticipacion}
                        onChange={e =>
                          setAgrupacionParticipacion(
                            e.target.value
                          )
                        }
                      >
                        {AGRUPACIONES.map(a => (
                          <option
                            key={a.value}
                            value={a.value}
                          >
                            {a.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  {!participacionGrafico.length ? (
                    <div className="metricas-chart-empty">
                      No se registraron valoraciones ni comentarios en este período.
                    </div>
                  ) : (
                    <div
                      className={`metricas-participation-plot ${
                        participacionGrafico.length <= 2
                          ? "metricas-participation-plot--compact"
                          : ""
                      }`}
                    >
                      <ResponsiveContainer
                        width="100%"
                        height="100%"
                      >
                        <LineChart
                          data={
                            participacionGrafico.slice(-24)
                          }
                          margin={{
                            top: 10,
                            right: 18,
                            left: -20,
                            bottom: 8,
                          }}
                        >
                          <CartesianGrid
                            stroke="#EAE8E3"
                            strokeDasharray="3 4"
                            vertical={false}
                          />

                          <XAxis
                            dataKey="etiqueta"
                            tick={{
                              fontSize: 10,
                              fill: "#77736F",
                            }}
                            interval="preserveStartEnd"
                          />

                          <YAxis
                            allowDecimals={false}
                            tick={{
                              fontSize: 10,
                              fill: "#77736F",
                            }}
                          />

                          <Tooltip
                            formatter={(v, name) => [
                              formatoNumero(v),
                              name,
                            ]}
                            labelFormatter={v =>
                              `Período: ${v}`
                            }
                          />

                          <Line
                            type="monotone"
                            name="Valoraciones"
                            dataKey="valoraciones"
                            stroke="#8B141A"
                            strokeWidth={
                              participacionGrafico.length > 2
                                ? 2.3
                                : 0
                            }
                            dot={{
                              r: 4,
                              fill: "#8B141A",
                              stroke: "#fff",
                              strokeWidth: 1.5,
                            }}
                            activeDot={{ r: 6 }}
                            isAnimationActive={false}
                          />

                          <Line
                            type="monotone"
                            name="Comentarios"
                            dataKey="comentarios"
                            stroke="#B58A4E"
                            strokeWidth={
                              participacionGrafico.length > 2
                                ? 2.3
                                : 0
                            }
                            dot={{
                              r: 4,
                              fill: "#B58A4E",
                              stroke: "#fff",
                              strokeWidth: 1.5,
                            }}
                            activeDot={{ r: 6 }}
                            isAnimationActive={false}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  )}

                  {participacionGrafico.length > 0 &&
                    participacionGrafico.length <= 2 && (
                      <p className="metricas-chart-footnote">
                        Participación registrada en{" "}
                        {participacionGrafico.length === 1
                          ? "un período"
                          : "dos períodos"}.
                      </p>
                    )}

                  {participacionGrafico.length > 24 && (
                    <p className="metricas-chart-footnote">
                      Se presentan los últimos 24 períodos;
                      los totales consideran todo el intervalo.
                    </p>
                  )}
                </section>
              </div>
            </div>
          </>
        )}

        {/* USO DEL APLICATIVO */}

        {mostrarResultados &&
        seccion === "uso" && (
          <>
            <section
              aria-label="Resumen de uso"
              className={`${panel} metricas-kpis metricas-kpis--uso`}
            >
              <Indicador
                nombre="Estudiantes activos"
                valor={formatoNumero(
                  usoResumen.estudiantes
                )}
                nota="Estudiantes únicos"
              />

              <Indicador
                nombre="Tiempo acumulado"
                valor={formatoDuracion(
                  usoResumen.minutos
                )}
                nota="Sesiones cerradas válidas"
              />

              <Indicador
                nombre="Sesiones registradas"
                valor={formatoNumero(
                  usoResumen.sesiones
                )}
                nota="Ingresos al aplicativo"
              />

              <Indicador
                nombre="Tiempo por estudiante"
                valor={formatoDuracion(
                  usoResumen.promedioEstudiante
                )}
                nota="Promedio por estudiante activo"
              />
            </section>

            <div className="metricas-usage-meta">
              <span>
                Tiempo promedio por sesión:
                <b className="text-[#414945]">
                  {usoResumen.promedio == null
                    ? "—"
                    : formatoDuracion(
                        usoResumen.promedio
                      )}
                </b>
              </span>

              <span>
                Sesiones sin hora de finalización:
                <b className="text-[#414945]">
                  {formatoNumero(
                    usoResumen.sinCierre
                  )}
                </b>
              </span>

              {esGeneral &&
                carreraEfectiva === "all" &&
                estudiantesRegistrados != null && (
                  <span>
                    Estudiantes registrados:
                    <b className="text-[#414945]">
                      {formatoNumero(
                        estudiantesRegistrados
                      )}
                    </b>
                  </span>
                )}
            </div>

            <div
              className="metricas-analysis-grid"
              style={
                mostrarComparacion
                  ? undefined
                  : {
                      gridTemplateColumns:
                        "minmax(0, 1fr)",
                    }
              }
            >
              {/* TIEMPO DE USO */}

              <section
                className={`${panel} metricas-chart-panel`}
              >
                <div className="mb-3">
                  <h2 className="text-[16px] font-bold">
                    Evolución del tiempo de uso
                  </h2>

                  <p className="mt-1 text-[11px] text-[#827D77]">
                    Duración de sesiones válidas por período.
                  </p>
                </div>

                {!usoGrafico.length ? (
                  <div className="flex h-[150px] items-center justify-center text-xs text-[#89817A]">
                    No existen sesiones en esta selección.
                  </div>
                ) : (
                  <div className="metricas-use-chart">
                    <ResponsiveContainer
                      width="100%"
                      height="100%"
                    >
                      <BarChart
                        data={usoGrafico.slice(-24)}
                        margin={{
                          top: 8,
                          right: 4,
                          left: -6,
                          bottom: 16,
                        }}
                      >
                        <CartesianGrid
                          stroke="#EAE8E3"
                          strokeDasharray="3 4"
                          vertical={false}
                        />

                        <XAxis
                          dataKey="etiqueta"
                          tick={{ fontSize: 10 }}
                          interval="preserveStartEnd"
                        />

                        <YAxis
                          tick={{ fontSize: 10 }}
                          tickFormatter={
                            etiquetaEjeTiempo
                          }
                          width={65}
                        />

                        <Tooltip
                          formatter={v => [
                            formatoDuracion(v),
                            "Tiempo registrado",
                          ]}
                        />

                        <Bar
                          dataKey="minutos"
                          fill="#8B141A"
                          radius={[4, 4, 0, 0]}
                          maxBarSize={42}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}

                {usoGrafico.length > 24 && (
                  <p className="mt-2 text-[10px] text-[#918880]">
                    Se muestran los últimos 24 períodos;
                    los indicadores incluyen todo el rango.
                  </p>
                )}
              </section>

              {/* COMPARACIÓN INSTITUCIONAL */}

              {mostrarComparacion && (
                <section
                  className={`${panel} metricas-chart-panel`}
                >
                  <div className="mb-3">
                    <h2 className="text-[16px] font-bold">
                      Comparación entre carreras
                    </h2>

                    <p className="mt-1 text-[11px] text-[#827D77]">
                      Resultados consolidados del período.
                    </p>
                  </div>

                  <div
                    className="mb-3 flex flex-wrap gap-1.5"
                    aria-label="Indicador de comparación"
                  >
                    {[
                      {
                        id: "minutos",
                        label: "Tiempo",
                      },
                      {
                        id: "estudiantes",
                        label: "Estudiantes",
                      },
                      {
                        id: "sesiones",
                        label: "Sesiones",
                      },
                      {
                        id: "promedio",
                        label: "Promedio",
                      },

                    ].map(o => (
                      <button
                        type="button"
                        key={o.id}
                        aria-pressed={
                          compararPor === o.id
                        }
                        onClick={() =>
                          setCompararPor(o.id)
                        }
                        className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold ${
                          compararPor === o.id
                            ? "border-[#D8B9B5] bg-[#F8EEEB] text-[#8B141A]"
                            : "border-[#E5E0DB] text-[#736B65] hover:bg-[#FAF8F5]"
                        }`}
                      >
                        {o.label}
                      </button>
                    ))}
                  </div>

                  {!comparacionGrafico.length ? (
                    <p className="py-10 text-center text-xs text-[#8E857D]">
                      No existen carreras con actividad en este período.
                    </p>
                  ) : (
                    <div className="metricas-use-comparison-list">
                      {comparacionGrafico
                        .slice(0, 8)
                        .map(fila => (
                          <div
                            key={
                              fila.id ??
                              `sin-${fila.carrera}`
                            }
                            className="metricas-use-comparison-row grid grid-cols-[105px_minmax(0,1fr)_86px] items-center gap-2 text-[11px] sm:grid-cols-[130px_minmax(0,1fr)_98px]"
                          >
                            <span
                              className="truncate text-right text-[#6A6762]"
                              title={fila.carrera}
                            >
                              {fila.carrera}
                            </span>

                            <div className="h-5 overflow-hidden rounded bg-[#F1EDE8]">
                              <div
                                className="h-full rounded bg-[#8B141A]"
                                style={{
                                  width: `${
                                    fila.valor === 0
                                      ? 0
                                      : Math.max(
                                          2,
                                          fila.valor /
                                          maximoComparacion *
                                          100
                                        )
                                  }%`,
                                }}
                              />
                            </div>

                            <strong className="text-right font-semibold tabular-nums">
                              {compararTiempo
                                ? formatoDuracion(fila.valor)
                                : formatoNumero(fila.valor)}
                            </strong>
                          </div>
                        ))}
                    </div>
                  )}

                  {comparacionGrafico.length > 8 && (
                    <p className="mt-2 text-[10px] text-[#918880]">
                      Se muestran las 8 primeras carreras.
                      El detalle completo está disponible debajo.
                    </p>
                  )}
                </section>
              )}
            </div>

            {/* TABLA COMPARATIVA */}

            {mostrarComparacion &&
              comparacionGrafico.length > 0 && (
                <section
                  className={`${panel} metricas-career-table-panel`}
                  aria-label="Comparación detallada entre carreras"
                >
                  <div className="metricas-career-table-heading">
                    <h2>Resultados por carrera</h2>

                    <p>
                      Comparación completa de estudiantes,
                      sesiones y tiempo de uso.
                    </p>
                  </div>

                  <div className="metricas-comparison-table-wrap">
                    <table className="metricas-comparison-table">
                      <thead>
                        <tr>
                          <th>Carrera</th>
                          <th>Estudiantes</th>
                          <th>Sesiones</th>
                          <th>Tiempo acumulado</th>
                          <th>Por estudiante</th>
                        </tr>
                      </thead>

                      <tbody>
                        {comparacionGrafico.map(fila => (
                          <tr
                            key={
                              fila.id ?? fila.carrera
                            }
                          >
                            <td title={fila.carrera}>
                              {fila.carrera}
                            </td>

                            <td>
                              {formatoNumero(
                                fila.estudiantes
                              )}
                            </td>

                            <td>
                              {formatoNumero(
                                fila.sesiones
                              )}
                            </td>

                            <td>
                              {formatoDuracion(
                                fila.minutos
                              )}
                            </td>

                            <td>
                              {formatoDuracion(
                                fila.promedio
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

            {/* DETALLE DE USO */}

            <section className={`${panel} overflow-hidden`}>
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-5">
                <div>
                  <h2 className="text-[15px] font-bold">
                    {esGeneral &&
                      carreraEfectiva === "all"
                      ? "Detalle por período y carrera"
                      : "Detalle por período"}
                  </h2>

                  <p className="mt-1 text-[11px] text-[#8A847D]">
                    Sesiones, estudiantes y tiempo de utilización.
                  </p>
                </div>

                <button
                  type="button"
                  aria-expanded={detalleAbierto}
                  onClick={() =>
                    setDetalleAbierto(v => !v)
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E1DDD7] px-3 py-2 text-xs font-semibold text-[#6B4544] hover:bg-[#FBF6F4]"
                >
                  {detalleAbierto ? (
                    <ChevronUp size={15} />
                  ) : (
                    <ChevronDown size={15} />
                  )}

                  {detalleAbierto
                    ? "Ocultar detalle"
                    : "Ver detalle por período"}
                </button>
              </div>

              {detalleAbierto && (
                <div className="border-t border-[#EAE7E1] p-4 sm:px-5">
                  {!usoVisible.length
                    ? estadoVacio(
                        "No existen datos para este período."
                      )
                    : (
                      <div className="max-h-[400px] overflow-auto rounded-lg border border-[#EEE9E3]">
                        <table className={tabla}>
                          <thead
                            className={`${cabecera} sticky top-0`}
                          >
                            <tr>
                              <th className={celda}>
                                Período
                              </th>

                              {esGeneral &&
                                carreraEfectiva === "all" && (
                                  <th className={celda}>
                                    Carrera
                                  </th>
                                )}

                              <th className={`${celda} text-right`}>
                                Sesiones
                              </th>

                              <th className={`${celda} text-right`}>
                                Estudiantes
                              </th>

                              <th className={`${celda} text-right`}>
                                Tiempo
                              </th>

                              <th className={`${celda} text-right`}>
                                Sin cierre
                              </th>
                            </tr>
                          </thead>

                          <tbody className="divide-y divide-[#EEEAE5]">
                            {usoVisible.map(u => (
                              <tr
                                key={`${u.periodo}-${u.carrera_id ?? "sin-carrera"}`}
                              >
                                <td className={celda}>
                                  {fechaVisible(u.periodo)}
                                </td>

                                {esGeneral &&
                                  carreraEfectiva === "all" && (
                                    <td className={celda}>
                                      {u.carrera}
                                    </td>
                                  )}

                                <td className={`${celda} text-right`}>
                                  {formatoNumero(
                                    u.total_sesiones
                                  )}
                                </td>

                                <td className={`${celda} text-right`}>
                                  {formatoNumero(
                                    u.estudiantes_activos
                                  )}
                                </td>

                                <td className={`${celda} text-right`}>
                                  {formatoDuracion(
                                    u.minutos_uso
                                  )}
                                </td>

                                <td className={`${celda} text-right`}>
                                  {formatoNumero(
                                    u.sesiones_sin_cierre
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}

                  <p className="mt-3 text-[10px] text-[#908780]">
                    Los estudiantes activos son únicos
                    dentro de cada período y carrera;
                    no deben sumarse entre períodos.
                  </p>
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}
