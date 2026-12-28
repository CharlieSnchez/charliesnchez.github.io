# 04a · Prefabs: entorno y luces

Referencia de las familias **Environment** (`sky`, `sea`, `fog`, `look`, `terrain`) y **Lights** (`hemiLight`, `moonLight`, `spotLight`, `pointLight`, `lightShaft`). Cada tabla lista los params (construcción) y debajo las props enlazables.

Ver también: `04-escena-y-prefabs.md` · `10-look-y-postproceso.md` · `04b-prefabs-arquitectura-y-movimiento.md`

Formato de las tablas: **param · tipo · defecto · rango · qué hace**. "Vacío" en un color = `""`.

---

## sky — Cielo (noche ↔ amanecer)

Rodea siempre a la cámara. La prop `dawn` mezcla los colores de noche y amanecer.

| Param | Tipo | Defecto | Rango | Qué hace |
| --- | --- | --- | --- | --- |
| `nightTop` | color | `#010305` | | Cenit de noche. |
| `nightHorizon` | color | `#05101a` | | Horizonte de noche. |
| `dawnTop` | color | `#1a1229` | | Cenit al amanecer. |
| `dawnHorizon` | color | `#d95c38` | | Horizonte al amanecer. |
| `sunColor` | color | `#ffa066` | | Color del sol. |
| `sunDirection` | vec3 | `[0, 0.02, -1]` | | Dirección del sol. |
| `sunRise` | número | 0.05 | 0–0.5 | Cuánto sube el sol con `dawn`. |
| `sunSize` | número | 1 | 0.1–4 | Tamaño del disco. |
| `sunHalo` | número | 1 | 0–4 | Brillo alrededor del disco. |
| `reflections` | número | 0 | 0–3 | El cielo se refleja en toda superficie iluminada (cromo, cristal, pintura mojada) con esta fuerza. Se renderiza a un mapa de entorno que solo se rehace si `dawn` cambia. Mantenlo bajo (≈0.35): también aplana la imagen. |

**Props:** `dawn` (0 noche … 1 amanecer).

## sea — Mar (shader turbulento)

| Param | Tipo | Defecto | Rango | Qué hace |
| --- | --- | --- | --- | --- |
| `deep` | color | `#04121a` | | Color profundo. |
| `crest` | color | `#175459` | | Crestas. |
| `vein` | color | `#730d14` | | Vetas (grietas rojas). |
| `veinAmount` | número | 0.85 | 0–1 | Cantidad de vetas. |
| `dawnTint` | color | `#4d1f0f` | | Tinte al amanecer. |
| `scale` | número | 0.06 | 0.005–0.3 | Escala del oleaje. |
| `speed` | número | 0.06 | 0–1 | Velocidad. |
| `size` | número | 1600 | 100–4000 | Tamaño del plano (m). |
| `position` | vec3 | `[0,0,0]` | | Posición. |
| `sharpness` | número | 0 | 0–1 | 0 = olas suaves … 1 = crestas finas y brillantes (terreno negro brillante). |
| `contour` | número | 0 | 0–1 | 1 = las vetas pasan a ser líneas cerradas y limpias, como las curvas de nivel de un mapa, sobre un suelo liso y mojado. |
| `lineWidth` | número | 0.12 | 0.01–5 | Grosor de esas líneas (m); la prop `veins` lo multiplica. |
| `relief` | número | 1 | 0–4 | Cuánto relieve aparenta ese suelo. |
| `shine` | número | 0 | 0–4 | Brillos mojados, del color `crest`. |
| `web` | número | 0 | 0–1 | 1 = red de hilos finos y brillantes (`crest`) sobre agua oscura. Las vetas corren entonces por los hilos, a trozos. Cuesta ~1 ms si llena la pantalla. |
| `webSize` | número | 12 | 0.5–200 | Ancho aproximado de las mallas (m). |
| `lightFrom` | entidad | '' | – | La lámpara (`light`) sigue a esa entidad en vez de quedarse en `lightAt` (el resplandor de un coche en el suelo). |
| `lightColor` | color | `#ffc477` | | Color de una lámpara cercana al agua. |
| `lightAt` | vec3 | `[0,0,0]` | | Dónde está, en metros desde `position`. |
| `lightReach` | número | 20 | 1–500 | Hasta dónde llega (m). |

