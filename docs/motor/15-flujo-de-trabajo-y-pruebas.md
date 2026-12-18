# 15 · Flujo de trabajo y pruebas

Cómo se trabaja día a día con el motor: servidor local, parámetros de URL, simulación de jugadores, depuración con `window.__player`, convenciones de commits y cómo añadir una capacidad nueva al motor para que aparezca sola en el Studio.

Ver también: `03-studio.md` · `12-rendimiento-y-presupuestos.md` · `13-web-publicacion-y-previews.md` · `01-vision-general.md`

---

## 1. Servidor local

```
python tools/serve.py 8791        # o la configuración "site" de .claude/launch.json
```
- Sirve el repo en `http://localhost:8791`, solo en 127.0.0.1. Ejecuta `build.py` al arrancar y lista los errores del catálogo.
- Endpoints de desarrollo (los usa el Studio):
  - `GET /__dev/list?dir=` lista archivos bajo `private/` o `experiences/`.
  - `PUT /__dev/write?path=` escribe un archivo, **solo** bajo `experiences/`.
- Studio: `http://localhost:8791/studio/?piece=<slug>`.
- Pieza: `http://localhost:8791/experiences/<slug>/`.

## 2. Parámetros de URL de una pieza

| Parámetro | Efecto |
| --- | --- |
| `?debug` | Medidor de rendimiento, log `[warmUp]`, `window.__player`. |
| `?from=<s>` | Empieza en ese segundo (botón "Play from N"). |
| `?autoplay` | Salta la pantalla de título si el audio puede sonar (500 ms). |
| `?sim=<id>` | Simula un jugador: `auto` (fórmulas `auto` de cada hoja) o un preset de `piece.simulate`. |
| `?visualizer` | Se juega sola en bucle (`ui.visualizer.from/to`); un clic activa el sonido. |
| `&muted` | (visualizer) Sin audio, reloj de pared. |
| `&hold` | (visualizer) Espera quieta en el primer fotograma a `postMessage({bx:'preview', cmd:'play'})`; responde a `cmd:'poster'`. |
| `?nofx` | Sin posproceso (comparar o medir). |
| `?studio` | Abre Theatre.js sobre la pieza (keyframes); **no** son los paneles de BEAST STUDIO, que viven en `/studio/`. |

Se combinan: `?from=84&sim=auto&debug`.

## 3. Simular jugadores

- **Autoplay** (`?sim=auto`, Studio → *Simulate → autoplay*): cada hoja con input mantiene los botones según `auto.left` / `auto.right`. Debe conseguir el mejor desenlace (sirve de prueba de que es posible).
- **Presets** en `piece.json → simulate`: `{ id, label, pattern: "alternate" | "single" | "together" | "none", rate }` (pulsaciones por segundo). `none` = no tocar nada: comprueba el peor desenlace y los secretos de "no pulsar".
- **Ajustar dificultad con un humano simulado**: en la consola, recorre la pieza con `__player.simulateTo(t)` y un patrón con tiempo de reacción (0,3–0,45 s) para ver si llega a tiempo (así se ajustó Riesgo de Tentación).
- Comprueba cada sección con: autoplay (mejor), `none` (peor) y uno intermedio.

## 4. Depurar con `window.__player` (`?debug` o Studio)

| Miembro | Qué es |
| --- | --- |
| `doc` | El `piece.json` cargado. |
| `cues`, `sheets`, `bindings`, `rules` | Pistas de cues, hojas (`sheets.values(id)`, `sheets.value(id, nombre)`, `sheets.outcomes`), bindings y reglas. |
| `world` | Variables `world.*`. |
| `kit` | `SceneKit` (`prefabs.js`): `kit.entities.get('<id>')` → `{ id, type, def, inst, props }`. |
| `frame`, `uiProps` | Valores actuales de `frame.*` y `ui.*`. |
| `live` | Contexto de evaluación (lo que leen las fórmulas). |
| `ui` | La interfaz (`PieceUI`). |
| `actx`, `audio` | AudioContext y reproductor. |
| `camera`, `renderer`, `post` | three.js y el posproceso. |
| `setAnalysis(a)` | Sustituye el análisis de la canción. |
| `director`, `directorReady` | Theatre.js. |
| `t`, `song` | Tiempo actual y datos de la canción (`from`, `to`, `url`…). |
| `simPreset` | Preset de simulación activo (asignable: resimula). |
| `simulateTo(t)` | Reinicia y simula hasta `t` (pasos de 1/60, máx. 20 000 pasos ≈ 333 s). |
| `start(from)`, `prepareAudio()` | Arrancar / preparar audio. |
| `step(t, dt)` | Un paso de lógica. |
| `apply(part)` | Reaplica una parte del documento (`scene`, `shots`, `sheets`, `bindings`…). |
| `setCues(list)` | Sustituye los cues. |
| `onFrame(fn)` | Callback por fotograma. |
| `poster()` | Data URL JPEG del fotograma actual. |
| `url` | Parámetros de la URL. |

