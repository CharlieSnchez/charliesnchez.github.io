# 01 · Visión general: Ludo + Ludo Studio

Ludo es el motor web propio con el que hacemos **ludoclips**: videoclips jugables que corren en el navegador. Ludo Studio es su editor sin código. Esta página explica qué es cada cosa, cómo encajan y qué pasa en cada fotograma.

Ver también: `02-anatomia-de-una-pieza.md` · `03-studio.md` · `04-escena-y-prefabs.md` · `15-flujo-de-trabajo-y-pruebas.md` · `16-glosario.md`

---

## 1. Qué es

| Pieza | Dónde vive | Qué hace |
| --- | --- | --- |
| **Ludo** | `engine/*.js` | Reproduce una pieza descrita solo con datos (JSON). Three.js r170 para 3D, Web Audio para el reloj, Theatre.js para keyframes. |
| **Ludo Studio** | `studio/index.html` + `studio/studio.js` | Editor visual: carga la pieza en modo `studio`, la edita en vivo y guarda los JSON en el repo. |
| **Web / catálogo** | `index.html`, `assets/*.js`, `experiences/catalog.json`, `tools/build.py` | La web beastarts.tv: home, archivo, páginas `/x/<slug>/`, previews en vivo. |
| **Herramientas** | `tools/serve.py`, `tools/protect.html`, `tools/vrm-slim.js` | Servidor local con escritura en disco, cifrado de piezas privadas, aligerado de modelos VRM. |

No hay build de JavaScript ni bundler: todo son módulos ES servidos tal cual. `three` se resuelve con un `importmap` a jsDelivr (three@0.170.0). Los cargadores de glTF / VRM y Theatre.js se descargan solo si la pieza los usa.

## 2. Filosofía

1. **Todo es dato.** Una pieza = `piece.json` + `cues.json` + `timeline.json` (+ canción, análisis y assets). La página `index.html` de cada pieza es idéntica para todas (5 líneas que llaman a `createPlayer()`).
2. **Diseño sin código.** Los diseñadores montan escenas, planos, mecánicas (hojas de fórmulas), bindings y UI desde el Studio. Nadie toca JavaScript para hacer una pieza.
3. **El motor añade capacidades genéricas.** Cuando una pieza necesita algo nuevo (un tipo de entidad, un tipo de plano, una función de fórmula, un efecto), se programa **una vez** de forma genérica en `engine/`, se expone con parámetros y props, y a partir de ahí se usa desde el Studio en cualquier pieza. (Ver `15-flujo-de-trabajo-y-pruebas.md` → "Añadir una capacidad al motor".)
4. **La canción es el reloj maestro.** Todo es función del *tiempo de canción tal como se oye* (`t`, en segundos), nunca del número de fotograma ni de un vídeo. Eso permite saltar a cualquier instante de forma determinista.
5. **Determinismo.** Saltar a `t` = reiniciar el mundo y simular desde `song.from` hasta `t` a 60 Hz, reproduciendo cada cue por el camino (el "saltar a cualquier frame emulando los eventos previos" del TFG). Por eso las entidades se escriben sin estado oculto siempre que se puede (p. ej. `burst.time` = segundos desde la explosión).
6. **Presupuesto de rendimiento explícito.** Cada pieza declara un tier de dispositivo (`low` / `mid` / `high`); el motor lo mide y se adapta (ver `12-rendimiento-y-presupuestos.md`).

## 3. Arquitectura (módulos)

```
                         experiences/<slug>/
        piece.json   cues.json   timeline.json   analysis.json   song.mp3   assets/
             │           │            │                │            │          │
             ▼           ▼            ▼                ▼            ▼          ▼
 ┌──────────────────────────── engine/player.js (createPlayer) ─────────────────────────────┐
 │  input.js ──► sheets.js (SheetRunner + grammar.js) ──► Bindings ──► SceneKit (prefabs.js)│
 │      ▲            ▲  expr.js (fórmulas)      │  Rules ──► world.js (vars + secretos)       │
 │      │            │  analysis.js (beat/kick…)│                                            │
 │  clock.js ◄── song.js (Web Audio)            ▼                                            │
 │  cues.js (CueTrack) ── shot / sheet.start / sheet.end / event / end                       │
 │  shots.js (resolveShot) ──► cámara ──► bend.js · toon.js ──► post.js (PostFX) ──► canvas   │
 │  director.js (Theatre: Camera override + Keys k1…k6)                                       │
 │  ui.js (PieceUI: HUD, menús, cards)      perf.js (PerfMeter, DPR adaptativo)              │
 │  assets.js (glTF / VRM / texturas)  mannequin.js · rig.js · avatar.js · street.js ·       │
 │                                     debris.js · fire.js                                    │
 └───────────────────────────────────────────────────────────────────────────────────────────┘
             ▲
 studio/studio.js  (window.studio API)  +  engine/cue-editor.js (panel CUES)
```

