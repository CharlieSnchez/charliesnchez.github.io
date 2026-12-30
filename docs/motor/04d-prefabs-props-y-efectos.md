# 04d · Prefabs: props y efectos

Referencia de **Props** (`primitive`, `blockGrid`, `scatter`, `chat`, `crt`, `debris`) y **Effects** (`motes`, `streaks`, `trail`, `burst`, `fire`, `hologram`, `marker`). Casi todos son instanciados o animados en la GPU: un draw call por entidad (o por material).

Ver también: `04-escena-y-prefabs.md` · `10-look-y-postproceso.md` · `14-recetas.md`

---

## Props

### primitive — Forma (caja, esfera, cilindro…)

| Param | Tipo | Defecto | Rango / opciones | Qué hace |
| --- | --- | --- | --- | --- |
| `shape` | select | `box` | box · sphere · cylinder · cone · torus · plane · heart · model | `model`: las mallas del .glb se funden en una forma ajustada a `size`. |
| `model` | model | `''` | | Para `shape: model`. |
| `size` | vec3 | `[1,1,1]` | | Tamaño (m). |
| `position` | vec3 | `[0,1,0]` | | Posición (o desplazamiento si `attach`). |
| `rotation` | vec3 | `[0,0,0]` | | Grados. |
| `color` | color | `#2a2a2e` | | |
| `glowColor` | color | `#ff2a3a` | | Emisivo (intensidad = prop `glow`). |
| `roughness` | número | 0.8 | 0–1 | |
| `unlit` | bool | false | | Sin iluminación (p. ej. la esfera roja gigante de KIZAO). |
| `shadows` | bool | true | | |
| `attach` | entidad | `''` | | Sigue el `root` de otra entidad (p. ej. un bazooka sobre el cupé). |
| `bevel` | número | 0 | 0–2 | Redondea las aristas de una caja (m). |
| `colorB` / `gradient` | color / vec3 | vacío / `[0,1,0]` | | El color pasa a `colorB` en esa dirección (ejes de la forma); vacío = un solo color. |

**Props:** `x/y/z`, `rotY` (vueltas), `scale`, `scaleY`, `glow` (0..), `hue` (desplaza el color de brillo en vueltas: arcoíris si lo animas), `shade` (brillo de su propio color: 1 = tal cual, 0 = negro).

### blockGrid — Rejilla de bloques (ladrillos, ventanas, baldosas)

| Param | Tipo | Defecto | Rango / opciones | Qué hace |
| --- | --- | --- | --- | --- |
| `position`, `rotation` | vec3 | `[0,1,0]`, `[0,0,0]` | | Rotación en grados. |
| `rows` / `cols` | número | 5 / 8 | 1–60 | |
| `cell` | vec3 | `[0.5, 0.2, 0.1]` | | Tamaño de bloque. |
| `gap` | número | 0.04 | 0–2 | Separación. |
| `color` / `colorB` | color | `#ff2a3a` / `#7e1020` | | |
| `unlit` | bool | true | | |
| `order` | select | `top` | top · random · center | Orden en que desaparecen. |

**Props:** `fill` (0..1 cuántos visibles), `glow`, `x/y/z`.

### scatter — Dispersión (lápidas, rocas, cajas, pilares, teles, papeles)

Un draw instanciado por parte.

| Param | Tipo | Defecto | Rango / opciones | Qué hace |
| --- | --- | --- | --- | --- |
| `shape` | select | `tombstone` | tombstone · rock · box · pillar · tv · paper | `rock` grande sirve de duna. |
| `count` | número | 40 | 1–2000 | |
| `center` / `area` | vec3 | `[0,0,0]` / `[60, 0, 60]` | | Extensión x/z (y = variación de altura). |
| `clear` | número | 0 | 0–200 | Círculo vacío alrededor del centro. |
| `lane` | número | 0 | 0–200 | Franja vacía a lo largo de z (`|x| < lane`), p. ej. una carretera. |
| `floor` | entidad | — | un `terrain` | Cada pieza se apoya en el terreno, a la altura de su sitio (se suma la y de `center`). |
| `facing` | select | `random` | random · lane | `lane`: cada uno mira hacia la franja (pantallas hacia la carretera). |
| `screenColor` | color | `#8ff8ff` | | Pantallas de `tv`. |
| `size` | vec3 | `[0.7, 1, 0.25]` | | |
| `sizeJitter`, `turnJitter`, `tiltJitter` | número | 0.3, 0.08, 0.05 | 0–1 | Variedad. |
| `color` / `colorB` | color | `#2f8f84` / `#256f68` | | |
| `roughness` | número | 0.85 | 0–1 | |
| `seed` | número | 1 | 0–999 | |
| `shadows` | bool | true | | |

