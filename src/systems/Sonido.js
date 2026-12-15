import { SONIDOS, MUSICAS, VOLUMEN_GENERAL } from "../config/sonidos.js";
import { Ajustes } from "./Ajustes.js";

// Músicas sonando ahora mismo (para aplicarles el volumen de las opciones al momento).
const musicasActivas = new Set();
Ajustes.alCambiar((clave) => {
  if (clave !== "musica") return;
  for (const s of musicasActivas) if (s.volumenBase !== undefined) s.setVolume(s.volumenBase * Ajustes.volumenMusica());
});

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
    // Si una música no se encuentra y tiene "respaldo", se carga ese fichero con la misma clave.
    const respaldos = new Map(Object.entries(MUSICAS).filter(([, d]) => d.respaldo).map(([id, d]) => [`musica_${id}`, d.respaldo]));
    escena.load.on("loaderror", (fichero) => {
      const ruta = respaldos.get(fichero.key);
      if (!ruta) return;
      respaldos.delete(fichero.key); // solo un intento
      console.info(`[Sonido] Usando música de respaldo para ${fichero.key}: ${ruta}`);
      escena.load.audio(fichero.key, ruta);
    });
  },

  // Música por id de MUSICAS (config/sonidos.js). Devuelve el sonido para poder pararlo luego.
  //   const alarma = Sonido.musica(escena, "despertador", { bucle: true });  ...  Sonido.parar(escena, alarma, 300);
  musica(escena, id, { bucle = true, volumen = 1 } = {}) {
    const clave = `musica_${id}`;
    if (!escena.cache.audio.exists(clave)) return null;
    const base = (MUSICAS[id]?.volumen ?? 1) * VOLUMEN_GENERAL * volumen;
    const s = escena.sound.add(clave, { loop: bucle, volume: base * Ajustes.volumenMusica() });
    s.volumenBase = base;
    s.play();
    musicasActivas.add(s);
    escena.events.once(Phaser.Scenes.Events.SHUTDOWN, () => { musicasActivas.delete(s); s.destroy(); });
    return s;
  },

  // Para un sonido con un fundido de "ms" milisegundos.
  parar(escena, sonido, ms = 0) {
    if (!sonido) return Promise.resolve();
    musicasActivas.delete(sonido);
    if (ms <= 0) { sonido.stop(); return Promise.resolve(); }
    return new Promise((r) => escena.tweens.add({ targets: sonido, volume: 0, duration: ms, onComplete: () => { sonido.stop(); r(); } }));
  },

  tocar(escena, id, { tono = 0, volumen = 1 } = {}) {
    const def = SONIDOS[id];
    if (!def) return console.warn(`[Sonido] No existe el sonido "${id}"`);
    const clave = `sfx_${id}`;
    if (!escena.cache.audio.exists(clave)) return;
    try {
      escena.sound.play(clave, { volume: (def.volumen ?? 1) * VOLUMEN_GENERAL * volumen * Ajustes.volumenEfectos(), detune: tono });
    } catch (e) { /* sin audio: se ignora */ }
  }
};
