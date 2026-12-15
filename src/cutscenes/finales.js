import { ESCALA } from "../config/constantes.js";
import { Jugador } from "../entities/Jugador.js";

// FINALES cuando la paciencia de Romi llega a 0.
//
// Vicenku aparece en la cocina, oye a Romi fuera de sí y vuelve al PC con miedo (andando solo).
//  - Final 1: el jugador no hace nada -> llega al PC -> combate contra Romi furiosa (hay que plantarle cara).
//  - Final 2: el jugador mantiene la dirección contraria hasta que Vicenku se para ->
//             se arranca el corazón, lo tira a la basura y se encierra con Romi.
//             De noche, el corazón sale de la basura, derriba la puerta y recupera el cuerpo.
//             Combate contra Romi (se gana perdonando).

const RAPIDO = { letrasPorSegundo: 90, duracion: 450 };
const COCINA = [300, 388];
const BASURA = [236, 389];      // delante del cubo de basura
// Ruta de la cocina a la silla del PC (pasa por el salón, el pasillo y la puerta de la habitación).
const RUTA_AL_PC = [[395, 387], [395, 300], [360, 255], [300, 252], [240, 260], [205, 260], [186, 242], [186, 229]];
// Cuánto tiempo seguido hay que resistirse (ms) para el final 2.
const RESISTENCIA = 2500;

// ---------- Paciencia a cero ----------
export async function pacienciaAgotada(c) {
  const e = c.escena;
  e.misiones.ocultar();
  await c.fundido(true, 800);
  await c.paciencia(false);
  await c.bandera("romi_conectada", false);
  await c.colisiones("jugador", false);
  await c.profundidad("jugador", 0);
  await c.tumbar("jugador", false);
  await c.colocar("jugador", COCINA[0], COCINA[1], "derecha");
  await c.fundido(false, 600);
  await c.esperar(400);

  // Romi gritando desde la habitación (se oye por toda la casa).
  const j = e.jugador;
  const voz = { x: j.x + 70, y: j.y - 80 };
  await Promise.all([c.temblor(2600, 0.005), c.bocadillo(voz, "romi_furiosa", RAPIDO)]);
  await c.dialogo("final_miedo");

  const { resultado, indice } = await c.andarForzado("jugador", RUTA_AL_PC, { velocidad: 70, tiempoResistencia: RESISTENCIA });
  if (resultado === "llego") return final1(c);
  return final2(c, indice);
}

// ---------- Final 1 ----------
async function final1(c) {
  await c.profundidad("jugador", 40);
  await c.mirar("jugador", "derecha");
  await c.esperar(400);
  await c.bocadillo("romi", "final1_romi", RAPIDO);
  await c.dialogo("final1_puntos");
  // Combate contra Romi furiosa (src/data/enemigos/romiFuriosa.js).
  await c.fundido(true, 700);
  await c.cambiarEscena("Combate", { enemigo: "romi_furiosa" });
}

