import { Sonido } from "../systems/Sonido.js";
import { Ajustes } from "../systems/Ajustes.js";
import { CAPAS, DIALOGO, PANTALLA } from "../config/constantes.js";

// Caja de diálogo grande al estilo Deltarune: negra con borde blanco, texto que aparece
// letra a letra y frases que empiezan por "* ".
//  - Z / Enter: pasa a la siguiente caja cuando el texto ha terminado.
//  - X / Shift: muestra todo el texto de golpe.
// Se coloca abajo, o arriba si el jugador está en la mitad inferior de la pantalla.
//
// Si una caja tiene opciones ("> Sí" en el txt), al terminar de escribirse aparecen abajo con el
// corazón: flechas para elegir y Z para confirmar.
//
// Uso: const respuesta = await escena.cajaDialogo.mostrar(cajas)
//   (cajas = lo que devuelve Dialogos.obtener)
//   respuesta = { indice, texto } de la última opción elegida, o null si no había opciones.
export class CajaDialogo {
  constructor(escena) {
    this.escena = escena;
    this.abierta = false;

    const ancho = PANTALLA.ancho - DIALOGO.margen * 2;
    this.ancho = ancho;
    this.alto = DIALOGO.alto;

    this.contenedor = escena.add.container(DIALOGO.margen, 0).setScrollFactor(0).setDepth(CAPAS.ui);
    this.fondo = escena.add.graphics();
    this.fondo.fillStyle(0x000000, 1).fillRect(0, 0, ancho, this.alto);
    this.fondo.lineStyle(6, 0xffffff, 1).strokeRect(3, 3, ancho - 6, this.alto - 6);

    this.retrato = escena.add.image(24, this.alto / 2, "__DEFAULT").setOrigin(0, 0.5).setVisible(false);

    this.texto = escena.add.text(28, 22, "", {
      fontFamily: DIALOGO.fuente,
      fontSize: `${DIALOGO.tamanoFuente}px`,
      color: "#ffffff",
      lineSpacing: 6
    });

    // Opciones de respuesta y el corazón que las señala.
    this.textosOpciones = [];
    this.corazon = escena.add.graphics().setVisible(false);
    this.corazon.fillStyle(0xff0000, 1);
    this.corazon.fillCircle(-4, -3, 5).fillCircle(4, -3, 5).fillTriangle(-9, -1, 9, -1, 0, 9);

    this.contenedor.add([this.fondo, this.retrato, this.texto, this.corazon]);
    this.contenedor.setVisible(false);

    // Ancho de un carácter (la fuente es monoespaciada) para partir las líneas a mano.
    const medida = escena.add.text(0, 0, "MMMMMMMMMM", this.texto.style).setVisible(false);
    this.anchoLetra = medida.width / 10;
    medida.destroy();

    escena.events.on(Phaser.Scenes.Events.UPDATE, this.actualizar, this);
    escena.events.once(Phaser.Scenes.Events.SHUTDOWN, () => escena.events.off(Phaser.Scenes.Events.UPDATE, this.actualizar, this));
  }

  // Muestra una lista de cajas. Devuelve una promesa que se cumple al cerrar la última.
  mostrar(cajas) {
    if (this.abierta) return this.promesa;
    this.abierta = true;
    this.escena.bloqueos.bloquear("dialogo");
    this.paginas = this.paginar(cajas);
    this.indice = 0;
    this.respuesta = null;
    this.colocar();
    this.contenedor.setVisible(true);
    this.empezarPagina();
    this.promesa = new Promise((resolver) => (this.resolver = resolver));
    return this.promesa;
  }

  // Convierte las cajas en páginas de como máximo DIALOGO.maxLineas líneas.
  paginar(cajas) {
    const paginas = [];
    for (const caja of cajas) {
      const conRetrato = caja.meta.retrato && this.escena.textures.exists(`retrato_${caja.meta.retrato}`);
      const anchoTexto = this.ancho - 56 - (conRetrato ? 120 : 0);
      const maxLetras = Math.floor(anchoTexto / this.anchoLetra);
      const opciones = caja.opciones || [];
      // Si hay opciones se reserva la última línea para ellas (o una por opción si van en columna).
      const reservadas = opciones.length === 0 ? 0 : this.opcionesEnColumna(opciones) ? opciones.length : 1;
      const porPagina = Math.max(1, DIALOGO.maxLineas - reservadas);
      const lineas = caja.frases.flatMap((f) => this.partir(f, maxLetras));
      if (lineas.length === 0) lineas.push("");
      for (let i = 0; i < lineas.length; i += porPagina) {
        const ultima = i + porPagina >= lineas.length;
        paginas.push({
          texto: lineas.slice(i, i + porPagina).join("\n"),
          meta: caja.meta,
          conRetrato,
          opciones: ultima ? opciones : []
        });
      }
    }
    return paginas;
  }

  // Parte una frase en líneas. La primera empieza con "* " y las siguientes van sangradas.
  partir(frase, maxLetras) {
    const lineas = [];
    let actual = "* ";
    for (const palabra of frase.split(" ")) {
      const candidata = actual.trim() === "*" ? actual + palabra : actual + " " + palabra;
      if (candidata.length > maxLetras && actual.trim() !== "*") {
        lineas.push(actual);
        actual = "  " + palabra;
      } else {
        actual = candidata;
      }
    }
    lineas.push(actual);
    return lineas;
  }

