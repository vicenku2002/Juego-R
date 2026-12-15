// Registro único de gráficos.
//
// Cada clave es la textura que usa un objeto del mapa o un personaje.
//  - ruta: null  -> se dibuja un placeholder (rectángulo de color con su nombre).
//  - ruta: "assets/cama.png" -> se carga ese PNG y sustituye al placeholder automáticamente.
//
// Para personajes, el PNG debe ser una hoja de sprites con 4 filas (abajo, izquierda,
// derecha, arriba) y "frames" columnas de animación de andar, cada frame de anchoFrame x altoFrame.
// escala (opcional): cuánto se amplía en pantalla. Si no se pone, se usa JUGADOR.escalaVisual (constantes.js).

export const OBJETOS = {
  // Habitación de Vicenku
  cama_vicenku:        { ruta: null, color: 0x5b6ee1 },
  mesita_vicenku:      { ruta: null, color: 0x8f563b },
  leja_vicenku:        { ruta: null, color: 0xa0703c },
  escritorio_vicenku:  { ruta: null, color: 0x8f563b },
  silla_vicenku:       { ruta: null, color: 0x45283c },
  silla_sebas:         { ruta: null, color: 0x45283c },
  radio_vicenku:       { ruta: null, color: 0x2b2b2b },
  armario_vicenku:     { ruta: null, color: 0x663931 },
  dibujo_pared:        { ruta: null, color: 0xfbf236 },

  // Latas de los consumibles (se ven en el mapa hasta que las coges)
  lata_monster_original: { ruta: "assets/objetos/lata_monster_original.png", color: 0x111111 },
  lata_monster_blanco:   { ruta: "assets/objetos/lata_monster_blanco.png", color: 0xeeeeee },
  lata_monster_mango:    { ruta: "assets/objetos/lata_monster_mango.png", color: 0xf0a030 },

  // Habitación de Sebas
  escritorio_sebas:    { ruta: null, color: 0x8f563b },
  leja_sebas:          { ruta: null, color: 0xa0703c },
  cama_sebas:          { ruta: null, color: 0xd95763 },
  armario_sebas:       { ruta: null, color: 0x663931 },

  // Baño
  lavabo:              { ruta: null, color: 0xcbdbfc },
  retrete:             { ruta: null, color: 0xffffff },
  ducha:               { ruta: null, color: 0x639bff },

  // Cocina
  poyete:              { ruta: null, color: 0x9badb7 },
  fregadero:           { ruta: null, color: 0x847e87 },
  vitro:               { ruta: null, color: 0x222034 },
  microondas:          { ruta: null, color: 0x696a6a },
  nevera:              { ruta: null, color: 0xeeeeee },

  // Salón
  mesa_sillas:         { ruta: null, color: 0x8a6f30 },
  sillon:              { ruta: null, color: 0x76428a },
  mesita_salon:        { ruta: null, color: 0x8f563b },
  sofa:                { ruta: null, color: 0x76428a },
  television:          { ruta: null, color: 0x323c39 },
  armario_limpieza:    { ruta: null, color: 0x663931 },
  leja_salon:          { ruta: null, color: 0xa0703c },
  basura:              { ruta: null, color: 0x3c3c3c },

  // Puertas
  puerta:              { ruta: null, color: 0xac3232 }
};

// Fondos pintados de habitaciones enteras (suelo, paredes y muebles en una sola imagen).
// Se colocan desde el mapa con "fondos: [{ clave, x, y }]" en píxeles del plano (1 px del PNG = 1 px del plano).
// Los muebles que ya salen en el fondo llevan "oculto: true" en el mapa: siguen siendo sólidos e interactuables.
export const FONDOS = {
  fondo_habitacion_vicenku: { ruta: "assets/escenario/habitacion_vicenku.png" },
  fondo_habitacion_sebas:   { ruta: "assets/escenario/habitacion_sebas.png" },
  fondo_cocina:             { ruta: "assets/escenario/cocina.png" },
  fondo_bano:               { ruta: "assets/escenario/bano.png" },
  fondo_pasillo:            { ruta: "assets/escenario/pasillo.png" },
  fondo_salon:              { ruta: "assets/escenario/salon.png" },
  fondo_salon_entrada:      { ruta: "assets/escenario/salon_entrada.png" }
};

