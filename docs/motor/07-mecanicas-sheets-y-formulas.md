# 07 · Mecánicas: hojas, fórmulas, input, bindings y reglas

Las mecánicas se escriben como **hojas de fórmulas** (como una hoja de cálculo): constantes, variables y fórmulas que se ejecutan al pulsar, al soltar y en cada paso. Los **bindings** conectan cualquier valor con la escena (`destino ← fórmula`) y las **reglas** disparan secretos y avisos. Todo usa el mismo lenguaje de fórmulas, sin JavaScript.

Ver también: `06-tiempo-cues-y-capitulos.md` · `08-audio-y-sincronia.md` · `14-recetas.md` · `04-escena-y-prefabs.md`

---

## 1. Hojas (`piece.json → sheets`)

```json
{
  "id": "escape", "label": "Huida", "input": true, "teach": "alternate", "color": "#3ddc84",
  "params":   { "targetRate": 6, "startGap": 3, "maxGap": 10 },
  "vars":     { "gap": "startGap", "presses": 0, "caught": false },
  "onPress":  [ { "set": "presses", "expr": "presses + 1" } ],
  "onRelease": [],
  "update":   [ { "set": "gap", "expr": "min(maxGap, gap + (runnerSpeed - chaserSpeed) * dt)" } ],
  "outcomes": [ { "id": "caught", "when": "caught" } ],
  "default":  "escaped",
  "auto":     { "left": "floor(since * 8) % 2 == 0", "right": "floor(since * 8) % 2 == 1" }
}
```

| Campo | Qué es |
| --- | --- |
| `id`, `label`, `color` | Identificador (se usa en cues y fórmulas), nombre y color en el panel CUES. |
| `input` | `true` = la hoja recibe pulsaciones (`onPress` / `onRelease`) y activa los indicadores del HUD. `false` = comportamiento (solo `update`). |
| `teach` | Animación que enseña cómo pulsar al empezar: `alternate` · `single` · `together` · `hold` · `holdTap` · `breathe` (o vacío). |
| `params` | Constantes ajustables (números). |
| `vars` | Estado. Valor inicial = número/booleano, o **fórmula** evaluada al arrancar (puede leer params, otras vars ya inicializadas y otras hojas: `"x": "fly.lx"`). |
| `onPress` / `onRelease` | Fórmulas ejecutadas en cada pulsación / liberación (tienen `lane`: 0 izquierda, 1 derecha). |
| `update` | Fórmulas ejecutadas cada paso (1/60 s) mientras la hoja está activa. |
| `outcomes` | Al terminar (`mechanic.end`): el **primer** `when` verdadero gana… |
| `default` | …si ninguno se cumple, este. |
| `auto` | Autoplay: `left` / `right` = fórmulas que dicen cuándo el jugador fantasma **mantiene** cada botón (visualizer, `?sim=auto`). |

**Orden de ejecución.** Cada fórmula es `{ set, expr }`: calcula `expr` y la escribe en la variable `set` **inmediatamente**, así que las de abajo ven el valor nuevo. Se ejecutan de arriba abajo.

**Ciclo de vida.** `mechanic.start` → reinicia variables (y el historial de input si usa input; un botón que ya estaba mantenido sigue contando como mantenido desde ese instante) → `update` cada paso, `onPress`/`onRelease` en cada pulsación → `mechanic.end` → `outcome.<id>`. Varias hojas pueden estar activas a la vez.

**Variables disponibles dentro de una hoja** (en este orden de búsqueda): `t`, `dt`, `since` (s desde que empezó la hoja), `lane` (en onPress/onRelease) → variables de la hoja → params de la hoja → ámbito global (abajo).

## 2. Ámbito global (lo que cualquier fórmula puede leer)

