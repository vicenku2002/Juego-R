import { CAPAS, DIALOGO, PANTALLA } from "../config/constantes.js";
import { OBJETOS } from "../data/objetos.js";
import { Equipo, RANURAS } from "../systems/Equipo.js";
import { Sonido } from "../systems/Sonido.js";

// Menú de equipo (tecla I). Ranuras: 1 arma y 2 defensas.
//  - Arriba/abajo: elegir ranura. Z: ver los objetos que caben. X o I: cerrar.
//  - En la lista: Z equipa el objeto (o "Quitar" vacía la ranura). X vuelve a las ranuras.
// Mientras está abierto, bloquea al jugador (motivo "menu").
const X0 = 40, Y0 = 36, ANCHO = PANTALLA.ancho - 80, ALTO = PANTALLA.alto - 72;
const QUITAR = "__quitar__";

export class MenuEquipo {
  constructor(escena) {
    this.escena = escena;
    this.equipo = new Equipo(escena.game);
    this.abierto = false;
    const estilo = { fontFamily: DIALOGO.fuente, color: "#ffffff" };

    this.c = escena.add.container(0, 0).setScrollFactor(0).setDepth(CAPAS.ui + 10).setVisible(false);
    const fondo = escena.add.graphics();
    fondo.fillStyle(0x000000, 1).fillRect(X0, Y0, ANCHO, ALTO);
    fondo.lineStyle(4, 0xffffff, 1).strokeRect(X0, Y0, ANCHO, ALTO);
    fondo.lineStyle(2, 0x666666, 1).lineBetween(X0 + 16, Y0 + 190, X0 + ANCHO - 16, Y0 + 190);
    fondo.lineBetween(X0 + 16, Y0 + ALTO - 88, X0 + ANCHO - 16, Y0 + ALTO - 88);
    this.c.add(fondo);
    this.c.add(escena.add.text(X0 + 24, Y0 + 16, "EQUIPO", { ...estilo, fontSize: "26px", color: "#ffff00" }));

    this.textosRanura = RANURAS.map((r, i) => {
      const y = Y0 + 66 + i * 38;
      this.c.add(escena.add.text(X0 + 56, y, r.nombre, { ...estilo, fontSize: "18px", color: "#ff9933" }));
      const t = escena.add.text(X0 + 170, y, "", { ...estilo, fontSize: "18px" });
      this.c.add(t);
      return t;
    });
    this.textoStats = escena.add.text(X0 + ANCHO - 180, Y0 + 206, "", { ...estilo, fontSize: "18px", lineSpacing: 10 });
    this.c.add(this.textoStats);
    this.textoLista = [];
    this.textoInfo = escena.add.text(X0 + 24, Y0 + ALTO - 76, "", {
      ...estilo, fontSize: "16px", color: "#cccccc", wordWrap: { width: ANCHO - 48 }
    });
    this.c.add(this.textoInfo);
    this.corazon = escena.add.sprite(0, 0, "corazon", 0);
    this.c.add(this.corazon);

    escena.events.on(Phaser.Scenes.Events.UPDATE, this.actualizar, this);
    escena.events.once(Phaser.Scenes.Events.SHUTDOWN, () => escena.events.off(Phaser.Scenes.Events.UPDATE, this.actualizar, this));
  }

  abrir() {
    if (this.abierto) return;
    this.abierto = true;
    this.escena.bloqueos.bloquear("menu");
    this.modo = "ranuras";
    this.sel = 0;
    this.c.setVisible(true);
    Sonido.tocar(this.escena, "menu_confirmar");
    this.pintar();
  }

  cerrar() {
    Sonido.tocar(this.escena, "menu_cancelar");
    this.abierto = false;
    this.c.setVisible(false);
    this.escena.bloqueos.desbloquear("menu");
  }

  // Opciones de la lista para la ranura elegida.
  opcionesLista() {
    const r = RANURAS[this.sel];
    const lista = this.equipo.objetosPara(r.tipo);
    return this.equipo.ranuras[r.id] ? [...lista, QUITAR] : lista;
  }