**Props:** `fill`, `glow` (emisivo; en `tv` el brillo de pantallas), `x/y/z`.

### chat — Pantalla de chat (burbujas que se apilan)

| Param | Tipo | Defecto | Rango | Qué hace |
| --- | --- | --- | --- | --- |
| `position`, `rotation` | vec3 | `[0,1,0]`, `[0,0,0]` | | Rotación en grados. |
| `size` | vec3 | `[0.9, 1.3, 0]` | | Ancho × alto de pantalla (m). |
| `width` | número | 0.86 | 0.1–1 | Ancho de burbuja (fracción de pantalla). |
| `gap` | número | 0.03 | 0–0.5 | Separación. |
| `align` | texto | `LLLLLLLL` | | Una letra por mensaje: L / R / C. |
| `image0` … `image7` | image | `''` | | Imágenes de burbuja. |

**Props:** `m0…m7` (mensaje i en pantalla mientras > 0: `"t >= 43.6"`, `"outcome.provocation == \"wave\" && t >= 49.2"`), `glow`, `x/y/z`. Los nuevos entran abajo con un "pop"; los antiguos suben y se recortan.

### crt — Tele antigua con pantalla arcade (breakout)

La hoja manda todo el estado del juego en unidades de pantalla (x −1 izquierda … 1 derecha, y 0 abajo … 1 arriba).

| Param | Tipo | Defecto | Rango / opciones | Qué hace |
| --- | --- | --- | --- | --- |
| `position`, `rotation` | vec3 | `[0,1,0]`, `[0,0,0]` | | Rotación en grados. |
| `size` | número | 1.6 | 0.2–50 | |
| `caseColor` | color | `#3b3936` | | Carcasa. |
| `screen` | select | `breakout` | breakout · glow | |
| `rows` / `cols` | número | 3 / 7 | 1–8 / 1–16 | Ladrillos. |
| `bricksBottom` | número | 0.66 | 0–1 | Altura de la fila más baja. |
| `rowHeight` | número | 0.05 | 0.01–0.2 | |
| `paddleY` | número | 0.1 | 0–0.5 | Altura de la pala. |
| `bg` / `fg` | color | `#4a3418` / `#ffb040` | | Paleta A (ámbar). |
| `bgB` / `fgB` | color | `#120303` / `#ff3418` | | Paleta B (roja). |
| `intruderColor` | color | `#f4efe8` | | La limusina intrusa. |
| `hot` | número | 0.4 | 0–1 | Lo blanco que es el interior de lo que brilla. |
| `shards` | número | 6 | 0–12 | Trozos que saltan fuera del cristal al romperse un ladrillo (0 = ninguno). |
| `shardSpeed` / `shardLife` | número | 1 / 1.5 | 0–5 / 0.2–6 | Fuerza del salto y segundos que duran. |
| `trail` | número | 0.35 | 0–2 | Segundos de estela detrás de la bola. |

**Props:** `ballX`, `ballY` (0.3), `paddleX`, `paddleW` (0.16, semiancho), `bricks` (bits, bit r·cols + c, fila 0 = la más baja; filas impares desplazadas medio ladrillo; −1 = todos), `heart` (1/0), `intruderX` (extremo izquierdo de la limusina a la altura de la pala; ≥ 1.2 oculta), `beam` (1; sus faros), `charge` (0..1: la bola arde, más grande), `squash` (0..1: la pala cede con un golpe), `flash` (0..1: se ilumina toda la pantalla), `noise` (0..1: nieve), `power` (1 → 0: se apaga, la imagen cae a una línea y a un punto), `tint` (0..1 paleta A → B), `glow`, `x/y/z`, `rotY`, `tilt`, `roll` (vueltas). **Anchor:** la pantalla.

La imagen es un shader (`engine/crt.js`): no se redibuja ningún canvas. Un ladrillo se rompe cuando su bit se apaga; el destello y los trozos salen solos.

