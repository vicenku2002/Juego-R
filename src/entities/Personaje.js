import { JUGADOR } from "../config/constantes.js";
import { Graficos } from "../systems/Graficos.js";
import { PERSONAJES } from "../config/assets.js";

// Base de cualquier personaje que anda por el mapa (jugador y NPC).
// El origen está en los pies, así la coordenada Y sirve para ordenar quién se dibuja delante.
export class Personaje extends Phaser.Physics.Arcade.Sprite {
  constructor(escena, x, y, clave, opciones = {}) {
    super(escena, x, y, clave, Graficos.frameQuieto(clave, opciones.direccion || "abajo"));
    this.clave = clave;
    this.direccion = opciones.direccion || "abajo";
    this.nombre = opciones.nombre || clave;
    this.objetivo = null; // movimiento guiado (cutscenes)
    this.profundidadExtra = 0; // para dibujarlo por encima de algo (p. ej. tumbado en la cama)
    this.pose = null;          // pose de un frame puesta ("sentado", "sarten"...; ver ponerPose)

    escena.add.existing(this);
    escena.physics.add.existing(this);
    this.setOrigin(0.5, 1);
    const escala = PERSONAJES[clave]?.escala ?? JUGADOR.escalaVisual;
    this.setScale(escala);

    // Colisión solo en los pies. Phaser multiplica el cuerpo por la escala, así que se divide
    // para que los pies midan lo mismo en el mundo aunque el dibujo sea más grande.
    const anchoPies = (opciones.piesAncho || JUGADOR.piesAncho) / escala;
    const altoPies = (opciones.piesAlto || JUGADOR.piesAlto) / escala;
    this.body.setSize(anchoPies, altoPies);
    this.body.setOffset((this.width - anchoPies) / 2, this.height - altoPies);
  }

  // Cambia la dirección y pone la animación adecuada.
  mirar(direccion, andando = false) {
    if (this.pose) {
      // Con una pose no se gira: la conserva. Si echa a andar, la quita.
      if (!andando) { this.direccion = direccion; return; }
      this.levantarse();
    }
    this.direccion = direccion;
    if (andando) {
      this.anims.play(`${this.clave}_andar_${direccion}`, true);
    } else {
      this.anims.stop();
      this.setFrame(Graficos.frameQuieto(this.clave, direccion));
    }
  }

  // Pone una pose de un solo frame: la textura "<clave>_<nombre>" (ver POSES en config/assets.js).
  // Si no existe ese PNG no cambia nada. Devuelve true si la ha puesto.
  ponerPose(nombre) {
    const textura = `${this.clave}_${nombre}`;
    if (!this.scene.textures.exists(textura)) return false;
    this.anims.stop();
    this.setTexture(textura);
    this.pose = nombre;
    return true;
  }

  // Quita la pose y vuelve a su sprite normal, mirando a donde miraba.
  quitarPose() {
    if (!this.pose) return;
    this.pose = null;
    this.setTexture(this.clave, Graficos.frameQuieto(this.clave, this.direccion));
  }

  // Sentado en su silla (pose "sentado": Vicenku mira a la derecha, Sebas a la izquierda).
  sentar(valor = true) {
    if (valor) this.ponerPose("sentado");
    else this.quitarPose();
  }

  get sentado() { return !!this.pose; }

  levantarse() { this.quitarPose(); }

  // Mira hacia otro objeto o punto.
  mirarHacia(objetivo) {
    const dx = objetivo.x - this.x;
    const dy = objetivo.y - this.y;
    if (Math.abs(dx) > Math.abs(dy)) this.mirar(dx < 0 ? "izquierda" : "derecha");
    else this.mirar(dy < 0 ? "arriba" : "abajo");
  }

  // Elige la dirección a partir de un vector de movimiento.
  direccionDesde(vx, vy) {
    if (vx === 0 && vy === 0) return this.direccion;
    // Si se mueve en diagonal, mantiene la dirección actual si es una de las dos componentes (como Deltarune).
    const opciones = [];
    if (vy < 0) opciones.push("arriba");
    if (vy > 0) opciones.push("abajo");
    if (vx < 0) opciones.push("izquierda");
    if (vx > 0) opciones.push("derecha");
    return opciones.includes(this.direccion) ? this.direccion : opciones[0];
  }

  // Camina hasta (x, y) ignorando colisiones. Devuelve una promesa que se cumple al llegar.
  andarHasta(x, y, velocidad = JUGADOR.velocidadAndar) {
    if (this.objetivo) this.objetivo.resolver();
    return new Promise((resolver) => {
      this.objetivo = { x, y, velocidad, resolver };
    });
  }

  preUpdate(tiempo, delta) {
    super.preUpdate(tiempo, delta);
    if (this.objetivo) this.avanzarHaciaObjetivo(delta);
    this.setDepth(this.y + this.profundidadExtra); // origen en los pies: se ordena por los pies
  }

  avanzarHaciaObjetivo(delta) {
    const o = this.objetivo;
    const dx = o.x - this.x;
    const dy = o.y - this.y;
    const dist = Math.hypot(dx, dy);
    const paso = (o.velocidad * delta) / 1000;

    this.body.setVelocity(0, 0);
    if (dist <= paso) {
      this.setPosition(o.x, o.y);
      this.body.reset(o.x, o.y);
      this.mirar(this.direccion);
      this.objetivo = null;
      o.resolver();
      return;
    }
    const vx = dx / dist;
    const vy = dy / dist;
    this.setPosition(this.x + vx * paso, this.y + vy * paso);
    this.body.reset(this.x, this.y);
    const dir = Math.abs(vx) > Math.abs(vy) ? (vx < 0 ? "izquierda" : "derecha") : vy < 0 ? "arriba" : "abajo";
    this.mirar(dir, true);
    this.anims.timeScale = Math.max(1, o.velocidad / JUGADOR.velocidadAndar); // patas más rápidas si corre
  }

  // Rectángulo de los pies en coordenadas del mundo.
  get pies() {
    return new Phaser.Geom.Rectangle(this.body.x, this.body.y, this.body.width, this.body.height);
  }
}