**Props:** `dawn`, `light` (0; fuerza de esa lámpara), `veinGlow` (1; brillo de las vetas, para pulsarlo con la música), `veins` (1 = grietas finas, 3+ = se extienden), `murk` (con `web`: 0 = agua oscura entre los hilos … 1 = se llena del color `crest`).
Notas: se ve también por debajo (sirve de techo / superficie). Su shader escribe color lineal: los colores se ven más oscuros que el hex, usa tonos más claros.

## fog — Niebla

| Param | Tipo | Defecto | Rango | Qué hace |
| --- | --- | --- | --- | --- |
| `nightColor` | color | `#061015` | | Color de noche. |
| `dawnColor` | color | `#3a2328` | | Color al amanecer. |
| `nightDensity` | número | 0.0075 | 0–0.05 | Densidad exponencial de noche. |
| `dawnDensity` | número | 0.0045 | 0–0.05 | Densidad al amanecer. |

**Props:** `dawn`. Puede haber una por lugar: manda la última visible de la lista.

## look — Look (bloom, gradación, cine, toon)

El posproceso de un lugar. Como la niebla, puede haber uno por lugar y manda el visible. Explicación detallada de cada efecto en `10-look-y-postproceso.md`.

| Param | Tipo | Defecto | Rango | Qué hace |
| --- | --- | --- | --- | --- |
| `bloomStrength` | número | 0.6 | 0–3 | Intensidad del bloom. |
| `bloomThreshold` | número | 0.8 | 0–1 | Brillo en pantalla a partir del cual brilla (0.8 ≈ casi blanco). |
| `bloomRadius` | número | 0.8 | 0–1.5 | Cuánto se extiende. |
| `saturation` | número | 1 | 0–2 | Saturación. |
| `contrast` | número | 1 | 0.5–1.6 | Contraste. |
| `shadows` | color | `#ffffff` | | Tinte de sombras (blanco = neutro). |
| `highlights` | color | `#ffffff` | | Tinte de luces. |
| `grain` | número | 0 | 0–1 | Grano de película. |
| `vignette` | número | 0 | 0–1 | Esquinas oscuras. |
| `motionBlur` | número | 0 | 0–2 | Estela por movimiento de cámara (1 ≈ obturador de 180°). |
| `halation` | número | 0 | 0–1 | Luz rojo-anaranjada alrededor de lo brillante (necesita bloom). |
| `weave` | número | 0 | 0–1 | El fotograma tiembla en la ventanilla. |
| `gate` | número | 0 | 0–1 | Bordes redondeados y quemados de película. |
| `toon` | número | 0 | 0–1 | Cel shading (luz cortada en bandas). |
| `toonSteps` | número | 2 | 1–6 | Número de bandas (1 = dos tonos partidos a media luz). |
| `toonShadow` | número | 0.45 | 0–1 | Oscuridad de la banda más oscura (fracción del color). |
| `toonSoft` | número | 0.04 | 0–0.5 | Suavidad de los bordes de banda. |
| `toonShadeColor` | color | `#ffffff` | | Tono de la sombra (frío = anime moderno). |
| `toonGradient` | número | 0 | 0–1 | Degradado real conservado dentro de cada banda. |
| `toonRim` | número | 0 | 0–2 | Luz de contorno nítida. |
| `toonRimColor` | color | `#ffffff` | | Color del contorno de luz. |
| `toonSpecular` | número | 0 | 0–1 | Brillos recortados. |
| `outline` | número | 0 | 0–4 | Línea de tinta (px) donde salta la profundidad. |
| `outlineColor` | color | `#16121a` | | Color de la tinta. |
| `outlineTint` | número | 0 | 0–1 | 0 = tinta de `outlineColor`; 1 = tono más oscuro de lo que rodea. |
| `outlineDepth` | número | 0.06 | 0.005–0.5 | Salto de profundidad relativo que dibuja línea. |

**Props:** `bloom` (×1, multiplicador), `aberration` (0..1, franjas de color en los bordes, p. ej. en un golpe), `leak` (0..1, fuga de luz cálida), `toon` (×1, para fundir el cel shading).

## terrain — Terreno orgánico (dunas, colinas, un cuerpo gigante)

Empieza en `position` y avanza hacia +z, centrado en x. Un `vehicle` con `ground` = este terreno circula sobre él (altura + cabeceo); fuera de sus bordes no hay nada.