### debris — Restos flotantes (coches, conos, cajas, paneles)

**Fórmulas:** objeto i en `z = position.z + start + i·gap`, `x = position.x + side(i)·offset` (mismo `side(i)` que los obstáculos de `street`), `y = position.y + (fract(sin((i+1)·78.233)·43758.5453) − 0.5)·ySpread`.

| Param | Tipo | Defecto | Rango | Qué hace |
| --- | --- | --- | --- | --- |
| `position` | vec3 | `[0, 10, 0]` | | |
| `count` | número | 8 | 1–60 | |
| `start` / `gap` | número | 40 / 25 | | Primer objeto y separación en z. |
| `offset` | número | 2 | 0–50 | Desplazamiento lateral. |
| `ySpread` | número | 1.5 | 0–50 | Variación de altura. |
| `kinds` | texto | `car,cone,crate,cone,car,panel` | | Ciclo de formas. |
| `colors` | texto | `#e9e4da,#d8261e,#f2a01e,#5f8fb8,#c9c6c0` | | Colores en ciclo (los conos siempre naranja con banda blanca). |
| `size` | número | 1 | 0.1–10 | |
| `tumble` / `wobble` | número | 0.25 / 0.4 | 0–3 / 0–5 | Vueltas/s de giro y balanceo (m). |
| `upright` | bool | false | | Sin giro ni balanceo, todos mirando a +z: tráfico (mueve el grupo con `z = speed · t`). |
| `seed` | número | 1 | 0–999 | |

**Props:** `knocked` (bit i = objeto i golpeado: el último sale girando, los anteriores desaparecen), `kickTime` (s desde ese golpe), `x/y/z`.

---

## Effects

### cones — Conos de tráfico (una fila con una barra a rayas)

Una sola malla. Está en la categoría **World**.

| Param | Tipo | Defecto | Rango / opciones | Qué hace |
| --- | --- | --- | --- | --- |
| `position` | vec3 | `[0,0,0]` | | Centro de la fila. |
| `turn` | número | 0 | −360–360 | Grados en vertical (0 = la fila va a lo largo de x). |
| `slope` | número | 0 | −45–45 | Grados que sube el suelo hacia +z. |
| `count` | número | 3 | 1–40 | Conos. |
| `gap` | número | 1.6 | 0.3–20 | Metros entre conos. |
| `size` | número | 0.8 | 0.1–10 | Altura de un cono, en metros. |
| `bar` | sí/no | sí | | Barra a rayas de punta a punta. |
| `cones` | sí/no | sí | | No = solo la barra. |
| `color` / `bandColor` | color | `#d8381c` / `#f4efe4` | | Cono y bandas. |

**Props:** `x/y/z`, `rotX/rotY/rotZ` (vueltas alrededor de su centro: conos que vuelan).

### motes — Motas (polvo, ceniza, chispas, burbujas, pétalos)

Cientos de puntos animados en la GPU (un draw, sin coste de CPU).

| Param | Tipo | Defecto | Rango | Qué hace |
| --- | --- | --- | --- | --- |
| `center` / `area` | vec3 | `[0,2,0]` / `[20,4,20]` | | Caja. |
| `count` | número | 300 | 1–4000 | |
| `size` | número | 0.05 | 0.005–1 | |
| `color` / `colorB` | color | `#ffd9a0` / vacío | | |
| `rise` | número | 0.1 | −3–3 | m/s hacia arriba (chispas/ceniza 0.3–1, polvo 0.02, burbujas 1–2; negativo = cae, p. ej. pétalos). |
| `drift` | número | 0.3 | 0–5 | Vaivén lateral (m). |
| `twinkle` | número | 0.5 | 0–1 | Parpadeo. |
| `seed` | número | 1 | 1–999 | |

**Props:** `glow`, `x/y/z` (mueven la caja: pétalos que acompañan a un coche, `petals.z = car.z − 693`).

### streaks — Rayas de velocidad

En el marco del objetivo (giran con él).

