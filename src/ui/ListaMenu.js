import { DIALOGO, CAPAS } from "../config/constantes.js";
import { Sonido } from "../systems/Sonido.js";

// Lista de opciones con el corazón como cursor (pausa, opciones...).
//   const lista = new ListaMenu(escena, x, y, elementos, { alCancelar });
//   lista.actualizar(controles);   // en update()
// Cada elemento: { texto, accion?() , valor?() -> texto a la derecha, cambiar?(dir) con ← → }
export class ListaMenu {
  constructor(escena, x, y, elementos, { alCancelar = null, separacion = 40, anchoValor = 200, tamano = 24 } = {}) {
    this.escena = escena;
    this.elementos = elementos;
    this.alCancelar = alCancelar;
    this.seleccion = 0;
    this.objetos = [];
    const estilo = { fontFamily: DIALOGO.fuente, fontSize: `${tamano}px`, color: "#ffffff" };
    this.filas = elementos.map((e, i) => {
      const texto = escena.add.text(x, y + i * separacion, e.texto, estilo).setOrigin(0, 0.5).setDepth(CAPAS.ui + 2);
      const valor = e.valor
        ? escena.add.text(x + anchoValor, y + i * separacion, "", estilo).setOrigin(0, 0.5).setDepth(CAPAS.ui + 2)
        : null;
      this.objetos.push(texto, valor);
      return { texto, valor };
    });
    this.corazon = escena.add.sprite(0, 0, "corazon", 0).setScale(1.3).setDepth(CAPAS.ui + 2);
    this.objetos.push(this.corazon);
    this.pintar();
  }

  pintar() {
    this.elementos.forEach((e, i) => {
      const f = this.filas[i];
      const activo = i === this.seleccion;
      f.texto.setColor(activo ? "#ffff00" : "#ffffff");
      if (f.valor) f.valor.setText(e.valor()).setColor(activo ? "#ffff00" : "#cccccc");
    });
    const t = this.filas[this.seleccion].texto;
    this.corazon.setPosition(t.x - 20, t.y);
  }

  actualizar(c) {
    const n = this.elementos.length;
    if (c.consumir("arriba")) this.mover((this.seleccion + n - 1) % n);
    if (c.consumir("abajo")) this.mover((this.seleccion + 1) % n);
    const e = this.elementos[this.seleccion];
    for (const [accion, dir] of [["izquierda", -1], ["derecha", 1]]) {
      if (c.consumir(accion) && e.cambiar) {
        e.cambiar(dir);
        Sonido.tocar(this.escena, "menu_mover");
        this.pintar();
      }
    }
    if (c.consumir("confirmar")) {
      if (e.accion) { Sonido.tocar(this.escena, "menu_confirmar"); e.accion(); }
      else if (e.cambiar) { e.cambiar(1); Sonido.tocar(this.escena, "menu_mover"); this.pintar(); }
    }
    if (c.consumir("cancelar") && this.alCancelar) {
      Sonido.tocar(this.escena, "menu_cancelar");
      this.alCancelar();
    }
  }

  mover(i) {
    this.seleccion = i;
    Sonido.tocar(this.escena, "menu_mover");
    this.pintar();
  }

  setVisible(v) {
    this.objetos.forEach((o) => o?.setVisible(v));
    return this;
  }

  destruir() {
    this.objetos.forEach((o) => o?.destroy());
  }
}
