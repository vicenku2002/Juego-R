import { DIALOGO, PANTALLA } from "../config/constantes.js";
import { Controles } from "../systems/Controles.js";
import { Estado } from "../systems/Estado.js";
import { Sonido } from "../systems/Sonido.js";

// PROVISIONAL: menú de inicio. Flechas para elegir, Z / Enter para confirmar.
const OPCIONES = [
  { texto: "Nueva partida", accion: "nueva" },
  { texto: "Controles", accion: "controles" }
];

const TEXTO_CONTROLES =
  "Flechas / WASD   Moverse\n" +
  "Z / Enter        Interactuar\n" +
  "I                Equipo\n" +
  "Esc              Volver al menú\n" +
  "X / Shift        Correr\n" +
  "F2               Depuración\n" +
  "F3               Saltar misión (pruebas)\n" +
  "F4               Vaciar paciencia (pruebas)\n" +
  "F5 (en el menú)  Combate final 2 (pruebas)\n" +
  "F6 (en el menú)  Combate final 1 (pruebas)";

export class EscenaMenu extends Phaser.Scene {
  constructor() {
    super("Menu");
  }

  create() {
    this.controles = new Controles(this);
    this.cameras.main.fadeIn(600, 0, 0, 0);
    const estilo = { fontFamily: DIALOGO.fuente, color: "#ffffff" };
    const cx = PANTALLA.ancho / 2;

    this.add.text(cx, 130, "JUEGO R", { ...estilo, fontSize: "56px" }).setOrigin(0.5);
    this.add.text(cx, 180, "(menú provisional)", { ...estilo, fontSize: "14px", color: "#888888" }).setOrigin(0.5);

    this.textos = OPCIONES.map((o, i) =>
      this.add.text(cx - 80, 280 + i * 44, o.texto, { ...estilo, fontSize: "26px" })
    );
    this.corazon = this.add.graphics();
    this.corazon.fillStyle(0xff0000, 1);
    this.corazon.fillCircle(-4, -3, 5).fillCircle(4, -3, 5).fillTriangle(-9, -1, 9, -1, 0, 9);

    this.ayuda = this.add.text(cx, 420, "", { ...estilo, fontSize: "14px", color: "#aaaaaa", align: "left" })
      .setOrigin(0.5, 0.5);

    this.seleccion = 0;
    this.ocupado = false;
    this.pintar();
  }

  update() {
    if (this.ocupado) return;
    const c = this.controles;
    if (c.consumir("arriba") || c.consumir("izquierda")) this.mover(-1);
    if (c.consumir("abajo") || c.consumir("derecha")) this.mover(1);
    if (c.consumir("confirmar")) this.elegir(OPCIONES[this.seleccion].accion);
    // F5 (pruebas): directo al combate contra Romi.
    // F5 / F6 (pruebas): directo a los combates de los finales 2 y 1.
    for (const [tecla, enemigo] of [["probarCombate", "romi"], ["probarCombate2", "romi_furiosa"]]) {
      if (!c.consumir(tecla) || this.ocupado) continue;
      this.ocupado = true;
      new Estado(this.game).reiniciar();
      this.scene.start("Combate", { enemigo });
    }
  }

  mover(cambio) {
    this.seleccion = (this.seleccion + cambio + OPCIONES.length) % OPCIONES.length;
    Sonido.tocar(this, "menu_mover");
    this.pintar();
  }

  pintar() {
    this.textos.forEach((t, i) => t.setColor(i === this.seleccion ? "#ffff00" : "#ffffff"));
    const t = this.textos[this.seleccion];
    this.corazon.setPosition(t.x - 20, t.y + t.height / 2 - 2);
  }

  elegir(accion) {
    Sonido.tocar(this, "menu_confirmar");
    if (accion === "controles") {
      this.ayuda.setText(this.ayuda.text ? "" : TEXTO_CONTROLES);
      return;
    }
    if (accion === "nueva") {
      this.ocupado = true;
      new Estado(this.game).reiniciar();
      this.cameras.main.fadeOut(600, 0, 0, 0);
      this.cameras.main.once("camerafadeoutcomplete", () => this.scene.start("Casa"));
    }
  }
}
