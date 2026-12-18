# 03 · BEAST STUDIO (el editor)

El Studio carga la pieza real en modo `studio` y edita `piece.json`, `cues.json` y `timeline.json` en vivo, con el mismo motor que verá el público. Todo lo que hacen sus botones pasa por una única API de comandos, `window.studio`, que también se puede usar desde la consola.

Ver también: `02-anatomia-de-una-pieza.md` · `06-tiempo-cues-y-capitulos.md` · `07-mecanicas-sheets-y-formulas.md` · `15-flujo-de-trabajo-y-pruebas.md`

---

## 1. Abrirlo

```
python tools/serve.py          →   http://localhost:8791/studio/
                                   http://localhost:8791/studio/?piece=<slug>
```

- Necesita el **servidor local** (`tools/serve.py`): guardar, subir la canción, listar modelos y capturar la portada usan sus endpoints `/__dev/list` y `/__dev/write`.
- Sin `?piece=`, muestra el **selector**: lista de piezas (`experiences/*/piece.json`) y "New piece" (slug en minúsculas-con-guiones, título y base: *Empty* o *Copy of <pieza>*).
  - **Empty** crea `piece.json` con cielo, mar, niebla y luz ambiente, un plano `wide`, un preset de simulación `none`, `cues.json` (`shot wide` en 0 y `end` en 30) e `index.html`. Si la carpeta ya tenía `cues.json` o `song.*`, se reutilizan.
  - **Copy of** duplica todos los archivos de la carpeta base con el nuevo slug y título.
- Haz **un clic** en la página para activar el audio (política de los navegadores).

## 2. Pantalla

```
┌ barra superior: nombre · ▶ Play · Simulate [preset] · Keyframes · estado · Open player ↗ · Save all ┐
│                                                                                                   │
│                     vista en vivo de la pieza (con medidor de carga abajo a la derecha)           │
│                                                                                                   │
├ dock (izquierda): pestañas Project · Scene · Shots · Sheets · Bindings · Rules · UI   [⇔ plegar]  │
└ panel CUES (abajo): timeline de planos, mecánicas y eventos                                       ┘
```

| Control | Qué hace |
| --- | --- |
| **▶ Play / ❚❚ Pause** | Reproduce la secuencia de Theatre con la canción (el cabezal manda en Studio). |
| **Simulate** | Preset de jugador simulado (de `piece.simulate`) o **autoplay (visualizer)**. Cambiarlo resimula hasta el cabezal. |
| **Keyframes** | Muestra / oculta el editor de Theatre.js (objetos `Camera` y `Keys`). |
| **Open player ↗** | Abre `/experiences/<slug>/?debug` en otra pestaña. |
| **Save all** (Ctrl/⌘ + S) | Escribe `piece.json`, `cues.json` y, si hay Theatre, `timeline.json`. El botón se marca si hay cambios sin guardar; cerrar la pestaña con cambios pide confirmación. |

**Mover el cabezal** reconstruye el estado simulando desde `song.from` con el preset elegido: lo que ves en cualquier instante es exactamente lo que vería un jugador con ese comportamiento. Cada edición se aplica en vivo (con un retardo de 250 ms) y resimula.

## 3. Pestañas

### Project
- **Piece**: título; slug (solo lectura).
- **Song**: elegir archivo de audio de la carpeta o **Upload** (lo guarda como `song.<ext>`); *Credit*; *From / To* (tramo de la canción; recarga tras cambiarlo).
- **Rhythm (synaesthesia)**: *Analyze song* (genera `analysis.json`), *Beats from* `tracked` | `grid`, *BPM* y *First beat* (en grid), *Nudge (ms)*, *Bar starts on beat*, *Beats per bar*, *Click on beats* (metrónomo: 1760 Hz en el primer beat del compás, 1100 Hz en el resto) y lecturas en vivo (`beat`, compás, `kick`, `low`…). Ver `08-audio-y-sincronia.md`.
- **Input & device**: *Two buttons* (`AD` | `FJ`), *Device tier* (`low` | `mid` | `high`).
- **Camera**: *Keyframe anchor* (`camera.anchor`).
- **Simulate presets**: tabla `id · label · pattern · rate` y "+ preset".

### Scene
- Lista de entidades; desplegable "categoría · etiqueta" de todos los prefabs + id → **+ Add**.
- Inspector de la entidad seleccionada: ↑ ↓ (orden), Delete, un control por **param** (número con slider si tiene rango, color, casilla, desplegable, entidad filtrada por tipo, modelo/imagen = archivos de la carpeta de la pieza, vector, tablas de `keys`/`acts`).
- **Bindable properties**: para `visible` y cada prop, el **valor de reposo** (izquierda; vacío = defecto del prefab) y el **valor en vivo** (derecha). En `character` además `distance`.

