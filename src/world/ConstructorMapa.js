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
    this.crearRecortesMuebles(d.objetos || [], d.fondos || []);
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

  // Los muebles vienen pintados en el fondo, que va por debajo de los personajes. Para que un personaje
  // que pasa por DETRÁS de un mueble quede tapado, se pone encima una copia del mueble (sacada del fondo),
  // ordenada por su borde inferior (igual que los personajes, que se ordenan por los pies).
  // Solo para objetos ocultos y sólidos (los que están pintados en el fondo y no se pueden atravesar).
  //   recorteArriba (px del plano, en el objeto): cuánto sobresale el dibujo por encima del collider
  //                 (p. ej. el respaldo de la silla gamer).
  //   suelo [x, y, ancho, alto] (px del plano, en el fondo): un trozo de suelo limpio. Con él, el recorte
  //                 quita los píxeles de suelo y se queda solo con el mueble (para no tapar al jugador con suelo).
  crearRecortesMuebles(objetos, fondos) {
    for (const o of objetos) {
      if (!o.oculto || o.solido === false) continue;
      const f = [...fondos].reverse().find((f) => {
        if (!this.escena.textures.exists(f.clave)) return false;
        const img = this.escena.textures.get(f.clave).getSourceImage();
        const cx = o.x + o.ancho / 2, cy = o.y + o.alto / 2;
        return cx >= f.x && cx < f.x + img.width && cy >= f.y && cy < f.y + img.height;
      });
      if (!f) continue;
      const clave = this.texturaRecorte(o, f);
      const arriba = o.recorteArriba ?? 0;
      this.escena.add
        .image(o.x * ESCALA, (o.y - arriba) * ESCALA, clave)
        .setOrigin(0, 0)
        .setScale(ESCALA)
        .setDepth((o.y + o.alto) * ESCALA - 1);
    }
  }

  // Crea (una vez) la textura del recorte de un mueble a partir de su fondo.
  texturaRecorte(o, f) {
    const clave = `recorte_${o.id}`;
    const texturas = this.escena.textures;
    if (texturas.exists(clave)) return clave;
    const arriba = o.recorteArriba ?? 0;
    const ancho = o.ancho, alto = o.alto + arriba;
    const lienzo = texturas.createCanvas(clave, ancho, alto);
    const ctx = lienzo.getContext();
    ctx.drawImage(texturas.get(f.clave).getSourceImage(), o.x - f.x, o.y - arriba - f.y, ancho, alto, 0, 0, ancho, alto);
    if (f.suelo) {
      const datos = ctx.getImageData(0, 0, ancho, alto);
      const mascara = ConstructorMapa.mascaraMueble(datos, this.paletaSuelo(f), arriba);
      for (let i = 0; i < mascara.length; i++) if (!mascara[i]) datos.data[i * 4 + 3] = 0;
      ctx.putImageData(datos, 0, 0);
    }
    lienzo.refresh();
    return clave;
  }

  // Colores del trozo de suelo limpio de un fondo (se calcula una vez por fondo).
  paletaSuelo(f) {
    this.paletas ??= {};
    if (this.paletas[f.clave]) return this.paletas[f.clave];
    const [sx, sy, sw, sh] = f.suelo;
    const lienzo = document.createElement("canvas");
    lienzo.width = sw; lienzo.height = sh;
    const ctx = lienzo.getContext("2d");
    ctx.drawImage(this.escena.textures.get(f.clave).getSourceImage(), sx - f.x, sy - f.y, sw, sh, 0, 0, sw, sh);
    const d = ctx.getImageData(0, 0, sw, sh).data;
    const colores = new Map();
    for (let i = 0; i < d.length; i += 4) colores.set((d[i] << 16) | (d[i + 1] << 8) | d[i + 2], [d[i], d[i + 1], d[i + 2]]);
    return (this.paletas[f.clave] = [...colores.values()]);
  }

  // Qué píxeles son mueble: los que no son suelo dentro del collider, más los que no son suelo
  // de la parte de arriba que estén pegados a ellos (así no se cuela, p. ej., la pared de detrás).
  static mascaraMueble(datos, paleta, arriba) {
    const { width: w, height: h, data } = datos;
    const esSuelo = (i) => paleta.some((c) =>
      Math.abs(data[i * 4] - c[0]) + Math.abs(data[i * 4 + 1] - c[1]) + Math.abs(data[i * 4 + 2] - c[2]) < 24);
    const mascara = new Uint8Array(w * h);
    const pila = [];
    for (let y = arriba; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!esSuelo(i)) { mascara[i] = 1; pila.push(i); }
    }
    while (pila.length) {
      const i = pila.pop(), x = i % w, y = (i / w) | 0;
      for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const j = ny * w + nx;
        if (!mascara[j] && !esSuelo(j)) { mascara[j] = 1; pila.push(j); }
      }
    }
    return mascara;
  }

  crearBloques(bloques) {
    for (const b of bloques) {
      const r = ConstructorMapa.escalar(b);
      this.anadirSolido(r.x, r.y, r.ancho, r.alto);
      this.escena.add
        .rectangle(r.x, r.y, r.ancho, r.alto, ESCENARIO.bloqueado)
        .setOrigin(0, 0)
        .setDepth(CAPAS.etiquetas + 2);
      // "nombre" es solo para leer el mapa: ya no se pinta (se veía en el juego, p. ej. "hab alejandro").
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
