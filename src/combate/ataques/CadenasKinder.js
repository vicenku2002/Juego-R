import { Ataque } from "./Ataque.js";
import { Sonido } from "../../systems/Sonido.js";

// Ataque de Kinder (la cobaya de Romi), versión gigante.
//
// 1. ATADO: salen cadenas de los laterales de la caja y atan al corazón.
//    Para soltarse hay que sacudir el corazón muy rápido, izquierda-derecha o arriba-abajo: cada cambio de lado
//    llena la barra de escape, y la barra se vacía sola si no te mueves.
//    Mientras, un Kinder gigante se asoma por detrás de la caja y acerca la boca poco a poco.
//    Si la boca llega al corazón mientras está atado: te come y mueres al instante.
// 2. LIBRE: las cadenas se rompen. Kinder se lanza varias veces hacia abajo; tocar su boca es
//    un golpe normal. Abajo del todo queda un margen donde no llega.
//
// Ajustes (todo en ms o px):
const AJUSTES = {
  tiempoBoca: 5200,       // lo que tarda la boca en llegar al corazón (se divide por la dificultad)
  porCambio: 0.075,       // barra de escape que da cada cambio de lado
  perdidaPorSegundo: 0.35,// lo que baja la barra por segundo
  margenAbajo: 30,        // hueco libre en la parte de abajo de la caja durante las embestidas
  embestidas: 3,
  avisoEmbestida: 600,
  bajadaEmbestida: 260,
  quietoEmbestida: 550,
  subidaEmbestida: 400
};

const MARRON = 0xcc813e; // mismo marrón que el PNG de Kinder
const BLANCO = 0xfdfcee;

export class CadenasKinder extends Ataque {
  constructor(e, caja, o) {
    super(e, caja, Infinity, o);
    this.fase = "atado";
    this.escape = 0;
    this.ultimoLado = 0;   // último lado en horizontal (-1 izquierda, 1 derecha)
    this.ultimoAlto = 0;   // último lado en vertical (-1 arriba, 1 abajo)
    this.extras = [];
    this.c0 = { ...caja };
    const c = this.caja;
    this.centroX = this.corazon.x;
    this.centroY = this.corazon.y;

    // Cadenas (dibujadas dentro de la caja; no hacen daño).
    this.gCadenas = e.add.graphics().setPosition(c.x + c.ancho / 2, c.y + c.alto / 2);
    this.bala(this.gCadenas, { forma: "rect", ancho: 0, alto: 0 }).inofensiva = true;
    this.largoCadena = 0;

    // Kinder gigante: la cabeza se ve por encima de la caja (detrás de ella).
    this.cabeza = this.crearCabeza(c.x + c.ancho / 2, c.y + 90).setDepth(35);
    this.extras.push(this.cabeza);
    e.tweens.add({ targets: this.cabeza, y: c.y + (this.cabeza.desfase ?? 8), duration: 900, ease: "Back.easeOut" });

    // Boca: entra en la caja desde arriba (recortada a la caja). Su borde de abajo es "this.borde".
    this.boca = e.add.container(c.x + c.ancho / 2, c.y);
    this.dibujoBoca = e.add.graphics();
    this.boca.add(this.dibujoBoca);
    this.balaBoca = this.bala(this.boca, { forma: "rect", ancho: 70, alto: 10 });
    this.balaBoca.inofensiva = true;
    this.borde = c.y - 4;

    // Barra de escape (abajo, dentro de la caja) y la explicación en el panel de texto.
    this.gEscape = e.add.graphics().setDepth(45);
    this.extras.push(this.gEscape);
    Sonido.tocar(e, "cadenas");
    this.aviso("* ¡Las cadenas te atan!\n* Sacude el corazón ← → o ↑ ↓ muy rápido para soltarte.");
  }

