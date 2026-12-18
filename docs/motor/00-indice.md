# Beast Runtime + BEAST STUDIO · Documentación

Documentación de referencia del motor web propio (Beast Runtime) y su editor sin código (BEAST STUDIO), pensada para un diseñador técnico que llega nuevo. Cada página es una página de Notion; el número indica su lugar en el árbol. Los nombres y valores por defecto están tomados del código (`engine/*.js`, `studio/studio.js`); `docs/ENGINE.md` es el diario cronológico de cambios del que parte.

Ver también: `01-vision-general.md` · `16-glosario.md`

---

## Árbol de páginas

- **00 · Índice** (`00-indice.md`): este árbol.
- **01 · Visión general** (`01-vision-general.md`): qué son el motor y el Studio, arquitectura, arranque y orden exacto de cada fotograma.
- **02 · Anatomía de una pieza** (`02-anatomia-de-una-pieza.md`): archivos de `experiences/<slug>/` y esquema de `piece.json` sección a sección.
- **03 · BEAST STUDIO** (`03-studio.md`): pestañas, panel de cues, guardado y la API de consola `window.studio`.
- **04 · Escena y prefabs** (`04-escena-y-prefabs.md`): entidades, params frente a props, valores de reposo, unidades y el mapa de familias.
  - **04a · Entorno y luces** (`04a-prefabs-entorno-y-luces.md`): sky, sea, fog, look, terrain, hemiLight, moonLight, spotLight, pointLight, lightShaft.
  - **04b · Arquitectura y movimiento** (`04b-prefabs-arquitectura-y-movimiento.md`): steppedTower, causeway, pagoda, slabTower, road, street, path, con sus fórmulas.
  - **04c · Personajes y vehículos** (`04c-prefabs-personajes-y-vehiculos.md`): character, avatar, vehicle, snake.
  - **04d · Props y efectos** (`04d-prefabs-props-y-efectos.md`): primitive, blockGrid, scatter, chat, crt, debris, motes, streaks, trail, burst, fire, hologram, marker.
- **05 · Cámara y planos** (`05-camara-y-planos.md`): tipos de plano, animación `to…`, lente, doble exposición, blend, transiciones y destinos `frame.*`.
- **06 · Tiempo, cues y capítulos** (`06-tiempo-cues-y-capitulos.md`): `cues.json`, tipos de cue, capítulos, tramo del visualizer, pausa y cuenta atrás.
- **07 · Mecánicas: hojas y fórmulas** (`07-mecanicas-sheets-y-formulas.md`): hojas, lenguaje de fórmulas con todas sus funciones, input, bindings, reglas y ejemplos reales.
- **08 · Audio y sincronía** (`08-audio-y-sincronia.md`): reloj de audio, `analysis.json`, funciones musicales y cómo sincronizar con sutileza.
- **09 · Personajes y animación** (`09-personajes-y-animacion.md`): maniquí, modelos riggeados, clips, pies que no patinan, avatares VRM, acts y slots, montar en coches.
- **10 · Look y posproceso** (`10-look-y-postproceso.md`): bloom, gradación, película, cel shading, contorno, lente, costes y recetas de look.
- **11 · Interfaz: HUD y menús** (`11-interfaz-hud-y-menus.md`): configuración `ui`, destinos `ui.*`, cards, pantallas de inicio, pausa y final, idiomas.
- **12 · Rendimiento y presupuestos** (`12-rendimiento-y-presupuestos.md`): tiers, medidor `?debug`, adaptación automática, warmUp y costes medidos.
- **13 · Web, publicación y previews** (`13-web-publicacion-y-previews.md`): catálogo, build, despliegue, previews en vivo, captura de portada y experiencias privadas.
- **14 · Recetas** (`14-recetas.md`): 18 patrones probados (transición en un plano, conducción, golpes en el beat, minijuegos, cámara lenta…).
- **15 · Flujo de trabajo y pruebas** (`15-flujo-de-trabajo-y-pruebas.md`): servidor, parámetros de URL, simulación, `window.__player`, convenciones y cómo ampliar el motor.
- **16 · Glosario** (`16-glosario.md`): términos del motor, el Studio y esta documentación.

## Por dónde empezar

| Si quieres… | Lee |
| --- | --- |
| Entender el sistema en 10 minutos | 01 → 02 → 03 |
| Montar una escena | 04 y sus subpáginas, 10 |
| Dirigir la cámara | 05, 06 |
| Diseñar una mecánica | 07, 08, 14 |
| Poner personajes | 09, 04c |
| Publicar | 12, 13 |
| Depurar o ampliar el motor | 15 |

## Convenciones de esta documentación

- `código` = nombre exacto en el JSON o el código. Los valores por defecto son los de la declaración en el código.
- Unidades: m (metros), s (segundos de canción), vueltas (1 = 360°), medias vueltas, rad o grados según el campo; cada tabla lo indica.
- Ejemplos de fórmulas: `destino ← fórmula` es un binding.
