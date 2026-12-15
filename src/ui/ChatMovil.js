import { CAPAS, PANTALLA } from "../config/constantes.js";
import { Sonido } from "../systems/Sonido.js";

// Pantalla de móvil con una conversación de chat (estilo app de mensajería genérica).
//
// Los mensajes salen de los txt de diálogos:
//   [movil_romi_discord]
//   * Mensaje del contacto            -> cada frase es una burbuja del contacto
//   * Otro mensaje
//   > Sí                              -> opciones de respuesta (se envían como burbuja propia)
//   > No
//   @forzar Sí                        -> (opcional) las demás opciones no funcionan y el cursor
//                                        vuelve solo a "Sí", cada vez más rápido
//
//   [movil_romi_discord>Sí]           -> lo que pasa después de responder "Sí" (opcional)
//   * ¡Genial!
//
// Uso: const respuesta = await new ChatMovil(escena, "Romi").conversar("movil_romi_discord");
const ANCHO = 300;
const ALTO = 440;
const ZONA_CHAT = { x: 14, y: 70, ancho: ANCHO - 28, alto: ALTO - 70 - 90 };
const FUENTE = "\"Determination Mono\", \"Courier New\", monospace";

export class ChatMovil {
  constructor(escena, contacto) {
    this.escena = escena;
    this.contacto = contacto;
    this.burbujas = [];
    this.textosOpciones = [];

    const x = (PANTALLA.ancho - ANCHO) / 2;
    this.yVisible = (PANTALLA.alto - ALTO) / 2;
    this.c = escena.add.container(x, PANTALLA.alto + 10).setScrollFactor(0).setDepth(CAPAS.ui + 10);

    const g = escena.add.graphics();
    g.fillStyle(0x111111, 1).fillRoundedRect(-8, -8, ANCHO + 16, ALTO + 16, 26);       // carcasa
    g.fillStyle(0xe8e1d6, 1).fillRect(0, 0, ANCHO, ALTO);                               // fondo del chat
    g.fillStyle(0x1f6f5c, 1).fillRect(0, 0, ANCHO, 56);                                 // cabecera
    g.fillStyle(0xd27d9c, 1).fillCircle(32, 28, 16);                                    // foto de perfil
    g.fillStyle(0x000000, 1).fillRect(0, ALTO - 90, ANCHO, 90);                         // zona de respuesta
    g.lineStyle(3, 0xffffff, 1).strokeRect(4, ALTO - 86, ANCHO - 8, 82);
    this.c.add(g);

    this.c.add(escena.add.text(56, 12, contacto, { fontFamily: FUENTE, fontSize: "18px", color: "#ffffff" }));
    this.estadoTexto = escena.add.text(56, 32, "en línea", { fontFamily: FUENTE, fontSize: "12px", color: "#cfe9e2" });
    this.c.add(this.estadoTexto);

    this.corazon = escena.add.graphics().setVisible(false);
    this.corazon.fillStyle(0xff0000, 1);
    this.corazon.fillCircle(-4, -3, 5).fillCircle(4, -3, 5).fillTriangle(-9, -1, 9, -1, 0, 9);
    this.c.add(this.corazon);
  }

  // Ejecuta la conversación con ese id del txt. Devuelve el texto de la última opción elegida.
  async conversar(id) {
    const e = this.escena;
    e.bloqueos.bloquear("movil");
    await this.animarEntrada();

    let respuesta = null;
    let actual = id;
    while (actual) {
      for (const caja of e.dialogos.obtener(actual)) {
        for (const frase of caja.frases) {
          await this.escribiendo(600 + frase.length * 25);
          this.anadirBurbuja(frase, false);
          await this.esperar(350);
        }
        if (caja.opciones.length > 0) {
          respuesta = await this.elegir(caja.opciones, caja.meta.forzar);
          this.anadirBurbuja(respuesta, true);
          await this.esperar(500);
        }
      }
      const siguiente = respuesta ? `${actual}>${respuesta}` : null;
      actual = siguiente && e.dialogos.existe(siguiente) && siguiente !== actual ? siguiente : null;
    }

    await this.esperar(1200);
    await this.animarSalida();
    e.bloqueos.desbloquear("movil");
    return respuesta;
  }

  // ---------- Burbujas ----------

  anadirBurbuja(texto, propia) {
    const e = this.escena;
    const anchoMax = ZONA_CHAT.ancho * 0.75;
    const t = e.add.text(0, 0, texto, {
      fontFamily: FUENTE, fontSize: "15px", color: "#111111", wordWrap: { width: anchoMax - 20 }
    });
    const w = t.width + 20;
    const h = t.height + 14;
    const fondo = e.add.graphics();
    fondo.fillStyle(propia ? 0xcff5b0 : 0xffffff, 1).fillRoundedRect(0, 0, w, h, 8);
    fondo.lineStyle(1, 0x000000, 0.25).strokeRoundedRect(0, 0, w, h, 8);
    t.setPosition(10, 7);
    const burbuja = e.add.container(propia ? ZONA_CHAT.x + ZONA_CHAT.ancho - w : ZONA_CHAT.x, 0, [fondo, t]);
    burbuja.alto = h;
    this.c.add(burbuja);
    this.burbujas.push(burbuja);
    Sonido.tocar(e, propia ? "mensaje_enviado" : "mensaje_recibido");
    this.recolocar();
  }

