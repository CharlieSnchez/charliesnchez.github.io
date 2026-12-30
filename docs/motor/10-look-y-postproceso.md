# 10 · Look y posproceso

El acabado visual de cada lugar se define con una entidad **`look`** (bloom, gradación, película, cel shading, contorno) y se completa con luces, cielo, niebla, la lente de cada plano y los destinos `frame.*`. Todo se compone en un único pase final en la GPU (`engine/post.js`), que no cuesta nada mientras sus valores están a 0.

Ver también: `04a-prefabs-entorno-y-luces.md` · `05-camara-y-planos.md` · `12-rendimiento-y-presupuestos.md`

---

## 1. Cómo se dibuja un fotograma

1. La escena se dibuja en un destino **MSAA de 8 bits** que recibe exactamente lo que recibiría la pantalla (tonemapping ACES, sRGB, shaders propios intactos).
2. Si no hay nada que hacer (sin look activo, sin transición, sin lente, sin doble exposición, fisheye ni warp), ese fotograma se **copia** al lienzo tal cual (≈ el coste del MSAA del lienzo).
3. Si hay algo: un pase a pantalla completa añade bloom, gradación, DOF, motion blur, grano, viñeta, halation, gate, fuga de luz, aberración, contorno, transición, doble exposición, fisheye y warp.

| Medida (Iris Xe) | Coste |
| --- | --- |
| Look con bloom + gradación, 2000×1125 | +1,5–1,7 ms |
| Profundidad de campo, 1536×1152 | ≈ 1,4 ms |
| Motion blur (750×1624) | ≈ 0,4 ms |
| Descartado: destino float con MSAA | +7 ms |

`?nofx` dibuja sin posproceso (para comparar o medir). En el tier `low` se omite el bloom. En dispositivos lentos el medidor quita primero motion blur y DOF (ver `12-rendimiento-y-presupuestos.md`).

## 2. La entidad `look`

Como la niebla: puede haber una por lugar y manda **la última visible de la lista**. Haz su `visible` igual que el de la niebla de su escena. Tabla completa de params en `04a-prefabs-entorno-y-luces.md`.

### Bloom
`bloomStrength`, `bloomThreshold` (0..1 sobre lo que se ve; 0.8 ≈ casi blanco), `bloomRadius`. Cadena a ¼ de resolución (dual filter) y mezcla en modo *screen*: los brillos nunca se aplanan a blanco. Prop `bloom` lo multiplica.

### Gradación
`saturation`, `contrast`, `shadows` / `highlights` (tiñen sombras y luces; blanco = neutro). Ejemplo KIZAO calle: sombras `#9fd0c8` (verde azulado), luces `#ffe0b0` (cálidas), contraste 1.25.

### Película
| Param / prop | Efecto |
| --- | --- |
| `grain` | Grano (más suave en lo brillante). |
| `vignette` | Esquinas oscuras. |
| `motionBlur` | Estela del movimiento de la propia cámara reproyectando cada píxel (1 ≈ obturador de 180°). Independiente del framerate. Los cortes y saltos (> 6 m, > 0,6 rad o > 8° de fov en un fotograma) no emborronan. |
| `halation` | Luz rojo-anaranjada alrededor de lo brillante (necesita bloom). |
| `weave` | El fotograma tiembla en la ventanilla. |
| `gate` | Bordes redondeados y algo quemados. |
| prop `leak` | Fuga de luz cálida (0..1). |
| prop `aberration` | Franjas de color en los bordes (0..1), p. ej. en un golpe. |
| props `solar`, `negative`, `wash` | Un fotograma o dos en un golpe (0..1): copia solarizada (luces y sombras oscuras, brillan los tonos medios), imagen invertida y toda la imagen en `washColor`. Se pueden sumar. |
| props `flash`, `flashX`, `flashY` | Un disparo o una explosión ilumina la imagen desde un punto (0..1 desde la izquierda / desde abajo): lo oscuro se tiñe de `flashColor` y el centro se quema. 1 = el disparo, 2 = casi todo en blanco. |
| prop `lines` | Cuánto se ven los contornos (1 = todo, 0 = nada). El fuego y el humo no tapan en profundidad: a pantalla llena, las líneas de lo que hay detrás se verían a través. |

Además, la **UI** tiene su propio grano en CSS (`ui.grain`, defecto 0.1) y una viñeta CSS (`ui.vignette: false` la quita). Son independientes del look.

### Cel shading (`engine/toon.js`)
Parchea el fragment shader de los materiales iluminados: la luz se corta en bandas planas que siguen cuánta luz recibe cada píxel (sol, lámparas, sombras), conservando el tinte de la luz (un fuego sigue pintando de naranja) pero no su degradado.

