import { Sonido } from "./Sonido.js";
import { CAPAS, DIALOGO, ESCALA, PANTALLA } from "../config/constantes.js";
import { Bocadillo } from "../ui/Bocadillo.js";
import { ChatMovil } from "../ui/ChatMovil.js";

// Secuencias guionizadas: congelan al jugador, mueven personajes, mueven la cámara,
// muestran diálogos y bocadillos. Al terminar todo vuelve a la normalidad.
//
// IMPORTANTE: las coordenadas que reciben las acciones están en unidades del PLANO
// (las mismas que en data/mapas), no del mundo.
//
// Dos formas de escribir una cutscene (ver src/cutscenes/):
//
// 1) Como función (máxima libertad):
//    async (c) => {
//      await c.andar("sebas", [[250, 200], [330, 252]]);
//      await c.bocadillo("sebas", "sebas_eh");
//      await Promise.all([c.andar("sebas", [[300, 250]]), c.camara(300, 250)]); // a la vez
//    }
//
// 2) Como lista de pasos (fácil de generar o guardar en datos):
//    [
//      { accion: "andar", actor: "sebas", puntos: [[250, 200]] },
//      { accion: "dialogo", id: "sebas_hola" },
//      { paralelo: [ {...}, {...} ] }
//    ]
export class CutScene {
  constructor(escena) {
    this.escena = escena;
    this.activa = false;
  }

  // Ejecuta un guion (función o lista de pasos). Devuelve una promesa.
  // Si ya hay otra en marcha, espera a que termine (se ponen en cola).
  ejecutar(guion) {
    this.cola = (this.cola || Promise.resolve()).then(() => this.ejecutarAhora(guion));
    return this.cola;
  }

  async ejecutarAhora(guion) {
    this.activa = true;
    this.escena.bloqueos.bloquear("cutscene");
    const jugador = this.escena.jugador;
    jugador.body.setVelocity(0, 0);
    jugador.mirar(jugador.direccion);
    try {
      if (typeof guion === "function") await guion(this);
      else await this.pasos(guion);
    } catch (e) {
      console.error("[CutScene] Error en el guion:", e);
    } finally {
      this.restaurarCamara();
      this.escena.bloqueos.desbloquear("cutscene");
      this.activa = false;
    }
  }

  // ---------- Formato de lista de pasos ----------

  async pasos(lista) {
    for (const paso of lista) await this.paso(paso);
  }

  paso(p) {
    if (p.paralelo) return Promise.all(p.paralelo.map((q) => (Array.isArray(q) ? this.pasos(q) : this.paso(q))));
    switch (p.accion) {
      case "esperar": return this.esperar(p.ms);
      case "dialogo": return this.dialogo(p.id);
      case "bocadillo": return this.bocadillo(p.actor, p.id, p);
      case "andar": return this.andar(p.actor, p.puntos, p.velocidad);
      case "mirar": return this.mirar(p.actor, p.direccion ?? p.hacia);
      case "camara": return this.camara(p.x, p.y, p.duracion);
      case "camaraA": return this.camaraA(p.actor, p.duracion);
      case "seguir": return this.seguir(p.actor);
      case "devolverCamara": return this.devolverCamara(p.duracion);
      case "zoom": return this.zoom(p.valor, p.duracion);
      case "temblor": return this.temblor(p.duracion, p.intensidad);
      case "fundido": return this.fundido(p.aNegro, p.duracion);
      case "bandera": return this.bandera(p.clave, p.valor);
      case "aparecer": return this.aparecer(p.actor, p.visible ?? true);
      case "tumbar": return this.tumbar(p.actor, p.tumbado ?? true);
      case "movil": return this.movil(p.contacto, p.id);
      case "mision": return this.mision(p.id);
      case "paciencia": return this.paciencia(p.activa ?? true, p.cambio);
      case "resaltarPaciencia": return this.resaltarPaciencia();
      case "colocar": return this.colocar(p.actor, p.x, p.y, p.direccion);
      case "noche": return this.noche(p.activa ?? true);
      case "profundidad": return this.profundidad(p.actor, p.extra);
      case "sentar": return this.sentar(p.actor, p.sentado ?? true);
      case "pose": return this.pose(p.actor, p.nombre ?? null);
      case "textoPantalla": return this.textoPantalla(p.texto, p.duracion, p.volver ?? true);
      case "colisiones": return this.colisiones(p.actor, p.activas ?? true);
      case "cambiarEscena": return this.cambiarEscena(p.escena, p.datos);
      case "sonido": return this.sonido(p.id);
      default:
        console.warn(`[CutScene] Acción desconocida: ${p.accion}`);
        return Promise.resolve();
    }
  }

