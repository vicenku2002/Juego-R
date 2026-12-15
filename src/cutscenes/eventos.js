import { PERSONAJES } from "../config/assets.js";
import { Graficos } from "../systems/Graficos.js";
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
// La peineta es el frame 1 de la hoja de Sergio (assets/personajes/sergio.png).
export async function sergioAsoma(c) {
  const e = c.escena;
  const sergio = e.mapa.npcs.sergio;
  const ESCALA = 3;
  sergio.callar(true); // que su charla de fondo no se pise con la escena
  await c.sonido("llamar_puerta");
  await c.dialogo("sergio_llamar");
  // Vicenku se aparta un poco de la puerta para dejarle asomarse.
  const j = e.jugador;
  if (j.y / ESCALA < 262) await c.andar("jugador", [[Math.round(j.x / ESCALA), 262]], 90);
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
  // La peineta: frame 1 de su hoja (si no hay sprite, sale el bocadillo de texto).
  if (e.textures.exists("sergio") && e.textures.get("sergio").has(1) && PERSONAJES.sergio?.ruta) {
    sergio.anims.stop();
    sergio.setFrame(Graficos.frameQuieto("sergio", "abajo") + 1);
    await c.esperar(1300);
    sergio.setFrame(Graficos.frameQuieto("sergio", "abajo"));
  } else {
    await c.bocadillo("sergio", "sergio_peineta", { duracion: 1200 });
  }
  await c.esperar(200);
  await c.animar(sergio, { alpha: 0, duration: 200 });
  await c.aparecer("sergio", false);
  sergio.setAlpha(1);
  await c.profundidad("sergio", 0);
  await c.colocar("sergio", 383, 242, "abajo"); // vuelve a su sitio (dentro del cuarto)
  await c.sonido("puerta_cerrar");
  await c.temblor(150, 0.004); // ¡portazo!
  await c.dialogo("sergio_portazo");
  sergio.callar(false);
}
