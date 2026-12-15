import { CAPAS, DIALOGO, PANTALLA } from "../config/constantes.js";

// Panel de la misión activa en el lado derecho de la pantalla.
const ANCHO = 200;

export class PanelMision {
  constructor(escena) {
    this.escena = escena;
    this.xVisible = PANTALLA.ancho - ANCHO - 8;
    this.c = escena.add.container(PANTALLA.ancho + 10, 60).setScrollFactor(0).setDepth(CAPAS.ui - 5);
    this.fondo = escena.add.graphics();
    this.cabecera = escena.add.text(10, 8, "MISIÓN", {
      fontFamily: DIALOGO.fuente, fontSize: "14px", color: "#ffff00"
    });
    this.titulo = escena.add.text(10, 28, "", {
      fontFamily: DIALOGO.fuente, fontSize: "16px", color: "#ffffff", wordWrap: { width: ANCHO - 20 }
    });
    this.descripcion = escena.add.text(10, 0, "", {
      fontFamily: DIALOGO.fuente, fontSize: "12px", color: "#aaaaaa", wordWrap: { width: ANCHO - 20 }
    });
    this.c.add([this.fondo, this.cabecera, this.titulo, this.descripcion]);
  }

  mostrar(mision, sinAnimacion = false) {
    this.mision = mision;
    this.titulo.setText(this.textoTitulo(mision, 0)).setColor("#ffffff");
    this.descripcion.setText(mision.descripcion || "");
    this.descripcion.y = this.titulo.y + this.titulo.height + 4;
    const alto = this.descripcion.y + this.descripcion.height + 10;
    this.fondo.clear();
    this.fondo.fillStyle(0x000000, 0.75).fillRect(0, 0, ANCHO, alto);
    this.fondo.lineStyle(2, 0xffffff, 1).strokeRect(1, 1, ANCHO - 2, alto - 2);

    this.escena.tweens.killTweensOf(this.c);
    if (sinAnimacion) this.c.x = this.xVisible;
    else this.escena.tweens.add({ targets: this.c, x: this.xVisible, duration: 400, ease: "Back.easeOut" });
  }

  ocultar() {
    this.escena.tweens.killTweensOf(this.c);
    this.escena.tweens.add({ targets: this.c, x: PANTALLA.ancho + 10, duration: 300, ease: "Sine.easeIn" });
  }

  // Título con recuento opcional: contador [hechas, total] -> "Título (hechas/total)".
  // extra = 1 al completarla, para que sume la que se acaba de hacer.
  textoTitulo(mision, extra) {
    if (!mision.contador) return mision.titulo;
    const [hechas, total] = mision.contador;
    return `${mision.titulo} (${hechas + extra}/${total})`;
  }

  // Marca la misión como completada y oculta el panel.
  completar() {
    if (this.mision) this.titulo.setText(this.textoTitulo(this.mision, 1));
    this.titulo.setColor("#7cff7c");
    this.cabecera.setText("¡COMPLETADA!");
    return new Promise((r) =>
      this.escena.tweens.add({
        targets: this.c, x: PANTALLA.ancho + 10, delay: 1200, duration: 350, ease: "Sine.easeIn",
        onComplete: () => { this.cabecera.setText("MISIÓN"); r(); }
      })
    );
  }
}
