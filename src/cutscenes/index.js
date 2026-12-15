// Registro de cutscenes por id. Un disparador del mapa o cualquier código puede lanzar una con:
//   escena.lanzarCutscene("demo_salon")
// Cada entrada es una función async (c) => {...} o una lista de pasos (ver systems/CutScene.js).
import { demoSalon } from "./demoSalon.js";
import { despertar } from "./despertar.js";
import { cocinarEspaguetis } from "./cocinarEspaguetis.js";
import { conectarDiscord } from "./conectarDiscord.js";
import { sebasDejaPlatos, finDelDia, irAlBano } from "./fase1.js";
import { sergioAsoma, radioApagar, radioEncender } from "./eventos.js";
import { atajoMisiones } from "./atajos.js";
import { pacienciaAgotada, golpearPuerta, recuperarCuerpo, epilogoRomi, epilogoFuriosa } from "./finales.js";

export const CUTSCENES = {
  demo_salon: demoSalon,
  despertar: despertar,
  cocinar_espaguetis: cocinarEspaguetis,
  conectar_discord: conectarDiscord,
  sebas_deja_platos: sebasDejaPlatos,
  ir_al_bano: irAlBano,
  fin_del_dia: finDelDia,
  paciencia_agotada: pacienciaAgotada,
  golpear_puerta: golpearPuerta,
  recuperar_cuerpo: recuperarCuerpo,
  atajo_misiones: atajoMisiones,
  epilogo_romi: epilogoRomi,
  epilogo_furiosa: epilogoFuriosa,
  sergio_asoma: sergioAsoma,
  radio_apagar: radioApagar,
  radio_encender: radioEncender
};
