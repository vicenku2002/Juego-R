// Registro de enemigos de combate por id: this.scene.start("Combate", { enemigo: "romi" })
import { ROMI } from "./romi.js";
import { ROMI_FURIOSA } from "./romiFuriosa.js";

export const ENEMIGOS = {
  romi: ROMI,                 // final 2: se gana perdonando
  romi_furiosa: ROMI_FURIOSA  // final 1: se gana luchando
};
