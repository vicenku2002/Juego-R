import { Personaje } from "./Personaje.js";
import { Bocadillo } from "../ui/Bocadillo.js";

// Personaje no jugable. Es sólido, se le puede hablar y las cutscenes lo pueden mover.
//
// Definición: { id, nombre, x, y, textura, direccion, dialogo, oculto, ambiente, profundidad }
// Al hablarle se gira hacia el jugador, muestra su diálogo y vuelve a su dirección.
//  - oculto: true   -> no se ve ni choca ni se le puede hablar (p. ej. está dentro de su cuarto cerrado).
//  - ambiente: { dialogo, min, max } -> cada cierto tiempo aleatorio (entre min y max ms) dice
//    en un bocadillo una de las cajas de ese diálogo, elegida al azar.
//    Opcionales: bandera (solo habla mientras esa bandera del Estado esté activa),
//    duracion y letrasPorSegundo del bocadillo.
export class NPC extends Personaje {
  constructor(escena, def) {
    super(escena, def.x, def.y, def.textura || def.id, { direccion: def.direccion, nombre: def.nombre });
    this.id = def.id;
    this.dialogo = def.dialogo || def.id;
    this.veces = 0;
    this.activo = true;
    this.body.setImmovable(true);
    this.body.pushable = false;

    if (def.oculto) {
      this.setVisible(false);
      this.body.enable = false;
      this.activo = false;
    }
    this.profundidadExtra = def.profundidad ?? 0; // p. ej. sentado en una silla
    this.callado = false;                         // true = la charla de ambiente se pausa (cutscenes)
    this.ambiente = def.ambiente || null; // se puede cambiar su .dialogo desde una cutscene
    if (def.ambiente) this.programarCharla(def.ambiente);
  }

  // Charla de ambiente: frases sueltas en bocadillo cada cierto tiempo.
  programarCharla(ambiente) {
    const espera = Phaser.Math.Between(ambiente.min ?? 4000, ambiente.max ?? 10000);
    this.scene.time.delayedCall(espera, async () => {
      if (!this.active) return;
      if (this.callado || !this.visible) return this.programarCharla(ambiente);
      if (ambiente.bandera && !this.scene.estado.get(ambiente.bandera)) return this.programarCharla(ambiente);
      const cajas = this.scene.dialogos.obtener(ambiente.dialogo);
      const caja = Phaser.Utils.Array.GetRandom(cajas);
      await new Bocadillo(this.scene, this, [caja], {
        duracion: ambiente.duracion,
        letrasPorSegundo: ambiente.letrasPorSegundo,
        sonido: ambiente.sonido ?? null // por defecto, la charla de fondo no suena
      }).mostrar();
      this.programarCharla(ambiente);
    });
  }

  // Zona de interacción = sus pies (con un pequeño margen).
  get zona() {
    const p = this.pies;
    return new Phaser.Geom.Rectangle(p.x - 4, p.y - 4, p.width + 8, p.height + 8);
  }

  dialogoActual() {
    const repetir = `${this.dialogo}:repetir`;
    if (this.veces > 0 && this.scene.dialogos.existe(repetir)) return repetir;
    return this.dialogo;
  }

  async interactuar(jugador) {
    const direccionPrevia = this.direccion;
    this.mirarHacia(jugador);
    const id = this.dialogoActual();
    this.veces++;
    await this.scene.cajaDialogo.mostrar(this.scene.dialogos.obtener(id));
    this.mirar(direccionPrevia);
  }
}
