import { SONIDOS, MUSICAS, VOLUMEN_GENERAL } from "../config/sonidos.js";

// Efectos de sonido. Se cargan una vez en EscenaArranque y se tocan desde cualquier escena:
//   Sonido.tocar(escena, "puerta_abrir");
//   Sonido.tocar(escena, "texto", { tono: 200 });   // tono en cents (+100 = un semitono más agudo)
// Si un sonido no existe o el navegador aún no deja reproducir audio, no pasa nada.
export const Sonido = {
  cargar(escena) {
    for (const [id, def] of Object.entries(SONIDOS)) {
      escena.load.audio(`sfx_${id}`, def.ruta || `assets/sonidos/${id}.wav`);
    }
    for (const [id, def] of Object.entries(MUSICAS)) {
      escena.load.audio(`musica_${id}`, def.ruta || `assets/musica/${id}.wav`);
    }
  },

  // Música por id de MUSICAS (config/sonidos.js). Devuelve el sonido para poder pararlo luego.
  //   const alarma = Sonido.musica(escena, "despertador", { bucle: true });  ...  Sonido.parar(escena, alarma, 300);
  musica(escena, id, { bucle = true, volumen = 1 } = {}) {
    const clave = `musica_${id}`;
    if (!escena.cache.audio.exists(clave)) return null;
    const s = escena.sound.add(clave, { loop: bucle, volume: (MUSICAS[id]?.volumen ?? 1) * VOLUMEN_GENERAL * volumen });
    s.play();
    escena.events.once(Phaser.Scenes.Events.SHUTDOWN, () => s.destroy());
    return s;
  },

  // Para un sonido con un fundido de "ms" milisegundos.
  parar(escena, sonido, ms = 0) {
    if (!sonido) return Promise.resolve();
    if (ms <= 0) { sonido.stop(); return Promise.resolve(); }
    return new Promise((r) => escena.tweens.add({ targets: sonido, volume: 0, duration: ms, onComplete: () => { sonido.stop(); r(); } }));
  },

  tocar(escena, id, { tono = 0, volumen = 1 } = {}) {
    const def = SONIDOS[id];
    if (!def) return console.warn(`[Sonido] No existe el sonido "${id}"`);
    const clave = `sfx_${id}`;
    if (!escena.cache.audio.exists(clave)) return;
    try {
      escena.sound.play(clave, { volume: (def.volumen ?? 1) * VOLUMEN_GENERAL * volumen, detune: tono });
    } catch (e) { /* sin audio: se ignora */ }
  }
};
