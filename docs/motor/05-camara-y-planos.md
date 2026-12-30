# 05 · Cámara y planos

La cámara se describe como una biblioteca de **planos** (`piece.json → shots`) con un tipo y parámetros; los **cues** eligen qué plano está activo y cómo se pasa de uno a otro (blend o transición). Encima, los bindings `frame.*` añaden zoom, alabeo, temblor, fisheye, mundo curvado, cámara lenta, etc.

Ver también: `06-tiempo-cues-y-capitulos.md` · `10-look-y-postproceso.md` · `14-recetas.md` · `03-studio.md`

---

## 1. Cómo se calcula la cámara en cada fotograma

1. **Plano activo** = el último cue `shot` cruzado. `k` = segundos desde ese cue.
2. `resolveShot(def, k)` → pose `{ pos, look, fov, roll, up?, near? }`.
3. **Blend** (cue `blend`, s): durante ese tiempo la pose se mezcla (ease in-out) desde la del plano anterior. También "rueda" el foco de la lente.
4. **Override de Theatre**: si `Camera.override` > 0, mezcla con la cámara de keyframes (relativa a `camera.anchor`).
5. `frame.shake` (temblor sinusoidal en x/y), `frame.roll` (radianes, se suma al roll del plano), `frame.zoom` (multiplica el fov).
6. **Lente**: `aperture` y `focus`; el foco sigue al sujeto con ~0,25 s de retraso (como un foquista) y se ajusta de golpe en un corte.

## 2. Tipos de plano (`SHOT_TYPES`)

Todos los ejes "propios del objetivo" son: **x = a su izquierda, y = arriba, z = delante** (z negativo = detrás). `part` = `root` · `chest` · `head`.

### Animación común (`static`, `track`, `follow`, `chase`, `orbit`)

Los campos `to…` (por defecto `null` = sin animar) se alcanzan tras `duration` s con `easing`, empezando `hold` s después del inicio del plano.

| Campo | Defecto | Rango / opciones |
| --- | --- | --- |
| `duration` | 0 | 0–60 (0 = sin animación) |
| `easing` | `inOut` | linear · in · out · inOut (cúbicas) |
| `hold` | 0 | 0–60 |

### static — Fijo / grúa (posición en el mundo)
| Campo | Defecto | Qué hace |
| --- | --- | --- |
| `pos` → `toPos` | `[0, 2, 10]` | Posición de cámara. |
| `look` → `toLook` | `[0, 1, 0]` | Punto al que mira. |
| `fov` → `toFov` | 45 | 5–120 |
| `roll` → `toRoll` | 0 | −3,15..3,15 rad |

### track — Seguir desde un punto fijo (panorámica / inclinación)
La cámara se queda en `pos` y gira para no perder al objetivo (un operador siguiendo algo que pasa volando).

| Campo | Defecto | Qué hace |
| --- | --- | --- |
| `target`, `part` | `''`, `root` | Objetivo. |
| `pos` → `toPos` | `[0, 2, 10]` | Dónde está la cámara (mundo). |
| `lookOffset` → `toLookOffset` | `[0,0,0]` | Desplazamiento del punto mirado respecto al objetivo. |
| `fov` → `toFov`, `roll` → `toRoll` | 42, 0 | |
| `near` | 0.1 | Plano de recorte cercano (0.001–10). |

### follow — Seguir (offset en ejes del mundo)
| Campo | Defecto | Qué hace |
| --- | --- | --- |
| `target`, `part` | `''`, `root` | |
| `offset` → `toOffset` | `[0, 2, 10]` | Cámara = objetivo + offset (mundo). |
| `lookOffset` → `toLookOffset` | `[0, 1.3, -3]` | Punto mirado. |
| `fov` → `toFov`, `roll` → `toRoll`, `near` | 42, 0, 0.1 | |

### chase — Persecución (offset en ejes del objetivo: gira con él)
| Campo | Defecto | Qué hace |
| --- | --- | --- |
| `target`, `part` | `''`, `root` | |
| `offset` → `toOffset` | `[0, 3, -7]` | Detrás y por encima. |
| `lookOffset` → `toLookOffset` | `[0, 1, 8]` | Mira por delante. |
| `fov` → `toFov`, `roll` → `toRoll`, `near` | 50, 0, 0.1 | |
| `align` | `yaw` | `yaw` = gira solo con el rumbo · `full` = también se inclina con él (su propio "arriba": un coche por una pared o sobre una cabeza). |
| `lag` | 0 | 0–3 s: tarda en girar con el objetivo (el coche se desliza en el encuadre, sensación arcade). |

