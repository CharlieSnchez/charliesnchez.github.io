# Beast Runtime + Studio

Objetivo: que el equipo diseñe, ajuste y publique experiencias **sin depender de nadie externo** (ni de Claude).
Todo son estándares web y archivos legibles en el repo: no hay build de JavaScript ni servicios de pago.

```
engine/clock.js     AudioClock: el audio es el reloj maestro (compensa latencia de salida y de input)
engine/input.js     bindLanes: teclado, táctil/ratón por zonas y mandos → "carriles" con timestamp preciso
engine/judge.js     Judge: Perfect/Great/Good/Miss, puntuación, combo, rango y calibración de latencia
engine/director.js  Director: timeline tipo Sequencer (Theatre.js) — modo juego y modo Studio
engine/chart.js     Formato chart.json (notas en beats) y carga
engine/beatmap-editor.js  Panel de notas del Studio (piano-roll, snap, grabación en directo)
engine/offline.js   Render del audio a buffer (para el Studio) y exportación a WAV
engine/perf.js      "Carga máxima": presupuesto por tier, medidor en vivo y resolución adaptativa
```

Ludoclip Nº0 (`experiences/ludoclip-00/index.html`) es la experiencia de referencia: úsala como plantilla.

## Studio (el "Sequencer")

1. `python tools/serve.py` y abre `http://localhost:8791/experiences/ludoclip-00/index.html?studio`
2. Haz clic una vez para activar el audio. **Espacio** reproduce; arrastra el cabezal para hacer scrub con música.
3. En el panel izquierdo selecciona **Camera** o **FX**. Clic derecho en una propiedad → *Sequence* para animarla;
   añade keyframes en la línea de tiempo (curvas editables, como en Unreal/After Effects).
4. **Save timeline** escribe `experiences/<slug>/timeline.json` en el repo (fuera de localhost, lo descarga).
5. Commit + push. Los visitantes cargan solo el núcleo (~100 KB); el editor (~2,6 MB) solo existe en `?studio`.

Propiedades de Ludoclip Nº0:

| Objeto | Propiedad | Qué hace |
| --- | --- | --- |
| Camera | `override` | 0 = cámara procedural (la de siempre) · 1 = cámara de keyframes. Mezcla gradual entre ambas. |
| Camera | `position`, `target`, `roll`, `fov` | Plano manual (solo actúa con `override` > 0). |
| FX | `flash` | Destello blanco adicional (0–1). |
| FX | `tint` | Tinte del fondo (alpha = cantidad). |
| FX | `tunnelSpeed` | Velocidad del túnel (1 = un marco por beat). |
| FX | `beatPulse` | Intensidad del pulso en cada beat. |
| FX | `shake` | Temblor de cámara. |

Para que una experiencia nueva sea editable: declara sus objetos con `director.object(nombre, props)` y lee
`obj.value` cada frame. El diseñador decide el *cómo*; el código solo declara *qué* es animable.

Otros modos: `?debug` (tiempos + medidor de carga), `?debug&bot` (autoplay perfecto para revisar coreografía).

## Beatmap (pistas de notas)

En `?studio`, el panel **BEATMAP** (abajo) muestra los carriles sobre la forma de onda, con la rejilla de
compases/beats y el mismo cabezal que el sequencer.

| Acción | Cómo |
| --- | --- |
| Añadir nota | clic en el carril (se ajusta al *snap*) |
| Mover | arrastrar (tiempo y carril) |
| Borrar | clic derecho (o Alt + clic) |
| Moverse por la canción | rueda del ratón, o arrastrar en la regla de arriba |
| Zoom | Ctrl/⌘ + rueda, o el slider |
| Deshacer | Ctrl/⌘ + Z |
| **Grabar en directo** | activa **● Rec**, dale a **▶ Play** y toca **F / J** al ritmo: cada toque se cuantiza al *snap* |
| Guardar | **Save chart** → `experiences/<slug>/chart.json` (el punto rojo indica cambios sin guardar) |

Snap: 1 beat, 1/2, 1/4, 1/3 (tresillo) o 1/8. Al grabar se descuenta el *input offset* de ⚙, así que calibra
primero si usas auriculares Bluetooth.

`chart.json` guarda las notas **en beats** (`{ "b": 16, "lane": 0 }`) junto al `bpm` y un `offset` en segundos
(del inicio del audio al beat 0): si se ajusta el tempo, las notas siguen cayendo en su sitio. Si una experiencia
no tiene `chart.json`, usa el chart generado en código como semilla.

## Carga máxima (presupuesto de rendimiento)

