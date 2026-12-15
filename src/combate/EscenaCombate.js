import { CAPAS, DIALOGO, PANTALLA } from "../config/constantes.js";
import { Controles } from "../systems/Controles.js";
import { Bloqueos } from "../systems/Bloqueos.js";
import { CajaDialogo } from "../ui/CajaDialogo.js";
import { Bocadillo } from "../ui/Bocadillo.js";
import { ENEMIGOS } from "../data/enemigos/index.js";
import { ATAQUES } from "./ataques/index.js";
import { Equipo } from "../systems/Equipo.js";
import { OBJETOS } from "../data/objetos.js";
import { Sonido } from "../systems/Sonido.js";

// Escena de combate por turnos (sistema propio inspirado en los RPG de este estilo).
//
// Turno del jugador: menú con ATACAR, ACTUAR, OBJETO, PIEDAD y DEFENDER.
// Turno del enemigo: dice algo en un bocadillo y lanza un ataque; el corazón esquiva dentro de una caja.
// Dos formas de ganar, según el enemigo (campo "modo" en src/data/enemigos/):
//  - "piedad": los actos suben la piedad; al 100% hace su ataque final y, si lo aguantas, ganas.
//  - "pelea":  hay que bajarle la vida con ATACAR. Al quedarle poca, hace su ataque final una vez.
//
// Uso: this.scene.start("Combate", { enemigo: "romi" })   (enemigos en src/data/enemigos/)

const BOTONES = [
  { id: "atacar", texto: "ATACAR" },
  { id: "actuar", texto: "ACTUAR" },
  { id: "objeto", texto: "OBJETO" },
  { id: "piedad", texto: "PIEDAD" },
  { id: "defender", texto: "DEFENDER" }
];
const VIDA_MAX = 30; // vida de Vicenku en los combates
const CAJA = { x: 220, y: 95, ancho: 200, alto: 140 };
const VELOCIDAD_CORAZON = 150;
const RADIO_CORAZON = 4;
const INVULNERABLE_MS = 1000;
const FUENTE = DIALOGO.fuente;

export class EscenaCombate extends Phaser.Scene {
  constructor() {
    super("Combate");
  }

  create(datos) {
    this.datos = datos || {};
    this.enemigo = ENEMIGOS[this.datos.enemigo || "romi"];
    this.dialogos = this.registry.get("dialogos");
    this.controles = new Controles(this);
    this.bloqueos = new Bloqueos();
    this.cajaDialogo = new CajaDialogo(this);
    this.equipo = new Equipo(this.game); // bonos de ataque y defensa del equipo

    this.vida = VIDA_MAX;
    this.piedad = 0;
    this.actoActual = 0;
    this.pelea = this.enemigo.modo === "pelea";
    this.vidaEnemigo = this.enemigo.vida ?? 0;
    this.finalHecho = false;
    this.ronda = 0;
    this.defendiendo = false;
    this.modo = "nada";
    this.seleccion = 0;

    this.crearEscenario();
    this.crearInterfaz();
    this.cameras.main.fadeIn(500, 0, 0, 0);
    this.empezar();
  }

  // ---------- Montaje ----------

