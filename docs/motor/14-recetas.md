# 14 · Recetas

Patrones probados en Tentación y KIZAO, resueltos solo con prefabs, planos, cues, hojas y bindings (sin código nuevo). Cada receta indica qué piezas del motor combina y los valores reales de referencia.

Ver también: `05-camara-y-planos.md` · `07-mecanicas-sheets-y-formulas.md` · `09-personajes-y-animacion.md` · `10-look-y-postproceso.md`

---

## Índice rápido

| Receta | Combina |
| --- | --- |
| 1. Varios lugares en una pieza | `visible` + nieblas/looks por zona |
| 2. Transición de mundo en un solo plano | `track`/`path` + transición `live` |
| 3. Conducción arcade "mantener para girar" | hoja + `road` + `chase` con `lag` |
| 4. Persecución a pie | `character` con `path` + `leader` |
| 5. Golpes en el beat (bloquear a tiempo) | periodo fijo `R0 + k·P` + `heldFor` |
| 6. Machacar alternando para llenar una barra | `altRate` + `ui.bar` |
| 7. Cargar y soltar en el golpe final | `chord`/`held` + ventana de tiempo |
| 8. Esquivar obstáculos y marcar golpes | `street`/`debris` + `setbit` |
| 9. Minijuego arcade (breakout) | prefab `crt` + `bit/setbit` |
| 10. Plano secuencia | plano `path` |
| 11. Cámara lenta | `frame.timeScale` |
| 12. Efecto miniatura | fov cerrado + `aperture` |
| 13. Sueño / mundo del revés | `frame.fisheye` + `zoom` + `toRoll` + `frame.warp` |
| 14. Cards de título y créditos | `ui.cards` + `ui.card` |
| 15. Pulso musical sutil | `kick`/`downbeat` en luces |
| 16. Icono del HUD como pieza de juego | `ui.iconX/iconY` |
| 17. Elección narrativa | `ui.choice` + `chat` |
| 18. Golpe con impacto | `shake` + `flash` + `aberration` + `burst` |

---

## 1. Varios lugares en una pieza
Cada fase vive en su zona del mundo (Tentación: intro en x = −3000, Elusión en x = +3000, Provocación en z = +3000). Las bindings `entidad.visible` deciden qué se ve (`visible ← t >= 18 && t < 37.5`). El cielo siempre rodea a la cámara; pon **una niebla y un look por zona** con el mismo `visible` (manda el último visible de la lista).

## 2. Transición de mundo en un solo plano
Ejemplo Tentación 36,3–39,2 s (Elusión → Provocación, "a través del cielo"):
1. Plano `track` (`elusUp`, blend 0.7) desde el mar mira cómo la limusina despega hacia el cielo; la cámara se inclina hacia arriba.
2. A 37,5 s, cue `shot` con `transition: dissolve`, `fade: 1`, `live: true`: **las dos cámaras miran ~55° arriba**, así que se funde cielo con cielo; destello blanco suave (`frame.flash`) en 37,55.
3. El plano nuevo (`provTilt`) arranca en el mismo trozo de cielo (mismo fov 48 y roll −0.2), espera `hold` 0,2 s y baja hasta el personaje.

Reglas: encuadres parecidos a ambos lados; `live` para que nada se congele; las bindings del mundo saliente duran hasta el final de la transición; la mecánica nueva arranca en el corte. Variante con escala: un cochecito sobre una venda-carretera que se convierte en la carretera real (Tentación 89–97,4, mismo ancho, discontinuas, fase y velocidad).

## 3. Conducción arcade "mantener para girar"
- Hoja con `teach: "hold"` y las fórmulas de `07` (§7): `input`, `steer`, `yaw`, `spd`, `x`, `z`. Params típicos `maxYaw 0.5`, `follow 5`, `steerIn 6`, `steerOut 5`.
- Escena: `road` con `calmFrom`/`calmLength` (recta al principio) y la misma curva en la hoja: `roadX = amp * smoothstep(calm0, calm1, z) * sin(2*PI()*z/wave)`.
- Bindings: `car.x ← pursuit.x`, `car.z ← pursuit.z`, `car.heading ← pursuit.yaw / (2*PI())`, `frame.roll ← steer·0.07`, `frame.zoom ← 1 + 0.16·clamp((spd − 14)/10, 0, 1)` (smooth 4).
- Cámara: `chase` con `lag` (0,1–0,3 s) para que el coche se deslice en el encuadre.
- Autoplay: `left: "hx - x > 0.5"`, `right: "hx - x < -0.5"`.

## 4. Persecución a pie
Fugitivo `character` con `path` y `speed ← escape.runnerSpeed`; perseguidor con `leader` = fugitivo y `offset ← -escape.gap` (smooth 6). Los pies nunca patinan (carrera por distancia). Plano `follow` o `twoShot`. Al final: `shards` + `shatter = t − momento`.

## 5. Golpes en el beat: bloquear a tiempo
KIZAO `duel`: 7 embestidas cada 4 beats (`P` = 2,27 s desde `R0` = 123,48).
```
k       = clamp(floor((t - R0 + P/2) / P), 0, N - 1)
ph      = t - (R0 + k*P)
newHit  = ph >= 0 && ph < 0.5 && res < k
blocked = newHit ? held(0) && heldFor(0) < win : blocked
```
Aviso legible: el rival se aparta 0,85 s antes y embiste en 0,28 s; la cámara solo corta **después** de un golpe. Prompts opcionales con `ui.prompt` + `ui.promptK`. Autoplay `ph > -0.38 && ph < 0.12`.

