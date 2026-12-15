// Lista de misiones en orden. Solo hay una activa a la vez: al completarse, se activa la siguiente.
//
//  id:          identificador
//  titulo:      lo que se ve en el panel de la derecha
//  descripcion: texto pequeño debajo del título
//  objetivo:    id del objeto del mapa donde se cumple (lleva la flecha encima)
//  contador:    [hechas, total] opcional: añade "(hechas/total)" al título y suma 1 al completarla
//  tipo:        "mantener"    -> mantener Z delante del objetivo hasta llenar la barra
//               "interactuar" -> basta con pulsar Z una vez delante del objetivo
//  duracion:    (mantener) ms que hay que mantener Z en total; el progreso no se pierde al soltar
//  pose:        (mantener) { nombre, x, y, profundidad } opcional: mientras se mantiene Z, el jugador
//               usa la pose "jugador_<nombre>" (POSES en config/assets.js). Con x/y (plano) se le
//               coloca ahí (p. ej. sentado en el sillón); al soltar vuelve a donde estaba.
//  dialogoAlCompletar: diálogo (id del txt) que sale al completarla (opcional)
//  alCompletar: cutscene que se lanza al completarla, después del diálogo (opcional, ver src/cutscenes/)
export const MISIONES = [
  {
    id: "espaguetis",
    titulo: "Cocinarte los espaguetis",
    descripcion: "Mantén Z en la vitro",
    objetivo: "vitro",
    tipo: "mantener",
    pose: { nombre: "sarten" },
    duracion: 5000,
    dialogoAlCompletar: "espaguetis_listos"
  },
  {
    id: "comer",
    titulo: "Comer los espaguetis",
    descripcion: "Mantén Z en el sillón del salón",
    objetivo: "sillon",
    tipo: "mantener",
    pose: { nombre: "comer", x: 443, y: 300, profundidad: 40 },
    duracion: 5000,
    dialogoAlCompletar: "espaguetis_comidos"
  },
  {
    id: "fregar",
    titulo: "Fregar los platos",
    descripcion: "Mantén Z en el fregadero",
    objetivo: "fregadero",
    tipo: "mantener",
    pose: { nombre: "fregar" },
    duracion: 5000,
    dialogoAlCompletar: "platos_fregados"
  },
  {
    id: "bano",
    titulo: "Ir al baño",
    descripcion: "Usa el retrete",
    objetivo: "retrete",
    tipo: "interactuar",
    alCompletar: "ir_al_bano"
  },
  {
    id: "platos_sebas",
    titulo: "Lavar los platos de Sebas",
    descripcion: "Mantén Z en el fregadero",
    objetivo: "fregadero",
    tipo: "mantener",
    pose: { nombre: "fregar" },
    duracion: 6000,
    dialogoAlCompletar: "platos_sebas_fregados"
  },
  {
    id: "cama",
    titulo: "Hacer la cama",
    descripcion: "Mantén Z en tu cama",
    objetivo: "cama_vicenku",
    tipo: "mantener",
    duracion: 5000,
    dialogoAlCompletar: "cama_hecha"
  },
  {
    id: "leja_habitacion",
    titulo: "Ordenar las lejas",
    contador: [0, 2], // lejas hechas antes de esta / total: se ve "(0/2)" y al completarla "(1/2)"
    descripcion: "Mantén Z en la leja de tu habitación",
    objetivo: "leja_vicenku",
    tipo: "mantener",
    duracion: 4000,
    dialogoAlCompletar: "leja_ordenada"
  },
  {
    id: "leja_salon",
    titulo: "Ordenar las lejas",
    contador: [1, 2],
    descripcion: "Mantén Z en la leja del salón",
    objetivo: "leja_salon",
    tipo: "mantener",
    duracion: 4000,
    dialogoAlCompletar: "lejas_ordenadas",
    alCompletar: "fin_del_dia"
  }
  // Siguiente misión: por definir (día 2).
];
