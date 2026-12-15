import { CAPAS, ESCALA } from "../config/constantes.js";
import { Controles } from "../systems/Controles.js";
import { Bloqueos } from "../systems/Bloqueos.js";
import { Estado } from "../systems/Estado.js";
import { CutScene } from "../systems/CutScene.js";
import { CajaDialogo } from "../ui/CajaDialogo.js";
import { ConstructorMapa } from "../world/ConstructorMapa.js";
import { Jugador } from "../entities/Jugador.js";
import { CUTSCENES } from "../cutscenes/index.js";
import { Misiones } from "../systems/Misiones.js";
import { BarraPaciencia } from "../ui/BarraPaciencia.js";
import { MenuEquipo } from "../ui/MenuEquipo.js";
import { Equipo } from "../systems/Equipo.js";
import { MusicaAmbiente } from "../systems/MusicaAmbiente.js";

// Escena genérica de exploración: recibe los datos de un mapa y monta todo lo necesario.
// Cada zona del juego es una subclase que solo indica qué mapa usar (ver EscenaCasa).
export class EscenaMapa extends Phaser.Scene {
  constructor(clave, datosMapa) {
    super(clave);
    this.datosMapa = datosMapa;
  }

  // datos (opcional): { cutscene: "id" } lanza esa cutscene al entrar en vez de la inicial (p. ej. al volver de un combate).
  create(datos = {}) {
    this.zonasOcultas = {};
    this.capaNoche = null;
    this.dialogos = this.registry.get("dialogos");
    this.estado = new Estado(this.game);
    this.controles = new Controles(this);
    this.bloqueos = new Bloqueos();
    this.solidos = this.physics.add.staticGroup();

    this.mapa = new ConstructorMapa(this, this.datosMapa).construir();
    const { limites, inicio } = this.mapa;

    this.jugador = new Jugador(this, inicio.x, inicio.y, { direccion: inicio.direccion });
    this.colisionJugador = this.physics.add.collider(this.jugador, this.solidos);
    for (const npc of Object.values(this.mapa.npcs)) this.physics.add.collider(this.jugador, npc);

    this.physics.world.setBounds(limites.x, limites.y, limites.ancho, limites.alto);
    const cam = this.cameras.main;
    cam.setBounds(limites.x, limites.y, limites.ancho, limites.alto);
    cam.startFollow(this.jugador, true, 1, 1);
    cam.setRoundPixels(true);

    this.cajaDialogo = new CajaDialogo(this);
    this.cutscene = new CutScene(this);
    this.misiones = new Misiones(this);
    this.paciencia = new BarraPaciencia(this);
    this.menuEquipo = new MenuEquipo(this);
    this.equipo = new Equipo(this.game);
    this.musicaAmbiente = new MusicaAmbiente(this, this.datosMapa.musicaAmbiente);

    this.prepararDepuracion();

    const inicial = this.datosMapa.cutsceneInicial;
    if (datos?.cutscene) {
      this.lanzarCutscene(datos.cutscene);
    } else if (inicial && !this.estado.get(`cutscene_${inicial}_vista`)) {
      this.estado.set(`cutscene_${inicial}_vista`);
      this.lanzarCutscene(inicial);
    } else {
      cam.fadeIn(400, 0, 0, 0);
    }
  }

  update(tiempo, delta) {
    const bloqueado = this.bloqueos.activo();
    this.jugador.actualizar(this.controles, bloqueado);
    if (!bloqueado) this.comprobarDisparadores();
    const zona = this.jugador.zonaDelante();
    const manteniendo = !bloqueado && this.controles.mantiene("confirmar");
    this.misiones.actualizar(delta, zona, manteniendo);
    this.paciencia.actualizar(delta, bloqueado, zona, manteniendo);
    if (this.controles.consumir("depuracion")) this.alternarDepuracion();
    // I: menú de equipo (solo si no hay nada más en marcha).
    if (this.controles.consumir("equipo") && !bloqueado) this.menuEquipo.abrir();
    // F3 (pruebas): completa la misión actual como si se hubiera hecho.
    if (this.controles.consumir("saltarMision") && !bloqueado && this.misiones.activa) this.misiones.completar();
    // F4 (pruebas): vacía la paciencia de Romi.
    if (this.controles.consumir("vaciarPaciencia") && !bloqueado && this.paciencia.activa) this.paciencia.cambiar(-1000);
  }