  colocar() {
    const jugador = this.escena.jugador;
    const cam = this.escena.cameras.main;
    const yEnPantalla = jugador ? (jugador.y - cam.worldView.y) * cam.zoom : 0;
    const arriba = yEnPantalla > PANTALLA.alto / 2 + 40;
    this.contenedor.y = arriba ? DIALOGO.margen / 2 : PANTALLA.alto - this.alto - DIALOGO.margen / 2;
  }

  empezarPagina() {
    const pagina = this.paginas[this.indice];
    this.completo = pagina.texto;
    this.mostradas = 0;
    this.espera = 0;
    this.texto.setText("");
    this.ocultarOpciones();

    if (pagina.conRetrato) {
      this.retrato.setTexture(`retrato_${pagina.meta.retrato}`).setVisible(true);
      this.texto.x = 28 + 120;
    } else {
      this.retrato.setVisible(false);
      this.texto.x = 28;
    }
  }

  get escribiendo() {
    return this.mostradas < this.completo.length;
  }

  actualizar(tiempo, delta) {
    if (!this.abierta) return;
    const controles = this.escena.controles;

    if (this.escribiendo) {
      if (controles.consumir("cancelar")) {
        this.mostradas = this.completo.length;
      } else {
        this.espera -= delta;
        while (this.espera <= 0 && this.escribiendo) {
          const letra = this.completo[this.mostradas++];
          this.espera += 1000 / (DIALOGO.letrasPorSegundo * Ajustes.velocidadTexto());
          // Sonido de voz: una letra de cada dos (sin espacios).
          if (letra && letra.trim() && this.mostradas % 2 === 0) Sonido.tocar(this.escena, "texto");
          if (",.!?".includes(letra)) this.espera += DIALOGO.pausaPuntuacion;
        }
      }
      this.texto.setText(this.completo.slice(0, this.mostradas));
      controles.consumir("confirmar"); // Z no hace nada mientras escribe
      return;
    }

    controles.consumir("cancelar");
    const opciones = this.paginas[this.indice].opciones;
    if (opciones.length > 0 && this.textosOpciones.length === 0) this.mostrarOpciones(opciones);
    if (opciones.length > 0) this.moverSeleccion(controles);

    if (controles.consumir("confirmar")) {
      if (opciones.length > 0) {
        this.respuesta = { indice: this.seleccion, texto: opciones[this.seleccion] };
        Sonido.tocar(this.escena, "menu_confirmar");
        this.ocultarOpciones();
      }
      this.indice++;
      if (this.indice < this.paginas.length) this.empezarPagina();
      else this.cerrar();
    }
  }

  // ¿Las opciones son demasiado largas para ir en una fila? Entonces van una debajo de otra.
  opcionesEnColumna(opciones) {
    const xInicial = 28 + 40;
    const hueco = (this.ancho - xInicial - 40) / opciones.length;
    const masLarga = Math.max(...opciones.map((o) => o.length));
    return masLarga * this.anchoLetra > hueco - 30;
  }

  // Coloca las opciones repartidas en la fila de abajo de la caja (o en columna si no caben).
  mostrarOpciones(opciones) {
    const y = this.alto - 44;
    const xInicial = this.texto.x + 40;
    const hueco = (this.ancho - xInicial - 40) / opciones.length;
    const enColumna = this.opcionesEnColumna(opciones);
    const altoLinea = 30;
    this.textosOpciones = opciones.map((texto, i) => {
      const pos = enColumna
        ? [xInicial, y - (opciones.length - 1 - i) * altoLinea]
        : [xInicial + i * hueco, y];
      const t = this.escena.add.text(pos[0], pos[1], texto, this.texto.style);
      this.contenedor.add(t);
      return t;
    });
    this.seleccion = 0;
    this.corazon.setVisible(true);
    this.pintarSeleccion();
  }

  moverSeleccion(controles) {
    const n = this.textosOpciones.length;
    let cambio = 0;
    if (controles.consumir("izquierda") || controles.consumir("arriba")) cambio = -1;
    if (controles.consumir("derecha") || controles.consumir("abajo")) cambio = 1;
    if (cambio === 0) return;
    this.seleccion = (this.seleccion + cambio + n) % n;
    Sonido.tocar(this.escena, "menu_mover");
    this.pintarSeleccion();
  }

  pintarSeleccion() {
    this.textosOpciones.forEach((t, i) => t.setColor(i === this.seleccion ? "#ffff00" : "#ffffff"));
    const t = this.textosOpciones[this.seleccion];
    this.corazon.setPosition(t.x - 18, t.y + t.height / 2 - 2);
  }

  ocultarOpciones() {
    this.textosOpciones.forEach((t) => t.destroy());
    this.textosOpciones = [];
    this.corazon.setVisible(false);
  }

  cerrar() {
    this.abierta = false;
    this.contenedor.setVisible(false);
    this.escena.bloqueos.desbloquear("dialogo");
    const resolver = this.resolver;
    this.resolver = null;
    resolver(this.respuesta);
  }
}
