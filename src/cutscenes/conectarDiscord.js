// Te sientas en el PC y te conectas a Discord: Romi exige entretenimiento a toda velocidad,
// pasan unos minutos, te levantas y Romi se queda hablando sola desde el PC (charla en bucle).
const RAPIDO = { letrasPorSegundo: 90, duracion: 450 };

export async function conectarDiscord(c) {
  await c.bandera("discord_pendiente", false);

  // Sentarse en la silla mirando al PC.
  await c.colisiones("jugador", false);
  await c.andar("jugador", [[186, 242], [186, 229]], 120);
  await c.profundidad("jugador", 40);
  await c.mirar("jugador", "derecha");
  await c.dialogo("conectando_discord");

  // Romi, hablando muy deprisa.
  await c.bocadillo("romi", "romi_exige", RAPIDO);
  await c.esperar(300);
  await c.dialogo("tras_romi_exige");

  // Salto de tiempo.
  await c.textoPantalla("Unos minutos después...", 1800);

  // Te levantas y te alejas del PC.
  await c.dialogo("levantarse_pc");
  await c.profundidad("jugador", 0);
  await c.andar("jugador", [[186, 242], [160, 250]], 120);
  await c.colisiones("jugador", true);
  await c.bandera("romi_conectada");          // a partir de aquí Romi habla en bucle
  await c.bocadillo("romi", "romi_te_vas", RAPIDO);

  // Empieza la fase de misiones, con un pequeño tutorial.
  await c.esperar(500);
  await c.paciencia(true);
  await c.resaltarPaciencia();
  await c.dialogo("tutorial_paciencia");
  await c.mision("espaguetis");
  await c.esperar(600);
  await c.dialogo("tutorial_misiones");
}
