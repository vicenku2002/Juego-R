// Mapa de la casa, copiado del plano dibujado (Mapa.png, 800x600).
// TODAS las coordenadas están en píxeles del plano; ConstructorMapa las multiplica por ESCALA.
// Para retocar algo basta con abrir el plano en un editor de imagen y leer las coordenadas.
//
//  habitaciones: suelos visibles (solo decoración)
//  paredes:      líneas [x1, y1, x2, y2] que se convierten en muros de grosor "grosorPared"
//  bloques:      rectángulos macizos (habitaciones a las que no se puede entrar)
//  objetos:      interactuables (los rojos del plano). solido:false para los que están en la pared
//  puertas:      cerrada:true bloquea y dice "está cerrada"; cerrada:false es un hueco de paso
//  npcs:         personajes del mapa
//  disparadores: zonas que lanzan algo al pisarlas (p. ej. una cutscene)
//  cutsceneInicial: cutscene que se lanza al entrar al mapa por primera vez
//  zonasOcultas: rectángulos [x, y, ancho, alto] en negro hasta que una puerta con "revela" se abra

// Bandera que se activa al abrir la puerta de la habitación de Vicenku (los de fuera no hablan hasta entonces).
const PUERTA_ABIERTA = "puerta_puerta_vicenku_abierta";

