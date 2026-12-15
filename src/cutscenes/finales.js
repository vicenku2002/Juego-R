import { ESCALA } from "../config/constantes.js";
import { Jugador } from "../entities/Jugador.js";

// FINALES cuando la paciencia de Romi llega a 0.
//
// Vicenku aparece en la cocina, oye a Romi fuera de sí y vuelve al PC con miedo (andando solo).
//  - Final 1: el jugador no hace nada -> llega al PC -> combate contra Romi (se gana perdonando).
//  - Final 2: el jugador mantiene la dirección contraria hasta que Vicenku se para ->
//             se arranca el corazón, lo tira a la basura y se encierra con Romi.
//             De noche, el corazón sale de la basura, derriba la puerta y recupera el cuerpo.
//             Combate contra Romi furiosa (hay que plantarle cara).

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
  await c.sentar("jugador", false);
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
  await c.sentar("jugador");
  await c.mirar("jugador", "derecha");
  await c.esperar(400);
  await c.bocadillo("romi", "final1_romi", RAPIDO);
  await c.dialogo("final1_puntos");
  // Combate contra Romi (src/data/enemigos/romi.js). Al ganar: cutscene "epilogo_romi".
  await c.fundido(true, 700);
  await c.cambiarEscena("Combate", { enemigo: "romi" });
}

// ---------- Final 2 ----------
async function final2(c, indice) {
  const e = c.escena;
  const j = e.jugador;
  await c.esperar(500);
  await c.dialogo("final2_no_quiero");
  await c.mirar("jugador", "abajo");

  // Se arranca el corazón: se encoge agarrándose el pecho, hunde la mano y lo saca de un tirón.
  await c.pose("jugador", "corazon1");
  await c.temblar("jugador", 900, 0.1);
  await c.pose("jugador", "corazon2");
  await c.temblar("jugador", 700, 0.15);
  await c.pose("jugador", "corazon3");
  await c.sonido("corazon_romper");
  e.cameras.main.flash(200, 255, 60, 60);
  await c.temblor(250, 0.008);
  await c.esperar(600);

  // El corazón de la mano pasa a ser el sprite "corazon" y sube por encima de su cabeza.
  // (En vicenku_corazon3.png el corazón está centrado en el píxel (8, 32.5) de un frame de 64x64.)
  const s = j.scaleX;
  const corazon = e.add.sprite(j.x + (8 - 32) * s, j.y - (64 - 32.5) * s, "corazon", 0)
    .setScale((9 * s) / 16).setDepth(j.depth + 1);
  await c.pose("jugador", "corazon3_vacia");
  await c.animar(corazon, { scale: 1.6, x: j.x, y: j.y - j.displayHeight * 1.2, duration: 1100, ease: "Back.easeOut" });
  await c.esperar(700);
  await c.dialogo("final2_corazon");
  await c.pose("jugador", null);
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
  await c.sentar("jugador");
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

// El corazón vuelve al cuerpo de Vicenku. Empieza el combate contra Romi furiosa.
export async function recuperarCuerpo(c) {
  const e = c.escena;
  const alma = e.jugador;
  const cuerpo = e.vicenkuSinAlma;
  const romi = e.mapa.npcs.romi;
  romi.callar(true); // su charla de fondo no se pisa con la escena
  await c.dialogo("final2_tocar");
  await c.animar(alma, { x: cuerpo.x, y: cuerpo.y - 30, duration: 700, ease: "Sine.easeInOut" });
  await c.animar(alma, { scale: 0, duration: 300 });
  e.cameras.main.flash(500, 255, 255, 255);
  await c.sonido("curar");
  await c.temblor(400, 0.01);
  await c.temblar(cuerpo, 600, 0.12);
  await c.dialogo("final2_poseido");

  // El corazón obliga a Vicenku a negarse a jugar al Roblox (las dos opciones son la misma).
  await c.esperar(400);
  await c.bocadillo("romi", "final2_romi_pregunta", { esperarConfirmar: true, letrasPorSegundo: 30 });
  await c.dialogo("final2_obligar");
  await c.dialogo("final2_sin_opcion");
  await c.bocadillo(cuerpo, "final2_vicenku_no", { esperarConfirmar: true, letrasPorSegundo: 14 });
  await c.esperar(500);
  await c.bocadillo("romi", "final2_romi_que", { esperarConfirmar: true, letrasPorSegundo: 8 });
  e.cameras.main.flash(400, 255, 40, 40);
  await c.sonido("golpe_puerta");
  await Promise.all([
    c.temblor(2200, 0.014),
    c.bocadillo("romi", "final2_romi_estalla", { esperarConfirmar: true, letrasPorSegundo: 70 })
  ]);
  await c.bandera("romi_conectada", false);

  // Combate contra Romi furiosa (src/data/enemigos/romiFuriosa.js). Al ganar: cutscene "epilogo_furiosa".
  await c.fundido(true, 700);
  await c.cambiarEscena("Combate", { enemigo: "romi_furiosa" });
}

// ---------- Epílogo del final 1 (después de ganar el combate a Romi perdonando) ----------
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
  await c.sentar("jugador");
  await c.esperar(400);
  await c.fundido(false, 1200);
  await c.esperar(600);
  await c.dialogo("epilogo_desconecta");

  await c.sentar("jugador", false);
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

// ---------- Epílogo del final 2 (después de ganar el combate a Romi furiosa) ----------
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
  await c.sentar("jugador");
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

  await c.sentar("jugador", false);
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
