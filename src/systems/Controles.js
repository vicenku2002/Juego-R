import { TECLAS } from "../config/controles.js";

// Traduce el teclado a acciones del juego (confirmar, cancelar, direcciones...).
// Las pulsaciones se "consumen": si la caja de diálogo usa un Z, el jugador
// no lo recibe en el mismo fotograma y no vuelve a abrir el diálogo.
export class Controles {
  constructor(escena) {
    this.teclas = {};
    for (const [accion, nombres] of Object.entries(TECLAS)) {
      this.teclas[accion] = nombres.map((n) =>
        escena.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes[n], true, false)
      );
    }
    this.pulsadas = new Set();
    escena.events.on(Phaser.Scenes.Events.PRE_UPDATE, this.leer, this);
    // Al cerrar la escena se quita el listener (si no, se acumularía al volver a entrar).
    escena.events.once(Phaser.Scenes.Events.SHUTDOWN, () => escena.events.off(Phaser.Scenes.Events.PRE_UPDATE, this.leer, this));
  }

  // Se ejecuta al principio de cada fotograma.
  leer() {
    this.pulsadas.clear();
    for (const [accion, teclas] of Object.entries(this.teclas)) {
      if (teclas.some((t) => Phaser.Input.Keyboard.JustDown(t))) this.pulsadas.add(accion);
    }
  }

  // ¿Se mantiene pulsada la acción?
  mantiene(accion) {
    return this.teclas[accion].some((t) => t.isDown);
  }

  // ¿Se acaba de pulsar? Si es así la consume y devuelve true.
  consumir(accion) {
    if (!this.pulsadas.has(accion)) return false;
    this.pulsadas.delete(accion);
    return true;
  }

  // Vector de dirección sin normalizar (como en Deltarune, la diagonal no se frena).
  direccion() {
    return {
      x: (this.mantiene("derecha") ? 1 : 0) - (this.mantiene("izquierda") ? 1 : 0),
      y: (this.mantiene("abajo") ? 1 : 0) - (this.mantiene("arriba") ? 1 : 0)
    };
  }
}