// ---------- Final 2 ----------
async function final2(c, indice) {
  const e = c.escena;
  const j = e.jugador;
  await c.esperar(500);
  await c.dialogo("final2_no_quiero");
  await c.mirar("jugador", "abajo");
  await c.temblar("jugador", 900, 0.1);

  // El corazón sale del pecho.
  const corazon = e.add.sprite(j.x, j.y - j.displayHeight * 0.53, "corazon", 0).setScale(0).setDepth(j.depth + 1);
  await c.sonido("corazon_romper");
  await c.animar(corazon, { scale: 1.6, y: j.y - j.displayHeight * 1.2, duration: 1100, ease: "Back.easeOut" });
  await c.temblor(250, 0.008);
  await c.esperar(700);
  await c.dialogo("final2_corazon");
  await c.animar(corazon, { scale: 1, x: j.x + 16, y: j.y - 30, duration: 450 });

  // Lo lleva en la mano hasta la basura (volviendo por donde vino).
  const llevar = () => corazon.setPosition(j.x + (j.direccion === "izquierda" ? -16 : 16), j.y - 30).setDepth(j.depth + 1);
  e.events.on("update", llevar);
  const vuelta = RUTA_AL_PC.slice(0, indice).reverse();
  await c.andar("jugador", [...vuelta, COCINA, BASURA], 110);
  await c.mirar("jugador", "izquierda");
  e.events.off("update", llevar);
  await c.esperar(400);
  await c.animar(corazon, { x: 219 * ESCALA, y: 386 * ESCALA, scale: 0.6, duration: 500, ease: "Quad.easeIn" });
  await c.animar(corazon, { alpha: 0, duration: 200 });
  await c.sonido("golpe_enemigo"); // cae en el cubo
  await c.temblor(150, 0.004);
  await c.esperar(500);
  await c.dialogo("final2_basura");

  // Vuelve a su cuarto y cierra la puerta.
  await c.andar("jugador", [COCINA, ...RUTA_AL_PC.slice(0, 6)], 110);
  e.mapa.puertas.puerta_vicenku.cerrar();
  await c.temblor(120, 0.004);
  await c.andar("jugador", RUTA_AL_PC.slice(6), 110);
  await c.profundidad("jugador", 40);
  await c.mirar("jugador", "derecha");
  await c.esperar(600);

  // Unas horas después: de noche, controlas el corazón.
  await c.textoPantalla("Unas horas después...", 1800, false);
  await c.noche(true);
  await c.bandera("final_corazon");
  await c.charla("romi", "romi_contenta");
  await c.bandera("romi_conectada");          // Romi charla feliz con el Vicenku sin corazón

  const alma = new Jugador(e, BASURA[0] * ESCALA, BASURA[1] * ESCALA, { clave: "corazon", piesAncho: 12, piesAlto: 10 });
  alma.setVisible(false);
  e.cambiarJugador(alma);
  e.vicenkuSinAlma = j;
  // Vicenku sentado se puede "tocar" (cuando la puerta esté derribada).
  e.mapa.interactuables.push({
    id: "vicenku_sin_alma",
    activo: false,
    zona: new Phaser.Geom.Rectangle(j.x - 30, j.y - 30, 60, 40),
    interactuar: () => e.lanzarCutscene("recuperar_cuerpo")
  });

  await c.fundido(false, 800);
  await c.esperar(400);
  alma.setVisible(true).setScale(0.3);
  await c.animar(alma, { scale: 1, duration: 500, ease: "Back.easeOut" });
  await c.dialogo("final2_alma_sale");
  e.corazonDeco = corazon;
}

// El corazón golpea la puerta de la habitación. A los tres golpes, la tira.
export async function golpearPuerta(c) {
  const e = c.escena;
  const puerta = e.mapa.puertas.puerta_vicenku;
  const golpes = e.estado.get("golpes_puerta", 0) + 1;
  e.estado.set("golpes_puerta", golpes);

  const g = puerta.visual;
  await c.animar(g, { x: 3, duration: 40, yoyo: true, repeat: 3 });
  g.x = 0;
  await c.sonido("golpe_puerta");
  await c.temblor(200 + golpes * 120, 0.004 * golpes);
  if (golpes < 3) return c.dialogo(`golpe_${golpes}`);

  // Tercer golpe: la puerta cae.
  puerta.abrir();
  await c.temblor(500, 0.015);
  await c.dialogo("golpe_3");
  await c.camaraA(e.vicenkuSinAlma, 900);
  await c.bocadillo("romi", "romi_contenta_cutscene", RAPIDO);
  await c.dialogo("final2_ves_vicenku");
  await c.devolverCamara(700);
  const vicenku = e.mapa.interactuables.find((o) => o.id === "vicenku_sin_alma");
  if (vicenku) vicenku.activo = true;
}

// El corazón vuelve al cuerpo de Vicenku. Empieza el combate contra Romi.
export async function recuperarCuerpo(c) {
  const e = c.escena;
  const alma = e.jugador;
  const cuerpo = e.vicenkuSinAlma;
  await c.dialogo("final2_tocar");
  await c.animar(alma, { x: cuerpo.x, y: cuerpo.y - 30, duration: 700, ease: "Sine.easeInOut" });
  await c.animar(alma, { scale: 0, duration: 300 });
  e.cameras.main.flash(500, 255, 255, 255);
  await c.sonido("curar");
  await c.temblor(400, 0.01);
  await c.temblar(cuerpo, 600, 0.12);
  await c.dialogo("final2_poseido");
  // Combate contra Romi (src/combate/). Al ganar vuelve a la casa con la cutscene "epilogo_romi".
  await c.fundido(true, 700);
  await c.cambiarEscena("Combate", { enemigo: "romi" });
}