| Param | Tipo | Defecto | Rango / opciones | Qué hace |
| --- | --- | --- | --- | --- |
| `target` | entidad | `''` | | |
| `count` | número | 140 | 1–2000 | |
| `area` | vec3 | `[16, 7, 90]` | | Ancho × alto × fondo (desde detrás hasta delante). |
| `length` / `width` | número | 4 / 0.04 | | |
| `color` | color | `#bfefff` | | |
| `clear` | número | 2.5 | 0–50 | Pasillo vacío alrededor del objetivo. |
| `seed` | número | 1 | 0–999 | |
| `blend` | select | `add` | add · normal | add = luz (mundos oscuros); normal = pintura (mundos claros). |

**Props:** `speed` (20 m/s; p. ej. `spd·1.6`), `glow` (0 = apagado), `stretch`.

### trail — Estela (cinta luminosa tras una entidad)

| Param | Tipo | Defecto | Rango |
| --- | --- | --- | --- |
| `target` | entidad | `''` | |
| `color` / `colorB` | color | `#ff4fd8` / `#ffd23a` | |
| `width` | número | 0.25 | 0.01–10 |
| `length` | número | 40 | 2–400 (puntos) |
| `offset` | vec3 | `[0,0,0]` | |

**Props:** `opacity`. Se oculta con su objetivo; si el objetivo se teletransporta (salto), se reinicia.

### burst — Explosión (esquirlas, estrellas, paneles, papeles)

Sin estado: `time` = segundos desde que estalló, así que saltar en el tiempo funciona.

| Param | Tipo | Defecto | Rango / opciones | Qué hace |
| --- | --- | --- | --- | --- |
| `shape` | select | `shard` | shard · star · panel · paper | |
| `count` | número | 60 | 1–1000 | |
| `color` / `colorB` | color | `#ff3fd0` / `#ffffff` | | |
| `size`, `speed`, `life`, `gravity` | número | 0.4, 8, 1.6, −4 | | |
| `direction` | vec3 | `[0,0,0]` | | 0 = en todas direcciones; si no, hacia ahí… |
| `spread` | número | 1 | 0–2 | …con esta apertura. |
| `position` | vec3 | `[0,0,0]` | | |
| `unlit` | bool | true | | |
| `seed` | número | 1 | 0–999 | |

**Props:** `time` (≤ 0 oculto; p. ej. `t - pursuit.hitT`), `x/y/z`, `glow` (opacidad).

### fire — Fuego (llamas desde una superficie; puede ir sobre un coche o personaje)

Cientos de sprites aditivos en la GPU (un draw); se enfrían de `core` → `body` → `tip`.

| Param | Tipo | Defecto | Rango | Qué hace |
| --- | --- | --- | --- | --- |
| `position` | vec3 | `[0,0,0]` | | Posición (o desplazamiento desde la entidad adjunta). |
| `attach` | entidad | `''` | | Sigue a otra entidad. |
| `area` | vec3 | `[2, 0.2, 4]` | | Huella de la que salen las llamas. |
| `height` | número | 2.5 | 0.1–100 | |
| `count` | número | 500 | 1–6000 | |
| `size` | número | 0.7 | 0.01–20 | |
| `rise` / `sway` | número | 3 / 0.35 | | Subida (m/s) y vaivén (m). |
| `style` | select | `sprites` | sprites · flames · smoke · billow | Lenguas sueltas, llamas grandes, bruma suave o bocanadas de humo con volumen. |
| `opacity` | número | 1 | 0–1 | Cuánto tapan (todos menos `sprites`). |
| `core` / `body` / `tip` | color | `#fff2c4` / `#ff8a1e` / `#b8261a` | | En `billow`: parte iluminada, media y sombra. |
| `drift` | vec3 | `[0,0,0]` | | Solo `billow`: m/s con que se alejan las bocanadas (un coche en marcha las deja atrás). |
| `life` | número | 1 | 0.1–20 | Solo `billow`: segundos que dura cada una. |
| `light` | número | −0.5 | −1–1 | Solo `billow`: de dónde viene la luz (−1 izquierda, 0 arriba, 1 derecha). |
| `seed` | número | 1 | 1–999 | |

**Props:** `glow` (0 = apagado), `scale` (0 → 1 = ignición), `cover` (× `opacity` en el tiempo; no en `sprites`), `x/y/z`.

### hologram — Holograma (imagen brillante con scanlines, parpadeo, glitch)