  crearEscenario() {
    const g = this.add.graphics();
    g.fillStyle(0x140b24, 1).fillRect(0, 0, PANTALLA.ancho, 276);
    g.lineStyle(1, 0x3a2360, 0.6);
    for (let x = 0; x <= PANTALLA.ancho; x += 40) g.lineBetween(x, 0, x, 276);
    for (let y = 0; y <= 276; y += 40) g.lineBetween(0, y, PANTALLA.ancho, y);

    this.spriteJugador = this.add.sprite(100, 220, "jugador", 2 * 4).setOrigin(0.5, 1).setScale(2);
    this.spriteEnemigo = this.add.sprite(540, 220, this.enemigo.textura, 1 * 4).setOrigin(0.5, 1).setScale(2);
    this.tweens.add({ targets: this.spriteJugador, y: 216, duration: 700, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    this.tweens.add({ targets: this.spriteEnemigo, y: 215, duration: 550, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
  }

  crearInterfaz() {
    const estilo = { fontFamily: FUENTE, color: "#ffffff" };

    // Vida del jugador
    this.add.text(30, 244, "VICENKU", { ...estilo, fontSize: "16px" });
    this.barraVida = this.add.graphics();
    this.textoVida = this.add.text(200, 244, "", { ...estilo, fontSize: "16px" });

    // Piedad del enemigo
    this.add.text(470, 242, this.pelea ? this.enemigo.nombre.toUpperCase() : "PIEDAD",
      { ...estilo, fontSize: "14px", color: this.pelea ? "#ff6666" : "#ffff66" });
    this.barraPiedad = this.add.graphics();

    // Botones
    this.botones = BOTONES.map((b, i) => {
      const x = 22 + i * 122;
      const marco = this.add.rectangle(x, 282, 110, 26, 0x000000).setOrigin(0, 0).setStrokeStyle(2, 0xff9933);
      const texto = this.add.text(x + 55, 295, b.texto, { ...estilo, fontSize: "15px", color: "#ff9933" }).setOrigin(0.5);
      return { ...b, marco, texto };
    });

    // Panel de texto / submenús
    // Mismo sitio y tamaño que la CajaDialogo, para que al abrirse la tape justo encima.
    const m = DIALOGO.margen;
    this.add.rectangle(m, PANTALLA.alto - DIALOGO.alto - m / 2, PANTALLA.ancho - m * 2, DIALOGO.alto, 0x000000)
      .setOrigin(0, 0).setStrokeStyle(4, 0xffffff);
    this.textoPanel = this.add.text(m + 28, PANTALLA.alto - DIALOGO.alto - m / 2 + 22, "", { ...estilo, fontSize: `${DIALOGO.tamanoFuente}px`, wordWrap: { width: PANTALLA.ancho - m * 2 - 56 } });
    this.opcionesPanel = [];

    // Corazón del menú
    this.corazonMenu = this.add.sprite(0, 0, "corazon", 0).setScale(1.1).setDepth(CAPAS.ui);

    // Caja de esquivar y corazón de combate
    this.caja = { ...CAJA };
    this.graficoCaja = this.add.graphics().setDepth(40).setVisible(false);
    this.corazon = this.add.sprite(0, 0, "corazon", 0).setDepth(60).setVisible(false);

    // Cámara recortada a la caja: solo dibuja las balas y el corazón, así nada se sale de la caja.
    this.camaraCaja = this.cameras.add(CAJA.x, CAJA.y, CAJA.ancho, CAJA.alto).setScroll(CAJA.x, CAJA.y).setVisible(false);
    this.cameras.main.ignore(this.corazon);

    // Barra de ataque (ATACAR)
    this.graficoAtaque = this.add.graphics().setDepth(45).setVisible(false);

    this.pintarVida();
    this.pintarPiedad();
  }

  pintarVida() {
    const g = this.barraVida.clear();
    g.fillStyle(0x661111, 1).fillRect(110, 248, 80, 14);
    g.fillStyle(0xffdd00, 1).fillRect(110, 248, (80 * Phaser.Math.Clamp(this.vida, 0, VIDA_MAX)) / VIDA_MAX, 14);
    this.textoVida.setText(`${Math.max(0, this.vida)} / ${VIDA_MAX}`);
  }

  pintarPiedad() {
    const g = this.barraPiedad.clear();
    if (this.pelea) {
      const v = Phaser.Math.Clamp(this.vidaEnemigo / this.enemigo.vida, 0, 1);
      g.fillStyle(0x550000, 1).fillRect(470, 260, 140, 10);
      g.fillStyle(0x33ff33, 1).fillRect(470, 260, 140 * v, 10);
      g.lineStyle(1, 0xffffff, 1).strokeRect(470, 260, 140, 10);
      return;
    }
    g.fillStyle(0x553300, 1).fillRect(470, 260, 140, 10);
    g.fillStyle(0xffff00, 1).fillRect(470, 260, (140 * this.piedad) / 100, 10);
    g.lineStyle(1, 0xffffff, 1).strokeRect(470, 260, 140, 10);
  }

  // ---------- Flujo ----------

  async empezar() {
    await this.esperar(600);
    await this.texto(this.enemigo.dialogos.inicio);
    this.turnoJugador();
  }

  async turnoJugador() {
    this.textoAmbiente();
    const boton = await this.elegirBoton();
    const resultado = await this.accion(boton);
    if (resultado === "repetir") return this.turnoJugador();
    if (resultado === "fin") return;
    await this.turnoEnemigo(resultado);
  }

  // Devuelve "repetir" (no gasta turno), o el id del bocadillo especial del enemigo (o null).
  async accion(boton) {
    const d = this.enemigo.dialogos;
    if (boton === "atacar") {
      const precision = await this.barraDeAtaque();
      if (!this.pelea) {
        await this.texto(d.atacar);
        return null;
      }
      if (this.vidaEnemigo <= 0) { await this.victoria(); return "fin"; }
      return null;
    }
    if (boton === "actuar") {
      const acto = this.enemigo.actos[Math.min(this.actoActual, this.enemigo.actos.length - 1)];
      const elegido = await this.elegirSubmenu(["Revisar", `* ${acto.nombre}`]);
      if (elegido === null) return "repetir";
      if (elegido === 0) {
        await this.texto(d.revisar);
        return null;
      }
      await this.texto(acto.dialogo);
      this.actoActual = Math.min(this.actoActual + 1, this.enemigo.actos.length);
      const sube = acto.piedad ?? this.enemigo.piedadPorActo;
      if (sube > 0) await this.subirPiedad(sube);
      return acto.reaccion;
    }
    if (boton === "objeto") {
      const lista = this.equipo.consumibles;
      if (lista.length === 0) {
        await this.elegirSubmenu([], "* No tienes objetos.");
        return "repetir";
      }
      const elegido = await this.elegirSubmenu(lista.map((id) => OBJETOS[id].nombre));
      if (elegido === null) return "repetir";
      await this.usarConsumible(elegido);
      return null;
    }
    if (boton === "piedad") {
      const elegido = await this.elegirSubmenu(["Perdonar"], null, this.piedad >= 100 ? "#ffff00" : null);
      if (elegido === null) return "repetir";
      if (this.piedad >= 100 && !this.pelea) { await this.victoria(); return "fin"; }
      await this.texto(d.piedadNo);
      return null;
    }
    if (boton === "defender") {
      this.defendiendo = true;
      Sonido.tocar(this, "defender");
      this.textoPanel.setText("* Vicenku se protege.");
      await this.esperar(700);
      return null;
    }
    return "repetir";
  }

  async turnoEnemigo(reaccion) {
    this.textoPanel.setText("");
    const d = this.enemigo.dialogos;
    const final = this.pelea
      ? !this.finalHecho && this.vidaEnemigo <= this.enemigo.vida * (this.enemigo.umbralFinal ?? 0.3)
      : this.piedad >= 100;
    if (final) this.finalHecho = true;

    if (reaccion) await this.bocadillo(this.dialogos.obtener(reaccion));
    else {
      const cajas = this.dialogos.obtener(d.turno);
      await this.bocadillo([cajas[this.ronda % cajas.length]]);
    }
    if (final) await this.bocadillo(this.dialogos.obtener(d.finalAviso));

    const ataque = final ? this.enemigo.ataqueFinal : this.enemigo.ataques[this.ronda % this.enemigo.ataques.length];
    const sobrevive = await this.esquivar(ataque);
    this.defendiendo = false;
    if (!final) this.ronda++;
    if (!sobrevive) return this.derrota();
    if (final && !this.pelea) return this.victoria();
    this.turnoJugador();
  }

  // Gasta el consumible elegido y cura. Su texto está en [usar_<id>] (dialogos/equipo.txt).
  async usarConsumible(indice) {
    const id = this.equipo.gastar(indice);
    Sonido.tocar(this, "curar");
    const antes = this.vida;
    this.vida = Math.min(VIDA_MAX, this.vida + (OBJETOS[id].cura || 0));
    this.pintarVida();
    const curado = this.vida - antes;
    const extra = { frases: [this.vida >= VIDA_MAX ? "¡Vida al máximo!" : `Recupera ${curado} de vida.`], opciones: [], meta: {} };
    this.textoPanel.setText("");
    await this.cajaDialogo.mostrar([...this.dialogos.obtener(`usar_${id}`), extra]);
  }

  async subirPiedad(cantidad) {
    Sonido.tocar(this, "piedad");
    const destino = Math.min(100, this.piedad + cantidad);
    await new Promise((r) =>
      this.tweens.addCounter({
        from: this.piedad, to: destino, duration: 500,
        onUpdate: (t) => { this.piedad = t.getValue(); this.pintarPiedad(); },
        onComplete: r
      })
    );
    this.piedad = destino;
    this.pintarPiedad();
  }

  // ---------- Menú ----------

  textoAmbiente() {
    const cajas = this.dialogos.obtener(this.enemigo.dialogos.ambiente);
    const caja = Phaser.Utils.Array.GetRandom(cajas);
    this.textoPanel.setText("* " + caja.frases.join(" "));
  }

  elegirBoton() {
    this.modo = "botones";
    this.corazonMenu.setVisible(true);
    this.pintarBotones();
    return new Promise((r) => (this.resolverMenu = r));
  }

  pintarBotones() {
    this.botones.forEach((b, i) => {
      const activo = i === this.seleccion && this.modo === "botones";
      b.texto.setColor(activo ? "#ffff00" : "#ff9933");
      b.marco.setStrokeStyle(2, activo ? 0xffff00 : 0xff9933);
    });
    const b = this.botones[this.seleccion];
    if (this.modo === "botones") this.corazonMenu.setPosition(b.marco.x + 12, b.marco.y + 13);
  }

  // Muestra opciones en el panel. Devuelve el índice elegido o null si se cancela (X).
  elegirSubmenu(opciones, mensaje = null, colorPrimera = null) {
    this.modo = "submenu";
    this.subSeleccion = 0;
    this.subOpciones = opciones;
    this.textoPanel.setText(mensaje || "");
    this.opcionesPanel.forEach((t) => t.destroy());
    // Dos columnas; una sola si algún nombre es largo (p. ej. "Monster Mango Loco").
    const cols = opciones.some((o) => o.length > 14) ? 1 : 2;
    this.opcionesPanel = opciones.map((o, i) =>
      this.add.text(90 + (i % cols) * 260, 336 + Math.floor(i / cols) * (cols === 1 ? 30 : 36), o, {
        fontFamily: FUENTE, fontSize: `${DIALOGO.tamanoFuente}px`,
        color: i === 0 && colorPrimera ? colorPrimera : "#ffffff"
      })
    );
    this.corazonMenu.setVisible(opciones.length > 0);
    this.pintarSubmenu();
    return new Promise((r) => (this.resolverSub = r));
  }

  pintarSubmenu() {
    const t = this.opcionesPanel[this.subSeleccion];
    if (t) this.corazonMenu.setPosition(t.x - 20, t.y + t.height / 2);
  }

  cerrarSubmenu(valor) {
    this.opcionesPanel.forEach((t) => t.destroy());
    this.opcionesPanel = [];
    this.modo = "nada";
    this.corazonMenu.setVisible(false);
    this.pintarBotones();
    this.resolverSub(valor);
  }

  // ---------- Atacar: barra de puntería ----------

  barraDeAtaque() {
    this.modo = "ataque";
    this.textoPanel.setText("");
    this.corazonMenu.setVisible(false);
    this.cursorAtaque = 0;
    this.graficoAtaque.setVisible(true);
    return new Promise((r) => (this.resolverAtaque = r));
  }

  pintarBarraAtaque() {
    const g = this.graficoAtaque.clear();
    const x = 60, y = 360, w = 520, h = 70;
    g.lineStyle(3, 0xffffff, 1).strokeRect(x, y, w, h);
    g.fillStyle(0x224422, 1).fillRect(x + w * 0.45, y + 2, w * 0.1, h - 4);
    g.fillStyle(0xffffff, 1).fillRect(x + w * this.cursorAtaque - 3, y - 4, 6, h + 8);
  }

  async golpe(precision) {
    this.modo = "nada";
    this.graficoAtaque.setVisible(false);
    // Daño: 0 si el enemigo es de piedad; si no, según lo cerca del centro que hayas parado la barra.
    const maximo = this.enemigo.danioJugador ?? 0;
    const danio = precision < 0.05 ? 0 : Math.round(maximo * (0.35 + 0.65 * precision) * this.equipo.multiplicadorAtaque);
    // Efecto de corte y "0" de daño: Vicenku no quiere hacerle daño.
    Sonido.tocar(this, "ataque");
    const corte = this.add.rectangle(this.spriteEnemigo.x, this.spriteEnemigo.y - 60, 6, 80, 0xffffff).setAngle(30).setDepth(70);
    await new Promise((r) => this.tweens.add({ targets: corte, alpha: 0, scaleY: 1.4, duration: 300, onComplete: r }));
    corte.destroy();
    Sonido.tocar(this, danio > 0 ? "golpe_enemigo" : maximo > 0 ? "fallo" : "golpe_enemigo", { volumen: danio > 0 || maximo > 0 ? 1 : 0.4 });
    if (danio > 0) {
      this.vidaEnemigo = Math.max(0, this.vidaEnemigo - danio);
      this.pintarPiedad();
      this.tweens.add({ targets: this.spriteEnemigo, x: this.spriteEnemigo.x + 6, duration: 50, yoyo: true, repeat: 3 });
    }
    const texto = maximo > 0 && danio === 0 ? "FALLO" : String(danio);
    const cero = this.add.text(this.spriteEnemigo.x, this.spriteEnemigo.y - 130, texto, {
      fontFamily: FUENTE, fontSize: "32px", color: danio > 0 ? "#ff4444" : "#cccccc", stroke: "#000000", strokeThickness: 4
    }).setOrigin(0.5).setDepth(70);
    await new Promise((r) => this.tweens.add({ targets: cero, y: cero.y - 30, alpha: 0, duration: 900, onComplete: r }));
    cero.destroy();
    this.resolverAtaque(precision);
  }

  // ---------- Fase de esquivar ----------

  // ataque: id de ATAQUES o { id, dificultad, duracionExtra }.
  esquivar(ataque) {
    const def = typeof ataque === "string" ? { id: ataque } : ataque;
    this.modo = "esquivar";
    this.caja = { ...CAJA };
    this.corazonMenu.setVisible(false);
    this.graficoCaja.setVisible(true);
    this.camaraCaja.setVisible(true);
    this.corazon.setVisible(true).setAlpha(1).setPosition(CAJA.x + CAJA.ancho / 2, CAJA.y + CAJA.alto / 2);
    this.invulnerable = 0;
    const Clase = ATAQUES[def.id];
    this.ataque = new Clase(this, this.caja, def);
    return new Promise((r) => (this.resolverEsquivar = r));
  }

  // Llamado por Ataque.bala(): la bala solo se ve a través de la cámara de la caja.
  alCrearBala(objeto) {
    this.cameras.main.ignore(objeto);
  }

  pintarCaja() {
    const c = this.caja;
    this.camaraCaja.setViewport(c.x, c.y, c.ancho, c.alto).setScroll(c.x, c.y);
    // Todo lo que no sea bala ni corazón lo dibuja solo la cámara principal.
    for (const o of this.children.list) {
      if (!o.esBala && o !== this.corazon && !(o.cameraFilter & this.camaraCaja.id)) this.camaraCaja.ignore(o);
    }
    this.graficoCaja.clear().fillStyle(0x000000, 1).fillRect(c.x, c.y, c.ancho, c.alto)
      .lineStyle(4, 0xffffff, 1).strokeRect(c.x - 2, c.y - 2, c.ancho + 4, c.alto + 4);
  }

  actualizarEsquivar(delta) {
    const dir = this.controles.direccion();
    const c = this.caja;
    const m = 8;
    if (!this.ataque.controlaCorazon(this.corazon, dir, delta)) {
      this.corazon.x = Phaser.Math.Clamp(this.corazon.x + (dir.x * VELOCIDAD_CORAZON * delta) / 1000, c.x + m, c.x + c.ancho - m);
      this.corazon.y = Phaser.Math.Clamp(this.corazon.y + (dir.y * VELOCIDAD_CORAZON * delta) / 1000, c.y + m, c.y + c.alto - m);
    }
    this.pintarCaja();

    const terminado = this.ataque.paso(delta);
    // Algunos ataques matan al instante (p. ej. que Kinder te coma).
    if (this.ataque.matar && this.vida > 0) {
      this.vida = 0;
      this.pintarVida();
      this.cameras.main.flash(300, 255, 0, 0);
    }
    this.invulnerable = Math.max(0, this.invulnerable - delta);
    if (this.invulnerable <= 0 && this.ataque.toca(this.corazon.x, this.corazon.y, RADIO_CORAZON)) this.recibirGolpe();
    this.corazon.setAlpha(this.invulnerable > 0 ? (Math.floor(this.invulnerable / 80) % 2 ? 0.3 : 1) : 1);

    if (this.vida <= 0 || terminado) {
      this.ataque.destruir();
      this.modo = "nada";
      this.graficoCaja.setVisible(false);
      this.camaraCaja.setVisible(false);
      this.corazon.setVisible(false);
      this.resolverEsquivar(this.vida > 0);
    }
  }

  recibirGolpe() {
    const base = this.defendiendo ? Math.ceil(this.enemigo.danio / 2) : this.enemigo.danio;
    const danio = this.equipo.reducirDanio(base);
    this.vida -= danio;
    Sonido.tocar(this, "golpe_recibido");
    this.invulnerable = INVULNERABLE_MS;
    this.cameras.main.shake(150, 0.006);
    this.pintarVida();
  }

  // ---------- Final del combate ----------

  async victoria() {
    this.modo = "nada";
    Sonido.tocar(this, "victoria");
    this.textoPanel.setText("");
    this.tweens.killTweensOf(this.spriteEnemigo);
    await this.texto(this.enemigo.dialogos.victoria);
    this.cameras.main.fadeOut(1200, 0, 0, 0);
    await this.esperar(1300);
    const g = this.enemigo.alGanar;
    if (g.textoFinal) {
      this.children.list.slice().forEach((o) => o.setVisible?.(false));
      this.cameras.main.fadeIn(10, 0, 0, 0);
      const t = this.add.text(PANTALLA.ancho / 2, PANTALLA.alto / 2, g.textoFinal, {
        fontFamily: FUENTE, fontSize: "40px", color: "#ffffff" }).setOrigin(0.5).setAlpha(0);
      await new Promise((r) => this.tweens.add({ targets: t, alpha: 1, duration: 800, hold: 2200, yoyo: true, onComplete: r }));
    }
    this.scene.start(g.escena, g.datos);
  }

  async derrota() {
    this.modo = "nada";
    Sonido.tocar(this, "derrota");
    this.cameras.main.fadeOut(800, 0, 0, 0);
    await this.esperar(900);
    this.children.list.slice().forEach((o) => o !== this.cajaDialogo.contenedor && o.setVisible && o.setVisible(false));
    this.cameras.main.fadeIn(500, 0, 0, 0);
    this.add.text(PANTALLA.ancho / 2, 120, "VICENKU NO PUEDE MÁS", {
      fontFamily: FUENTE, fontSize: "34px", color: "#ffffff"
    }).setOrigin(0.5);
    await this.texto(this.enemigo.dialogos.derrota);
    this.opcionesPanel = [];
    const opciones = ["Reintentar", "Volver al menú"];
    this.opcionesFin = opciones.map((o, i) =>
      this.add.text(PANTALLA.ancho / 2 - 90, 220 + i * 44, o, { fontFamily: FUENTE, fontSize: "26px", color: "#ffffff" })
    );
    this.corazonMenu.setVisible(true);
    this.seleccionFin = 0;
    this.modo = "derrota";
    this.pintarFin();
  }

  pintarFin() {
    this.opcionesFin.forEach((t, i) => t.setColor(i === this.seleccionFin ? "#ffff00" : "#ffffff"));
    const t = this.opcionesFin[this.seleccionFin];
    this.corazonMenu.setPosition(t.x - 20, t.y + t.height / 2);
  }

  // ---------- Bucle ----------

  update(tiempo, delta) {
    const c = this.controles;
    switch (this.modo) {
      case "botones": {
        if (c.consumir("izquierda")) { this.seleccion = (this.seleccion + BOTONES.length - 1) % BOTONES.length; Sonido.tocar(this, "menu_mover"); }
        if (c.consumir("derecha")) { this.seleccion = (this.seleccion + 1) % BOTONES.length; Sonido.tocar(this, "menu_mover"); }
        this.pintarBotones();
        if (c.consumir("confirmar")) {
          Sonido.tocar(this, "menu_confirmar");
          this.modo = "nada";
          this.corazonMenu.setVisible(false);
          this.pintarBotones();
          this.resolverMenu(BOTONES[this.seleccion].id);
        }
        break;
      }
      case "submenu": {
        const n = this.subOpciones.length;
        if (n > 0) {
          const antes = this.subSeleccion;
          if (c.consumir("izquierda") || c.consumir("arriba")) this.subSeleccion = (this.subSeleccion + n - 1) % n;
          if (c.consumir("derecha") || c.consumir("abajo")) this.subSeleccion = (this.subSeleccion + 1) % n;
          if (antes !== this.subSeleccion) Sonido.tocar(this, "menu_mover");
          this.pintarSubmenu();
        }
        if (c.consumir("cancelar")) { Sonido.tocar(this, "menu_cancelar"); return this.cerrarSubmenu(null); }
        if (c.consumir("confirmar")) { Sonido.tocar(this, "menu_confirmar"); return this.cerrarSubmenu(n > 0 ? this.subSeleccion : null); }
        break;
      }
      case "ataque": {
        this.cursorAtaque += delta / 1300;
        this.pintarBarraAtaque();
        if (c.consumir("confirmar") || this.cursorAtaque >= 1) this.golpe(1 - Math.abs(this.cursorAtaque - 0.5) * 2);
        break;
      }
      case "esquivar":
        this.actualizarEsquivar(delta);
        break;
      case "derrota": {
        if (c.consumir("arriba") || c.consumir("abajo")) { this.seleccionFin = 1 - this.seleccionFin; this.pintarFin(); Sonido.tocar(this, "menu_mover"); }
        if (c.consumir("confirmar")) {
          Sonido.tocar(this, "menu_confirmar");
          this.modo = "nada";
          if (this.seleccionFin === 0) this.scene.restart(this.datos);
          else this.scene.start("Menu");
        }
        break;
      }
    }
  }

  // ---------- Ayudas ----------

  texto(id) {
    this.textoPanel.setText("");
    return this.cajaDialogo.mostrar(this.dialogos.obtener(id));
  }

  bocadillo(cajas) {
    return new Bocadillo(this, this.spriteEnemigo, cajas, { esperarConfirmar: true, alturaExtra: 10 }).mostrar();
  }

  esperar(ms) {
    return new Promise((r) => this.time.delayedCall(ms, r));
  }
}
