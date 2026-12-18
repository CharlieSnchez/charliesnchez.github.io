# 08 · Audio y sincronía

La canción es el reloj de todo. El motor la reproduce con precisión de muestra, mide el tiempo "tal como se oye" y, a partir de un análisis guardado en `analysis.json`, ofrece funciones musicales (`beat()`, `kick()`, `low()`…) para que la escena respire con la música sin animar nada a mano.

Ver también: `01-vision-general.md` · `07-mecanicas-sheets-y-formulas.md` · `06-tiempo-cues-y-capitulos.md`

---

## 1. Reproducción y reloj

| Pieza | Qué hace |
| --- | --- |
| `loadSong(ctx, urls)` | Descarga y decodifica la canción (prueba varias URLs en orden). |
| `SongPlayer.play(clock, from, lead = 0.25)` | Empieza en el segundo `from` dentro de `lead` s y alinea el reloj para que "tiempo de canción" = posición en la canción. |
| `AudioClock.at(perfNow)` | Tiempo de canción tal como se oye en un instante `performance.now()`: usa `getOutputTimestamp()` para compensar la latencia de salida (o `outputLatency`/`baseLatency`). |
| `AudioClock.now()` | Versión monótona para renderizar (nunca retrocede). |
| `AudioClock.input(ts)` | Tiempo de canción de una pulsación, con la calibración `offsetMs` (positivo = las pulsaciones cuentan antes). |

- El `AudioContext` se crea con `latencyHint: 'interactive'`; el audio arranca tras un toque/clic (lo exige iOS). En iOS se marca la sesión de audio como `playback`.
- El volumen lo elige el visitante (pantalla *poster*) y se guarda en `localStorage` (`ba.volume`).
- En visualizer mudo (`&muted`) no hay audio: un reloj de pared sustituye al de audio; un clic activa el sonido en ese mismo instante.

## 2. Análisis de la canción (`analysis.json`)

Se genera en el navegador: *Studio → Project → Rhythm → Analyze song* (≈ 1 s para una canción de 3–4 min). Formato:

| Campo | Qué es |
| --- | --- |
| `version` | 2 |
| `rate` | 100 (fotogramas de envolvente por segundo) |
| `duration` | s |
| `grid` | `tracked` (beats detectados uno a uno; siguen cambios de tempo) · `grid` (BPM fijo + primer beat) |
| `bpm` | Mediana de los intervalos entre beats. |
| `offset` | Primer beat (s) — usado en modo `grid`. |
| `beatsPerBar` | 4 |
| `downbeat` | Qué beat (0–3…) empieza el compás. |
| `nudge` | Desplazamiento global (s). |
| `beats` | Lista de beats (s). |
| `bands` | Envolventes `low` (< 160 Hz), `mid` (160 Hz–3 kHz), `high` (> 3 kHz), 0..1, en base64. |
| `onsets` | "Bombos": golpes de graves claros, fuertes y sobre (o muy cerca de) un beat. Los sonidos sutiles no cuentan. |

Cómo funciona (resumen): flujo espectral de graves + resto → tempo local por autocorrelación en ventanas de 8 s → camino más suave entre candidatos (los temas cambian de tempo entre secciones) → seguimiento de beats por programación dinámica → compás por el beat con más ataque grave → bombos = picos de flujo de graves > media + 2,6σ, graves ≥ 0.45, a ≤ 70 ms de un beat y separados ≥ 0,25 s.

### Corregir el análisis al oído
1. Activa *Click on beats* y reproduce.
2. Si el clic va adelantado/retrasado: *Nudge (ms)*.
3. Si el compás empieza en otro beat: *Bar starts on beat*.
4. Si el tempo detectado baila: pasa a *grid* y fija *BPM* y *First beat*.
Cada cambio se guarda al momento en `analysis.json` (`studio.setRhythm(patch)`).

## 3. Funciones musicales en fórmulas

Disponibles en hojas, bindings y reglas. Se evalúan en el tiempo de canción actual.

| Función | Devuelve |
| --- | --- |
| `beat(k = 6)` | Pulso 1 → 0 en cada beat (`exp(−fase · k)`; k mayor = más seco). |
| `downbeat(k = 6)` | El mismo pulso solo en el primer beat del compás. |
| `every(n = 2, k = 6)` | Pulso cada n beats. |
| `beatPhase()` | 0..1 dentro del beat. |
| `barPhase()` | 0..1 dentro del compás. |
| `beatIndex()` | Número de beat (desplazado por `downbeat`). |
| `kick(k = 8)` | Pulso 1 → 0 desde el último bombo real (la batería, no la rejilla). |
| `low()`, `mid()`, `high()` | Volumen suavizado por banda, 0..1. |
| `energy()` | Media de las tres bandas. |

Sin `analysis.json`, todas devuelven 0 (salvo índices/fases de la rejilla a 120 BPM).

## 4. Cómo sincronizar con sutileza (regla de oro)

- **Pocos elementos, poca amplitud.** Una luz, un brillo, una línea de la carretera; no toda la escena.
- **Nunca muevas la cámara con la música**: la cámara tiene sus propios movimientos; los pulsos van en luces, brillos y materiales.
- Usa `kick()` para golpes de batería reales y `downbeat()` para marcar compases; `beat()` en todo cansa.
- Mezcla siempre con una base: `valor_base · (0.8 + 0.3 · kick(6))`.

Ejemplos reales:

```
towerLight.intensity ← 110 * (0.8 + 0.3 * kick(6))            luz roja de la torre (Tentación)
tower.glow           ← 0.9 + 0.35 * downbeat(4)                 ventanas en cada compás (Tentación)
pursRoad.glow        ← 1 + 0.12 * kick(6)                       pintura de la carretera (Tentación)
terrain.veinGlow     ← 0.15 + 1.5 * downbeat(2.2)               vetas del terreno (Tentación)
neon0.glow           ← 1.4 + 1.2 * kick(4)                      cintas de neón del sueño (KIZAO)
```

## 5. Sincronizar la jugabilidad con el beat

- **Cues en el beat**: retemporiza con el clic activado (snap 0,1 s; Shift para libre).
- **Eventos de juego en el tempo**: KIZAO calcula embestidas y cohetes con un periodo fijo (`R0 + k·P`, `P = 2.27 s` = 4 beats a 105,3 BPM) en lugar de leer `beat()`, para que sean deterministas y se puedan anticipar con avisos (`ui.prompt`).
- **Distancias en beats**: obstáculos de `street` separados 25,1 m = dos beats a la velocidad del coche.
- **Autoplay en el beat**: `auto.left = "beatPhase() < 0.08"`.
- **Cuenta atrás**: la pausa cuenta 3·2·1 al tempo de `analysis.bpm`.
