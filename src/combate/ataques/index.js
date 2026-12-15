import { Ataque } from "./Ataque.js";
import { CadenasKinder } from "./CadenasKinder.js";

// Ataques de Romi (estudiante de diseño a la que le encanta dibujar, y dueña de la cobaya Kinder).
// Cada uno es una clase; ATAQUES los registra por id para usarlos desde data/enemigos.
// Con dificultad > 1 (Romi furiosa) hay más balas, más rápidas y patrones extra.

export const COLORES = [0xff5c5c, 0xffb84d, 0xfff35c, 0x5cff8a, 0x5cc8ff, 0xb35cff, 0xff5cd6];

// 1. Lluvia de tinta: gotas que caen desde arriba.
//    Furiosa: al tocar el fondo, las gotas grandes salpican en gotitas hacia los lados.
class Tinta extends Ataque {
  constructor(e, caja, o) { super(e, caja, 6000, o); }
  actualizar() {
    const c = this.caja;
    this.cada("gota", 170 / this.d, () => {
      const x = this.azar(c.x + 6, c.x + c.ancho - 6);
      const grande = this.d > 1 && Math.random() < 0.3;
      const r = grande ? 7 : 5;
      const o = this.escena.add.circle(x, c.y + 4, r, grande ? 0x1a2a99 : 0x3a5cff).setStrokeStyle(1, 0xffffff);
      const b = this.bala(o, { radio: r, vy: this.azar(110, 170) * Math.sqrt(this.d) });
      b.salpica = grande;
    });
    for (const b of this.balas) {
      if (!b.salpica || !b.activa || b.objeto.y < c.y + c.alto - 6) continue;
      b.salpica = false;
      const { x, y } = b.objeto;
      this.quitar(b);
      for (const vx of [-1, 1]) {
        const g = this.escena.add.circle(x, y - 4, 3, 0x3a5cff);
        this.bala(g, { radio: 3, vx: vx * 120, vy: -110, vida: 900 }).gravedad = 260;
      }
    }
    for (const b of this.balas) if (b.gravedad) b.vy += (b.gravedad * this.ultimoDelta) / 1000;
  }
  paso(delta) { this.ultimoDelta = delta; return super.paso(delta); }
}

// 2. Lápices lanzados desde los lados.
//    Furiosa: cada cierto tiempo sale un lápiz apuntando al corazón.
class Lapices extends Ataque {
  constructor(e, caja, o) { super(e, caja, 6500, o); this.lado = 1; }
  lapiz(x, y, vx, vy) {
    const o = this.escena.add.container(x, y);
    const cuerpo = this.escena.add.rectangle(0, 0, 30, 6, 0xffcc33).setStrokeStyle(1, 0x000000);
    const punta = this.escena.add.triangle(19, 0, 0, -3, 0, 3, 6, 0, 0x333333);
    o.add([cuerpo, punta]);
    o.rotation = Math.atan2(vy, vx);
    const horizontal = Math.abs(Math.cos(o.rotation)) > 0.7;
    this.bala(o, { forma: horizontal ? "rect" : "circulo", ancho: 36, alto: 6, radio: 6, vx, vy });
  }
  actualizar() {
    const c = this.caja;
    this.cada("lapiz", 380 / this.d, () => {
      this.lado *= -1;
      const y = this.azar(c.y + 8, c.y + c.alto - 8);
      const x = this.lado > 0 ? c.x - 20 : c.x + c.ancho + 20;
      this.lapiz(x, y, this.lado * this.azar(170, 230) * Math.sqrt(this.d), 0);
    });
    if (this.d > 1) {
      this.cada("apuntado", 1100, () => {
        if (this.tiempo < 500) return;
        const x = Math.random() < 0.5 ? c.x - 10 : c.x + c.ancho + 10;
        const y = c.y + this.azar(0, c.alto);
        const a = Math.atan2(this.corazon.y - y, this.corazon.x - x);
        this.lapiz(x, y, Math.cos(a) * 200, Math.sin(a) * 200);
      });
    }
  }
}

// 3. Pinceladas: primero un aviso tenue y luego una franja de pintura que barre la caja.
//    Furiosa: salen de dos en dos (una vertical y otra horizontal) y más seguidas.
class Pinceladas extends Ataque {
  constructor(e, caja, o) { super(e, caja, 7000, o); this.avisos = []; }
  trazo(vertical) {
    const c = this.caja;
    const color = Phaser.Utils.Array.GetRandom(COLORES);
    const grosor = 18;
    const espera = 550 / Math.sqrt(this.d);
    const pos = vertical ? this.azar(c.x + grosor, c.x + c.ancho - grosor) : this.azar(c.y + grosor, c.y + c.alto - grosor);
    const aviso = vertical
      ? this.escena.add.rectangle(pos, c.y + c.alto / 2, grosor, c.alto, color, 0.25)
      : this.escena.add.rectangle(c.x + c.ancho / 2, pos, c.ancho, grosor, color, 0.25);
    aviso.setDepth(49);
    aviso.esBala = true; // se recorta a la caja como las balas (pero no hace daño)
    this.escena.alCrearBala?.(aviso);
    this.avisos.push(aviso);
    this.escena.time.delayedCall(espera, () => {
      aviso.destroy();
      if (this.terminado) return;
      const v = 650 * Math.sqrt(this.d);
      if (vertical) this.bala(this.escena.add.rectangle(pos, c.y - 40, grosor, 80, color), { forma: "rect", ancho: grosor, alto: 80, vy: v });
      else this.bala(this.escena.add.rectangle(c.x - 40, pos, 80, grosor, color), { forma: "rect", ancho: 80, alto: grosor, vx: v });
    });
  }
  actualizar() {
    this.cada("trazo", 950 / this.d, () => {
      if (this.d > 1) { this.trazo(true); this.trazo(false); }
      else this.trazo(Math.random() < 0.4);
    });
  }
  destruir() {
    super.destruir();
    this.avisos.forEach((a) => a.active && a.destroy());
  }
}