export const PERSONAJES = {
  // Vicenku: hoja de 3 frames por fila (paso, quieto, paso), como las plantillas de RPG.
  //   quieto: frame de la fila que se usa parado; secuencia: orden de los frames al andar.
  jugador: { ruta: "assets/personajes/vicenku.png", color: 0x3f8fd8, anchoFrame: 64, altoFrame: 64, frames: 3, quieto: 1, secuencia: [0, 1, 2, 1] },
  sebas:   { ruta: "assets/personajes/sebas.png", color: 0x6abe30, anchoFrame: 64, altoFrame: 64, frames: 3, quieto: 1, secuencia: [0, 1, 2, 1] },
  // Sergio: solo 2 frames (quieto y peineta), iguales en las 4 filas. La peineta es el frame 1.
  sergio:  { ruta: "assets/personajes/sergio.png", color: 0xdf7126, anchoFrame: 64, altoFrame: 64, frames: 2, quieto: 0, secuencia: [0] },
  romi:    { ruta: null, color: 0xd27d9c, anchoFrame: 36, altoFrame: 64, frames: 4 },
  // El corazón (alma) de Vicenku. forma: "corazon" hace que el placeholder sea un corazón rojo.
  corazon: { ruta: "assets/combate/corazon.png", color: 0xff0000, anchoFrame: 16, altoFrame: 16, frames: 2, forma: "corazon", escala: 1 }
};

// Suelo y paredes de las habitaciones (placeholders de color plano por ahora).
export const ESCENARIO = {
  pared: 0x1a1a2e,
  paredBorde: 0x3b3b5c,
  bloqueado: 0x000000
};

// Sprites del combate (balas, Kinder, fondo, botones...). Si falta un PNG (ruta: null o la clave no está),
// el combate dibuja su forma provisional de siempre. Con anchoFrame/altoFrame se carga como hoja de frames.
const C = "assets/combate/";
export const COMBATE = {
  fondo_combate:  { ruta: C + "fondo_combate.png" },   // baldosa de 64x64 que se desplaza
  gota_tinta:     { ruta: C + "gota_tinta.png" },
  gotita:         { ruta: C + "gotita.png" },          // blanca: se tiñe del color de la bala
  lapices:        { ruta: C + "lapices.png", anchoFrame: 20, altoFrame: 5 },   // 4 colores
  pincel:         { ruta: C + "pincel.png" },
  pincelada:      { ruta: C + "pincelada.png" },       // blanca: se tiñe; también es la marca que dejan
  cobaya:         { ruta: C + "cobaya.png", anchoFrame: 26, altoFrame: 17 },   // 2 frames de saltito
  kinder_cerrada: { ruta: C + "kinder_cerrada.png" },
  kinder_abierta: { ruta: C + "kinder_abierta.png" },
  corte:          { ruta: C + "corte.png", anchoFrame: 20, altoFrame: 44 },    // 3 frames
  iconos_botones: { ruta: C + "iconos_botones.png", anchoFrame: 11, altoFrame: 11 }, // atacar, actuar, objeto, piedad
  // Vicenku en combate (más grande y detallado que en el mapa): 2 frames de idle respirando.
  jugador_combate: { ruta: C + "vicenku_combate.png", anchoFrame: 150, altoFrame: 170, escala: 1.15 },
  // Ataque: 0 = espadón en alto, 1 = tajo con estela. El pie de atrás coincide con el del idle.
  jugador_ataque:  { ruta: C + "vicenku_ataque.png", anchoFrame: 260, altoFrame: 170 },
  // Defensa: espadón en vertical delante del cuerpo (170x195, mismo pie de atrás que el idle).
  jugador_defensa: { ruta: C + "vicenku_defensa.png" },
  // Poses de ACTUAR (en bucle mientras dura el acto; ver "sprite" en data/enemigos/romi.js).
  // anclaX: píxel del frame que cae donde el centro del idle (los pies), para que no salte.
  jugador_perdon:  { ruta: C + "vicenku_perdon.png", anchoFrame: 65, altoFrame: 157, anclaX: 25.5 },
  jugador_estimulos: { ruta: C + "vicenku_estimulos.png", anchoFrame: 104, altoFrame: 167, anclaX: 43.5 },
  jugador_roblox:  { ruta: C + "vicenku_roblox.png", anchoFrame: 87, altoFrame: 169, anclaX: 38.5 },
  jugador_halagar: { ruta: C + "vicenku_halagar.png", anchoFrame: 91, altoFrame: 167, anclaX: 41 },
  jugador_implorar: { ruta: C + "vicenku_implorar.png", anchoFrame: 177, altoFrame: 75, anclaX: 60 }, // 1 frame, de rodillas
  jugador_derrota: { ruta: C + "vicenku_derrota.png", anchoFrame: 247, altoFrame: 195, anclaX: 125, escala: 0.82 }, // 1 frame, de rodillas al perder
  // Enemigos en combate (idle de 2 frames en bucle; ver "spriteCombate" en data/enemigos/).
  romi_tranquila:  { ruta: C + "romi_tranquila.png", anchoFrame: 82, altoFrame: 143, anclaX: 45, escala: 1.28 }, // final 1
  romi_furiosa:    { ruta: C + "romi_furiosa.png", anchoFrame: 79, altoFrame: 146, anclaX: 46, escala: 1.28 },  // final 2, con aura roja
  // Poses de Romi durante sus ataques (ver "posesAtaque" en data/enemigos/). 1 frame.
  romi_tranquila_tinta: { ruta: C + "romi_tranquila_tinta.png", anchoFrame: 98, altoFrame: 204, anclaX: 48.5, escala: 1.18 },
  romi_furiosa_tinta:   { ruta: C + "romi_furiosa_tinta.png", anchoFrame: 98, altoFrame: 203, anclaX: 48, escala: 1.18 },
  romi_tranquila_lapices: { ruta: C + "romi_tranquila_lapices.png", anchoFrame: 105, altoFrame: 117, anclaX: 49.5, escala: 1.25 },
  romi_furiosa_lapices:   { ruta: C + "romi_furiosa_lapices.png", anchoFrame: 102, altoFrame: 130, anclaX: 51, escala: 1.25 },
  romi_tranquila_cadenas: { ruta: C + "romi_tranquila_cadenas.png", anchoFrame: 111, altoFrame: 133, anclaX: 59, escala: 1.25 }, // sin usar: la Romi tranquila no tiene ataque de cadenas
  romi_furiosa_cadenas:   { ruta: C + "romi_furiosa_cadenas.png", anchoFrame: 106, altoFrame: 136, anclaX: 57, escala: 1.25 },
  romi_tranquila_pinceladas: { ruta: C + "romi_tranquila_pinceladas.png", anchoFrame: 112, altoFrame: 112, anclaX: 72, escala: 1.3 },
  romi_furiosa_pinceladas:   { ruta: C + "romi_furiosa_pinceladas.png", anchoFrame: 109, altoFrame: 123, anclaX: 60, escala: 1.3 },
  romi_tranquila_paleta:     { ruta: C + "romi_tranquila_paleta.png", anchoFrame: 112, altoFrame: 133, anclaX: 57.5, escala: 1.3 },
  romi_furiosa_paleta:       { ruta: C + "romi_furiosa_paleta.png", anchoFrame: 120, altoFrame: 149, anclaX: 64, escala: 1.25 },
  romi_tranquila_final:      { ruta: C + "romi_tranquila_final.png", anchoFrame: 117, altoFrame: 156, anclaX: 63, escala: 1.3 },
  romi_furiosa_final:        { ruta: C + "romi_furiosa_final.png", anchoFrame: 117, altoFrame: 155, anclaX: 58.5, escala: 1.25 },
  romi_tranquila_derrota:    { ruta: C + "romi_tranquila_derrota.png", anchoFrame: 111, altoFrame: 120, anclaX: 65, escala: 1.18 },
  romi_furiosa_derrota:      { ruta: C + "romi_furiosa_derrota.png", anchoFrame: 122, altoFrame: 121, anclaX: 64, escala: 1.18 }
};

