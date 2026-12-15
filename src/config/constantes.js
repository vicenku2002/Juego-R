// Valores globales del juego. Cambiar aquí afecta a todo el proyecto.

// Resolución interna (la misma que Deltarune). El canvas se escala para llenar la ventana.
export const PANTALLA = { ancho: 640, alto: 480 };

// Los mapas se escriben en "unidades de plano" (los píxeles del dibujo original)
// y se multiplican por ESCALA al construirse en el mundo.
export const ESCALA = 3;

export const JUGADOR = {
  ancho: 36,          // tamaño visual del sprite
  alto: 64,
  escalaVisual: 1.5,  // tamaño en pantalla de los personajes (los pies no cambian). Cada personaje puede llevar su "escala" en assets.js
  piesAncho: 26,      // caja de colisión (solo los pies, como en Deltarune)
  piesAlto: 14,
  velocidadAndar: 180,
  velocidadCorrer: 300,
  alcanceInteraccion: 22 // distancia delante del jugador donde se buscan objetos
};

export const DIALOGO = {
  fuente: "\"Determination Mono\", \"Courier New\", monospace",
  tamanoFuente: 24,
  letrasPorSegundo: 30,
  pausaPuntuacion: 180, // ms extra tras , . ! ?
  maxLineas: 3,
  margen: 32,           // separación de la caja respecto al borde de la pantalla
  alto: 150
};

export const BOCADILLO = {
  fuente: "\"Determination Mono\", \"Courier New\", monospace",
  tamanoFuente: 14,
  anchoMax: 200,
  letrasPorSegundo: 35,
  duracionPorDefecto: 1800 // ms que se queda visible tras escribirse (si no espera a Z)
};

// Paciencia de Romi (barra rosa).
export const PACIENCIA = {
  maximo: 100,
  duracionMs: 90 * 1000,            // tiempo en bajar de lleno a 0 (1 minuto y medio)
  alAgotarse: "paciencia_agotada",  // cutscene que se lanza al llegar a 0
  // Se recupera manteniendo Z delante de estos objetos.
  puntosRecarga: ["escritorio_vicenku", "silla_vicenku"], // el PC y su silla
  recargaPorSegundo: 15,            // puntos de paciencia por segundo mientras se mantiene Z
  // Pose mientras se recarga: sentado en la silla gamer mirando al PC (mismo sitio que en conectarDiscord).
  // Al soltar Z vuelve a donde estaba. null = sin pose.
  poseRecarga: { nombre: "sentado", x: 186, y: 229, profundidad: 40, direccion: "derecha" }
};

// Ficheros de diálogo que se cargan al arrancar (carpeta /dialogos, sin extensión).
export const FICHEROS_DIALOGO = ["casa", "personajes", "historia", "combate_romi", "combate_romi_furiosa", "equipo", "eventos", "final2"];

// Capas de dibujo fijas. Los objetos del mundo usan su coordenada Y como profundidad.
export const CAPAS = {
  suelo: -10000,
  etiquetas: -9000,
  oscuridad: 90000, // zonas ocultas: tapan el mundo pero no la interfaz ni los bocadillos
  ui: 100000,
  depuracion: 200000
};