| Nombre | Qué devuelve |
| --- | --- |
| `t`, `dt` | Segundo de canción y paso. |
| `shot` | Nombre del plano activo (texto). |
| `<hoja>.<var>` | Variable de otra hoja; si no existe, su param (`escape.gap`, `constriction.limoAfter`). Antes de que la hoja arranque: `undefined`. |
| `active.<hoja>` | `true` si la hoja está activa. |
| `outcome.<hoja>` | Desenlace (`"caught"`…) o `null` si no ha terminado. |
| `world.<var>` | Variable del mundo (`piece.world` + lo escrito por bindings `world.*`). |
| `secret.<id>` | `true` si el secreto se desbloqueó en este dispositivo. |
| `keys.k1` … `keys.k6` | Valores libres animados con keyframes de Theatre. |
| `event.<name>` | Segundo en que ocurrió el cue `event` con ese nombre. |
| `<entidad>.<prop>` | Prop actual de una entidad (`sky.dawn`, `car.z`). Si se enlaza más abajo en la lista, el valor del paso anterior. |
| `<entidad>.distance` / `.velocity` | Metros recorridos y velocidad de un personaje por su camino. |

## 3. El lenguaje de fórmulas (`engine/expr.js`)

Sintaxis:
- Números (`3`, `0.5`, `1e-3`), textos `"..."` o `'...'`, `true`, `false`, `null`.
- Nombres con puntos (`escape.gap`).
- Operadores (de menor a mayor precedencia): `c ? a : b` · `||` · `&&` · `== !=` · `< <= > >=` · `+ -` · `* / %` · `^` (potencia, asociativa a la derecha). Unarios `-x`, `!x`.
- `==` es igualdad estricta (`1 == true` es falso). `%` es el resto de JS (puede ser negativo): usa `mod()` para un módulo positivo. `-x ^ 2` se lee `(-x) ^ 2`.
- Solo se pueden llamar funciones de la lista. Se compila una vez a un árbol de cierres: seguro (sin `eval`) y rápido.
- Los errores se marcan con la posición (`unexpected ")" (at 14)`) y se listan en el Studio; una fórmula rota devuelve `NaN` y no se aplica.

### Funciones matemáticas (en todas partes)

| Función | Qué hace |
| --- | --- |
| `clamp(x, a = 0, b = 1)` | Limita x a [a, b]. |
| `lerp(a, b, k)` | Interpolación lineal. |
| `remap(x, a, b, c, d)` | Lleva x de [a, b] a [c, d]. |
| `min(…)`, `max(…)` | Mínimo / máximo de varios. |
| `abs`, `sign`, `floor`, `ceil`, `round`, `sqrt`, `exp`, `sin`, `cos` | Las de siempre. |
| `pow(x, y)` | Potencia. |
| `atan2(y, x)` | Ángulo. |
| `hypot(…)` | Longitud de un vector. |
| `PI()` | π (¡es una función!). |
| `fract(x)` | Parte fraccionaria. |
| `mod(x, m)` | Módulo siempre positivo. |
| `step(edge, x)` | 1 si x ≥ edge, si no 0. |
| `smoothstep(a, b, x)` | Rampa suave de 0 a 1 entre a y b. |
| `ease(k)` | Curva in-out cúbica de k ∈ [0, 1]. |
| `noise(x)` | Ruido suave pseudoaleatorio (−1..1). |
| `between(x, a, b)` | `a ≤ x < b`. |
| `bit(m, i)` | ¿Está encendido el bit i de la máscara m? |
| `setbit(m, i, on = 1)` | Máscara con el bit i encendido/apagado. |
| `bits(m)` | Cuántos bits encendidos. |

### Funciones de input (solo dentro de hojas con `input`)

| Función | Qué devuelve |
| --- | --- |
| `held(l)` | ¿Está mantenido el lado l (0 / 1)? |
| `heldFor(l)` | Segundos que lleva mantenido (0 si no). |
| `rate(w = 1)` | Pulsaciones por segundo en la ventana de w s. |
| `altRate(w = 1)` | Pulsaciones alternadas (cambio de lado) por segundo — "machacar L/R". |
| `alternation(w = 1.5)` | 0..1: proporción de pulsaciones que cambiaron de lado (1 = alternancia perfecta; 1 si hay < 2 pulsaciones). |
| `chord()` | Ambos mantenidos y pulsados con ≤ 0,09 s de diferencia. |
| `holdAndTap(w = 1)` | Lado mantenido mientras se toca el otro (0 / 1), o −1. |
| `idle()` | Segundos desde la última pulsación (Infinity si ninguna en 6 s de memoria). |

### Funciones musicales (en todas partes; necesitan `analysis.json`)

