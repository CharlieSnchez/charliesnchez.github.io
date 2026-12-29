# 09 · Personajes y animación

El motor tiene dos caminos para personajes: **`character`** (un maniquí procedural con poses, que puede vestirse con un modelo riggeado de Mixamo y reproducir clips) y **`avatar`** (un personaje anime VRM con cara, físicas y clips de Mixamo organizados en *acts* y *slots*). Esta página explica cuándo usar cada uno y cómo animarlos; los parámetros completos están en `04c-prefabs-personajes-y-vehiculos.md`.

Ver también: `04c-prefabs-personajes-y-vehiculos.md` · `14-recetas.md` · `12-rendimiento-y-presupuestos.md`

---

## 1. ¿`character` o `avatar`?

| Necesito… | Usa |
| --- | --- |
| Figuras estilizadas, estatuas, siluetas, bailarines congelados, cosas que se rompen en cristales | `character` (maniquí, con o sin modelo) |
| Que el personaje corra por un camino con los pies sin patinar, perseguido por otro | `character` (`path`, `leader`, run por distancia) |
| Poses de acción procedurales enlazadas a la mecánica (puñetazo, guardia, mortal…) | `character` |
| Cara expresiva (alegría, enfado, vocales, parpadeo), pelo y ropa con inercia, shader anime de autor | `avatar` |
| Animación realista de mocap encadenada en el tiempo (sentado, conducir, pelear, caer) | `avatar` (`acts` + `slots`) |

## 2. `character`: el maniquí y sus capas

### 2.1 Maniquí procedural (`mannequin.js`)
Figura articulada de cápsulas (cadera, columna, cabeza, brazos, piernas). Todas las poses son props:

- **Correr por distancia**: el ciclo de carrera avanza con los metros recorridos, así que **los pies nunca patinan** a ninguna velocidad. `run` = −1 calcula la intensidad de carrera a partir de la velocidad (`|vel| / 6`).
- **Movimiento**: con `path` avanza `speed` m/s desde `start`; con `leader` se coloca a `offset` metros de su líder (persecuciones). Sin camino: `position` + `facing`. `lateral`, `lift`, `x`, `z`, `turn` (medias vueltas) desplazan encima.
- **Poses**: `armL/armR` (−1 móvil, 0 reposo, 1 arriba), `legL/legR`, `bend`, `lean`, `hug`, `caught`, `reach`, y las de acción: `punchL/R`, `crouch`, `spread`, `pitch`, `flip`, `guard`, `windL/R`, `recoil`, `look`, `tuck`, `flail`, `reachUp`, `kick`. Se combinan; la columna, el cuello y la cadera acompañan.
- **Materia**: `roughness`/`metalness` (estatua negra brillante, cromo), `shards` + `shatter` (romperse en cristales: `shatter = t - momentoDelGolpe`), `shade` (fundirse en negro), `rimColor` / `scatter` (piel).

### 2.2 Vestir con un modelo riggeado (`character.model`, `rig.js`)
Un `.glb` con esqueleto Mixamo se coloca encima del maniquí. El maniquí sigue calculando todas las poses, invisible, y cada fotograma copia sus rotaciones a los huesos del modelo (como rotaciones desde el reposo, en espacio mundo; los brazos en T del modelo se bajan primero al reposo del maniquí). Los huesos se encuentran por sufijo de nombre (`mixamorig:Hips`, `mixamorigHips`, `Hips`…).

- La malla llamada `headwear` toma `headwearColor` y se oculta con `headwear: none`; `modelHeadwear: procedural` la cambia por la venda/máscara procedural.
- **Ropa** pintada por hueso: `shirt` (torso y brazos), `pants`, `shoes`, `gloves`; `sleeves`. Cada personaje tiene su copia de geometría: dos con el mismo `.glb` pueden vestir distinto.
- **Accesorios** colgados del hueso de la cabeza y ajustados al cráneo: `hair`, `hat`, `glasses`, `hood`, `earrings`, `chain`, `eye: cyclops`.
- **Estilo anime**: `face: anime` (ojos grandes, cejas, boca; sin luz; las normales de la cabeza se curvan hacia una esfera para una cara lisa), `headScale`, `slim`, `faceDepth`, `irisColor`, `browColor`; `shout` abre la boca.
- **Objetos en la mano**: `hold` (shotgun, pistol, bat, phone) en el hueso de la mano del modelo; `aim` 0..1 lo alinea con el antebrazo; el móvil va en el marco del hueso (`holdOffset` m, `holdTurn` grados). Ejemplo: móvil apaisado entre las palmas en el clip de caminar escribiendo: `holdTurn [90, 72.5, −25.2]`, `holdOffset [0.002, 0.04, 0.066]`.
- Los cuerpos con esqueleto no se recortan por frustum (evita que desaparezcan al saltar o ir sentados).