  crearCabeza(x, y) {
    const e = this.escena;
    if (e.textures.exists("kinder_cerrada")) {
      // PNG: abre la boca en cuanto empieza a bajar hacia el corazón.
      // Anclada por abajo (la barbilla): la boca queda justo encima de la caja y los ojos se ven.
      const cabeza = e.add.image(x, y, "kinder_cerrada").setScale(1.3).setOrigin(0.5, 1);
      cabeza.desfase = 14;
      if (e.textures.exists("kinder_abierta")) e.time.delayedCall(900, () => cabeza.active && cabeza.setTexture("kinder_abierta"));
      return cabeza;
    }
    const o = e.add.container(x, y);
    o.add(e.add.ellipse(-48, -40, 30, 22, MARRON).setStrokeStyle(2, 0x000000));   // orejas
    o.add(e.add.ellipse(48, -40, 30, 22, MARRON).setStrokeStyle(2, 0x000000));
    o.add(e.add.ellipse(0, 0, 150, 110, MARRON).setStrokeStyle(3, 0x000000));     // cabeza
    o.add(e.add.ellipse(0, 14, 70, 80, BLANCO));                                   // mancha blanca
    o.add(e.add.circle(-34, -14, 8, 0x000000));                                    // ojos
    o.add(e.add.circle(34, -14, 8, 0x000000));
    o.add(e.add.circle(-31, -17, 2.5, BLANCO));
    o.add(e.add.circle(37, -17, 2.5, BLANCO));
    o.add(e.add.ellipse(0, 10, 14, 9, 0xff9db0));                                  // nariz
    return o;
  }

  // La boca: desde arriba de la caja hasta "borde", con dientes.
  pintarBoca(abierta = 1) {
    const c = this.caja;
    const ancho = 70 + 20 * abierta;
    const arriba = c.y - 30;
    const alto = Math.max(4, this.borde - arriba);
    const g = this.dibujoBoca.clear();
    this.boca.setPosition(this.fase === "atado" ? this.centroX : this.bocaX, arriba + alto / 2);
    g.fillStyle(MARRON, 1).fillRoundedRect(-ancho / 2 - 8, -alto / 2, ancho + 16, alto, 10);
    g.fillStyle(0x3a0010, 1).fillRoundedRect(-ancho / 2, -alto / 2, ancho, alto - 4, 8);
    g.fillStyle(BLANCO, 1);
    g.fillRect(-12, alto / 2 - 18, 10, 12);   // dientes de cobaya
    g.fillRect(2, alto / 2 - 18, 10, 12);
    this.balaBoca.ancho = ancho;
    this.balaBoca.alto = alto;
  }

  pintarCadenas() {
    const c = this.caja;
    const g = this.gCadenas.clear();
    g.setPosition(c.x + c.ancho / 2, c.y + c.alto / 2);
    if (this.fase !== "atado") return;
    const hx = this.corazon.x - g.x;
    const hy = this.corazon.y - g.y;
    const izq = -c.ancho / 2;
    const der = c.ancho / 2;
    for (const [desde, alto] of [[izq, -30], [izq, 30], [der, -30], [der, 30]]) {
      const fx = desde + (hx - desde) * this.largoCadena;
      const fy = alto + (hy - alto) * this.largoCadena;
      const pasos = 10;
      for (let i = 0; i <= pasos * this.largoCadena; i++) {
        const t = i / pasos;
        const x = desde + (hx - desde) * t;
        const y = alto + (hy - alto) * t;
        // Eslabón en pixel art: borde oscuro, metal claro y hueco (alternando tumbado y de pie).
        const [w, h] = i % 2 ? [6, 10] : [10, 6];
        g.fillStyle(0x1e1e23, 1).fillRect(x - w / 2, y - h / 2, w, h);
        g.fillStyle(0xc8c8d2, 1).fillRect(x - w / 2 + 1, y - h / 2 + 1, w - 2, h - 2);
        g.fillStyle(0x1e1e23, 1).fillRect(x - w / 2 + 3, y - h / 2 + 3, w - 6, h - 6);
      }
      g.fillStyle(0x888888, 1).fillCircle(fx, fy, 3);
    }
  }

  pintarEscape() {
    const c = this.caja;
    const g = this.gEscape.clear();
    if (this.fase !== "atado") return;
    const x = c.x + 20, y = c.y + c.alto - 14, w = c.ancho - 40;
    g.fillStyle(0x000000, 1).fillRect(x - 2, y - 2, w + 4, 12);
    g.fillStyle(0x444444, 1).fillRect(x, y, w, 8);
    g.fillStyle(0x66ff66, 1).fillRect(x, y, w * this.escape, 8);
  }

  // Mientras está atado, el corazón no se mueve libre: solo se sacude.
  controlaCorazon(corazon, dir, delta) {
    if (this.fase !== "atado") return false;
    // Cada cambio de lado cuenta, en horizontal (← →) o en vertical (↑ ↓).
    const lado = Math.sign(dir.x);
    const alto = Math.sign(dir.y);
    if (lado !== 0 && lado !== this.ultimoLado) {
      if (this.ultimoLado !== 0) this.sacudida();
      this.ultimoLado = lado;
    }
    if (alto !== 0 && alto !== this.ultimoAlto) {
      if (this.ultimoAlto !== 0) this.sacudida();
      this.ultimoAlto = alto;
    }
    corazon.x = this.centroX + lado * 4;
    corazon.y = this.centroY + alto * 4;
    return true;
  }

