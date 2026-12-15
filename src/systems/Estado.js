// Memoria de la partida: banderas como "ya vi la cutscene del salón".
// Vive en el registro del juego, así se comparte entre escenas.
export class Estado {
  constructor(juego) {
    this.registro = juego.registry;
    if (!this.registro.has("banderas")) this.registro.set("banderas", {});
  }

  // Borra todo (nueva partida).
  reiniciar() {
    this.registro.set("banderas", {});
  }

  get(clave, porDefecto = undefined) {
    const b = this.registro.get("banderas");
    return clave in b ? b[clave] : porDefecto;
  }

  set(clave, valor = true) {
    const b = this.registro.get("banderas");
    b[clave] = valor;
  }
}
