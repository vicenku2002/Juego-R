import { DIALOGO, PANTALLA } from "../config/constantes.js";
import { Controles } from "../systems/Controles.js";
import { Estado } from "../systems/Estado.js";
import { Sonido } from "../systems/Sonido.js";
import { MAPA_CASA } from "../data/mapas/casa.js";
import { MenuOpciones } from "../ui/MenuOpciones.js";

// Pantalla de título de "Vicenku's Day". Flechas para elegir, Z / Enter para confirmar.
// De fondo, la casa moviéndose despacio (sale de los fondos de data/mapas/casa.js).
const OPCIONES = [
  { texto: "Nueva partida", accion: "nueva" },
  { texto: "Opciones", accion: "opciones" },
  { texto: "Controles", accion: "controles" }
];

const TEXTO_CONTROLES =
  "Flechas / WASD   Moverse\n" +
  "Z / Enter        Interactuar\n" +
  "I                Equipo\n" +
  "Esc              Pausa\n" +
  "X / Shift        Correr\n" +
  "F2               Depuración\n" +
  "F3               Saltar misión (pruebas)\n" +
  "F4               Vaciar paciencia (pruebas)\n" +
  "F5 (en el menú)  Combate final 1 (pruebas)\n" +
  "F6 (en el menú)  Combate final 2 (pruebas)\n" +
  "F8 (en el menú)  Saltar a las misiones (pruebas)";

// Colores del menú.
const AMARILLO = "#ffff00";
const BLANCO = "#ffffff";

export class EscenaMenu extends Phaser.Scene {
  constructor() {
    super("Menu");
  }

  create() {
    this.controles = new Controles(this);
    this.cameras.main.fadeIn(800, 0, 0, 0);
    const estilo = { fontFamily: DIALOGO.fuente, color: BLANCO };
    const cx = PANTALLA.ancho / 2;

    this.crearFondoCasa();

    // De fondo suena la música de la radio de Vicenku (más alta que en la casa, que allí se oye de lejos).
    this.musica = Sonido.musica(this, "radio", { volumen: 2 });

    // Logo: PNG si existe; si no, el título en texto.
    const logo = this.textures.exists("logo_titulo")
      ? this.add.image(cx, 130, "logo_titulo")
      : this.add.text(cx, 130, "VICENKU'S DAY", { ...estilo, fontSize: "56px" }).setOrigin(0.5);
    this.tweens.add({ targets: logo, y: 122, duration: 1800, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });

    this.textos = OPCIONES.map((o, i) =>
      this.add.text(cx - 70, 280 + i * 42, o.texto, {
        ...estilo, fontSize: "26px", stroke: "#000000", strokeThickness: 5
      })
    );
    this.corazon = this.add.sprite(0, 0, "corazon", 0).setScale(1.4);

    this.add.text(cx, PANTALLA.alto - 22, "Z / Enter: aceptar", {
      ...estilo, fontSize: "13px", color: "#bbbbbb", stroke: "#000000", strokeThickness: 3
    }).setOrigin(0.5);

    this.crearPanelControles(estilo);

    this.seleccion = 0;
    this.ocupado = false;
    this.pintar();
  }

