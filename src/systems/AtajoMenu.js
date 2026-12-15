// Atajo global: Esc vuelve al menú de inicio desde cualquier escena (menos el arranque y el propio menú).
// Se instala una vez desde game.js.
const IGNORAR = ["Arranque", "Menu"];

export function instalarAtajoMenu(juego, tecla = "Escape") {
  window.addEventListener("keydown", (evento) => {
    if (evento.key !== tecla) return;
    const activas = juego.scene.getScenes(true).map((s) => s.scene.key);
    if (activas.length === 0 || activas.some((k) => IGNORAR.includes(k))) return;
    evento.preventDefault();
    activas.forEach((k) => juego.scene.stop(k));
    juego.scene.start("Menu");
  });
}
