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

    this.oculto = !!def.oculto; // oculto en su cuarto: no se ve, pero su charla de ambiente sí sale
    if (def.oculto) {
      this.setVisible(false);
      this.body.enable = false;
      this.activo = false;
    }
    this.profundidadExtra = def.profundidad ?? 0; // p. ej. sentado en una silla
    if (def.sentado) this.sentar();               // pose sentada (ver POSES en config/assets.js)
    this.callado = false;                         // true = la charla de ambiente se pausa (cutscenes)
    this.ambiente = def.ambiente || null; // se puede cambiar su .dialogo desde una cutscene
    if (def.ambiente) this.programarCharla(def.ambiente);
  }

  // Charla de ambiente: frases sueltas en bocadillo cada cierto tiempo.
  programarCharla(ambiente) {
    const espera = Phaser.Math.Between(ambiente.min ?? 4000, ambiente.max ?? 10000);
    this.scene.time.delayedCall(espera, async () => {
      if (!this.active) return;
      // Si una cutscene lo ha escondido (y no es de los que hablan desde su cuarto), espera.
      if (this.callado || (!this.visible && !this.oculto)) return this.programarCharla(ambiente);
      if (ambiente.bandera && !this.scene.estado.get(ambiente.bandera)) return this.programarCharla(ambiente);
      const cajas = this.scene.dialogos.obtener(ambiente.dialogo);
      const caja = Phaser.Utils.Array.GetRandom(cajas);
      this.bocadilloAmbiente = new Bocadillo(this.scene, this, [caja], {
        duracion: ambiente.duracion,
        letrasPorSegundo: ambiente.letrasPorSegundo,
        sonido: ambiente.sonido ?? null // por defecto, la charla de fondo no suena
      });
      await this.bocadilloAmbiente.mostrar();
      this.bocadilloAmbiente = null;
      this.programarCharla(ambiente);
    });
  }

  // Pausa (true) o reanuda (false) la charla de ambiente. Al pausar, cierra el bocadillo que esté
  // a medias para que no se pise con los de una cutscene.
  callar(valor = true) {
    this.callado = valor;
    if (valor && this.bocadilloAmbiente) {
      const b = this.bocadilloAmbiente;
      this.bocadilloAmbiente = null;
      b.cerrar();
    }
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