`beat(k)`, `downbeat(k)`, `every(n, k)`, `beatPhase()`, `barPhase()`, `beatIndex()`, `kick(k)`, `low()`, `mid()`, `high()`, `energy()`. Ver `08-audio-y-sincronia.md`.

> **Importante:** los **bindings y las reglas** solo pueden llamar a las funciones matemáticas y musicales. Las funciones de input existen únicamente dentro de las hojas: si un binding necesita saber si se mantiene un botón, calcúlalo en una variable de la hoja (`input = (held(0)?1:0) - (held(1)?1:0)`) y léela (`pursuit.input`).

## 4. Input

### Lanes (dos botones)

| Lane | Esquema `AD` (defecto) | Esquema `FJ` | Táctil / ratón | Mando |
| --- | --- | --- | --- | --- |
| 0 (izquierda) | A, ←, Num4, F | F, D, A, ←, Num4, Z | Mitad izquierda de la pantalla | LB, cruceta izq., X, LT (botones 4, 14, 2, 6) |
| 1 (derecha) | D, →, Num6, J | J, K, L, →, Num6, M | Mitad derecha | RB, cruceta der., B, RT (5, 15, 1, 7) |

- Una lane está "mantenida" mientras cualquiera de sus fuentes lo esté (teclas, dedos, botones).
- Cada pulsación lleva el `timeStamp` del evento y se convierte a tiempo de canción con compensación de latencia (`clock.input`), independiente del framerate.
- Perder el foco suelta todo. Los mandos se leen una vez por fotograma.
- Otras teclas: **Esc / P** pausa, **Espacio / Enter** empieza o reanuda; cualquier tecla de lane también empieza desde la pantalla de título.
- La página `/x/` reenvía las teclas al iframe si el foco se queda fuera.

### Vocabulario de dos botones (por qué existe la gramática)
El ludoclip habla con dos botones y **cómo** se pulsan tiene significado (Tentación: alternar = discordia, a la vez = atracción, pulsaciones conjuntas y regulares = respirar, mantener uno y tocar el otro = control). Elige el `teach` acorde.

## 5. Bindings (`piece.json → bindings`)

```json
{ "target": "sky.dawn", "expr": "t < 82 ? 0 : (active.escape ? pow(escape.progress, 1.4) : 0)", "smooth": 0.5 }
```

| Campo | Qué es |
| --- | --- |
| `target` | `entidad.prop`, `frame.*`, `ui.*` o `world.<var>`. |
| `expr` | Fórmula. |
| `smooth` | (opcional) velocidad de seguimiento en 1/s: el valor persigue el resultado (`v += (nuevo − v) · min(1, dt · smooth)`). Sin él, instantáneo. |
| `enabled` | (opcional) `false` lo desactiva. |

Reglas:
- Se evalúan cada paso, **en orden de lista**, después de las hojas.
- Antes de evaluarlos, `frame.*`, `ui.*` y las props vuelven a reposo: lo que no se enlaza, vuelve a su valor de reposo.
- Un resultado `undefined`, `null` o no finito (`NaN`) se ignora: la prop conserva su reposo (p. ej. al leer una variable de una hoja que aún no ha empezado).
- Un destino que el prefab no declara se ignora en silencio (revisa el nombre si "no pasa nada").

Destinos `frame.*`: ver `05-camara-y-planos.md`. Destinos `ui.*`: ver `11-interfaz-hud-y-menus.md`.

## 6. Reglas (`piece.json → rules`)

```json
{ "when": "outcome.escape == \"secret\"", "unlock": "mortar", "toast": { "es": "Secreto · Mortero", "en": "Secret · Mortar" } }
{ "when": "t > 84.4 && t < 86.4", "toast": { "es": "DREAM DETECTED", "en": "DREAM DETECTED" } }
```

- Cuando `when` pasa a verdadero, se dispara **una vez por partida**: desbloquea `unlock` (si es nuevo, muestra `toast`) o solo muestra `toast`.
- Solo en juego real: no en el Studio, ni en el visualizer, ni mientras se simula un salto (la condición no se consume, así que se dispara al reanudar si sigue siendo verdadera).
- Los secretos se guardan en `localStorage` (`ba.secrets.<slug>`) y se listan en `ui.secrets`.