  // ---------- Acciones ----------

  // "jugador" o el id de un NPC del mapa. También acepta el propio objeto.
  actor(ref) {
    if (typeof ref !== "string") return ref;
    if (ref === "jugador") return this.escena.jugador;
    const npc = this.escena.mapa.npcs[ref];
    if (!npc) throw new Error(`No existe el actor "${ref}"`);
    return npc;
  }

  esperar(ms = 500) {
    return new Promise((r) => this.escena.time.delayedCall(ms, r));
  }

  dialogo(id) {
    return this.escena.cajaDialogo.mostrar(this.escena.dialogos.obtener(id));
  }

  bocadillo(actor, id, opciones = {}) {
    const cajas = this.escena.dialogos.obtener(id);
    return new Bocadillo(this.escena, this.actor(actor), cajas, opciones).mostrar();
  }

  // Recorre una lista de puntos [[x, y], ...] (unidades del plano), sin chocar con nada.
  async andar(actor, puntos, velocidad) {
    const a = this.actor(actor);
    for (const [x, y] of puntos) await a.andarHasta(x * ESCALA, y * ESCALA, velocidad);
  }

  // El actor anda solo por la ruta, pero el jugador puede resistirse manteniendo la dirección
  // contraria: cuanto más resiste, más lento va y más tiembla. Si aguanta "tiempoResistencia" ms
  // seguidos (sin soltar), el actor se para.
  // Devuelve { resultado: "llego" | "resistio", indice } (indice = punto de la ruta al que iba).
  andarForzado(actor, puntos, { velocidad = 80, tiempoResistencia = 2500 } = {}) {
    const a = this.actor(actor);
    const e = this.escena;
    const U = Phaser.Scenes.Events.UPDATE;
    return new Promise((resolver) => {
      let i = 0;
      let resistencia = 0;
      a.guiado = true;
      const terminar = (resultado) => {
        a.guiado = false;
        e.events.off(U, paso);
        a.setOrigin(0.5, 1);
        a.anims.timeScale = 1;
        a.mirar(a.direccion);
        resolver({ resultado, indice: i });
      };
      const paso = (t, delta) => {
        const tx = puntos[i][0] * ESCALA;
        const ty = puntos[i][1] * ESCALA;
        const dx = tx - a.x;
        const dy = ty - a.y;
        const dist = Math.hypot(dx, dy) || 1;
        const vx = dx / dist;
        const vy = dy / dist;

        const inp = e.controles.direccion();
        const largo = Math.hypot(inp.x, inp.y);
        const contra = largo > 0 && (inp.x * vx + inp.y * vy) / largo < -0.3;
        resistencia = contra ? resistencia + delta : Math.max(0, resistencia - delta * 0.6);
        const fuerza = 1 - resistencia / tiempoResistencia; // 1 = anda normal, 0 = parado

        // Temblor al resistirse
        const temblor = contra ? (1 - fuerza) * 0.12 : 0;
        a.setOrigin(0.5 + (Math.random() - 0.5) * temblor, 1);
        if (resistencia >= tiempoResistencia) return terminar("resistio");

        const avance = (velocidad * Math.max(0.04, fuerza) * delta) / 1000;
        if (dist <= avance) {
          a.setPosition(tx, ty);
          i++;
          if (i >= puntos.length) {
            a.body.reset(a.x, a.y);
            return terminar("llego");
          }
        } else {
          a.setPosition(a.x + vx * avance, a.y + vy * avance);
        }
        a.body.reset(a.x, a.y);
        const dir = Math.abs(vx) > Math.abs(vy) ? (vx < 0 ? "izquierda" : "derecha") : vy < 0 ? "arriba" : "abajo";
        a.mirar(dir, true);
        a.anims.timeScale = Math.max(0.15, fuerza);
      };
      e.events.on(U, paso);
      e.events.once(Phaser.Scenes.Events.SHUTDOWN, () => e.events.off(U, paso));
    });
  }

