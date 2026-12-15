import { ESCALA } from "../config/constantes.js";
import { MUSICAS, VOLUMEN_GENERAL } from "../config/sonidos.js";
import { Ajustes } from "./Ajustes.js";

// Música que sale de un objeto del mapa (p. ej. la radio): suena en bucle y baja de volumen
// cuanto más lejos está el jugador. Se define en los datos del mapa:
//
//   musicaAmbiente: [{ musica: "radio", objeto: "radio_vicenku", cerca: 40, lejos: 260, apagada: "radio_apagada" }]
//     cerca:   distancia (en el plano) hasta la que suena al máximo
//     lejos:   a partir de aquí ya no se oye
//     apagada: bandera del Estado que la silencia (la radio se apaga/enciende desde su diálogo)
export class MusicaAmbiente {
  constructor(escena, defs = []) {
    this.escena = escena;
    this.silenciada = false; // true = calla todas (p. ej. mientras suena el despertador)
    this.fuentes = defs.map((d) => {
      const clave = `musica_${d.musica}`;
      if (!escena.cache.audio.exists(clave)) return null;
      const objeto = escena.mapa.interactuables.find((o) => o.id === d.objeto);
      const sonido = escena.sound.add(clave, { loop: true, volume: 0 });
      sonido.play();
      return { def: d, objeto, sonido, volumen: 0 };
    }).filter(Boolean);
    escena.events.on(Phaser.Scenes.Events.UPDATE, this.actualizar, this);
    escena.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      escena.events.off(Phaser.Scenes.Events.UPDATE, this.actualizar, this);
      this.fuentes.forEach((f) => f.sonido.destroy());
    });
  }

  actualizar(tiempo, delta) {
    const j = this.escena.jugador;
    for (const f of this.fuentes) {
      const d = f.def;
      let objetivo = 0;
      if (!this.silenciada && !this.escena.estado.get(d.apagada) && f.objeto && j) {
        const r = f.objeto.rect;
        const dist = Phaser.Math.Distance.Between(j.x, j.y, r.centerX, r.centerY) / ESCALA;
        const k = Phaser.Math.Clamp((d.lejos - dist) / (d.lejos - d.cerca), 0, 1);
        objetivo = k * k * (MUSICAS[d.musica]?.volumen ?? 1) * VOLUMEN_GENERAL * Ajustes.volumenMusica();
      }
      // Cambio suave para que no dé saltos.
      f.volumen += (objetivo - f.volumen) * Math.min(1, delta / 150);
      f.sonido.setVolume(f.volumen);
    }
  }
}
