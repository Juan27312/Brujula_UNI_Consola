import styles from "./privacidad.module.css";

const politica = {
  responsable: "Intelectia S.A.C.",
  correo: "contacto@intelectiasac.com",
  revision: "17 de noviembre de 2026",
};

const secciones = [
  { id: "presentacion", titulo: "Presentación" },
  { id: "informacion", titulo: "Información personal" },
  { id: "finalidad", titulo: "Finalidad del tratamiento" },
  { id: "proteccion", titulo: "Seguridad de la información" },
  { id: "terceros", titulo: "Servicios tecnológicos" },
  { id: "conservacion", titulo: "Conservación de datos" },
  { id: "derechos", titulo: "Derechos de los estudiantes" },
  { id: "eliminacion", titulo: "Eliminación de datos" },
  { id: "actualizaciones", titulo: "Actualizaciones" },
  { id: "contacto", titulo: "Contacto" },
];

function Indice() {
  return (
    <ol className={styles.indiceLista}>
      {secciones.map((seccion, indice) => (
        <li key={seccion.id}>
          <a href={`#${seccion.id}`}>
            <span className={styles.indiceNumero} aria-hidden="true">
              {String(indice + 1).padStart(2, "0")}
            </span>
            <span>{seccion.titulo}</span>
          </a>
        </li>
      ))}
    </ol>
  );
}

function Apartado({ id, numero, titulo, children }) {
  return (
    <section className={styles.apartado} id={id} aria-labelledby={`${id}-titulo`}>
      <div className={styles.apartadoCabecera}>
        <span className={styles.apartadoNumero} aria-hidden="true">
          {numero}
        </span>
        <h2 id={`${id}-titulo`}>{titulo}</h2>
      </div>
      <div className={styles.apartadoContenido}>{children}</div>
    </section>
  );
}

export const metadata = {
  title: "Política de Privacidad | Brújula UNI",
  description:
    "Información sobre el tratamiento de datos personales en Brújula UNI y los derechos de los estudiantes.",
  robots: { index: true, follow: true },
};

