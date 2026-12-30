# 04c · Prefabs: personajes y vehículos

Referencia de la familia **Characters**: `character` (maniquí procedural o modelo riggeado), `avatar` (personaje anime VRM con clips de Mixamo), `vehicle` (coches) y `snake`. La guía de uso (poses, capas, clips, sentar en coches) está en `09-personajes-y-animacion.md`.

Ver también: `04-escena-y-prefabs.md` · `09-personajes-y-animacion.md` · `05-camara-y-planos.md`

---

## character — Personaje humanoide (maniquí; modelo .glb opcional)

**Anchors:** `root` (posición), `chest`, `head` (cabeza del modelo si lo hay). **Lecturas especiales:** `id.distance` (m recorridos por su camino), `id.velocity`.

### Params — colocación y movimiento
| Param | Tipo | Defecto | Rango | Qué hace |
| --- | --- | --- | --- | --- |
| `path` | entidad (path) | `''` | | Camino por el que avanza. |
| `start` | número | 30 | −1000–1000 | Distancia inicial en el camino (m). |
| `leader` | entidad (character) | `''` | | Si existe, su distancia = la del líder + prop `offset`. |
| `position` | vec3 | `[0,0,0]` | | Posición si no hay camino. |
| `facing` | número | 0 | −360–360 | Orientación (grados) si no hay camino. |
| `scale` | número | 1 | 0.3–3 | Escala. |
| `castShadow` | bool | true | | Sombras. |
| `ride` / `seat` | entidad (vehicle) / vec3 | `''` / `[0.38, 0.42, 0.1]` | | Vehículo y asiento en ejes del coche (x izquierda, y arriba, z delante). Conductor ≈ `[0.38, 0.42, 0.1]`, copiloto `[-0.38, …]`, trasero z ≈ −0.75. |
| `ride2` / `seat2` | entidad / vec3 | `''` / `[-0.38, 0.42, 0.1]` | | Segundo coche (prop `riding` = 2). |

### Params — aspecto
| Param | Tipo | Defecto | Rango / opciones | Qué hace |
| --- | --- | --- | --- | --- |
| `model` | model | `''` | | Personaje riggeado (.glb, esqueleto Mixamo) sobre el maniquí. |
| `skin` | color | `#d9bfae` | | Piel. |
| `roughness` / `metalness` | número | 0.78 / 0 | 0–1 | Bajo + alto = estatua brillante / cromo. |
| `headwear` | select | `none` | none · blindfold · mask | Venda o máscara procedural. |
| `headwearColor` | color | `#1a1a1a` | | Color (también la malla `headwear` del modelo). |
| `modelHeadwear` | select | `model` | model · procedural | `procedural`: oculta el tocado del modelo y lleva la venda/máscara procedural. |
| `eyeColor` | color | `#ff2a2a` | | Ojos brillantes de la máscara. |
| `bandLine` | color | vacío | | Pinta la venda como una carretera (color de la línea). |
| `shards` | número | 0 | 0–400 | Trozos en que se rompe (prop `shatter`). |
| `shirt`, `pants`, `shoes`, `gloves` | color | vacío | | Ropa pintada por hueso (necesita `model`; vacío = piel). |
| `sleeves` | select | `short` | long · short · none | Mangas. |
| `hair` / `hairColor` | select / color | `none` / `#1b1512` | none · short · buzz · spiky · braids · locs · bun · long | Pelo. `locs`: rastas cortas y rizadas, oscuras en la raíz. |
| `hat` / `hatColor` | select / color | `none` / `#e0b21c` | none · beanie · trapper · cap | Gorro. |
| `hatKnit` | número | 0 | 0–2 | Puntos de lana en los gorros `beanie` y `trapper` (0 = liso). También en `avatar`. |
| `glasses` | select | `none` | none · sunglasses · shades · oval | Gafas. `shades`: dos cristales almendrados con montura pulida. `oval`: pequeñas, de cristal de color. |
| `glassesColor`, `glassesFit`, `glassesSize` | color / vec3 / número | `#c8102a` / 0, 0.065, 0.1 / 1 | | Solo `oval`: cristal, posición desde el hueso de la cabeza (lado, arriba, delante; m) y tamaño. |
| `ponytailWidth`, `ponytailFray`, `ponytailSticks` | número / número / bool | 0.028 / 0 / false | | Coleta (`ponytail` > 0): grosor (m), mechones sueltos (0–1), palillos en el nudo. |
| `silverColor`, `silverTint` | color | `#dff2ff` / `#f0a9bd` | | Reflejos de la piel de plata (prop `silver`, con `glitter` > 0). |
| `hood` / `hoodColor` | bool / color | false / `#8a8a90` | | Capucha sobre los hombros. |
| `earrings`, `chain` / `chainColor` | bool / color | false / `#d8b04a` | | Aros, cadena. |
| `eye` / `eyeSize` | select / número | `normal` / 1 | normal · cyclops / 0.3–3 | Un solo ojo grande; escala de ojos. |
| `face` | select | `none` | none · anime | Cara anime dibujada (sin luz). |
| `irisColor`, `browColor` | color | `#5a3320`, `#1b1512` | | Iris y cejas (cara anime). |
| `faceDepth` | número | 1 | 0.7–1.4 | Cuánto sobresale la cara del cráneo. |
| `headScale` | número | 1 | 0.6–1.8 | Tamaño de cabeza (anime ≈ 1.15–1.3). |
| `slim` | número | 0 | 0–1 | Cuello, cintura, brazos y piernas más finos (necesita `model`). |
| `rimColor` / `rimStrength` | color / número | vacío / 0.6 | 0–3 | Luz en el borde de la silueta. |
| `scatter` | número | 0 | 0–1 | Luz cálida que traspasa la piel. |
| `hold` | select | `none` | none · shotgun · pistol · bat · phone | Objeto en la mano derecha. |
| `holdOffset` / `holdTurn` | vec3 | `[0,0,0]` | | Posición (m) y giro (**grados**) en el marco del hueso de la mano. |

