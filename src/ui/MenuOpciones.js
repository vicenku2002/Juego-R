import { CAPAS, DIALOGO, PANTALLA } from "../config/constantes.js";
import { Ajustes } from "../systems/Ajustes.js";
import { ListaMenu } from "./ListaMenu.js";

// Panel de opciones (lo usan la pausa y la pantalla de título).
//   const op = new MenuOpciones(escena, () => alCerrar());  ...  op.actualizar(controles) en update()
const NOMBRES_VELOCIDAD = ["Lenta", "Normal", "Rápida"];

// Barra de volumen en texto: ■■■■■■□□□□
const barra = (v) => "■".repeat(v) + "□".repeat(10 - v);
const sumar = (clave, dir, max) => Ajustes.set(clave, Phaser.Math.Clamp(Ajustes.get(clave) + dir, 0, max));

export class MenuOpciones {
  constructor(escena, alCerrar) {
    this.escena = escena;
    const cx = PANTALLA.ancho / 2, cy = PANTALLA.alto / 2;
    this.fondo = escena.add.rectangle(cx, cy, 500, 300, 0x000000, 0.95).setStrokeStyle(4, 0xffffff).setDepth(CAPAS.ui + 1);
    this.titulo = escena.add.text(cx, cy - 115, "OPCIONES", { fontFamily: DIALOGO.fuente, fontSize: "22px", color: "#ffff00" })
      .setOrigin(0.5).setDepth(CAPAS.ui + 2);
    this.ayuda = escena.add.text(cx, cy + 128, "← → cambiar   X volver", { fontFamily: DIALOGO.fuente, fontSize: "13px", color: "#999999" })
      .setOrigin(0.5).setDepth(CAPAS.ui + 2);
    const pantallaCompleta = () => escena.scale.isFullscreen;
    this.lista = new ListaMenu(escena, cx - 200, cy - 65, [
      { texto: "Música", valor: () => barra(Ajustes.get("musica")), cambiar: (d) => sumar("musica", d, 10) },
      { texto: "Efectos", valor: () => barra(Ajustes.get("efectos")), cambiar: (d) => sumar("efectos", d, 10) },
      { texto: "Texto", valor: () => NOMBRES_VELOCIDAD[Ajustes.get("velocidadTexto")], cambiar: (d) => sumar("velocidadTexto", d, 2) },
      { texto: "Pantalla completa", valor: () => (pantallaCompleta() ? "Sí" : "No"), cambiar: () => escena.scale.toggleFullscreen() },
      { texto: "Volver", accion: () => alCerrar() }
    ], { alCancelar: () => alCerrar(), separacion: 38, anchoValor: 230, tamano: 20 });
    // La pantalla completa cambia un instante después: se repinta cuando lo hace.
    this.repintar = () => this.lista.pintar();
    escena.scale.on(Phaser.Scale.Events.ENTER_FULLSCREEN, this.repintar);
    escena.scale.on(Phaser.Scale.Events.LEAVE_FULLSCREEN, this.repintar);
  }

  actualizar(controles) {
    this.lista.actualizar(controles);
  }

  destruir() {
    this.escena.scale.off(Phaser.Scale.Events.ENTER_FULLSCREEN, this.repintar);
    this.escena.scale.off(Phaser.Scale.Events.LEAVE_FULLSCREEN, this.repintar);
    [this.fondo, this.titulo, this.ayuda].forEach((o) => o.destroy());
    this.lista.destruir();
  }
}
