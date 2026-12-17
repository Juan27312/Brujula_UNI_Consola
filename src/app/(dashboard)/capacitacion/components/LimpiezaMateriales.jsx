"use client";
import { useState, useRef } from "react";
import { Trash2 } from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import ConfirmacionCapacitacion from "./ConfirmacionCapacitacion";
import styles from "./GestionCapacitacion.module.css";

export default function LimpiezaMateriales({ disabled = false }) {
  const [pendientes, setPendientes] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState(false);
  const lock = useRef(false);
  async function listar() {
    const { data, error } = await supabase.rpc(
      "brujula_capacitacion_listar_retirados",
    );
    if (error || !Array.isArray(data))
      throw new Error("Consulta no disponible");
    return data;
  }
  async function revisar() {
    if (lock.current || disabled) return;
    lock.current = true;
    setOcupado(true);
    setMensaje("");
    setError(false);
    try {
      const rutas = await listar();
      if (!rutas.length)
        setMensaje("No hay materiales retirados pendientes de limpieza.");
      else setPendientes(rutas);
    } catch {
      setError(true);
      setMensaje("No se pudo consultar la limpieza de materiales.");
    } finally {
      lock.current = false;
      setOcupado(false);
    }
  }
  async function limpiar() {
    if (lock.current || disabled) return;
    const rutasAutorizadas = pendientes;
    lock.current = true;
    setPendientes(null);
    setOcupado(true);
    setMensaje("");
    setError(false);
    try {
      const rutas = await listar();
      if (
        rutas.length !== rutasAutorizadas.length ||
        rutas.some((r) => !rutasAutorizadas.includes(r))
      ) {
        setMensaje(
          "La cantidad de materiales cambió. Revise nuevamente antes de continuar.",
        );
        return;
      }
      for (let i = 0; i < rutas.length; i += 100) {
        const { error } = await supabase.storage
          .from("brujula-capacitacion")
          .remove(rutas.slice(i, i + 100));
        if (error) throw new Error("Eliminación no completada");
      }
      const restantes = await listar();
      setMensaje(
        restantes.length
          ? "Quedan materiales pendientes de limpieza. Puede revisar nuevamente."
          : "Limpieza de materiales completada.",
      );
    } catch {
      setError(true);
      setMensaje("No se completó la limpieza. Puede volver a intentarlo.");
    } finally {
      lock.current = false;
      setOcupado(false);
    }
  }
  return (
    <section className={styles.panel} aria-label="Mantenimiento de materiales">
      <div className={styles.encabezado}>
        <div>
          <h3>Mantenimiento de materiales</h3>
          <p>
            Libere espacio ocupado por archivos que ya no pertenecen a ninguna
            lección.
          </p>
        </div>
        <button
          type="button"
          className={styles.boton}
          disabled={disabled || ocupado}
          onClick={revisar}
        >
          <Trash2 size={17} />
          {ocupado ? "Procesando…" : "Revisar materiales retirados"}
        </button>
      </div>
      {mensaje && (
        <p
          role={error ? "alert" : "status"}
          className={error ? styles.error : styles.nota}
        >
          {mensaje}
        </p>
      )}
      {pendientes !== null && (
        <ConfirmacionCapacitacion
          titulo="Eliminar materiales retirados"
          mensaje={`Se encontraron ${pendientes.length} archivos sin vínculo con ninguna lección. La eliminación será permanente y no afectará los contenidos registrados.`}
          accion="Eliminar archivos"
          peligro
          onCancelar={() => setPendientes(null)}
          onConfirmar={limpiar}
        />
      )}
    </section>
  );
}