Ejemplos:
```js
__player.simulateTo(120); __player.sheets.values('duel')              // params + vars de una hoja en 120 s
__player.kit.entities.get('hero').inst.weights()                       // qué clips aportan a un avatar
__player.kit.entities.get('car').props                                 // props actuales de una entidad
```
En el Studio, `window.studio` ofrece la API de edición (ver `03-studio.md`).

### Lista de comprobación cuando "no pasa nada"
1. ¿El destino existe? (prop declarada por el prefab; un nombre erróneo se ignora en silencio).
2. ¿La fórmula da `NaN`/`undefined`? (lee una hoja antes de que empiece: devuelve el reposo).
3. ¿Usa funciones de input en un binding? (solo existen dentro de hojas).
4. ¿La entidad es visible en ese plano?
5. ¿Otro binding más abajo pisa el mismo destino? (gana el último).

## 5. Convenciones

- **Commits** en inglés, descriptivos, con prefijo: `Engine: …` (motor), `Studio: …`, `<Pieza>: …` (`KIZAO: …`, `Tentación: …`), `Avatars: …`, `Theatre: …`. Explica el qué y el porqué en la frase.
- Las piezas se escriben con el Studio; edita el JSON a mano solo para cambios masivos.
- `docs/ENGINE.md` es el diario de cambios del motor (cronológico); esta documentación es la referencia ordenada.
- Nunca subas fuentes privadas (`private/`) ni canciones sin derechos.

## 6. Añadir una capacidad al motor

| Quiero… | Dónde | Aparece en el Studio |
| --- | --- | --- |
| Un prefab nuevo | Una entrada en `PREFABS` de `engine/prefabs.js` (o un módulo aparte importado allí, como `street.js`, `avatar.js`, `debris.js`, `fire.js`): `{ label, category, params: { nombre: P.num(def, min, max, paso) / P.color / P.vec3 / P.select / … }, props: { nombre: reposo }, create({ scene, renderer, … }, p) }`. `create` devuelve `{ object, update(props, dt, t, song), anchor?(part), dispose? }`. | Sí, automáticamente: `params` generan el formulario (tipo, rango, opciones, ayuda) y `props` los destinos enlazables con su reposo. |
| Un tipo de plano | `SHOT_TYPES` en `engine/shots.js`: `{ label, params, resolve(def, k, ctx) }` → pose. | Sí: formulario de la pestaña Shots. |
| Una función para fórmulas | `FUNCS` en `engine/expr.js` (matemática pura) o `AudioFeatures.fns()` en `engine/analysis.js` (musical). Las de input, en `sheets.js`. | Aparece en la ayuda del editor de fórmulas si se documenta allí. |
| Un destino `frame.*` | `FRAME_DEFAULTS` en `player.js` + usarlo en el render; añadirlo a la lista de destinos del Studio. | Solo si se añade a la lista (si no, se escribe a mano). |
| Un destino `ui.*` | `UI_DEFAULTS` en `player.js` + `ui.frame()` en `ui.js` + lista del Studio. | Igual. |
| Un tipo de cue | `cues.js` y el despacho en `player.js`; panel CUES en `studio.js`. | Solo si se añade al panel. |

Reglas del motor:
- **Determinista**: todo debe depender del tiempo de canción y del estado de las hojas, para que saltar (simular desde el principio) dé el mismo resultado. Nada de `Math.random()` sin semilla ni estado acumulado fuera de las hojas.
- **Barato en reposo**: un efecto a 0 no debe costar (posproceso, toon, bend).
- **Unidades claras**: declara la unidad en la ayuda del param (vueltas, grados, rad, m).