### Shots
- Lista de planos (nombre · tipo), "+ Add" (tipo + nombre).
- Campos del tipo; los opcionales (`to…`, defecto `null`) llevan "(opt.)" y un botón *clear*. **Go to Xs** salta al primer cue que usa el plano.

### Sheets
- Lista con color, etiqueta, `input`/`behaviour` y estado en vivo (`● active` o `→ outcome`).
- Por hoja: *Label*, *Uses input*, *Teach pattern*, **Autoplay** (*Hold left when* / *Hold right when*, solo si usa input), *Colour*, **Params**, **Variables** (valor inicial o fórmula, con valor en vivo), **On press**, **On release**, **Every frame** (cada fila: variable destino + fórmula, ↑, ×), **Outcomes** + *Otherwise*. Los errores de fórmula se marcan mientras escribes.

### Bindings
- Cada binding: destino (con autocompletado de todas las props `entidad.prop`, `frame.*` y `ui.*`), *smooth*, fórmula y valor en vivo (`= …`).

### Rules
- *When* (fórmula), *Unlock secret* (de la lista de secretos), *Toast* (texto por idioma).

### UI
- *Editing texts in* English / Español (todos los textos son `{ es, en }`).
- **Start screen** (layout `card` | `poster` y sus textos, *Title image*, *Brand image*, *Beast logo*), **Look** (HUD, estilo de elección, barra, arte de las bandas, icono de fase, fuentes, SVG propio, acentos, grano, vibración), **Icon images** (`full` / `empty` por icono), **Visualizer** (*Start at*, *Loop at*, *Open visualizer ↗*, **Capture cover**), **Chapters** (+ At playhead), **Message choice**, **End card** (por desenlace de la hoja elegida, *Replay*, *Replay-from*), **Secrets**. Ver `11-interfaz-hud-y-menus.md`.

## 4. Panel CUES

Timeline con tres filas: **SHOTS** (bloques de un cue de plano al siguiente), **MECHANICS** (segmentos de color de `mechanic.start` a `mechanic.end`), **EVENTS** (el resto, como marcas).

| Acción | Cómo |
| --- | --- |
| Retemporizar | Arrastrar (ajusta a 0,1 s; **Shift** = libre). |
| Editar | Clic → JSON del cue en el cuadro de texto (debe tener `t` numérico y `type`). |
| Transición de un plano | Con un `shot` seleccionado: tipo (cut, dissolve, zoom, luma, whip, burn, warp), segundos, dirección (whip), color de borde (burn), cantidad (warp), casilla **live**. |
| Añadir | Tipo (`shot`, `mechanic.start`, `mechanic.end`, `custom event`, `end`) + **+ Cue at playhead**. |
| Borrar / deshacer | **Delete** · **Undo** (100 niveles). |
| Navegar | Rueda = scrub; Ctrl/⌘ + rueda = zoom; clic en la regla = mover cabezal. |
| Guardar | **Save cues** (o Save all). |

Iconos en los bloques: ◐ dissolve, ⤢ zoom, ☀ luma, ⇶ whip, ✸ burn, ≈ warp, ↝ blend de cámara.

## 5. Keyframes (Theatre.js)

El botón **Keyframes** abre el sequencer de Theatre sobre la pieza. Objetos animables:

| Objeto | Props | Uso |
| --- | --- | --- |
| `Camera` | `override` (0..1), `position {x,y,z}`, `target {x,y,z}`, `roll` (−3,15..3,15), `fov` (5..120; defecto 42) | Cámara manual relativa a `camera.anchor`. `override` mezcla gradualmente el plano activo con la cámara de keyframes. |
| `Keys` | `k1` … `k6` | Valores libres que las fórmulas leen como `keys.k1`. |

Clic derecho en una prop → *Sequence* para animarla; curvas editables. Se guarda en `timeline.json` con *Save all*. Los visitantes solo descargan el núcleo de Theatre (~100 KB); el editor solo existe en el Studio.

## 6. Simulación y autoplay

- **Presets** (`pattern` + `rate`) para ver cada rama de una mecánica sin jugar.
- **autoplay (visualizer)**: el "jugador fantasma" mantiene cada botón cuando la fórmula `auto.left` / `auto.right` de la hoja activa es verdadera. Es lo que se ve en las previews de la web. Ejemplos: alternar `floor(since * 8) % 2 == 0` / `== 1`; tocar en el beat `beatPhase() < 0.08`; perseguir algo `hx - x > 0.5`.

## 7. Capturar portada

*UI → Visualizer → Capture cover (first frame)*: abre la pieza oculta en un iframe de 1600×900 con `?visualizer&muted&hold`, espera a que avise `ready`, le pide el fotograma (con viñeta y fundido tal como se ve) y lo guarda en `experiences/<slug>/cover.jpg`. Guarda la pieza antes; vuelve a capturar si cambias el inicio del visualizer o la escena inicial. Apunta `cover.image` del catálogo a ese archivo.

