// Definición del combate contra Romi (final 2).
// Todo lo que cambia de un enemigo a otro está aquí; el sistema de combate es común.
//
//  actos:       acciones de "Actuar", en orden. Cada vez que se usa una, la siguiente cambia.
//               dialogo = texto de la acción (caja grande), reaccion = bocadillo de Romi después.
//  ataques:     ids de src/combate/ataques/index.js, uno por ronda (en bucle si se alarga).
//  ataqueFinal: el que hace al llegar la piedad al 100%. Si lo sobrevives, ganas.
//  danio:       vida que quita cada golpe.
export const ROMI = {
  id: "romi",
  modo: "piedad",            // se gana con los actos (ver EscenaCombate)
  nombre: "Romi",
  textura: "romi",
  piedadPorActo: 20,
  danio: 4,
  actos: [
    { nombre: "Pedir perdón", dialogo: "acto_perdon", reaccion: "acto_perdon_romi" },
    { nombre: "Darle estímulos", dialogo: "acto_estimulos", reaccion: "acto_estimulos_romi" },
    { nombre: "Prometer Roblox", dialogo: "acto_roblox", reaccion: "acto_roblox_romi" },
    { nombre: "Halagarla", dialogo: "acto_halagar", reaccion: "acto_halagar_romi" },
    { nombre: "Implorar perdón", dialogo: "acto_implorar", reaccion: "acto_implorar_romi" }
  ],
  ataques: ["tinta", "lapices", "pinceladas", "cobayas", "paleta"],
  ataqueFinal: { id: "obraMaestra", dificultad: 0.75, cadencia: 0.55 }, // dificultad < 1 = más lento; cadencia < 1 = menos balas
  dialogos: {
    inicio: "combate_romi_inicio",       // caja al empezar
    revisar: "combate_romi_revisar",     // Actuar > Revisar
    atacar: "combate_atacar",            // tras atacar (0 de daño)
    turno: "combate_romi_turno",         // bocadillo de Romi antes de cada ataque (una caja por ronda)
    ambiente: "combate_romi_ambiente",   // frase del panel en el menú (al azar)
    piedadNo: "combate_piedad_no",       // Piedad antes de tiempo
    finalAviso: "combate_romi_final",    // bocadillo antes del ataque final
    victoria: "combate_victoria",        // cajas al ganar
    derrota: "combate_derrota"
  },
  // Qué pasa al ganar: volver a la casa con la cutscene del epílogo.
  alGanar: { escena: "Casa", datos: { cutscene: "epilogo_romi" } }
};

