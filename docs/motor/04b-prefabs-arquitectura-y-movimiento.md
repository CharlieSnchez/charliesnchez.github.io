# 04b · Prefabs: arquitectura y movimiento

Referencia de **Architecture** (`steppedTower`, `causeway`, `pagoda`, `slabTower`, `road`, `street`) y **Motion** (`path`). Incluye las fórmulas de geometría que una hoja debe replicar para saber dónde están la carretera o los obstáculos.

Ver también: `04-escena-y-prefabs.md` · `04c-prefabs-personajes-y-vehiculos.md` · `07-mecanicas-sheets-y-formulas.md` · `14-recetas.md`

---

## steppedTower — Torre escalonada (brutalista)

| Param | Tipo | Defecto | Rango | Qué hace |
| --- | --- | --- | --- | --- |
| `position` | vec3 | `[0, -4, -120]` | | Base. |
| `levels` | número | 16 | 1–60 | Plantas. |
| `baseWidth` | número | 34 | 2–200 | Ancho de la base. |
| `shrink` | número | 1.7 | 0–10 | Cuánto se estrecha por planta. |
| `levelHeight` | número | 6.5 | 0.5–30 | Altura de planta. |
| `color` | color | `#6d0f1b` | | Hormigón. |
| `windowColor` | color | `#ff8a7a` | | Ventanas. |
| `windowsEvery` | número | 2 | 0–10 | Frecuencia de ventanas. |

**Props:** `glow` (brillo de ventanas), `emissive` (0..1, el hormigón brilla), `x`, `y`, `z` (p. ej. emerger del suelo).

## causeway — Calzada escalonada

| Param | Tipo | Defecto | Rango | Qué hace |
| --- | --- | --- | --- | --- |
| `start` | vec3 | `[0, 0, -100]` | | Inicio. |
| `slabs` | número | 70 | 1–400 | Losas. |
| `slabLength` | número | 3.2 | 0.5–20 | Largo de cada losa. |
| `width` | número | 5.2 | 1–40 | Ancho. |
| `stepWidth` | número | 1 | 0–10 | Escalón lateral. |
| `color` | color | `#7e5258` | | Piedra. |
| `height` | número | 0.5 | 0.05–5 | Grosor. |
| `glowColor` | color | vacío | | Color del brillo (vacío = el de la piedra). |
| `wear` | número | 0 | 0–1 | Piedra gastada: vetas oscuras a lo largo. |
| `stainColor` | color | `#5a0508` | | Color al que se tiñe con `stain`. |

**Props:** `glow` (0..1, la piedra se ilumina; p. ej. con `kick()`), `stain` (0..1, la piedra pasa a `stainColor`).

## pagoda — Torre pagoda (plantas con habitaciones que se encienden)

| Param | Tipo | Defecto | Rango | Qué hace |
| --- | --- | --- | --- | --- |
| `position` | vec3 | `[0, 0, -60]` | | |
| `levels` | número | 9 | 1–40 | Plantas. |
| `width` | número | 9 | 2–80 | Ancho. |
| `taper` | número | 0.035 | 0–0.1 | Estrechamiento. |
| `levelHeight` | número | 5.5 | 1–30 | |
| `eave` / `eaveHeight` | número | 1.8 / 1.3 | 0–10 / 0.1–10 | Aleros. |
| `twist` | número | 7 | 0–45 | Giro entre plantas (grados). |
| `roomsPerSide` | número | 2 | 1–6 | Habitaciones por lado. |
| `slats` | número | 7 | 0–20 | Lamas de persiana. |
| `color`, `roomColor`, `darkColor`, `burstColor` | color | `#8c0f14`, `#fff1e6`, `#1c0306`, `#ff3a1a` | | Estructura, habitación encendida, apagada, reventón. |

**Props:** `litMask` (bits: plantas encendidas, bit 0 = planta baja), `burstMask` (plantas con bombillas reventadas), `active` (planta que se carga, −1 ninguna), `charge` (0..1), `flash` (0..1), `glow`, `x/y/z`.