| Módulo | Responsabilidad |
| --- | --- |
| `player.js` | Punto de entrada `createPlayer({ container, base, mode, params, doc })`. Orquesta todo; bucle de fotogramas; modos (juego, studio, visualizer). |
| `clock.js` | `AudioClock`: tiempo de canción "tal como se oye" (compensa latencia de salida con `getOutputTimestamp`). |
| `song.js` | `loadSong`, `SongPlayer` (reproduce desde cualquier segundo y alinea el reloj). |
| `cues.js` | `CueTrack`: dispara cues una vez cuando la canción los cruza. |
| `input.js` | `bindLanes`: teclado, táctil/ratón (mitades de pantalla) y mando → 2 *lanes* con timestamp. |
| `grammar.js` | `TwoButtonGrammar`: convierte pulsaciones en vocabulario (alternar, acorde, mantener…). |
| `sheets.js` | `SheetRunner` (mecánicas), `Bindings` (prop ← fórmula), `Rules` (condición → secreto/aviso), `makeScope`. |
| `expr.js` | Lenguaje de fórmulas (parser seguro, sin `eval`). |
| `analysis.js` | Análisis de la canción (beats, bombos, bandas) y funciones musicales `beat()`, `kick()`… |
| `prefabs.js` | Biblioteca de entidades (`PREFABS`) y `SceneKit` (construye y actualiza la escena). |
| `street.js`, `debris.js`, `fire.js`, `avatar.js` | Prefabs grandes en su propio archivo. |
| `mannequin.js`, `rig.js` | Maniquí procedural con poses + vestirlo con un modelo riggeado (Mixamo). |
| `shots.js` | Gramática de cámara (`SHOT_TYPES`), `resolveShot`, `blendPose`. |
| `post.js` | `PostFX`: MSAA, bloom, gradación, DOF, motion blur, transiciones, doble exposición, fisheye, warp, contorno. |
| `bend.js`, `toon.js` | Parches de shader: mundo curvado (`frame.bend…`) y cel shading (`look.toon…`). |
| `ui.js` | `PieceUI`: HUD, pantallas de inicio / pausa / fin, capítulos, cards, idiomas. |
| `perf.js` | Tiers, medidor "CARGA MÁX", resolución y efectos adaptativos. |
| `director.js` | Theatre.js: keyframes de cámara y `Keys`; `saveToRepo`. |
| `world.js` | Variables del mundo y secretos persistidos en `localStorage`. |
| `assets.js` | Carga y cachea `.glb`, `.vrm` (three-vrm 3.6.1) e imágenes. |
| `cue-editor.js` | Panel CUES del Studio (timeline editable). |
| Legado | `judge.js`, `chart.js`, `beatmap-editor.js`, `offline.js`: del juego de ritmo `ludoclip-00`, no los usa el reproductor genérico. |

## 4. Ciclo de vida de una pieza

1. **Carga**: `piece.json`, `cues.json` (o `[]`), `analysis.json` (o `null`).
2. Crea renderer (sombras PCF suaves, ACES filmic, sRGB), cámara (fov 45, near 0.1, far 1500), `SceneKit`, `PerfMeter`, `PostFX` (salvo `?nofx`), `WorldBend`, `ToonShade`.
3. **Precarga** todos los modelos que la escena usa (`Assets.filesOf`), y después `applyAll()`: construye entidades, compila hojas / bindings / reglas, configura la UI.
4. Prepara el audio (si no hay canción, un buffer de silencio de `song.to + 2` s).
5. **warmUp()**: recorre la canción entera a pasos rápidos, anota cada combinación nueva de luces y entidades y pide sus shaders (evita tirones en los cortes). La carga solo espera a los primeros 20 s; el resto se prepara después. Con `?debug` lo registra como `[warmUp] N moments (M left for later), P programs…`.
6. Muestra la pantalla de inicio (o arranca sola en visualizer / `?autoplay`).

