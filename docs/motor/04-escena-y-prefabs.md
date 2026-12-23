# 04 · Escena y prefabs

La escena de una pieza es una lista de **entidades**; cada entidad es una instancia de un **prefab** (un tipo de la biblioteca `PREFABS`). Esta página explica cómo funciona un prefab y la `SceneKit`; las referencias completas de cada tipo están en las subpáginas 04a–04d.

Ver también: `04a-prefabs-entorno-y-luces.md` · `04b-prefabs-arquitectura-y-movimiento.md` · `04c-prefabs-personajes-y-vehiculos.md` · `04d-prefabs-props-y-efectos.md` · `07-mecanicas-sheets-y-formulas.md` · `09-personajes-y-animacion.md`

---

## 1. Qué declara un prefab

Cada tipo de `engine/prefabs.js` (y `street.js`, `avatar.js`, `debris.js`, `fire.js`) declara:

| Parte | Qué es | Quién la usa |
| --- | --- | --- |
| `label`, `category` | Nombre y familia en el desplegable del Studio. | Studio |
| `params` | Parámetros de **construcción**, con tipo, defecto y rango. Cambiar uno **reconstruye** la entidad. | Inspector del Studio, `piece.json → params` |
| `props` | Valores de **tiempo de ejecución** que se pueden enlazar (`entidad.prop ← fórmula`). Todas las entidades tienen además `visible` (1 = visible). | Bindings, fórmulas, valor de reposo |
| `create(ctx, params)` | Código que construye los objetos 3D y devuelve la instancia. | Motor |

La instancia puede implementar: `object` (raíz 3D), `step(props, dt)` (lógica en cada paso de simulación, también al avanzar rápido), `update(props, dt, t, song)` (presentación en cada fotograma), `anchor(part)` (punto que siguen cámaras y luces), `reset()` y `dispose()`.

### Tipos de parámetro

| Tipo | Control en el Studio | Valor en JSON |
| --- | --- | --- |
| `number` | Slider + número (con rango min–max y paso) | `12.5` |
| `color` | Selector de color | `"#ff2a3a"` (`""` = vacío / desactivado, donde se indica) |
| `vec3` | Tres números | `[0, 1.5, -20]` |
| `bool` | Casilla | `true` |
| `select` | Desplegable de opciones | `"limo"` |
| `entity` | Desplegable de ids (filtrado por tipo con `of`, que puede ser una lista) | `"martyr"` |
| `model` | Archivos `.glb/.gltf/.vrm` de la carpeta de la pieza | `"assets/models/limo.glb"` |
| `models` | Texto `nombre=archivo, …` (todos se precargan) | `"drive=assets/clips/drive.glb, idle=…"` |
| `image` | Archivos `.png/.webp/.jpg` de la carpeta | `"assets/ui/chat1.webp"` |
| `acts` | Tabla de filas (actuación de un `avatar`) | `[{ "t": 0, "clip": "sit", "loop": true }]` |
| `text` | Campo de texto | `"PUT ME ON"` |

Los archivos cuyo nombre empieza por `_` no aparecen en los desplegables (carpetas `_src` con fuentes).

## 2. `SceneKit` (cómo vive la escena)

| Método | Qué hace |
| --- | --- |
| `build(list)` | Destruye todo y crea las entidades en **dos pasadas** (primero las registra, luego las construye), así que una entidad puede referirse a otra declarada más abajo. |
| `rebuild(def)` / `remove(id)` | Reconstruye o borra una entidad (el Studio lo hace al cambiar params). |
| `resetState()` | Props a valores de reposo y `reset()` de cada instancia (al saltar en el tiempo). |
| `set('id.prop', v)` | Escribe una prop (lo usan los bindings). Destinos desconocidos o valores `null`/`undefined` se ignoran. |
| `get('id.prop')` | Lee una prop. |
| `step(dt)` | `inst.step(props, dt)` de cada entidad (lógica). |
| `update(dt, t, song)` | Aplica `visible` y llama a `inst.update(props, dt, t, song)`. `t` = reloj propio (ralentizable por `frame.timeScale`); `song` = tiempo de canción. |
| `anchor(id, part)` | Punto de anclaje (`root`, `chest`, `head` en personajes) para cámaras, luces y adjuntos. |
| `yaw(id)` / `quat(id)` | Hacia dónde mira una entidad (radianes sobre y, 0 = +z) / orientación completa (planos `chase`). |
| `targets()` | Todas las `entidad.prop` enlazables (autocompletado del Studio). |

