import { JUGADOR } from "../config/constantes.js";
import { Personaje } from "./Personaje.js";
import { Sonido } from "../systems/Sonido.js";

// El personaje controlable. Se mueve en 8 direcciones, corre manteniendo X/Shift
// e interactúa con Z/Enter con lo que tenga justo delante.
export class Jugador extends Personaje {
  constructor(escena, x, y, opciones = {}) {
    super(escena, x, y, opciones.clave || "jugador", opciones);
    this.body.setCollideWorldBounds(true);
  }

  // La escena lo llama cada fotograma con sus controles y bloqueos.
  actualizar(controles, bloqueado) {
    if (this.objetivo || this.guiado) return; // lo está moviendo una cutscene

    if (bloqueado) {
      this.body.setVelocity(0, 0);
      this.mirar(this.direccion);
      return;
    }

    const { x, y } = controles.direccion();
    const velocidad = controles.mantiene("cancelar") ? JUGADOR.velocidadCorrer : JUGADOR.velocidadAndar;
    this.body.setVelocity(x * velocidad, y * velocidad);

    if (x !== 0 || y !== 0) {
      this.mirar(this.direccionDesde(x, y), true);
      this.sonarPaso(velocidad === JUGADOR.velocidadCorrer ? 200 : 300);
      this.anims.timeScale = velocidad === JUGADOR.velocidadCorrer ? 1.6 : 1;
    } else {
      this.mirar(this.direccion);
    }

    if (controles.consumir("confirmar")) this.scene.intentarInteractuar(this.zonaDelante());
  }

  // Pasos: un sonido cada "ms" mientras anda (el corazón no hace ruido al moverse).
  sonarPaso(ms) {
    if (this.texture.key === "corazon") return;
    const ahora = this.scene.time.now;
    if (ahora - (this.ultimoPaso || 0) < ms) return;
    this.ultimoPaso = ahora;
    Sonido.tocar(this.scene, "paso", { tono: Phaser.Math.Between(-150, 150) });
  }

  // Rectángulo justo delante de los pies, en la dirección en la que mira.
  zonaDelante() {
    const p = this.pies;
    const a = JUGADOR.alcanceInteraccion;
    switch (this.direccion) {
      case "arriba": return new Phaser.Geom.Rectangle(p.x, p.y - a, p.width, a);
      case "abajo": return new Phaser.Geom.Rectangle(p.x, p.bottom, p.width, a);
      case "izquierda": return new Phaser.Geom.Rectangle(p.x - a, p.y, a, p.height);
      default: return new Phaser.Geom.Rectangle(p.right, p.y, a, p.height);
    }
  }
}