## 5. Ciclo de un fotograma

El bucle (`frameLoop`, `requestAnimationFrame`) separa **lógica** (pasos fijos de 1/60 s) y **presentación** (una vez por fotograma):

```
frameLoop(now)
 ├─ input.poll()                     mandos (teclado/táctil llegan por eventos con timestamp)
 ├─ keys ← Theatre "Keys"            k1…k6
 ├─ t ← reloj                        studio: cabezal de Theatre · juego: clock.now() · visualizer mudo: reloj de pared
 ├─ for cada paso de 1/60 s hasta t: step(t, dt)
 │    ├─ cues.update(t)              dispara shot / sheet.start / sheet.end / event / end
 │    ├─ bot (simulación / autoplay) pulsaciones fantasma
 │    ├─ sheets.update(t, dt)        fórmulas "update" de las hojas activas
 │    ├─ frame.*, ui.* ← valores por defecto;  props de cada entidad ← valores de reposo
 │    ├─ bindings.evaluate()         destino ← fórmula, en orden de lista
 │    ├─ rules.evaluate()            solo en juego real (no studio, no visualizer, no simulando)
 │    └─ kit.step(dt)                lógica propia de entidades (p. ej. avance de personajes por su camino)
 ├─ kit.update(dt·timeScale, fxT, t) cada entidad se dibuja con sus props (fxT = su reloj, ralentizable)
 ├─ applyCamera(t)                   plano activo + blend + override de Theatre + shake + roll + zoom + lente
 ├─ ui.frame(frame, ui)              barras de aspecto, fade, flash, HUD reactivo
 ├─ transición / bend / toon / doble exposición / plano saliente "live"
 ├─ post.render()  (o renderer.render con ?nofx)
 └─ perf.sample(dt)                  medidor + DPR/efectos adaptativos
```

Puntos clave:

- **Pulsaciones** no esperan al fotograma: `onPress` llega con el `timeStamp` del evento y se convierte a tiempo de canción con `clock.input(ts)`; la hoja la procesa en ese instante.
- `dt` del fotograma se limita a 0,05 s; un fotograma puede ejecutar hasta 900 pasos lógicos (saltos).
- Las props vuelven a su **valor de reposo** cada paso: un binding que deja de escribir devuelve la prop a reposo. Si una fórmula lee una prop que se enlaza **más abajo** en la lista, obtiene el valor del paso anterior.
- `frame.timeScale` ralentiza solo el reloj propio de las entidades (fuego, motas, clips, ráfagas); la lógica y la cámara siguen el tiempo de canción.

## 6. El tiempo de canción como reloj maestro

| Concepto | Definición |
| --- | --- |
| `t` | Segundo de la canción "tal como se oye" (incluye compensación de latencia de salida). |
| `song.from` / `song.to` | Tramo de la canción que cubre la pieza. El reproductor nunca va por debajo de `from` ni por encima de `to + 1`. |
| Seek | `simulateTo(t)`: reset + pasos de 1/60 desde `from` (máximo 20 000 pasos ≈ 333 s). |
| Reloj de entidades (`fxT`) | Avanza `dt × frame.timeScale`; un salto > 0,25 s no se ralentiza. |
| Hora de canción para entidades | `inst.update(props, dt, t, song)`: el cuarto argumento es el tiempo de canción real (lo usan los `acts`/`slots` del `avatar`). |

## 7. Modos de ejecución

| Modo | Cómo se activa | Comportamiento |
| --- | --- | --- |
| Juego | `/experiences/<slug>/` | Pantalla de inicio, input, reglas y secretos, pausa, pantalla final. |
| Studio | `/studio/?piece=<slug>` (o `mode: 'studio'`) | El cabezal de Theatre manda; mover el cabezal resimula; sin reglas ni secretos. |
| Visualizer | `?visualizer` (`&muted`, `&hold`) | Se juega sola con las fórmulas `auto`, en bucle, sin interfaz de juego. |
| Debug | `?debug` | Medidor de carga, `window.__player`, log de warm-up. |

Detalle de parámetros de URL: `15-flujo-de-trabajo-y-pruebas.md`.