| Param | Tipo | Defecto | Rango / opciones | Qué hace |
| --- | --- | --- | --- | --- |
| `image` | image | `''` | | Imagen con transparencia. |
| `size` | vec3 | `[1,1,0]` | | |
| `position`, `rotation` | vec3 | `[0,1,0]`, `[0,0,0]` | | Rotación en grados. |
| `color` | color | `#ff2a2a` | | Tinte. |
| `billboard` | bool | true | | Mira siempre a cámara. |
| `attach` / `part` / `offset` | entidad / select / vec3 | `''` / `head` / `[0,0,0]` | root · chest · head | Sobre un personaje. |
| `scanlines` | número | 0.4 | 0–1 | |
| `flicker` | número | 0.25 | 0–1 | |
| `blend` | select | `add` | add · normal | |

**Props:** `glow`, `glitch` (0..1 desgarro horizontal, para entradas), `scale`, `x/y/z`.
Truco: con `blend: normal`, `scanlines` 0, `flicker` 0 y sin `billboard` es una **placa con imagen** (epitafios, carteles).

### marker — Indicador (el ◇→ del HUD o una mira, en el mundo)

| Param | Tipo | Defecto | Rango / opciones |
| --- | --- | --- | --- |
| `shape` | select | `diamond` | diamond · crosshair |
| `color` | color | `#ff2a3a` | |
| `size` | número | 1 | 0.05–50 |
| `thickness` | número | 0.06 | 0.005–2 |
| `position` | vec3 | `[0,1,0]` | |

**Props:** `x/y/z`, `rotY`, `tilt` (vueltas; `tilt` 0.25 = tumbado en el suelo), `scale`, `glow`.

### eyeMacro — Ojo en primerísimo plano

Una tarjeta plana que mira a +z, con un ojo dibujado por shader. Pon la cámara delante.

| Param | Tipo | Defecto | Rango / opciones | Qué hace |
| --- | --- | --- | --- | --- |
| `position` | vec3 | `[0,0,0]` | | La pupila. |
| `size` | número | 1 | 0.01–100 | Diámetro del iris, en metros; la tarjeta mide 10 × 6 iris. |
| `roll` | número | 0 | −180–180 | Inclinación, en grados. |
| `skin` / `iris` / `rim` / `lash` | color | `#a8714c` / `#9fc4cc` / `#16262c` / `#0c0706` | | Piel, iris, borde del iris, pestañas. |
| `fringe` | número | 0.06 | 0–0.5 | Cuánto se separan los colores en los bordes. |

**Props:** `x/y/z`, `open` (párpados, 0 = cerrado), `pupil` (radio; 1 = todo el iris), `burn` (sobreexposición, 0..1), `glint` (destello en el iris, 0..1).

### mouthMacro — Boca en primer plano

Una boca que llena la pantalla, en una tarjeta plana que mira a +z (seis bocas de ancho).

| Param | Tipo | Defecto | Qué hace |
| --- | --- | --- | --- |
| `position` / `size` / `roll` | vec3 / número / grados | 0 / 1 / 0 | Centro, ancho de la boca (m) e inclinación. |
| `skin` / `shade` / `lip` / `hair` / `ringColor` | color | | Piel iluminada y en sombra, labios, vello y aros. |
| `beard` / `rings` | número | 1 / 0 | Cuánto se ven el bigote y la perilla, y los aros de la nariz (0–1). |

**Props:** `x/y/z`, `open` (0 cerrada, 1 abierta: síguela con la voz).

### rearMirror — Retrovisor (el plano visto en él)

Una tarjeta siempre delante de la cámara, con un hueco de esquinas redondeadas; lo que se ve dentro es el plano normal (no se invierte).

| Param | Tipo | Defecto | Qué hace |
| --- | --- | --- | --- |
| `distance` | número | 0.3 | Metros delante de la cámara; menos que todo lo demás y más que el `near` del plano. |
| `width` / `ratio` | número | 0.4 / 3 | Ancho del cristal (m) y ancho entre alto. |
| `roll` | número | 4 | Inclinación, en grados. |
| `frame` / `cabin` / `glass` | color | `#0d0b0e` / `#7a4a5c` / `#d9a8c4` | Goma, interior desenfocado y luz de las ventanillas. |

**Props:** `x/y` (m), `roll` (vueltas), `scale`.

### bigHand — Mano para primeros planos (guante de punto o desnuda)

