import { CAPAS, DIALOGO, PACIENCIA } from "../config/constantes.js";

// Barra rosa con la paciencia de Romi. Baja poco a poco con el tiempo mientras está activa.
// Al llegar a 0 lanza la cutscene PACIENCIA.alAgotarse (una sola vez).
// El valor se guarda en el Estado para que no se pierda al cambiar de escena.
//
// Se recupera manteniendo Z delante del PC (PACIENCIA.puntosRecarga).
//
// Uso: escena.paciencia.activar()  /  escena.paciencia.cambiar(+20)  (p. ej. al entretenerla)
const ANCHO = 180;
const ALTO = 14;

export class BarraPaciencia {
  constructor(escena) {
    this.escena = escena;
    this.c = escena.add.container(12, 12).setScrollFactor(0).setDepth(CAPAS.ui - 5).setVisible(false);
    this.etiqueta = escena.add.text(0, 0, "PACIENCIA DE ROMI", {
      fontFamily: DIALOGO.fuente, fontSize: "12px", color: "#ff8fc7"
    });
    this.g = escena.add.graphics();
    this.g.y = 16;
    this.c.add([this.etiqueta, this.g]);

    if (escena.estado.get("paciencia_activa")) this.activar(true);
  }

  get valor() {
    return this.escena.estado.get("paciencia_valor", PACIENCIA.maximo);
  }

  activar(sinAnimacion = false) {
    this.escena.estado.set("paciencia_activa", true);
    this.activa = true;
    this.c.setVisible(true);
    this.dibujar();
    if (!sinAnimacion) {
      this.c.setAlpha(0);
      this.escena.tweens.add({ targets: this.c, alpha: 1, duration: 500 });
    }
  }

  // Parpadea para llamar la atención (tutoriales).
  resaltar(veces = 4) {
    return new Promise((r) =>
      this.escena.tweens.add({
        targets: this.c, alpha: 0.2, duration: 180, yoyo: true, repeat: veces - 1,
        onComplete: () => { this.c.setAlpha(1); r(); }
      })
    );
  }

  desactivar() {
    this.escena.estado.set("paciencia_activa", false);
    this.activa = false;
    this.c.setVisible(false);
  }

  // Suma o resta paciencia (entre 0 y el máximo).
  cambiar(cantidad) {
    const v = Phaser.Math.Clamp(this.valor + cantidad, 0, PACIENCIA.maximo);
    this.escena.estado.set("paciencia_valor", v);
    this.dibujar();
    if (v <= 0) this.agotar();
  }

  // ¿Mantener Z delante de este objeto recarga la paciencia? (entonces Z no abre su diálogo)
  esPuntoRecarga(objeto) {
    return this.activa && this.valor > 0 && PACIENCIA.puntosRecarga.includes(objeto.id);
  }

  // Se llama cada fotograma. Solo baja si no hay cutscene ni diálogo abiertos.
  // Si se mantiene Z delante del PC, sube en vez de bajar.
  actualizar(delta, pausada, zonaDelante, manteniendo) {
    if (!this.activa || pausada || this.valor <= 0) return;
    const recargando = manteniendo && this.escena.mapa.interactuables.some(
      (o) => PACIENCIA.puntosRecarga.includes(o.id) && Phaser.Geom.Intersects.RectangleToRectangle(zonaDelante, o.zona)
    );
    if (recargando) this.cambiar((PACIENCIA.recargaPorSegundo * delta) / 1000);
    else this.cambiar(-(PACIENCIA.maximo * delta) / PACIENCIA.duracionMs);
    this.etiqueta.setColor(recargando ? "#ffffff" : "#ff8fc7");
  }

  dibujar() {
    const p = this.valor / PACIENCIA.maximo;
    const g = this.g.clear();
    g.fillStyle(0x000000, 1).fillRect(-2, -2, ANCHO + 4, ALTO + 4);
    g.fillStyle(0x4a1f35, 1).fillRect(0, 0, ANCHO, ALTO);
    g.fillStyle(0xff6fb5, 1).fillRect(0, 0, ANCHO * p, ALTO);
    g.lineStyle(2, 0xffffff, 1).strokeRect(-1, -1, ANCHO + 2, ALTO + 2);
  }

  agotar() {
    if (this.escena.estado.get("paciencia_agotada")) return;
    this.escena.estado.set("paciencia_agotada", true);
    if (PACIENCIA.alAgotarse) this.escena.lanzarCutscene(PACIENCIA.alAgotarse);
  }
}
