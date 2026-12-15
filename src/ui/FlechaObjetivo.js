import { CAPAS } from "../config/constantes.js";

// Flecha que flota encima del objeto donde hay que cumplir la misión.
export class FlechaObjetivo {
  constructor(escena) {
    this.escena = escena;
    this.g = escena.add.graphics().setDepth(CAPAS.ui - 3).setVisible(false);
    this.g.fillStyle(0xffff00, 1).lineStyle(2, 0x000000, 1);
    this.g.fillTriangle(-10, -14, 10, -14, 0, 0).strokeTriangle(-10, -14, 10, -14, 0, 0);
    this.g.fillRect(-4, -26, 8, 13).strokeRect(-4, -26, 8, 13);
  }

  // objeto: un interactuable (con "rect") o null para ocultarla.
  apuntar(objeto) {
    this.escena.tweens.killTweensOf(this.g);
    if (!objeto) return this.g.setVisible(false);
    const r = objeto.rect;
    this.g.setPosition(r.centerX, r.y - 6).setVisible(true);
    this.escena.tweens.add({ targets: this.g, y: r.y - 16, duration: 450, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
  }
}