Una mano modelada (palma, cuatro dedos, pulgar, puño y manga) que se abre y se cierra. En `engine/grab.js`. Una sola malla.

| Param | Tipo | Defecto | Qué hace |
| --- | --- | --- | --- |
| `on` | entidad | | Avatar cuya cabeza sigue (`position` se mide desde ese hueso). Vacío = quieta en el mundo. |
| `position` / `rotation` / `size` | vec3 / grados / número | 0 / 0 / 0.1 | Sitio, giro y ancho de la palma (m). Con giro 0, los dedos van hacia arriba y la palma mira a +z. |
| `side` | select | `right` | `right` o `left`. |
| `color` / `tips` / `sleeve` | color | | Guante, puntas gastadas de los dedos y manga. |
| `knit` / `stitch` | número | 1 / 20 | Cuánto se marcan los puntos (0 = piel lisa) y cuántas filas hay en la palma. De lejos se funden solos para que no parpadeen. |
| `charm` / `charmColor` | select / color | `none` / `#c01030` | none · eye. `eye`: una joya en la palma, un ojo con aro de metal y cadena. Se mantiene derecha aunque la mano gire. |

**Props:** `x/y/z`, `grip` (0 abierta, 1 cerrada), `point` (0..1, el índice sigue estirado aunque la mano se cierre), `splay` (cuánto se separan los dedos abiertos; 1 = natural), `twist` (gira la muñeca, en vueltas), `charmGlow` (luz que sale de la joya, 0..).

### microbot — Robot diminuto (metal, garras, pecho que brilla)

| Param | Tipo | Defecto | Qué hace |
| --- | --- | --- | --- |
| `on` / `position` / `rotation` / `size` | | | Como en `bigHand`; `size` es el largo del cuerpo (m). |
| `color` / `dark` / `plate` / `glow` / `roughness` | color / número | | Metal, juntas, placa con código de barras, luz del pecho y brillo. |

**Props:** `x/y/z`, `charge` (fuerza de la luz; más de 1 deslumbra), `claw` (garras: 0 cerradas, 1 abiertas), `crawl` (mueve las patas, en vueltas). Su luz es un brillo dibujado, no ilumina lo de alrededor.

### headModel — Cabeza modelada (sustituye a la de un avatar)

Una cabeza hecha a medida (`.glb`) que un `avatar` lleva en lugar de la suya: criaturas, máscaras, caras de dibujo. Sigue el hueso de la cabeza y desaparece con el avatar. En el Studio está en Characters.

| Param | Tipo | Defecto | Qué hace |
| --- | --- | --- | --- |
| `on` | entidad | | El avatar que la lleva. Oculta su cabeza con su `look`: `Face=hide, Eye=hide, HairBack=hide` (y tiñe el cuerpo con `Body=`, no con `SKIN=`, que también coincide con la cara). Vacío: la cabeza se queda quieta en `position` (m), por ejemplo para una doble exposición. |
| `model` | modelo | | El `.glb`. La malla `skin` recibe el acabado; `knit` es lana; `matte`, mate (cejas, pelo, barba); `eye`, `eyeL` y `eyeR` giran con la mirada; el resto conserva sus colores de vértice y brilla (dientes, lengua). |
| `position` / `turn` / `size` | vec3 / número | `[0,0.095,0]` / 0 / 0.105 | Centro del cráneo desde el hueso (m); giro (180 en los VRM 0.x); metros por unidad del modelo. |
| `finish` / `color` | select / color | `glass` | Piel: glass (el mismo gel del avatar) · chrome · matte · skin (piel viva: la luz se cuela, rojiza, por el borde de la sombra). Con `skin`, los colores de vértice pintan la cara: deja `color` en blanco. |
| `soft` | número | 1 | Cuánta luz se cuela en el acabado `skin`. |
| `knit` / `knitColor` / `stitches` | número / color / número | 1 / `#e2b423` / 11 | Lana de la malla `knit`: relieve, color y vueltas de punto por radio de cráneo. |
| `mimic` / `jaw` | bool / número | false / 1 | La cara sigue las expresiones del avatar (`aa`, `shout`, `angry`, `happy`, `blink`…), con inercia de músculo. `jaw`: cuánto abre la boca como máximo. |
| `paint` | imagen | vacío | Con acabado `skin`: una imagen con transparencia que envuelve el cráneo (cejas y barba pelo a pelo, tinta, labios). A lo ancho, el ángulo desde el centro de la cara, `a` de −1 a 1 → `0,5 ± 0,5·(1 − (1 − |a|)²)`: el frente ocupa más píxeles; a lo alto, de −1,75 a 1,35 radios de cráneo. |
| `pores` / `keyColor` | número / color | 0 / `#ffe2c4` | Con `skin`. `pores`: relieve y manchas suaves de la piel (0 = lisa; se apaga de lejos). `keyColor`: el color de la luz propia (`key`). |
| `iris` / `irisSize` / `glint` | color / grados / número | vacío / 25 / 1 | Con `skin`. Si `iris` tiene color, el ojo se pinta en el motor (fibras, borde oscuro, luz abajo, sombra del párpado y dos reflejos que no giran con él) en vez de usar los colores del modelo. `irisSize`: del centro al borde del iris. `glint`: fuerza de los reflejos. |
| `neck` | número 0–1 | 0 | Con `skin`. Cuánto se queda el cuello con el cuerpo del avatar cuando gira la cabeza (0 = gira con ella; 1 = sigue al hueso del cuello). |
| Malla `hair` + props `blow` / `blowT` | número / segundos | 0 / 0 | Una malla del modelo llamada `hair` es pelo hecho mechón a mechón: toma la luz `key` de la cara y lo que cuelga más allá del cráneo ondea con el viento. `blow`: fuerza (1 = una caída); `blowT`: su reloj (enlázalo a `t`). Para que sustituya al pelo del avatar durante un rato, pon a 0 el prop `hair` del avatar. |
| `spiritColor` / `gloss` | color / número | `#3f9cff` / 0.84 | Color cuando el avatar se vuelve de luz (`spirit`); brillo del ojo, los dientes y la lengua. |

