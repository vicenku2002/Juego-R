// Cutscene de PRUEBA: al entrar al salón por primera vez, Sebas sale de su cuarto a hablarte.
// Sirve de ejemplo de todo lo que puede hacer CutScene. Bórrala del mapa cuando no haga falta
// (quitando el disparador "entrar_salon" de data/mapas/casa.js).
export async function demoSalon(c) {
  await c.bocadillo("jugador", "demo_jugador_oye");
  await c.camara(250, 205, 700);                     // la cámara mira a la puerta de Sebas
  await c.andar("sebas", [[250, 182], [250, 236]]);  // Sebas sale de su cuarto
  c.seguir("sebas");                                 // la cámara le acompaña
  await c.andar("sebas", [[328, 254]]);
  await c.mirar("jugador", "sebas");
  await c.mirar("sebas", "jugador");
  await c.bocadillo("sebas", "demo_sebas_eh");
  await c.dialogo("demo_salon");
  await c.temblor(250, 0.004);
  await c.bocadillo("jugador", "demo_jugador_vale");
  await c.andar("sebas", [[250, 236], [250, 182], [254, 149]]); // vuelve a su silla
  await c.mirar("sebas", "izquierda");
  await c.sentar("sebas");
  await c.devolverCamara(700);
  await c.bandera("demo_salon_vista");
}
