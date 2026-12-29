# 11 · Interfaz: HUD, menús, cards e idiomas

Toda la interfaz del jugador (`engine/ui.js`, `PieceUI`) se configura con `piece.json → ui` y se anima con bindings `ui.*`. No hay código por pieza: pantalla de inicio, HUD, barras, elecciones, avisos, cards de título y créditos, pausa, final y secretos salen de datos.

Ver también: `07-mecanicas-sheets-y-formulas.md` · `06-tiempo-cues-y-capitulos.md` · `03-studio.md`

---

## 1. Idiomas

Cualquier texto puede ser una cadena o `{ "es": "…", "en": "…" }`. Elige el idioma del navegador del visitante (primeras dos letras de `navigator.language`); si no existe, inglés; si no, el primero. En el Studio, *UI → Editing texts in* decide qué idioma se edita. Los textos del sistema (Pausa, Continuar, Secretos…) ya vienen en es/en.

## 2. Configuración (`piece.json → ui`)

| Clave | Valores | Qué hace |
| --- | --- | --- |
| `start` | objeto (abajo) | Pantalla de inicio. |
| `end` | objeto (abajo) | Pantalla final. |
| `hud` | `classic` (defecto) · `trio` | `classic`: chevrones laterales. `trio`: ◇ icono ◇ arriba al centro; los rombos se rellenan mientras se mantiene; el icono es el del capítulo actual. |
| `phaseIcon` | `diamond` · `heart` · `none` · nombre de `ICON_LIBRARY` | Icono central. |
| `phaseIconSvg` | `"<path …/>"` | SVG propio (viewBox 44×44) para el HUD `classic`. |
| `choiceStyle` | `boxes` · `chat` | Elección en cajas o como burbujas de mensaje con ✓✓. |
| `choices` | `{ left, right, leftImage, rightImage }` | Textos (o imágenes) de la elección `ui.choice`. |
| `barStyle` | `center` · `life` | `life`: la barra como línea de vida arriba a la izquierda con un rombo. |
| `barArt` | `{ icon, color }` | Dibujos en mosaico en las bandas negras de formato (se muestran con `ui.barArt`). |
| `cards` | `[{ title, outline, lines, dark }]` | Cards a pantalla completa (se muestran con `ui.card`). |
| `icons` | `{ <nombre>: "img" \| { full, empty } }` | Imágenes en lugar de iconos de contorno (HUD, capítulos, secretos, arte de bandas). `sound` cambia el botón de volumen. |
| `secrets` | `[{ id, name, icon }]` | Coleccionables. |
| `visualizer` | `{ from, to }` | Tramo en bucle del visualizer. |
| `accent`, `accentHi` | color | Acento (`#c8102e`, `#ff3048` por defecto). |
| `toastTop` | número | Altura de los avisos (p. ej. un secreto encontrado), en % desde arriba. Por defecto 18. |
| `font`, `titleFont`, `fontsUrl` | texto | Fuente de UI, de títulos y hoja de estilos (p. ej. Google Fonts). |
| `grain` | 0–0.5 (0.1) | Grano CSS sobre todo. |
| `vignette` | `false` | Quita la viñeta CSS. |
| `haptics` | `false` | Desactiva la vibración en cada pulsación (8 ms en móvil). |

Iconos de `ICON_LIBRARY`: `wine`, `shuriken`, `ashtray`, `mortar`, `clock`, `burger`, `skull`, `king`, `figure`, `heart`, `snake`.

### `ui.start`

| Clave | Layout | Qué es |
| --- | --- | --- |
| `layout` | — | `card` (defecto: título, botón Jugar) · `poster` (pantalla de título a toda pantalla: marca arriba, coleccionables y volumen, crédito abajo; clic en cualquier sitio para jugar). |
| `kicker`, `title`, `subtitle`, `hint`, `button` | card | Textos. `button` sustituye a "Jugar". |
| `title`, `brand`, `hint`, `credit` | poster | Textos. |
| `press` | card | `button` (defecto) · `both`: sin botón; se empieza pulsando los dos lados a la vez (A + D, dos dedos, mando). Con ratón, un lado y enseguida el otro. Los textos de abajo van pequeños, dentro de la banda negra inferior, y Espacio / Intro no arrancan. |
| `pressText` | card, `both` | Texto entre las dos teclas (defecto: "Pulsa las dos a la vez", o "Toca los dos lados a la vez" en táctil). |
| `backdrop` | ambos | El título sobre la propia pieza: `{ t, blend, sway, drive }`. |
| `backdrop.drive` | ambos | El título viaja: `speed` (m/s), `from` (metro en el que empieza, puede ser negativo), `length` (metros de camino, 600), `ease` (segundos en alcanzar la velocidad del primer plano al empezar, 2), `boost` (m/s de más durante ese plano), `axis` ([0, 0, 1]). |
| `titleImage` | ambos | Imagen en lugar del título. |
| `brandImage`, `beastMark` | poster | Imagen de marca; `beastMark: false` quita el cubo de Beast Arts. |

### `ui.end`

```json
"end": { "kicker": "KIZAO", "sheet": "climax",
  "outcomes": { "legend": { "title": "キザオ", "text": { "es": "…", "en": "…" } } },
  "replay": { "es": "Otra vez", "en": "Again" },
  "replayFrom": { "label": "Desde el sueño", "t": 84.27 },
  "returnToMenu": false }
```
Muestra el desenlace de la hoja `sheet` (título y texto por desenlace), los secretos encontrados y los botones Otra vez / Desde… `returnToMenu: true` vuelve a la pantalla de título al acabar (como el Tentación original).

