// Mapa de teclas al estilo Deltarune. Añade teclas a cualquier acción sin tocar el resto del código.
export const TECLAS = {
  arriba: ["UP", "W"],
  abajo: ["DOWN", "S"],
  izquierda: ["LEFT", "A"],
  derecha: ["RIGHT", "D"],
  confirmar: ["Z", "ENTER"],   // interactuar / avanzar diálogo
  cancelar: ["X", "SHIFT"],    // correr (mantener) / saltar texto
  menu: ["C", "CTRL"],         // reservado para el menú
  equipo: ["I"],               // menú de equipo
  depuracion: ["F2"],          // muestra las cajas de colisión
  saltarMision: ["F3"],        // PRUEBAS: completa la misión actual al instante
  vaciarPaciencia: ["F4"],     // PRUEBAS: deja la paciencia de Romi a 0
  probarCombate: ["F5"],       // PRUEBAS: desde el menú, va directo al combate contra Romi (final 1)
  probarCombate2: ["F6"],       // PRUEBAS: desde el menú, va directo al combate contra Romi furiosa (final 2)
  probarMisiones: ["F8"]       // PRUEBAS: desde el menú, empieza directamente en la fase de misiones
};
