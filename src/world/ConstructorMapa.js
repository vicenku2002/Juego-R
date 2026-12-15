import { CAPAS, ESCALA } from "../config/constantes.js";
import { ESCENARIO } from "../config/assets.js";
import { Interactuable } from "../entities/Interactuable.js";
import { Puerta } from "../entities/Puerta.js";
import { NPC } from "../entities/NPC.js";

// Convierte un objeto de datos de mapa (ver data/mapas/casa.js) en cosas dentro de la escena.
// La escena debe tener ya creado "escena.solidos" (grupo estático de colisiones).
export class ConstructorMapa {
  constructor(escena, datos) {
    this.escena = escena;
    this.datos = datos;
  }

  // Escala un rectángulo del plano al mundo.
  static escalar(r) {
    return { ...r, x: r.x * ESCALA, y: r.y * ESCALA, ancho: r.ancho * ESCALA, alto: r.alto * ESCALA };
  }

  construir() {
    const d = this.datos;
    const resultado = {
      limites: ConstructorMapa.escalar(d.limites),
      inicio: { ...d.inicio, x: d.inicio.x * ESCALA, y: d.inicio.y * ESCALA },
      interactuables: [],
      puertas: {},
      npcs: {},
      disparadores: []
    };

    this.crearSuelos(d.habitaciones || []);
    this.crearParedes(d.paredes || [], d.grosorPared || 4);
    this.crearFondos(d.fondos || []);
    this.crearBloques(d.bloques || []);
    this.crearZonasOcultas(d.zonasOcultas || []);

    for (const def of d.objetos || []) {
      resultado.interactuables.push(new Interactuable(this.escena, this.escalarObjeto(def)));
    }
    for (const def of d.puertas || []) {
      const puerta = new Puerta(this.escena, this.escalarObjeto(def));
      resultado.puertas[def.id] = puerta;
      resultado.interactuables.push(puerta);
    }
    for (const def of d.npcs || []) {
      const npc = new NPC(this.escena, { ...def, x: def.x * ESCALA, y: def.y * ESCALA });
      resultado.npcs[def.id] = npc;
      resultado.interactuables.push(npc);
    }
    for (const def of d.disparadores || []) {
      const r = ConstructorMapa.escalar(def);
      resultado.disparadores.push({ ...def, rect: new Phaser.Geom.Rectangle(r.x, r.y, r.ancho, r.alto) });
    }
    return resultado;
  }

  escalarObjeto(def) {
    const r = ConstructorMapa.escalar(def);
    if (def.margen !== undefined) r.margen = def.margen * ESCALA;
    if (def.recoger?.visible) r.recoger = { ...def.recoger, visible: { ...ConstructorMapa.escalar(def.recoger.visible) } };
    return r;
  }

  crearSuelos(habitaciones) {
    const g = this.escena.add.graphics().setDepth(CAPAS.suelo);
    for (const h of habitaciones) {
      const r = ConstructorMapa.escalar(h);
      g.fillStyle(h.color, 1).fillRect(r.x, r.y, r.ancho, r.alto);
      // Baldosas para notar el movimiento
      g.lineStyle(1, 0x000000, 0.12);
      for (let x = r.x; x <= r.x + r.ancho; x += 32) g.lineBetween(x, r.y, x, r.y + r.alto);
      for (let y = r.y; y <= r.y + r.alto; y += 32) g.lineBetween(r.x, y, r.x + r.ancho, y);
      if (h.nombre) {
        this.escena.add
          .text(r.x + r.ancho / 2, r.y + r.alto / 2, h.nombre, {
            fontFamily: "monospace",
            fontSize: "14px",
            color: "#ffffff"
          })
          .setOrigin(0.5)
          .setAlpha(0.25)
          .setDepth(CAPAS.etiquetas);
      }
    }
  }

  crearParedes(paredes, grosor) {
    const g = this.escena.add.graphics();
    const m = grosor / 2;
    for (const [x1, y1, x2, y2] of paredes) {
      const x = (Math.min(x1, x2) - m) * ESCALA;
      const y = (Math.min(y1, y2) - m) * ESCALA;
      const ancho = (Math.abs(x2 - x1) + grosor) * ESCALA;
      const alto = (Math.abs(y2 - y1) + grosor) * ESCALA;
      this.anadirSolido(x, y, ancho, alto);
      g.fillStyle(ESCENARIO.pared, 1).fillRect(x, y, ancho, alto);
      g.lineStyle(2, ESCENARIO.paredBorde, 1).strokeRect(x, y, ancho, alto);
    }
    // Las paredes se dibujan por encima del suelo pero por debajo de objetos y personajes.
    g.setDepth(CAPAS.etiquetas + 1);
  }

  // Imágenes pintadas de habitaciones enteras. Tapan el suelo y las paredes provisionales,
  // pero quedan por debajo de bloques, objetos y personajes.
  crearFondos(fondos) {
    for (const f of fondos) {
      if (!this.escena.textures.exists(f.clave)) continue;
      this.escena.add
        .image(f.x * ESCALA, f.y * ESCALA, f.clave)
        .setOrigin(0, 0)
        .setScale(ESCALA)
        // profundidad (opcional, en píxeles del plano): para que el fondo tape lo que queda detrás de una
        // pared alta (p. ej. la pared de la cocina tapa un poco la ducha). Sin ella, va por debajo de todo.
        .setDepth(f.profundidad !== undefined ? f.profundidad * ESCALA : CAPAS.etiquetas + 1.5);
    }
  }

  crearBloques(bloques) {
    for (const b of bloques) {
      const r = ConstructorMapa.escalar(b);
      this.anadirSolido(r.x, r.y, r.ancho, r.alto);
      this.escena.add
        .rectangle(r.x, r.y, r.ancho, r.alto, ESCENARIO.bloqueado)
        .setOrigin(0, 0)
        .setDepth(CAPAS.etiquetas + 2);
      if (b.nombre) {
        this.escena.add
          .text(r.x + r.ancho / 2, r.y + r.alto / 2, b.nombre, { fontFamily: "monospace", fontSize: "16px", color: "#444" })
          .setOrigin(0.5)
          .setDepth(CAPAS.etiquetas + 3);
      }
    }
  }

  // Zonas tapadas en negro hasta que algo las revele (escena.revelarZona(id)).
  crearZonasOcultas(zonas) {
    this.escena.zonasOcultas = {};
    for (const z of zonas) {
      const g = this.escena.add.graphics().setDepth(CAPAS.oscuridad);
      g.fillStyle(0x000000, 1);
      for (const [x, y, ancho, alto] of z.rects) g.fillRect(x * ESCALA, y * ESCALA, ancho * ESCALA, alto * ESCALA);
      this.escena.zonasOcultas[z.id] = g;
    }
  }

  anadirSolido(x, y, ancho, alto) {
    const zona = this.escena.add.zone(x + ancho / 2, y + alto / 2, ancho, alto);
    this.escena.physics.add.existing(zona, true);
    this.escena.solidos.add(zona);
  }
}
