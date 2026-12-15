// Esc durante la partida: abre el menú de pausa (scenes/EscenaPausa.js) encima de lo que esté activo.
// Con la pausa abierta, Esc la cierra (o vuelve atrás desde Opciones).
// No hace nada en el arranque ni en la pantalla de título.
// Se instala una vez desde game.js.
const IGNORAR = ["Arranque", "Menu"];

export function instalarAtajoMenu(juego, tecla = "Escape") {
  window.addEventListener("keydown", (evento) => {
    if (evento.key !== tecla || evento.repeat) return;
    const activas = juego.scene.getScenes(true).map((s) => s.scene.key);
    if (activas.includes("Pausa")) {
      evento.preventDefault();
      juego.scene.getScene("Pausa").esc();
      return;
    }
    if (activas.length === 0 || activas.some((k) => IGNORAR.includes(k))) return;
    evento.preventDefault();
    activas.forEach((k) => juego.scene.pause(k));
    juego.sound.pauseAll();
    juego.scene.start("Pausa", { pausadas: activas });
  });
}