// ---------- Epílogo del final 2 (después de ganar el combate) ----------
// Romi perdona a Vicenku. Él se va a la cama pensando que ha sido un buen día... y llora un poco.
export async function epilogoRomi(c) {
  const e = c.escena;
  await c.fundido(true, 1);
  e.misiones.ocultar();
  e.estado.set("mision_activa", null);
  await c.paciencia(false);
  await c.bandera("romi_conectada", false);
  await c.noche(true);
  await c.colisiones("jugador", false);
  await c.colocar("jugador", 186, 229, "derecha");
  await c.profundidad("jugador", 40);
  await c.esperar(400);
  await c.fundido(false, 1200);
  await c.esperar(600);
  await c.dialogo("epilogo_desconecta");

  await c.profundidad("jugador", 0);
  await c.andar("jugador", [[186, 242], [146, 160], [146, 140]], 80);
  await c.colocar("jugador", 146, 130, "abajo");
  await c.tumbar("jugador", true);
  await c.esperar(900);
  await c.bocadillo("jugador", "epilogo_buen_dia", { esperarConfirmar: true, letrasPorSegundo: 12 });
  await c.esperar(700);
  await Promise.all([c.temblar("jugador", 1600, 0.04), c.bocadillo("jugador", "epilogo_sollozo", { letrasPorSegundo: 6, duracion: 1200 })]);
  await c.esperar(500);
  await c.bocadillo("jugador", "epilogo_sollozo_2", { letrasPorSegundo: 6, duracion: 1400 });
  await c.esperar(800);
  await c.textoPantalla("Fin", 3000, false);
  await c.esperar(500);
  await c.cambiarEscena("Menu");
}

// ---------- Epílogo del final 1 (después de ganar el combate a Romi furiosa) ----------
// Romi, arrepentida, pide perdón. Aprende a valorar la amistad de Vicenku, se despiden
// con cariño y Vicenku se va a dormir muy contento.
export async function epilogoFuriosa(c) {
  const e = c.escena;
  await c.fundido(true, 1);
  e.misiones.ocultar();
  e.estado.set("mision_activa", null);
  await c.paciencia(false);
  await c.bandera("romi_conectada", false);
  await c.noche(true);
  await c.colisiones("jugador", false);
  await c.colocar("jugador", 186, 229, "derecha");
  await c.profundidad("jugador", 40);
  await c.esperar(400);
  await c.fundido(false, 1200);
  await c.esperar(600);
  await c.dialogo("epilogo1_silencio");
  await c.bocadillo("romi", "epilogo1_romi_perdon", { esperarConfirmar: true, letrasPorSegundo: 20 });
  await c.bocadillo("jugador", "epilogo1_vicenku", { esperarConfirmar: true });
  await c.bocadillo("romi", "epilogo1_romi_amistad", { esperarConfirmar: true, letrasPorSegundo: 22 });
  await c.bocadillo("jugador", "epilogo1_vicenku_adios", { esperarConfirmar: true });
  await c.bocadillo("romi", "epilogo1_romi_adios", { esperarConfirmar: true });
  await c.dialogo("epilogo1_desconecta");

  await c.profundidad("jugador", 0);
  await c.andar("jugador", [[186, 242], [146, 160], [146, 140]], 120);
  await c.colocar("jugador", 146, 130, "abajo");
  await c.tumbar("jugador", true);
  await c.esperar(700);
  await c.bocadillo("jugador", "epilogo1_dormir", { esperarConfirmar: true });
  await c.esperar(600);
  await c.bocadillo("jugador", "epilogo1_zzz", { letrasPorSegundo: 4, duracion: 1500 });
  await c.textoPantalla("Fin", 3000, false);
  await c.esperar(500);
  await c.cambiarEscena("Menu");
}
