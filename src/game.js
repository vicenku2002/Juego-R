// Punto de entrada. Solo configura Phaser y registra las escenas.
import { PANTALLA } from "./config/constantes.js";
import { EscenaArranque } from "./scenes/EscenaArranque.js";
import { EscenaCasa } from "./scenes/EscenaCasa.js";
import { EscenaSiguienteFase } from "./scenes/EscenaSiguienteFase.js";
import { EscenaMenu } from "./scenes/EscenaMenu.js";
import { EscenaCombate } from "./combate/EscenaCombate.js";
import { EscenaPausa } from "./scenes/EscenaPausa.js";
import { instalarAtajoMenu } from "./systems/AtajoMenu.js";

// Se guarda en window.juego para poder inspeccionarlo desde la consola del navegador.
window.juego = new Phaser.Game({
  type: Phaser.AUTO,
  parent: "juego",
  width: PANTALLA.ancho,
  height: PANTALLA.alto,
  backgroundColor: "#000000",
  pixelArt: true,
  roundPixels: true,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH
  },
  physics: {
    default: "arcade",
    arcade: { debug: false }
  },
  scene: [EscenaArranque, EscenaMenu, EscenaCasa, EscenaSiguienteFase, EscenaCombate, EscenaPausa]
});

// Esc: menú de pausa durante la partida.
instalarAtajoMenu(window.juego);