### Params — clips de animación
| Param | Tipo | Defecto | Opciones | Qué hace |
| --- | --- | --- | --- | --- |
| `clip` | model | `''` | | Animación .glb (Mixamo) sobre el modelo. |
| `clipClock` | select | `song` | song · distance | `distance`: el clip avanza con los metros recorridos (`clipSpeed` = s de clip por metro). |
| `clipRoot` | select | `full` | full · inPlace | `inPlace`: quita el avance horizontal de la cadera del clip. |
| `clip2` | model | `''` | | Segundo clip (siempre en tiempo de canción) mezclado encima. |

### Props
| Grupo | Props (defecto) |
| --- | --- |
| Movimiento | `speed` 0 (m/s por el camino), `offset` 0 (m respecto al líder), `run` −1 (−1 = automático según velocidad), `turn` 0 (medias vueltas), `lateral` 0 (m a la derecha del camino), `lift` 0 (m arriba), `x` 0, `z` 0, `scale` 1 |
| Vehículo | `riding` 1 (1 = ride/seat, 2 = ride2/seat2, 0 = libre), `sit` 0 (0..1 pose sentada) |
| Poses básicas | `armL`, `armR` (−1 móvil · 0 reposo · 1 arriba), `legL`, `legR` (+ delante, − detrás), `bend` (hacia delante), `lean` (−1..1 lateral), `hug` (0..1), `caught`, `reach` |
| Acción | `punchL`, `punchR`, `crouch`, `spread`, `pitch` (1 = plano, en plancha), `flip` (vueltas de mortal), `guard`, `windL`, `windR` (cargar golpe), `recoil`, `look` (gira la cabeza), `tuck`, `flail`, `reachUp`, `kick`, `shout` (0..1, boca anime), `aim` (0 objeto cruzado … 1 alineado con el antebrazo) |
| Capas vivas | `headPitch` 0 (rad, + mira abajo), `alive` 0 (0..1 respira, cambia el peso, la cabeza deriva), `pant` 0 (0..1 jadeo, con `alive`) |
| Plata y coleta | `silver` 0 (0..1, necesita `glitter`), `hairX`, `hairY`, `hairZ` 0 (empujón a la coleta, m/s²) |
| Clips | `clipMix` 1, `clipSpeed` 1, `clipOffset` 0 (tiempo del clip = (t − clipOffset) × clipSpeed), `clip2Mix` 0, `clip2Speed` 1, `clip2Offset` 0 |
| Materia | `shatter` 0 (s desde que se rompió; necesita `shards`), `shade` 1 (1 = iluminado, 0 = negro) |
| Venda-carretera | `bandGlow` 1, `bandUnroll` 0 (0 alrededor de la cabeza … 1 recta), `bandPivot` 0 (ángulo del anillo), `bandStretch` 1 (largos de venda), `bandShift` 0 (desliza la pintura; 1/32 = un trazo) |

