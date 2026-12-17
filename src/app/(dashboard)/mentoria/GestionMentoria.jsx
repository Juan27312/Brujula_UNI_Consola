"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import styles from "./Mentoria.module.css";

import identidad from "@/components/BrujulaIdentidad.module.css";

import { tipografiaBrujula } from "@/components/BrujulaTipografia";

import useMentoria from "./hooks/useMentoria";

import EncabezadoMentoria from "./components/EncabezadoMentoria";
import NavegacionMentoria from "./components/NavegacionMentoria";
import EstudiantesMentoria from "./components/EstudiantesMentoria";
import MentoresMentoria from "./components/MentoresMentoria";
import SolicitudesMentoria from "./components/SolicitudesMentoria";
import PanelMentoria from "./components/PanelMentoria";

import { Aviso, ErrorConsulta, unirClases } from "./components/MentoriaUI";

// ==================================================
// GESTIÓN DE MENTORÍA
// BRÚJULA UNI
// ==================================================

export default function GestionMentoria() {
  const mentoria = useMentoria();

  const [tab, setTab] = useState("estudiantes");

  const [mentorFiltro, setMentorFiltro] = useState(null);

  const [oscuro, setOscuro] = useState(false);

  const contenedorRef = useRef(null);

  // ==================================================
  // IDENTIDAD VISUAL
  // Detectar el modo institucional del contenedor padre
  // ==================================================

  useEffect(() => {
    const contenedor = contenedorRef.current;

    if (!contenedor) return;

    function actualizarApariencia() {
      const padre = contenedor.parentElement;

      const modoOscuro = Boolean(
        padre?.closest(`.${identidad.oscuro}, .dark, [data-theme="dark"]`),
      );

      setOscuro(modoOscuro);
    }

    actualizarApariencia();

    const observer = new MutationObserver(actualizarApariencia);

    let elemento = contenedor.parentElement;

    while (elemento) {
      observer.observe(elemento, {
        attributes: true,
        attributeFilter: ["class", "data-theme"],
      });

      elemento = elemento.parentElement;
    }

    return () => observer.disconnect();
  }, []);

  // ==================================================
  // NAVEGACIÓN
  // ==================================================

  const cambiarTab = useCallback((valor) => {
    setMentorFiltro(null);
    setTab(valor);
  }, []);

  const verEstudiantesDelMentor = useCallback((mentorId) => {
    setMentorFiltro(mentorId);
    setTab("estudiantes");
  }, []);

  const limpiarMentorFiltro = useCallback(() => {
    setMentorFiltro(null);
  }, []);

  // ==================================================
  // INTERFAZ
  // ==================================================

  return (
    <main
      ref={contenedorRef}
      className={unirClases(
        identidad.identidad,
        oscuro && identidad.oscuro,
        tipografiaBrujula,
        styles.modulo,
      )}
    >
      <div className={styles.contenedor}>
        <EncabezadoMentoria
          carrera={mentoria.carrera}
          resumen={mentoria.errorGeneral ? {} : mentoria.resumen}
          cargando={mentoria.cargando}
          ocupado={mentoria.ocupado}
          actualizar={mentoria.actualizar}
        />

        {mentoria.aviso && (
          <Aviso
            tipo={mentoria.aviso.tipo}
            mensaje={mentoria.aviso.mensaje}
            cerrar={mentoria.limpiarAviso}
          />
        )}

        {mentoria.errores.carrera && !mentoria.errorGeneral && (
          <Aviso
            tipo="advertencia"
            mensaje="No se pudo consultar el nombre de la carrera."
          />
        )}

        {mentoria.errorGeneral ? (
          <div className={styles.superficie}>
            <ErrorConsulta
              mensaje={mentoria.errorGeneral}
              reintentar={mentoria.actualizar}
            />
          </div>
        ) : (
          <NavegacionMentoria
            valor={tab}
            onChange={cambiarTab}
            pendientes={
              mentoria.cargando
                ? null
                : mentoria.resumen.totalSolicitudesPendientes
            }
            ocupado={mentoria.ocupado}
            estudiantes={
              <EstudiantesMentoria
                mentoria={mentoria}
                oscuro={oscuro}
                mentorFiltro={mentorFiltro}
                limpiarMentorFiltro={limpiarMentorFiltro}
              />
            }
            mentores={
              <MentoresMentoria
                mentoria={mentoria}
                oscuro={oscuro}
                verEstudiantes={verEstudiantesDelMentor}
              />
            }
            solicitudes={<SolicitudesMentoria mentoria={mentoria} />}
          />
        )}
      </div>

      <PanelMentoria mentoria={mentoria} oscuro={oscuro} />
    </main>
  );
}