**Aspecto:** `door` (la habitación central de cada lado es una puerta abierta; `roomsPerSide` impar), `slant` (inclinación de las persianas, en grados), `facets` (cada cara plana).
**Anchor:** la planta en foco, así un plano `follow` sube la torre al ritmo del jugador. Encender la planta n: `mask + pow(2, n)` o `setbit(mask, n, 1)`.

## slabTower — Torre de losas (rascacielos dentado / molde)

| Param | Tipo | Defecto | Rango | Qué hace |
| --- | --- | --- | --- | --- |
| `position` | vec3 | `[0,0,0]` | | |
| `count` | número | 16 | 1–200 | Losas. |
| `slab` | vec3 | `[6, 1.5, 6]` | | Tamaño de una losa. |
| `turnJitter` | número | 0.12 | 0–1 | Giro aleatorio. |
| `offsetJitter` | número | 0.5 | 0–10 | Desplazamiento aleatorio. |
| `color` / `colorB` | color | `#8d929a` / `#3f434a` | | Colores (colorB = emisivo). |
| `roughness` | número | 0.7 | 0–1 | |
| `seed` | número | 1 | 0–999 | |

**Props:** `peel` (0..1, losas arrancadas una a una en orden aleatorio), `collapse` (0..1, la pila se derrumba), `carved` (bits: losas arrancadas una a una, bit 0 = la de abajo; vuelven si el tiempo retrocede), `chiselAt` (losa que presiona una herramienta, −1 ninguna), `chisel` (0..1, cede y tiembla), `x/y/z`, `scale`, `glow`.
**Anchor:** centro de la pila.

## road — Carretera / cinta luminosa por una curva suave

**Fórmula del eje:** `x = amplitude · calm(z) · sin(2π · z / wavelength)`, `z` de 0 a `length` desde `position`, con `calm(z) = smoothstep(calmFrom, calmFrom + calmLength, z)` (o 1 si `calmLength` = 0). Usa la misma fórmula en la hoja para saber dónde está la carretera.

| Param | Tipo | Defecto | Rango | Qué hace |
| --- | --- | --- | --- | --- |
| `position` | vec3 | `[0,0,0]` | | Inicio. |
| `length` | número | 200 | 1–5000 | Largo. |
| `width` | número | 1.2 | 0.05–50 | Ancho. |
| `amplitude` | número | 4 | 0–200 | Amplitud de la curva. |
| `wavelength` | número | 90 | 1–2000 | Longitud de onda. |
| `color` | color | `#f2f6ff` | | Cinta o línea central. |
| `edgeColor` | color | `#7fb8ff` | | Bordes. |
| `segments` | número | 300 | 8–3000 | Resolución. |
| `fog` | bool | true | | Le afecta la niebla. |
| `asphalt` | color | vacío | | Vacío = cinta luminosa; color = carretera pintada con línea central y bordes. |
| `dash` / `gap` | número | 0 / 0.7 | 0–50 | Línea discontinua (m); `dash` 0 = continua. |
| `lineWidth` | número | 0.2 | 0.01–5 | Grosor de línea. |
| `calmFrom` / `calmLength` | número | 0 / 0 | 0–5000 | Recta hasta `calmFrom`, luego la curva crece en `calmLength` m. |
| `wet` | número | 0 | 0–1 | (solo asfalto) mojado, atrapa reflejos de luces. |

**Props:** `glow`, `reveal` (0..1, cuánto está dibujado desde el inicio), `x/y/z`.

## street — Callejuela japonesa (edificios, tiendas, carteles, postes, escaleras, obstáculos)

Generada por semilla (`engine/street.js`). Sigue el **mismo eje que `road`** (desde su `position`) y un perfil de altura.

