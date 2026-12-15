import { OBJETOS, BASE } from "../data/objetos.js";
import { Estado } from "./Estado.js";

// Inventario y equipo de Vicenku. Se guarda en el Estado de la partida (se borra con "Nueva partida").
//
//   const equipo = new Equipo(juego);
//   equipo.anadir("chaqueta_negra");
//   equipo.equipar("defensa1", "chaqueta_negra");
//   equipo.ataque  /  equipo.defensa
//
// Ranuras: "arma", "defensa1", "defensa2".
export const RANURAS = [
  { id: "arma", nombre: "ARMA", tipo: "arma" },
  { id: "defensa1", nombre: "DEFENSA", tipo: "defensa" },
  { id: "defensa2", nombre: "DEFENSA", tipo: "defensa" }
];

export class Equipo {
  constructor(juego) {
    this.estado = new Estado(juego);
  }

  get inventario() { return this.estado.get("equipo_inventario", []); }
  // Consumibles (se pueden repetir y se gastan al usarlos).
  get consumibles() { return this.estado.get("equipo_consumibles", []); }
  get ranuras() { return this.estado.get("equipo_ranuras", { arma: null, defensa1: null, defensa2: null }); }

  tiene(id) { return this.inventario.includes(id); }

  // ¿Se ha recogido ya del mapa? (aunque se haya gastado)
  recogido(id) { return this.estado.get(`recogido_${id}`, false); }

  anadir(id) {
    if (!OBJETOS[id]) return console.warn(`[Equipo] No existe el objeto "${id}"`);
    this.estado.set(`recogido_${id}`, true);
    if (OBJETOS[id].tipo === "consumible") return this.estado.set("equipo_consumibles", [...this.consumibles, id]);
    if (!this.tiene(id)) this.estado.set("equipo_inventario", [...this.inventario, id]);
  }

  // Pone un objeto en una ranura (null = vaciarla). Si estaba en otra ranura, se mueve.
  equipar(ranura, id) {
    const r = { ...this.ranuras };
    if (id) for (const k of Object.keys(r)) if (r[k] === id) r[k] = null;
    r[ranura] = id;
    this.estado.set("equipo_ranuras", r);
  }

  // Gasta un consumible (el que esté en esa posición de la lista). Devuelve su id.
  gastar(indice) {
    const lista = [...this.consumibles];
    const [id] = lista.splice(indice, 1);
    this.estado.set("equipo_consumibles", lista);
    return id;
  }

  // ¿En qué ranura está equipado? (o null)
  ranuraDe(id) {
    return Object.entries(this.ranuras).find(([, v]) => v === id)?.[0] ?? null;
  }

  // Objetos del inventario que caben en una ranura.
  objetosPara(tipo) {
    return this.inventario.filter((id) => OBJETOS[id].tipo === tipo);
  }

  get equipados() { return Object.values(this.ranuras).filter(Boolean).map((id) => OBJETOS[id]); }
  get ataque() { return BASE.ataque + this.equipados.reduce((t, o) => t + (o.ataque || 0), 0); }
  get defensa() { return BASE.defensa + this.equipados.reduce((t, o) => t + (o.defensa || 0), 0); }

  // Para el combate: multiplicador de tu daño y daño que recibes tras la defensa.
  get multiplicadorAtaque() { return this.ataque / BASE.ataque; }
  reducirDanio(danio) {
    return Math.max(1, Math.round(danio * (1 - 0.06 * this.defensa)));
  }
}