### 2.3 Clips de animación en `character`
- `clip`: un `.glb` con una animación del mismo esqueleto, **retargeteada** (cada hueso según la diferencia entre el reposo del clip y el del modelo, así que sirven clips de otros FBX de Mixamo).
- `clipMix` (0..1) lo mezcla con la pose procedural (0 = pose, 1 = clip). Tiempo del clip = `(t − clipOffset) × clipSpeed`, sacado de la canción: saltar es exacto y cada bailarín puede ir desfasado.
- `clip2` + `clip2Mix` / `clip2Speed` / `clip2Offset`: segundo clip encima (una carrera que se asienta en un idle, un gesto sobre un paseo).
- Lo que no son huesos (`lean`, `x/z`, `scale`, `turn`) se suma encima: los bailarines bailan y luego caen.
- **Truco**: una velocidad muy baja con un desfase convierte un clip en una **pose viva** (Tentación: beso casi congelado con `clipSpeed` 0.05).

### 2.4 Pies que no patinan (`clipClock: distance`)
Con `clipClock: distance` el clip avanza con los metros recorridos y `clipRoot: inPlace` quita el avance horizontal de la cadera (el camino ya mueve al personaje). `clipSpeed` = segundos de clip por metro.

Cómo afinarlo: mide la velocidad horizontal de los huesos del pie mientras están apoyados (el 5–15 % de fotogramas más lentos) para varios `clipSpeed` y quédate con el mínimo. Demasiado bajo: los pies patinan hacia delante; demasiado alto: hacia atrás. Valores de Tentación: `texting-walk` 1,22 s/m · `fast-run` 0,187 · `drunk-run` 0,48 (estaba a 0,3: pies a 1,8 m/s) · gigante de Riesgo 0,33.

### 2.5 Capas "vivas" sobre una pose o clip
| Prop | Efecto |
| --- | --- |
| `alive` (0..1) | Respira, cambia el peso de lado, la cabeza deriva. Cada cuerpo va desfasado (fase sacada de su id). |
| `pant` (0..1, con `alive`) | Jadeo: ~1,2 respiraciones/s, más profundas. |
| `headPitch` (rad) | Inclina la cabeza (40 % cuello, 60 % cabeza) encima del clip. |

## 3. `avatar`: VRM + Mixamo

### 3.1 Preparar los assets
- **Modelo**: `.vrm` (VRoid Studio u otro). Se carga con three-vrm 3.6.1, se quitan vértices sobrantes, se combinan esqueletos y se gira a +z. Los de KIZAO salen de los modelos de ejemplo **CC0** de VRoid; sus caras, de las «Human Base Meshes» **CC0** de Blender Studio.
- **Aligerar**: `tools/vrm-slim.js` (en la consola del Studio) baja texturas a `max` px (JPEG si no hay alfa), deja solo los blend shapes que usan las expresiones, sin normales de morph y como accesores dispersos (una cara de VRoid pasa de ~2,7 MB a ~0,2 MB).
  ```js
  const { slimGLB } = await import('/tools/vrm-slim.js');
  const out = await slimGLB(await (await fetch(url)).arrayBuffer(), { max: 1024 });
  await fetch('/__dev/write?path=experiences/<pieza>/assets/models/x.vrm', { method: 'PUT', body: out });
  ```
- **Clips**: FBX de Mixamo convertidos a `.glb` (una animación por archivo) en `assets/clips/`. Se listan en `clips` como `nombre=archivo`.
- Al crearse, el avatar une mallas que comparten material y empaqueta todos los mapas de color en **un atlas de 2048** (UV remapeadas); las partes ocultas por `look` salen de la escena. KIZAO: 5 personajes pasan de ~270 texturas / ~430 draw calls a ~12 texturas / ~255 draw calls.

