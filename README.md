# Juego R

Juego estilo Deltarune hecho con Phaser 4 (`lib/phaser.min.js`), en JavaScript con módulos ES.

## Cómo arrancarlo

Los diálogos se leen de ficheros `.txt`, así que el juego necesita un servidor local
(con doble clic en `index.html` el navegador bloquea la lectura de los txt).

- VS Code: extensión **Live Server** → clic derecho en `index.html` → *Open with Live Server*.
- O desde una terminal en esta carpeta: `npx serve` o `python -m http.server 8000` y abrir `http://localhost:8000`.

## Controles (como Deltarune)

| Tecla | Acción |
|---|---|
| Flechas / WASD | Moverse |
| Z / Enter | Interactuar y pasar diálogo |
| X / Shift | Mantener para correr, y mostrar el texto de golpe |
| C / Ctrl | Reservado para el menú |
| I | Menú de equipo (1 arma y 2 objetos de defensa) |
| Esc | Menú de pausa (continuar, opciones, salir al menú) |
| F2 | Depuración: colisiones (rojo), zonas de interacción (amarillo), disparadores (cian) y posición en el plano |
| F3 | Pruebas: completa la misión actual al instante |
| F4 | Pruebas: vacía la paciencia de Romi (lanza los finales) |
| F5 (en el menú) | Pruebas: combate del final 1 (Romi, se gana perdonando) |
| F6 (en el menú) | Pruebas: combate del final 2 (Romi furiosa, se gana luchando) |
| F8 (en el menú) | Pruebas: empieza directamente en la fase de misiones |

Las teclas se cambian en `src/config/controles.js`.

## Estructura

```
dialogos/            Textos del juego (.txt)
assets/              Aquí irán los PNG
src/
  game.js            Configuración de Phaser
  config/            Constantes, teclas y registro de gráficos (assets.js)
  data/mapas/        Mapas como datos (casa.js)
  data/enemigos/     Enemigos de combate como datos (romi.js: actos, ataques, textos)
  combate/           EscenaCombate y ataques/ (un ataque = una clase que extiende Ataque)
  scenes/            EscenaArranque (carga), EscenaMapa (genérica), EscenaCasa
  world/             ConstructorMapa: convierte los datos del mapa en el mundo
  entities/          Personaje, Jugador, NPC, Interactuable, Puerta
  ui/                CajaDialogo, Bocadillo
  systems/           Controles, Dialogos, Graficos, CutScene, Bloqueos, Estado
  cutscenes/         Guiones de cutscenes (index.js las registra por id)
```

## Diálogos

Formato de `dialogos/*.txt`:

```
# comentario
[id_del_objeto]
* Primera frase de la primera caja.
* Segunda frase. Si una línea no empieza por *,
continúa la frase anterior.
---
* Esto ya es una segunda caja (hay que pulsar Z).

[id_del_objeto:repetir]
* Se muestra a partir de la segunda vez.
```

- `> Opción` añade una opción de respuesta a esa caja (se elige con el corazón, flechas y Z).
  `cajaDialogo.mostrar()` devuelve la opción elegida. En una puerta con `sePuedeAbrir`, la primera opción la abre.
- `---` crea otra caja. Añadir cajas o frases es solo escribir en el txt.
- Si una caja tiene más de 3 líneas, se parte sola en varias.
- `@retrato nombre` dentro de una caja muestra la imagen `retrato_nombre` (cuando exista).
- Para un fichero nuevo, añádelo a `FICHEROS_DIALOGO` en `src/config/constantes.js`.

## Sustituir placeholders por PNG

En `src/config/assets.js` cada objeto tiene `ruta: null`. Pon la ruta del PNG
(p. ej. `ruta: "assets/cama.png"`) y se usará en lugar del rectángulo, ajustado al tamaño del objeto.
Los personajes usan una hoja de sprites de 4 filas (abajo, izquierda, derecha, arriba)
con `frames` columnas de animación de andar.

## Mapas

`src/data/mapas/casa.js` usa las coordenadas en píxeles del plano dibujado (Mapa.png, 800x600).
`ESCALA` (en `constantes.js`) las multiplica para el mundo. Con F2 se ve la posición del jugador en
coordenadas del plano, útil para colocar cosas nuevas.

Para una zona nueva: crea `data/mapas/otra.js` y una escena `class EscenaOtra extends EscenaMapa`.

## Cutscenes

`src/systems/CutScene.js` congela al jugador y permite mover personajes, mover la cámara, hacer zoom,
temblores, fundidos, diálogos y bocadillos. Se escriben en `src/cutscenes/` como función `async (c) => {...}`
o como lista de pasos, y se lanzan con un disparador del mapa o con `escena.lanzarCutscene("id")`.
`demoSalon.js` es un ejemplo (Sebas sale a hablarte al entrar al salón); quita el disparador
`entrar_salon` del mapa para desactivarla.

## Combate

`this.scene.start("Combate", { enemigo: "romi" })` empieza un combate. Todo lo que cambia
de un enemigo a otro está en `src/data/enemigos/` (registro en `index.js`) y sus textos en
`dialogos/combate_romi.txt` y `dialogos/combate_romi_furiosa.txt`.

Cada enemigo tiene un `modo`:
- `"piedad"` (Romi, final 2): los actos suben la piedad; al 100% hace el ataque final y, si lo aguantas, ganas.
- `"pelea"` (Romi furiosa, final 1): ATACAR hace daño de verdad; hay que dejarle la vida a 0.
  Disculparse y Piedad no sirven. Al bajar del `umbralFinal` hace su ataque final una vez.

Los ataques admiten `{ id, dificultad }`: con dificultad > 1 hay más balas, más rápidas y patrones extra.
El ataque `cadenasKinder` (ver `src/combate/ataques/CadenasKinder.js`) ata el corazón: hay que moverlo
izquierda-derecha muy rápido para soltarse antes de que Kinder gigante te coma (muerte instantánea).

- ATACAR: barra de puntería; Vicenku no hace daño (0).
- ACTUAR: Revisar + el acto actual. Cada acto sube la piedad y el siguiente cambia.
- OBJETO: todavía no hay objetos.
- PIEDAD: Perdonar (solo funciona al 100%).
- DEFENDER: ese turno recibes la mitad de daño.

En el turno del enemigo el corazón esquiva dentro de la caja (flechas). Al llegar al 100% de piedad
el enemigo hace su ataque final; si lo aguantas, ganas. Si la vida llega a 0: Reintentar o Volver al menú.

Ataque nuevo: crea una clase que extienda `Ataque` en `src/combate/ataques/index.js`,
usa `this.bala(objeto, {forma, radio, vx, vy})` para crear balas y regístrala en `ATAQUES`.

## Equipo

Objetos en `src/data/objetos.js` (nombre, tipo arma/defensa, ataque, defensa, descripción y `sprite`
preparado para cambiar el aspecto de Vicenku más adelante). Se esconden en el mapa con `recoger`
(ver armario, mesita y leja del salón en `src/data/mapas/casa.js`); sus textos están en `dialogos/equipo.txt`.
La tecla I abre el menú de equipo. En combate, el ataque multiplica tu daño (base 10) y cada punto de
defensa quita un 6% del daño recibido (mínimo 1).