**Rutina (`routine`, `routineGap`)**: un baile lento para un personaje sin clip. Posturas clave en grados; el cuerpo pasa por ellas sin pararse y vuelve a la primera en `routineGap` segundos.

```
0: armR 122 0 4, armL 44 0 2, legL 33 0 0 55 35, stand 1; 1.6: armR 130 -4 6; 3.4: …
```

- `armL / armR`: altura (0 colgando, 90 horizontal, 180 arriba) · adelante · codo · giro.
- `legL / legR`: abierta · adelante · rodilla · punta · rotación.
- `spine`: adelante · giro · lado. `hips`: giro · lado · bajar (cm). `head`: asentir · giro · inclinar.
- `stand`: pie de apoyo (0 izquierdo, 1 derecho); ese pie no se mueve del sitio.
- Lo que una postura no nombra se queda como en la anterior.
- Prop `routineMix` (0..1): cuánto manda la rutina.

**Reloj propio (prop `clock`, −1 = el de la pieza)**: el tiempo del cuerpo en segundos, para clips, rutina, respiración y dedos. Con un valor fijo queda congelado; con una fórmula de `t` más lenta, se mueve a cámara lenta.

---

## avatar — Personaje anime VRM + clips de Mixamo

Carga un `.vrm` (VRoid…) con su cara de expresiones, físicas de pelo/ropa (spring bones) y su shader MToon; lo anima con clips de Mixamo retargeteados. Un `.vrm` **no se clona**: una entidad `avatar` por archivo. **Anchors:** `root`, `chest`, `head`.