export default function PrivacidadPage() {
  return (
    <div className={styles.pagina} id="inicio">
      <a className={styles.saltar} href="#contenido">
        Ir al contenido
      </a>

      <div className={styles.hoja}>
        <header className={styles.encabezado}>
          <div className={styles.marca} aria-label="Brújula UNI">
            <strong>BRÚJULA UNI</strong>
            <span>Acompañamiento universitario</span>
          </div>
        </header>

        <main id="contenido">
          <div className={styles.presentacionPagina}>
            <h1>Política de Privacidad</h1>
            <p>
              Este documento explica qué información personal se utiliza en Brújula UNI,
              con qué finalidad se trata y cómo pueden ejercer sus derechos los estudiantes.
            </p>
          </div>

          <div className={styles.distribucion}>
            <aside className={styles.barraLateral} aria-label="Índice de la política">
              <nav className={styles.navegacion} aria-label="Secciones del documento">
                <p className={styles.navegacionTitulo}>Contenido</p>
                <Indice />
              </nav>
            </aside>

            <details className={styles.indiceMovil}>
              <summary>Consultar secciones</summary>
              <nav aria-label="Secciones del documento para dispositivos móviles">
                <Indice />
              </nav>
            </details>

            <article className={styles.documento} aria-label="Política de Privacidad">
              <Apartado id="presentacion" numero="01" titulo="Presentación">
                <p>
                  Brújula UNI es una plataforma de acompañamiento dirigida a estudiantes
                  de pregrado y posgrado de la Universidad Nacional de Ingeniería (UNI).
                  Su propósito es brindar orientación y recursos que contribuyan a la
                  reflexión sobre el proyecto de vida, el desarrollo personal, la
                  formación profesional y la participación en la vida universitaria.
                </p>
                <p>
                  Para las finalidades descritas en esta política, <strong>{politica.responsable}</strong>{" "}
                  es responsable del tratamiento de los datos personales utilizados
                  por Brújula UNI.
                </p>
              </Apartado>

              <Apartado id="informacion" numero="02" titulo="Información personal">
                <p>
                  Brújula UNI utiliza la información necesaria para identificar a los
                  estudiantes, facilitar su acceso y ofrecer las funciones de acompañamiento
                  disponibles. Esta información comprende:
                </p>
                <ul>
                  <li>
                    <strong>Datos de identificación académica:</strong> nombres, apellidos,
                    correo electrónico, facultad y carrera profesional.
                  </li>
                  <li>
                    <strong>Información proporcionada por el estudiante:</strong> respuestas
                    a autodiagnósticos, reflexiones, metas, avances y documentos o evidencias
                    que incorpore mediante las funciones correspondientes.
                  </li>
                  <li>
                    <strong>Información de participación:</strong> comentarios, valoraciones
                    e intervenciones en los espacios habilitados.
                  </li>
                  <li>
                    <strong>Información de uso:</strong> registros de acceso, duración de las
                    sesiones y participación en actividades del aplicativo.
                  </li>
                </ul>
                <p>
                  Las cuentas estudiantiles son habilitadas por personal autorizado.
                  La información se utiliza en la medida necesaria para las funciones
                  disponibles y utilizadas por cada estudiante.
                </p>
              </Apartado>

              <Apartado id="finalidad" numero="03" titulo="Finalidad del tratamiento">
                <p>Los datos personales se utilizan exclusivamente para:</p>
                <ul>
                  <li>Identificar al estudiante y permitir su acceso a Brújula UNI.</li>
                  <li>Presentar contenidos y orientaciones relacionados con su formación y carrera.</li>
                  <li>Permitir la realización de autodiagnósticos y la consulta de sus resultados.</li>
                  <li>Registrar las reflexiones, avances y evidencias que el estudiante decida incorporar.</li>
                  <li>Facilitar la participación en las actividades y espacios habilitados.</li>
                  <li>Evaluar el uso y la participación para mejorar el acompañamiento y el aplicativo.</li>
                </ul>
                <p>
                  La información no se utiliza con fines publicitarios ni se comercializa
                  con otras organizaciones.
                </p>
              </Apartado>

              <Apartado id="proteccion" numero="04" titulo="Seguridad de la información">
                <p>
                  La información personal debe ser tratada respetando su confidencialidad
                  y mediante medidas de protección adecuadas a su naturaleza y a las
                  disposiciones legales aplicables.
                </p>
                <p>
                  Los documentos y las evidencias personales están destinados a la consulta
                  del propio estudiante y de los administradores autorizados de la UNI,
                  según sus responsabilidades. Las intervenciones realizadas en espacios
                  de participación podrán ser visibles para quienes tengan acceso a ellos.
                </p>
              </Apartado>

              <Apartado id="terceros" numero="05" titulo="Servicios tecnológicos">
                <p>
                  Brújula UNI utiliza servicios de terceros necesarios para el alojamiento,
                  almacenamiento y funcionamiento del aplicativo. Estos servicios participan
                  únicamente en las actividades requeridas para su prestación, conforme a
                  las obligaciones de protección de datos aplicables.
                </p>
                <p>
                  Cuando dichos servicios impliquen el tratamiento o almacenamiento de
                  información fuera del Perú, deberán observarse las condiciones y garantías
                  exigidas por la legislación correspondiente.
                </p>
              </Apartado>

              <Apartado id="conservacion" numero="06" titulo="Conservación de datos">
                <p>
                  Los datos personales, documentos y evidencias se conservarán mientras
                  la cuenta del estudiante permanezca activa y sean necesarios para
                  las finalidades descritas en esta política.
                </p>
                <p>
                  Cuando su conservación deje de ser necesaria, la información será
                  eliminada o conservada únicamente cuando exista una obligación legal
                  que así lo requiera.
                </p>
              </Apartado>

              <Apartado id="derechos" numero="07" titulo="Derechos de los estudiantes">
                <p>
                  Los estudiantes pueden solicitar el acceso, la rectificación, la
                  cancelación o la oposición al tratamiento de sus datos personales,
                  conforme a la legislación peruana vigente en materia de protección
                  de datos personales.
                </p>
                <p>
                  También pueden solicitar información sobre el uso de sus datos y,
                  cuando corresponda, retirar el consentimiento otorgado. Estas
                  solicitudes serán atendidas de acuerdo con la normativa aplicable.
                </p>
              </Apartado>

              <Apartado id="eliminacion" numero="08" titulo="Eliminación de datos">
                <p>
                  El estudiante puede solicitar la cancelación de sus datos personales
                  y la eliminación de su cuenta mediante una comunicación al canal de
                  contacto indicado en esta política.
                </p>
                <p>
                  La solicitud deberá permitir identificar al titular de los datos
                  y precisar su petición. Su atención se realizará de acuerdo con
                  la legislación aplicable, incluidas las obligaciones legales que
                  puedan exigir conservar determinada información.
                </p>
              </Apartado>

              <Apartado id="actualizaciones" numero="09" titulo="Actualizaciones">
                <p>
                  Esta política podrá actualizarse cuando cambien las funciones de
                  Brújula UNI, las condiciones de tratamiento de los datos o las
                  disposiciones legales aplicables. La versión vigente estará disponible
                  en esta página y las modificaciones relevantes serán comunicadas
                  cuando corresponda.
                </p>
              </Apartado>

              <Apartado id="contacto" numero="10" titulo="Contacto">
                <p>
                  Para realizar consultas sobre privacidad o presentar solicitudes
                  relacionadas con sus datos personales, los estudiantes pueden
                  comunicarse con {politica.responsable} mediante el siguiente canal:
                </p>
                <div className={styles.datosContacto}>
                  <div>
                    <span>Responsable del tratamiento</span>
                    <strong>{politica.responsable}</strong>
                  </div>
                  <div>
                    <span>Correo de contacto</span>
                    <a href={`mailto:${politica.correo}?subject=Privacidad%20-%20Br%C3%BAjula%20UNI`}>
                      {politica.correo}
                    </a>
                  </div>
                </div>
              </Apartado>
            </article>
          </div>
        </main>

        <footer className={styles.pie}>
          <div className={styles.pieIdentidad}>
            <strong>© 2026 Intelectia S.A.C.</strong>
            <span>Brújula UNI</span>
          </div>
          <div className={styles.pieAcciones}>
            <a href="#inicio">Volver al inicio ↑</a>
            <span>Revisión: {politica.revision}</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
