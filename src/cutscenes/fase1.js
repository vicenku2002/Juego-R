// Cutscenes de la fase de misiones.

// Velocidad de Sebas en su cutscene (normal andando = 180). Muy rápido, para darle un toque cómico.
const RAPIDO = 900;

// Misión del baño: Vicenku se sienta en el retrete y le pide a la cámara que se aparte.
// La cámara se va, vuelve a asomarse con timidez y él se enfada. Después, la cutscene de Sebas.
export async function irAlBano(c) {
  const RETRETE = [293, 334];
  await c.colisiones("jugador", false);
  await c.colocar("jugador", RETRETE[0] + 5, RETRETE[1], "derecha"); // con el culo sobre la taza
  await c.pose("jugador", "retrete"); // sentado con los pantalones bajados
  await c.profundidad("jugador", 30);
  await c.esperar(500);
  await c.bocadillo("jugador", "bano_aparta");

  // La cámara se aparta hacia la derecha...
  await c.camara(RETRETE[0] + 125, RETRETE[1] - 12, 1300);
  await c.esperar(1300);
  // ...y se vuelve a acercar poco a poco, con timidez.
  await c.camara(RETRETE[0] + 112, RETRETE[1] - 12, 900);
  await c.esperar(700);
  await c.camara(RETRETE[0] + 100, RETRETE[1] - 12, 900);
  await c.esperar(600);
  await c.camara(RETRETE[0] + 82, RETRETE[1] - 12, 1100);   // Vicenku entra en plano
  await c.esperar(300);

  // Pillada: se enfada y grita a cámara con el puño en alto.
  await c.pose("jugador", "retrete_enfadado");
  await c.temblor(250, 0.006);
  await c.bocadillo("jugador", "bano_enfadado", { letrasPorSegundo: 60, duracion: 1100 });
  await c.camara(RETRETE[0] + 135, RETRETE[1] - 12, 350); // se aparta corriendo
  await c.esperar(800);
  await c.pose("jugador", "retrete"); // se calma cuando la cámara ya no mira
  await c.esperar(800);
  await c.dialogo("bano_hecho");

  // Vuelve a estar de pie junto al retrete.
  await c.pose("jugador", null);
  await c.sentar("jugador", false);
  await c.colocar("jugador", 310, 332, "izquierda");
  await c.colisiones("jugador", true);
  await c.devolverCamara(800);

  await sebasDejaPlatos(c);
}

// Tras ir al baño: Sebas sale de su cuarto, deja sus platos en el fregadero y vuelve.
// Al terminar se activa sola la siguiente misión (lavar los platos de Sebas).
export async function sebasDejaPlatos(c) {
  await c.esperar(400);
  await c.bocadillo("jugador", "oye_puerta");
  const sebas = c.escena.mapa.npcs.sebas;
  sebas.callado = true; // deja de jugar
  await c.camaraA("sebas", 900);
  c.seguir("sebas");
  await c.sentar("sebas", false); // se levanta de la silla
  // De su cuarto al pasillo, al salón, a la cocina y al fregadero.
  await c.andar("sebas", [[250, 182], [250, 236], [300, 252], [360, 255], [395, 300], [395, 387], [240, 387]], RAPIDO);
  await c.mirar("sebas", "abajo");
  await c.esperar(300);
  await c.bocadillo("sebas", "sebas_platos", { letrasPorSegundo: 120, duracion: 600 });
  await c.esperar(300);
  // Vuelta a su cuarto.
  await c.andar("sebas", [[395, 387], [395, 300], [360, 255], [300, 252], [250, 236], [250, 182], [254, 149]], RAPIDO);
  // Se vuelve a sentar a jugar.
  await c.mirar("sebas", "izquierda");
  await c.sentar("sebas");
  sebas.callado = false;
  await c.devolverCamara(1000);
  await c.dialogo("sebas_dejo_platos");
}


// Al terminar todas las tareas: se hace de noche, te despides de Romi y te vas a dormir.
export async function finDelDia(c) {
  await c.esperar(400);
  await c.textoPantalla("Esa noche...", 1500, false);
  await c.noche(true);
  await c.paciencia(false);
  await c.bandera("romi_conectada", false); // Romi deja de hablar sola

  // En el PC, despidiéndote de Romi.
  await c.colisiones("jugador", false);
  await c.colocar("jugador", 186, 229, "derecha");
  await c.sentar("jugador");
  await c.fundido(false, 800);
  await c.bocadillo("jugador", "despedida_jugador");
  await c.bocadillo("romi", "despedida_romi", { letrasPorSegundo: 70, duracion: 900 });
  await c.esperar(300);

  // A la cama.
  await c.sentar("jugador", false);
  await c.andar("jugador", [[186, 242], [146, 160], [146, 140]], 120);
  await c.colocar("jugador", 146, 130, "abajo");
  await c.tumbar("jugador", true);
  await c.esperar(500);
  await c.dialogo("pensamiento_noche");
  await c.esperar(800);
  // La pantalla se queda en negro con "Fin del día 1".
  // PUNTO DE ENGANCHE: aquí empezará el día 2.
  await c.textoPantalla("Fin del día 1", 2500, false);
  await c.esperar(500);
  await c.cambiarEscena("Menu");   // de vuelta al menú de inicio
}
