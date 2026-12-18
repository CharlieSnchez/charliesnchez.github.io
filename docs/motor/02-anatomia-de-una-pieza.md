# 02 · Anatomía de una pieza

Una pieza es una carpeta `experiences/<slug>/` con una página genérica y unos pocos JSON. Aquí está cada archivo, el esquema de `piece.json` sección a sección y cómo entra la pieza en la web (catálogo y build).

Ver también: `01-vision-general.md` · `03-studio.md` · `06-tiempo-cues-y-capitulos.md` · `13-web-publicacion-y-previews.md`

---

## 1. La carpeta

```
experiences/<slug>/
├── index.html       página genérica (igual en todas las piezas)
├── piece.json       la pieza: canción, escena, planos, mecánicas, bindings, reglas, UI…
├── cues.json        cuándo pasa cada cosa (lista de cues ordenada por t)
├── timeline.json    keyframes de Theatre.js (override de cámara + Keys k1…k6)
├── analysis.json    análisis de la canción (beats, bombos, bandas) — lo genera el Studio
├── song.mp3         la canción (normalmente fuera de git, ver abajo)
├── cover.jpg        portada 16:9 = primer fotograma del visualizer (Capture cover)
├── share.jpg        imagen con título para previsualizaciones de enlaces
└── assets/
    ├── models/      .glb (personajes Mixamo, vehículos, formas) y .vrm (avatares)
    ├── clips/       animaciones .glb (Mixamo) — una animación por archivo
    └── ui/          iconos, títulos, burbujas de chat (.webp/.png)
```

| Archivo | Obligatorio | Lo escribe | Notas |
| --- | --- | --- | --- |
| `index.html` | sí | Studio (al crear la pieza) | Importa `three` por importmap y llama a `createPlayer()`. No contiene nada propio de la pieza. |
| `piece.json` | sí | Studio → Save | Si falta, el reproductor lanza `piece.json not found next to this page`. |
| `cues.json` | no | Panel CUES / Save | Sin él, `[]`. |
| `timeline.json` | no | Botón Keyframes + Save | Estado de Theatre (`sheetsById.Main.sequence`). |
| `analysis.json` | no | Project → Rhythm → Analyze song | Sin él, las funciones musicales devuelven 0 (y `beatLen` asume 120 BPM). |
| `song.*` | no | Project → Song (subir) | `.mp3/.m4a/.ogg/.wav`. Sin canción suena silencio y el UI avisa "No song file yet". |

**Canciones y git.** `.gitignore` excluye `experiences/*/song.*` (canciones con licencia: el repo es público). Hay excepciones explícitas para piezas con derechos aclarados (`tentacion`, `tentacion-escape`) o uso legítimo documentado (`kizao`). Para piezas privadas, ver piezas protegidas en `13-web-publicacion-y-previews.md`.

**La página genérica** (`PLAYER_PAGE` en `studio.js`):

```html
<script type="importmap">{ "imports": { "three": "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js" } }</script>
<script type="module">import { createPlayer } from '/engine/player.js'; createPlayer();</script>
```

## 2. `piece.json`, sección a sección

```json
{
  "version": 1, "slug": "mi-pieza", "title": "Mi pieza",
  "song":   { "file": "song.mp3", "from": 0, "to": 204.8, "credit": "Canción — Artista" },
  "input":  { "scheme": "AD" },
  "budget": { "tier": "mid" },
  "camera": { "anchor": "martyr" },
  "frame":  { "exposure": 1.05 },
  "scene":  { "entities": [ … ] },
  "shots":  { "wide": { "type": "static", … } },
  "sheets": [ … ], "bindings": [ … ], "rules": [ … ],
  "simulate": [ { "id": "none", "label": "no input", "pattern": "none", "rate": 0 } ],
  "ui": { … }, "chapters": [ … ]
}
```

### 2.1 Cabecera

| Campo | Tipo | Defecto | Qué es |
| --- | --- | --- | --- |
| `version` | número | 1 | Versión del formato. |
| `slug` | texto | — | Identificador; también id del proyecto Theatre y clave de secretos. |
| `title` | texto | — | Título (pantalla de inicio por defecto, nombre en el Studio). |
| `secretsKey` | texto | `slug` | (opcional) Clave de `localStorage` para los secretos (`ba.secrets.<clave>`). Útil para que dos piezas compartan secretos. |
| `world` | objeto | `{}` | (opcional) Valores iniciales de `world.*` (variables del mundo). |

### 2.2 `song`

| Campo | Tipo | Defecto | Qué es |
| --- | --- | --- | --- |
| `file` | texto | `''` | Ruta relativa a la pieza. |
| `from` | s | 0 | Primer segundo de canción que cubre la pieza (y desde donde arranca "Jugar"). |
| `to` | s | 60 | Último segundo. La línea de tiempo de Theatre dura `to + 1`. |
| `credit` | texto | `''` | Texto pequeño en la pantalla de inicio. |

### 2.3 `input`

| Campo | Valores | Qué es |
| --- | --- | --- |
| `scheme` | `AD` (defecto) · `FJ` | Mapa de teclas de los dos botones (ver `07-mecanicas-sheets-y-formulas.md` → Input). |

### 2.4 `budget`

`{ "tier": "low" | "mid" | "high", …overrides }`. Lo lee el **reproductor** (medidor, DPR, bloom). El presupuesto de **peso de descarga** (`maxMB`) que valida el build vive en `catalog.json`. Ver `12-rendimiento-y-presupuestos.md`.

### 2.5 `camera`

| Campo | Qué es |
| --- | --- |
| `anchor` | Id de la entidad respecto a la que se expresan los keyframes de cámara de Theatre (`Camera.position/target`). Vacío = origen del mundo. |

### 2.6 `frame`