### path — Plano secuencia (curva por puntos de paso, ejes del objetivo)
| Campo | Defecto | Qué hace |
| --- | --- | --- |
| `target`, `part` | `''`, `root` | |
| `keys` | 2 puntos | `[{ t, offset, look, fov, roll }]`: `t` = s desde el inicio del plano. Curva Catmull-Rom sin paradas; antes del primero y después del último se queda quieta. |
| `lag`, `near` | 0, 0.1 | Como en `chase`. |

En el Studio se edita como tabla (t · cámara x y z → mira x y z · fov · roll) con "+ waypoint".

### orbit — Órbita alrededor de un objetivo
| Campo | Defecto | Qué hace |
| --- | --- | --- |
| `target`, `part` | `''`, `root` | |
| `radius` → `toRadius` | 12 | 0.5–500 |
| `height` → `toHeight` | 3 | Altura sobre el objetivo. |
| `lookHeight` | 1.5 | A qué altura mira. |
| `angle` → `toAngle` | 0 | Grados (0 = delante, +z; 90 = lado +x). |
| `fov`, `roll` | 45, 0 | |

### twoShot — Plano lateral que encuadra a dos personajes
| Campo | Defecto | Qué hace |
| --- | --- | --- |
| `a`, `b` | `''` | Los dos personajes. |
| `side` | 1 | 1 / −1: lado de la cámara. |
| `base` | 2.6 | Distancia base. |
| `perMeter` | 1.15 | Distancia extra por metro de separación entre ellos. |
| `height`, `lookHeight` | 1.65, 1.3 | |
| `fov` | 34 | |
| `push` | 0.35 | m/s que se acerca con el tiempo. |

### dollyTo — Acercarse desde la cámara anterior hasta un personaje
| Campo | Defecto | Qué hace |
| --- | --- | --- |
| `target`, `part` | `''`, `head` | |
| `endOffset` | `[0.05, 0.02, 0.5]` | Posición final relativa a la parte. |
| `endFov` | 22 | |
| `endRoll` | −1,5708 | Giro final (rad). |
| `duration`, `easing` | 2.4, `inOut` | |

## 3. Campos en todos los tipos

| Campo | Defecto | Qué hace |
| --- | --- | --- |
| `aperture` | 0 | 0 = todo nítido … 1 = profundidad de campo muy corta. Necesita posproceso. |
| `focus` | 0 | Metros desde la cámara; 0 = sobre el sujeto (el `target`, o el punto mirado). |
| `double` | `''` | Nombre de otro plano que se filma a la vez y se superpone (**doble exposición**). |
| `doubleMix` | 0.6 | 0..1 (× binding `frame.double`). |
| `doubleMode` | `screen` | `screen` (lo claro brilla a través) · `inside` (solo dentro de las sombras de este plano: una silueta rellena de otro mundo) · `mix` (fundido simple). |

Efecto miniatura sin efecto nuevo: plano alto y lejano, fov cerrado y `aperture` cerca de 1 con `focus` 0.

## 4. Cambiar de plano: blend y transiciones

Se configuran en el **cue** `shot` (`06-tiempo-cues-y-capitulos.md`):

| Campo del cue | Qué hace |
| --- | --- |
| `blend` (s) | Mueve la cámara del plano anterior al nuevo (paneo). Solo tiene sentido dentro del mismo mundo. |
| `transition` | Mezcla de **imágenes** (sirve entre mundos lejanos): `dissolve` · `zoom` · `luma` · `whip` · `burn` · `warp` · `window`. Sin campo = corte. |
| `fade` (s) | Duración de la transición (defecto 0.8). |
| `zoom` | (zoom) cuánto crece la imagen saliente (defecto 3). |
| `dir` | (whip) `left` · `right` · `up` · `down` (defecto left). |
| `edge` | (burn) color del borde incandescente (defecto `#ff7a20`). |
| `amount` | (warp) cuánto se doblan las formas (defecto 1). |
| `at`, `size` | (window) centro `[x, y]` y tamaño `[ancho, alto]` del marco dentro de la imagen saliente, en fracciones de la pantalla (y hacia arriba; defecto `[0.5, 0.5]` y `[0.3, 0.2]`). |
| `live` | `true`: el plano saliente sigue **moviéndose** (se dibuja en su mundo, con su niebla, su look y lo que era visible) en lugar de congelarse en su último fotograma. |