**Fórmulas** (para detectar choques en una hoja):
- Obstáculo i: `z = obstacleStart + i · obstacleGap`, `x = centro(z) + side(i) · obstacleOffset`
- `side(i) = fract(sin((i + 1) · 12.9898) · 43758.5453) < 0.5 ? -1 : 1`
- Prop `knocked`: bit i = obstáculo i derribado.

| Param | Tipo | Defecto | Rango | Qué hace |
| --- | --- | --- | --- | --- |
| `position` | vec3 | `[0,0,0]` | | Inicio. |
| `length` | número | 400 | 20–3000 | Largo. |
| `width` | número | 6 | 2–30 | Ancho de calzada. |
| `sidewalk` | número | 1.2 | 0–6 | Acera. |
| `amplitude`, `wavelength` | número | 0, 120 | | Curva (como `road`). |
| `calmFrom`, `calmLength` | número | 0, 0 | 0–3000 | Como `road`. |
| `profile` | texto | `''` | | Alturas `"z:y"` (`"0:0, 120:0, 150:8"`), lineal entre puntos. |
| `stairSlope` | número | 0.22 | 0.02–2 | Pendiente a partir de la cual se dibujan escaleras con barandillas. |
| `floors` | vec3 | `[1, 4, 0]` | | x = mínimo, y = máximo de plantas sobre la tienda. |
| `depth` | número | 10 | 3–40 | Fondo de edificio. |
| `alleys` | número | 0.18 | 0–1 | Huecos entre edificios. |
| `asphalt`, `line`, `pavement` | color | `#55575b`, `#e9e4d6`, `#a39d93` | | Calzada, línea, acera. |
| `wallA/B/C` | color | `#e2d8c8`, `#9c9892`, `#c08a6a` | | Paredes. |
| `signs` | número | 0.55 | 0–1 | Proporción de edificios con cartel vertical. |
| `signColors` | texto | `#ff4a3a,#ffcf3a,#3ac8ff,#ff6ad0,#ffffff,#7dff9a` | | Colores de carteles. |
| `signInk` / `whiteSigns` | color / número | `#262626` / 0.5 | | Carteles blancos con letras de color. |
| `roof` | color | vacío | | Tejas / aleros (vacío = pared oscurecida). |
| `plants` / `greenery` | número / color | 0 / `#4f7a3a` | 0–1 | Macetas y arbustos. |
| `windowGlow` / `litWindows` | color / número | `#ffc98a` / 0.25 | 0–1 | Ventanas encendidas. |
| `poles` / `wires` | número / color | 16 / `#1d1f22` | 0–200 | Distancia entre postes (0 = sin postes) y cables. |
| `obstacles` | número | 0 | 0–60 | Cuántos obstáculos. |
| `obstacleKind` | select | `mixed` | mixed · crate · bin · barrier · cone · roadblock | `roadblock` = barrera japonesa de corte (barra a rayas + señal roja) de `obstacleWidth`. |
| `obstacleStart`, `obstacleGap`, `obstacleOffset`, `obstacleWidth` | número | 60, 30, 1.4, 2.4 | | Ver fórmulas. |
| `seed` | número | 1 | 0–999 | Disposición. |
| `texSeed` | número | 0 | 0–999 | Toma texturas de otra semilla (0 = propia). Calles con las mismas texturas las comparten en la GPU. |

**Props:** `glow` (ventanas, tiendas y carteles), `knocked`, `x/y/z`.
`vehicle.ground` acepta una `street`: el coche sigue su altura y cabecea en las escaleras.

## path — Camino (línea recta)

Lo usan los `character` para avanzar (`path` + `start` + `speed`).

| Param | Tipo | Defecto | Qué hace |
| --- | --- | --- | --- |
| `start` | vec3 | `[0, 0.5, -70]` | Origen. |
| `direction` | vec3 | `[0, 0, 1]` | Dirección (se normaliza). |
| `show` | bool | false | Dibuja una línea guía de 200 m. |

**Props:** ninguna.