  // Busca el interactuable más cercano dentro de la zona delante del jugador.
  intentarInteractuar(zonaDelante) {
    const candidatos = this.mapa.interactuables.filter(
      (o) => o.activo && Phaser.Geom.Intersects.RectangleToRectangle(zonaDelante, o.zona)
    );
    if (candidatos.length === 0) return;
    const centro = { x: zonaDelante.centerX, y: zonaDelante.centerY };
    candidatos.sort((a, b) => distancia(centro, a.zona) - distancia(centro, b.zona));
    const objeto = candidatos[0];
    // El objetivo de una misión de "mantener Z" no abre diálogo: se rellena su barra.
    if (this.misiones.esObjetivoMantener(objeto)) return;
    if (this.paciencia.esPuntoRecarga(objeto)) return;
    if (this.misiones.alInteractuar(objeto)) return;
    objeto.interactuar(this.jugador);
  }

  comprobarDisparadores() {
    const pies = this.jugador.pies;
    for (const d of this.mapa.disparadores) {
      if (d.unaVez && this.estado.get(`disparador_${d.id}`)) continue;
      if (!Phaser.Geom.Intersects.RectangleToRectangle(pies, d.rect)) continue;
      if (d.unaVez) this.estado.set(`disparador_${d.id}`);
      if (d.cutscene) this.lanzarCutscene(d.cutscene);
    }
  }

  // Pasa el control a otro personaje (p. ej. el corazón). El anterior se queda quieto en el mapa.
  cambiarJugador(nuevo) {
    this.colisionJugador?.destroy();
    this.jugador.body.setVelocity(0, 0);
    this.jugador = nuevo;
    this.colisionJugador = this.physics.add.collider(nuevo, this.solidos);
    this.cameras.main.startFollow(nuevo, true, 1, 1);
  }

  // Quita el negro de una zona oculta (con fundido salvo que sea instantáneo).
  revelarZona(id, instantaneo = false) {
    const zona = this.zonasOcultas?.[id];
    if (!zona) return console.warn(`[EscenaMapa] No existe la zona oculta "${id}"`);
    delete this.zonasOcultas[id];
    if (instantaneo) return zona.destroy();
    this.tweens.add({ targets: zona, alpha: 0, duration: 600, onComplete: () => zona.destroy() });
  }

  // id de src/cutscenes/index.js, o directamente un guion (función o lista de pasos).
  lanzarCutscene(id) {
    const guion = typeof id === "string" ? CUTSCENES[id] : id;
    if (!guion) return console.warn(`[EscenaMapa] No existe la cutscene "${id}"`);
    return this.cutscene.ejecutar(guion);
  }

  // F2: muestra colisiones, zonas de interacción y disparadores.
  prepararDepuracion() {
    this.depuracion = this.add.graphics().setDepth(CAPAS.depuracion).setVisible(false);
    this.textoDepuracion = this.add
      .text(4, 4, "", { fontFamily: "monospace", fontSize: "12px", color: "#0f0", backgroundColor: "#000a" })
      .setScrollFactor(0)
      .setDepth(CAPAS.depuracion)
      .setVisible(false);
    const dibujar = () => {
      if (!this.depuracion.visible) return;
      const g = this.depuracion.clear();
      g.lineStyle(1, 0xff0000, 1);
      this.solidos.getChildren().forEach((s) => g.strokeRect(s.body.x, s.body.y, s.body.width, s.body.height));
      g.lineStyle(1, 0xffff00, 1);
      this.mapa.interactuables.forEach((o) => o.activo && g.strokeRectShape(o.zona));
      g.lineStyle(1, 0x00ffff, 1);
      this.mapa.disparadores.forEach((d) => g.strokeRectShape(d.rect));
      g.lineStyle(1, 0x00ff00, 1).strokeRectShape(this.jugador.pies);
      g.lineStyle(1, 0xff00ff, 1).strokeRectShape(this.jugador.zonaDelante());
      const j = this.jugador;
      this.textoDepuracion.setText(`plano: ${(j.x / ESCALA).toFixed(1)}, ${(j.y / ESCALA).toFixed(1)}`);
    };
    this.events.on(Phaser.Scenes.Events.POST_UPDATE, dibujar);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.events.off(Phaser.Scenes.Events.POST_UPDATE, dibujar));
  }

  alternarDepuracion() {
    const v = !this.depuracion.visible;
    this.depuracion.setVisible(v);
    this.textoDepuracion.setVisible(v);
  }
}

function distancia(p, rect) {
  return Phaser.Math.Distance.Between(p.x, p.y, rect.centerX, rect.centerY);
}
