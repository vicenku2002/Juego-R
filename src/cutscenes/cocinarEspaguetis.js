// Se lanza al elegir "Sí" en la vitro: mientras se cuecen los espaguetis suena el móvil
// y Romi pregunta si te conectas a Discord. La respuesta está forzada a "Sí" (ver historia.txt).
// Después la cámara enseña el PC de tu cuarto y vuelves a tener el control.
export async function cocinarEspaguetis(c) {
  await c.dialogo("cocinar_espaguetis");
  await c.bandera("espaguetis_hechos");
  await c.esperar(700);
  await c.sonido("vibrar_movil");
  await Promise.all([c.temblor(400, 0.004), c.bocadillo("jugador", "movil_vibra")]);
  await c.dialogo("movil_suena");
  await c.movil("Romi", "movil_romi_discord");
  await c.esperar(400);

  // La cámara viaja al escritorio de tu habitación, donde está el PC.
  await c.camara(196, 215, 1600);
  await c.esperar(500);
  await c.dialogo("ir_al_pc");
  await c.bandera("discord_pendiente");
  await c.devolverCamara(1200);
}