  // Hace temblar a un actor (sin moverlo de sitio).
  temblar(actor, duracion = 600, fuerza = 0.08) {
    const a = this.actor(actor);
    return new Promise((r) => {
      const ev = this.escena.time.addEvent({
        delay: 30, repeat: Math.floor(duracion / 30),
        callback: () => a.setOrigin(0.5 + (Math.random() - 0.5) * fuerza, 1)
      });
      this.escena.time.delayedCall(duracion + 40, () => { ev.remove(); a.setOrigin(0.5, 1); r(); });
    });
  }

  // Cambia el diálogo de la charla de ambiente de un NPC (ver NPC "ambiente").
  charla(actor, dialogo) {
    const a = this.actor(actor);
    if (a.ambiente) a.ambiente.dialogo = dialogo;
    return Promise.resolve();
  }

  // Anima cualquier objeto con un tween y espera a que termine.
  animar(objeto, propiedades) {
    return new Promise((r) => this.escena.tweens.add({ targets: objeto, ...propiedades, onComplete: r }));
  }

  // Dirección ("arriba", "abajo", "izquierda", "derecha") u otro actor al que mirar.
  mirar(actor, direccionOActor) {
    const a = this.actor(actor);
    if (["arriba", "abajo", "izquierda", "derecha"].includes(direccionOActor)) a.mirar(direccionOActor);
    else a.mirarHacia(this.actor(direccionOActor));
    return Promise.resolve();
  }

  aparecer(actor, visible = true) {
    const a = this.actor(actor);
    a.setVisible(visible);
    a.body.enable = visible;
    return Promise.resolve();
  }

  // Desplaza la cámara hasta un punto del plano.
  camara(x, y, duracion = 800) {
    const cam = this.escena.cameras.main;
    cam.stopFollow();
    return new Promise((r) => {
      cam.pan(x * ESCALA, y * ESCALA, duracion, "Sine.easeInOut", true, (c, progreso) => {
        if (progreso === 1) r();
      });
    });
  }

  // Desplaza la cámara hasta un actor (sin seguirlo después).
  camaraA(actor, duracion = 800) {
    const a = this.actor(actor);
    return this.camara(a.x / ESCALA, (a.y - a.displayHeight / 2) / ESCALA, duracion);
  }

  // La cámara pasa a seguir a otro actor.
  seguir(actor) {
    this.escena.cameras.main.startFollow(this.actor(actor), true, 0.15, 0.15);
    return Promise.resolve();
  }

  // Vuelve suavemente al jugador y lo sigue otra vez.
  async devolverCamara(duracion = 600) {
    await this.camaraA("jugador", duracion);
    this.restaurarCamara();
  }

  restaurarCamara() {
    this.escena.cameras.main.startFollow(this.escena.jugador, true, 1, 1);
  }

  zoom(valor = 1, duracion = 600) {
    return new Promise((r) => {
      this.escena.cameras.main.zoomTo(valor, duracion, "Sine.easeInOut", true, (c, progreso) => {
        if (progreso === 1) r();
      });
    });
  }

  temblor(duracion = 300, intensidad = 0.01) {
    return new Promise((r) => {
      const cam = this.escena.cameras.main;
      cam.shake(duracion, intensidad, true);
      this.escena.time.delayedCall(duracion, r);
    });
  }

  fundido(aNegro = true, duracion = 500) {
    const cam = this.escena.cameras.main;
    return new Promise((r) => {
      const evento = aNegro ? "camerafadeoutcomplete" : "camerafadeincomplete";
      cam.once(evento, r);
      if (aNegro) cam.fadeOut(duracion, 0, 0, 0);
      else cam.fadeIn(duracion, 0, 0, 0);
    });
  }

  // Abre el móvil con una conversación de chat. Devuelve la respuesta elegida (texto).
  movil(contacto, id) {
    return new ChatMovil(this.escena, contacto).conversar(id);
  }

  // Tumba (o levanta) a un personaje: lo gira 90 grados y lo dibuja por encima de la cama.
  // Tumbado no choca con nada; al levantarse sigue sin chocar hasta llamar a colisiones(actor, true),
  // para poder sacarlo primero de encima del mueble.
  tumbar(actor, tumbado = true) {
    const a = this.actor(actor);
    a.levantarse?.();
    a.setAngle(tumbado ? -90 : 0);
    a.profundidadExtra = tumbado ? 200 : 0;
    if (tumbado) a.body.enable = false;
    return Promise.resolve();
  }

