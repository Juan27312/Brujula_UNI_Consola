"use client";
import { useEffect, useRef } from "react";
import styles from "./EditorEvaluacion.module.css";
export default function ConfirmacionCapacitacion({
  titulo,
  mensaje,
  accion,
  onConfirmar,
  onCancelar,
  peligro = false,
}) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
    return () => {
      if (d?.open) d.close();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={styles.dialogo}
      aria-label={titulo}
      onCancel={(e) => {
        e.preventDefault();
        onCancelar();
      }}
    >
      <h3>{titulo}</h3>
      <p>{mensaje}</p>
      <footer className={styles.acciones}>
        <button autoFocus type="button" onClick={onCancelar}>
          Volver
        </button>
        <button
          type="button"
          className={peligro ? styles.peligro : styles.principal}
          onClick={onConfirmar}
        >
          {accion}
        </button>
      </footer>
    </dialog>
  );
}
