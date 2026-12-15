// Lee los ficheros .txt de /dialogos y los convierte en conversaciones.
//
// FORMATO DEL TXT
//   # comentario                -> se ignora
//   [id_del_dialogo]            -> empieza un diálogo nuevo (el id lo usa el objeto en el mapa)
//   * Frase                     -> una frase; se muestra con su "*" como en Deltarune
//   texto sin asterisco         -> continúa la frase anterior
//   ---                         -> cierra la caja actual y empieza otra (hay que pulsar Z para pasar)
//   @clave valor                -> dato opcional de la caja (p. ej. "@retrato sebas" o "@voz grave")
//   > Opción                    -> opción de respuesta; se elige con el corazón al terminar esa caja
//
// Las líneas vacías se ignoran. Cada diálogo es una lista de cajas, y cada caja una lista de frases.

export class Dialogos {
  constructor() {
    this.dialogos = new Map();
  }

  // Añade el contenido de un fichero. "origen" solo sirve para los avisos.
  cargarTexto(texto, origen = "?") {
    let idActual = null;
    let cajas = null;
    let caja = null;

    const cerrarCaja = () => {
      if (caja && (caja.frases.length > 0 || caja.opciones.length > 0)) cajas.push(caja);
      caja = { frases: [], opciones: [], meta: {} };
    };
    const cerrarDialogo = () => {
      if (!idActual) return;
      cerrarCaja();
      if (this.dialogos.has(idActual)) {
        console.warn(`[Dialogos] "${idActual}" repetido en ${origen}; se sobrescribe.`);
      }
      this.dialogos.set(idActual, cajas);
    };

    texto.split(/\r?\n/).forEach((bruta, n) => {
      const linea = bruta.trim();
      if (linea === "" || linea.startsWith("#")) return;

      const cabecera = linea.match(/^\[(.+)\]$/);
      if (cabecera) {
        cerrarDialogo();
        idActual = cabecera[1].trim();
        cajas = [];
        caja = { frases: [], opciones: [], meta: {} };
        return;
      }

      if (!idActual) {
        console.warn(`[Dialogos] ${origen}:${n + 1} texto fuera de un [id]; se ignora.`);
        return;
      }

      if (/^-{3,}$/.test(linea)) return cerrarCaja();

      if (linea.startsWith("@")) {
        const [clave, ...resto] = linea.slice(1).split(/\s+/);
        caja.meta[clave] = resto.join(" ");
        return;
      }

      if (linea.startsWith(">")) {
        caja.opciones.push(linea.slice(1).trim());
        return;
      }

      if (linea.startsWith("*")) {
        caja.frases.push(linea.slice(1).trim());
      } else if (caja.frases.length > 0) {
        caja.frases[caja.frases.length - 1] += " " + linea;
      } else {
        caja.frases.push(linea); // frase sin asterisco (útil en bocadillos)
      }
    });

    cerrarDialogo();
  }

  existe(id) {
    return this.dialogos.has(id);
  }

  // Devuelve las cajas de un diálogo. Si no existe, devuelve una caja de aviso para verlo en pantalla.
  obtener(id) {
    if (this.dialogos.has(id)) return this.dialogos.get(id);
    console.warn(`[Dialogos] No existe el diálogo "${id}".`);
    return [{ frases: [`(Falta el diálogo "${id}")`], opciones: [], meta: {} }];
  }
}
