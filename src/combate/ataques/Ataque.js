// Base de los ataques del enemigo durante la fase de esquivar.
//
// Un ataque crea "balas" (cualquier objeto de Phaser) dentro de la caja y las mueve.
// El combate comprueba cada fotograma si alguna toca al corazón.
//
// Para hacer un ataque nuevo: extiende Ataque, rellena actualizar() y regístralo en ataques/index.js.
export class Ataque {
  // caja: { x, y, ancho, alto } (rectángulo de la caja de esquivar, en pantalla)
  // opciones.dificultad: 1 = normal. Más alto = más balas, más rápidas y patrones extra.
  // opciones.cadencia: multiplica el ritmo de disparo (0.5 = la mitad de balas).
  constructor(escena, caja, duracion = 6000, opciones = {}) {
    this.escena = escena;
    this.caja = caja;
    this.d = opciones.dificultad ?? 1;
    this.velocidad = opciones.velocidad ?? 1; // multiplica la velocidad de las balas (0.75 = un 25% más lentas)
    this.cadencia = opciones.cadencia ?? 1; // < 1 = dispara menos a menudo (0.5 = la mitad de balas)
    this.duracion = duracion * (opciones.duracionExtra ?? 1);
    this.tiempo = 0;
    this.balas = [];
  }

  // Crea una bala. forma: "circulo" (radio) o "rect" (ancho, alto). vx/vy en px/s.
  bala(objeto, { forma = "circulo", radio = 5, ancho = 10, alto = 10, vx = 0, vy = 0, vida = Infinity } = {}) {
    objeto.setDepth(50);
    if (this.terminado) { objeto.destroy(); return { activa: false }; } // llegó tarde (ataque acabado)
    objeto.esBala = true;
    this.escena.alCrearBala?.(objeto); // el combate la recorta a la caja
    const b = { objeto, forma, radio, ancho, alto, vx: vx * this.velocidad, vy: vy * this.velocidad, vida, activa: true };
    this.balas.push(b);
    return b;
  }

  // Llamado por el combate. Devuelve true cuando el ataque ha terminado.
  paso(delta) {
    this.tiempo += delta;
    this.actualizar(delta);
    const c = this.caja;
    const margen = 60;
    for (const b of this.balas) {
      if (!b.activa) continue;
      b.objeto.x += (b.vx * delta) / 1000;
      b.objeto.y += (b.vy * delta) / 1000;
      b.vida -= delta;
      const o = b.objeto;
      const fuera = o.x < c.x - margen || o.x > c.x + c.ancho + margen || o.y < c.y - margen || o.y > c.y + c.alto + margen;
      if (fuera || b.vida <= 0) this.quitar(b);
    }
    this.balas = this.balas.filter((b) => b.activa);
    return this.tiempo >= this.duracion;
  }

  quitar(b) {
    b.activa = false;
    b.objeto.destroy();
  }

  // ¿Toca alguna bala un círculo (el corazón)?
  toca(cx, cy, r) {
    return this.balas.some((b) => {
      if (!b.activa || b.inofensiva) return false;
      const o = b.objeto;
      if (b.forma === "circulo") return Phaser.Math.Distance.Between(cx, cy, o.x, o.y) < b.radio + r;
      const px = Phaser.Math.Clamp(cx, o.x - b.ancho / 2, o.x + b.ancho / 2);
      const py = Phaser.Math.Clamp(cy, o.y - b.alto / 2, o.y + b.alto / 2);
      return Phaser.Math.Distance.Between(cx, cy, px, py) < r;
    });
  }

  // Sprite de un PNG del combate (ver COMBATE en config/assets.js) si está cargado; si no, null y
  // el ataque dibuja su forma provisional. Los PNG son pequeños y se agrandan con "escala" (pixel art).
  imagen(clave, x, y, { frame = 0, escala = 2, tinte = null } = {}) {
    if (!this.escena.textures.exists(clave)) return null;
    const o = this.escena.add.sprite(x, y, clave, frame).setScale(escala);
    if (tinte !== null) o.setTint(tinte);
    return o;
  }

  // Para rellenar en cada ataque.
  actualizar(delta) {}

  // Opcional: si un ataque devuelve true, él mueve el corazón ese fotograma (p. ej. atado con cadenas).
  // dir = { x, y } de Controles.direccion().
  controlaCorazon(corazon, dir, delta) { return false; }

  // Si un ataque pone this.matar = true, el corazón muere al instante.

  // Ayuda: el corazón del combate.
  get corazon() { return this.escena.corazon; }

  // Cada "ms" milisegundos llama a fn (la primera vez nada más empezar). Útil para generar balas a ritmo.
  cada(clave, ms, fn) {
    const k = `_proxima_${clave}`;
    if (this[k] === undefined) this[k] = 0;
    while (this.tiempo >= this[k]) {
      this[k] += ms / this.cadencia;
      fn();
    }
  }

  destruir() {
    this.terminado = true;
    this.balas.forEach((b) => b.activa && b.objeto.destroy());
    this.balas = [];
  }

  // Ayudas
  azar(min, max) {
    return Phaser.Math.FloatBetween(min, max);
  }
}