Cada experiencia declara su dispositivo objetivo en `experiences/catalog.json`:

```json
"budget": { "tier": "mid", "maxMB": 3 }
```

| Tier | Referencia | Draw calls | Triángulos | Texturas | Frame | Peso |
| --- | --- | --- | --- | --- | --- | --- |
| `low` | Android de entrada, 4 GB | 60 | 80k | 12 | 33 ms (30 fps) | 5 MB |
| `mid` | Gama media de hace ~3 años | 150 | 300k | 32 | 16,7 ms (60 fps) | 12 MB |
| `high` | Flagship reciente / portátil | 400 | 1,5M | 64 | 16,7 ms | 25 MB |

Cualquier campo se puede sobrescribir (`"drawCalls": 100`). Tres capas:

1. **Build** (`tools/build.py`): bloquea el deploy si la experiencia pesa más que su `maxMB`.
2. **Medidor** (`?debug` / `?studio`): uso en vivo frente al presupuesto, en verde/ámbar/rojo, y la carga global.
3. **Runtime**: si el frame p90 supera el presupuesto ~1,5 s, baja la resolución por pasos; la recupera cuando hay margen.

Las cifras de los tiers son un punto de partida: **calibradlas midiendo en móviles reales** (un banco pequeño de
dispositivos o BrowserStack) y ajustad `TIERS` en `engine/perf.js` y `TIER_MAX_MB` en `tools/build.py`.

## Ludoclips narrativos: mecánicas, cues y estado (runtime v2)

Un ludoclip **no es un juego de ritmo** (ver el TFG *Devising the ludoclip*): encadena mecánicas cuyas reglas
cambian con la canción, y el input transforma la puesta en escena. Pieza de referencia: la fase **Huida** de
*Tentación* en `experiences/tentacion-escape/` (vertical slice, no listada en el catálogo).

```
engine/song.js        Canción real (archivo) como reloj maestro; se puede arrancar a mitad de tema
engine/cues.js        Pista de cues (el "Global Sequencer"): shots, mechanic.start/end, eventos, end
engine/mechanics.js   Gestor de mecánicas (ciclo enter / press / release / update / exit → outcome)
engine/mechanics/chase.js  Mecánica "Huida": alternar rápido; huir / ser atrapada / secreto
engine/grammar.js     Gramática de dos botones: alterna, simultánea, mantener, mantener+tocar, ritmo, inacción
engine/world.js       Estado de la partida (outcomes) + secretos persistentes en el dispositivo
engine/mannequin.js   Humanoide procedural (placeholder hasta tener modelos con rig en glTF)
engine/cue-editor.js  Panel CUES del Studio: el rundown editable
```

**Cómo fluye:** `cues.json` (tiempo de canción) dispara shots y mecánicas → la mecánica lee la gramática de
input y publica `outputs` (velocidad, distancia, esfuerzo, progreso…) → la escena los usa cada frame (velocidad
de la animación, amanecer, **aspect ratio** 4:3 → 2.2:1 al escapar, 1:1 si la atrapan) → al terminar, el
`outcome` va al `world` y puede desbloquear un secreto.

**Saltar a cualquier momento:** `?from=82` (o mover el cabezal en el Studio) reconstruye el estado simulando
desde el inicio del fragmento con input simulado: lo que en el TFG era la herramienta de "emular todos los
eventos anteriores".

Modos: `?debug` · `?bot=escaped|caught|secret` (input simulado) · `?from=<segundos>` · `?studio`.

En `?studio` hay dos capas: Theatre (cámara/FX, override sobre los planos) y el panel **CUES**: planos como
bloques, mecánicas como segmentos de color (verde = Huida, como en el anexo del TFG) y eventos como rombos.
Arrastra para retemporizar (Shift = sin snap), clic para editar el JSON del cue, **+ Cue at playhead**, Supr para
borrar, **Save cues** → `cues.json`. El selector **Simular** previsualiza cada desenlace.

**La canción:** pon el tema como `experiences/<slug>/song.m4a` (o `.mp3/.ogg/.wav`). Está en `.gitignore`: el repo
es público y la canción tiene licencia. Para publicarla, empaqueta la experiencia con contraseña
(`tools/protect.html`). Sin canción se usa un audio provisional en la misma línea de tiempo.

## Siguientes pasos naturales

- Importar marcadores/MIDI desde el DAW a `chart.json`.
- Tipos de nota extra (notas largas/hold, dobles explícitas) y más de dos carriles.
- Grabación del highlight de la partida (MediaRecorder) para compartir en redes.
- Plantilla `experiences/_template/` para arrancar experiencias nuevas en minutos.
