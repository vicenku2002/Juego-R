// Objetos de equipo. Se consiguen en el mapa (ver "recoger" en data/mapas/casa.js) y se equipan con la tecla I.
//
//  tipo:     "arma" (1 ranura), "defensa" (2 ranuras) o "consumible" (se usa en combate con OBJETO y se gasta)
//  cura:     (consumible) vida que recupera; su texto al usarlo es [usar_<id>] en dialogos/equipo.txt
//  ataque:   puntos de ataque extra (el ataque base es 10: +2 = un 20% más de daño)
//  defensa:  puntos de defensa (cada punto quita un 6% del daño recibido; mínimo 1 de daño)
//  sprite:   PREPARADO PARA EL FUTURO: textura que cambiará el aspecto de Vicenku al equiparlo
export const OBJETOS = {
  chaqueta_negra: {
    nombre: "Chaqueta negra",
    tipo: "defensa",
    defensa: 2,
    descripcion: "Negra y muy chulona. Con ella puesta, cualquiera parece invencible.",
    sprite: null
  },
  gorrito_lana: {
    nombre: "Gorrito de lana",
    tipo: "defensa",
    defensa: 1,
    descripcion: "Calentito y suave. Protege las orejas y un poco el orgullo.",
    sprite: null
  },
  llavero_espada: {
    nombre: "Llavero Matadragones",
    tipo: "arma",
    ataque: 2,
    descripcion: "Un llavero con una espada enorme, demasiado grande para ser una espada. Por suerte, es de bolsillo.",
    sprite: null
  }
};

// ---------- Consumibles ----------
Object.assign(OBJETOS, {
  monster_original: {
    nombre: "Monster Original",
    tipo: "consumible",
    cura: 20,
    descripcion: "El de toda la vida. Sabe a energía y a malas decisiones."
  },
  monster_blanco: {
    nombre: "Monster Blanco",
    tipo: "consumible",
    cura: 20,
    descripcion: "Sin azúcar. Casi saludable. Casi."
  },
  monster_mango: {
    nombre: "Monster Mango Loco",
    tipo: "consumible",
    cura: 20,
    descripcion: "Robado de la mesa de Sebas. Sabe mejor por eso."
  }
});

// Valores base de Vicenku (sin equipo).
export const BASE = { ataque: 10, defensa: 0 };
