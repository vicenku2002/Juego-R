import { Sonido } from "../systems/Sonido.js";

// Inicio del juego: suena el despertador del móvil (assets/musica/despertador.mp3), Vicenku lo apaga,
// se levanta y dice que tiene hambre. La radio no suena hasta que apaga la alarma.
export async function despertar(c) {
  const e = c.escena;
  e.musicaAmbiente.silenciada = true;
  await c.tumbar("jugador", true);
  const alarma = Sonido.musica(e, "despertador", { bucle: true });
  await c.fundido(false, 1200);          // se abre la pantalla desde negro
  await c.esperar(2500);
  await c.dialogo("despertar_alarma");   // suena hasta que pasas el texto
  // Lo apaga.
  await c.sonido("menu_cancelar");
  await Sonido.parar(e, alarma, 250);
  e.musicaAmbiente.silenciada = false;
  await c.esperar(500);
  await c.dialogo("despertar_apagar");
  await c.tumbar("jugador", false);      // se incorpora
  await c.andar("jugador", [[146, 158]], 90);
  await c.colisiones("jugador", true);
  await c.mirar("jugador", "abajo");
  await c.esperar(300);
  await c.dialogo("despertar");
}