  // Apila las burbujas desde abajo; las que no caben por arriba se eliminan.
  recolocar() {
    let y = ZONA_CHAT.y + ZONA_CHAT.alto;
    for (let i = this.burbujas.length - 1; i >= 0; i--) {
      const b = this.burbujas[i];
      y -= b.alto + 8;
      if (y < ZONA_CHAT.y) {
        this.burbujas.splice(0, i + 1).forEach((x) => x.destroy());
        break;
      }
      b.y = y;
    }
  }

  async escribiendo(ms) {
    this.estadoTexto.setText("escribiendo...");
    await this.esperar(ms);
    this.estadoTexto.setText("en línea");
  }

  // ---------- Elegir respuesta ----------

  // forzar: texto de la única opción que funciona. Si se intenta otra, no pasa nada y el
  // cursor vuelve solo a la forzada; cuanto más se insiste o más se tarda, más rápido vuelve.
  elegir(opciones, forzar) {
    const e = this.escena;
    const hueco = (ANCHO - 40) / opciones.length;
    this.textosOpciones = opciones.map((o, i) => {
      const t = e.add.text(44 + i * hueco, ALTO - 58, o, { fontFamily: FUENTE, fontSize: "24px", color: "#ffffff" });
      this.c.add(t);
      return t;
    });
    const indiceForzado = forzar ? opciones.indexOf(forzar) : -1;
    this.seleccion = 0;
    this.corazon.setVisible(true);
    this.pintar();

    let intentos = 0;
    let tiempoTotal = 0;
    let tiempoFuera = 0;

    return new Promise((resolver) => {
      const actualizar = (t, delta) => {
        const ctl = e.controles;
        const n = opciones.length;
        if (ctl.consumir("izquierda") || ctl.consumir("arriba")) this.mover(-1, n);
        if (ctl.consumir("derecha") || ctl.consumir("abajo")) this.mover(1, n);
        ctl.consumir("cancelar");

        if (indiceForzado >= 0) {
          tiempoTotal += delta;
          if (this.seleccion !== indiceForzado) {
            tiempoFuera += delta;
            // Cada intento y cada segundo que pasa acortan el tiempo que el cursor aguanta fuera.
            const limite = Math.max(90, 2200 * Math.pow(0.65, intentos) - tiempoTotal * 0.08);
            if (tiempoFuera >= limite) this.volverA(indiceForzado);
          } else {
            tiempoFuera = 0;
          }
        }

        if (!ctl.consumir("confirmar")) return;
        if (indiceForzado >= 0 && this.seleccion !== indiceForzado) {
          Sonido.tocar(e, "fallo");
          intentos++;
          this.temblarCorazon();
          return; // "No" no hace nada
        }
        e.events.off(Phaser.Scenes.Events.UPDATE, actualizar);
        Sonido.tocar(e, "menu_confirmar");
        const elegido = opciones[this.seleccion];
        this.textosOpciones.forEach((x) => x.destroy());
        this.textosOpciones = [];
        this.corazon.setVisible(false);
        resolver(elegido);
      };
      e.events.on(Phaser.Scenes.Events.UPDATE, actualizar);
      e.events.once(Phaser.Scenes.Events.SHUTDOWN, () => e.events.off(Phaser.Scenes.Events.UPDATE, actualizar));
    });
  }

  mover(cambio, n) {
    this.seleccion = (this.seleccion + cambio + n) % n;
    Sonido.tocar(this.escena, "menu_mover");
    this.pintar();
  }

  volverA(indice) {
    this.seleccion = indice;
    Sonido.tocar(this.escena, "menu_mover", { tono: -500 }); // el cursor vuelve solo (más grave)
    this.pintar();
    this.temblarCorazon();
  }

  pintar() {
    this.textosOpciones.forEach((t, i) => t.setColor(i === this.seleccion ? "#ffff00" : "#ffffff"));
    const t = this.textosOpciones[this.seleccion];
    this.corazon.setPosition(t.x - 18, t.y + t.height / 2 - 2);
  }

  temblarCorazon() {
    const x = this.corazon.x;
    this.escena.tweens.add({
      targets: this.corazon, x: x + 3, duration: 40, yoyo: true, repeat: 2,
      onComplete: () => (this.corazon.x = x)
    });
  }

  // ---------- Animaciones ----------

  animarEntrada() {
    return new Promise((r) =>
      this.escena.tweens.add({ targets: this.c, y: this.yVisible, duration: 450, ease: "Back.easeOut", onComplete: r })
    );
  }

  animarSalida() {
    return new Promise((r) =>
      this.escena.tweens.add({
        targets: this.c, y: PANTALLA.alto + 10, duration: 350, ease: "Sine.easeIn",
        onComplete: () => { this.c.destroy(); r(); }
      })
    );
  }

  esperar(ms) {
    return new Promise((r) => this.escena.time.delayedCall(ms, r));
  }
}