## 3. Destinos `ui.*` (bindings)

| Destino | Defecto | Efecto |
| --- | --- | --- |
| `ui.intensity` | 0 | 0..1: cuánto empuja el jugador. Los indicadores crecen y brillan y se llena el anillo del icono. |
| `ui.quality` | 1 | −1..1: ¿fue buena la última pulsación? < 0 = gris y tiemblan. |
| `ui.pulse` | 0 | 0..1: latido del icono. |
| `ui.bar` | −1 | 0..1 barra de vida/progreso; −1 oculta. |
| `ui.choice` | −2 | −2 oculta · −1 abierta · 0 / 1 elegida. |
| `ui.caption` | `''` | Texto (vacío = oculto). |
| `ui.card` | −1 | Índice en `ui.cards` (−1 = ninguna). Fundido de entrada y salida. |
| `ui.prompt` | −1 | Anillo que se cierra sobre un chevrón: −1 ninguno · 0 izquierda · 1 derecha · 2 ambos. |
| `ui.promptK` | 0 | 0..1: cuánto se ha cerrado (1 = pulsa ahora). |
| `ui.balance` | −9 | Aguja en un indicador (−1..1; < −2 oculta), con zonas de aviso en los extremos. |
| `ui.barArt` | 0 | 0..1: opacidad del arte de las bandas. |
| `ui.iconX`, `ui.iconY` | −1 | 0..1 sobre la imagen (dentro de las bandas): arranca el icono del HUD y lo mueve como pieza de juego; −1 = en su sitio. |
| `ui.iconRot`, `ui.iconScale` | 0, 1 | Giro (grados) y escala del icono suelto. |

> El autocompletado de destinos del Studio no incluye `ui.barArt`, `ui.iconX`, `ui.iconY`, `ui.iconRot` ni `ui.iconScale`, pero son válidos: escríbelos a mano.

Además, `frame.aspect` (bandas de formato), `frame.fade` (fundido a negro) y `frame.flash` (destello blanco) se dibujan en la capa de UI.

## 4. Respuesta automática del HUD

- Cada pulsación golpea y hace brillar su indicador al instante (sin esperar al fotograma) y vibra 8 ms en móvil.
- Los indicadores laterales se encienden cuando hay una hoja con `input` activa.
- Al arrancar una hoja con input se reproduce su `teach` durante 2,6 s: `alternate` (pulsan alternos), `single`, `together` / `breathe` (pulso lento a la vez), `hold`, `holdTap`.
- Las reglas muestran avisos (`toast`) durante 2,6 s.

## 5. Cards de título y créditos

```json
"cards": [
  { "title": "キザオ", "outline": "KIZAO" },
  { "dark": true, "lines": [ { "es": "Canción — \"KIZAO\", MILLENNIUM PARADE", "en": "Song — \"KIZAO\", MILLENNIUM PARADE" } ] }
]
```
`title` = texto grande en la fuente de títulos y color de acento; `outline` = letras huecas enormes debajo; `lines` = créditos centrados (escribe "Rol — Nombre" para resaltar el rol); `dark` = sobre negro. Binding: `ui.card ← t >= 194.5 && t < 203.34 ? 0 : (t >= 203.34 && t < 209.3 ? 1 : -1)`.

## 6. Pantallas y controles del sistema

| Elemento | Comportamiento |
| --- | --- |
| Pantalla de inicio | Botón Jugar (o clic en `poster`); cualquier tecla de juego también empieza. Muestra el crédito o "No song file yet". |
| Pausa | Botón arriba a la derecha (visible mientras se juega), Esc / P, o cambiar de pestaña. Continuar / Reiniciar / Menú + capítulos. |
| Cuenta atrás | 3·2·1 al beat de la canción al reanudar o saltar. |
| Volver al menú | Mantener el icono central 3 s (anillo de progreso). |
| Capítulos | Barra inferior que aparece al mover el ratón cerca del borde inferior. |
| Secretos | Panel en la pantalla `poster` (contador y lista; los no encontrados como "?") y en la pantalla final. |
| Modo preview | En el visualizer no se ve ninguna interfaz de juego (ni el grano). |

## Teclas grandes (`ui.keys`, `ui.keyCue`)

- **`ui.keys { on, seconds }`** (Studio, *UI*: "Big keys at the start of each section"): al empezar cada hoja con `input`, sale la tecla de cada lado, pulsándose como diga `teach`: toques, o mantener con una barra que se llena. Apagado por defecto.
- Enseña lo que use el jugador: la tecla y su flecha, L / R en un mando, o un dedo y las dos mitades de la pantalla en táctil. Cambia con la primera pulsación.
- Mientras la hoja se juega sola (`assist`), las teclas enseñan sus pulsaciones de verdad.
- **`keys: [izquierda, derecha]`** en la hoja (Studio, *Logic sheets*: "Left key does" / "Right key does"): qué hace cada una, escrito debajo.
- **`ui.keyCue`** (binding): pide una tecla en cualquier momento. −1 ninguna, 0 izquierda, 1 derecha, 2 las dos. Funciona aunque `ui.keys` esté apagado.