### Params
| Param | Tipo | Defecto | Rango / opciones | Qué hace |
| --- | --- | --- | --- | --- |
| `model` | model | `''` | | Archivo `.vrm`. |
| `clips` | models | `''` | | `nombre=archivo.glb, …` (los clips disponibles). |
| `acts` | acts | `[]` | | La actuación: `[{ t, clip, speed, from, fade, layer, dur, loop }]` (ver abajo). |
| `slots` | texto | `''` | | Clips que manda el juego: `"1=cross:upper, 2=jump:full:still"` (hasta 8). |
| `scale` | número | 1 | 0.3–3 | |
| `position`, `facing` | vec3, número | `[0,0,0]`, 0 | −360–360 | Colocación libre (grados). |
| `castShadow` | bool | true | | |
| `ride`/`seat`, `ride2`/`seat2` | entidad / vec3 | `''` / `[0.38, 0.2, 0.1]`, `[-0.38, 0.2, 0.1]` | | Como `character`. |
| `hold`, `holdOffset`, `holdTurn` | select, vec3, vec3 | none, 0, 0 | none · shotgun · pistol · bat | Objeto en la mano; `holdTurn` en **medias vueltas**. |
| `grip`, `gripAtR`, `gripAtL`, `elbow` | entidad, vec3, vec3, vec3 | vacío, … | | Un objeto de la escena que agarran las dos manos: se anima el objeto y los brazos lo siguen. `gripAt…`: dónde lo coge cada mano (m, en el marco del objeto); `elbow`: hacia dónde apuntan los codos (fuera, arriba, delante). Props `gripR` / `gripL` (0–1): cuánto agarra cada una. Props `sway` / `twist` (±): la espalda se dobla de lado / gira. |
| `grip2`, `grip2AtR`, `grip2AtL` | entidad, vec3, vec3 | vacío, … | | Un segundo objeto que agarrar en otra escena. Prop `gripSet`: 0 = `grip`, 1 = `grip2`. Props `fistR` / `fistL` (0–1): cierran los dedos de cada mano. |
| `frames` | número | 0 | | Poses por segundo: el personaje se queda quieto entre dibujos (12 = «a doses»). La cámara y el mundo siguen fluidos. 0 = cada fotograma. |
| `push`, `follow` | número | 0, 0 | | Exagera cada pose / las articulaciones llegan tarde y rebotan. |
| `inertia`, `life` | número | 0, 0 | | El cuerpo se vence con los tirones de lo que lo lleva / respira, cambia de postura de cabeza, mira antes de girar, parpadea y gesticula. |
| `smear` | número | 0 | 0–1 | Una mano rápida estira el antebrazo durante un dibujo. |
| `gaze` | entidad | `''` | | Los ojos (y un poco la cabeza) la siguen mientras `gazeOn` = 1. |
| `autoBlink` | bool | true | | Parpadeo natural (se apaga si está sorprendido o gritando). |
| `jaw` | número | 1 | 0–1 | Cuánto abre la boca como máximo (la `aa` de VRoid es enorme y muy de dibujo). Los gestos llegan con inercia, como un músculo (`engine/muscles.js`). |
| `physics` | bool | true | | Spring bones; off = pelo y ropa en reposo. |
| `look` | texto | `''` | | Recolorea por material VRoid: `"Hair=#e0567a, Tops=#1b1b22, SKIN=#7a4a32, HairBack=hide, Tops=keep"`. `Tops=plain#e6e3df`: un color liso, sin el dibujo de la textura (un chaleco pintado pasa a ser una camisa). `Tops=#8a8288/#4a48a8`: dos colores, uno para lo claro del dibujo y otro para lo oscuro. |
| `finish` / `chromeColor` | select / color | `toon` / `#e8eef4` | toon · chrome | Metal pulido (salvo partes `keep`). |
| `outline` | bool | true | | Contorno anime del MToon. |
| `hair`, `hat`, `glasses`, `hood`, `earrings`, `chain`, `eye` (+ colores, `eyeSize`) | | como `character` | hair: none · braids · locs · spiky · buzz · bun; glasses: none · sunglasses · shades | Accesorios ajustados a la cabeza medida. |
| `hairRoot` / `glassesFrame` | color | `#1c1214` / `#cfd6dc` | | Raíz de las `locs` y montura de las `shades`. |
| `glassesRim` / `glassesSlant` | número | `1` / `1` | 0,2–2 / 0–2 | Grosor de la montura de las `shades` y cuánto suben sus puntas (avatar VRM). |
| `beads` / `beadsFit` | color / vec3 | vacío / `[0,0,1]` | | Collar de cuentas (vacío = sin él). `beadsFit`: arriba, adelante (m) y tamaño. Va con el pecho, no con la cabeza. |
| `beard` / `beardColor` / `beardFit` | select / color / vec3 | none / `#1c100c` / `[0,0,1]` | none · moustache · goatee (bigote y perilla) | Vello dibujado sobre la cara; sigue a la boca. `beardFit`: a lo ancho, arriba (m) y tamaño. |
| `wearFit` / `wearScale` | vec3 / número | `[0,0,0]` / 1 | 0.5–2 | Ajuste fino de los accesorios. |
| `gloves` / `sleeves` | color | vacío | | Guantes y mangas largas sobre los brazos desnudos del modelo (vacío = sin ellos; solo con `finish` toon). Un draw call cada uno. |
| `outfit` / `outfitHides` | modelo / texto | vacío / `Tops, Accessory` | | Ropa modelada: un `.glb` con piel (skinned) hecho sobre el cuerpo del avatar en reposo y con los nombres de sus mismos huesos, como lo exporta Blender. Sigue cualquier clip. `outfitHides`: partes propias del avatar que se esconden mientras la lleva. Props: `outfit` (1 = puesta, 0 = la suya) y `flutter` (cuánto ondean las partes sueltas: 0 = cuelga quieta, 1 = abierta por el viento de una caída). Si la malla trae un morph `still` (cómo cuelga sin viento), `flutter` pasa de una forma a la otra. Lo suelta que va cada parte es el alfa del color de vértice. |