**Props:** `x/y/z` (la mueve, en metros; puesta en un avatar, según la cabeza: su izquierda, arriba, adelante), `pinch` (0–1: el iris se encoge de miedo), `grow` (× su tamaño; 1 = el suyo), `lookX/lookY` (vueltas), y las formas del modelo que tengan ese nombre: `scream` (la cara se vuelve boca y dos globos), `squash` (un empujón le dobla un lado de la cara), `open`, `smile`, `grit` (enseña los dientes), `angry`, `brows` (cejas arriba), `wide` (ojos muy abiertos), `pop` (los ojos se salen de las órbitas y el iris se encoge: grito de dibujo animado), `blink`, `tongue`, `wag` (0 = como está modelado; admiten negativos). `nod`, `yaw`, `tilt`: giran la cabeza (vueltas). Con `mimic`, se suman a las del avatar. `fill`: luz suave y frontal solo para esta cara (acabado `skin`), para un primer plano en un interior oscuro sin añadir otra luz. El `eyeGlow` del avatar enciende los ojos de esta cabeza.

**Piel y luz (acabado `skin`):** `smirk` (sonrisa de un lado; solo en modelos con esa forma), `crease` (cuánto se arruga la piel con el gesto: entrecejo, frente, surcos de la nariz a la boca; 1 = normal, 0 = nunca), `key` (0–1: cuánta de la luz de la escena se cambia por una luz principal propia, con un lado en sombra), `keyTurn` / `keyLift` (vueltas: de dónde viene; + = la izquierda de la cara / arriba). No añaden focos a la escena. Los dientes, los ojos y el pelo reciben la misma luz `key`. `tongue`: saca la lengua por encima del labio (en las cabezas de KIZAO).

### gagFace — Cara de dibujo (ojo saltón, boca enorme, lengua)

Se pone sobre un `avatar` y sigue el hueso de su cabeza. En el Studio está en Characters.

| Param | Tipo | Defecto | Qué hace |
| --- | --- | --- | --- |
| `on` | entidad | | El avatar que la lleva. |
| `position` | vec3 | `[0,0.1,0]` | Desde el hueso de la cabeza (m); +z = hacia la cara. |
| `turn` | número | 0 | Grados; 180 en los VRM 0.x, que miran al revés. |
| `size` / `eye` | número | 0.12 / 0.62 | Radio del cráneo (m) y del ojo (en cráneos; 0 = sin ojo). |
| `lips` | sí/no | sí | Hocico alrededor de la boca; sin él, solo la abertura (caras humanas). |
| `skin`, `white`, `iris`, `inside`, `teeth`, `tongue` | color | | Colores de cada parte. |

