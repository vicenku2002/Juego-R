// Atajos de PRUEBAS: saltan partes de la historia para probar cosas más rápido.

// F8 en el menú: empieza directamente en la fase de misiones, como si acabaras de
// cocinar los espaguetis, hablar con Romi por el móvil y conectarte a Discord.
export async function atajoMisiones(c) {
  const e = c.escena;
  await c.bandera("espaguetis_hechos");
  await c.bandera("discord_pendiente", false);
  e.mapa.puertas.puerta_vicenku.abrir(true);        // puerta abierta y resto de la casa visible
  await c.colocar("jugador", 160, 250, "abajo");
  await c.bandera("romi_conectada");                 // Romi habla en bucle desde el PC
  e.cameras.main.fadeIn(400, 0, 0, 0);
  await c.esperar(400);
  await c.paciencia(true);
  await c.mision("espaguetis");
}
