import { BOCADILLO, CAPAS } from "../config/constantes.js";
import { Sonido } from "../systems/Sonido.js";

// Bocadillo de diálogo corto que aparece encima de un personaje u objeto y lo sigue.
// No bloquea al jugador salvo que se pida (esperarConfirmar).
//
// Uso:
//   await new Bocadillo(escena, npc, cajas).mostrar();
//   await new Bocadillo(escena, npc, cajas, { esperarConfirmar: true }).mostrar();
// "cajas" es lo que devuelve Dialogos.obtener(id); cada caja es un bocadillo distinto, uno tras otro.
// Opciones: esperarConfirmar, duracion (ms visible tras escribirse), letrasPorSegundo, alturaExtra,
//   lado: "izquierda" (a la izquierda del objetivo, a la altura de la cabeza, con el pico hacia él;
//   p. ej. el enemigo en combate). Por defecto, encima.
//   Siempre se recoloca para no salirse de la pantalla.
//   sonido: "bocadillo" (por defecto: pitidos al escribir), null (silencio) u otro id (suena una vez al empezar cada bocadillo).
// "objetivo" puede ser un Personaje (o cualquier objeto con x, y) o un punto {x, y}.
export class Bocadillo {
  constructor(escena, objetivo, cajas, opciones = {}) {
    this.escena = escena;
    this.objetivo = objetivo;
    this.cajas = cajas;
    this.esperarConfirmar = opciones.esperarConfirmar ?? false;
    this.duracion = opciones.duracion ?? BOCADILLO.duracionPorDefecto;
    this.alturaExtra = opciones.alturaExtra ?? 6;
    this.lado = opciones.lado ?? null;
    this.letrasPorSegundo = opciones.letrasPorSegundo ?? BOCADILLO.letrasPorSegundo;
    this.sonido = opciones.sonido === undefined ? "bocadillo" : opciones.sonido;
    this.ultimoPitido = 0;

    this.contenedor = escena.add.container(0, 0).setDepth(CAPAS.ui - 1);
    this.fondo = escena.add.graphics();
    this.texto = escena.add.text(0, 0, "", {
      fontFamily: BOCADILLO.fuente,
      fontSize: `${BOCADILLO.tamanoFuente}px`,
      color: "#000000",
      align: "center",
      wordWrap: { width: BOCADILLO.anchoMax - 16 }
    }).setOrigin(0.5, 1);
    this.contenedor.add([this.fondo, this.texto]);
    this.contenedor.setVisible(false);
  }

  mostrar() {
    if (this.esperarConfirmar) this.escena.bloqueos.bloquear("bocadillo");
    this.indice = 0;
    this.contenedor.setVisible(true);
    this.escena.events.on(Phaser.Scenes.Events.UPDATE, this.actualizar, this);
    this.escena.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
      this.escena.events.off(Phaser.Scenes.Events.UPDATE, this.actualizar, this));
    this.empezar();
    return new Promise((resolver) => (this.resolver = resolver));
  }

  empezar() {
    this.completo = this.cajas[this.indice].frases.join(" ");
    this.mostradas = 0;
    this.espera = 0;
    this.restante = this.duracion;
    // Se dibuja el fondo con el texto completo para que no cambie de tamaño mientras se escribe.
    if (this.sonido && this.sonido !== "bocadillo") Sonido.tocar(this.escena, this.sonido);
    this.texto.setText(this.completo);
    this.dibujarFondo();
    this.texto.setText("");
  }

  dibujarFondo() {
    const w = Math.max(this.texto.width + 16, 40);
    const h = this.texto.height + 12;
    const g = this.fondo;
    g.clear();
    g.fillStyle(0xffffff, 1).lineStyle(2, 0x000000, 1);
    if (this.lado === "izquierda") {
      // Caja a la izquierda del punto (0, 0), centrada en vertical, con el pico hacia la derecha.
      this.caja = { x: -w - 10, y: -h / 2, w, h };
      this.texto.setPosition(-10 - w / 2, h / 2 - 6);
      g.fillRoundedRect(-w - 10, -h / 2, w, h, 8);
      g.strokeRoundedRect(-w - 10, -h / 2, w, h, 8);
      g.fillTriangle(-11, -6, -11, 6, 0, 0);
      g.lineBetween(-10, -6, 0, 0);
      g.lineBetween(-10, 6, 0, 0);
      return;
    }
    this.caja = { x: -w / 2, y: -h - 10, w, h };
    this.texto.setPosition(0, -16);
    g.fillRoundedRect(-w / 2, -h - 10, w, h, 8);
    g.strokeRoundedRect(-w / 2, -h - 10, w, h, 8);
    // Pico apuntando al personaje
    g.fillTriangle(-6, -11, 6, -11, 0, 0);
    g.lineBetween(-6, -10, 0, 0);
    g.lineBetween(6, -10, 0, 0);
  }

  // Punto encima del objetivo (o a su izquierda, a la altura de la cabeza, con lado "izquierda").
  posicionObjetivo() {
    const o = this.objetivo;
    const alto = o.displayHeight ?? 0;
    const origenY = o.originY ?? 0.5;
    const arriba = o.y - alto * origenY;
    if (this.lado === "izquierda") {
      const ancho = o.displayWidth ?? 0;
      return { x: o.x - ancho * (o.originX ?? 0.5) + 6, y: arriba + Math.min(50, alto * 0.25) };
    }
    return { x: o.x, y: arriba - this.alturaExtra };
  }

  // Desplaza el bocadillo lo justo para que la caja quede dentro de lo que ve la cámara.
  dentroDePantalla(p) {
    const c = this.caja;
    const v = this.escena.cameras.main.worldView;
    if (!c || !v.width) return p;
    const m = 4;
    let { x, y } = p;
    if (x + c.x < v.x + m) x = v.x + m - c.x;
    if (x + c.x + c.w > v.right - m) x = v.right - m - c.x - c.w;
    if (y + c.y < v.y + m) y = v.y + m - c.y;
    if (y + c.y + c.h > v.bottom - m) y = v.bottom - m - c.y - c.h;
    return { x, y };
  }

  actualizar(tiempo, delta) {
    const p = this.dentroDePantalla(this.posicionObjetivo());
    this.contenedor.setPosition(Math.round(p.x), Math.round(p.y));
    const controles = this.escena.controles;

    if (this.mostradas < this.completo.length) {
      if (this.esperarConfirmar && controles.consumir("cancelar")) this.mostradas = this.completo.length;
      this.espera -= delta;
      while (this.espera <= 0 && this.mostradas < this.completo.length) {
        this.mostradas++;
        this.espera += 1000 / this.letrasPorSegundo;
      }
      // Pitidos de voz (como mucho uno cada 60 ms).
      if (this.sonido === "bocadillo" && tiempo - this.ultimoPitido > 60) {
        this.ultimoPitido = tiempo;
        Sonido.tocar(this.escena, "bocadillo", { tono: Phaser.Math.Between(-50, 50) });
      }
      this.texto.setText(this.completo.slice(0, this.mostradas));
      if (this.esperarConfirmar) controles.consumir("confirmar");
      return;
    }

    const pasar = this.esperarConfirmar ? controles.consumir("confirmar") : (this.restante -= delta) <= 0;
    if (!pasar) return;
    this.indice++;
    if (this.indice < this.cajas.length) this.empezar();
    else this.cerrar();
  }

  cerrar() {
    this.escena.events.off(Phaser.Scenes.Events.UPDATE, this.actualizar, this);
    if (this.esperarConfirmar) this.escena.bloqueos.desbloquear("bocadillo");
    this.contenedor.destroy();
    this.resolver();
  }
}