**Props:** `open`, `tongue`, `wag` (vueltas), `lookX/lookY` (vueltas).

### `launcher` — lanzagranadas

Un lanzagranadas con la granada asomando por la boca. Apunta a +z y su centro es la empuñadura.

- **Params:** `ride` (el vehículo en cuyo espacio se mueve: +z delante, +x su izquierda), `position`, `size`, `color` (tubo), `trim` (aro y miras), `plate` (chapa), `shell` (granada).
- **Props:** `x/y/z` (m), `yaw/pitch/roll` (vueltas; `pitch` positivo = boca arriba), `loaded` (0/1: la granada).
- Para que un avatar lo sujete, ponlo en su param `grip`.

### `sawnOff` — escopeta recortada

Dos cañones cortos, con su fogonazo. Apunta a +z y su centro es la báscula, encima de la empuñadura.

- **Params:** `ride` (el vehículo en cuyo espacio se mueve: +z delante, +x su izquierda), `position`, `size`, `color` (acero), `dark` (cañones), `wood` (madera), `flashColor`, `flashSize` (m).
- **Props:** `x/y/z` (m), `yaw/pitch/roll` (vueltas; `pitch` positivo = boca arriba), `flash` (0–1: el fuego que sale por la boca).
- Para que un avatar la sujete, ponla en su param `grip` o `grip2` y cierra sus manos con `fistR` / `fistL`.

### `grinShell` — granada con cara

Granada de acero con nariz de lente, dentadura con un diente de oro y botas rojas. Vuela hacia +z. La cara se dibuja en el shader: se ve nítida por muy cerca que esté la cámara.

- **Params:** `position`, `size` (largo, m), `steel`, `boots`, `tooth`, `gold`, `ink`, `beamColor` (estela).
- **Props:** `x/y/z` (m), `yaw/pitch/roll` (vueltas), `stretch` (se alarga con la velocidad), `body` (0 = solo la estela), `beam` (largo del rayo de luz detrás, m), `beamWidth` (ancho al final, m).

### `looseWheel` — rueda suelta

Neumático con llanta de radios. Se apoya en el suelo y rueda hacia +z.

- **Params:** `position`, `radius`, `width`, `style` (`spokes` = radios, `lattice` = rejilla con tapa y cuatro tornillos), `spokes` (cuántos radios; con rejilla, su densidad), `color`, `rim`.
- **Props:** `x/y/z` (m), `yaw` (hacia dónde rueda), `lean` (inclinación), `roll` (giro), en vueltas.
- El coche que la pierde: prop `lost` de un `vehicle` con `rubber` (1 delantera izquierda, 2 delantera derecha, 3 trasera izquierda, 4 trasera derecha).

### `shiftGate` — panel con palanca de cambios

Placa con una guía cromada, rótulos, pilotos y un pomo de cristal con un ojo dentro. Mira a +z; su alto es la mitad del ancho. Para el guante que lo agarra, un `bigHand`.

- **Params:** `position`, `rotation` (grados), `size` (ancho, m), `color`, `gold` (letras grandes), `slots` (barras de la guía: `x:arriba:abajo, …` en partes del ancho), `title`, `left`, `right`, `marks` (uno entre cada dos barras), `knob` (color), `knobSize` (radio, en partes del ancho; 0 = sin pomo).
- **Props:** `x/y/z` (m), `knobX/knobY` (dónde está el pomo, m desde el centro), `glow` (luz del pomo), `lit` (luz propia del panel), `look` (gira el ojo, vueltas).

### `festoon` — guirnalda de luces

Un cable con lucecitas (estrellas o bombillas) y un halo cálido bajo cada una. No ilumina la escena: el resplandor es dibujado.

- **Params:** `from`, `to` (m), `sag` (cuánto cae en el centro, m), `count`, `size` (radio de cada luz, m), `halo` (tamaño del resplandor, en luces), `drop` (cuánto baja el resplandor), `shape` (`star`, `bulb`), `color`, `heart` (centro), `wire`, `seed`.
- **Props:** `x/y/z` (m), `glow` (1 = encendida), `swing` (m), `twinkle` (0..1).