## 8. API `window.studio`

Todas las mutaciones marcan la pieza como modificada y reaplican la parte afectada (`player.apply(part)`), que resimula hasta el cabezal. Propiedades: `doc` (el `piece.json` en memoria), `player` (ver `15-flujo-de-trabajo-y-pruebas.md`), `cueEditor`.

### Proyecto y UI
| Método | Qué hace |
| --- | --- |
| `setProject(path, v)` | Escribe en `doc` por ruta con puntos (`'song.credit'`, `'input.scheme'`, `'budget.tier'`, `'camera.anchor'`). |
| `setUI(path, v)` | Escribe en `doc.ui` por ruta (`'start.title'`, `'end.outcomes.caught.text'`, `'visualizer.from'`…). |
| `addSecret(id, name, icon?)` | Añade un secreto a `ui.secrets`. |
| `removeSecret(i)` | Quita el secreto i. |
| `setChapters(list)` | Sustituye `doc.chapters` por `[{ t, title, icon? }]` (ordenados por `t`). |
| `addChapter(t, title)` | Añade un capítulo. |

### Escena
| Método | Qué hace |
| --- | --- |
| `addEntity(type, id, params = {})` | Crea una entidad con los params por defecto del prefab + los dados. Error si el id existe. |
| `setParam(id, key, v)` | Cambia un param (reconstruye la entidad). |
| `setRest(id, key, v)` | Valor de reposo de una prop; `null` o `''` lo borra. |
| `removeEntity(id)` | Borra la entidad. |
| `moveEntity(id, dir)` | Sube (−1) o baja (+1) en la lista. |

### Planos
| Método | Qué hace |
| --- | --- |
| `addShot(name, type, fields = {})` | Crea un plano con los defectos del tipo + campos. |
| `setShot(name, key, v)` | Cambia un campo. |
| `removeShot(name)` | Borra el plano. |

### Hojas
| Método | Qué hace |
| --- | --- |
| `addSheet(id, patch = {})` | Crea una hoja vacía (`input: false`, color `#3ddc84`…) + patch. |
| `setSheet(id, key, v)` | Cambia un campo (`label`, `input`, `teach`, `color`, `auto`, `default`…). |
| `removeSheet(id)` | Borra la hoja. |
| `setSheetParam(id, name, v)` / `removeSheetParam(id, name)` | Constantes ajustables. |
| `setSheetVar(id, name, init)` / `removeSheetVar(id, name)` | Variables (número o fórmula inicial). |
| `addFormula(id, section, set, expr)` | Añade fórmula a `onPress` / `onRelease` / `update`. |
| `setFormula(id, section, i, patch)` | Cambia `set` y/o `expr` de la fórmula i. |
| `removeFormula(id, section, i)` / `moveFormula(id, section, i, dir)` | Borrar / reordenar. |
| `addOutcome(id, oid, when)` / `setOutcome(id, i, patch)` / `removeOutcome(id, i)` | Desenlaces. |

### Bindings, reglas, simulación
| Método | Qué hace |
| --- | --- |
| `addBinding(target, expr, smooth?)` | Nuevo binding. |
| `setBinding(i, patch)` | Cambia `target` / `expr` / `smooth` (`smooth` 0 o `''` lo elimina) / `enabled`. |
| `removeBinding(i)` | Borra. |
| `addRule(rule)` / `setRule(i, patch)` / `removeRule(i)` | Reglas `{ when, unlock?, toast? }`. |
| `addSim(p)` / `setSim(i, patch)` / `removeSim(i)` | Presets de simulación. |

### Tiempo, audio y guardado
| Método | Qué hace |
| --- | --- |
| `setCues(list)` | Sustituye todos los cues (y refresca el panel). |
| `async analyze()` | Analiza la canción cargada, guarda `analysis.json` y devuelve un resumen (`"105.3 BPM, first beat …s, N kicks"`). |
| `async setRhythm(patch)` | Modifica el análisis (`grid`, `bpm`, `offset`, `nudge`, `downbeat`, `beatsPerBar`) y lo guarda. |
| `async uploadSong(file)` | Sube un `File` como `song.<ext>` y lo asigna. |
| `async save()` | Guarda los tres archivos. |

Ejemplo desde la consola:

```js
studio.addEntity('motes', 'dust', { center: [0, 2, 40], color: '#ffb070', rise: 0.3 });
studio.addBinding('dust.glow', '0.6 + 0.4 * kick(6)');
studio.addChapter(75.8, { es: 'Huida', en: 'Escape' });
await studio.save();
```