**Modelos que aún no han llegado.** El reproductor precarga todos los modelos antes de construir. En el Studio, si eliges un modelo nuevo, la entidad se construye sin él y se reconstruye cuando termina de cargar.

### Valores de reposo y props

- Cada paso, antes de evaluar bindings, las props de cada entidad vuelven a su **reposo** = defecto del prefab sobrescrito por `entity.props` del JSON.
- Los bindings escriben en orden. Una fórmula que lee `otra.prop` obtiene el valor ya escrito en este paso, o el del paso anterior si esa prop se enlaza más abajo.
- `entidad.distance` y `entidad.velocity` son lecturas especiales (metros recorridos y velocidad de un `character` por su camino).

### Convenciones de unidades (¡ojo!)

No todas las rotaciones usan la misma unidad. Revisa el comentario de cada prop:

| Unidad | Dónde |
| --- | --- |
| **vueltas** (1 = 360°) | `primitive.rotY`, `vehicle.heading`, `vehicle.tilt`, `marker.rotY/tilt`, `crt.rotY/tilt` |
| **medias vueltas** (1 = 180°) | `character.turn`, `avatar.turn/headYaw/headPitch/spin/tumble`, `avatar.holdTurn` |
| **radianes** | `character.headPitch`, planos `roll`, `frame.roll` |
| **grados** | `character.facing`, `avatar.facing`, `character.holdTurn`, `ui.iconRot`, `orbit.angle`, el param `rotation` (vec3) de `primitive`, `blockGrid`, `chat`, `hologram`, `crt` |

## 3. Catálogo por familias

| Familia (categoría en el Studio) | Prefabs | Página |
| --- | --- | --- |
| Environment | `sky`, `sea`, `fog`, `look`, `terrain` | 04a |
| Lights | `hemiLight`, `moonLight`, `spotLight`, `pointLight`, `lightShaft` | 04a |
| Architecture | `steppedTower`, `causeway`, `pagoda`, `slabTower`, `road`, `street` | 04b |
| Motion | `path` | 04b |
| Characters | `character`, `avatar`, `vehicle`, `snake` | 04c |
| Props | `primitive`, `blockGrid`, `scatter`, `chat`, `crt`, `debris`, `cones` (en World) | 04d |
| Props (primer plano) | `bigHand`, `microbot` | 04d |
| Effects | `motes`, `streaks`, `trail`, `burst`, `fire`, `hologram`, `marker`, `eyeMacro`, `mouthMacro`, `rearMirror` | 04d |

### Reglas generales útiles

- **Varios mundos en una pieza**: cada lugar tiene sus entidades en una zona distinta y se encienden con `entidad.visible`. El cielo siempre rodea a la cámara; de `fog` y `look` manda la **última visible** de la lista.
- **Offsets `x / y / z`**: casi todos los props llevan un desplazamiento en metros sobre su `position`; así se anima sin reconstruir.
- **Máscaras de bits** (`knocked`, `carved`, `bricks`, `litMask`…): bit i = elemento i. En fórmulas: `bit(m, i)`, `setbit(m, i, on)`, `bits(m)`.
- **Fórmulas compartidas**: `road`, `street`, `debris` y `snake` documentan la fórmula exacta de su geometría (centro de la carretera, posición del obstáculo i…) para que una hoja calcule lo mismo y detecte choques.
- **Sin estado oculto**: `burst.time` (segundos desde la explosión), `character.shatter`, `debris.kickTime` se escriben como "tiempo desde X", así saltar en el tiempo funciona.