Las props `frames`, `push`, `follow`, `inertia` y `life` (−1 = el param) los cambian plano a plano: baja `life` e `inertia` donde el gesto ya está coreografiado.

Materiales VRoid habituales para `look`: `Hair`, `HairBack`, `Tops`, `Bottoms`, `Shoes`, `Body…SKIN`, `Face…SKIN`, `EyeIris`, `EyeWhite`, `FaceBrow`, `FaceMouth`, `Accessory`.

### Acts (filas)
| Campo | Defecto | Qué hace |
| --- | --- | --- |
| `t` | — | Segundo de canción en que empieza. |
| `clip` | — | Nombre en `clips`. |
| `speed` | 1 | Velocidad. |
| `from` | 0 | Segundo del clip por el que empieza. |
| `fade` | 0.3 | Fundido de entrada (los `full` encadenan con fundido cruzado). |
| `layer` | `full` | `full` (cuerpo entero) · `upper` (columna, brazos, cabeza, dedos; encima de los full). |
| `dur` | 0 | Duración de un `upper` (0 = la del clip / speed). |
| `loop` | false | En bucle. |

### Props
| Grupo | Props (defecto) |
| --- | --- |
| Cuerpo | `x` 0, `z` 0, `lift` 0, `turn` 0, `lean` 0, `bend` 0 (pliega columna y pecho; negativo arquea), `scale` 1, `riding` 1 |
| Cabeza / giro | `gazeOn` 0, `headYaw` 0, `headPitch` 0, `spin` 0, `tumble` 0 (medias vueltas), `pitch` 0, `flip` 0, `look` 0, `shout` 0 |
| Slots | `s1…s8` 0 (peso 0..1), `s1t…s8t` −1 (progreso 0..1; < 0 = en bucle con la canción) |
| Cara | `happy`, `angry`, `sad`, `relaxed`, `surprised`, `aa`, `ih`, `ou`, `ee`, `oh`, `blink` (0..1), `prism` 0 (iris de arcoíris, 0..1) |
| Acabado | `spirit` 0 (con `finish: glass`: el cuerpo se vuelve luz del color `spiritColor`, `#3f9cff`; más de 1, más brillo) |

Slots: `"n=clip[:upper|full][:still|inplace]"`; `still` fija la cadera, `inplace` solo conserva su altura.

---

## vehicle — Vehículo (limusina / coche, luminoso, con estelas)

**Anchor:** su posición. El morro mira a +z. Consejo para girar en círculo: `x = r·sin(a)`, `z = r·cos(a)`, `heading = a/(2π) + 0.25`.