// 4. Mini Kinders: cobayas marrones y blancas que cruzan la caja dando saltitos.
export function dibujarCobaya(escena, x, y, lado, escala = 1) {
  const o = escena.add.container(x, y);
  o.add(escena.add.ellipse(0, 0, 22, 14, 0x8b5a2b).setStrokeStyle(1, 0x000000));
  o.add(escena.add.ellipse(-3 * lado, 1, 10, 8, 0xffffff));
  o.add(escena.add.circle(8 * lado, -2, 1.5, 0x000000));
  o.setScale(escala);
  return o;
}

class Cobayas extends Ataque {
  constructor(e, caja, o) { super(e, caja, 7000, o); }
  actualizar(delta) {
    const c = this.caja;
    this.cada("cobaya", 600 / this.d, () => {
      const lado = Math.random() < 0.5 ? 1 : -1;
      const y = this.azar(c.y + 12, c.y + c.alto - 12);
      const o = dibujarCobaya(this.escena, lado > 0 ? c.x - 14 : c.x + c.ancho + 14, y, lado);
      const b = this.bala(o, { forma: "rect", ancho: 20, alto: 12, vx: lado * this.azar(90, 140) * this.d });
      b.baseY = y;
      b.fase = Math.random() * Math.PI * 2;
    });
    for (const b of this.balas) {
      if (b.baseY === undefined) continue;
      b.fase += delta / 90;
      b.objeto.y = b.baseY - Math.abs(Math.sin(b.fase)) * 8;
    }
  }
}

// 5. Paleta de colores: un pincel encima de la caja dispara gotas de colores en abanico giratorio.
//    Furiosa: dos pinceles (arriba a los lados) cruzando sus abanicos.
class Paleta extends Ataque {
  constructor(e, caja, o) {
    super(e, caja, 6500, o);
    this.angulo = 0;
  }
  actualizar(delta) {
    const c = this.caja;
    this.angulo += (delta / 700) * Math.sqrt(this.d);
    const origenes = this.d > 1
      ? [{ x: c.x + 10, y: c.y + 6, fase: 0 }, { x: c.x + c.ancho - 10, y: c.y + 6, fase: Math.PI }]
      : [{ x: c.x + c.ancho / 2, y: c.y + 6, fase: 0 }];
    this.cada("chorro", 140, () => {
      for (const og of origenes) {
        const centro = this.d > 1 ? Math.atan2(c.alto, (c.x + c.ancho / 2 - og.x) * 1.2) : Math.PI / 2;
        const a = centro + Math.sin(this.angulo + og.fase) * 1.1;
        const o = this.escena.add.circle(og.x, og.y, 4, Phaser.Utils.Array.GetRandom(COLORES));
        const v = 150 * Math.sqrt(this.d);
        this.bala(o, { radio: 4, vx: Math.cos(a) * v, vy: Math.sin(a) * v });
      }
    });
  }
}

// Base para los ataques finales: mezcla varios ataques mientras la caja se encoge.
class Mezcla extends Ataque {
  constructor(e, caja, o, { duracion, clases, cambios, encoger }) {
    super(e, caja, duracion, o);
    this.partes = clases.map((C) => new C(e, caja, o));
    this.partes.forEach((p) => (p.duracion = Infinity));
    this.cambios = cambios; // ms en que se activa cada parte
    this.encoger = encoger; // tamaño final (0.65 = 65%)
    this.inicial = { ...caja };
  }
  paso(delta) {
    this.tiempo += delta;
    const f = 1 - (1 - this.encoger) * Math.min(1, this.tiempo / (this.duracion * 0.75));
    const i = this.inicial;
    const c = this.caja;
    c.ancho = i.ancho * f;
    c.alto = i.alto * f;
    c.x = i.x + (i.ancho - c.ancho) / 2;
    c.y = i.y + (i.alto - c.alto) / 2;
    this.partes.forEach((p, n) => { if (this.tiempo >= this.cambios[n]) p.paso(delta); });
    return this.tiempo >= this.duracion;
  }
  toca(cx, cy, r) { return this.partes.some((p) => p.toca(cx, cy, r)); }
  destruir() { this.terminado = true; this.partes.forEach((p) => p.destruir()); }
}

// FINAL (perdón). Obra maestra: tinta, lápices y paleta mientras la caja se encoge al 75%.
class ObraMaestra extends Mezcla {
  constructor(e, caja, o) {
    super(e, caja, o, { duracion: 10000, clases: [Tinta, Lapices, Paleta], cambios: [0, 3500, 7000], encoger: 0.75 });
  }
}

// FINAL (pelea). Furia creativa: tinta, pinceladas, lápices y cobayas sumándose poco a poco
// mientras la caja se encoge al 75%.
class FuriaCreativa extends Mezcla {
  constructor(e, caja, o) {
    super(e, caja, o, { duracion: 11000, clases: [Tinta, Pinceladas, Lapices, Cobayas], cambios: [0, 3000, 6000, 8500], encoger: 0.75 });
  }
}

export const ATAQUES = {
  tinta: Tinta,
  lapices: Lapices,
  pinceladas: Pinceladas,
  cobayas: Cobayas,
  paleta: Paleta,
  cadenasKinder: CadenasKinder,
  obraMaestra: ObraMaestra,
  furiaCreativa: FuriaCreativa
};