// Imágenes sueltas de la interfaz (pantalla de título...).
export const INTERFAZ = {
  logo_titulo: { ruta: "assets/titulo/logo.png" }   // "VICENKU'S DAY"
};

// Poses sueltas de personajes (un único frame de 64x64). La clave es "<personaje>_<pose>";
// Personaje.ponerPose(nombre) usa "<clave>_<nombre>" si existe (si no, se queda como está);
// Personaje.sentar() es ponerPose("sentado").
export const POSES = {
  jugador_sentado: { ruta: "assets/personajes/vicenku_sentado.png" }, // en la silla gamer, mirando a la derecha
  sebas_sentado:   { ruta: "assets/personajes/sebas_sentado.png" },   // en su silla, mirando a la izquierda
  // Tareas de Vicenku (las usan las misiones con "pose", ver data/misiones.js)
  jugador_sarten:  { ruta: "assets/personajes/vicenku_sarten.png" },  // de frente, con la sartén de espaguetis
  jugador_comer:   { ruta: "assets/personajes/vicenku_comer.png" },   // de frente, sentado con el plato
  jugador_fregar:  { ruta: "assets/personajes/vicenku_fregar.png" },  // de frente, lavando un plato
  jugador_retrete: { ruta: "assets/personajes/vicenku_retrete.png" }, // sentado de perfil, pantalones bajados
  jugador_retrete_enfadado: { ruta: "assets/personajes/vicenku_retrete_enfadado.png" }, // igual, gritando a cámara con el puño en alto
  // Final 2: Vicenku se arranca el corazón (de frente). Ver cutscenes/finales.js
  jugador_corazon1: { ruta: "assets/personajes/vicenku_corazon1.png" },             // encogido, agarrándose el pecho
  jugador_corazon2: { ruta: "assets/personajes/vicenku_corazon2.png" },             // la mano hundida en el pecho, luz roja
  jugador_corazon3: { ruta: "assets/personajes/vicenku_corazon3.png" },             // brazo fuera con el corazón
  jugador_corazon3_vacia: { ruta: "assets/personajes/vicenku_corazon3_vacia.png" } // igual, sin el corazón (lo sustituye el sprite "corazon")
};