| Param | Tipo | Defecto | Rango / opciones | Qué hace |
| --- | --- | --- | --- | --- |
| `kind` | select | `limo` | limo · car · sedan · coupe | Limusina (6,2 m), coche (4,2 m), sedán años 80 (4,7 m), cupé fastback años 70 (4,6 m). |
| `color` | color | `#f4efe8` | | Carrocería. |
| `windowColor` | color | `#ff7a2a` | | Cristales y pilotos. |
| `bodyGlow` | color | vacío | | Brillo de la carrocería (vacío = `windowColor`). |
| `trailColor` / `trailLength` / `trailWidth` | color / número / número | `#4f9dff` / 60 / 0.09 | 0–300 / 0.01–5 | Estelas de luz. |
| `lightColor` / `lightIntensity` | color / número | `#ff6a2a` / 40 | 0–2000 | Luz propia. |
| `position` | vec3 | `[0,0,0]` | | |
| `scale` | número | 1 | 0.002–20 | Escala (muy pequeña = cochecito de juguete; la estela se afina con ella). |
| `metalness` / `roughness` | número | 0.2 / 0.35 | 0–1 | 1 + ~0.15 = cromo (necesita `sky.reflections`). |
| `ground` | entidad (terrain, street) | `''` | | Circula sobre ella (altura + cabeceo). |
| `attach` / `attachPart` | entidad (character) / select | `''` / `head` | root · chest · head | Montado en un personaje: posición, x/y/z, heading, tilt pasan a ser locales a esa parte. |
| `model` | model | `''` | | .glb con mallas `body`, `window`, `headlight`, `taillight`, `tyre`, `trim` (se ajusta al largo del tipo; morro +z). |
| `interior` | color | vacío | | (sedan / coupe) Cabina hueca con asientos, salpicadero y volante: los personajes pueden ir dentro. |
| `doors` | none / left / right / both | none | | (sedan con `interior`) Qué puertas delanteras se abren. Prop `door`: 0 = cerradas, 1 = abiertas 70°, 2 = arrancadas. Prop `doorL` (≥ 0): la izquierda por su cuenta. |
| `glass` | número | 1 | 0–1 | Opacidad de cristales (~0.25–0.3 deja ver la cabina). |
| `detail` | bool | true | | (sedan / coupe) Parrilla, faros, pilotos, molduras, tapacubos… fusionados (~6 draw calls). |
| `wheelSide` | select | `left` | left · right | Lado del volante (right = Japón). |
| `plate` / `plateColor` | texto / color | `''` / `#ff2a3a` | | Texto luminoso de matrícula trasera. |
| `seatCover` | color | vacío | | Fundas de encaje en respaldos. |
| `mirror` | bool | false | | Retrovisor interior, con una calle pintada (sedan / coupe con `interior`). |
| `headliner` | color | vacío | | Techo interior oscuro; también oscurece el salpicadero y los respaldos. La prop `lining` a 0 oculta esto y el retrovisor; `mirrorOn` a 0, solo el retrovisor; `panes` a 0, los cristales; `helm` a 0, el volante (primeros planos de quien conduce desde el salpicadero). |
| `stainColor` | color | vacío | | Activa la mancha del parabrisas (prop `stain`, 0..1). |
| `stainEdge` | color | `#ff5a1e` | | Borde de la mancha, por donde pasa la luz. |
| `stainFrom` | select | `right` | `right`, `left` | Lado por el que entra (left = +x). |
| `stainSeed` | num | 1 | 0–99 | Otra forma de mancha. |
| `juiceColor` / `juiceEdge` | color | vacío / `#ffc21a` | | Líquido translúcido en el parabrisas (prop `juice`, 0..1); el borde, donde es fino. |
| `juiceSeed` / `juiceHoles` | num | 7 / 0.8 | 0–99 / 0–1 | Otra forma; cuánto se abre en huecos al retirarse. |
| `flareColor` / `flareSize` | color / num | vacío / 3 | – / 0.1–30 | Halo en los faros (prop `flare`) y su tamaño en metros. |
| `under` | sí/no | no | | Bajos con detalle, para planos desde abajo. |

**Props:** `x`, `y`, `z`, `heading` (vueltas, 0 = +z), `glow` (brillo carrocería/ventanas), `trail` (0..1 opacidad de estelas), `tilt` (alabeo, vueltas), `grow` (× tamaño en el tiempo).
Montado en la venda-carretera de un personaje (Tentación, `attach` = el personaje, parte `head`): `x = 0.1135·sin(a)`, `z = 0.1245·cos(a)` rumbo tangente a la elipse, `heading = atan2(−0.1135·cos a, 0.1245·sin a) / (2·PI())`, y `tilt` −0.25. Un vehículo sobre una parte estirada conserva ejes rectos.

---

## snake — Serpiente gigante

**Fórmula:** el cuerpo corre por +z desde `start` con `x = amplitude · sin(2π · z / wavelength + 2π · slither)`.

| Param | Tipo | Defecto | Rango | Qué hace |
| --- | --- | --- | --- | --- |
| `start` | vec3 | `[0,0,0]` | | Inicio. |
| `length` | número | 200 | 2–3000 | Largo. |
| `radius` | número | 3 | 0.05–50 | Grosor. |
| `amplitude` / `wavelength` | número | 3 / 60 | | Onda. |
| `color` / `colorB` | color | `#8b8882` / `#4a4844` | | |
| `segments` | número | 240 | 8–2000 | |
| `headAt` | select | `end` | end · start | Dónde va la cabeza. |

**Props:** `slither` (fase; anímala con `t`), `x/y/z`, `glow` (ojos).
