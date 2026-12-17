"use client";

import { Suspense } from "react";
import GestionBloque from "./GestionBloque";

export default function Page() {
  return (
    <Suspense
      fallback={
        <main
          style={{
            minHeight: "60vh",
            display: "grid",
            placeItems: "center",
            background: "#F7F4EC",
            color: "#716C65",
            fontFamily: "var(--br-font-cuerpo, inherit)",
          }}
        >
          Consultando bloque...
        </main>
      }
    >
      <GestionBloque />
    </Suspense>
  );
}
