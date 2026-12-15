import { FICHEROS_DIALOGO } from "../config/constantes.js";
import { Graficos } from "../systems/Graficos.js";
import { Dialogos } from "../systems/Dialogos.js";
import { Sonido } from "../systems/Sonido.js";

// Carga todo lo común (PNG, diálogos), crea los placeholders y pasa a la primera escena.
export class EscenaArranque extends Phaser.Scene {
  constructor() {
    super("Arranque");
  }

  preload() {
    Graficos.cargar(this);
    Sonido.cargar(this);
    for (const nombre of FICHEROS_DIALOGO) this.load.text(`dialogo_${nombre}`, `dialogos/${nombre}.txt`);
    this.load.on("loaderror", (f) => console.error(`[Arranque] No se pudo cargar ${f.src}`));
  }

  create() {
    Graficos.prepararPersonajes(this);

    const dialogos = new Dialogos();
    for (const nombre of FICHEROS_DIALOGO) {
      const texto = this.cache.text.get(`dialogo_${nombre}`);
      if (texto) dialogos.cargarTexto(texto, `${nombre}.txt`);
    }
    this.registry.set("dialogos", dialogos);

    this.scene.start("Menu");
  }
}
