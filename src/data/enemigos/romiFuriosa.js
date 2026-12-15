// Combate contra Romi furiosa (final 2, el del corazón). Mismo sistema que romi.js, pero en modo "pelea":
// la única forma de ganar es plantarle cara (ATACAR hasta dejarle la vida a 0).
// Disculparse no sirve, y Piedad tampoco.
//
//  vida:          vida de Romi
//  danioJugador:  daño máximo de un ataque perfecto (centro de la barra)
//  danio:         vida que te quita cada golpe suyo
//  umbralFinal:   al bajar de este porcentaje de vida hace su ataque final (una vez)
//  ataques:       id o { id, dificultad } (dificultad > 1 = más balas, más rápidas, patrones extra)
const FURIA = 1.6;
const CADENCIA = 0.75;  // ritmo de disparo de todos sus ataques (0.75 = un 25% menos de balas)
const VELOCIDAD = 0.75; // velocidad de las balas de todos sus ataques (0.75 = un 25% más lentas)

export const ROMI_FURIOSA = {
  id: "romi_furiosa",
  modo: "pelea",
  nombre: "Romi",
  textura: "romi",
  musica: "combate_romi_furiosa", // música del combate en bucle (MUSICAS en config/sonidos.js)
  spriteCombate: "romi_furiosa", // sprite grande del combate (COMBATE en config/assets.js); sin PNG usa "textura"
  poseDerrota: "romi_furiosa_derrota", // pose de Romi al perder el combate
  posesAtaque: { tinta: "romi_furiosa_tinta", lapices: "romi_furiosa_lapices", pinceladas: "romi_furiosa_pinceladas", paleta: "romi_furiosa_paleta", furiaCreativa: "romi_furiosa_final", cadenasKinder: "romi_furiosa_cadenas" }, // pose de Romi mientras dura cada ataque (por id de ataque)
  vida: 120,
  danioJugador: 18,
  danio: 6,
  umbralFinal: 0.3,
  actos: [
    { nombre: "Disculparse", dialogo: "furiosa_disculpa", reaccion: "furiosa_disculpa_romi", piedad: 0 }
  ],
  ataques: [
    { id: "tinta", dificultad: FURIA, cadencia: CADENCIA, velocidad: VELOCIDAD },
    { id: "lapices", dificultad: FURIA, cadencia: CADENCIA, velocidad: VELOCIDAD },
    { id: "cadenasKinder", dificultad: 1.2, cadencia: CADENCIA, velocidad: VELOCIDAD },
    { id: "pinceladas", dificultad: FURIA, cadencia: CADENCIA, velocidad: VELOCIDAD },
    { id: "paleta", dificultad: FURIA, cadencia: CADENCIA, velocidad: VELOCIDAD }
  ],
  // Ataque final más suave que el resto: sin patrones extra, menos balas y más lentas.
  ataqueFinal: { id: "furiaCreativa", dificultad: 1, cadencia: 0.5, velocidad: 0.7 },
  dialogos: {
    inicio: "furiosa_inicio",
    revisar: "furiosa_revisar",
    atacar: "furiosa_atacar",
    turno: "furiosa_turno",
    ambiente: "furiosa_ambiente",
    piedadNo: "furiosa_piedad_no",
    finalAviso: "furiosa_final",
    victoria: "furiosa_victoria",
    derrota: "furiosa_derrota"
  },
  // Al ganar: vuelta a la casa con el epílogo (Romi pide perdón y se despiden).
  alGanar: { escena: "Casa", datos: { cutscene: "epilogo_furiosa" } }
};