export const MAPA_CASA = {
  id: "casa",
  limites: { x: 60, y: 70, ancho: 480, alto: 420 },
  grosorPared: 4,
  // El jugador empieza tumbado en su cama; la cutscene "despertar" lo levanta.
  inicio: { x: 146, y: 130, direccion: "abajo" },
  cutsceneInicial: "despertar",

  habitaciones: [
    { nombre: "Habitación Vicenku", x: 97, y: 104, ancho: 125, alto: 178, color: 0x4a5a7a },
    { nombre: "Hab Sebas", x: 222, y: 106, ancho: 120, alto: 116, color: 0x5a4a6a },
    { nombre: "Pasillo", x: 222, y: 222, ancho: 120, alto: 60, color: 0x6a5a4a },
    { nombre: "Baño", x: 286, y: 282, ancho: 56, alto: 79, color: 0x4a6a7a },
    { nombre: "Cocina", x: 209, y: 361, ancho: 135, alto: 56, color: 0x6a6a5a },
    { nombre: "Salón", x: 342, y: 224, ancho: 156, alto: 137, color: 0x5a6a4a },
    { nombre: "", x: 344, y: 361, ancho: 84, alto: 98, color: 0x5a6a4a }
  ],

  paredes: [
    // Habitación Vicenku
    [97, 104, 222, 104],
    [97, 104, 97, 282],
    [97, 282, 169, 282],
    [222, 104, 222, 247],   // hueco 247-272: puerta al pasillo
    [222, 272, 222, 282],
    // Habitación Sebas
    [222, 106, 342, 106],
    [222, 222, 237, 222],   // hueco 237-260: puerta al pasillo
    [260, 222, 342, 222],
    // Pasillo / salón
    [342, 222, 342, 238],   // hueco 238-269: paso al salón
    [342, 269, 342, 369],   // pared baño-salón; hueco 369-405: paso cocina-salón
    // Baño
    [286, 282, 301, 282],   // hueco 301-329: puerta del baño
    [329, 282, 342, 282],
    // Cocina
    [209, 361, 342, 361],
    [209, 361, 209, 417],
    [209, 417, 344, 417],
    // Salón
    [498, 224, 498, 361],
    [428, 361, 498, 361],
    [428, 361, 428, 428],   // hueco 428-458: puerta de la calle
    [428, 458, 428, 459],
    [344, 459, 428, 459],
    [344, 405, 344, 459]
  ],

  // Fondos pintados (ver FONDOS en config/assets.js). x, y: esquina superior izquierda en el plano.
  fondos: [
    { clave: "fondo_pasillo", x: 220, y: 222 },
    { clave: "fondo_habitacion_vicenku", x: 94, y: 70, suelo: [114, 180, 50, 60] },
    { clave: "fondo_habitacion_sebas", x: 220, y: 74, suelo: [268, 151, 20, 30] },
    { clave: "fondo_salon", x: 340, y: 198, profundidad: 224, suelo: [370, 308, 40, 40] }, // su pared alta (con la puerta de Sergio) tapa el bloque de Sergio
    { clave: "fondo_salon_entrada", x: 340, y: 357 },
    { clave: "fondo_bano", x: 284, y: 266, profundidad: 282 }, // su pared tapa la parte de abajo del pasillo
    { clave: "fondo_cocina", x: 207, y: 343, profundidad: 361 } // su pared alta tapa un poco la ducha
  ],

  bloques: [
    { nombre: "Hab Sergio", x: 342, y: 104, ancho: 158, alto: 120 },
    { nombre: "hab alejandro", x: 169, y: 282, ancho: 117, alto: 79 }
  ],

  objetos: [
    // Habitación Vicenku
    { id: "cama_vicenku", nombre: "Cama", x: 99, y: 106, ancho: 93, alto: 44, oculto: true },
    { id: "mesita_vicenku", nombre: "Mesita", x: 99, y: 150, ancho: 23, alto: 18, oculto: true,
      recoger: { objeto: "llavero_espada", abrir: "mesita_buscar", coger: "mesita_llavero", obtenido: "obtener_llavero", vacio: "mesita_vicenku_vacia" } },
    { id: "leja_vicenku", nombre: "Estantería", x: 206, y: 107, ancho: 16, alto: 75, oculto: true,
      recoger: { objeto: "monster_original", coger: "leja_vicenku_monster", obtenido: "obtener_monster_original", vacio: "leja_vicenku",
        visible: { textura: "lata_monster_original", x: 210, y: 148, ancho: 6, alto: 14 } } },
    {
      id: "escritorio_vicenku", nombre: "Escritorio y PC", x: 196, y: 185, ancho: 26, alto: 61, oculto: true,
      variantes: [
        { bandera: "romi_conectada", dialogo: "pc_romi_conectada" },
        // Tras quedar con Romi, el PC ofrece sentarse y conectarse a Discord.
        { bandera: "discord_pendiente", dialogo: "pc_discord", alElegir: ["conectar_discord", null] }
      ]
    },
    {
      id: "silla_vicenku", nombre: "Silla", x: 176, y: 214, ancho: 18, alto: 20, recorteArriba: 16, oculto: true,
      variantes: [
        { bandera: "romi_conectada", dialogo: "pc_romi_conectada" },
        { bandera: "discord_pendiente", dialogo: "pc_discord", alElegir: ["conectar_discord", null] }
      ]
    },
    { id: "armario_vicenku", nombre: "Armario", x: 99, y: 256, ancho: 91, alto: 26, oculto: true,
      recoger: { objeto: "chaqueta_negra", abrir: "armario_abrir", coger: "armario_chaqueta", obtenido: "obtener_chaqueta", vacio: "armario_vicenku_vacio" } },
    // Radio: pone música (ver musicaAmbiente abajo). Se apaga y enciende desde su diálogo.
    { id: "radio_vicenku", nombre: "Radio", x: 174, y: 154, ancho: 15, alto: 10, margen: 6, oculto: true,
      dialogo: "radio_apagar", alElegir: ["radio_apagar", null],
      variantes: [{ bandera: "radio_apagada", dialogo: "radio_encender", alElegir: ["radio_encender", null] }] },
    { id: "dibujo_pared", nombre: "Dibujo", x: 98, y: 192, ancho: 8, alto: 24, solido: false, margen: 6, oculto: true },

    // Habitación Sebas
    { id: "escritorio_sebas", nombre: "Escritorio", x: 224, y: 108, ancho: 21, alto: 58, oculto: true,
      recoger: { objeto: "monster_mango", coger: "escritorio_sebas_monster", obtenido: "obtener_monster_mango", vacio: "escritorio_sebas_vacio",
        visible: { textura: "lata_monster_mango", x: 237, y: 138, ancho: 6, alto: 14 } } },
    { id: "silla_sebas", nombre: "Silla", x: 247, y: 132, ancho: 16, alto: 18, recorteArriba: 6, dialogo: "silla_sebas", oculto: true },
    { id: "leja_sebas", nombre: "Estantería", x: 224, y: 172, ancho: 15, alto: 48, oculto: true },
    { id: "cama_sebas", nombre: "Cama", x: 299, y: 106, ancho: 41, alto: 82, oculto: true },
    { id: "armario_sebas", nombre: "Armario", x: 260, y: 198, ancho: 80, alto: 22, oculto: true },

    // Baño
    { id: "lavabo", nombre: "Lavabo", x: 288, y: 291, ancho: 12, alto: 17, oculto: true },
    { id: "retrete", nombre: "Retrete", x: 288, y: 322, ancho: 16, alto: 16, oculto: true },
    { id: "ducha", nombre: "Ducha", x: 288, y: 339, ancho: 52, alto: 20, oculto: true },

    // Cocina
    { id: "poyete", nombre: "Poyete", x: 211, y: 362, ancho: 130, alto: 17, oculto: true },
    { id: "fregadero", nombre: "Fregadero", x: 211, y: 396, ancho: 53, alto: 19, oculto: true },
    // alElegir: cutscene que se lanza según la opción elegida (índice 0 = primera opción, null = nada)
    { id: "vitro", nombre: "Vitro", x: 264, y: 396, ancho: 27, alto: 19, oculto: true, alElegir: ["cocinar_espaguetis", null],
      variantes: [{ bandera: "espaguetis_hechos", dialogo: "vitro_hecha" }] },
    { id: "microondas", nombre: "Microondas", x: 291, y: 396, ancho: 25, alto: 19, oculto: true },
    { id: "nevera", nombre: "Nevera", x: 316, y: 388, ancho: 26, alto: 27, oculto: true },

    // Salón
    { id: "mesa_sillas", nombre: "Mesa con sillas", x: 416, y: 227, ancho: 78, alto: 44, oculto: true },
    { id: "sillon", nombre: "Sillón", x: 431, y: 280, ancho: 24, alto: 24, recorteArriba: 4, oculto: true },
    { id: "mesita_salon", nombre: "Mesita", x: 430, y: 308, ancho: 25, alto: 43, oculto: true,
      recoger: { objeto: "monster_blanco", coger: "mesita_salon_monster", obtenido: "obtener_monster_blanco", vacio: "mesita_salon",
        visible: { textura: "lata_monster_blanco", x: 440, y: 326, ancho: 7, alto: 14 } } },
    { id: "sofa", nombre: "Sofá", x: 469, y: 288, ancho: 28, alto: 72, recorteArriba: 2, oculto: true },
    { id: "television", nombre: "Televisión", x: 344, y: 296, ancho: 24, alto: 63, oculto: true },
    { id: "armario_limpieza", nombre: "Armario limpieza", x: 406, y: 360, ancho: 21, alto: 54, oculto: true },
    { id: "leja_salon", nombre: "Leja", x: 346, y: 418, ancho: 8, alto: 34, oculto: true,
      recoger: { objeto: "gorrito_lana", coger: "leja_salon_gorrito", obtenido: "obtener_gorrito", vacio: "leja_salon_vacia" } },
    // Cubo de basura bajo el fregadero (no bloquea el paso).
    { id: "basura", nombre: "Basura", x: 214, y: 380, ancho: 13, alto: 15, solido: false, oculto: true }
  ],

  // Música que sale de un objeto y baja de volumen al alejarse (ver systems/MusicaAmbiente.js).
  musicaAmbiente: [
    { musica: "radio", objeto: "radio_vicenku", cerca: 40, lejos: 230, apagada: "radio_apagada" }
  ],

  puertas: [
    {
      id: "puerta_vicenku", x: 220, y: 247, ancho: 5, alto: 25, dialogo: "puerta_vicenku", sePuedeAbrir: true, revela: "resto_casa",
      // En el final 2, el corazón golpea la puerta en vez de abrirla.
      variantes: [{ bandera: "final_corazon", cutscene: "golpear_puerta" }]
    },
    { id: "puerta_sebas", x: 237, y: 220, ancho: 23, alto: 4, cerrada: false },
    { id: "puerta_bano", x: 301, y: 280, ancho: 28, alto: 4, cerrada: false },
    { id: "puerta_alejandro", x: 235, y: 278, ancho: 28, alto: 5, dialogo: "puerta_alejandro" },
    // Al llamar, Sergio se asoma y te hace una peineta (ver cutscenes/eventos.js).
    { id: "puerta_sergio", x: 368, y: 222, ancho: 30, alto: 5, dialogo: "puerta_sergio", cutscene: "sergio_asoma", oculto: true }, // pintada en la pared del salón
    { id: "puerta_calle", x: 425, y: 428, ancho: 6, alto: 30, dialogo: "puerta_calle" }
  ],

  // Todo menos la habitación de Vicenku está en negro hasta abrir su puerta.
  zonasOcultas: [
    {
      id: "resto_casa",
      rects: [
        [0, 0, 95, 600],     // izquierda
        [225, 0, 575, 600],  // derecha (desde la puerta)
        [95, 0, 130, 76],    // arriba (deja ver la pared del fondo pintada)
        [95, 289, 130, 311]  // abajo
      ]
    }
  ],

  npcs: [
    // Sebas está siempre sentado en su silla jugando al Geometry Dash (bocadillos de [sebas_geometry]).
    { id: "sebas", nombre: "Sebas", x: 254, y: 149, direccion: "izquierda", profundidad: 40, sentado: true,
      ambiente: { dialogo: "sebas_geometry", min: 900, max: 2200, duracion: 700, letrasPorSegundo: 60, bandera: PUERTA_ABIERTA, sonido: "teclas" } },
    // Sergio está siempre encerrado en su cuarto; solo se le "oye" en bocadillos.
    // Sus frases salen de [sergio_ambiente] en dialogos/personajes.txt.
    {
      id: "sergio", nombre: "Sergio", x: 383, y: 242, oculto: true, // y por debajo de la puerta para que el bocadillo salga junto a ella
      ambiente: { dialogo: "sergio_ambiente", min: 5000, max: 12000, bandera: PUERTA_ABIERTA }
    },
    // Romi habla desde el PC (está en Discord). Solo habla mientras "romi_conectada" esté activa.
    {
      id: "romi", nombre: "Romi", x: 208, y: 222, oculto: true,
      ambiente: { dialogo: "romi_ambiente", min: 2500, max: 6000, bandera: "romi_conectada", letrasPorSegundo: 60 }
    }
  ],

  disparadores: [
    // Al entrar por primera vez al salón desde el pasillo se lanza la cutscene de prueba.
    // Desactivada por ahora. Quita las // para volver a activarla.
    // { id: "entrar_salon", x: 352, y: 236, ancho: 10, alto: 36, cutscene: "demo_salon", unaVez: true }
  ]
};