  pintar(sonido = null) {
    if (sonido) Sonido.tocar(this.escena, sonido);
    const eq = this.equipo;
    RANURAS.forEach((r, i) => {
      const id = eq.ranuras[r.id];
      this.textosRanura[i].setText(id ? OBJETOS[id].nombre : "---").setColor(id ? "#ffffff" : "#777777");
    });
    this.textoStats.setText(`ATAQUE   ${eq.ataque}\nDEFENSA  ${eq.defensa}`);

    this.textoLista.forEach((t) => t.destroy());
    this.textoLista = [];
    let info = "";
    if (this.modo === "ranuras") {
      const t = this.textosRanura[this.sel];
      this.corazon.setPosition(X0 + 36, t.y + t.height / 2);
      const id = eq.ranuras[RANURAS[this.sel].id];
      // Lista de consumibles (solo informativa; se usan en combate con OBJETO).
      const cons = eq.consumibles;
      const titulo = this.escena.add.text(X0 + 56, Y0 + 206, "OBJETOS (para combate)", {
        fontFamily: DIALOGO.fuente, fontSize: "16px", color: "#ff9933" });
      this.c.add(titulo);
      this.textoLista.push(titulo);
      (cons.length ? cons : [null]).forEach((cid, i) => {
        const t = this.escena.add.text(X0 + 56, Y0 + 232 + i * 22, cid ? `${OBJETOS[cid].nombre}  (+${OBJETOS[cid].cura} vida)` : "---", {
          fontFamily: DIALOGO.fuente, fontSize: "16px", color: cid ? "#ffffff" : "#777777" });
        this.c.add(t);
        this.textoLista.push(t);
      });
      info = id ? OBJETOS[id].descripcion
        : eq.objetosPara(RANURAS[this.sel].tipo).length ? "Pulsa Z para elegir qué equipar."
        : "No tienes nada para esta ranura. Busca por la casa...";
    } else {
      const opciones = this.opcionesLista();
      opciones.forEach((id, i) => {
        const o = OBJETOS[id];
        const donde = id !== QUITAR && eq.ranuraDe(id) ? "  (E)" : "";
        const texto = id === QUITAR ? "Quitar" : `${o.nombre}${donde}`;
        const t = this.escena.add.text(X0 + 56, Y0 + 206 + i * 30, texto, {
          fontFamily: DIALOGO.fuente, fontSize: "18px", color: i === this.selLista ? "#ffff00" : "#ffffff"
        });
        this.c.add(t);
        this.textoLista.push(t);
      });
      const t = this.textoLista[this.selLista];
      this.corazon.setPosition(X0 + 36, t.y + t.height / 2);
      const id = opciones[this.selLista];
      info = id === QUITAR ? "Dejar la ranura vacía." : this.textoObjeto(OBJETOS[id]);
    }
    this.textoInfo.setText(info);
  }

  textoObjeto(o) {
    const bonos = [o.ataque ? `ATQ +${o.ataque}` : "", o.defensa ? `DEF +${o.defensa}` : ""].filter(Boolean).join("  ");
    return `${o.descripcion}\n${bonos}`;
  }

  actualizar() {
    if (!this.abierto) return;
    const c = this.escena.controles;
    if (this.modo === "ranuras") {
      if (c.consumir("arriba")) { this.sel = (this.sel + RANURAS.length - 1) % RANURAS.length; this.pintar("menu_mover"); }
      if (c.consumir("abajo")) { this.sel = (this.sel + 1) % RANURAS.length; this.pintar("menu_mover"); }
      if (c.consumir("cancelar") || c.consumir("equipo")) return this.cerrar();
      if (c.consumir("confirmar") && this.opcionesLista().length > 0) {
        this.modo = "lista";
        this.selLista = 0;
        this.pintar("menu_confirmar");
      }
    } else {
      const n = this.opcionesLista().length;
      if (c.consumir("arriba")) { this.selLista = (this.selLista + n - 1) % n; this.pintar("menu_mover"); }
      if (c.consumir("abajo")) { this.selLista = (this.selLista + 1) % n; this.pintar("menu_mover"); }
      if (c.consumir("cancelar")) { this.modo = "ranuras"; return this.pintar("menu_cancelar"); }
      if (c.consumir("equipo")) return this.cerrar();
      if (c.consumir("confirmar")) {
        const id = this.opcionesLista()[this.selLista];
        this.equipo.equipar(RANURAS[this.sel].id, id === QUITAR ? null : id);
        this.modo = "ranuras";
        this.pintar("menu_confirmar");
      }
    }
  }
}
