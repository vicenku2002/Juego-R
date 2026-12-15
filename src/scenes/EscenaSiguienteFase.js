import { PANTALLA } from "../config/constantes.js";

// PROVISIONAL: pantalla de la siguiente fase, a la espera de definir qué pasa después de cocinar.
// Sustitúyela por la escena real (por ejemplo, otra subclase de EscenaMapa).
export class EscenaSiguienteFase extends Phaser.Scene {
  constructor() {
    super("SiguienteFase");
  }

  create(datos) {
    this.cameras.main.fadeIn(800, 0, 0, 0);
    this.add
      .text(PANTALLA.ancho / 2, PANTALLA.alto / 2, "* Siguiente fase\n  (por definir)", {
        fontFamily: "\"Determination Mono\", \"Courier New\", monospace",
        fontSize: "28px",
        color: "#ffffff"
      })
      .setOrigin(0.5);
    console.log("[SiguienteFase] Llegada desde:", datos?.desde);
  }
}
