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
  jugador: { ruta: null, color: 0x3f8fd8, anchoFrame: 36, altoFrame: 64, frames: 4 },
  sebas:   { ruta: null, color: 0x6abe30, anchoFrame: 36, altoFrame: 64, frames: 4 },
  sergio:  { ruta: null, color: 0xdf7126, anchoFrame: 36, altoFrame: 64, frames: 4 },
  romi:    { ruta: null, color: 0xd27d9c, anchoFrame: 36, altoFrame: 64, frames: 4 },
  // El corazón (alma) de Vicenku. forma: "corazon" hace que el placeholder sea un corazón rojo.
  corazon: { ruta: null, color: 0xff0000, anchoFrame: 16, altoFrame: 16, frames: 2, forma: "corazon", escala: 1 }
};

// Suelo y paredes de las habitaciones (placeholders de color plano por ahora).
export const ESCENARIO = {
  pared: 0x1a1a2e,
  paredBorde: 0x3b3b5c,
  bloqueado: 0x000000
};
