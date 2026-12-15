// Eventos pequeños del mapa (cosas que pasan al interactuar con algo).

// Radio de la habitación: apagar / encender (la música la lleva systems/MusicaAmbiente.js).
export async function radioApagar(c) {
  await c.sonido("menu_cancelar");
  await c.bandera("radio_apagada", true);
}
export async function radioEncender(c) {
  await c.sonido("menu_confirmar");
  await c.bandera("radio_apagada", false);
}

// Puerta de Sergio: llamas, Sergio se asoma, te hace una peineta y vuelve a encerrarse.
// PROVISIONAL: sin sprites, la peineta es un bocadillo. Cuando haya sprites, cambia el paso marcado
// por una animación (p. ej. c.animar o un frame "peineta" en la hoja de Sergio).
export async function sergioAsoma(c) {
  const e = c.escena;
  const sergio = e.mapa.npcs.sergio;
  const ESCALA = 3;
  await c.sonido("llamar_puerta");
  await c.dialogo("sergio_llamar");
  // Vicenku se aparta un poco de la puerta para dejarle asomarse.
  const j = e.jugador;
  if (j.y / ESCALA < 250) await c.andar("jugador", [[Math.round(j.x / ESCALA), 250]], 90);
  await c.mirar("jugador", "arriba");
  // Sergio asoma por la puerta (por encima de la oscuridad de su cuarto y sin chocar con nadie).
  await c.colocar("sergio", 383, 230, "abajo");
  await c.profundidad("sergio", 95000);
  await c.aparecer("sergio");
  await c.colisiones("sergio", false);
  sergio.setAlpha(0);
  await c.animar(sergio, { alpha: 1, duration: 250 });
  await c.esperar(300);
  await c.bocadillo("sergio", "sergio_asoma");
  // PUNTO DE ENGANCHE (sprites): animación de la peineta.
  await c.bocadillo("sergio", "sergio_peineta", { duracion: 1200 });
  await c.esperar(200);
  await c.animar(sergio, { alpha: 0, duration: 200 });
  await c.aparecer("sergio", false);
  sergio.setAlpha(1);
  await c.profundidad("sergio", 0);
  await c.colocar("sergio", 383, 242, "abajo"); // vuelve a su sitio (dentro del cuarto)
  await c.sonido("puerta_cerrar");
  await c.temblor(150, 0.004); // ¡portazo!
  await c.dialogo("sergio_portazo");
}