### 3.2 Retargeting
`retargetMixamo` traduce cada hueso de Mixamo (`Hips`, `Spine`, `Spine1`, `LeftArm`…, dedos incluidos) al hueso humanoide VRM, conservando el movimiento relativo a su reposo, y escala el desplazamiento de cadera a la altura del VRM. Cada clip se parte en **mitad inferior** y **mitad superior** (columna, pecho, cuello, cabeza, ojos, mandíbula, hombros, brazos, manos y dedos) para poder mezclar "piernas sentado" con "brazos peleando".

### 3.3 Acts: la actuación en el tiempo
Lista de filas `{ t, clip, speed, from, fade, layer, dur, loop }` (tabla en el Studio). Todo se calcula desde el **tiempo de canción** (seek exacto, aunque haya cámara lenta):
- Los `full` se encadenan: el nuevo entra en `fade` s mientras el anterior sale.
- Los `upper` se ponen encima solo en la mitad superior durante `dur` s (0 = duración del clip / speed), con fundido de entrada y salida.

```json
"acts": [ { "t": 0, "clip": "sit", "loop": true, "fade": 0 },
          { "t": 185.77, "clip": "block", "layer": "upper", "dur": 3.32, "loop": true, "fade": 0.2 } ]
```

### 3.4 Slots: animaciones que manda el juego
`"1=climb:full:still, 2=jump:full:still, 7=cross:upper"`. Cada slot n tiene dos props enlazables: `sN` (peso 0..1) y `sNt` (progreso 0..1; < 0 = en bucle con la canción). Las bindings deciden cuándo trepa, salta, grinda, golpea o cae. Tercer campo: `still` fija la cadera (el motor pone el movimiento), `inplace` deja solo su altura.

### 3.5 Cara, mirada y cuerpo
- Expresiones (0..1): `happy`, `angry`, `sad`, `relaxed`, `surprised`, vocales `aa`, `ih`, `ou`, `ee`, `oh`, `blink`. `shout` abre la boca y frunce el ceño. `autoBlink` parpadea solo (se apaga sorprendido o gritando).
- `gaze` + prop `gazeOn`: los ojos (y algo la cabeza) siguen a una entidad (p. ej. a cámara).
- Cuerpo: `x, z, lift, turn, lean, bend, scale, headYaw, headPitch, look, spin, tumble, pitch, flip` (rotaciones en medias vueltas). `bend` pliega columna y pecho (negativo arquea) sin mover las piernas: meter el peso en un puñetazo sentado.
- Retoque sin editor: `look: "Hair=#d2522a, Tie=hide, Tops=keep"` (la textura pasa a gris y se tiñe, con sombra a juego); `finish: chrome` (el matón cromado); `outline: false` quita el contorno.

### 3.6 Detalles técnicos que importan
- Los acts y slots usan el **tiempo de canción** (cuarto argumento de `update`), no el reloj de entidades: tras secciones a cámara lenta los personajes no se desfasan.
- **Sin T-pose**: el mezclador de three.js solo escribe un hueso si cambió; el avatar no reinicia el esqueleto cada fotograma y solo devuelve a lo último escrito los huesos que se tocan a mano (cuello, cabeza, columna, pecho, cadera). Así repetir un instante (seek, pausa, doble render) no deja brazos en cruz.
- Depuración: `inst.weights()` lista lo que aporta cada clip y slot en ese instante (`__player.kit.entities.get('hero').inst.weights()`).

## 4. Montar personajes en vehículos

- `ride` + `seat` (ejes del coche: x izquierda, y arriba, z delante); `ride2` + `seat2`; prop `riding` 1 / 2 / 0 (libre: fuera del coche). El personaje se coloca justo después del coche cada fotograma (nunca se queda atrás).
- `sit` (0..1) en `character`: pose sentada, piernas hacia delante (rodilla baja, 0,35, para coches bajos).
- `vehicle.interior` (sedan / coupe) hace la carrocería hueca con asientos y volante (conductor a la izquierda, +x; `wheelSide: right` lo cambia); `glass` ~0.3 deja ver dentro y la cámara puede entrar (`path` como `fightInside` de KIZAO).

## 5. Coreografiar en el beat (ejemplo KIZAO, pelea en el cupé)
Los tres golpes del juego caen en 186,34 / 187,49 / 188,54 s. El matón carga y su golpe llega a tiempo (jab, cross, jab, con el clip medido para que el puño esté extendido justo en el beat); el héroe se cubre (`upper` act `block`) y contraataca 0,3 s después (slot `cross`/`jab`), se inclina (`bend`) y se adelanta 15 cm; el matón encaja (`hit`) y arquea la espalda.