| Transición | Aspecto |
| --- | --- |
| `dissolve` | Fundido del último fotograma sobre el nuevo plano. |
| `zoom` | Además, la imagen saliente crece (la cámara la atraviesa). |
| `luma` | El plano nuevo aparece empezando por sus zonas más luminosas. |
| `whip` | Barrido con desenfoque de movimiento en la dirección `dir`. |
| `burn` | La imagen saliente se quema con ruido y un borde de color `edge`. |
| `warp` | Las dos imágenes fluyen por un campo de desplazamiento y la nueva toma el control a manchas. Mejor con `live` y dos encuadres parecidos. |
| `window` | El plano nuevo se ve dentro de un marco de la imagen saliente (un retrovisor, una pantalla) y la cámara entra por él. Pon `at` y `size` donde esté el marco en el último fotograma. |

Notas: todas se mezclan en la GPU (`post.js`); con `?nofx` se reducen a fundido (dissolve/zoom con un lienzo superpuesto). Las bindings que posan el mundo saliente deben durar hasta que acabe la transición, o cambiará bajo el fundido. Un `hold` en el plano entrante permite mantener un encuadre durante la transición y luego moverse (un `blend` no puede: parte de una pose congelada).

## 5. Destinos `frame.*` (bindings)

| Destino | Defecto | Qué hace |
| --- | --- | --- |
| `frame.aspect` | 0 | Relación de aspecto con bandas negras (p. ej. 2.39); 0 = pantalla completa. |
| `frame.staged` | 0 | 1 = un momento sin control en mitad de un minijuego: se cierran las bandas negras y se esconden los controles, aunque el juego siga por debajo. |
| `frame.fade` | 0 | Fundido a negro (0..1). |
| `frame.flash` | 0 | Destello blanco (0..1). |
| `frame.exposure` | 1.05 | Exposición del tonemapping. |
| `frame.shake` | 0 | Temblor de cámara (m). |
| `frame.zoom` | 1 | Multiplicador del fov (< 1 acerca). |
| `frame.roll` | 0 | Alabeo extra (rad), p. ej. en las curvas. |
| `frame.mirror` | 0 | 1 = la imagen final en espejo (izquierda y derecha cambiadas, los rótulos al revés). No cambia los controles: solo para planos guionizados. |
| `frame.ink` | 0 | Fotograma de impacto a dos tintas: 1 = oscuro sobre claro, 2 = al revés. `frame.inkX` / `inkY` (0–1): de dónde salen los trazos; `inkDark` / `inkLight`: las tintas. Solo uno o dos dibujos (~0,04 s cada uno) y nunca justo en un corte. |
| `frame.fisheye` | 0 | Lente barril (0..1). Con `zoom` > 1 y un `toRoll` de 3,14 da el mundo del revés del "sueño" de KIZAO. |
| `frame.warp` | 0 | La imagen fluye como líquido (0..~1). Súbelo antes de una transición warp y bájalo después. |
| `frame.double` | 1 | Multiplica `doubleMix` del plano. |
| `frame.timeScale` | 1 | Cámara lenta para lo que animan las entidades con su propio reloj (fuego, motas, clips, ráfagas). Saltar no se ralentiza. |
| `frame.bend` | 0 | El mundo se curva hacia arriba (+) o cae (−) con la distancia: sube `bend × d² / 100` m (`bend` 0.3 → 30 m a 100 m). |
| `frame.twist` | 0 | El mundo gira alrededor del eje de visión (rad por 100 m): horizonte en sacacorchos. |
| `frame.coil` / `frame.coilUp` | 0 | Las carreteras serpentean a los lados / arriba y abajo (m). Juntos: espiral de montaña rusa. |
| `frame.coilLen` | 120 | Longitud de una onda (m). Las ondas están fijas en el mundo: se atraviesan. |
| `frame.bendStart` | 12 | Metros delante de la cámara donde empieza la curvatura (el coche y lo cercano no se deforman). |

`fisheye`, `warp`, `double` y la lente necesitan posproceso (`?nofx` los quita). El mundo curvado (`bend.js`) parchea los materiales estándar una vez y solo si alguna binding nombra un destino de curvatura; los shaders propios (cielo, partículas, fuego) no se curvan.

## 6. Cámara de keyframes (Theatre)

Objeto `Camera` (`override`, `position`, `target`, `roll`, `fov`), relativo a `camera.anchor`. Con `override` 0 manda el plano; con 1, los keyframes; intermedio, mezcla. Útil para un movimiento a mano que ningún tipo de plano cubre. Ver `03-studio.md`.
