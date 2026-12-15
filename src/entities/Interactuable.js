import { Sonido } from "../systems/Sonido.js";
import { Graficos } from "../systems/Graficos.js";

// Cualquier objeto del mapa con el que se puede interactuar pulsando Z delante de él.
//
// Definición (en coordenadas del mundo, ya escaladas):
//   { id, nombre, x, y, ancho, alto, textura, dialogo, solido = true, margen = 4, oculto = false }
//
// Diálogo: por defecto abre el diálogo con id "dialogo" (o el id del objeto si no se indica).
// Si en el txt existe "[id:repetir]", ese se usa a partir de la segunda vez.
//
// alElegir: ["cutscene_a", null, ...] -> si el diálogo tiene opciones ("> Sí"), lanza la
// cutscene que corresponde a la opción elegida (por posición; null = no hacer nada).
//
// variantes: [{ bandera, dialogo, alElegir, cutscene }, ...] -> si esa bandera del Estado está activa,
// se usan ese diálogo y ese alElegir en lugar de los normales (gana la primera que cumpla).
// Las banderas se activan desde las cutscenes con c.bandera("nombre").
// Si la variante tiene "cutscene", al interactuar se lanza esa cutscene en vez de un diálogo.
//
// recoger: { objeto, abrir, coger, obtenido, vacio, visible } -> objeto de equipo escondido (ver data/objetos.js).
//   visible (opcional): { textura, x, y, ancho, alto } en el plano; se dibuja encima del mueble hasta cogerlo.
//   abrir (opcional): diálogo con opciones; la 1ª opción ("> Abrirlo") sigue adelante.
//   coger: diálogo con opciones; la 1ª opción ("> Cogerla") lo añade al inventario y muestra "obtenido".
//   vacio: diálogo cuando ya lo has cogido. Si no lo coges, puedes volver más tarde.
//
// cutscene: "id" -> al interactuar se lanza esa cutscene en vez del diálogo (también vale en puertas).
//
// Para comportamientos especiales, crea una subclase y sobrescribe interactuar().
// La escena solo necesita que cualquier interactuable tenga "zona" y "interactuar()".
export class Interactuable {
  constructor(escena, def) {
    this.escena = escena;
    this.def = def;
    this.id = def.id;
    this.nombre = def.nombre || def.id;
    this.dialogo = def.dialogo || def.id;
    this.veces = 0;
    this.activo = true;

    this.rect = new Phaser.Geom.Rectangle(def.x, def.y, def.ancho, def.alto);
    const m = def.margen ?? 4;
    this.zona = new Phaser.Geom.Rectangle(def.x - m, def.y - m, def.ancho + m * 2, def.alto + m * 2);

    this.visual = this.crearVisual();
    this.objetoVisible = this.crearObjetoVisible();
    this.cuerpo = null;
    if (def.solido !== false) this.hacerSolido(true);
  }

  crearVisual() {
    const d = this.def;
    const visual = Graficos.crearVisualObjeto(this.escena, d.textura || d.id, d.x, d.y, d.ancho, d.alto, this.nombre);
    // Los objetos pegados a la pared van detrás; el resto se ordena por su base.
    visual.setDepth(d.profundidad ?? d.y + d.alto);
    // oculto: el mueble ya está pintado en el fondo de la habitación; solo queda su colisión e interacción.
    if (d.oculto) visual.setVisible(false);
    return visual;
  }

  // recoger.visible: { textura, x, y, ancho, alto } -> el objeto se ve encima del mueble hasta que lo coges.
  // Coordenadas ya escaladas (ConstructorMapa las escala). Si ya se recogió (partida cargada), no se dibuja.
  crearObjetoVisible() {
    const r = this.def.recoger;
    const v = r?.visible;
    if (!v || !this.escena.textures.exists(v.textura)) return null;
    if (this.escena.estado?.get(`recogido_${r.objeto}`, false)) return null;
    return this.escena.add
      .image(v.x, v.y, v.textura)
      .setOrigin(0, 0)
      .setDisplaySize(v.ancho, v.alto)
      .setDepth((this.def.profundidad ?? this.def.y + this.def.alto) + 1);
  }

  // Activa o desactiva la colisión del objeto.
  hacerSolido(solido) {
    if (solido && !this.cuerpo) {
      const r = this.rect;
      this.cuerpo = this.escena.add.zone(r.centerX, r.centerY, r.width, r.height);
      this.escena.physics.add.existing(this.cuerpo, true);
      this.escena.solidos.add(this.cuerpo);
    } else if (!solido && this.cuerpo) {
      this.escena.solidos.remove(this.cuerpo, true, true);
      this.cuerpo = null;
    }
  }

  // Variante activa según las banderas del Estado (o la configuración normal).
  configActual() {
    const v = (this.def.variantes || []).find((x) => this.escena.estado.get(x.bandera));
    return v
      ? { dialogo: v.dialogo || this.dialogo, alElegir: v.alElegir, cutscene: v.cutscene }
      : { dialogo: this.dialogo, alElegir: this.def.alElegir, cutscene: this.def.cutscene };
  }

  // Qué diálogo toca ahora.
  dialogoActual() {
    const base = this.configActual().dialogo;
    const repetir = `${base}:repetir`;
    if (this.veces > 0 && this.escena.dialogos.existe(repetir)) return repetir;
    return base;
  }

  // Devuelve una promesa que se cumple al terminar la interacción.
  async interactuar(jugador) {
    if (this.def.recoger) return this.interactuarRecoger();
    const { alElegir, cutscene: directa } = this.configActual();
    if (directa) return this.escena.lanzarCutscene(directa);
    const id = this.dialogoActual();
    this.veces++;
    const respuesta = await this.escena.cajaDialogo.mostrar(this.escena.dialogos.obtener(id));
    const cutscene = respuesta && alElegir?.[respuesta.indice];
    if (cutscene) await this.escena.lanzarCutscene(cutscene);
  }

  async interactuarRecoger() {
    const r = this.def.recoger;
    const caja = this.escena.cajaDialogo;
    const txt = (id) => this.escena.dialogos.obtener(id);
    if (this.escena.equipo.recogido(r.objeto)) return caja.mostrar(txt(r.vacio));
    if (r.abrir) {
      const abrir = await caja.mostrar(txt(r.abrir));
      if (abrir?.indice !== 0) return;
    }
    const coger = await caja.mostrar(txt(r.coger));
    if (coger?.indice !== 0) return;
    this.escena.equipo.anadir(r.objeto);
    this.objetoVisible?.destroy();
    this.objetoVisible = null;
    Sonido.tocar(this.escena, "objeto");
    await caja.mostrar(txt(r.obtenido));
  }
}