| Param | Tipo | Defecto | Rango | Qué hace |
| --- | --- | --- | --- | --- |
| `position` | vec3 | `[0,0,0]` | | Inicio. |
| `size` | vec3 | `[80, 0, 500]` | | Ancho (x) y largo (z) en m. |
| `segments` | número | 160 | 8–600 | Resolución (coste en triángulos). |
| `height` | número | 8 | 0–200 | Altura de los relieves. |
| `feature` | número | 40 | 1–1000 | Tamaño de las ondulaciones. |
| `roundness` | número | 0.6 | 0–1 | 0 crestas afiladas … 1 ondulaciones suaves. |
| `color` / `colorB` | color | `#e9e7e3` / `#bdbab4` | | Colores. |
| `roughness` | número | 0.9 | 0–1 | Rugosidad. |
| `seed` | número | 1 | 0–999 | Semilla. |

**Props:** `x`, `y`, `z`.

---

## hemiLight — Luz ambiente (hemisferio)

| Param | Tipo | Defecto | Rango |
| --- | --- | --- | --- |
| `sky` | color | `#2b5561` | |
| `ground` | color | `#070707` | |
| `intensity` | número | 0.9 | 0–10 |

**Props:** `intensity` (−1 = usar el param; ≥ 0 lo sustituye).

## moonLight — Luz principal (sigue a un objetivo, noche ↔ amanecer)

Direccional con sombras que se coloca relativa a su objetivo.

| Param | Tipo | Defecto | Rango | Qué hace |
| --- | --- | --- | --- | --- |
| `target` | entidad (character) | `''` | | A quién sigue. |
| `nightColor` / `dawnColor` | color | `#9cc3d6` / `#ffa070` | | Color según `dawn`. |
| `nightIntensity` / `dawnIntensity` | número | 1.6 / 2.6 | 0–20 | Intensidad según `dawn`. |
| `nightOffset` / `dawnOffset` | vec3 | `[18,26,14]` / `[0,10,-40]` | | Posición relativa al objetivo. |
| `shadows` | bool | true | | Proyecta sombras. |

**Props:** `dawn`.

## spotLight — Foco (de una entidad a otra)

| Param | Tipo | Defecto | Rango | Qué hace |
| --- | --- | --- | --- | --- |
| `from` | entidad | `''` | | Origen (vacío: `offset` es posición absoluta). |
| `to` | entidad | `''` | | Destino (vacío: apunta a 0,0,0). |
| `offset` | vec3 | `[0, 4, -3]` | | Desplazamiento desde `from`. |
| `color` | color | `#ff3040` | | |
| `intensity` | número | 60 | 0–2000 | |
| `distance` | número | 40 | 0–500 | Alcance. |
| `angle` | número | 0.6 | 0.05–1.5 | Apertura (rad). |
| `shadows` | bool | false | | Sombras (siluetas sobre un telón). |
| `penumbra` | número | 0.6 | 0–1 | Suavidad del borde. |

**Props:** `intensity` (−1 = param).

## pointLight — Luz puntual

| Param | Tipo | Defecto | Rango |
| --- | --- | --- | --- |
| `position` | vec3 | `[0, 18, -90]` | |
| `color` | color | `#ff2030` | |
| `intensity` | número | 900 | 0–20000 |
| `distance` | número | 160 | 0–2000 |

**Props:** `intensity` (−1 = param), `dx/dy/dz` (la mueven, en metros, desde `position`). **No tiene props `x/y/z`**: una binding a `luz.x / y / z` se ignora en silencio (el motor descarta destinos que el prefab no declara). Ojo: KIZAO enlaza `fireGlow.x / y / z` a la posición del coche en llamas y esas bindings no tienen efecto; la luz se queda en su `position`. Si hace falta una luz que siga a algo, usa `dx/dy/dz` o `spotLight` con `from`.

## lightShaft — Haz de luz (volumétrico falso)

Un cono aditivo suave: un único draw, sin iluminación ni render volumétrico.

| Param | Tipo | Defecto | Rango | Qué hace |
| --- | --- | --- | --- | --- |
| `position` | vec3 | `[0, 10, 0]` | | Origen (la lámpara, el hueco del sol). |
| `direction` | vec3 | `[0, -1, 0]` | | Hacia dónde apunta. |
| `length` | número | 12 | 0.5–400 | Longitud. |
| `radius` | número | 3 | 0.05–100 | Radio en el extremo. |
| `startRadius` | número | 0.2 | 0–20 | Radio en el origen. |
| `color` | color | `#fff2dc` | | |
| `intensity` | número | 0.35 | 0–4 | |
| `dust` | número | 0.4 | 0–1 | Vetas de polvo que se mueven dentro. |

**Props:** `glow` (×1).