  sacudida() {
    if (this.largoCadena < 1) return; // hasta que las cadenas no atan del todo, no cuenta
    this.escape += AJUSTES.porCambio;
    Sonido.tocar(this.escena, "cadenas", { volumen: 0.25, tono: Phaser.Math.Between(-200, 200) });
  }

  actualizar(delta) {
    const c = this.caja;
    const s = delta / 1000;
    this.largoCadena = Math.min(1, this.largoCadena + s * 2.5);

    if (this.fase === "atado") {
      this.escape = Math.max(0, this.escape - AJUSTES.perdidaPorSegundo * s);
      // La boca baja hacia el corazón poco a poco.
      const destino = this.centroY - 4; // centro fijo: la sacudida vertical no la mueve
      const total = destino - (c.y - 4);
      this.borde = Math.min(destino, this.borde + (total * delta) / (AJUSTES.tiempoBoca / this.d));
      this.pintarBoca(0.6 + 0.4 * Math.abs(Math.sin(this.tiempo / 150)));
      if (this.borde >= destino) {
        this.matar = true; // ¡ÑAM!
        Sonido.tocar(this.escena, "mordisco");
        this.fase = "comido";
      } else if (this.escape >= 1) {
        this.liberar();
      }
    } else if (this.fase === "libre") {
      this.actualizarEmbestidas(delta);
    }
    this.pintarCadenas();
    this.pintarEscape();
  }

  liberar() {
    this.fase = "libre";
    Sonido.tocar(this.escena, "cadenas_romper");
    this.escena.cameras.main.shake(120, 0.004);
    this.aviso("* ¡Libre!\n* Kinder va a lanzarse. Escóndete abajo del todo.");
    this.balaBoca.inofensiva = false;
    this.bocaX = this.boca.x;
    this.embestida = 0;
    this.t = 0;
    this.estadoEmb = "subir";
    this.bordeInicio = this.borde;
  }

  // Ciclo: subir (retirarse) -> aviso (se coloca encima del corazón) -> bajar -> quieto -> subir...
  actualizarEmbestidas(delta) {
    const c = this.caja;
    const A = AJUSTES;
    this.t += delta;
    const arriba = c.y - 6;
    const abajo = c.y + c.alto - A.margenAbajo;
    if (this.estadoEmb === "subir") {
      const k = Math.min(1, this.t / A.subidaEmbestida);
      this.borde = this.bordeInicio + (arriba - this.bordeInicio) * k;
      if (k >= 1) {
        if (this.embestida >= A.embestidas) { this.duracion = this.tiempo; return this.pintarBoca(0.3); }
        this.estadoEmb = "aviso"; this.t = 0;
      }
    } else if (this.estadoEmb === "aviso") {
      // Sigue al corazón en horizontal y asoma un poco.
      this.bocaX += (this.corazon.x - this.bocaX) * Math.min(1, delta / 120);
      this.borde = arriba + 10 + Math.sin(this.t / 40) * 3;
      if (this.t >= A.avisoEmbestida / Math.sqrt(this.d)) { this.estadoEmb = "bajar"; this.t = 0; this.bordeInicio = this.borde; }
    } else if (this.estadoEmb === "bajar") {
      const k = Math.min(1, this.t / A.bajadaEmbestida);
      this.borde = this.bordeInicio + (abajo - this.bordeInicio) * k * k;
      if (k >= 1) { this.estadoEmb = "quieto"; this.t = 0; this.escena.cameras.main.shake(100, 0.006); Sonido.tocar(this.escena, "mordisco", { volumen: 0.6 }); }
    } else if (this.estadoEmb === "quieto") {
      if (this.t >= A.quietoEmbestida) { this.estadoEmb = "subir"; this.t = 0; this.bordeInicio = this.borde; this.embestida++; }
    }
    this.pintarBoca(this.estadoEmb === "bajar" || this.estadoEmb === "quieto" ? 1 : 0.5);
  }

  aviso(texto) {
    this.escena.textoPanel?.setText(texto);
  }

  destruir() {
    super.destruir();
    this.aviso("");
    this.extras.forEach((o) => o.active && o.destroy());
  }
}