## 6. Machacar alternando para llenar una barra
`push = clamp(push + (altRate(1)*mashK - drain)*dt, 0, 1)` con `mashK` 0.025 y `drain` 0.06; `ui.bar ← climax.push`. Con `teach: "alternate"`. ≈ 8 alternancias/s llenan en ~7 s; < 2,5 nunca.

## 7. Cargar y soltar en el golpe final
Mantener ambos botones carga (`charge` lleno en 2,5 s, se vacía al soltar); soltar con carga llena en ±0,22 s del golpe (192,39) da el salto perfecto. Barra compartida: `ui.bar` muestra `push` y luego `charge`. Fuego azul (`fire`) en el escape como feedback.

## 8. Esquivar obstáculos y marcar golpes
- `street` con `obstacles`, `obstacleStart`, `obstacleGap` (dos beats a la velocidad del coche), `obstacleOffset`; la hoja calcula el más cercano con la misma fórmula `side(i)`.
- Golpe: `knocked = hit ? setbit(knocked, i, 1) : knocked`; binding `street.knocked ← drive.knocked` (el último sale volando).
- En el aire: `debris` con la misma disposición; cada golpe cuesta distancia y da un pico de `aberration`.

## 9. Minijuego arcade (breakout en una tele)
Tentación `constriction` + prefab `crt`: la hoja integra la bola (`bx, by, vx, vy`), rebotes, ladrillos con `bit`/`setbit` (máscara `bricks`), la pala acelera mientras se mantiene la dirección (`held(lane)`, `accel`, `friction`) y una intrusa (`intruderX`) quita sitio. Bindings `tv.ballX ← constriction.bx`, `tv.bricks ← constriction.bricks`, `tv.tint ← …`. Desenlaces: `untouched` (secreto: no pulsar nunca), `free`, `trapped`. Autoplay: `bx - paddle > 0.05`.

## 10. Plano secuencia
Plano `path` con `keys` en ejes del objetivo (`t` desde el inicio del plano) y `lag` 0,12 (KIZAO `longTake`). Edítalo en el Studio con la tabla de waypoints; las transiciones a la entrada/salida pueden ser `live`.

## 11. Cámara lenta
Variable `slow` en la hoja (p. ej. cae a 0,22 entre 161 y 166 s) y `frame.timeScale ← climax.slow`. Se ralentiza lo que anima con su reloj (fuego, motas, ráfagas, clips de `character`); los acts y slots de `avatar` siguen la canción. Mueve tú más despacio lo que controla la hoja (`spd * slow`). La cámara puede seguir orbitando a velocidad normal.

## 12. Efecto miniatura
Plano alto y lejano, `fov` cerrado y `aperture` cerca de 1 con `focus` 0 sobre el objetivo. KIZAO `toyCity` (27,4–30,8 s): `chase` sobre el coche, `offset [-28, 40, -34]` → `toOffset [-22, 34, -20]` en 3,4 s, `fov` 28, `lag` 0.3, `aperture` 1.

## 13. Sueño / mundo del revés
`frame.fisheye` 1, `frame.zoom` ~1.7 y un plano con `toRoll` 3,14; look saturado. Entra con `frame.warp` subiendo antes de una transición `warp` + `live` y bájalo después. Variante montaña rusa: `frame.coil` + `frame.coilUp` + `frame.bend`.

## 14. Cards de título y créditos
`ui.cards` con `title` + `outline` (título) y cards `dark` con `lines` "Rol — Nombre" (créditos). `ui.card ← t >= 194.5 && t < 203.34 ? 0 : (t >= 203.34 && t < 209.3 ? 1 : -1)`. Debajo, el visualizer puede seguir mostrando la escena.

## 15. Pulso musical sutil
Una luz o brillo con base fija: `towerLight.intensity ← 110 * (0.8 + 0.3 * kick(6))`, `tower.glow ← 0.9 + 0.35 * downbeat(4)`. Nunca la cámara. Ver `08`.

## 16. El icono del HUD como pieza de juego
Tentación `risk`: el ◇ se arranca del HUD (`ui.iconX/iconY` de −1 a 0..1), barre arriba y abajo (onda triangular), izquierda lo fija, derecha empuja (`depth`) y la losa bajo él (`slabTower.chiselAt`, `chisel`) cede y se suelta (`carved` con `setbit`). Al acabar vuelve al HUD (−1). Ajusta el ritmo con un jugador simulado: un humano reacciona en 0,3–0,45 s.

## 17. Elección narrativa
Hoja con `choice` (−1 abierta, 0/1 elegida) → `ui.choice`; `ui.choiceStyle: "chat"` y `ui.choices` con los textos. Resultado: `outcome.provocation == "wave"`; burbujas en un prefab `chat` (`stoneChat.mN ← outcome.provocation == "wave" && t >= 49.2 ? 1 : 0`, una burbuja por desenlace: `wave`, `finger`, `silent`).

## 18. Golpe con impacto
En el instante `hitT` de la hoja: `frame.shake ← t - hitT < 0.6 ? 0.08 : 0.015`, `frame.flash` breve, `look.aberration` pico, `burst.time ← t - hitT`, `ui.quality ← t - hitT < 0.5 ? -1 : 1` (el HUD tiembla en gris) y una caída temporal de velocidad (`t - hitT < 0.7 ? 0.55 : 1`).