  // Activa una misión (ver data/misiones.js).
  mision(id) {
    this.escena.misiones.activar(id);
    return Promise.resolve();
  }

  // Muestra/oculta la barra de paciencia de Romi y opcionalmente la cambia (+/-).
  paciencia(activa = true, cambio = 0) {
    if (activa) this.escena.paciencia.activar();
    else this.escena.paciencia.desactivar();
    if (cambio) this.escena.paciencia.cambiar(cambio);
    return Promise.resolve();
  }

  // Coloca a un actor directamente en un punto del plano (sin andar).
  colocar(actor, x, y, direccion) {
    const a = this.actor(actor);
    a.setPosition(x * ESCALA, y * ESCALA);
    a.body.reset(x * ESCALA, y * ESCALA);
    if (direccion) a.mirar(direccion);
    return Promise.resolve();
  }

  // Tiñe la pantalla de azul oscuro (de noche) o la quita.
  noche(activa = true) {
    const e = this.escena;
    if (activa && !e.capaNoche) {
      e.capaNoche = e.add
        .rectangle(0, 0, PANTALLA.ancho, PANTALLA.alto, 0x0b1040, 0.45)
        .setOrigin(0, 0).setScrollFactor(0).setDepth(CAPAS.oscuridad + 1);
    } else if (!activa && e.capaNoche) {
      e.capaNoche.destroy();
      e.capaNoche = null;
    }
    e.estado.set("es_de_noche", activa);
    return Promise.resolve();
  }

  // Hace parpadear la barra de paciencia (para tutoriales).
  resaltarPaciencia() {
    return this.escena.paciencia.resaltar();
  }

  // Dibuja a un actor por encima de lo que tenga cerca (p. ej. sentado en una silla).
  // Sienta a un actor en su silla (pose "<clave>_sentado" y por encima de la silla) o lo levanta.
  sentar(actor, sentado = true) {
    const a = this.actor(actor);
    a.sentar(sentado);
    a.profundidadExtra = sentado ? 40 : 0;
    return Promise.resolve();
  }

  // Pone a un actor una pose de un frame ("<clave>_<nombre>", ver POSES) o se la quita (nombre null).
  pose(actor, nombre = null) {
    const a = this.actor(actor);
    if (nombre) a.ponerPose(nombre);
    else a.quitarPose();
    return Promise.resolve();
  }

  profundidad(actor, extra = 0) {
    this.actor(actor).profundidadExtra = extra;
    return Promise.resolve();
  }

  // Pantalla en negro con un texto centrado (saltos de tiempo, capítulos...).
  // volver = false deja la pantalla en negro (para preparar la escena y luego c.fundido(false)).
  async textoPantalla(texto, duracion = 2000, volver = true) {
    await this.fundido(true, 600);
    const t = this.escena.add
      .text(PANTALLA.ancho / 2, PANTALLA.alto / 2, texto, {
        fontFamily: DIALOGO.fuente, fontSize: "28px", color: "#ffffff", align: "center"
      })
      .setOrigin(0.5).setScrollFactor(0).setDepth(CAPAS.ui + 50).setAlpha(0);
    await new Promise((r) => this.escena.tweens.add({ targets: t, alpha: 1, duration: 500, onComplete: r }));
    await this.esperar(duracion);
    await new Promise((r) => this.escena.tweens.add({ targets: t, alpha: 0, duration: 500, onComplete: r }));
    t.destroy();
    if (volver) await this.fundido(false, 600);
  }

  colisiones(actor, activas = true) {
    this.actor(actor).body.enable = activas;
    return Promise.resolve();
  }

  // Toca un efecto de sonido (ids en config/sonidos.js). No espera a que termine.
  sonido(id, opciones) {
    Sonido.tocar(this.escena, id, opciones);
    return Promise.resolve();
  }

  // Pasa a otra escena (otra fase, mapa o el menú). La cutscene termina aquí.
  cambiarEscena(clave, datos = {}) {  // {} por defecto: Phaser reutiliza datos antiguos si no se pasan
    this.escena.bloqueos.desbloquear("cutscene");
    this.activa = false;
    this.escena.scene.start(clave, datos);
    return new Promise(() => {}); // no continúa: la escena actual se cierra
  }

  bandera(clave, valor = true) {
    this.escena.estado.set(clave, valor);
    return Promise.resolve();
  }
}
