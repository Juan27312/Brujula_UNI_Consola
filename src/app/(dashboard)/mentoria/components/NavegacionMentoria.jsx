"use client";

import { Tabs } from "radix-ui";

import styles from "../Mentoria.module.css";

// ==================================================
// NAVEGACIÓN DEL MÓDULO
// ==================================================

export default function NavegacionMentoria({
  valor,
  onChange,
  pendientes,
  estudiantes,
  mentores,
  solicitudes,
  ocupado = false,
}) {
  return (
    <Tabs.Root
      value={valor}
      onValueChange={(nuevoValor) => {
        if (!ocupado) {
          onChange(nuevoValor);
        }
      }}
      activationMode="manual"
    >
      <Tabs.List aria-label="Secciones de mentoría" className={styles.tabs}>
        <Tabs.Trigger
          value="estudiantes"
          className={styles.tab}
          disabled={ocupado}
        >
          Estudiantes
        </Tabs.Trigger>

        <Tabs.Trigger
          value="mentores"
          className={styles.tab}
          disabled={ocupado}
        >
          Mentores
        </Tabs.Trigger>

        <Tabs.Trigger
          value="solicitudes"
          className={styles.tab}
          disabled={ocupado}
        >
          Solicitudes
          {pendientes != null && pendientes > 0 && (
            <span
              className={styles.contador}
              aria-label={`${pendientes} solicitudes pendientes`}
            >
              {pendientes}
            </span>
          )}
        </Tabs.Trigger>
      </Tabs.List>

      <Tabs.Content value="estudiantes" className={styles.contenidoTab}>
        {estudiantes}
      </Tabs.Content>

      <Tabs.Content value="mentores" className={styles.contenidoTab}>
        {mentores}
      </Tabs.Content>

      <Tabs.Content value="solicitudes" className={styles.contenidoTab}>
        {solicitudes}
      </Tabs.Content>
    </Tabs.Root>
  );
}
