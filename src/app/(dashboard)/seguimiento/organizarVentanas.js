
export function organizarVentanas(cantidad, opciones = {}) {
  if (typeof window === "undefined") return [];

  const {
    anchoVentana = 460,
    altoVentana = 585,
    margen = 16,
    separacion = 18,
    limiteIzquierdo = 280,
  } = opciones;

  const anchoPantalla = window.innerWidth;
  const altoPantalla = window.innerHeight;

  if (anchoPantalla <= 500) {
    return Array.from(
      { length: cantidad },
      () => ({ x: 0, y: 0 })
    );
  }

  const izquierda =
    anchoPantalla > 1000
      ? Math.min(
          limiteIzquierdo,
          Math.max(margen, anchoPantalla * 0.2)
        )
      : margen;

  const anchoDisponible =
    anchoPantalla - izquierda - margen;

  const columnas = Math.max(
    1,
    Math.floor(
      (anchoDisponible + separacion) /
        (anchoVentana + separacion)
    )
  );

  const filas = Math.max(
    1,
    Math.ceil(cantidad / columnas)
  );

  const altoDisponible =
    altoPantalla - margen * 2;

  const cabenFilas =
    filas * altoVentana +
      (filas - 1) * separacion <=
    altoDisponible;

  return Array.from(
    { length: cantidad },
    (_, indice) => {
      const columna = indice % columnas;
      const fila = Math.floor(indice / columnas);

      const x =
        anchoPantalla -
        margen -
        anchoVentana -
        columna * (anchoVentana + separacion);

      const y = cabenFilas
        ? margen +
          fila * (altoVentana + separacion)
        : Math.max(
            margen,
            (altoPantalla - altoVentana) / 2
          ) +
          fila * 24;

      return {
        x: Math.max(
          margen,
          Math.min(
            x,
            anchoPantalla - anchoVentana - margen
          )
        ),
        y: Math.max(
          margen,
          Math.min(
            y,
            altoPantalla - altoVentana - margen
          )
        ),
      };
    }
  );
}
