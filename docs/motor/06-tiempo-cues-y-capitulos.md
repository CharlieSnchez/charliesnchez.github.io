# 06 · Tiempo, cues y capítulos

`cues.json` es el *rundown* de la pieza: una lista de eventos con su segundo de canción que cambian de plano, arrancan y terminan mecánicas, marcan eventos y cierran la pieza. Los capítulos dividen la línea de tiempo del jugador; el visualizer y la pausa también se apoyan en el tiempo de canción.

Ver también: `01-vision-general.md` · `05-camara-y-planos.md` · `07-mecanicas-sheets-y-formulas.md` · `11-interfaz-hud-y-menus.md`

---

## 1. Cómo se disparan

- Los cues se ordenan por `t`. Cada uno se dispara **una vez** cuando el tiempo de canción lo cruza (`CueTrack.update`).
- Al saltar (seek, Studio, `?from=`, capítulo), el mundo se reinicia y se simula desde `song.from`, así que todos los cues anteriores se vuelven a aplicar en orden: el estado es idéntico al de haber jugado hasta ahí.
- Al reanudar desde la pausa o un capítulo, los cues de `end` y la enseñanza de controles no se repiten durante la simulación.

## 2. Tipos de cue

| `type` | Campos | Efecto |
| --- | --- | --- |
| `shot` | `shot` (nombre), `blend?`, `transition?`, `fade?`, `zoom?`, `dir?`, `edge?`, `amount?`, `at?`, `size?`, `live?` | Cambia el plano activo. Ver `05-camara-y-planos.md`. |
| `mechanic.start` (alias `sheet.start`) | `id` | Arranca la hoja `id`: inicializa sus variables; si usa input, muestra la enseñanza de controles (`teach`). |
| `mechanic.end` (alias `sheet.end`) | `id` | Termina la hoja: evalúa sus desenlaces (`outcome.<id>`). |
| `event` | `name` | Guarda el instante: las fórmulas leen `event.<name>` (segundo en que ocurrió; `undefined` antes). |
| `end` | — | Final de la pieza: pantalla final (o vuelta al menú), o bucle en visualizer. |

Ejemplos reales:

```json
{ "t": 62.34, "type": "mechanic.start", "id": "drive" },
{ "t": 80.36, "type": "shot", "shot": "pedSlide", "transition": "whip", "fade": 0.35, "dir": "left" },
{ "t": 84.27, "type": "shot", "shot": "dreamChase", "transition": "warp", "fade": 0.6, "live": true, "amount": 1 },
{ "t": 36.3,  "type": "shot", "shot": "elusUp", "blend": 0.7 },
{ "t": 220.6, "type": "end" }
```

Buenas prácticas:
- Coloca los cues **en el beat** (usa el clic de beats del Studio y retemporiza arrastrando).
- La mecánica entrante debe arrancar **en el corte**, no después (en Tentación, Persecución arranca en 94,6 s, el mismo instante del corte).
- En el panel CUES el tipo *custom event* crea un `event`.

## 3. Capítulos (`piece.json → chapters`)

```json
"chapters": [
  { "t": 0,    "title": { "es": "Intro", "en": "Intro" } },
  { "t": 18,   "title": { "es": "Elusión", "en": "Elusion" }, "icon": "wine" },
  { "t": 37.5, "title": { "es": "Provocación", "en": "Provocation" }, "icon": "shuriken" }
]
```

| Campo | Qué es |
| --- | --- |
| `t` | Inicio del capítulo (s). El fin es el siguiente capítulo (o `song.to`). |
| `title` | Texto o `{ es, en }`. |
| `icon` | (opcional) Nombre de `ICON_LIBRARY` que muestra el HUD `trio` durante ese capítulo. |

En el reproductor: barra inferior estilo YouTube dividida en partes; aparece al mover el ratón cerca del borde inferior (y siempre en los menús). Pulsar una parte salta ahí con cuenta atrás. En el visualizer la barra se oculta.

## 4. Visualizer: tramo en bucle

`ui.visualizer = { "from": 18.24, "to": 37.4 }` (Studio: *UI → Visualizer*). Con `?visualizer` la pieza empieza en `from` (por defecto `song.from`), juega sola con las fórmulas `auto` y vuelve a `from` al llegar a `to` o al cue `end`. No desbloquea secretos ni muestra interfaz de juego.

## 5. Pausa y cuenta atrás

| Acción | Cómo |
| --- | --- |
| Pausar | Botón de pausa (arriba a la derecha), **Esc** o **P**. Cambiar de pestaña pausa sola. |
| Pantalla de pausa | Continuar · Reiniciar · Menú + barra de capítulos. |
| Volver al menú | Mantener pulsado el icono central del HUD 3 s. |
| Reanudar | El mundo queda congelado y se ignoran las pulsaciones mientras cuenta **3 · 2 · 1** al tempo de la canción (un beat por número, ajustado a 0,45–1 s; "tic" de 880 Hz y 1320 Hz en el último). Luego música y lógica arrancan juntas en ese instante. |

Al pausar, los botones mantenidos se sueltan (no quedan pulsaciones atascadas).

## 6. Notas sobre tiempos

- `t` siempre es segundo de canción; el reloj nunca retrocede durante la reproducción (en el arranque la canción tiene 0,25 s de entrada).
- Las reglas que muestran un aviso en una ventana de tiempo deben acotarse (`t > X && t < X + 2`), para que empezar a mitad (`?from=`) no las dispare todas a la vez.
- `?from=<s>` en la URL cambia el botón a "Play from N" y arranca ahí.