Valores de reposo de los destinos `frame.*` (los bindings los sobrescriben cada paso). Defectos del motor: `aspect 0, fade 0, exposure 1.05, shake 0, zoom 1, flash 0, roll 0, warp 0, fisheye 0, bend 0, twist 0, coil 0, coilUp 0, coilLen 120, bendStart 12, double 1, timeScale 1`. Detalle en `05-camara-y-planos.md` y `10-look-y-postproceso.md`.

### 2.7 `scene.entities`

Lista de entidades. El orden importa: es el orden de actualización (y para `fog` / `look`, la **última visible** de la lista es la que manda).

```json
{ "id": "martyr", "type": "character",
  "params": { "model": "assets/models/martyr.glb", "path": "escPath", "start": 30 },
  "props":  { "armL": -1, "visible": 0 },
  "visible": true }
```

| Campo | Qué es |
| --- | --- |
| `id` | Único. Se usa en bindings (`martyr.speed`), planos (`target`) y fórmulas. |
| `type` | Clave de `PREFABS` (ver `04-escena-y-prefabs.md`). |
| `params` | Parámetros de construcción (cambiar uno reconstruye la entidad). Lo no indicado toma el defecto del prefab. |
| `props` | **Valores de reposo** de las props enlazables (los que se ven si ningún binding escribe). Solo se aceptan claves del prefab y `visible`. |
| `visible` | `false` = oculta siempre (independiente de la prop `visible`). |

### 2.8 `shots`

Objeto `nombre → definición de plano` (`{ "type": "chase", "target": "car", … }`). Ver `05-camara-y-planos.md`.

### 2.9 `sheets`, `bindings`, `rules`

Mecánicas, `destino ← fórmula` y reglas de secretos/avisos. Ver `07-mecanicas-sheets-y-formulas.md`.

### 2.10 `simulate`

Jugadores simulados para previsualizar ramas en el Studio (`?sim=<id>` en el reproductor):

| Campo | Valores | Qué es |
| --- | --- | --- |
| `id`, `label` | texto | Identificador y nombre en el desplegable Simulate. |
| `pattern` | `alternate` · `single` · `together` · `none` | Alterna lados, solo izquierda, ambos a la vez o nada. |
| `rate` | pulsaciones/s | Ritmo de pulsación (cada pulsación dura `min(0.05, 0.5/rate)` s). |

Existe además el preset implícito `auto` (**autoplay**): sigue las fórmulas `auto` de cada hoja.

### 2.11 `ui` y `chapters`

Pantallas, HUD, idioma, cards, visualizer, secretos y capítulos. Ver `11-interfaz-hud-y-menus.md` y `06-tiempo-cues-y-capitulos.md`.

## 3. `cues.json` y `timeline.json` (resumen)

```json
[ { "t": 0, "type": "shot", "shot": "wide" },
  { "t": 75.8, "type": "mechanic.start", "id": "escape" },
  { "t": 84.27, "type": "shot", "shot": "dreamChase", "transition": "warp", "fade": 0.6, "live": true },
  { "t": 204.8, "type": "end" } ]
```

`timeline.json` es el estado guardado de Theatre.js (`definitionVersion 0.4.0`; hoja `Main` con una secuencia que cubre toda la canción). Solo lo edita el botón **Keyframes** del Studio. Detalles: `06-tiempo-cues-y-capitulos.md` y `05-camara-y-planos.md`.

## 4. Las piezas reales, en cifras

| | Tentación | KIZAO |
| --- | --- | --- |
| Canción | 0–204,8 s | 0–222 s |
| Entidades | 146 (23 `character`, 12 `fog`, 12 `look`, 10 `sky`…) | 80 (19 `road`, 5 `street`, 5 `avatar`, 4 `fire`…) |
| Planos | 54 (24 `follow`, 22 `static`, 5 `chase`, 2 `orbit`, 1 `track`) | 64 (52 `chase`, 7 `static`, 3 `orbit`, 2 `path`) |
| Hojas | 9 (`escape`, `provocation`, `verdict`, `elusion`, `longing`, `pursuit`, `constriction`, `risk`, `limo`) | 8 (`cruise`, `drive`, `dream`, `fly`, `duel`, `shoot`, `climax`, `onfoot`) |
| Bindings / reglas | 372 / 8 | 282 / 21 |
| Cues | 65 | 80 |
| Budget (piece.json) | `mid` | `high` |

Tentación coloca cada fase en su zona del mundo (Intro x = −3000, Elusión x = +3000, Provocación z = +3000…) y decide qué se ve con bindings `entidad.visible`. KIZAO usa varias calles (`street`) en zonas distintas y encadena una hoja por sección, cada una arrancando donde acabó la anterior (`vars: { "x": "fly.lx" }`).

## 5. Entrar en la web: `catalog.json` y build

La web entera sale de `experiences/catalog.json`. Una pieza del motor se registra así (ejemplo real, resumido):

```json
{ "slug": "kizao", "title": "KIZAO", "type": "Ludoclip", "kind": "hosted", "date": "2026-12-14",
  "summary": "…", "description": "…", "input": ["keyboard", "touch"], "duration": "3 min 40 s",
  "accent": "#c8201c", "aspect": "16/9",
  "cover": { "image": "experiences/kizao/cover.jpg", "share": "experiences/kizao/share.jpg" },
  "entry": "experiences/kizao/index.html", "preview": "visualizer",
  "budget": { "tier": "mid", "maxMB": 8 }, "featured": true }
```

`tools/build.py` valida el catálogo, comprueba el peso de cada pieza frente a su `maxMB` y genera `x/<slug>/index.html`, `sitemap.xml` y `404.html`. Todos los campos y el despliegue: `13-web-publicacion-y-previews.md`.
