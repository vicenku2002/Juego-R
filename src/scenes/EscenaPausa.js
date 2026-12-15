import { CAPAS, DIALOGO, PANTALLA } from "../config/constantes.js";
import { Controles } from "../systems/Controles.js";
import { ListaMenu } from "../ui/ListaMenu.js";
import { MenuOpciones } from "../ui/MenuOpciones.js";

// Menú de pausa (Esc durante la partida). Se lanza encima de las escenas pausadas:
//   juego.scene.launch("Pausa", { pausadas: ["Casa"] })
// Continuar las reanuda; Salir al menú las cierra y vuelve a la pantalla de título.
export class EscenaPausa extends Phaser.Scene {
  constructor() {
    super("Pausa");
  }

  create(datos = {}) {
    this.pausadas = datos.pausadas || [];
    this.controles = new Controles(this);
    this.cerrando = false;
    const cx = PANTALLA.ancho / 2, cy = PANTALLA.alto / 2;

    this.add.rectangle(0, 0, PANTALLA.ancho, PANTALLA.alto, 0x000000, 0.6).setOrigin(0, 0);
    this.panel = [
      this.add.rectangle(cx, cy, 300, 220, 0x000000, 1).setStrokeStyle(4, 0xffffff),
      this.add.text(cx, cy - 72, "PAUSA", { fontFamily: DIALOGO.fuente, fontSize: "26px", color: "#ffff00" }).setOrigin(0.5)
    ];
    this.lista = new ListaMenu(this, cx - 95, cy - 18, [
      { texto: "Continuar", accion: () => this.continuar() },
      { texto: "Opciones", accion: () => this.abrirOpciones() },
      { texto: "Salir al menú", accion: () => this.salirAlMenu() }
    ], { alCancelar: () => this.continuar() });
    this.opciones = null;
  }

  update() {
    if (this.cerrando) return;
    if (this.opciones) this.opciones.actualizar(this.controles);
    else this.lista.actualizar(this.controles);
  }

  // Esc otra vez: cierra las opciones si están abiertas; si no, continúa.
  esc() {
    if (this.opciones) this.cerrarOpciones();
    else this.continuar();
  }

  abrirOpciones() {
    this.panel.forEach((o) => o.setVisible(false));
    this.lista.setVisible(false);
    this.opciones = new MenuOpciones(this, () => this.cerrarOpciones());
  }

  cerrarOpciones() {
    this.opciones?.destruir();
    this.opciones = null;
    this.panel.forEach((o) => o.setVisible(true));
    this.lista.setVisible(true);
  }

  continuar() {
    if (this.cerrando) return;
    this.cerrando = true;
    this.pausadas.forEach((k) => this.scene.resume(k));
    this.sound.resumeAll();
    this.scene.stop();
  }

  salirAlMenu() {
    if (this.cerrando) return;
    this.cerrando = true;
    this.sound.resumeAll();
    this.pausadas.forEach((k) => this.scene.stop(k));
    this.scene.start("Menu");
  }
}