  // Fondo: la casa entera (los PNG de las habitaciones colocados como en el mapa), oscurecida
  // y moviéndose despacio de un lado a otro.
  crearFondoCasa() {
    const escala = 2;
    this.add.rectangle(0, 0, PANTALLA.ancho, PANTALLA.alto, 0x0b0712).setOrigin(0, 0);
    const casa = this.add.container(0, 0);
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const f of MAPA_CASA.fondos || []) {
      if (!this.textures.exists(f.clave)) continue;
      const img = this.add.image(f.x * escala, f.y * escala, f.clave).setOrigin(0, 0).setScale(escala);
      casa.add(img);
      minX = Math.min(minX, f.x * escala); minY = Math.min(minY, f.y * escala);
      maxX = Math.max(maxX, f.x * escala + img.displayWidth); maxY = Math.max(maxY, f.y * escala + img.displayHeight);
    }
    if (minX !== Infinity) {
      // Recorrido: de la esquina de arriba a la izquierda a la de abajo a la derecha, ida y vuelta.
      const desde = { x: -minX, y: -minY };
      const hasta = { x: PANTALLA.ancho - maxX, y: PANTALLA.alto - maxY };
      casa.setPosition(desde.x, desde.y);
      this.tweens.add({ targets: casa, x: hasta.x, y: hasta.y, duration: 40000, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    }
    // Oscurecido para que se lean el logo y las opciones, más oscuro abajo.
    this.add.rectangle(0, 0, PANTALLA.ancho, PANTALLA.alto, 0x0b0712, 0.68).setOrigin(0, 0);
    const g = this.add.graphics();
    for (let i = 0; i < 12; i++) g.fillStyle(0x0b0712, 0.05 * i).fillRect(0, 250 + i * 20, PANTALLA.ancho, 20);
  }

  // Panel con la lista de controles (se abre con "Controles" y se cierra con Z o X).
  crearPanelControles(estilo) {
    const cx = PANTALLA.ancho / 2, cy = PANTALLA.alto / 2;
    this.panelControles = this.add.container(0, 0).setVisible(false).setDepth(10);
    this.panelControles.add(this.add.rectangle(cx, cy, 470, 300, 0x000000, 0.92).setStrokeStyle(4, 0xffffff));
    this.panelControles.add(this.add.text(cx, cy - 122, "CONTROLES", { ...estilo, fontSize: "20px", color: AMARILLO }).setOrigin(0.5));
    this.panelControles.add(this.add.text(cx, cy + 10, TEXTO_CONTROLES, { ...estilo, fontSize: "14px", color: "#dddddd", lineSpacing: 3 }).setOrigin(0.5));
  }

  update() {
    if (this.ocupado) return;
    const c = this.controles;
    if (this.menuOpciones) {
      this.menuOpciones.actualizar(c);
      return;
    }
    if (this.panelControles.visible) {
      if (c.consumir("confirmar") || c.consumir("cancelar")) {
        Sonido.tocar(this, "menu_cancelar");
        this.panelControles.setVisible(false);
      }
      return;
    }
    if (c.consumir("arriba") || c.consumir("izquierda")) this.mover(-1);
    if (c.consumir("abajo") || c.consumir("derecha")) this.mover(1);
    if (c.consumir("confirmar")) this.elegir(OPCIONES[this.seleccion].accion);
    // F5 / F6 (pruebas): directo a los combates de los finales 1 y 2.
    for (const [tecla, enemigo] of [["probarCombate", "romi"], ["probarCombate2", "romi_furiosa"]]) {
      if (!c.consumir(tecla) || this.ocupado) continue;
      this.ocupado = true;
      const estado = new Estado(this.game);
      estado.reiniciar();
      estado.set("radio_apagada", true); // al volver a la casa tras el combate, la radio sigue apagada
      this.scene.start("Combate", { enemigo });
    }
    // F8 (pruebas): directo a la fase de misiones (sin el despertar).
    if (c.consumir("probarMisiones") && !this.ocupado) {
      this.ocupado = true;
      const estado = new Estado(this.game);
      estado.reiniciar();
      estado.set("cutscene_despertar_vista", true);
      estado.set("radio_apagada", true); // como en la partida normal: la radio empieza apagada
      this.scene.start("Casa", { cutscene: "atajo_misiones" });
    }
  }

  mover(cambio) {
    this.seleccion = (this.seleccion + cambio + OPCIONES.length) % OPCIONES.length;
    Sonido.tocar(this, "menu_mover");
    this.pintar();
  }

  pintar() {
    this.textos.forEach((t, i) => t.setColor(i === this.seleccion ? AMARILLO : BLANCO));
    const t = this.textos[this.seleccion];
    this.corazon.setPosition(t.x - 22, t.y + t.height / 2);
  }

  elegir(accion) {
    Sonido.tocar(this, "menu_confirmar");
    if (accion === "opciones") {
      this.menuOpciones = new MenuOpciones(this, () => {
        this.menuOpciones.destruir();
        this.menuOpciones = null;
      });
      return;
    }
    if (accion === "controles") {
      this.panelControles.setVisible(true);
      return;
    }
    if (accion === "nueva") {
      this.ocupado = true;
      new Estado(this.game).reiniciar();
      Sonido.parar(this, this.musica, 600);
      this.cameras.main.fadeOut(600, 0, 0, 0);
      this.cameras.main.once("camerafadeoutcomplete", () => this.scene.start("Casa", {}));  // {} explícito: Phaser reutiliza los datos del arranque anterior si no se pasan
    }
  }
}
