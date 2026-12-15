// Ajustes del jugador (volumen, velocidad del texto...). Se guardan en el navegador (localStorage)
// y se leen desde cualquier sitio: Ajustes.get("musica").
// Para añadir uno nuevo: ponlo en POR_DEFECTO y en la lista de ui/MenuOpciones.js.
const CLAVE = "vicenkus_day_ajustes";

const POR_DEFECTO = {
  musica: 8,          // 0-10
  efectos: 8,         // 0-10
  velocidadTexto: 1   // 0 lenta, 1 normal, 2 rápida
};

// Multiplicador de letras por segundo de la caja de diálogo según velocidadTexto.
const VELOCIDADES_TEXTO = [0.6, 1, 2];

let valores = { ...POR_DEFECTO };
try {
  valores = { ...POR_DEFECTO, ...JSON.parse(localStorage.getItem(CLAVE) || "{}") };
} catch (e) { /* sin localStorage: se usan los de por defecto */ }

const oyentes = new Set();

export const Ajustes = {
  get(clave) {
    return valores[clave];
  },

  set(clave, valor) {
    valores[clave] = valor;
    try { localStorage.setItem(CLAVE, JSON.stringify(valores)); } catch (e) { /* no se guarda */ }
    oyentes.forEach((f) => f(clave, valor));
  },

  // Avisa cuando cambia algo (p. ej. para cambiar el volumen de la música que ya suena). Devuelve la baja.
  alCambiar(funcion) {
    oyentes.add(funcion);
    return () => oyentes.delete(funcion);
  },

  // Volúmenes como multiplicador 0-1.
  volumenMusica() { return valores.musica / 10; },
  volumenEfectos() { return valores.efectos / 10; },
  velocidadTexto() { return VELOCIDADES_TEXTO[valores.velocidadTexto] ?? 1; }
};