| Param | Efecto |
| --- | --- |
| `toon` (0..1, × prop `toon`) | Cuánto estilo cel. |
| `toonSteps` | Bandas de luz; 1 = dos tonos partidos a media luz (anime moderno). |
| `toonShadow` | Oscuridad de la banda más oscura (fracción del color; las sombras anime rara vez son negras). |
| `toonSoft` | Suavidad del borde. |
| `toonShadeColor` | Tono de la sombra (frío: violeta, azul). |
| `toonGradient` | Degradado real dentro de cada banda (0 cel plano, 0.5 CG suave). |
| `toonRim` / `toonRimColor` | Contorno de luz nítido. |
| `toonSpecular` | Brillos recortados (pintura, pelo, ojos). |

Los metales (metalness ≥ 0.8) conservan sus reflejos; los materiales unlit y los shaders propios (cielo, partículas, fuego, pantallas) no se tocan. Solo se paga mientras el look tiene `toon` > 0. KIZAO: `toonSteps` 1, sombra lila/azul, gradiente 0.45, rim cálido, contorno fino tintado.

### Contorno de tinta
`outline` (px), `outlineColor`, `outlineDepth` (salto de profundidad relativo que dibuja línea), `outlineTint` (0 tinta de color fijo … 1 tono más oscuro de lo que rodea). Se calcula en el composite desde el depth buffer.

## 3. La lente (por plano)

Cada plano tiene `aperture` (0 todo nítido … 1 muy corta) y `focus` (m; 0 = sobre el sujeto). Funciona como una lente real: cada píxel se extiende en un disco que crece con su distancia al plano de foco (a media resolución); lo de detrás no puede invadir a un sujeto más nítido (sin halos), un primer plano desenfocado sí se extiende sobre lo de detrás. A `aperture` 1 el disco del fondo es el 3 % de la altura de pantalla y el del primer plano hasta 4,8 %. Un `blend` también "rueda" el foco; dentro de un plano el foco sigue al sujeto con 0,25 s de retraso; un corte lo fija de golpe.

## 4. Composición especial
| Efecto | Dónde | Notas |
| --- | --- | --- |
| Transiciones | Cue `shot` (`transition`, `fade`, `live`…) | `05-camara-y-planos.md`. Con `live`, el plano saliente se dibuja terminado con su propio look. |
| Doble exposición | Plano (`double`, `doubleMix`, `doubleMode`) + `frame.double` | El otro plano se filma a la vez con el mismo look. |
| Espejo | `frame.mirror` | La imagen final con izquierda y derecha cambiadas. |
| Impacto | `frame.ink` | Dos tintas planas con trazos que salen del golpe. |
| Fisheye | `frame.fisheye` | Lente barril en el pase final. |
| Warp | `frame.warp` | La imagen fluye como líquido, más hacia los bordes, con algo de separación de color. |
| Mundo curvado | `frame.bend/twist/coil/coilUp/coilLen/bendStart` | Parche de vértices (`bend.js`), no del pase final. |

## 5. Luz, cielo y materiales

- **Luces**: `hemiLight` (ambiente), `moonLight` (principal con sombras, sigue a un objetivo, noche ↔ amanecer), `spotLight` (de una entidad a otra; sombras para siluetas), `pointLight`, `lightShaft` (haz falso aditivo). Ver `04a`.
- **Cielo**: `sky.dawn` + colores de noche/amanecer, sol (`sunSize`, `sunHalo`), `reflections` (mapa de entorno para cromo, cristal y pintura mojada; ≈0.35).
- **Niebla**: `fog` con `dawn`; enlaza `sea.dawn`, `fog.dawn`, `moon.dawn` a `sky.dawn` para que todo amanezca junto.
- **Piel**: `rimColor` + `rimStrength` (luz en la silueta, en el color clave del mundo), `scatter` (luz cálida que traspasa la piel). Son unas líneas de shader, sin pases ni luces extra.
- **Materiales**: `roughness`/`metalness` en personajes y vehículos (metalness 0.8–1 + roughness ~0.2 = cromo); `road.wet` para asfalto mojado.
- **Exposición**: `frame.exposure` (defecto 1.05). KIZAO sobreexpone toda la sección del tiroteo (1.3) como el vídeo.

## 6. Recetas rápidas de look

| Objetivo | Ajustes |
| --- | --- |
| Película nocturna | `grain` 0.2–0.3, `vignette` 0.4, `motionBlur` 0.8, bloom 0.6 / umbral 0.8, `halation` 0.3, `gate` 0.3. |
| Sueño saturado | `saturation` 1.4, sombras frías, `bloomStrength` alto, `frame.fisheye` 1 + `frame.zoom` 1.7. |
| Anime moderno | `toon` 1, `toonSteps` 1, `toonShadow` 0.5, `toonShadeColor` lila, `toonGradient` 0.45, `toonRim` cálido, `outline` 1.3, `outlineTint` alto. |
| Maqueta / miniatura | Plano alto y lejano, fov cerrado, `aperture` ~1, `focus` 0. |
| Golpe | Pico de `aberration` + `frame.shake` + `frame.flash` durante 0,2–0,5 s. |
