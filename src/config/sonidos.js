// Efectos de sonido. Cada id es un fichero assets/sonidos/<id>.wav (generados con herramientas/generar_sonidos.py).
// Para cambiar un sonido, sustituye su .wav por otro con el mismo nombre (o cambia la ruta aquí).
// volumen: 0 a 1.
export const VOLUMEN_GENERAL = 0.6;

// Música (bucles largos). Se cargan como assets/musica/<id>.wav; sustituye el .wav para cambiar la canción.
// respaldo: fichero que se usa si "ruta" no existe (p. ej. en la web, donde no se suben los mp3 de Vicente).
export const MUSICAS = {
  radio: { volumen: 0.25 },  // "Calle sin farolas", la radio de la habitación de Vicenku
  despertador: { ruta: "assets/musica/despertador.mp3", volumen: 0.8 }, // alarma del móvil al despertar (archivo de Vicente)
  // Combates de los finales 1 y 2, en bucle. Los mp3 son de Vicente (no se suben al repo); si faltan,
  // suenan los temas originales generados con herramientas/generar_musica_combate.py.
  combate_romi: { ruta: "assets/musica/combate_romi.mp3", respaldo: "assets/musica/combate_romi_original.wav", volumen: 0.6 },
  combate_romi_furiosa: { ruta: "assets/musica/combate_romi_furiosa.mp3", respaldo: "assets/musica/combate_romi_furiosa_original.wav", volumen: 0.6 }
};

export const SONIDOS = {
  // Interfaz
  texto:          { volumen: 0.35 },  // cada letra de la caja de diálogo
  bocadillo:      { volumen: 0.25 },  // letras de los bocadillos
  menu_mover:     { volumen: 0.5 },
  menu_confirmar: { volumen: 0.5 },
  menu_cancelar:  { volumen: 0.5 },
  objeto:         { volumen: 0.6 },   // coger un objeto
  mision:         { volumen: 0.6 },   // misión completada
  vibrar_movil:   { volumen: 0.6 },
  mensaje_recibido: { volumen: 0.5 }, // chat del móvil
  mensaje_enviado:  { volumen: 0.5 },
  // Mundo
  paso:           { volumen: 0.25 },
  puerta_abrir:   { volumen: 0.6 },
  puerta_cerrar:  { volumen: 0.7 },
  llamar_puerta:  { volumen: 0.7 },
  teclas:         { volumen: 0.2 },   // Sebas jugando
  golpe_puerta:   { volumen: 0.8 },
  // Combate
  ataque:         { volumen: 0.6 },
  golpe_enemigo:  { volumen: 0.6 },
  golpe_recibido: { volumen: 0.6 },
  fallo:          { volumen: 0.5 },
  curar:          { volumen: 0.6 },
  piedad:         { volumen: 0.5 },
  defender:       { volumen: 0.5 },
  cadenas:        { volumen: 0.6 },
  cadenas_romper: { volumen: 0.7 },
  mordisco:       { volumen: 0.8 },
  aviso:          { volumen: 0.4 },
  derrota:        { volumen: 0.6 },
  victoria:       { volumen: 0.6 },
  corazon_romper: { volumen: 0.7 }
};
