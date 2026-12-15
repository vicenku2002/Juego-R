import { Sonido } from "./Sonido.js";
import { ESCALA } from "../config/constantes.js";
import { MISIONES } from "../data/misiones.js";
import { PanelMision } from "../ui/PanelMision.js";
import { FlechaObjetivo } from "../ui/FlechaObjetivo.js";
import { BarraProgreso } from "../ui/BarraProgreso.js";

// Gestor de misiones: una sola activa a la vez, en el orden de data/misiones.js.
// Guarda en el Estado cuál está activa y el progreso de las de tipo "mantener".
//
// Uso desde una cutscene: c.mision("espaguetis")  -> activa esa misión.
export class Misiones {
  constructor(escena) {
    this.escena = escena;
    this.panel = new PanelMision(escena);
    this.flecha = new FlechaObjetivo(escena);
    this.barra = new BarraProgreso(escena);
    this.activa = null;

    const guardada = escena.estado.get("mision_activa");
    if (guardada) this.activar(guardada, true);
  }

  // Activa la misión con ese id (las demás quedan inactivas).
  activar(id, sinAnimacion = false) {
    const m = MISIONES.find((x) => x.id === id);
    if (!m) return console.warn(`[Misiones] No existe la misión "${id}"`);
    this.activa = m;
    this.escena.estado.set("mision_activa", id);
    this.panel.mostrar(m, sinAnimacion);
    this.objetivo = this.buscarObjetivo(m.objetivo);
    this.flecha.apuntar(this.objetivo);
    this.barra.colocarSobre(this.objetivo);
    this.barra.valor(this.progreso);
  }

  buscarObjetivo(id) {
    return this.escena.mapa.interactuables.find((o) => o.id === id) || null;
  }

  get progreso() {
    return this.activa ? this.escena.estado.get(`mision_progreso_${this.activa.id}`, 0) : 0;
  }

  // ¿Este interactuable es el objetivo de una misión de "mantener"? (entonces Z no abre su diálogo)
  esObjetivoMantener(objeto) {
    return this.activa?.tipo === "mantener" && objeto === this.objetivo;
  }

  // Se llama cada fotograma desde la escena.
  actualizar(delta, zonaDelante, manteniendo) {
    const m = this.activa;
    if (!m || !this.objetivo || m.tipo !== "mantener") return;
    // Con la pose puesta el jugador puede estar en otro sitio (p. ej. sentado en el sillón):
    // cuenta como "delante" mientras siga manteniendo Z.
    const delante = !!this.poseGuardada || Phaser.Geom.Intersects.RectangleToRectangle(zonaDelante, this.objetivo.zona);
    this.barra.setVisible(delante || (this.progreso > 0 && this.progreso < 1));
    this.actualizarPose(m, delante && manteniendo);
    if (!delante || !manteniendo) return;

    const nuevo = Math.min(1, this.progreso + delta / m.duracion);
    this.escena.estado.set(`mision_progreso_${m.id}`, nuevo);
    this.barra.valor(nuevo);
    if (nuevo >= 1) this.completar();
  }

  // Pose de la tarea mientras se mantiene Z (campo "pose" de la misión, ver data/misiones.js).
  // Al soltar (o al completarla) vuelve a dejar al jugador como y donde estaba.
  actualizarPose(m, activa) {
    const j = this.escena.jugador;
    if (activa && m?.pose && !this.poseGuardada) {
      if (!j.ponerPose || !j.scene.textures.exists(`${j.clave}_${m.pose.nombre}`)) return;
      this.poseGuardada = { x: j.x, y: j.y, direccion: j.direccion, extra: j.profundidadExtra, cuerpo: j.body.enable };
      j.body.setVelocity(0, 0);
      j.guiado = true; // quieto mientras hace la tarea
      if (m.pose.x !== undefined) {
        j.body.enable = false;
        j.setPosition(m.pose.x * ESCALA, m.pose.y * ESCALA);
      }
      j.profundidadExtra = m.pose.profundidad ?? 0;
      j.ponerPose(m.pose.nombre);
      this.flecha.g.setVisible(false); // que no le tape la cara mientras hace la tarea
    } else if (!activa && this.poseGuardada) {
      const g = this.poseGuardada;
      this.poseGuardada = null;
      j.quitarPose();
      j.setPosition(g.x, g.y);
      j.body.enable = g.cuerpo;
      j.body.reset(g.x, g.y);
      j.profundidadExtra = g.extra;
      j.guiado = false;
      j.mirar(g.direccion);
      if (this.objetivo) this.flecha.g.setVisible(true);
    }
  }

  // Para misiones de tipo "interactuar": la escena avisa cuando se interactúa con algo.
  // Devuelve true si era el objetivo (entonces no se abre el diálogo normal del objeto).
  alInteractuar(objeto) {
    if (this.activa?.tipo !== "interactuar" || objeto !== this.objetivo) return false;
    this.completar();
    return true;
  }

  // Quita la misión activa sin completarla (p. ej. al empezar un final).
  ocultar() {
    if (!this.activa) return;
    this.actualizarPose(this.activa, false);
    this.activa = null;
    this.objetivo = null;
    this.escena.estado.set("mision_activa", null);
    this.flecha.apuntar(null);
    this.barra.setVisible(false);
    this.panel.ocultar();
  }

  async completar() {
    const m = this.activa;
    this.actualizarPose(m, false);
    this.activa = null;
    this.objetivo = null;
    this.escena.estado.set("mision_activa", null);
    this.escena.estado.set(`mision_${m.id}_completada`, true);
    this.flecha.apuntar(null);
    this.barra.setVisible(false);
    Sonido.tocar(this.escena, "mision");
    const panel = this.panel.completar();
    if (m.dialogoAlCompletar) {
      await this.escena.lanzarCutscene((c) => c.dialogo(m.dialogoAlCompletar));
    }
    await panel;

    if (m.alCompletar) await this.escena.lanzarCutscene(m.alCompletar);

    // La siguiente de la lista (si la hay y no la ha activado ya la cutscene).
    const siguiente = MISIONES[MISIONES.indexOf(m) + 1];
    if (siguiente && !this.activa) this.activar(siguiente.id);
  }
}
