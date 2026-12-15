import { CAPAS } from "../config/constantes.js";

// Barra pequeña que se rellena encima de un objeto (interacción manteniendo Z).
const ANCHO = 60;
const ALTO = 8;

export class BarraProgreso {
  constructor(escena) {
    this.escena = escena;
    this.g = escena.add.graphics().setDepth(CAPAS.ui - 4).setVisible(false);
    this.v = 0;
  }

  colocarSobre(objeto) {
    if (!objeto) return this.g.setVisible(false);
    const r = objeto.rect;
    this.g.setPosition(r.centerX - ANCHO / 2, r.bottom + 6);
  }

  valor(v) {
    this.v = v;
    const g = this.g.clear();
    g.fillStyle(0x000000, 1).fillRect(-2, -2, ANCHO + 4, ALTO + 4);
    g.fillStyle(0x333333, 1).fillRect(0, 0, ANCHO, ALTO);
    g.fillStyle(0xffff00, 1).fillRect(0, 0, ANCHO * v, ALTO);
  }

  setVisible(v) {
    this.g.setVisible(v);
  }
}