## 7. Ejemplos reales

### Conducción "mantener para girar" (Tentación `pursuit`, KIZAO `drive`…)

```
input = (held(0) ? 1 : 0) - (held(1) ? 1 : 0)
steer = steer + (input - steer) * min(1, (input != 0 ? steerIn : steerOut) * dt)
yaw   = yaw + (steer * maxYaw - yaw) * min(1, follow * dt)
spd   = spd + ((t - hitT < 0.7 ? 0.55 : 1) * speed * (1 - 0.12 * abs(steer)) - spd) * min(1, accel * dt)
x     = clamp(x + sin(yaw) * spd * dt, -wall, wall)
z     = z + cos(yaw) * spd * dt
roadX = amp * smoothstep(calm0, calm1, z) * sin(2 * PI() * z / wave)
```
Params: `maxYaw 0.5`, `follow 5`, `steerIn 6`, `steerOut 5`, `accel 1.6`. `onPress` vacío; `teach: "hold"`. Autoplay: `left: "hx - x > 0.5"`, `right: "hx - x < -0.5"` (perseguir el objetivo).

### Huida "alternar para correr" (Tentación `escape`)

```
rawEffort   = min(1.15, altRate(0.8) / targetRate) * (0.4 + 0.6 * alternation(1.2))
runnerSpeed = caught ? max(0, runnerSpeed - 12 * dt) : runnerSpeed + (target - runnerSpeed) * min(1, dt * 4)
gap         = caught ? catchDistance : min(maxGap, gap + (runnerSpeed - lerp(runnerIdle, chaserSpeed, min(1, since / chaserRamp))) * dt)
caughtAt    = caughtAt < 0 && gap <= catchDistance ? since : caughtAt
```
Desenlaces: `secret` (atrapada sin pulsar nada en los primeros 3 s) → `caught` → por defecto `escaped`.

### Bloquear en el tiempo (KIZAO `duel`)

```
k       = clamp(floor((t - R0 + P / 2) / P), 0, N - 1)     embestida k, cada P = 2.27 s desde R0
ph      = t - (R0 + k * P)                                  fase respecto al impacto
newHit  = ph >= 0 && ph < 0.5 && res < k                    el impacto acaba de llegar
blocked = newHit ? held(0) && heldFor(0) < win : blocked     pulsado hace menos de win = 0.5 s
blocks  = newHit && blocked ? blocks + 1 : blocks
```
Autoplay: `left: "ph > -0.38 && ph < 0.12"`.

### Machacar alternando para llenar una barra (KIZAO `climax`)
`push = t >= A1 && t < A2 && !won ? clamp(push + (altRate(1) * mashK - drain) * dt, 0, 1) : push` (con `mashK` 0.025 y `drain` 0.06) y binding `ui.bar ← active.climax && t >= climax.A1 && t < climax.A2 ? climax.push : -1` (≈ 8 alternancias/s la llenan en ~7 s; menos de ~2,5 nunca).

### Objetos golpeables con máscara de bits
`knocked = hit ? setbit(knocked, i, 1) : knocked` y binding `street.knocked ← drive.knocked`. Obstáculo más cercano con las fórmulas de `street` (`04b`).

### Bindings típicos
```
martyr.speed        ← active.escape ? escape.runnerSpeed : 0
executioner.offset  ← -(active.escape ? escape.gap : 2.6)          smooth 6
towerLight.intensity← 110 * (0.8 + 0.3 * kick(6))
sea.dawn            ← sky.dawn
frame.zoom          ← active.pursuit ? 1 + 0.16 * clamp((pursuit.spd - 14) / 10, 0, 1) : 1      smooth 4
frame.aspect        ← … lerp(1.33, 2.2, pow(escape.progress, 0.8))   (el formato se abre al escapar)   smooth 2.2
ui.intensity        ← active.pursuit ? abs(pursuit.steer) : (active.escape ? escape.effort : 0)   smooth 8
ui.quality          ← active.pursuit && t - pursuit.hitT < 0.5 ? -1 : 1
ui.bar              ← t >= 93.6 && t < 108.3 ? pursuit.health : -1
```
