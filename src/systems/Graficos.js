import { OBJETOS, PERSONAJES, FONDOS, COMBATE, INTERFAZ, POSES } from "../config/assets.js";

// Todo lo relacionado con texturas: carga de PNG y creación de placeholders.
// El resto del código solo pide "la textura X" y no sabe si es un PNG o un dibujo provisional.

export const DIRECCIONES = ["abajo", "izquierda", "derecha", "arriba"]; // orden de las filas de la hoja

export const Graficos = {
  // Llamar en preload(): encola los PNG que tengan ruta.
  cargar(escena) {
    for (const [clave, def] of Object.entries(OBJETOS)) {
      if (def.ruta) escena.load.image(clave, def.ruta);
    }
    for (const [clave, def] of Object.entries({ ...FONDOS, ...INTERFAZ, ...POSES })) {
      if (def.ruta) escena.load.image(clave, def.ruta);
    }
    for (const [clave, def] of Object.entries(COMBATE)) {
      if (!def.ruta) continue;
      if (def.anchoFrame) escena.load.spritesheet(clave, def.ruta, { frameWidth: def.anchoFrame, frameHeight: def.altoFrame });
      else escena.load.image(clave, def.ruta);
    }
    for (const [clave, def] of Object.entries(PERSONAJES)) {
      if (def.ruta) {
        escena.load.spritesheet(clave, def.ruta, {
          frameWidth: def.anchoFrame,
          frameHeight: def.altoFrame
        });
      }
    }
  },

  // Llamar en create(): genera placeholders de personajes que no tengan PNG y crea sus animaciones.
  prepararPersonajes(escena) {
    for (const [clave, def] of Object.entries(PERSONAJES)) {
      if (!escena.textures.exists(clave)) this.dibujarPersonaje(escena, clave, def);
      this.crearAnimaciones(escena, clave, def);
    }
  },

  crearAnimaciones(escena, clave, def) {
    DIRECCIONES.forEach((dir, fila) => {
      const nombre = `${clave}_andar_${dir}`;
      if (escena.anims.exists(nombre)) return;
      const inicio = fila * def.frames;
      escena.anims.create({
        key: nombre,
        // "secuencia" (opcional): orden de los frames dentro de la fila, p. ej. [0, 1, 2, 1].
        frames: def.secuencia
          ? escena.anims.generateFrameNumbers(clave, { frames: def.secuencia.map((f) => inicio + f) })
          : escena.anims.generateFrameNumbers(clave, { start: inicio, end: inicio + def.frames - 1 }),
        frameRate: 6,
        repeat: -1
      });
    });
  },

  // Número de frame "quieto" para una dirección.
  frameQuieto(clave, direccion) {
    const def = PERSONAJES[clave];
    if (!def) throw new Error(`Falta el personaje "${clave}" en PERSONAJES (src/config/assets.js)`);
    return DIRECCIONES.indexOf(direccion) * def.frames + (def.quieto ?? 0);
  },

  // Dibuja una hoja de sprites provisional: muñeco con cabeza, ojos según la dirección y piernas que se mueven.
  dibujarPersonaje(escena, clave, def) {
    const w = def.anchoFrame;
    const h = def.altoFrame;
    const tex = escena.textures.createCanvas(clave, w * def.frames, h * DIRECCIONES.length);
    const ctx = tex.getContext();
    const color = "#" + def.color.toString(16).padStart(6, "0");

    if (def.forma === "corazon") {
      // Corazón que late: el segundo frame es un poco más pequeño.
      DIRECCIONES.forEach((dir, fila) => {
        for (let f = 0; f < def.frames; f++) {
          const ox = f * w, oy = fila * h, m = f % 2 === 1 ? 1 : 0;
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(ox + w * 0.3 + m * 0.3, oy + h * 0.35 + m, w * 0.22 - m * 0.5, 0, Math.PI * 2);
          ctx.arc(ox + w * 0.7 - m * 0.3, oy + h * 0.35 + m, w * 0.22 - m * 0.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(ox + w * 0.1 + m, oy + h * 0.42);
          ctx.lineTo(ox + w * 0.9 - m, oy + h * 0.42);
          ctx.lineTo(ox + w * 0.5, oy + h * 0.92 - m);
          ctx.fill();
          tex.add(fila * def.frames + f, 0, ox, oy, w, h);
        }
      });
      tex.refresh();
      return;
    }

    DIRECCIONES.forEach((dir, fila) => {
      for (let f = 0; f < def.frames; f++) {
        const ox = f * w;
        const oy = fila * h;
        const paso = f % 2 === 1 ? (f === 1 ? -1 : 1) : 0;
        const cx = ox + w / 2;

        // Piernas
        ctx.fillStyle = "#222034";
        ctx.fillRect(cx - 9, oy + h - 16 + Math.min(0, paso * 3), 7, 16 - Math.abs(Math.min(0, paso * 3)));
        ctx.fillRect(cx + 2, oy + h - 16 + Math.min(0, -paso * 3), 7, 16 - Math.abs(Math.min(0, -paso * 3)));
        // Cuerpo
        ctx.fillStyle = color;
        ctx.fillRect(cx - 12, oy + h - 40, 24, 26);
        // Cabeza
        ctx.fillStyle = "#f2c9a0";
        ctx.fillRect(cx - 11, oy + h - 62, 22, 22);
        // Pelo
        ctx.fillStyle = "#3a2a1a";
        if (dir === "arriba") ctx.fillRect(cx - 11, oy + h - 62, 22, 22);
        else ctx.fillRect(cx - 11, oy + h - 62, 22, 8);
        // Ojos
        ctx.fillStyle = "#000000";
        if (dir === "abajo") {
          ctx.fillRect(cx - 6, oy + h - 51, 3, 5);
          ctx.fillRect(cx + 3, oy + h - 51, 3, 5);
        } else if (dir === "izquierda") {
          ctx.fillRect(cx - 9, oy + h - 51, 3, 5);
        } else if (dir === "derecha") {
          ctx.fillRect(cx + 6, oy + h - 51, 3, 5);
        }
        // Contorno
        ctx.strokeStyle = "#000000";
        ctx.lineWidth = 1;
        ctx.strokeRect(cx - 12 + 0.5, oy + h - 40 + 0.5, 23, 25);
        ctx.strokeRect(cx - 11 + 0.5, oy + h - 62 + 0.5, 21, 21);

        tex.add(fila * def.frames + f, 0, ox, oy, w, h);
      }
    });
    tex.refresh();
  },

  // Crea la imagen de un objeto del mapa. Con PNG: imagen escalada. Sin PNG: rectángulo + nombre.
  crearVisualObjeto(escena, clave, x, y, ancho, alto, etiqueta = "") {
    const def = OBJETOS[clave] || { color: 0xff00ff };
    if (escena.textures.exists(clave)) {
      return escena.add.image(x, y, clave).setOrigin(0, 0).setDisplaySize(ancho, alto);
    }

    const cont = escena.add.container(x, y);
    const rect = escena.add.rectangle(0, 0, ancho, alto, def.color).setOrigin(0, 0);
    rect.setStrokeStyle(2, 0x000000, 0.8);
    cont.add(rect);
    if (etiqueta) {
      const texto = escena.add
        .text(ancho / 2, alto / 2, etiqueta, {
          fontFamily: "monospace",
          fontSize: "11px",
          color: "#ffffff",
          stroke: "#000000",
          strokeThickness: 3,
          align: "center",
          wordWrap: { width: Math.max(ancho - 4, 30) }
        })
        .setOrigin(0.5);
      cont.add(texto);
    }
    return cont;
  }
};
