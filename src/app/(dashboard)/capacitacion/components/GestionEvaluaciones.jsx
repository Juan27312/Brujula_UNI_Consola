"use client";
import { useState, useEffect, useRef, useCallback } from "react";
import {
  Plus,
  ClipboardCheck,
  Settings,
  Trash2,
  CheckCircle2,
} from "lucide-react";
import {
  capacitacionService as api,
  ordenarContenido,
} from "../services/capacitacionService";
import ListaOrdenable from "./ListaOrdenable";
import ConfirmacionCapacitacion from "./ConfirmacionCapacitacion";
import s from "./EditorEvaluacion.module.css";
const nueva = () => ({
  enunciado: "",
  tema_id: "",
  puntaje: 1,
  explicacion: "",
  opciones: Array.from({ length: 4 }, () => ({
    texto: "",
    es_correcta: false,
  })),
});
export default function GestionEvaluaciones({ programa, disabled = false }) {
  const [ev, setEv] = useState(null),
    [cargando, setCargando] = useState(true),
    [error, setError] = useState(""),
    [aviso, setAviso] = useState(""),
    [ocupado, setOcupado] = useState(false),
    [modo, setModo] = useState("inicio"),
    [form, setForm] = useState(null),
    [id, setId] = useState(null),
    [sucio, setSucio] = useState(false),
    [confirm, setConfirm] = useState(null);
  const lock = useRef(false),
    timer = useRef(null);
  const editable = programa.estado === "borrador",
    bloqueado = disabled || ocupado;
  const cargar = useCallback(async () => {
    setCargando(true);
    setError("");
    try {
      setEv(await api.consultarEvaluacion(programa.id));
    } catch {
      setError("No se pudo consultar la evaluación. Intente nuevamente.");
    } finally {
      setCargando(false);
    }
  }, [programa.id]);
  useEffect(() => {
    void cargar();
    return () => clearTimeout(timer.current);
  }, [cargar]);
  function notificar(t) {
    clearTimeout(timer.current);
    setAviso(t);
    timer.current = setTimeout(() => setAviso(""), 5000);
  }
  function abrir(m, p) {
    const hacer = () => {
      setError("");
      setModo(m);
      setId(p?.id ?? null);
      setSucio(false);
      setForm(
        m === "config"
          ? {
              titulo: ev?.titulo ?? "",
              descripcion: ev?.descripcion ?? "",
              nota_minima: ev?.nota_minima ?? 80,
              max_intentos: ev?.max_intentos ?? "",
            }
          : p
            ? {
                ...p,
                tema_id: p.tema_id ?? "",
                opciones: (p.opciones ?? []).map((o) => ({ ...o })),
              }
            : nueva(),
      );
    };
    if (sucio)
      setConfirm({
        titulo: "Descartar cambios",
        mensaje: "Los cambios que no se hayan guardado se perderán.",
        accion: "Descartar",
        peligro: true,
        fn: hacer,
      });
    else hacer();
  }
  function cambiar(k, v) {
    setForm((f) => ({ ...f, [k]: v }));
    setSucio(true);
  }
  async function ejecutar(fn) {
    if (lock.current || bloqueado || !editable) return;
    lock.current = true;
    setOcupado(true);
    setError("");
    try {
      await fn();
    } catch {
      setError(
        "No se pudo guardar la operación. Revise los datos e intente nuevamente.",
      );
    } finally {
      lock.current = false;
      setOcupado(false);
    }
  }
  async function guardar(e) {
    e.preventDefault();
    if (
      modo === "pregunta" &&
      (form.opciones.filter((o) => o.es_correcta).length !== 1 ||
        new Set(form.opciones.map((o) => o.texto.trim().toLowerCase())).size !==
          form.opciones.length ||
        form.opciones.some((o) => !o.texto.trim()))
    ) {
      setError(
        "Ingrese alternativas diferentes y seleccione una única respuesta correcta.",
      );
      return;
    }
    await ejecutar(async () => {
      if (modo === "config") {
        await api.gestionarEvaluacion(
          ev ? "editar" : "crear",
          programa.id,
          ev?.id ?? null,
          {
            ...form,
            nota_minima: Number(form.nota_minima),
            max_intentos:
              form.max_intentos === "" ? null : Number(form.max_intentos),
          },
        );
      } else {
        await api.gestionarPregunta(id ? "editar" : "crear", ev.id, id, {
          enunciado: form.enunciado,
          tema_id: form.tema_id === "" ? null : Number(form.tema_id),
          puntaje: Number(form.puntaje),
          explicacion: form.explicacion,
          opciones: form.opciones.map((o) => ({
            texto: o.texto.trim(),
            es_correcta: o.es_correcta,
          })),
        });
      }
      setSucio(false);
      setModo("inicio");
      setForm(null);
      await cargar();
      notificar("Cambios guardados correctamente.");
    });
  }
  function eliminar(tipo) {
    setConfirm({
      titulo:
        tipo === "evaluacion" ? "Eliminar evaluación" : "Eliminar pregunta",
      mensaje:
        tipo === "evaluacion"
          ? "Se solicitará eliminar la evaluación. El sistema verificará si existen registros asociados."
          : "Se eliminará la pregunta y sus alternativas.",
      accion: "Eliminar",
      peligro: true,
      fn: () =>
        ejecutar(async () => {
          if (tipo === "evaluacion")
            await api.gestionarEvaluacion("eliminar", programa.id, ev.id);
          else await api.gestionarPregunta("eliminar", ev.id, id);
          setModo("inicio");
          setSucio(false);
          setForm(null);
          await cargar();
          notificar("Registro eliminado.");
        }),
    });
  }
  const preguntas = [...(ev?.preguntas ?? [])].sort(
    (a, b) => a.orden - b.orden,
  );
  async function ordenarPreguntas(anterior, nuevo) {
    if (sucio) return;
    await ejecutar(async () => {
      await ordenarContenido(programa.id, "pregunta", ev.id, anterior, nuevo);
      await cargar();
      notificar("Orden actualizado correctamente.");
    });
  }
  return (
    <section className={s.editor}>
      <header className={s.cabecera}>
        <div>
          <h3>
            <ClipboardCheck size={23} /> Evaluación de conocimientos
          </h3>
          <p>{ev?.titulo || "Configure la evaluación del programa."}</p>
        </div>
        {editable && (
          <button
            disabled={bloqueado || cargando}
            onClick={() => abrir("config", ev)}
          >
            <Settings size={17} />
            {ev ? "Configuración" : "Crear evaluación"}
          </button>
        )}
      </header>
      {ev && (
        <div className={s.metricas}>
          <div>
            <span>Preguntas</span>
            <strong>{preguntas.length}</strong>
          </div>
          <div>
            <span>Nota mínima</span>
            <strong>{ev.nota_minima}%</strong>
          </div>
          <div>
            <span>Intentos permitidos</span>
            <strong>{ev.max_intentos ?? "Ilimitados"}</strong>
          </div>
        </div>
      )}
      {error && (
        <p role="alert" className={s.error}>
          {error}{" "}
          {modo === "inicio" && <button onClick={cargar}>Actualizar</button>}
        </p>
      )}
      {cargando && <p role="status">Consultando evaluación…</p>}
      <div className={s.espacio}>
        <aside className={s.lateral}>
          <h4>Preguntas</h4>
          {editable && ev && (
            <button
              className={s.principal}
              disabled={bloqueado}
              onClick={() => abrir("pregunta", null)}
            >
              <Plus size={18} /> Nueva pregunta
            </button>
          )}
          <ListaOrdenable
            items={preguntas}
            disabled={!editable || bloqueado || sucio || cargando}
            onOrdenar={ordenarPreguntas}
            renderItem={(p, i) => (
              <button
                type="button"
                className={s.item}
                aria-current={
                  modo === "pregunta" && id === p.id ? "true" : undefined
                }
                disabled={bloqueado}
                onClick={() => abrir("pregunta", p)}
              >
                <span>{String(i + 1).padStart(2, "0")}</span>
                <span>{p.enunciado}</span>
              </button>
            )}
          />
          {!preguntas.length && <p>No hay preguntas registradas.</p>}
        </aside>
        <main className={s.detalle}>
          {modo === "inicio" || !form ? (
            <div className={s.vacio}>
              <ClipboardCheck size={44} />
              <h4>
                {ev ? "Seleccione una pregunta" : "Configure la evaluación"}
              </h4>
              <p>
                {ev
                  ? "Consulte o edite las preguntas desde el panel lateral."
                  : "Defina los criterios antes de incorporar preguntas."}
              </p>
            </div>
          ) : (
            <form onSubmit={guardar}>
              <fieldset disabled={bloqueado || !editable}>
                <div className={s.cabecera}>
                  <h4>
                    {modo === "config"
                      ? "Configuración de la evaluación"
                      : id
                        ? "Editar pregunta"
                        : "Nueva pregunta"}
                  </h4>
                  {editable && id && (
                    <button
                      type="button"
                      className={s.peligro}
                      onClick={() =>
                        eliminar(modo === "config" ? "evaluacion" : "pregunta")
                      }
                    >
                      <Trash2 size={16} /> Eliminar
                    </button>
                  )}
                </div>
                {modo === "config" ? (
                  <>
                    <label>
                      Título
                      <input
                        required
                        value={form.titulo}
                        onChange={(e) => cambiar("titulo", e.target.value)}
                      />
                    </label>
                    <label>
                      Descripción
                      <textarea
                        rows={3}
                        value={form.descripcion ?? ""}
                        onChange={(e) => cambiar("descripcion", e.target.value)}
                      />
                    </label>
                    <div className={s.dos}>
                      <label>
                        Nota mínima (%)
                        <input
                          required
                          type="number"
                          min="0"
                          max="100"
                          step="0.01"
                          value={form.nota_minima}
                          onChange={(e) =>
                            cambiar("nota_minima", e.target.value)
                          }
                        />
                      </label>
                      <label>
                        Intentos permitidos
                        <input
                          type="number"
                          min="1"
                          step="1"
                          placeholder="Ilimitados"
                          value={form.max_intentos}
                          onChange={(e) =>
                            cambiar("max_intentos", e.target.value)
                          }
                        />
                      </label>
                    </div>
                  </>
                ) : (
                  <>
                    <label>
                      Enunciado
                      <textarea
                        required
                        rows={2}
                        value={form.enunciado}
                        onChange={(e) => cambiar("enunciado", e.target.value)}
                      />
                    </label>
                    <div className={s.dos}>
                      <label>
                        Tema asociado
                        <select
                          value={form.tema_id}
                          onChange={(e) => cambiar("tema_id", e.target.value)}
                        >
                          <option value="">Sin tema asociado</option>
                          {(programa.temas ?? []).map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.titulo}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Puntaje
                        <input
                          required
                          type="number"
                          min="0.01"
                          step="0.01"
                          value={form.puntaje}
                          onChange={(e) => cambiar("puntaje", e.target.value)}
                        />
                      </label>
                    </div>
                    <h4>Alternativas</h4>
                    <p>Seleccione la respuesta correcta.</p>
                    {form.opciones.map((o, i) => (
                      <div
                        key={i}
                        className={`${s.opcion} ${o.es_correcta ? s.correcta : ""}`}
                      >
                        <input
                          type="radio"
                          name="correcta"
                          aria-label={`Marcar alternativa ${i + 1} como correcta`}
                          checked={o.es_correcta}
                          onChange={() =>
                            cambiar(
                              "opciones",
                              form.opciones.map((x, j) => ({
                                ...x,
                                es_correcta: j === i,
                              })),
                            )
                          }
                        />
                        <span>{String.fromCharCode(65 + i)}</span>
                        <input
                          required
                          aria-label={`Alternativa ${i + 1}`}
                          value={o.texto}
                          onChange={(e) =>
                            cambiar(
                              "opciones",
                              form.opciones.map((x, j) =>
                                j === i ? { ...x, texto: e.target.value } : x,
                              ),
                            )
                          }
                        />
                        {editable && (
                          <button
                            type="button"
                            aria-label={`Retirar alternativa ${i + 1}`}
                            disabled={form.opciones.length <= 2}
                            onClick={() =>
                              cambiar(
                                "opciones",
                                form.opciones.filter((_, j) => j !== i),
                              )
                            }
                          >
                            <Trash2 size={16} />
                          </button>
                        )}
                      </div>
                    ))}
                    {editable && (
                      <button
                        type="button"
                        disabled={form.opciones.length >= 6}
                        onClick={() =>
                          cambiar("opciones", [
                            ...form.opciones,
                            { texto: "", es_correcta: false },
                          ])
                        }
                      >
                        <Plus size={16} /> Agregar alternativa
                      </button>
                    )}
                    <label>
                      Retroalimentación
                      <textarea
                        rows={3}
                        value={form.explicacion ?? ""}
                        onChange={(e) => cambiar("explicacion", e.target.value)}
                      />
                    </label>
                  </>
                )}
                {editable && (
                  <footer className={s.acciones}>
                    <button
                      type="button"
                      onClick={() => {
                        const fn = () => {
                          setSucio(false);
                          setModo("inicio");
                          setForm(null);
                        };
                        if (sucio)
                          setConfirm({
                            titulo: "Descartar cambios",
                            mensaje: "Los cambios sin guardar se perderán.",
                            accion: "Descartar",
                            peligro: true,
                            fn,
                          });
                        else fn();
                      }}
                    >
                      Cancelar
                    </button>
                    <button className={s.principal} type="submit">
                      {ocupado ? "Guardando…" : "Guardar cambios"}
                    </button>
                  </footer>
                )}
              </fieldset>
            </form>
          )}
        </main>
      </div>
      {aviso && (
        <div className={s.toast} role="status">
          <CheckCircle2 size={20} />
          {aviso}
        </div>
      )}
      {confirm && (
        <ConfirmacionCapacitacion
          {...confirm}
          onCancelar={() => setConfirm(null)}
          onConfirmar={() => {
            const fn = confirm.fn;
            setConfirm(null);
            void fn();
          }}
        />
      )}
    </section>
  );
}
