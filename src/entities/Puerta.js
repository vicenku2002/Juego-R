import { Sonido } from "../systems/Sonido.js";
import { CAPAS } from "../config/constantes.js";
import { Interactuable } from "./Interactuable.js";

// Puerta entre habitaciones o hacia fuera.
//  - cerrada: true  -> bloquea el paso y al interactuar muestra su diálogo ("Está cerrada").
//  - cerrada: false -> es un hueco por el que se pasa; no se puede interactuar.
//  - sePuedeAbrir: true -> su diálogo debe terminar con opciones ("> Abrir" / "> Dejarla");
//                         si se elige la primera, la puerta se abre.
//  - revela: "id"         -> al abrirse descubre esa zona oculta (lo que estaba en negro).
// Una puerta abierta se recuerda en el Estado de la partida.
// Más adelante, "destino" permitirá cambiar de mapa al cruzarla.
export class Puerta extends Interactuable {
  constructor(escena, def) {
    super(escena, {
      textura: "puerta",
      dialogo: "puerta_cerrada",
      ...def,
      solido: def.cerrada !== false
    });
    this.cerrada = def.cerrada !== false;
    this.activo = this.cerrada;
    this.actualizarVisual();
    if (this.cerrada && escena.estado.get(this.claveEstado)) this.abrir(true);
  }

  get claveEstado() {
    return `puerta_${this.id}_abierta`;
  }

  async interactuar(jugador) {
    if (!this.cerrada) return;
    const { cutscene } = this.configActual();
    if (cutscene) return this.escena.lanzarCutscene(cutscene);
    const id = this.dialogoActual();
    this.veces++;
    const respuesta = await this.escena.cajaDialogo.mostrar(this.escena.dialogos.obtener(id));
    if (this.def.sePuedeAbrir && respuesta && respuesta.indice === 0) this.abrir();
  }

  crearVisual() {
    const d = this.def;
    const g = this.escena.add.graphics();
    g.setDepth(d.y + d.alto);
    return g;
  }

  actualizarVisual() {
    const d = this.def;
    const g = this.visual;
    g.clear();
    // oculto: la puerta ya está pintada en el fondo de la habitación.
    if (d.oculto) return;
    if (this.cerrada) {
      // Puerta de madera estilo pixel art: contorno oscuro, cara clara arriba/izquierda y cuarterones.
      const vertical = d.alto > d.ancho;
      g.setDepth(d.y + d.alto);
      g.fillStyle(0x221a24, 1).fillRect(d.x - 2, d.y - 2, d.ancho + 4, d.alto + 4);
      g.fillStyle(0x96623c, 1).fillRect(d.x, d.y, d.ancho, d.alto);
      g.fillStyle(0xb8845a, 1);
      if (vertical) g.fillRect(d.x, d.y, 3, d.alto);
      else g.fillRect(d.x, d.y, d.ancho, 3);
      g.fillStyle(0x6e4428, 1);
      if (vertical) {
        g.fillRect(d.x + 3, d.y + d.alto * 0.12, d.ancho - 6, 2).fillRect(d.x + 3, d.y + d.alto * 0.48, d.ancho - 6, 2).fillRect(d.x + 3, d.y + d.alto * 0.86, d.ancho - 6, 2);
      } else {
        g.fillRect(d.x + d.ancho * 0.12, d.y + 3, 2, d.alto - 6).fillRect(d.x + d.ancho * 0.48, d.y + 3, 2, d.alto - 6).fillRect(d.x + d.ancho * 0.86, d.y + 3, 2, d.alto - 6);
      }
      // pomo
      g.fillStyle(0xe8c25a, 1);
      if (vertical) g.fillRect(d.x + d.ancho / 2 - 2, d.y + d.alto * 0.6, 4, 4);
      else g.fillRect(d.x + d.ancho * 0.75, d.y + d.alto / 2 - 2, 4, 4);
    } else {
      // Umbral: marca discreta en el suelo (por encima de los fondos pintados).
      g.setDepth(CAPAS.etiquetas + 1.6);
      g.fillStyle(0x5a4632, 0.25).fillRect(d.x, d.y, d.ancho, d.alto);
    }
  }

  // instantaneo: sin fundido (al cargar una partida en la que ya estaba abierta).
  abrir(instantaneo = false) {
    if (!instantaneo) Sonido.tocar(this.escena, "puerta_abrir");
    this.cerrada = false;
    this.activo = false;
    this.hacerSolido(false);
    this.actualizarVisual();
    this.escena.estado.set(this.claveEstado, true);
    if (this.def.revela && this.escena.zonasOcultas?.[this.def.revela]) {
      this.escena.revelarZona(this.def.revela, instantaneo);
    }
  }

  cerrar() {
    Sonido.tocar(this.escena, "puerta_cerrar");
    this.cerrada = true;
    this.activo = true;
    this.hacerSolido(true);
    this.actualizarVisual();
    this.escena.estado.set(this.claveEstado, false);
  }
}
