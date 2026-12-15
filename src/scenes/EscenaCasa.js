import { EscenaMapa } from "./EscenaMapa.js";
import { MAPA_CASA } from "../data/mapas/casa.js";

// La casa del principio. Aquí irá la lógica propia de esta zona (eventos, música...).
export class EscenaCasa extends EscenaMapa {
  constructor() {
    super("Casa", MAPA_CASA);
  }
}
