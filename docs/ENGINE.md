# Ludo + Ludo Studio

**Ludo** es el nombre de nuestro motor (`engine/`) y **Ludo Studio** el de su editor sin código (`studio/`). Antes se llamaban "Beast Runtime" y "BEAST STUDIO"; usa siempre los nombres nuevos.

Objetivo: que el equipo diseñe, ajuste y publique experiencias **sin depender de nadie externo** (ni de Claude).
Todo son estándares web y archivos legibles en el repo: no hay build de JavaScript ni servicios de pago.

```
engine/clock.js     AudioClock: el audio es el reloj maestro (compensa latencia de salida y de input)
engine/input.js     bindLanes: teclado, táctil/ratón por zonas y mandos → "carriles" con timestamp preciso
engine/judge.js     Judge: Perfect/Great/Good/Miss, puntuación, combo, rango y calibración de latencia
engine/director.js  Director: timeline tipo Sequencer (Theatre.js) — modo juego y modo Studio
engine/chart.js     Formato chart.json (notas en beats) y carga
engine/beatmap-editor.js  Panel de notas del Studio (piano-roll, snap, grabación en directo)
engine/offline.js   Render del audio a buffer (para el Studio) y exportación a WAV
engine/perf.js      "Carga máxima": presupuesto por tier, medidor en vivo y resolución adaptativa
```

Para ludoclips narrativos usa el **Studio** (sección "Ludo Studio"). Ludoclip Nº0 (`experiences/ludoclip-00/`) es el ejemplo de juego de ritmo, aún en código.

## Studio (el "Sequencer")

1. `python tools/serve.py` y abre `http://localhost:8791/experiences/ludoclip-00/index.html?studio`
2. Haz clic una vez para activar el audio. **Espacio** reproduce; arrastra el cabezal para hacer scrub con música.
3. En el panel izquierdo selecciona **Camera** o **FX**. Clic derecho en una propiedad → *Sequence* para animarla;
   añade keyframes en la línea de tiempo (curvas editables, como en Unreal/After Effects).
4. **Save timeline** escribe `experiences/<slug>/timeline.json` en el repo (fuera de localhost, lo descarga).
5. Commit + push. Los visitantes cargan solo el núcleo (~100 KB); el editor (~2,6 MB) solo existe en `?studio`.

Propiedades de Ludoclip Nº0:

| Objeto | Propiedad | Qué hace |
| --- | --- | --- |
| Camera | `override` | 0 = cámara procedural (la de siempre) · 1 = cámara de keyframes. Mezcla gradual entre ambas. |
| Camera | `position`, `target`, `roll`, `fov` | Plano manual (solo actúa con `override` > 0). |
| FX | `flash` | Destello blanco adicional (0–1). |
| FX | `tint` | Tinte del fondo (alpha = cantidad). |
| FX | `tunnelSpeed` | Velocidad del túnel (1 = un marco por beat). |
| FX | `beatPulse` | Intensidad del pulso en cada beat. |
| FX | `shake` | Temblor de cámara. |

Para que una experiencia nueva sea editable: declara sus objetos con `director.object(nombre, props)` y lee
`obj.value` cada frame. El diseñador decide el *cómo*; el código solo declara *qué* es animable.

Otros modos: `?debug` (tiempos + medidor de carga), `?debug&bot` (autoplay perfecto para revisar coreografía).

## Beatmap (pistas de notas)

En `?studio`, el panel **BEATMAP** (abajo) muestra los carriles sobre la forma de onda, con la rejilla de
compases/beats y el mismo cabezal que el sequencer.

| Acción | Cómo |
| --- | --- |
| Añadir nota | clic en el carril (se ajusta al *snap*) |
| Mover | arrastrar (tiempo y carril) |
| Borrar | clic derecho (o Alt + clic) |
| Moverse por la canción | rueda del ratón, o arrastrar en la regla de arriba |
| Zoom | Ctrl/⌘ + rueda, o el slider |
| Deshacer | Ctrl/⌘ + Z |
| **Grabar en directo** | activa **● Rec**, dale a **▶ Play** y toca **F / J** al ritmo: cada toque se cuantiza al *snap* |
| Guardar | **Save chart** → `experiences/<slug>/chart.json` (el punto rojo indica cambios sin guardar) |

Snap: 1 beat, 1/2, 1/4, 1/3 (tresillo) o 1/8. Al grabar se descuenta el *input offset* de ⚙, así que calibra
primero si usas auriculares Bluetooth.

`chart.json` guarda las notas **en beats** (`{ "b": 16, "lane": 0 }`) junto al `bpm` y un `offset` en segundos
(del inicio del audio al beat 0): si se ajusta el tempo, las notas siguen cayendo en su sitio. Si una experiencia
no tiene `chart.json`, usa el chart generado en código como semilla.

## Carga máxima (presupuesto de rendimiento)

Cada experiencia declara su dispositivo objetivo en `experiences/catalog.json`:

```json
"budget": { "tier": "mid", "maxMB": 3 }
```

| Tier | Referencia | Draw calls | Triángulos | Texturas | Frame | Peso |
| --- | --- | --- | --- | --- | --- | --- |
| `low` | Android de entrada, 4 GB | 60 | 80k | 12 | 33 ms (30 fps) | 5 MB |
| `mid` | Gama media de hace ~3 años | 150 | 300k | 32 | 16,7 ms (60 fps) | 12 MB |
| `high` | Flagship reciente / portátil | 400 | 1,5M | 64 | 16,7 ms | 25 MB |

Cualquier campo se puede sobrescribir (`"drawCalls": 100`). Tres capas:

1. **Build** (`tools/build.py`): bloquea el deploy si la experiencia pesa más que su `maxMB`.
2. **Medidor** (`?debug` / `?studio`): uso en vivo frente al presupuesto, en verde/ámbar/rojo, y la carga global.
3. **Runtime**: si el frame p90 supera el presupuesto ~1,5 s, baja la resolución por pasos; la recupera cuando hay margen.

Las cifras de los tiers son un punto de partida: **calibradlas midiendo en móviles reales** (un banco pequeño de
dispositivos o BrowserStack) y ajustad `TIERS` en `engine/perf.js` y `TIER_MAX_MB` en `tools/build.py`.

## Ludo Studio: ludoclips sin código

Un ludoclip **no es un juego de ritmo** (TFG *Devising the ludoclip*): encadena mecánicas cuyas reglas cambian con
la canción, y el input transforma la puesta en escena. Todo eso se construye en el **Studio**, sin programar:

```
python tools/serve.py   →   http://localhost:8791/studio/
```

Pieza de referencia hecha **solo con el Studio**: `experiences/tentacion-escape/` (fase Huida de *Tentación*).
Su página es el reproductor genérico (5 líneas, igual para todas); la pieza son tres archivos de datos:

| Archivo | Qué guarda | Dónde se edita |
| --- | --- | --- |
| `piece.json` | canción, input, escena, planos, hojas de lógica, bindings, reglas, simulaciones, interfaz | Pestañas del Studio |
| `cues.json` | cuándo pasa cada cosa (rundown) | Panel CUES (abajo) |
| `timeline.json` | keyframes de cámara y "keys" libres | Botón **Keyframes** (Theatre) |

### Pestañas

- **Project** — canción (subir o elegir el archivo; queda fuera de git), tramo de la canción (*from/to*), botones
  (A/D o F/J), tier de dispositivo, ancla de la cámara de keyframes y **presets de simulación** (jugadores simulados
  para previsualizar cada rama: alternar a N pulsaciones/s, una tecla, ambas, nada).
- **Scene** — entidades de la biblioteca (cielo, mar, niebla, torre escalonada, pasarela, camino, personaje,
  luces…). Cada una tiene **parámetros** (inspector) y **propiedades conectables** (p. ej. `sky.dawn`,
  `martyr.speed`, `executioner.offset`, `martyr.turn`), con su valor en vivo.
- **Shots** — tipos de plano con parámetros: `static` (grúa con animación), `follow` (seguir a un personaje, con
  offsets animables), `track` (cámara en un punto fijo que gira para no perder a su objetivo), `twoShot` (plano lateral que encuadra a dos según su distancia), `dollyTo` (acercarse desde el
  plano anterior a la cabeza/pecho de un personaje, con roll). Los cues eligen qué plano está activo.
- **Sheets** — las **mecánicas como hojas de fórmulas**: parámetros (constantes ajustables), variables (valor
  inicial o fórmula), fórmulas *On press* / *On release* / *Every frame* (de arriba abajo) y **desenlaces** (el
  primero que se cumpla al terminar; si no, el de "Otherwise"). Valores en vivo al mover el cabezal.
- **Bindings** — `destino ← fórmula` cada frame: así el input transforma la escena (velocidad, amanecer, aspect
  ratio, exposición, temblor, fundidos…). *Smooth* suaviza el cambio.
- **Rules** — cuando una condición se cumple (una vez): desbloquear un secreto y/o mostrar un aviso.
- **UI** — pantalla de inicio, icono de fase (o SVG propio), colores, tarjeta final con texto por desenlace,
  "jugar desde" y la lista de secretos.

### Fórmulas

Como en una hoja de cálculo: números, `"texto"`, `true/false`, `+ - * / % ^`, `== != < <= > >=`, `&& || !`,
`cond ? a : b`. Funciones: `clamp lerp remap min max abs pow sqrt exp sin cos floor round step smoothstep ease
between noise`. Input (en hojas con *Uses input*): `altRate(w)` alternancias/s, `rate(w)` pulsaciones/s,
`alternation(w)` 0..1, `held(lado)`, `heldFor(lado)`, `chord()`, `holdAndTap(w)`, `idle()`; `lane` en *On press*.
Contexto: `t` (segundo de la canción), `dt`, `since` (desde que empezó la hoja), `escape.gap` (variables de otras
hojas), `active.escape`, `outcome.escape`, `martyr.distance`, `sky.dawn` (propiedades), `world.x`, `keys.k1`
(keyframes libres), `secret.mortar`. Los errores se marcan al escribir.

**Sinestesia (ritmo).** *Project → Rhythm → Analyze song* guarda `analysis.json`: los beats (seguidos uno a uno,
así que siguen los cambios de tempo entre secciones), los golpes de bombo y la energía de graves/medios/agudos.
Funciones: `beat(k)` pulso 1→0 en cada beat, `downbeat(k)` solo en el primero del compás, `every(n, k)`,
`beatPhase()`, `barPhase()`, `beatIndex()`, `kick(k)` pulso en cada golpe real, `low() mid() high() energy()`.
Si el beat no cuadra al oído: *Click on beats* + Play, y corregir con *Nudge (ms)*, *Bar starts on beat* o pasar a
*grid* (BPM fijo + primer beat). `kick()` solo cuenta bombos claros (graves fuertes y sobre un beat): los sonidos
sutiles no disparan nada. Regla de oro: pocos elementos, poca amplitud, y nunca mover la cámara con la música
(la cámara tiene sus propios movimientos). Ejemplos: `towerLight.intensity = 900 * (0.8 + 0.3 * kick(6))`,
`tower.glow = 0.9 + 0.35 * downbeat(4)`.

**Respuesta del HUD.** Las flechas golpean y brillan en cada pulsación; `ui.intensity` (0..1) las hace crecer y
llena el anillo del icono; `ui.quality < 0` marca una pulsación como mala (tiemblan, sin brillo); `ui.pulse` late
el icono. Otros: `ui.bar` (barra de vida/progreso, -1 oculta), `ui.choice` + textos en *UI → Message choice*,
`ui.caption`, `frame.flash`, `frame.zoom`.

**Capítulos.** *UI → Chapters*: la línea de tiempo del reproductor se divide en esas partes (como los capítulos de
YouTube); al pulsar una, la pieza salta ahí (también desde la pantalla de inicio).

**Props genéricos.** *Shape* (caja, esfera, cilindro, cono, toro, plano) y *Block grid* (ladrillos/ventanas que
desaparecen con `fill`), con `x y z rotY scale scaleY glow` enlazables y *attach* para seguir a un personaje.
Toda entidad tiene `visible`; los personajes tienen `lateral` y `lift`. *New piece → Copy of…* duplica una pieza.

### Cues

`shot` (con `blend` para panear), `mechanic.start`/`mechanic.end` (o `sheet.start`/`sheet.end`) con `id` de la hoja,
`event` (con `name`, disponible como `event.name`), `end`. En el panel: arrastrar para retemporizar, clic para
editar, **+ Cue at playhead**, Supr para borrar.

### Probar

Mover el cabezal reconstruye el estado simulando desde el inicio (el "saltar a cualquier frame" del TFG) con el
preset de **Simulate** elegido. *Open player* abre la pieza real; `?from=82` empieza ahí; `?sim=caught` juega con un
preset; `?debug` muestra el medidor. **Save all** guarda los tres archivos (Ctrl/⌘+S).

### Qué sigue siendo código (motor, no diseño)

Añadir un **tipo** nuevo a la biblioteca: un prefab (`engine/prefabs.js`), un tipo de plano (`engine/shots.js`) o
una función de fórmula (`engine/expr.js`). Usarlos, combinarlos y ajustarlos es trabajo de diseño en el Studio.
Ludoclip Nº0 (juego de ritmo) sigue siendo código de la etapa anterior.

## Siguientes pasos naturales

- Importar marcadores/MIDI desde el DAW a `chart.json`.
- Tipos de nota extra (notas largas/hold, dobles explícitas) y más de dos carriles.
- Grabación del highlight de la partida (MediaRecorder) para compartir en redes.
- Plantilla `experiences/_template/` para arrancar experiencias nuevas en minutos.

## Visualizer (la pieza se juega sola)

Cada hoja con input tiene **Autoplay**: dos fórmulas, *Hold left when* / *Hold right when* (verdadero = botón
pulsado). Un "jugador fantasma" las sigue: alternar = `floor(since * 8) % 2 == 0` / `== 1`, pulsar en el beat =
`beatPhase() < 0.08`, perseguir algo = `bx - paddle > 0.05`… Se prueba en el Studio con *Simulate → autoplay*.

`/experiences/<slug>/?visualizer` reproduce sola la pieza en bucle (un clic activa el sonido); `&muted` la deja en
silencio y sin clic. El tramo se elige en *UI → Visualizer* (empieza en / bucle en). No desbloquea secretos.

En el Archive, las fichas con `"preview": "visualizer"` en `catalog.json` muestran la pieza en vivo al pasar el
ratón (una sola a la vez; se destruye al salir). En móvil, sin hover, se ve la portada.

**Previews sin corte.** La portada es el primer fotograma del visualizer, y la preview arranca desde él: con
`&hold` la pieza se queda quieta en ese fotograma y avisa a la página (`postMessage {bx:'preview', ev:'ready'}`);
la página la muestra al instante encima de la portada (son idénticas) y le dice `play`. Al salir, funde de vuelta a
la portada. En el Studio, *UI → Visualizer → Capture cover (first frame)* guarda ese fotograma (con viñeta y fundido,
tal como se ve) en `experiences/<slug>/cover.jpg`; apunta `cover.image` del catálogo ahí. Vuelve a capturarla si
cambias el inicio o la escena inicial. En modo preview no se ve ninguna interfaz del juego (ni el grano).
Con vídeo (`cover.video`) es igual: `cover.image` debe ser su primer fotograma
(`ffmpeg -i videos/x.mp4 -frames:v 1 -vf "scale=in_color_matrix=bt709:out_color_matrix=bt601:out_range=pc" -q:v 2 experiences/x/cover.jpg`:
sin la matriz bt709 los colores no casan con los del navegador); al salir, el vídeo vuelve al inicio.

**Bucle grabado (`cover.loop`), lo recomendado para piezas pesadas.** La pieza en vivo descarga todo (KIZAO: ~21 MB,
avatares y canción incluidos) y, al ir en un iframe del mismo origen, congela la página mientras carga (bloqueos de
~2 s medidos en la home). Con `cover.loop` + `cover.poster` en el catálogo, el banner de la home y las fichas del
Archive reproducen ese vídeo (1–2 MB) en lugar de la pieza. Se graba sin código desde `tools/loop.html` (con
`python tools/serve.py` y ffmpeg): eliges la pieza, segundos y tamaño, y pulsas *Record*. Graba fotograma a fotograma
desde `ui.visualizer.from` con un reloj fijo (sin saltos aunque la máquina vaya lenta), codifica `loop.mp4` (H.264,
bt709) y `loop.jpg` (su primer fotograma) en `experiences/<slug>/` y apunta el catálogo a ellos. Vuelve a grabarlo si
cambia el inicio de la pieza.

**Pantalla de carga.** Cada pieza carga primero `engine/boot.js` (lo pone la plantilla de página del Studio): un
spinner con barra de progreso y «Cargando» / «Loading» según el idioma del navegador, desde el primer byte. El motor
avanza la barra (piece.json → modelos uno a uno → canción → compilar shaders) y la quita en el primer fotograma
dibujado. Si tarda más de 9 s avisa de que sigue cargando; si el motor falla, lo dice. Dentro del teatro de la web
la página padre recibe esos pasos (`{bx:'piece', ev:'loading'|'progress'|'shown'|'error'}`) y mantiene la portada con
su spinner y barra hasta `shown` (antes la quitaba al cargar el HTML: KIZAO quedaba ~11 s en negro). En previews
(`?visualizer`) no se muestra.

## Portar un prototipo fielmente (Tentación, parte 1)

Todo lo nuevo se configura en el Studio; la pieza se montó con esas mismas herramientas.

- **Varios lugares en una pieza**: cada fase vive en su zona del mundo (Intro x=−3000, Elusión x=+3000, Provocación z=+3000) y las bindings `entidad.visible` deciden qué se ve. El cielo siempre rodea a la cámara; con varias nieblas, la visible es la de la escena.
- **Valores de reposo** (Scene → propiedades): cada propiedad enlazable tiene un valor fijo editable (p. ej. la pose de una escultura) sin necesidad de binding.
- **Poses del personaje**: `armL/armR` (−1 móvil · 0 reposo · 1 arriba), `legL/legR`, `bend`, `lean` (inclinación lateral), `x/z`, `scale`; sin `path` se coloca con `position` + `facing`.
- **Nuevos prefabs**: `vehicle` (limusina/coche luminoso con estelas de luz; consejo para girar en círculo en su comentario), `scatter` (lápidas, rocas, escombros, pilares, dunas). `spotLight` admite sombras (siluetas en el telón). `sea` tiene `position` y `sharpness` (terreno negro brillante). `steppedTower` puede emerger (`y`).
- **Fórmulas**: `atan2`, `fract`, `mod`. Ojo: `PI()` es una función.
- **Planos**: `toRoll` en static/follow (transiciones con giro de cámara).
- **UI**: `hud: "trio"` (◇ icono ◇ arriba, el rombo se rellena mientras se pulsa; el icono es el del capítulo actual), `choiceStyle: "chat"` (burbujas con ✓✓), `start.layout: "poster"` (pantalla de título del original: coleccionables, marca, volumen, crédito; clic para empezar), `end.returnToMenu`.
- **Idiomas**: cualquier texto puede ser `{ "es": "…", "en": "…" }`; manda el idioma del navegador del visitante (si no, inglés). En la pestaña UI se elige qué idioma se está editando.

### Parte 2 (Anhelo + Huida)

- **`pagoda`**: torre de plantas con aleros y habitaciones con persianas. `litMask` / `burstMask` (bit 0 = planta baja) encienden o revientan plantas; `active` + `charge` calientan la planta en curso; su *anchor* es la planta en foco, así un plano `follow` sube la torre al ritmo del jugador.
- **Bits en fórmulas**: `mask + pow(2, n)` enciende la planta `n`.
- **`causeway.glowColor`** (la calzada se enciende en otro color) y **`sea.veins`** (anchura de las grietas rojas).
- Las bindings ya no escriben `undefined` (p. ej. leer una variable de una hoja que aún no ha empezado): se ignora y la propiedad conserva su valor.
- Ojo con `sea`: su shader escribe color lineal, así que los colores se ven más oscuros que el hex elegido; usa tonos más claros.

### Parte 3 (Caída + Persecución + Constricción)

- **Plano `chase`**: como `follow`, pero el offset va en los ejes del objetivo (x = a su izquierda, y = arriba, z = delante): gira con el coche. `SceneKit.yaw(id)` dice hacia dónde mira una entidad.
- **Nuevos prefabs**:
  - `road`: cinta luminosa por la curva `x = amplitude · sin(2π · z / wavelength)`; usa la misma fórmula en la hoja para saber dónde está la carretera. `reveal` la dibuja poco a poco.
  - `trail`: estela que sigue a otra entidad (el corazón).
  - `burst`: piezas que salen despedidas (`shard`, `star`, `panel`, `paper`); `time` = segundos desde la explosión (≤ 0 oculta), sin estado, así que saltar en el tiempo funciona.
  - `crt`: tele antigua con pantalla de arcade (breakout). La hoja manda el estado (`ballX/ballY`, `paddleX/paddleW`, `bricks` como máscara de bits, `heart`, `intruderX` = la limusina que empuja desde la derecha) y `tint` pasa de la paleta ámbar a la roja.
- **Cambios en prefabs**: `character` con `roughness`/`metalness` (estatuas negras brillantes) y `shards` + prop `shatter` (se rompe en pedazos); `primitive` con forma `heart` y prop `hue` (corazón multicolor); `scatter` con formas `tv` y `paper`, `lane` (deja libre una franja, p. ej. la carretera) y `facing: lane` (las pantallas miran a la carretera); `vehicle.trailWidth`; `sea` se ve también desde abajo (un mar como techo).
- **Fórmulas**: `hypot`, y máscaras de bits `bit(m, i)`, `setbit(m, i, on)`, `bits(m)` (ladrillos en pie, estatuas rotas…).
- **UI**: `barStyle: "life"` (la barra como línea de vida arriba a la izquierda con un rombo) y `barArt: { icon, color }` + binding `ui.barArt` (dibujos —serpientes— en las franjas negras del formato). Icono nuevo `snake`.
- **Arreglos del motor**: leer desde fuera un *param* de una hoja que está corriendo (`constriction.limoAfter`) devolvía vacío; ahora cae en los params. Una binding con `smooth` que recibía un valor no numérico (NaN) se quedaba rota para siempre (le pasaba al formato de la Huida desde 1:16); ahora los valores vacíos o NaN se ignoran.
- **Persecución, como se ha montado (hoja `pursuit`)**: cada pulsación gira el volante un poco hacia ese lado y se endereza solo (ahora muy poco: conduce como Colisión, ver «Tentación, Pursuit») (`steer` → `yaw` → `x/z`). El corazón va por delante en zigzag y cada ~5 s deja que te acerques, siempre fuera de la carretera; tocarlo resta vida, lo hace estallar y rompe las estatuas cercanas (`b1…b6` = momento en que se rompió cada una). Final `road` (secreto del reloj: seguir la carretera sin tocar el corazón), `heart` o `lost`.
- **Arranque de la Persecución (`grip0`, `grip1`)**: el volante entra poco a poco entre 1,2 y 2,4 s desde que empieza la hoja. Mientras la cámara sigue a ras de suelo (la cinta que se vuelve carretera) el coche va recto; si pudiera girar, saldría del asfalto y la pantalla se quedaría negra.
- **Constricción (hoja `constriction`)**: arkanoid entero en fórmulas: rebotes, ladrillos con `bit/setbit`, pala que se mueve mientras se mantiene pulsada la dirección (acelera hasta `speed` con `accel` y frena con `friction` al soltar; `held(lane)` en la fórmula de `pv`), y desde `limoIn` segundos (3) la limusina entra por la derecha a la altura de la pala, arranca despacio y avanza sin tirones (`limoSpeed`), quitándole sitio (la bola rebota en su techo). Final `untouched` (secreto de la hamburguesa: no pulsar nunca), `free` (la bola llega al corazón) o `trapped`.

### Parte 4 (Riesgo + Outro)

- **Plano `orbit`**: la cámara da vueltas alrededor de un objetivo (`angle` → `toAngle` en grados, `radius`/`height` también animables, `lookHeight` = a qué altura mira).
- **Nuevos prefabs**:
  - `slabTower`: pila de losas giradas y desplazadas (el rascacielos dentado del desierto, y el molde de la estatua). `peel` 0..1 arranca las losas una a una y las lanza fuera; `collapse` derrumba la pila entera.
  - `terrain`: terreno orgánico (dunas, el cuerpo blanco gigante, la playa) que va desde `position` hacia +z. Un `vehicle` con `ground` = ese terreno circula sobre él (altura + cabeceo por la pendiente); fuera de sus bordes no hay nada.
  - `snake`: serpiente gigante a lo largo de +z con onda `x = amplitude · sin(2π · z / wavelength + 2π · slither)`; usa la misma fórmula en la hoja para saber dónde está.
  - `marker`: el rombo con flecha del HUD (◇→) como objeto 3D.
- **`character.hug`** (0..1): brazos alrededor de quien tiene delante (la pareja abrazada).
- **Riesgo (hoja `risk`)**: mantener un lado y tocar el otro (`teach: holdTap`). Cada toque bueno quita un trozo del molde (`progress`) pero sube la `pressure`, que se enfría sola; si pasa de `limit` el molde se rompe y la estatua estalla. Final `carved` (amanece, cielo azul), `broken` (secreto de la calavera) o `unfinished`.
- **Outro (hoja `limo`)**: conducir por el cuerpo blanco con el mismo volante que la Persecución; una deriva (`push`) empuja el coche hacia las serpientes de los lados, que se van cerrando (`sxNow`). Tocar una resta vida y rebota. Final `dodged` (secreto del rey de diamantes: no tocarlas nunca) o `hit`. Después: caída a la playa, la pareja flotando en el cielo, la limusina ardiendo en el mar, baile entre las tumbas y anochece.
- Ojo al probar desde la consola sin reproducir: un plano con `blend` se calcula con el tiempo de reproducción, no con el simulado; pon `live.shot.blend = 0` para la captura.

### Transiciones, cámara y teclado
- **Transiciones de plano** (cue `shot`): `"transition": "dissolve"` funde el último fotograma del plano anterior sobre el nuevo; `"zoom"` además lo agranda (la cámara lo atraviesa). Con posproceso hay además `"luma"` (el plano nuevo aparece empezando por sus zonas más luminosas), `"whip"` (barrido con desenfoque de movimiento; `"dir"`: left / right / up / down) y `"burn"` (el plano anterior se quema con ruido y un borde incandescente de color `"edge"`). Todas se mezclan en la GPU, en el mismo pase final del look; sin `look` ese pase solo se ejecuta durante la transición. Con `?nofx`, las nuevas se reducen a fundido. `"fade"` = segundos (0.8 por defecto), `"zoom"` = cuánto crece (3). Sirven entre mundos lejanos, donde `blend` (que mueve la cámara) no. En el editor de cues: ◐ fundido, ⤢ zoom, ↝ blend.
- **Plano `chase` con `align: "full"`**: la cámara se inclina con el objetivo (su propio "arriba"): para seguir un coche que va por una pared o por una cabeza. `near` (también en `follow`) baja el plano de recorte para primerísimos planos de cosas diminutas.
- **Vehículo montado en un personaje** (`attach` + `attachPart`): posición/x/y/z/heading/tilt pasan a ser locales a esa parte del cuerpo. Para rodear la venda: `x = 0.1135·sin(a)`, `z = 0.1245·cos(a)`, `heading = a/2π + 0.25`, `tilt = 0.25`.
- **Venda pintada como carretera** (personaje `bandLine` = color de la línea) y **carretera de asfalto** (`road.asphalt`, `dash`, `gap`, `lineWidth`): la misma pintura a dos escalas. En Tentación, la Persecución arranca con una zambullida (`fallDive`) hasta el cochecito sobre la venda, con el mismo encuadre relativo que `pursIn` (offsets × 0.0173, la razón venda/carretera), y un fundido convierte la venda en la carretera. Durante la zambullida la cámara mira hacia arriba: un segundo mar (`fallSurface`, a 7 m sobre ella; el mar se ve también por debajo) hace de superficie turquesa, y el cochecito deja una estela fina (`trailLength` 220, `trailWidth` 0.3) que se queda atrás mientras ella se hunde. Las estelas de los vehículos escalan con `scale` (separación entre puntos y salto de teletransporte) y su extremo siempre está pegado al coche.
- **Teclado**: A/D, ←/→ y 4/6 del teclado numérico; cualquiera de ellas también empieza desde la pantalla de título; Esc/P pausa (mantener pulsado el icono central vuelve al menú). La página /x/ reenvía las teclas al iframe si el foco se queda fuera (tras pulsar Pantalla completa, Compartir…).
- **Pausa y cuenta atrás**: botón de pausa arriba a la derecha (también Esc o P; cambiar de pestaña pausa sola). La pantalla de pausa ofrece Continuar / Reiniciar / Menú y la barra de secciones. Al continuar o al saltar a una sección, el mundo se queda congelado y la lógica ignora las pulsaciones mientras cuenta 3 · 2 · 1 al tempo de la canción (`analysis.bpm`; un "tic" por número); después la música y la lógica arrancan juntas desde ese instante.

### Assets reales (modelos 3D e imágenes del proyecto original)
- **Modelos glTF** (`assets/models/*.glb` dentro de la pieza): un parámetro de tipo `model` en el inspector lista los .glb de la carpeta. El reproductor los precarga antes de construir la escena; si en el Studio eliges uno nuevo, la entidad se reconstruye al llegar.
- **Personaje con modelo** (`character.model`): un personaje riggeado (esqueleto Mixamo) se pone encima del maniquí. El maniquí sigue calculando todas las poses (carrera por distancia, `armL/armR`, `legL/legR`, `bend`, `hug`, `caught`, `reach`…), invisible, y su pose se copia a los huesos del modelo. Todo lo que ya estaba configurado sigue funcionando. El color de piel / rugosidad / metal pintan el cuerpo; la malla llamada `headwear` (venda, capucha) toma `headwearColor` y se oculta con `headwear: none`. Las sombras, `shards`, `scale` y los planos (`anchor`, `part`) no cambian.
- **Forma `model`** (`primitive.shape = "model"` + `primitive.model`): las mallas del .glb se funden en una forma ajustada a `size`, con el color / brillo / hue de la entidad (el corazón de Persecución y Riesgo).
- **Imágenes de la interfaz** (`ui.icons`): `{ "wine": { "full": "assets/ui/wine-full.webp", "empty": "assets/ui/wine-empty.webp" } }` sustituye el icono de contorno en el HUD, la barra de capítulos, los secretos (vacío = no encontrado) y el arte de las bandas; `sound` cambia el botón de volumen. `ui.start.titleImage` / `brandImage`: el rótulo y los logos como imagen. Todo editable en la pestaña UI del Studio.
- **Prefab `chat`** (pantalla de mensajes): hasta 8 imágenes de burbuja (`image0…image7`, `align` = una letra por mensaje: L / R / C). Cada mensaje está en pantalla mientras su propiedad `m0…m7` sea > 0, así que el orden y las ramas se escriben con bindings (`t >= 43.6`, `outcome.provocation == "wave" && t >= 49.2`). Se apilan desde arriba con un pequeño "pop"; cuando no caben, la columna sube y los antiguos se recortan por el borde. `glow` controla el brillo.
- **Prefab `hologram`**: imagen con transparencia que brilla en `color` (aditivo), con líneas de escaneo, parpadeo y `glitch` 0..1 (desgarro horizontal, para entradas). Puede ir sobre la cabeza de un personaje (`attach` + `part` + `offset`) y mirar siempre a cámara (`billboard`).
- **Burbujas de elección con imagen**: `ui.choices.leftImage` / `rightImage` (estilo `chat`) sustituyen el texto por la burbuja original.
- Los ojos brillantes del maniquí (máscara) siguen visibles sobre un personaje con modelo.
- En Tentación: la lápida-móvil de Provocación muestra el chat original. Primero llega el saludo del enemigo; luego tu respuesta (👋👋 o 🖕🖕, las mismas burbujas que eliges); después él contesta con risa, diablos o "shh" si no respondes, y termina con la locura de emojis y el llanto. Al final de la Persecución, la máscara Oni holográfica aparece con glitch sobre el verdugo (se ha bajado la luz roja y acercado el plano `pursFace`).
- **Animaciones Mixamo** (`character.clip`): un .glb con una animación del mismo esqueleto (bailes, beso, respiración…) suena sobre el modelo. `clipMix` 0..1 la mezcla con la pose del maniquí (0 = pose procedural, 1 = el clip; intermedio = el clip "suaviza" la pose). Su tiempo es `(t - clipOffset) × clipSpeed`, sacado de la canción, así que saltar de sección es exacto y cada bailarín puede ir desfasado. El desplazamiento de cadera del clip se escala al tamaño del modelo. Todo lo del personaje que no son huesos (`lean`, `x/z`, `scale`, `turn`) se suma encima: los bailarines bailan y luego caen.
- Los clips se **retargetean**: cada hueso se convierte según la diferencia entre el reposo del clip y el del modelo, así que sirven clips de otros FBX de Mixamo aunque su esqueleto esté orientado distinto (las poses vienen del maniquí y se aplican a la mártir).
- **Caminar y correr con clips** (`clipClock: distance` + `clipRoot: inPlace`): el clip avanza con los metros recorridos y no con la canción (`clipSpeed` = segundos de clip por metro), y se quita su avance horizontal de cadera, porque al personaje ya lo mueve su camino. Así los pasos siguen la velocidad aunque la marque el jugador. Para sacar `clipSpeed`, mide la velocidad natural del clip (lo que avanza el pie apoyado respecto a la cadera, a la escala del modelo) y usa 1 / esa velocidad. En Tentación:
  - **Provocación:** la mártir camina mirando el móvil (`texting-walk`, 1,22 s/m).
  - **Huida:** la mártir corre con `fast-run` (0,187 s/m) y vuelve a la pose procedural si la atrapan (`clipMix` 0); el verdugo corre a trompicones con `drunk-run` (0,3 s/m) y cede al gesto procedural de alcanzarla cuanto más cerca está.
- Clips de Tentación (`assets/clips/`, sacados de las animaciones originales con Blender: sin malla ni dedos, a 15 fps): baile `bellydance`; poses `pose0`–`pose6`, `pose-male` y `pose-male2` (de dos fotogramas: una pose fija); `idle`; `kiss` y `kiss-executioner`; `texting-walk`, `fast-run` y `drunk-run`. Los cinco bailarines de la intro son la mártir en gris congelada en una pose de baile cada uno, como estatuas (igual que en el vídeo), y siguen cayendo al final. Las seis estatuas negras de Persecución usan otras poses de baile (`pose2`, `pose-male2`, `pose6`, `pose0`, `pose3`, `pose1`) y siguen rompiéndose en cristales al chocar. La bailarina de Elusión mezcla un 35 % de `idle` con su equilibrio. La mártir de la playa del Outro baila `bellydance` entre 195,4 y 202 s (`clipMix` con fundido de entrada y salida) y acaba en su pose procedural.
- El beso (`kiss` para la mártir, `kiss-executioner` para el verdugo, de `Animaciones/Executioner/Kiss (1)`): la pareja gigante de Riesgo lo hace a `clipSpeed` 0,6 con `clipOffset` −3,4, así que las cabezas se juntan entre 141 y 146,5 s, cuando el molde ya ha caído. Ella va a escala 7 y él a 6, para que las alturas cuadren. La pareja del cielo del Outro usa `clipSpeed` 0,05 con un desfase por personaje: un beso casi congelado durante todo el final. Truco: una velocidad muy baja con un desfase convierte un clip en una pose viva.
- **Vehículos con modelo** (`vehicle.model`): un .glb cuyas mallas se llaman `body`, `window`, `headlight`, `taillight`, `tyre` y `trim`. Cada pieza toma el material del vehículo para su papel: `color` en la carrocería y `windowColor` en ventanas y pilotos. Así el brillo (`glow`), la luz y las estelas funcionan igual que con la caja procedural. Se escala a la longitud del tipo (limusina 6,2 m, coche 4,2 m), con el morro hacia +z y las ruedas en el suelo. En Tentación, `limoCar` (Elusión) y `beachLimo` (Outro) usan `assets/models/limo.glb`: la Cadillac original (`Modelados/CadillacLimo.obj`, 156k caras), sin interior y reducida a unas 11k (434 KB).
- **Una imagen como placa** (epitafios, carteles): un `hologram` con `blend: normal`, `scanlines` 0, `flicker` 0 y sin `billboard` es un plano con la imagen. Su `color` la tiñe: oscuro, se ve grabada sobre una superficie clara. En Tentación, `stoneDate` pone la fecha original (`assets/ui/deathdate.webp`, 17.04.2021) en la pantalla de la lápida cuando el chat se apaga (55,7 s): el móvil muere y queda la tumba. No sale en el vídeo de referencia; es una decisión del port.
- **Modelos sin tocado propio**: si el .glb no trae una malla `headwear`, el personaje conserva la venda o la máscara procedural (con su carretera pintada si tiene `bandLine`). Se pasa al hueso `Head` del modelo, ajustada a la caja de los vértices que mueve ese hueso, y la parte `head` (donde se enganchan cosas como el cochecito) pasa a ser ese punto. Con `modelHeadwear: procedural` también un modelo que sí trae tocado lo esconde y lleva la venda procedural. En Tentación, `fallMartyr` (la caída, 89–94,6 s) es la mártir (`martyr.glb`, como en el vídeo) con `modelHeadwear: procedural` para llevar la venda-carretera con el cochecito.
- **Brillo de la carrocería** (`vehicle.bodyGlow`): color propio del brillo de la carrocería; vacío = el de las ventanas. La limusina de Elusión es blanca (`#fff4ea`) con luces rojas.
- **Sol del cielo**: `sunSize` (tamaño del disco) y `sunHalo` (brillo alrededor). En la playa del Outro el sol es pequeño y sin apenas halo (0,5 / 0,2), como en el vídeo.
- **Cómo se prepararon** (fuera del motor): los FBX de Mixamo se pasan por Blender (bpy): sin animación ni texturas, mallas renombradas `body` / `headwear`, reducidas a ~10k caras por personaje (la venda original tenía 200k). Los PNG de 1080 px pasan a WebP de 256 px.
- En Tentación: mártir (`martyr.glb`) en martyr, provMartyr, estatuas, beachMartyr, coupleB, skyCoupleB; verdugo (`executioner.glb`) en executioner, pursExec, riskGiant, coupleA, skyCoupleA; corazón low-poly (`heart.glb`); iconos, título y logos originales. Siguen siendo maniquíes: los bailarines y la mártir de la zambullida (`fallMartyr`, cuya venda-carretera está ajustada al maniquí). Las fuentes originales no se publican (AVONE es de uso personal y HeadingNow una versión de prueba).

### Conducción (mantener para girar, estilo arcade)
- **Mantener, no tocar**: el volante es una variable que persigue la entrada mantenida. En *Update*: `input = (held(0)?1:0) - (held(1)?1:0)`, `steer = steer + (input - steer)*min(1, (input != 0 ? steerIn : steerOut)*dt)`, `yaw = yaw + (steer*maxYaw - yaw)*min(1, follow*dt)`; la velocidad `spd` acelera hacia `speed` (menos al girar fuerte o tras un golpe). *On press* vacío; `teach: "hold"`.
- **Plano `chase` con `lag`** (segundos): la cámara tarda en girar con el coche, que se desliza en el encuadre al tomar curvas.
- **`frame.roll`** (binding, como `frame.zoom`): inclina el horizonte; p. ej. `active.pursuit ? pursuit.steer*0.07 : 0`. Con `frame.zoom` ligado a la velocidad da el empujón de FOV al acelerar.
- **Prefab `streaks`**: estelas de velocidad alrededor de un objetivo (`target`, `count`, `area`, `length`, `color`, `blend` add/normal — normal y gris para mundos blancos). Props ligables: `speed` (≈ spd·1.6), `glow` (0..1), `stretch`, `visible`.
- En Tentación ambas conducciones (Persecución y Outro) usan esto, con pistas estiradas ×24/14 para la nueva velocidad.

### Acabado visual (look, haces de luz, motas, piel)

Todo se coloca y ajusta desde el Studio; el motor solo aporta las piezas.

- **Look** (`look`, Entorno): posproceso de un lugar. Como la niebla, puede haber uno por lugar y manda el visible (en Tentación, cada `xxxLook` es visible cuando lo es la niebla de su escena).
  - Bloom: `bloomStrength`, `bloomThreshold` (0..1 sobre lo que se ve en pantalla; 0,8 ≈ casi blanco) y `bloomRadius`.
  - Gradación: `saturation`, `contrast`, `shadows` / `highlights` (tiñen sombras y luces; blanco = neutro).
  - Props para bindings: `bloom` (multiplicador) y `aberration` (franjas de color en los bordes, 0..1, p. ej. en un golpe).
- **Cómo se dibuja** (`engine/post.js`): la escena va a un destino de 8 bits con MSAA que recibe exactamente lo que recibiría la pantalla (mismo tonemapping, mismo color, los shaders propios intactos). Sin look visible se copia tal cual al lienzo: el mismo coste que el MSAA del lienzo, que deja de necesitarlo. Con look, un único pase a pantalla completa añade bloom (cadena a ¼ de resolución) y gradación.
  - Coste medido en una Iris Xe a 2000×1125: +1,5–1,7 ms por fotograma en escenas con look.
  - Descartado por coste: un destino en coma flotante con MSAA (+7 ms) y un pase final sobre un lienzo con MSAA (+4 ms).
  - Con el presupuesto `low` se omite el bloom. `?nofx` dibuja sin posproceso, para comparar.
- **Haz de luz** (`lightShaft`, Luces): cono aditivo y suave, sin render volumétrico (un único draw). `position` (origen), `direction`, `length`, `radius` / `startRadius`, `color`, `intensity` y `dust` (vetas que se mueven dentro del haz). Prop `glow`.
- **Motas** (`motes`, Efectos): polvo, ceniza, chispas o burbujas que flotan en una caja (`center`, `area`), animadas en la GPU: un único draw y nada por fotograma en la CPU. `rise` (m/s hacia arriba; negativo = cae), `drift` (vaivén lateral), `twinkle`, `color` / `colorB`. Prop `glow`.
- **Piel** (personaje): `rimColor` + `rimStrength` (luz en el contorno de la silueta) y `scatter` (luz cálida que traspasa la piel donde la luz se aleja). Son unas líneas de shader, sin pases ni luces extra.
- En Tentación:
  - un look por escena;
  - un haz turquesa y espuma flotando sobre la calzada de la Huida;
  - chispas que suben de las brasas y ceniza que cae en la playa;
  - burbujas en la caída;
  - contorno en la mártir y en las parejas, y algo de `scatter` en la mártir de Provocación, de la caída y de la playa.

### Transiciones, escenario y coche (sin fundidos evidentes)

- En Tentación, los cambios de escena ya no usan fundidos a negro ni encadenados planos:
  - luz hacia la torre roja (58 s) y hacia la Huida (75,8 s);
  - barrido hacia abajo al caer (89 s) y hacia la izquierda al entrar en la persecución (94,6 s);
  - luz en los ojos (108,3 s);
  - barrido hacia arriba hacia la CRT (112,5 s);
  - quema ámbar al salir de la CRT (113,7 s) y quema de brasas hacia la playa (180,5 s).
- Se quitó el fundido a negro de 88,95 s.
- Bordes del mapa: el suelo de la intro mide 400×400 y la arena de la playa cubre de z −210 a 210, hasta debajo del mar.
- **Vehículo procedural** (sin `model`): carrocería esculpida (perfiles laterales extruidos con bisel y pasos de rueda), habitáculo de cristal, techo, pilares, retrovisores y ruedas con neumático y llanta metálica.
- **Scatter, more detailed shapes**:
  - `tombstone` is now an arched headstone with bevelled edges on a base;
  - `rock` is a sphere worn by layered waves and flattened against the ground, so it serves as a rock and, scaled up, as a soft dune.
  - It is still one instanced draw per part, so the cost is unchanged.
  - The beach sand drops to 150 segments so the beach stays within the triangle budget.
- **Rounded edges**:
  - `primitive` (box) has a `bevel` param (m) that rounds the edges (the Provocation headstone uses it);
  - the CRT has a rounded cabinet and bezel, plus vents on the back;
  - the `tv` scatter shape has softened edges.
- **Cue panel**: when a `shot` is selected, the bar shows controls for its transition: type, seconds, whip direction and burn edge colour. No JSON editing needed.
- **Performance check** (Iris Xe, 1920×1080, effects on): 12–15 ms per frame across every scene; at most 160k triangles (the beach).

### Lens and film (post effects)
- **Depth of field, per shot**: every shot type has `aperture` (0 = all sharp … 1 = very shallow) and `focus` (metres from the camera; 0 = on the shot's subject, the target it follows, or else the point it looks at).
  - It works like a lens. Each pixel spreads into a flat disc that grows with its distance from the focus plane, computed at half resolution from the depth.
  - Pixels further away can't spread over a sharper, nearer one, so the subject keeps a clean edge with no glow or halo. An out-of-focus foreground does spread over what's behind it.
  - At aperture 1 the background's disc is 3 % of the screen height, and the foreground's up to 4.8 %.
  - A shot's blend also racks the lens from the previous shot. Within a shot the focus follows its subject a quarter of a second behind, like a focus puller. A cut snaps it.
  - About 1.4 ms at 1536×1152 on an Iris Xe.
- **Look `motionBlur`** (0 = off, 1 ≈ a 180° film shutter): smear from the camera's own movement, reprojecting each pixel to where it was on screen last frame. Frame-rate independent. Cuts and jumps (over 6 m, 0.6 rad or 8° of fov in a frame) don't smear.
- **Look `grain`** (0..1, film grain, lighter on bright pixels) and **`vignette`** (0..1, darker corners).
- All of this is off with `?nofx` and costs nothing while its values are 0.
- **On phones**:
  - Touch screens cap the resolution at the tier's `dprTouch` (mid 1.5, low 1.25, high 2) instead of `dprMax`.
  - When frames run slow, the quality goes down one step at a time: edge smoothing (4 → 2 samples), then motion blur, depth of field and the like, and only then the resolution. It comes back up the same way. Details in `docs/motor/12-rendimiento-y-presupuestos.md`.
  - The post-processing's own render targets no longer count against the content texture budget.
  - Measured at 750×1624 on an Iris Xe (Pursuit): scene 4.7 ms; post with bloom, grade, grain, vignette and motion blur about 3 ms more; motion blur about 0.4 ms; depth of field about 0.7 ms. At the 1.5× touch cap the full frame was 4.4 ms. Real phones still need checking.

### Formulas reading other entities
A formula can read another entity's prop (`redSky.dawn`). Props go back to their resting values every frame and bindings run in list order, so a prop bound further down the list used to read as its resting value (0). Now such a read returns last frame's value. Tentación's Longing ambient light (`redAmbient.intensity` reading `redSky.dawn`) had stayed at 0.05 because of this: the pagoda was a black silhouette.

### Tentación look pass
- Every world's look has film grain, vignette and (in moving worlds) camera motion blur. The close-up and subject shots have a soft depth of field (aperture 0.25–0.45).
- Longing: red ambient up to 1.1 and a red uplight (`longUplight`) for the low-angle shot under the pagoda.
- Outro: the body landscape was washed out to white. Darker skin tones, thinner fog, weaker ambient and bloom: the dunes now have shape.
- Atmosphere: red dust in Risk (`riskDust`), warm dust in Provocation (`provDust`), motes under the Intro spotlight (`introDust`).
- **Road `wet`** (asphalt roads only, 0..1): the asphalt becomes a lit, glossy surface that catches the lights' glints while the paint keeps glowing. Pursuit's road uses 0.9.
- Characters: rim light in their world's key colour on the Intro dancers (red), Elusion's dancer (cold blue), the executioners (red), Pursuit's statues (cyan) and Risk's giant.
- Transitions between worlds: Intro → Elusion (18) and Risk → Outro (148.6) are live warps; CRT → Risk (120.5) is a live zoom. The Intro dims to black first because its spotlight follows the falling curtain.
- Subtle musical pulses (no camera moves): the Intro's red floor light, Pursuit's road paint and cyan lights, the CRT's glow (`kick`), and Escape's light shaft (`downbeat`).

### Sequence shots between worlds (Escape → Pursuit)
- **Live transitions**: a shot cue with a transition can set `"live": true` (the **live** box in the cue panel). During the transition the outgoing shot keeps moving instead of freezing on its last frame. Each frame the engine:
  1. draws the outgoing shot first, in the world it showed (the entities visible when the cue fired, plus that world's fog);
  2. then draws the new shot.

  This lets two distant worlds cross-dissolve while both keep moving.
- **Warp transition** (`"transition": "warp"`, `"amount"`: how far shapes bend, default 1): both frames flow through one smooth displacement field, strongest halfway through. The new shot then takes over in soft patches. Shapes bend into each other instead of crossfading. It works best with `live` and with two frames that share a layout.
- **Shot `hold`**: the seconds a shot waits before its `to…` animation starts. A chase can hold a framing (during a transition, for example) and then move, always relative to its moving target. A camera `blend` cannot do this, because it starts from a pose frozen in the world.
- **Road `calmFrom` / `calmLength`**: the road runs straight until `calmFrom`, then its curve grows to full amplitude over `calmLength` metres. Mirror this in the sheet with `amp * smoothstep(calm0, calm1, z) * sin(...)`.
- **`frame.warp`** (binding target, 0 = off, ~1 = strong): the whole picture flows like liquid through a slow drifting field, stronger towards the edges, with a little colour split. Ramp it up before a warp transition and down after it, so the world is already melting when the cut comes. It needs post effects (off with `?nofx`).
- **Character `bandGlow`** (prop, 1 = as painted): how bright the road paint on a `bandLine` blindfold shines.
- **Character `shade`** (prop, 1 = as lit, 0 = black): skin brightness. A body can fade into the dark while its blindfold still shines.
- **The blindfold comes off as a road** (character props, need `bandLine`): the road-painted blindfold is a strip that can physically unroll.
  - `bandUnroll` (0 = round the head, 1 = straight) opens the ring round `bandPivot` and straightens it into a road tangent to the head there.
  - `bandPivot` is a ring angle: the same angle `a` a thing riding the band is placed at (`x = 0.1135·sin a`, `z = 0.1245·cos a`). Bind it to the toy car's angle and the car stays on the road while it unrolls, with the dashes streaming under it.
  - `bandStretch` is the road's length in blindfold lengths: it runs on ahead and behind with the same paint scale.
  - `bandShift` slides the paint along it (blindfold lengths; 1/32 = one dash), to line the dashes up with another road.
  - The road is straight and true in the world even though the blindfold is stretched to fit the skull. It has a `road`'s proportions (2.6 m wide, lines 0.2 m); on Tentación's martyr 1 m of road is 0.014757 m of band.
- **Vehicles on a body part keep square axes**: a car attached to a stretched part (a head fitted to a skull) keeps its true heading, with its up square to it. Before, it leaned a few degrees off the band.
- **Live transitions draw the outgoing shot finished** with its own look (bloom, grade, depth of field). Before, the old frame lost its glow on the cut. Bindings that pose the outgoing world must last until its transition ends (Tentación: `martyr.turn`, `clipMix`, `bandGlow`, `shade` run to 96.2), or it changes under the dissolve.
- **Vehicle trails** restart while the vehicle is hidden, so a car that appears on a moving body doesn't drag a stale streak.
- **Tentación Escape → Pursuit, one shot from 89 to 97.4** (the old sea fall is no longer used):
  1. `escTurn` (89): Escape ends, she brakes (`martyr.speed` eases to 0) and the executioner shatters (`shards` 160, `shatter = t − 89`). The camera cranes from in front of her to straight above her.
  2. `escBehind` (90.2): the camera comes down behind her while she stops (`clipMix` fades the run clip out) and turns round to face it (`turn`, 90.3–91.5).
  3. `escFace` (91.4): the camera pushes in to her forehead. The martyr wears the procedural blindfold painted as a road (`modelHeadwear` procedural, `bandLine`). The toy car (`fallCar`, attached to `martyr`) drives round it. Its angle is `A = 1.15 − 0.55·(t − 91) − 1.11·(clamp((t − 93.2)/1.4, 0, 2.2))²`; its heading is the ellipse's tangent, `atan2(−0.1135·cos A, 0.1245·sin A)`.
  4. The blindfold comes off as the road (92.6–94.3, `bandUnroll`), opening round the car (`bandPivot = A`). It stretches to 15 blindfold lengths by 94.6 (`bandStretch`). Its glow and the look's bloom come back down to Pursuit's by 94.5.
  5. `fallDive` (93.2) chases the car down onto the road. It ends at Pursuit's opening framing × 0.014757 (offset `[0, 0.0221, 0.0443]`, look `[0, 0, 0.0649]`), the band/road scale.
  6. At 94.6 a live `dissolve` of 0.6 s goes to `pursIn`, which shows the same picture. Matched:
     - road width;
     - dashes (Pursuit's road now has dash 0.675 and gap 0.52, the band's);
     - dash phase (`bandShift −0.02075`);
     - speed (the toy car reaches ~14 m/s in road metres, Pursuit's start speed).

     There is no screen warp. `pursIn` then rises to the driving view.
  - The toy car is centred on the band (`position` `[0, 0, 0]`).
  - Pursuit's road is straight for its first 30 m, so the top-down view sees road and not ground.
- **Motion through the cut**: the incoming mechanic starts on the cut (Pursuit now starts at 94.6, not 95). The toy car accelerates into the cut instead of easing out, so it reaches roughly the Pursuit car's starting speed.
- **Shader warm-up**: on load the player runs through the whole song in fast steps (once playing, once losing), notes each new combination of lights and entities, and asks for its programs, which compile in parallel.
  - Why: three.js builds a program per light setup, so each world used to compile on the frame it first appeared, which caused a hitch right on the cut.
  - Loading waits only for the first 20 seconds of the piece. The rest is prepared on the title screen and, a little at a time, while playing, starting with what comes next.
  - `mirrorFloor` needs programs of its own for what it reflects: they are prepared too.
  - It also covers what an entity keeps in the scene on its own (`extras`: light trails, flying pieces) and the finishing passes of each look (`PostFX.expect`: with its lens blur, in a transition, as the outgoing shot of a live one).
  - Loading asks for everything; the title on a quiet picture (no title ride) draws the rest, so little is left for the song. `player.warming` tells how many things are left.
  - An entity must not read the canvas's `clientHeight` while playing (the browser lays out the page every frame): use `renderer.getSize()`.
  - `?debug` logs `[warmUp]`.

### Elusion → Provocation: through the sky (one camera move)
- **New `track` shot type**: the camera stands at a world position (`pos` → `toPos`) and pans and tilts to keep a target in frame (`lookOffset` → `toLookOffset`, plus fov and roll). It works like a camera operator following something that flies past.
- **Tentación, 36.3–39.2**, replacing the limo-into-the-lens crash and the zoom cut:
  1. `elusUp` (36.3, blend 0.7) is a `track` on `limoCar` from just above the black sea. The limo takes off from its circle and rises up and away into the sky, keeping its blue trails. It reaches 12 m at 37.6 and keeps climbing until 38.5. The camera tilts up after it.
  2. As it lifts off, the dancer opens her arms towards it and arches back (`armL` / `armR` / `bend` ramps from 36.4).
  3. At 37.5 a live `dissolve` of 1 s takes place while both cameras look about 55° up: the black sky fills with light and becomes the desert sky. A soft white flash peaks at 37.55, and the limo disappears into the light.
  4. `provTilt` starts on that same piece of sky (`lookOffset` high above the martyr; same fov 48 and roll −0.2). After 0.2 s it tilts down through the sun's haze onto her, landing at 39.2. `provTrack` follows at 39.5 (blend 1).
- **Elusion dancer**: she now moves instead of standing in a stiff pose.
  - She turns slowly on the spot (`turn`).
  - Her arms float out of phase with each other (`armL` / `armR` + 0.07·sin).
  - She shifts her weight with a gentle leg lift and back arch (`legL`, `bend`).
  - The balance mechanic's lean and fall still drive her on top of this.

### Animation pass: a phone in her hands, a bowed head, poses that breathe
- **Character `hold: phone`**: a smartphone with a lit screen. Unlike the shotgun / pistol / bat, it goes in the hand bone's own frame, so it follows the clip's fingers.
  - `holdOffset` (metres) and `holdTurn` (degrees, XYZ) place it in that frame.
  - On the texting-walk clip the hands hold it in landscape between the palms, screen up towards the face: `holdTurn [90, 72.5, −25.2]`, `holdOffset [0.002, 0.04, 0.066]`.
- **Character prop `headPitch`** (radians, + = looks down): bows the head on top of the animation clip, 40 % from the neck and 60 % from the head, about the body's side axis.
- **Character prop `alive`** (0..1): a held pose or clip that isn't frozen. On top of everything else she:
  - shifts her weight from side to side (spine);
  - breathes (the chest lifts);
  - lets her head drift.

  Each body is out of step with the others (the phase comes from the entity's id).
- **Tentación**:
  - the martyr in the cemetery now really texts: a phone in her hands, head bowed over it (`headPitch` 0.38), `alive` 0.35. The walk's `clipSpeed` 1.22 was already the value with the least foot sliding.
  - the intro dancers (`d1`–`d5`) have `alive` 1, the Elusion dancer 0.6 and the kissing couple 0.4. The giant statues of Pursuit stay still.

### Escape ends out of breath: a second clip and panting
- **Character `clip2`**: a second animation clip, played on song time and blended over the first by the prop `clip2Mix` (0..1). Props `clip2Speed` / `clip2Offset` set its rate and start. Use it to let a run settle into an idle, or to layer a gesture over a walk.
- **Character prop `pant`** (0..1, with `alive`): the breathing quickens to about 1.2 breaths a second and deepens, and the body heaves with it.
- **Tentación**: the martyr no longer stops dead in mid-stride when the run ends (89.6):
  - she eases into the idle clip (`clip2Mix` 0 → 1 over 89.8–90.6);
  - she takes a couple of steps as she turns round (`legL` / `legR` 90.3–91.5);
  - she pants (`pant`), calming down from 92 s until the cut into Pursuit.

### Feet that don't skate (Escape, Risk)
- **How to tune a clip with `clipClock: distance`**: measure the horizontal speed of the foot bones while they are planted (the slowest 5–15 % of frames) for a few `clipSpeed` values, and keep the value where it is lowest. Too low and the feet skate forwards; too high and they skate backwards.
- **Tentación**:
  - the executioner's drunk run was 50 % too slow for its pace (planted feet skating at ~1.8 m/s). `clipSpeed` 0.3 → 0.48, now ~0.3 m/s.
  - the martyr's fast run (0.187) was already at its best.
  - the Risk giant no longer slides towards the camera like a statue. It strides with the drunk run in slow motion (`clipSpeed` 0.33, in place, on the distance clock). When it rises (129.4–129.9) it blends into its arms-up pose, and from then on it breathes (`alive`).

### Risk: the giant tears the ◇ off the HUD and you sculpt with it (`lathe`)
Based on the pottery minigame of The Red Strings Club: a block turns on a wheel, the final shape is seen inside it, and a tool at its side takes off what is left over.
- **Prefab `lathe`** (`engine/lathe.js`): a turning block with the final shape inside.
  - params: `profile` (the final shape, "height radius; …"), `bulk` (metres of stone where the list says 1), `bands` (into how many zones it cracks), `rough`, `chips`, colours (`colorCore` = the shape while there is stone over it, `colorReady` = when it is reached).
  - props: `cut` (a **list**: how much is left at each height), `carved` (bit mask of the open zones), `tool` / `toolY` / `press` / `cutting` / `gouge` (the ◇ in the world: always on the right of the picture, resting on the surface, never hidden), `spin`, `collapse`, `glow`.
  - untouched stone is hewn and faceted; where the tool has been it is turned clay with its marks. Each zone's last shell cracks off in plates.
- **Lists in formulas**: a sheet var may hold many numbers. `list(n, v)`, `shape(n, x0, v0, …)`, `at(l, x)`, `carve(l, x, width, amount)`, `most(l, a, b)`, `mean(l, a, b)`; places run 0..1. `firstoff(mask, n)` / `lastoff(mask, n)`: the lowest / highest bit still off (−1 = none).
- **Bindings `ui.iconX` / `ui.iconY`** (0..1 across the picture, −1 = in its place on the HUD), `ui.iconRot`, `ui.iconScale`: they tear the phase icon off the HUD. In Risk it flies to the block and becomes the lathe's tool, and flies back at 143.8.
- **The `risk` sheet** (6 zones):
  - the ◇ travels up and down the block, only over the part that still has stone, and hurries past open zones.
  - **left — pin**: it stops and settles in the middle of its zone (`snap`), where it cuts deep.
  - **right — push**: it goes in and takes stone off while held. Without the pin it only grazes (`graze` 0.45).
  - when what is left in a zone is under `ready` on average, the zone opens: plates fly, a note one step higher sounds, the sky gets lighter.
  - **the risk**: keep pushing into an open zone after `grace` (0.6 s) and you gouge the couple: the ◇ turns red, the grind rises, `damage` grows and heals slowly. Over `limit` the sculpture falls apart (`broken`). Pushing without ever letting go gets there only at 140.1 s, badly hurt; holding both at once breaks it in about 2 s.
  - the first 2 s play by themselves until the first zone opens.
- **Pacing**, with a simulated player: reacting in 0.3 s it takes 7.4 s, in 0.45 s 9.7 s, in 0.6 s 11.3 s, of the 13.4 s there are; at 0.8 s it is not finished. Only pushing, and letting go in time, also gets there, later. The autoplay ends at 134.6 s.
- `slabTower` keeps its own `carved` / `chiselAt` / `chisel` props for other pieces; Tentación no longer uses them.

### Wreckage and long dunes (Risk's place)
- **Prefab `wreck`** (`engine/wreck.js`): broken cabinets (windows with slats, keys on a ledge, louvred doors, bare corners) piled up in a tower.
  - props: `loose` 0..1 (it comes apart from the top down and each piece goes to hang in the air), `drift` (how much they wander there), `fall` 0..1 (everything drops). While it stands still it costs nothing.
  - params `center`, `clear`, `spread`, `rise`: where the loose pieces hang. `arcs` ("50 140; 215 320", degrees, 0 = +z): only in those directions, so the sides the camera looks from stay free.
- **`terrain.level`** ("x z radius; …", from its position): places kept flat for whatever stands there; the dunes grow back around them.
- In Risk the tower (`riskTower`) comes apart with `risk.progress`, small pieces (`riskBits`) hang round the couple, and `riskDunes` replaces the flat sand and the rocks, which stay in Provocation and Longing. The blue part has its own cold light (`riskAmbBlue`), which turns to day during the shot from above: at 148.9 its lights go off while the picture is still on screen (live transition), so they must end alike.
- When two characters hold each other, set how far each stands back with keys on `x` (`coupleA.x` / `coupleB.x`): their clips do not know about each other's size.

### Bodies: finer models, anatomy, surface, hands (`engine/body.js`, prefab `character`)
- `refine` (0–2): the model is cut finer along its own curves when it loads (1 = × 4 triangles). Leave it at 0 for bodies that are small in the picture: a refined one costs 45k triangles, twice with its shadow.
- `anatomy` (0–2.5): collarbones, back, belly, knees and calves worked into the mesh, found from the joints.
- `surface` (`plain`, `skin`, `stone`, `metal`, `marble`) and `surfaceAmount`: what the body is made of; it moves with the body.
- `clipSmooth` (s): takes the steps out of clips stored at few frames per second.
- Bindable: `handL` / `handR` (how closed the fingers are, 0..1; −1 = as modelled), `overlap` (s: forearms, hands and head arrive a little late), `ground` (0..1: the lowest foot stands on the floor whatever the pose does). `floor`: a terrain to stand on.
- Tentación: the still dancers of the intro move from one pose to another on the bars (`clip2Mix`), and the intro spotlight went from 60 to 24 because it burnt the bodies out.

### Cue colour (a press cue that reads on a red sky)

Tentación's sky is red for most of the song, and its press cues were the same red: the HUD ◇, the side buttons, the glow on a press and the chapter pictures (the Risk skull) disappeared against it. `ui.cue` / `ui.cueHi` give the input cues their own colour (HUD icon, side buttons, prompt rings, press glow, progress bar, balance gauge); without them the cues stay in `ui.accent` / `ui.accentHi`, so other pieces are unchanged. `ui.cueIcons: true` draws the trio HUD's picture icons (`ui.icons`) as silhouettes in the cue colour, so red artwork can be reused as is. In Ludo Studio: UI panel → *Cue colour*, *Cue colour (bright)*, *Paint HUD pictures in the cue colour*.

Tentación uses cyan `#6ff4ff` / `#c8fbff` (the rim light and the CRT screens of the moodboard) and keeps red for titles, posters and branding; the hidden `riskMarker` is cyan too.

### Draining the colour (so the next one lands)

The look has a `chroma` prop that multiplies its `saturation` (1 = as graded, 0 = black and white). Bind it to take the colour out of a section little by little and give it back on a cut: the eye gets used to grey, and the next colour hits harder.

Tentación used it on the old TV over the ocean until that TV was made red to the end, as in the original video; there `crtLook.chroma` is now 1.

### Chapter words (one huge word on the first hit)

A chapter with a `word` time shows its title across the picture. `word` is not when it appears but from when to look: it lands on the first kick within 1.2 s, else on the first beat, else at that very time (`audio.hitAfter`). It snaps in (0.1 s), holds for `ui.wordHold` seconds (0.8) and fades out in 0.35 s. It is always as wide as the picture allows, whatever the language or the screen, sits under the HUD and does not take clicks. Colour: `chapters[].wordColor`, else `ui.wordColor`, else `ui.accentHi`. In Ludo Studio: UI panel → *Chapters* (the time and the colour in each row) and *Chapter word*.

Tentación has seven, in off-white (red vanished on the red skies of Longing and Risk). A word waits for its world to be on screen, so three start well after their chapter mark or before it: Longing on the drop (59.19), Pursuit once the blindfold has become the road (95.17, so nothing covers the one-take move) and Risk when the red desert is in (121.26; its chapter mark, 130, is where the game starts). Intro and Outro have none.

### TVs that keep time (a wave of light over the screens)

A `scatter` of TVs can light its screens in a wave: `sweep` (0..1) is how dark the screens outside it go (0 = off), `sweepAt` where its front is, in metres from the scatter's center along `sweepAxis` (`z`, `x`, `y`, or `out` = distance from the center), `sweepWidth` how long the lit tail is, and `sweepEvery` repeats the wave every so many metres. Bind `sweepAt` to `barPhase()` × `sweepEvery` and one wave leaves per bar, with no jump when the bar restarts.

In Tentación's Pursuit the front starts at the car on the first beat and leaps 15 m further on each one, 60 m a bar: `pursTVs.sweepAt` = `pursuit.z - 214 + 15 * (floor(4 * barPhase()) + ease(min(1, 2.2 * beatPhase())))` (214 = the scatter's center). With 88 m a bar the last two beats were lit too far away to be seen. It fades in at 96–97.4 and out at 107.6–108.3, so the TVs are all lit when the road ends.

### Driving with weight (Tentación's Pursuit, only formulas)

- **Speed follows the song**: `nrg` is `energy()` stretched over the range this part really covers (0.36–0.5) and smoothed; the target speed is × `lerp(slow, fast, nrg)`. This stretch of the song is even, so the car only varies by about ±5 %.
- **A road you can read**: `frame.bend` 0.14 from `frame.bendStart` 20 m lifts the horizon enough to show one more curve. It eases in once the camera is behind the car (97.4) and is flat again before the cut (108.2).
- **Perfect curve**: being within `line` (1.5 m) of the centre line at the tip of a bend adds `push` (5 m/s, which wears off by itself), 5 % of life, longer streaks, a brighter road and a soft flash; six bends in all. The first idea was to reward letting go of the button at the right moment, but simulated drivers showed it punished the best one, who lets go earlier. With this rule a perfect driver gets 6, a quick one most of them, a slow one 2 or 3, and holding nothing or mashing none.

A faster car must still fit the road: the longest run ends at z ≈ 325, short of the camera of the next shot (336).

### Two layers (Tentación's Provocation: the betrayal behind the chat)

While the player answers the chat on the gravestone, the enemy (`betrayA`, the executioner in his red mask) comes out from behind it, texting, walks up to another woman (`betrayB`) and embraces her, phone still in his hand. No cue, no sound and no camera move points at it. It is made only of two characters and bindings.

- **Timing**: she waits from 42.8 s; he starts at 45.1, comes into view at about 46.5, arrives at 47.7 and holds her from about 49.5, as his reply lands in the chat. Night turns them into a silhouette, and they go at 54.3.
- **Walk to kiss**: `clip` (`texting-walk`, on the distance clock) fades into `clip2` (`kiss-executioner`) with `clipMix` / `clip2Mix`. He has no path: `x` moves him, and `speed` only feeds the walk's clock, so keep the two at the same metres per second.
- **Room for both screen shapes**: a shot keeps its vertical field of view, so a phone held upright sees far less to the sides. The couple stands close to the stone's edge: inside the picture upright (up to 0.92 of the width) and left of the right-hand button in 16:9. Upright, that button covers them until the choice ends (48.5); the embrace comes after.

### Mirror floor, piles and a sea that follows (Tentación's Pursuit)

- **`mirrorFloor`** (new prefab, `engine/mirror.js`): a flat floor that reflects the scene, by drawing it a second time from below. `resolution` is the size of that second picture (0.5 = half, halved again on touch), `blur` smears it downwards, `ripple` / `rippleSize` make it water, `grazing` makes it stronger at low angles. Prop `strength` (0 = no reflection); hide it with `visible` when it is not on screen. Measured in Pursuit at 960×540 on the development PC: about 1.2 ms a frame.
- **`scatter` `pile` / `pileCols`**: things stand in piles of `pile`, in `pileCols` columns, every other column half a step higher. Piles alternate sides and are spread evenly along z. **`facing: 'back'`** turns them towards someone coming along +z.
- **`sea` props `x`, `y`, `z`**: an offset, so a small sheet can follow someone.
- In Pursuit: `pursWalls` are piles of 5 TVs from 17 m to each side (the car's limit is 8.5 m), `pursTVs` is the background, `pursCeiling` follows the car, the statues are black against a red band of sky, and from 108.51 s only the executioner's mask is left.

### Pictures on the TVs (`scatter`, shape `tv`)

The TVs' screens can show pictures instead of plain light. `screenImage` is one sheet of 4:3 cells: each row is a scene (`screenRows`), its columns the frames of a short loop (`screenCols`). `screenColor` tints them, and `glow` and `sweep` still light them.

- `pictures` (0..1): how many of the TVs show them; the rest stay plain (0 = off).
- `channel`: −1 = each TV its own scene; 0, 1, 2… = every TV that row.
- `frame`: the loop's clock, in frames (`t * 6` = 6 per second). Each TV starts at its own point of the loop.

It costs one texture read per screen pixel and no extra draw call. In frame times with and without pictures (Pursuit, 1024×768) the difference was smaller than the noise.

**Pictures that read small**: black silhouettes on a pale ground, one subject per cell, filling it. Keep `glow` near 1: at 1.5 the bloom ate the heads. A nearby TV is about 140 px wide in a 1280 px picture.

**In Tentación** (`assets/ui/tv-scenes.webp`, 4 × 5 cells, 42 KB, drawn from the piece's own characters and icons): the kiss, the martyr texting, her running, the heart beating, the eye. Each TV has its own scene until the beat at 107.54 s; then all of them show the kiss, one second before the executioner's mask. The kiss is the silhouette of Risk's statue, not of the couple in the cemetery, whose difference in height read as an adult with a child.

### Sounds: the player plays the song (`engine/sounds.js`, Studio → Sounds)

`piece.json` → `"sounds": { "root": "A3", "scale": "major pentatonic", "duck": 0.2, "list": [ … ] }`. Each sound has:

- `when`: a formula. The sound plays each time its value **goes up**: false → true, or a counter (`longing.lit`).
- `note`: a formula, the step of the scale (0 = the root; with five notes, 5 = an octave higher).
- `voice`: `bell`, `pluck`, `pad`, `bass`, `drum`, `breath` (the last two have no pitch). All synthesised, no files.
- `gain` (formula), `length`, `space` (reverb).
- `snap`: `none`, `beat`, `half`, `quarter`. The sound waits for the next one of those, or plays at once if it is up to 0.06 s late.

`duck` is how much the song dips under each sound: a mastered song is already at full level, and anything added on top clips. Sounds are silent in previews, with `?muted` and while the piece is being simulated; pausing cuts them.

**A sound that can be foreseen** (a call on the beat, not an answer) should be asked for a little early, with `snap`. If its formula fires on the beat itself, it is heard about 50 ms late (one frame plus the audio output's latency). `floor((beatIndex() + beatPhase() + 0.4) / 2)` goes up 0.4 beats before every other beat.

**Finding the scale**: keep the sustained part of the sound (median filter along time), take spectral peaks and add them up per note. In Longing the five strongest notes are A, B, C♯, E and F♯ in almost every 2 s window, so that pentatonic scale cannot clash with the song.

**Call and response in Tentación's Longing** (59.5–75 s):

- The tower calls on beats 1 and 3 of each bar: the next storey flickers and its note sounds softly.
- The player breathes in, and lets go. The storey lights up and its note answers on the next half beat; nine storeys climb nine notes.
- Letting go close to a beat (`grace`, 0.22 beats) adds the octave above. Missing it costs nothing. An overheld breath bursts with a low note.
- With the nine storeys done (six or more of them lit), the tower plays the melody back.
- `inhale` went from 1 to 0.85 s, so that one beat is enough to fill a storey.

Simulated players (lit / in time / burst): on the beat 9/9/0, breathing freely 9/3/0, always late 9/0/0, holding on 0/0/9, nothing 0/0/0. The outcomes did not change (`lit`, `burst`, `dim`). An answer waits 0.19 s at most.

### End screen, scene by scene (`ui.end.report`, Studio → UI → Scene by scene)

`"report": [{ "sheet": "longing", "marks": "longing.lit / 3", "text": { "lit": { "es": "{longing.lit} de 9 pisos…", "en": "…" } } }]`

- One row per scene: the title and icon of the chapter the sheet starts in, the text of its outcome, and 0–3 marks (`marks` is a formula, rounded down). The total goes above the rows.
- Texts can hold `{formulas}`; numbers are rounded.
- The icon is the scene's secret: lit if the player has found it. The rows take the place of the row of secrets.
- A click replays from that chapter and **keeps the scenes before it**: their outcomes and values come from the playthrough that just ended, so the final verdict is still right. The scenes from there on are played again.
- In Tentación each mark rewards resisting: silence in Provocation is worth 3, any answer 1; going after the heart in Pursuit, 1 at most.

### End screen: unfolding and asking first; louder sounds

- **`ui.end.reveal`** (seconds, 0 = at once): the end screen unfolds line by line: title, text, total, each scene and its marks. With reduced motion set in the system it appears at once.
- **`ui.end.confirm`**: a click on a scene asks before replaying it. Esc, Cancel or a click outside closes the dialog.
- **`duck` per sound** (`sounds.list[].duck`): how much the song dips under that sound; without it, the block's own `duck`.
- **Check a sound against the song, not alone.** In Tentación the tower's call played at −30 dB under a song at −11 dB, in the same register, and could not be heard. It is now a pluck from A4 up, at −13 dB, and the song dips 0.3 under it. Holding both buttons starts a breath of air.
- The piece ends one second later (205.7): the fade runs from 203.8 to 205.3.

### A quiet closing shot (`frame.open`, `frame.grain`)

- **`frame.open`** (0..1, binding): opens the black bars of `frame.aspect` to the whole screen, at any screen shape. Lowering `frame.aspect` itself would close the picture from the sides on a wide screen.
- **`frame.grain`** (binding, default 1): multiplies `ui.grain`, the grain laid over everything. The look's own `grain` is separate.
- In Tentación (197.6 → 205.7) the sparks, ash and embers go out over the last bars of the dance. In the pause between phrases (200.55) it cuts to `quiet`: only sand, horizon, the sun right behind her and her shadow, with its own look (`quietLook`: no grain, no vignette, little bloom). She lowers her arms and stands still.
- The light follows the verdict (`verdict.score`): the sun stays with "Libre", dims with "Entre dos aguas" and night falls with "El bucle".
- `dance` now focuses on her (`focus` 3.4). A static shot with `focus` 0 focuses on the point it looks at, which here was 20 m behind her.

## Sound effects that last, instructions as titles, closing the circle

- **Sounds**: `loop: true` makes a sound last while `when` is true, with `gain`, `note` and `pan` followed live (it stops on pause, on a jump and at the end). Loop voices: `engine`, `wind`, `grind`; there `note` is how hard it works (0..1). New one-shots: `mallet` (soft, sits inside a song), `pop`, `step`, `tick`, `swish`, `hit`, `stone`, `crash`. Every sound also has `pan` (formula, -1..1) and `tone` (0..1, lower = muffled). Studio → Sounds: "Lasts while true", Pan, Tone; Listen previews loops too.
  Levels: measure against the song. In Tentación the song is about -11 to -15 dB rms; Longing's notes peak near -16, the engines between -19 and -27.
- **`chapters[].call`**: the big word's own text (what to do); the title stays in the timeline and the results. Long texts break into 2-3 lines when that makes them bigger. Give it time before the mechanic starts.
- **Cues with a condition**: `when` on any cue ("only if" in the cue panel): skipped if false when its time comes.
- **Avatar** `legOutL` / `legOutR`: a leg open to the side (0..1).
- Tentación opens on the original's lunge and ends in the same pose and framing: under 6 points the sun sets and the last shot is the opening's own (`loop`); from 6 points she keeps the pose on the beach with the sun up.
- The `end` cue must come before the audio ends (205.8 s in Tentación), or it never fires.

## Sounds: chords, a rising swell, and what small speakers can play

- `chord` ("0 2 5": more steps on top of the note) and `strum` (seconds between them); voices `glass` (plucked, shining) and `message` (a phone's two notes); loop voice `swell`: in tune, its note glides through the fractions, so it can rise while a button is held. `tone` is now a formula too. All in Studio -> Sounds.
- Longing: holding raises the swell an octave up to the call's note; letting go answers with a strummed chord and a bass note on the next quarter; in time, an arpeggio on top.
- Set levels by what is heard **above 300 Hz**: laptops and phones play little below that. In Tentación the song is about -18 dB rms there; effects sit between -20 and -13. The engine voice is driven so its body is at 400-900 Hz.
- Player sounds go through a limiter.
- Tentación's last part is now two chapters: Collision (143.5) and Outro (180.4).

## Assisted start: the mechanic shows how it is played

- Sheet field `assist: { while, left, right }` (Studio -> Sheets: "Plays itself while"): while the formula is true the sheet presses its own buttons (empty = the autoplay formulas), lighting the side indicators. The player's first press takes over for good. Skipped if a button is already held, and in the `auto` simulation.
- `assist` inside the sheet's formulas = it is playing itself now. Use it so its presses don't count towards secrets (`assist ? presses : presses + 1`).
- Not for choices (Provocation): it would choose for the player.
- Tentación: all but Provocation, 1 to 3.4 s. Escape also has `grace` (1.8 s at an easy pace) and a slower chaser ramp: starting to press 3 s late can still be won.
- Put the big word before the mechanic, so it doesn't cover the example.

## Sound versions: choose by ear

- A sound's `take` ("Guitarra") makes it part of a version: it only plays while that version is in use (`sounds.take`; Studio -> Sounds: "Version", "Version in use"). Sounds without it always play.
- `?debug&takes&from=57` in the player's address: buttons (or keys 1-9) switch versions while playing, and the arrow repeats from there.
- New voices: `nylon` (Karplus-Strong guitar string), `choir` (one-shot, or a loop whose tone opens the vowel), `switch`, `heart`, and the loop `hum`.

## A turn halfway through a scene

- Chase shots: `ground` (a terrain) and `clearance` (m). The camera stays above the terrain and rises when a dune would hide the target; without `ground`, nothing changes.
- Terrain: `calm` (x the height), `calmFrom` and `calmOver` (m along it): dunes that die out into a plain.
- End screen rows: `title` replaces the chapter's title (a sheet that spans two chapters).
- Tentación used it for a wave of limousines; replaced by the drive over the body (below).

## Driving over a body (terrain from a model)

- Terrain `model`: an upright .glb laid on its back; the ground takes its shape (feet first, head at the far end). `modelSize` (width, relief, length in m), `modelAt` (where the feet are), `smooth` (m of sand rounding). `height` / `feature` are then the dunes on top. `castShadow` off for hills much bigger than the shadowed area.
- Formulas: `ground("terrainId", x, z)` = height of a terrain (0 off its edges), for slopes, jumps and falls.
- Tentación, Collision (sheet `limo`, 151-179.8 s): the pursuer lies as a 790 m white landscape; the car enters between the thighs and climbs belly, chest, neck and head. No obstacles: the slope drags the car down (`grav`, `grip`), crests make it jump (`weight`, `air`, `lands`), and below `edge` x the crest's height it falls (a hit) and climbs back. The only limousine comes over the forehead at the end: the crash.
- Longing's sounds are now one version: the choir (Voz) with the hum and switches of the lights (Luces). The other versions are in git (commit 6bd6bb4).

## Driving feel on sand

- Vehicle `hug` (0-1): it rolls with the slope it drives across; in the air it lets go of the ground's shape (then `pitch` can follow the jump).
- `dust` (engine/sand.js): puffs behind a target. `rate` per second, `side`, `light`, `opacity`; `puff` is a counter that fires a burst each time it grows (landings).
- `tracks` (engine/sand.js): tyre marks on a terrain; `press` 0 while in the air.
- Terrain `fill` / `fillWidth` / `fillFrom`: sand fills the gap down the middle of a lying figure (otherwise the gap between the legs is a gorge no car can leave). `breathe` (prop): the relief swells and everything on it rises.
- Terrain `sway` / `swayLength` / `swayFrom`: the figure lies curved like an S (the formula of its middle line is in the prefab's comments).
- Terrain `detail` / `detailSize`: brings out the lying figure's anatomy; `bare`: the dunes only lie around it. Keep `modelSize` in the model's own proportions or it stops reading as a body.
- Terrain `ripples` / `rippleSize` / `grain`: wind ripples and specks on the sand, seen from near: they are what gives speed on a smooth hill.
- `buggy` (`engine/buggy.js`): a tube-frame dune buggy with real suspension. Each wheel finds the ground by itself and the frame hangs from springs (`stiffness`, `damping`, `travel`, `lean`); its `y` is the height above the ground, where the wheels drop.
  - `attach` / `attachPart`: it drives over a character's body part instead of the ground (no suspension), a toy car on a blindfold. `lightColor` / `lightIntensity`: a lamp over it, so a dark car reads in a dark world (0 = none).
- Tentación, Pursuit: the car is the same buggy as in Collision (also the toy on the blindfold), and its sheet drives the same way: `steer` turns `yaw`, the tyres follow (`dir`), the difference is the `slip` (drift → `boost`, spray, tyre noise, roll). Letting go keeps the heading (`straighten` is weak). Near the sides (`edgeFrom` → `wall`) the car is turned parallel instead of stopping dead. Shots: `pursChase` (high), `pursQuarter`, `pursLow` (behind the wheels); one cut per bar, always looking where the car drives. The heart bursts at the nose of the car, small, or it would cover the low shot.
- Terrain `lift` / `liftAt` / `liftOver`: raises a stretch of the lying figure (bent knees). `folds` / `foldSize` / `foldAt`: soft folds across it, like cloth, with a long way up and a short way down: ramps.
- Chase shot `heave`: the camera follows the target up and down with a delay, so jumps and landings show in the frame.
- `mist` (`engine/clouds.js`): a sea of clouds lying over a terrain (`low` to `high`); hills stand out of it with no hard line. Sky `clouds` / `cloudSize` / `cloudColor` / `cloudShade` / `cloudSpeed`: clouds painted on the dome.
- Terrain `reach` / `farHeight`: the ground goes on past its edges as far dunes (only to be seen). `cavity` / `cavitySize`: hollows darker, crests lighter: on a white, smooth surface a bump that cannot be seen feels like an invisible collision.
- Terrain, a figure as the ground: `armsOut` / `legsOut` pose a rigged model (deg) before it is laid down; `sculpt` works bumps and hollows into it by hand (`x z width length height; …`, mirrored when x is not 0); `road` (`z x width; …`) keeps a soft lane through that detail, `roadSmooth` m smooth, so the shape can be sharp and the drive soft; `polish` evens out the light on steep sides.
- Tentación, Collision, body: the model has almost no anatomy of its own, so chest, ribs, belly, hips, knees, chin and face come from `sculpt`. If `legsOut` changes, move the lane and the sheet's centre line (`leg`, `shin`) with it: off centre, the car falls for no visible reason.
- Shot type `pass` (roadside): the camera is planted `ahead` / `side` / `height` of a moving target when the shot starts and pans as it goes by (`aimLag`: the operator's delay; `again`: planted anew once it is that far past). Every shot type has `handheld` (degrees).
- Terrain `creases` (`x z x2 z2 width depth; …`): cloth creases on both sides. Keep them off the driving lane: the car feels them as blows. `shade` / `shadeFrom` / `shadeSoft`: shadows the relief throws on itself, worked out once when it is built; point `shadeFrom` the same way as the key light.
- Tentación, Collision, camera: like a driving game's cinematic mode. The chase shot is home; other angles (`outLow`, `outQuarter`, `outWheel`, `outSide`, the crane) take turns. Every one of them looks the way the car drives: shots from the front looked good but made it undrivable on the narrow parts. The sheet's `cine` marks the angles where falling costs no health; move its times with the cues.
- Moving moments (`engine/retime.js`; Studio → Project → Move moments, or `studio.retime([[58, 57.74], …])`): moves song times together with everything that uses them: cues, chapters, formulas over `t`, sounds and shot lengths; what lies between two pairs moves in proportion. `studio.cutsToBeats()` gives the pairs that put every hard cut on its nearest beat. It returns `left`, the formulas that still hold other numbers: check values computed from two times by hand.
- Tentación, tempo: the song runs at a steady 104.0 bpm, first beat at 0.07 s (`analysis.json` uses the fixed grid; the tracked beats said 107.1). Every hard cut sits 20 ms before a beat, on a strong hit when one is near; blended shots don't need to. The ribbon transition (89.5–97.5) moves as one block.
- Vehicle prop `lining`: 2 = by day (the ceiling in the interior's colour, the seats lit); 1 = a dark, closed cabin; 0 = none.
- Avatar prop `hands`: the size of the hands (1 = its own), for cartoon fists in front of a wide lens. `grip` can also be a vehicle (its steering wheel) or another avatar.
- Vehicle prop `lost` (rubber cars): a wheel is missing (1 front left, 2 front right, 3 rear left, 4 rear right).
- Chase / path `carried` (m): close beside a fast target, whatever is nearer than this travels with it, so the motion blur leaves it sharp and only smears the rest.
- Chase `lowSide`: filmed from whichever side the ground is lower on, so the car stands out against the sky.
- A car whose sheet reads `ground()` must be drawn exactly where the sheet samples it: the entity's `position` is added to its x / z. Collision's buggy was drawn 20 m ahead of its physics for weeks: every bump came late, as if from invisible obstacles.
- Tentación, Collision, contact: the ground holds the car like a firm spring (`stiff`, `soak`), so slopes do not kick it and it does not hop by centimetres. A fall counts only when the car itself sinks below `edge` × the crest (`h`, not the ground under it); it is then dropped back on the middle line in one cut, never dragged.
- Tentación, Collision, look: follow the original video: a tiny buggy (`scale` .55) on a huge smooth body, white haze, dark sky, a horizon that leans with the slope (`limo.bank` in `frame.roll`). No ripples, no speed lines. In the air the nose turns but the path does not, so the car lands sideways and bites.
- Tentación, Collision, route: up the right shin (`z0`, `leg`), the thigh, the belly, the chest and the face, where the limousine waits. After a fall the car is carried back up over 2.6 s and cannot be hurt again for 3 s.
- Tentación, Collision, steering: the keys turn the heading and letting go keeps it (`straighten` brings it back slowly); nothing ever turns the car by itself. The challenge is following the body's curves. The car travels where `dir` points, which follows the nose late (`tyres`): the difference (`slip`) is the skid, and holding it earns speed (`boost`).
- Tentación, Collision: steering uphill keeps its grip (gravity x0.45), landings press a spring (`sus`) and shake (`thump`), `pace` keeps the crash over the head; in the song's pause `outCrane` rises to show the whole body.

## KIZAO (MILLENNIUM PARADE) — street chase test

First playable slice of the KIZAO adaptation: `experiences/kizao/`, song time 58–86 s (the video's 1:00–1:24).
The song is not in git (`experiences/*/song.*` is ignored); put `song.mp3` in the folder locally. Rights are needed before it is published.

**New in the engine**
- **`street` prefab** (`engine/street.js`): a Japanese back street generated from a `seed`. It has:
  - low buildings, with `floors` (fewest / most storeys) and `depth`; `alleys` sets how often there is a gap between them;
  - shopfronts with shutters, lit shops and vending machines;
  - balconies, AC units and awnings;
  - vertical signs and signboards (`signs`, `signColors`) with abstract glyphs (not real writing);
  - utility poles with sagging wires (`poles` = spacing);
  - stairs with handrails wherever the height `profile` (`"z:y, z:y"`) is steeper than `stairSlope`.
  - It follows the same centre line as `road` (`amplitude`, `wavelength`, `calmFrom/Length`), measured from its own `position`.
  - Its **obstacles** (crates, bins, barriers, cones) sit at `z = obstacleStart + i·obstacleGap` and `x = centre(z) + side(i)·obstacleOffset`, with `side(i) = fract(sin((i+1)·12.9898)·43758.5453) < 0.5 ? -1 : 1`. A sheet uses the same formulas to detect hits. The prop `knocked` is a bit mask: bit i set means obstacle i is gone. `glow` controls how bright windows, shops and signs are.
- **`vehicle.kind: sedan`**: an 80s three-box saloon (4.7 m) with chrome bumpers, quad headlights and red tail lights. Its glass takes `windowColor`, so dark glass works.
- **`vehicle.ground`** also accepts a `street`. The car follows its height and pitches on the stairs.
- An entity parameter's `of` can be a list of types.

**How the slice is built (Studio only)**
- **Scene**:
  - a sunny afternoon: sky at `dawn` 1 with blue top and cream horizon, a high warm `moonLight` with shadows, and a strong hemisphere light;
  - `street` 660 m long at z −100, with stairs up and down (`0:0, 265:0, 290:7, 312:7, 336:0`) and 16 obstacles every 25.1 m (two beats at the car's speed, 105.3 BPM);
  - a white `sedan` (`car`) and a glowing glass sedan (`alien`) chasing it;
  - `burst` for crashes, `streaks` for speed lines;
  - a `look` with grain 0.28, vignette 0.4 and motion blur 0.8.
- **Sheet `drive`**:
  - The same hold-to-steer driving as Tentación (`steer`, `yaw`, `spd`), kept between the walls of the street.
  - It computes the nearest obstacle (`i`, `oz`, `ox`) with the street's formulas, and on a hit sets its bit in `knocked`.
  - A hit slows the car and lets the glass car close the `gap`; with no hits the gap recovers.
  - `bump` shakes the car on the stairs.
  - `auto` steers to the side opposite the next obstacle (0 hits in `?sim=auto`).
  - Endings: `clean` (no hits), `scraped`, `caught`.
- **Cues** (on the beat):
  - 58 tyre-level shot as the car rushes past;
  - 60.06 a chase shot that swings from the front to behind;
  - 62.34 driving starts;
  - 69.77 low shot as the car climbs the stairs;
  - 72.48 the car flies down the stairs towards the camera;
  - 80.36 side tracking shot along the shops, with whip pans in and out;
  - 84.27 the camera tilts up to the sky and the exposure burns to white (the "Dream Detected" part comes next).

### KIZAO street polish (compared frame by frame with the video)
- **`sky.reflections`** (0 = off): the sky is rendered into an environment map. Chrome, glass and paint reflect it at that strength, and the map is redone only when `dawn` moves noticeably. Keep it low (≈0.35): it also lights up every surface and flattens the image.
- **`vehicle.metalness` / `roughness`**: the paint finish. Metalness 0.8–1 with roughness about 0.2 gives chrome.
- **`vehicle.kind: coupe`**: a 70s fastback (4.6 m): long hood, roof sloping to the tail, single wide headlights.
- **`street`**:
  - `roof`: red tiles on eaves, parapets and over the shops;
  - `whiteSigns` + `signInk`: white signs with coloured letters, like the video's red-on-white;
  - `plants` + `greenery`: potted plants by the shops, bushes on roofs and pots all the way up the stairs.
- **In KIZAO**:
  - Weathered beige, grey-green and wood walls with red tiles, and mostly white signs with red letters.
  - Teal shadows and warm highlights (`look.shadows` #9fd0c8, `highlights` #ffe0b0, contrast 1.25), with a weak fill so the shadows stay deep.
  - The pursuer is a chrome `coupe` driving 10 m behind (bumper to bumper, as in the video). Each hit brings it 3 m closer; the endings are `scraped` if the gap stays above 4 m, otherwise `caught`.
  - The low shot of the stairs lasts until 74.62, so both cars are seen coming down.
  - From z 390 a second `street` (`avenue`, 13 m wide, 3–8 storeys) takes over: the alley opens onto the wide empty avenue of 1:22. The sheet straightens `roadX` there and widens the walls.
  - `frame.flash` whites out the end (84.9 → 85.9).

### KIZAO dream, part 1 (1:24–1:41)
- **`frame.mirror`** (0 / 1, binding): the finished picture with left and right swapped (signs read backwards, as in a flipped take). Only the picture: controls are not swapped, so keep it to scripted shots.
- **`frame.ink`** (0 / 1 / 2, binding): an impact frame. The picture becomes two flat inks torn by strokes that burst out of one point; 1 = dark on light, 2 = swapped. `frame.inkX` / `inkY` (0..1) say where it bursts from, `frame.inkDark` / `inkLight` are the inks. Give it to a hit for one or two drawings (about 0.04 s each), never longer, and not on the frame of a cut. Off when the system asks for reduced motion.
- **Acting layer** (`engine/acting.js`, avatar params `frames`, `push`, `follow`, `inertia`, `life`, `smear`; all 0 = off): animates on top of the clip, as in a hand-made animated film. `frames`: poses held, so many a second (12 = on twos) while the camera and the world stay smooth; `push`: each pose further from the average one; `follow`: joints arrive late and overshoot; `inertia`: the body leans and folds against what carries it, and squashes on bumps; `life`: breathing, head poses led by the eyes, blinks, small faces; `smear`: a fast hand pulls its forearm long for one drawing. The props of the same names (default −1 = the param) change them shot by shot, except `smear`. A `headModel` on the avatar follows its drawings, glances and faces. What a camera follows (`head`, `chest`) stays on the calm pose of the clip.
- **`frame.fisheye`** (0..1, binding): a barrel lens in the final pass, where the centre swells and the edges bend. Pair it with `frame.zoom` > 1 for a wider view, and with a shot `toRoll` of 3.14 to turn the world upside down. It is off with `?nofx` and costs nothing at 0.
- **`street.obstacleKind`**: `mixed`, or a single kind: `crate`, `bin`, `barrier` or `cone`. A fifth kind, `roadblock`, is a Japanese road-closed barrier (yellow and black striped bar on posts, round red sign) as wide as `obstacleWidth`.
- **Sheet variables can start from another sheet** (`x: drive.x`, `z: drive.z`): the dream carries on exactly where the street chase left off.
- **In KIZAO** (`dream` sheet, song 84.27–101.6):
  - **84.27, "DREAM DETECTED".**
    - A live warp into a second look, `dreamLook` (saturated, cool shadows, strong bloom), and fisheye 1 with zoom ×1.7.
    - New rule: the steering wheel is reversed (`flip = -1` until 92.06).
  - **92.06, the rule flips again: "Smash the barriers!"**
    - Six `roadblock`s alternate sides on the `avenue`, two beats apart. You have to steer *into* them.
    - Each smash sends out yellow and black pieces, briefly speeds the car up and pushes the chrome coupé back.
    - Each barrier missed brings it 3 m closer.
  - **98.62, the ramp.** The avenue rises 7 m over its last 40 m (`profile`) and ends. Shot from below as the car flies over the camera against the sky.
  - **100.36**, a view over the hood into the sun while the car flies (lift 7, gravity 3). It fades to white at 101.6.
  - Endings: `lucid` (5–6 barriers), `dreaming` (2–4), `woken` (0–1). `?sim=auto` smashes all 6; with no input you smash none.
- Next part: the flight among the clouds, with floating cars and cones, the chrome woman dancing on a car and the red sphere (1:41–2:00).

### KIZAO dream, part 2: the flight (1:41–2:00)
- **`debris` prefab** (`engine/debris.js`): things floating in the air that tumble slowly: toy-like 70s cars, cones with a white band, crates, panels (`kinds`, `colors`, `tumble`, `wobble`).
  - Item i sits at `z = start + i·gap`, `x = side(i)·offset` (same `side(i)` as the street obstacles) and `y = (fract(sin((i+1)·78.233)·43758.5453) − 0.5)·ySpread`, all from `position`.
  - Bit i of `knocked` hits item i. The last one hit flies off spinning (`kickTime` = seconds since the hit); earlier ones are gone.
- **Engine fix (`sheets.js`)**: when one input sheet hands over to the next while a button is held, the new sheet now sees it as held (from the moment it starts). Before, it read as released until pressed again. This affected players holding a direction across sections, and the autoplay.
- **In KIZAO** (`fly` sheet, 101.6–120.58; it carries on from `dream`'s position, height and gap):
  - **101.6, out of the white.**
    - The car flies over a sea of clouds (`sea` with white and pale-blue crests, under a second, almost clear fog `dreamFog`).
    - A cruise height of about 11 m.
    - Six `debris` items in the car's path, two beats apart. Steering dodges them; each hit costs 3 m to the chrome pursuer and gives an aberration hit.
  - **105.64, the chrome woman.**
    - A `character` with the `dancer.glb` model (a copy of the Tentación mannequin, standing in for the video's character), metalness 1, rough 0.14.
    - She dances `bellydance` on top of a floating sedan, with an orbit shot around her.
    - At 108.52 a low shot frames her against the giant red sphere (`primitive` sphere, unlit, 170 m).
  - **110.18, the landing.**
    - A live warp to an expressway between towers (`street` `expressway` at x 3000, 12 m wide, 6–14 storeys).
    - The car drops from 45 m to touch down at 113.62. Its lateral position `lx` starts 6 m off-centre and is steered in the air (range ±9 m). It bounces on landing.
    - `landX` records where it touched down: inside ±4.5 m is a good landing.
  - **113.62–120.58.**
    - Top-down shots of the two cars.
    - The chrome coupé comes level (`alien.z = car.z − max(0, 119.39 − t)·2.5`), and a front shot at 119.39 shows them side by side, as at 2:00 in the video.
  - Endings: `clean` (no hits and a good landing), `landed`, `rough`. `?sim=auto` gets `clean`; with no input the car hits all six and lands off the road.

### KIZAO fire dance (2:00–2:19)
- **`fire` prefab** (`engine/fire.js`): flames rising from an area (`area`, `height`, `rise`, `sway`, colours `core` → `body` → `tip`).
  - Hundreds of additive sprites animated on the GPU, in one draw call.
  - `attach` puts it on another entity (a car, a character), with `position` as the offset from that entity.
  - `scale` grows the whole fire (0 → 1 = ignition) and `glow` sets the brightness.
- **In KIZAO** (`duel` sheet, 120.58–139.31; it carries on from where `fly` landed):
  - **120.58, the fire.** The chrome woman's car (×2.2) bursts into flames (`carFire` attached to `fireCar`, `scale` 0 → 1 over 0.8 s). She keeps dancing on the roof while it floats ahead of and above the expressway. The flames pulse with `kick(4)`, and an orange `pointLight` follows her.
  - **The duel, door to door.** The chrome coupé rides on your left and rams 7 times, every 4 beats from 123.48 (`R0 + k·P`, with `P` = 2.27).
    - **The tell:** it pulls away (`wind`, 0.85 s before the hit), then lunges in (`lunge`, 0.28 s).
    - **To block, press towards it in time** (`held(0) && heldFor(0) < win`, a press started less than 0.5 s before the hit). It bounces off, and you get sparks and a small shake.
    - **If you don't block,** it shoves you towards the right-hand guardrail (`vx = -push`), with a bigger shake.
    - The camera only cuts right after a hit, never during a tell.
  - **137.65, the bazooka:** a front shot of the coupé, which now carries a bazooka (a `primitive` cylinder `attach`ed to it). At 138.71 it fades to white while pink petals fall (`motes` with negative `rise`), as in the video.
  - Endings: `king` (6–7 blocks), `standoff` (3–5), `shoved`. `?sim=auto` blocks all 7; with no input you block none.
- The song is now in the repo, used under fair use (see `.gitignore` and the page description).

### KIZAO shootout (2:19–2:40)
- **The `marker` prefab gains a `shape` param**: `diamond` (the HUD ◇→, as before) or `crosshair` (a ring with four ticks pointing in). Lay it flat with `tilt` 0.25 to mark a spot on the ground, or keep it upright as a gun sight.
- **In KIZAO** (`shoot` sheet, 139.31–160.38; it carries on from `duel`):
  - **139.31:** the white flash with petals fades out to a shot looking back over the roof at the coupé (`mirrorBack`). The image stays overexposed (`frame.exposure` 1.3) for the whole section, like the bright, washed-out look of the video.
  - **Rockets (142.47–151).** The coupé fires 4 bazooka rockets (`rocket` with a `trail` of smoke), every 4 beats. The camera sits behind and above the coupé, so you see each rocket fly towards you.
    - Each rocket aims at where you were when it was fired (`tx`). A red crosshair on the asphalt marks the spot.
    - You have 1.15 s to steer more than 1.6 m away. If you do, the rocket flies past and explodes ahead. If not, it hits you: explosion and a strong shake.
  - **Firing back (151.46–157.63).** The camera leans out of the passenger window upside-down (`roll` π), as the singer does in the video. A sight sweeps across the coupé (`ret = amp·sin(2π(t−S0)/sweep)`).
    - **Any button fires** (`onPress`, with a 0.3 s cooldown). A shot hits if the sight is within 0.55 m of the target, and you see a muzzle flash and sparks on the chrome.
  - **157.63, bullet time:** a white flash, then everything slows to 10 % (`slow`). The camera rides behind the last bullet all the way to the coupé.
    - It hits only if you scored at least 3 hits with at least half your shots (`lethal`). Mashing the button doesn't work. A hit gives sparks and a flash; otherwise the bullet goes wide.
  - Endings: `hitman` (lethal and no rocket hit you), `gunfight` (lethal), `outgunned`. `?sim=auto` gets `hitman`; with no input all 4 rockets hit you and you never fire.

### KIZAO climax (2:40–3:14)
- **`motes` gains `x`/`y`/`z` props** that move the whole box, so petals, ash or sparks can stay around a moving car (`petals.z = car.z − 693`).
- **In KIZAO** (`climax` sheet, 160.38–194.06; it carries on from `shoot`):
  - **160.38, the explosion.** The bullet hits: a large `burst` (`bigBoom`) and a flash. The coupé catches fire (`alienFire`, a `fire` attached to it) and keeps chasing.
  - **163.49–166.39, slow motion.** The car slows to 25 % (`slow`) under falling petals, with an orbit shot as in the video.
  - **166.39, the fire wall.** You drive through a wall of fire 14 m wide and 8 m tall (`fireWall`, placed where the car will be 1.4 s later).
  - **167.51–181.15, the struggle.** The burning coupé locks onto your side.
    - **Alternate left and right fast** (`altRate(1)`) to fill the bar (`ui.bar` = `push`, +0.025 per alternation per second, −0.06/s drain). About 8 alternations per second fill it in roughly 7 s; slower than about 2.5 never fills it.
    - When the bar is full, it smashes into the guardrail spinning, with an explosion (`crashBoom`).
  - **181.15–192.39, the charge.**
    - **Hold both buttons** to charge the nitro (`charge`, full in 2.5 s; it drains if you let go). A blue `fire` burns at the exhaust and the same `ui.bar` shows the charge.
    - **Release on the final hit (192.39, ±0.22 s) with a full charge** for a perfect jump.
    - The expressway ends in a ramp (`profile 1850:0, 1892:7`) over a city 30 m below (`cityBelow`, a second `street`). The car flies with lift 11 (perfect), 6 (released early or late) or 2 (no charge). At 193.4 it fades to white.
  - Endings: `legend` (the struggle won and a perfect jump; the title is キザオ), `escape` (one of the two), `wreck` (neither). `?sim=auto` gets `legend`; with no input you get `wreck`.
- **The whole video is now playable from 1:00 to 3:14:** street, dream, flight, fire dance, shootout and climax.

### KIZAO intro and highway (0:00–0:58)
- **`debris.upright`**: no tumbling or bobbing, and every item faces +z. Use it for traffic on a road: move the whole group with `z = speed · t`, and items hit with `knocked` still fly off spinning.
- **In KIZAO** (`cruise` sheet, 0–57.9; the song now starts at 0):
  - **0–18.24, intro.** An elevated highway (`hwRoad` asphalt with dashed lines, low walls, `hwCity` 26 m below) runs towards a giant red sphere (`introSun`, kept 750 m ahead of the car so it never gets closer). It fades in from black (`frame.fade`), with a wide shot, a side tracking shot and a hood shot towards the sphere. You can already steer.
    - The credits appear as toasts on the beat: RAUW ALEJANDRO (20.05), TAINY (22.34), MILLENNIUM PARADE (27.41).
  - **18.24–37.5, traffic.** Eight cars (`traffic`, an upright `debris`) drive at 12 m/s in two lanes (±1.6 m), so you overtake one every ~2.3 s. Car i sits at `D0 + i·G + V·(t − T0)`, the same formula in the sheet, and hitting one sends it flying.
  - **37.48–52, the chrome coupé.** It arrives from behind (`alienArrive`) and swings at you 5 times.
    - **Each swing aims at where you were 0.85 s before the hit** (`tx`). Move more than 1.8 m away to dodge it.
    - Between swings it rides on whichever side has room (`sgn`).
  - **55.48, the drift.** A side shot as the car fishtails, then the cut to the back streets (58, the tyre shot): from there it carries on as before.
  - Outcomes: `smooth` (no hits), `bumpy` (≤ 3), `battered`. `?sim=auto` gets `smooth`; with no input you hit all 8 cars and take all 5 swings.
- **KIZAO is now playable from 0:00 to 3:14.**

### KIZAO outro and publishing (3:14–3:40)
- **`ui.cards` + the `ui.card` binding.** Full-screen title and credit cards, with no code per piece.
  - Each card is `{ title, outline, lines: [...], dark }`:
    - `title`: big text in the title font and accent colour.
    - `outline`: huge outlined letters under the title.
    - `lines`: small centred credits. Write a line as "Role — Name" to light up the role.
    - `dark`: shows the card on black.
  - `ui.card` is the index of the card to show (−1 = none); cards fade in and out.
  - Texts can be `{ es, en }`.
- **In KIZAO:**
  - **194.06, the title.** The jump freezes into slow motion (the `climax` sheet's flight time `ft` and speed drop to 5 %) while the camera orbits the car over the city among petals. The card キザオ / KIZAO stays on screen until 203.34, as in the video.
  - **203.34–215.3, the credits** on black, in two pages:
    - the song, the original video, the playable adaptation and the engine;
    - then the fan-adaptation and fair-use notice.
  - **215.3, the closing card:** BEAST ARTS · LUDOCLIP. The end card with your result appears at 220.6.
  - The toasts now fire only within 2 s of their time (`t > X && t < X + 2`), so starting halfway (`?from=`) doesn't fire them all at once.
- **Published:** KIZAO is in `experiences/catalog.json` as a featured ludoclip, dated 2026-12-14, with the fair-use notice in its description and credits.
  - It has a live preview (`preview: visualizer`, `ui.visualizer` 18.24–37.4: the red-sphere highway with traffic) and a cover and share image rendered from the piece itself.
  - It weighs 5.25 MB, within its 8 MB budget.

### World bend and film finish (KIZAO polish, part 1)
- **World bend (`engine/bend.js`).** The whole world curls ahead of the camera, driven by `frame.*` bindings:
  - `frame.bend`: the world curves up (+) or falls away (−) with distance, rising bend × d² / 100 m.
  - `frame.twist`: the world rolls around the view axis, in radians per 100 m (a corkscrew horizon).
  - `frame.coil` / `frame.coilUp`: roads snake sideways / up and down, in metres. Both together make a rollercoaster spiral.
  - `frame.coilLen`: the snake's wavelength. The waves are fixed in the world, so you drive through them.
  - `frame.bendStart`: the distance where the bending starts (default 12 m), so the car and what is near it stay true.
  - Every built-in mesh material is patched once, only if the piece's bindings name a bend target. Custom shaders (sky, particles, fire) stay straight.
- **Film finish (look entity):**
  - `halation`: red-orange light bleeding around bright parts.
  - `weave`: the frame drifting in the gate.
  - `gate`: rounded, slightly burnt frame edges.
  - `leak` prop: a warm light leak, which can be bound.
- **In KIZAO:**
  - The landing in the streets (1:50–2:00, as in the video's 1:53) curls into roads that climb and spiral into the sky, and the top-down shot gets a fisheye.
  - The barrel flight twists the horizon, the duel's road snakes, and under the title the city falls away like a small planet.
  - Both looks get halation, gate weave and the film gate.

### Third-person action (KIZAO polish, part 5)
- **Action poses on characters (mannequin):**
  - `punchL` / `punchR`: that arm thrown forward, the chest turning into it.
  - `crouch`: knees bent, hips low.
  - `spread`: arms wide.
  - `pitch`: the body tips forward round the hips (1 = flat, a dive).
  - `flip`: turns of a forward somersault.
- **Press cues in the UI:**
  - `ui.prompt`: a ring closes on a side's chevron (0 left, 1 right, 2 both; −1 none). `ui.promptK` (0..1) is how far it has closed: at 1 it lands on the chevron, and that is the moment to press.
  - `ui.balance`: a needle on a gauge (−1..1; below −2 hides it), with warning zones at the ends.
- **In KIZAO (3:01–3:12, the video's 3:02):** the hero gets out of the car. A new input sheet `onfoot` runs in five phases, each with its own control:
  1. **Grind** along the guardrail with sparks: keep the balance needle centred with A / D. Leaning too far is a stumble.
  2. **Jump** to the chrome coupé (which comes back burning) as the ring closes. On time, he does a front flip.
  3. **Fight** on its roof against the chrome thug: block each blow by pressing its side as the ring closes.
  4. **Hold the slide** (199.15 s): the burning car comes in sideways; press the left as the ring closes.
  5. **Grab the girl in the air** (199.62 s): any side as the ring closes. The moment he gets her is held for one two-ink drawing; a miss leaves them falling apart.
  - **Scoring:** each phase scores a point, 7 in all. The launch off the ramp at the drop now depends on that score, replacing the old nitro charge: 6+ is the full jump, which with the won struggle gives the best ending.
  - The auto-player scores 7 / 7; with no input the score is 0.

### KIZAO pulido, partes 3 y 4 — doble exposición y plano secuencia

- **Doble exposición (en cualquier plano):** campos `double` (nombre de otro plano), `doubleMix` (0..1) y `doubleMode`:
  - `screen`: lo claro del otro plano brilla a través, como dos exposiciones en un negativo;
  - `inside`: solo dentro de las sombras de este plano (una silueta rellena de otro mundo);
  - `mix`: fundido simple.
  El otro plano se filma a la vez desde su cámara, con el mismo look, y se superpone en el composite. El binding `frame.double` multiplica `doubleMix`, para abrirla y cerrarla en el tiempo.
  KIZAO: `rearAlien` lleva encima `portraitCam` (un retrato en un set negro en x = 5000) entre 143 y 148.6 s (2:24).
- **Plano tipo `path` (plano secuencia):** `keys` = puntos de paso `{ t, offset, look, fov, roll }` en los ejes del objetivo (x izquierda, y arriba, z delante). La cámara pasa por todos sobre una curva suave (Catmull-Rom); antes del primero y después del último se queda quieta. `lag` funciona como en `chase`.
  En el Studio se edita como una tabla de puntos, con "+ waypoint".
  KIZAO: `longTake` sustituye los cinco cortes de 160.38 a 181.15 por un solo movimiento alrededor del coche.
- **`frame.timeScale`:** cámara lenta para lo que las entidades animan con su propio reloj (fuego, motas, ráfagas, clips). Saltar o buscar no se ralentiza.
  KIZAO: `climax.slow` cae a 0.22 entre 161 y 166 s, y `frame.timeScale` la sigue: la explosión flota mientras la cámara rodea el coche.

### KIZAO pulido, parte 2 — escalas y planos

- **Vehículo `grow`:** prop animable que multiplica el tamaño del coche en el tiempo (un coche de juguete, un coche del tamaño de los edificios).
- **Efecto miniatura sin efecto nuevo:** un plano alto y lejano, con fov cerrado y `aperture` cerca de 1 enfocando al objetivo (`focus` 0), convierte la ciudad en una maqueta.
- **KIZAO, 4 inserts a tempo:**
  - `toyCity` (27.4–30.8): la ciudad en miniatura;
  - `ants` (125.8–127.5): el duelo desde 95 m de altura;
  - `wheelMacro` (131.3–133.1): a ras de rueda, con el rival al lado.

### Personajes con ropa, en los coches, y pelea dentro del cupé

- **Ropa (personaje con `model`):** `shirt`, `pants`, `shoes` y `gloves` (colores; vacío = piel) y `sleeves` (long / short / none).
  - Se pintan sobre el cuerpo según el hueso que mueve cada vértice: torso y brazos → camisa, piernas → pantalón, pies → zapatos, manos → guantes.
  - Cada personaje tiene su copia de la geometría, así que dos personajes con el mismo `.glb` pueden vestir distinto.
- **Accesorios, colgados del hueso de la cabeza y ajustados al cráneo del modelo:**
  - `hair`: none / short / buzz / bun / long, con `hairColor`;
  - `hat`: none / beanie / cap, con `hatColor`;
  - `earrings` y `chain` (oro);
  - `eye: cyclops`: un solo ojo grande, con `eyeSize`.
- **Ir en un coche:**
  - `ride` + `seat`: el vehículo y el asiento, en los ejes del coche (x izquierda, y arriba, z delante); `ride2` + `seat2` para otro coche;
  - prop `riding`: 1 = asiento 1, 2 = asiento 2, 0 = libre (fuera del coche);
  - prop `sit`: pose sentada, piernas hacia delante.
  El personaje se coloca justo después del coche en cada fotograma, así que nunca se queda atrás.
- **Vehículo `interior` (sedan / coupe):** un color de cabina vuelve hueca la carrocería: paredes laterales, capó, maletero, suelo, asientos delanteros, banco trasero, salpicadero y volante (conductor a la izquierda, +x).
  Los pilares pasan a ser postes laterales. `glass` (0..1) es la opacidad de los cristales: con ~0.3 se ve la cabina y la cámara puede entrar.
- **KIZAO, reparto:**
  - `hero`, el conductor (man.glb): camisa blanca, rapado, aros y cadena. Conduce el sedán hasta 181.15 y va en el asiento del copiloto del cupé durante la pelea.
  - `girl` (dancer.glb): gorro amarillo. Va en el asiento trasero del cupé hasta la explosión.
  - `thug` (man.glb): cromado y con un solo ojo. Conduce el cupé.
  - `fightInside` (`path`, 185.77–189.09): la cámara entra por la ventanilla, la pelea pasa entre los asientos y sale por delante justo antes de la explosión. El fuego del cupé se apaga mientras la cámara está dentro.

### Estilo anime: cel shading, contorno de tinta y caras dibujadas

- **Cel shading (parámetros del look):**
  - `toon` (0..1) activa el estilo; el prop `toon` del look lo multiplica, para fundirlo con un binding;
  - `toonSteps`: cuántas bandas de luz hay;
  - `toonShadow`: lo oscura que es la banda de sombra, como fracción del color;
  - `toonSoft`: lo suave que es el borde entre bandas.
  Parchea el fragment shader de los materiales iluminados (`engine/toon.js`, igual que `bend.js` con los vértices), así que las sombras, las luces de color y los bindings de color siguen funcionando. Los metales (metalness ≥ 0.8) conservan sus reflejos.
- **Contorno de tinta (look):** `outline` (grosor en px), `outlineColor` y `outlineDepth` (salto de profundidad relativo a partir del cual se dibuja la línea). Se hace en el composite a partir del depth buffer.
- **Caras anime (personaje):** `face: anime` dibuja ojos grandes (blanco, iris en `irisColor`, pupila, dos brillos, línea de pestaña gruesa con un remate en la esquina), cejas (`browColor`) y una línea de boca. No reciben luz, como en un cel.
  - `eyeSize` escala los ojos;
  - `faceDepth` ajusta lo que sobresalen del cráneo.
- **Rig:** los cuerpos con esqueleto ya no se ocultan por frustum culling; los límites eran los de la pose de reposo y desaparecían al saltar o al ir sentados.
- **KIZAO:**
  - `look` y `dreamLook`: toon 1, 2 bandas, sombra 0.5, contorno 1.3 px;
  - caras anime en `hero`, `girl` (ojos ×1.25) y `portrait` (doble exposición);
  - portada nueva con el estilo nuevo.

### Anime moderno (tipo Beastars / Trigger)

- **Look, cel shading moderno:**
  - `toonSteps: 1`: dos tonos, luz y sombra;
  - `toonShadeColor`: el tono de la sombra, que se desplaza hacia el frío (violeta o azul) en vez de oscurecer a gris;
  - `toonGradient`: cuánto degradado real se conserva dentro de cada banda;
  - `toonRim` y `toonRimColor`: luz de contorno nítida;
  - `toonSpecular`: brillos recortados como formas.
- **Look, contorno:** con `outlineTint` (0..1) las líneas toman un tono más oscuro del color que rodean en lugar de tinta negra (líneas finas de CG actual).
- **Personaje:**
  - `headScale`: tamaño de la cabeza;
  - `slim` (0..1): cuello, cintura, brazos y piernas más finos, escalando los huesos;
  - con `face: anime`, las normales de la cabeza se curvan hacia una esfera, así la cara se ilumina lisa (sin nariz ni labios marcados por la sombra), como en el CG anime;
  - pelo `spiky`: mechones planos sobre el cráneo, con flequillo.
- **KIZAO:**
  - `look` y `dreamLook`: dos tonos, sombra lila o azul, gradiente 0.45, rim cálido (rosa en el sueño), contorno fino tintado;
  - proporciones anime: héroe con cabeza 1.18 y slim 0.5, chica con 1.25 y 0.6, matón con 1.05 y 0.35;
  - pelo `spiky` para el héroe.

### Reparto fiel, coches con detalle, pelea legible y choques reales (KIZAO)

- **Coches con detalle (vehículo):**
  - `detail` (true por defecto) añade las piezas pequeñas que hacen que un sedán o un cupé parezcan reales: parrilla cromada con lamas, biseles, faros redondos en el cupé, intermitentes ámbar, paragolpes con goma, pilotos traseros (rojo encendido, ámbar y marcha atrás; redondos en el cupé), escape, molduras cromadas, tiradores, canaletas, hubcaps y antena;
  - todo va fundido por material, y la carrocería esculpida también se funde en una malla por material (el sedán pasa de ≈ 78 a ≈ 25 draw calls);
  - `plate`: texto luminoso en la matrícula trasera, de color `plateColor`; la textura se comparte entre coches con el mismo texto, y las matrículas lisas no llevan textura;
  - `wheelSide` left | right: lado del volante (KIZAO va con volante a la derecha, como en Japón).
- **Accesorios nuevos (personaje):**
  - `hair: braids` (trenzas);
  - `hat: trapper` (gorro con orejeras, cordones y borlas);
  - `glasses: sunglasses`;
  - `hood` con `hoodColor`;
  - `long` gana flequillo y mechones laterales.
  - Todo se funde por material, y la cara anime también (un material por color).
- **Poses nuevas (personaje):**
  - `guard` (guardia);
  - `windL` / `windR` (cargar el puñetazo);
  - `recoil` (encajar un golpe);
  - `tuck` (encogerse en el aire);
  - `flail` (agitarse al caer);
  - `reachUp`;
  - `kick`;
  - `look` (gira la cabeza).
  - Se combinan con los puñetazos y la columna, el cuello y la cadera acompañan.
- **Choques reales (hoja Autopista):**
  - el tráfico y el cupé ya no se atraviesan: al tocarse, el coche se recoloca fuera del otro y sale rebotado lateralmente (`bounce`; `carW` para el cupé);
  - el empujón del ciclope también lanza el coche a un lado.
- **KIZAO:**
  - reparto como en el vídeo: en el sedán (matrícula «PUT ME ON») conduce el de las trenzas y gafas de sol, con el protagonista al lado; en el cupé conduce la chica del gorro amarillo, con el ciclope cromado de copiloto; la pelirroja de sudadera gris es la que cae al final;
  - la pelea se ve desde dentro del cupé, de frente: la cámara entra por el parabrisas, el ciclope ataca con aviso (cargando el golpe) y el protagonista bloquea y contraataca;
  - el final (195,24–200,16 s) sigue al vídeo en seis planos: el salto desde el techo del cupé (`heroLeap`), el coche desde arriba y la chica cayendo detrás (`carUnder`), el conductor a través del parabrisas (`driverTurn`), la mano hacia la lente (`heroReach`), el derrape con la rueda en llamas (`sideSlide`) y el abrazo en el aire (`pairFall`). Todo se coloca respecto a `onfoot.bz`, el punto de la carretera donde empezó la escena. Entidades: `wheelFire`, `wheelSmoke`, `crashDust`. Detrás del coche, de 196,62 a 198,29 s, la ciudad es propia (`endSkyline`, `endSaucer`, `endControl`, `endLoop`, `endLoopIn`): la torre platillo y la autopista que sube en curva, como en el vídeo; las torres vuelven en `pairFall`. La luz también es propia, de 195,24 a 200,16 s: cielo azul claro (`endSky`), aire frío (`endFog`, `endLook`), bruma pálida en el derrape (`endPale`, `endHaze`), cabina cálida y oscura (`endCabin`) y fondo blanco tras la mano (`endLook.void`).

### Más fidelidad: objetos en la mano, gritos, encaje y texturas compartidas

- **Personaje:**
  - `hold`: none | shotgun | pistol | bat — un objeto en la mano derecha. Va en el hueso de la mano del modelo, no en el del maniquí, para que no se separe del puño.
  - Prop `aim`: el objeto gira de cruzado en el puño (0, en reposo) a alineado con el antebrazo (1, apuntando hacia donde apunta el brazo). Con `guard` 0.6 y `aim` 1 se lleva en alto, apuntando al frente.
  - Prop `shout` (0..1): la boca de la cara anime se abre y asoman los dientes. Es la única pieza de la cara que no se funde, así que solo cuesta un draw call.
  - `chainColor`: color de la cadena (plateada, dorada…).
- **Vehículo:** `seatCover` (color) pone fundas de encaje sobre los respaldos, como en el sedán del vídeo. La textura de encaje se comparte entre todos los coches.
- **Calle:**
  - `texSeed` toma las texturas de fachadas, tiendas y carteles de otra semilla sin cambiar la disposición de sus edificios;
  - las calles con las mismas texturas las comparten en la GPU, con un recuento de usos para liberarlas con la última.
- **KIZAO:**
  - el ciclope lleva la escopeta en alto durante la persecución (en la pelea, en guardia);
  - el sedán tiene tapicería burdeos con fundas de encaje;
  - el protagonista lleva cadena plateada y la pelirroja, vaqueros;
  - gritos: el protagonista al golpear, saltar y atrapar; la chica del gorro durante la pelea; la pelirroja al caer;
  - un plano corto de la pelirroja gritando (`girlScream`) justo antes de la explosión;
  - la ciudad del fondo de la autopista reutiliza las texturas de Expressway: la obra pasa de 34 a 29 texturas en el tramo más cargado.
- **Revisión completa (KIZAO):**
  - postura sentada más baja de rodilla (0.35): las piernas van estiradas como en un coche bajo y los pies quedan dentro del habitáculo;
  - el suelo del coche hueco ya no cuelga bajo los estribos;
  - el encaje solo va en los respaldos delanteros (el de la banqueta trasera brillaba a través de la luna);
  - portada e imagen para compartir nuevas, con el reparto en el cupé.

### Personajes anime de verdad: VRM + clips de Mixamo (`avatar`)

Los personajes ya no se construyen con primitivas: el prefab **`avatar`** (categoría *Characters*) carga un modelo **VRM** (el formato de los personajes de VRoid / anime 3D) con su cara de blend shapes, sus físicas de pelo y ropa (spring bones) y su toon shading MToon, y lo anima con **clips de Mixamo** retargeteados al vuelo.

- **Modelo** (`model`): un `.vrm` del proyecto. Se carga con three-vrm (`engine/assets.js`), se quitan los vértices sobrantes y se gira para mirar a +z. Los cinco de KIZAO salen de los modelos de ejemplo de VRoid, publicados por VRoid como **CC0** ([OpenGameArt](https://opengameart.org/content/vroid-studio-cc0-models)), retocados por código.
- **Clips** (`clips`): lista `nombre=archivo.glb` (exportados de Mixamo como FBX y convertidos a glb). `retargetMixamo` los traduce a los huesos humanoides del VRM y parte cada uno en mitad inferior y superior (columna, brazos, cabeza, dedos), para poder mezclar "piernas sentado" con "brazos peleando".
- **Acts** (`acts`, editor de filas en el Studio): la línea de tiempo del personaje. Cada fila: `t` · clip · velocidad · desde · fundido · capa (`full` / `upper`) · duración · bucle. Los `full` se encadenan con fundido cruzado; los `upper` se ponen encima solo de la mitad superior durante su tramo.
- **Slots** (`slots`, `"1=climb:full:still, 7=cross:upper"`): animaciones que manda el juego. Cada slot `n` tiene dos props: `sN` (peso 0..1) y `sNt` (progreso 0..1, o <0 = en bucle con la canción). Las bindings deciden cuándo trepa, salta, grinda, golpea o cae. `still` fija la cadera en su sitio (el movimiento lo pone el motor) e `inplace` deja solo la altura.
- **Cara**: props `happy, angry, sad, relaxed, surprised, aa, ih, ou, ee, oh, blink` (expresiones VRM). `shout` abre la boca y frunce el ceño a la vez. El parpadeo automático (`autoBlink`) se apaga si está sorprendido o gritando. `gaze` hace que los ojos miren a cámara.
- **Cuerpo**: `x, z, lift, turn, lean, scale, headYaw, headPitch, look, spin, tumble, pitch, flip`, como en `character`. `ride`/`seat` lo sientan en un coche y `hold` le da un objeto (escopeta…).
- **Retoque sin editor** (`look`, `"Hair=#d2522a, Tie=hide, Tops=keep"`): recolorea por material de VRoid (la textura pasa a gris y se tiñe, con sombra a juego) u oculta partes. `finish: chrome` lo vuelve metal pulido (el matón). `outline` quita el contorno. Los accesorios (`hair: braids/spiky/buzz/bun`, `hat`, `glasses`, `hood`, `earrings`, `chain`, `eye: cyclops`) se encajan a la cabeza medida en la cara del modelo (`wearFit`, `wearScale`).
- **Rendimiento**: los modelos se adelgazan con `tools/vrm-slim.js` (solo los blend shapes que usan las expresiones, sin normales de morph, texturas a 1024 en JPEG si no tienen alfa). Al crearlo, el avatar une las mallas que comparten material (un pelo de VRoid son decenas de mechones) y empaqueta todos los mapas de color en **un atlas de 2048** con las UV remapeadas. Las partes ocultas por `look` salen de la escena y quitan los mapas que el toon apenas muestra (normal, emisión, matcap). Los cinco personajes de KIZAO pasan de ~270 texturas y ~430 draw calls a ~12 texturas y ~255 draw calls en la pelea. KIZAO va en gama `high`.
- **KIZAO**: hero, girl, thug (cromado, cíclope, escopeta), driver y beanie son `avatar`. Hay 25 clips en `assets/clips/` (sentado, conducir, pitar, gritar, esquivar, cubrirse, puñetazos, golpe recibido, lanzado, caer, trepar, saltar, resbalar por el quitamiedos, llevar / ser llevada, aterrizar). El plano `girlScream` se ha reencuadrado a la altura de la cabeza nueva.

### Animación de los avatares: reloj de la canción, capas sin T-pose y pelea coreografiada (KIZAO)

- **Hora de la canción para las entidades**: `kit.update(dt, t, song)` pasa ahora la hora de la canción como cuarto argumento a `inst.update(props, dt, t, song)`. `t` sigue siendo el reloj propio de las entidades (el que ralentiza `frame.timeScale`). Los acts y slots del `avatar` están escritos contra la canción y usan `song`: antes, tras las secciones a cámara lenta, el reloj propio se quedaba decenas de segundos atrás y los personajes animaban el momento equivocado.
- **Capas sin T-pose**: el AnimationMixer de three.js solo escribe un hueso si su valor cambió desde la última vez. El avatar ya no resetea el esqueleto antes de cada fotograma. Solo devuelve a lo último que escribió el mezclador los huesos que se tocan a mano después (cuello, cabeza, columna, pecho, cadera). Antes, al repetir un instante (seek, pausa, dos renders del mismo fotograma), todos los personajes se quedaban con los brazos en cruz.
- **`bend`** (prop del avatar, como en `character`): pliega columna y pecho hacia delante (negativo = arquea hacia atrás) sin mover las piernas. Sirve para un cuerpo sentado que mete el peso en el puñetazo o recibe el golpe.
- **`inst.weights()`**: depuración, lista lo que aporta cada clip y slot en este instante.
- **Pelea en el cupé (KIZAO)**: coreografiada sobre los tres golpes del juego (186.34 / 187.49 / 188.54). El matón carga y su golpe llega en el tiempo (jab, cross, jab, con el clip medido para que el puño esté extendido justo en el beat). El héroe se cubre y contraataca 0.3 s después: el puño llega a su máximo en ese instante, se inclina (`bend`) y se adelanta 15 cm. El matón encaja el golpe (clip `hit`) y arquea la espalda. En la caída, la chica queda en brazos del héroe, a la altura del pecho y cruzada.
- **Insertos de personajes (KIZAO)**: fuera de la pelea y del final, los personajes nunca se veían de cerca. Ahora hay cuatro cortes cortos, sin zooms de sincronía, solo un leve travelling:
  - `sedanInside` (44–46 s): la conductora y el héroe vistos a través del parabrisas. El héroe mira atrás con rabia.
  - `coupeInside` (49,6–51,6 s): el cupé con la del gorro enfadada, la chica asustada y el matón.
  - `driverHonk` (57,85–58,75 s): la conductora pita y grita.
  - `thugAim` (154–155,4 s): el cíclope cromado de frente en el tiroteo.
  - La conductora grita también en el segundo pitido (160,4 s).
  - Al aterrizar en el techo con la chica en brazos, el héroe flexiona el cuerpo (`bend`).
- **Más insertos (KIZAO)**: seis cortes más, cuadrados con los beats de `analysis.json`, cada uno con la expresión de la escena:
  - `heroProfile` (21,2 s): el héroe de perfil, con rabia.
  - `driverProfile` (33,2 s): la conductora con sonrisa de suficiencia.
  - `heroBrace` (65,2 s): el héroe sorprendido en los callejones.
  - `girlWindow` (75,8 s): la chica asustada en la ventanilla del cupé, con el pelo al viento.
  - `beanieDrive` (145,2 s): la del gorro grita al volante, con la chica detrás.
  - `girlBack` (148,3 s): la chica grita en el asiento de atrás durante el tiroteo.
  - Cada inserto vuelve después al plano que interrumpe.
- **Final y apertura cuadrados con la referencia (KIZAO)**:
  - **Final retemporizado por beats**: todo lo posterior a la pelea se ha movido 11 beats (`analysis.json`), y con eso cambian bindings, reglas, el `onfoot` (B, C, L), el `climax` (drop, congelado) y los cues.
    - Expulsión: 195,24 s. Atrapada: 196,96 s. Aterrizaje: 198,07 s. Despegue: 198,63 s.
    - Título: 200,16 s, sobre el corte del vídeo. Créditos: 209,0, 211,5 y 214,9 s. Logo: 217,8 s.
    - `ui.cards` tiene ahora 5 tarjetas: título, dos de créditos, aviso y logo.
    - La rampa del clímax (`R1` y la `expressway`) se alarga 150 m para que el coche despegue cuando toca.
    - Los `acts` de los avatares (bloqueo, gritos) se alargan con la pelea.
  - **Hueco de la pelea**, cortado como en el vídeo:
    - 189,66 s: `driverGrin`, la sonrisa de la conductora.
    - 190,18 s: `coupeInside`, con otro golpe del matón en el beat.
    - 191,22 s: `thugOut`. El héroe lanza un cross y el matón sale despedido en 191,77 s (los bindings del matón van 5 beats, no 11).
    - 192,39 s: `beanieDrive`.
    - 193,5 s: `beanieClose`.
    - 194,06 s: `coupeSpeed`.
    - Al final, la conductora grita (`driverProfile`, 199,15 s) antes del vuelo.
  - **Salida del coche**:
    - `exitCam` va ahora por el lado del héroe; antes lo tapaba el propio coche.
    - El héroe trepa de cara al coche (`turn` −0,5) y se gira hacia el quitamiedos ya en el techo.
  - **Plano inicial** (`sphereWide`, como el 0:02 del vídeo):
    - Cámara `static` con teleobjetivo (fov 19). Se aleja despacio mientras el coche viene de frente bajo la esfera roja.
    - Durante el plano, `introSun` se pone detrás del coche, más pequeña y más alta, con niebla `hwFog` más ligera.
    - Silueta de ciudad con `primitive`: torre platillo, torres de antenas, aguja, bloques, cartel y pórtico de señales. Farolas con `scatter`. Todo solo hasta 7,51 s.
    - La autopista llega al horizonte.
    - Franjas de cine (`frame.aspect` 2,39) en la intro, hasta que empieza el juego (18,24 s).
- **Más fidelidad (KIZAO)**:
  - **Plano inicial**:
    - Cúmulos de dibujo animado: grupos de esferas `primitive` achatadas que sombrea el toon.
    - La valla de malla del lado izquierdo, en marcos: postes con `scatter` y dos barandillas.
    - Un sol bajo a la derecha con resplandor cálido (`lightShaft` aditivo).
    - Todo solo hasta 7,51 s.
  - **Fondo del título** (`titleOrbit`): contrapicado desde delante y por debajo del coche. El héroe y el coche se ven contra el cielo entre rascacielos, como el plano del título del vídeo.
- **Etalonaje (motor)**: el `look` tiene tres controles más, que se aplican a todo, incluidas las transiciones:
  - `lift`: el nivel y el tono del negro. Un teal oscuro da los negros lechosos del celuloide.
  - `gamma`: los medios tonos.
  - `temperature`: el balance de blancos, de −1 (frío) a +1 (cálido).
  - Con los valores por defecto (negro, 1, 0) la imagen no cambia.
- **Avatares**: el prop `armed` (0/1) guarda o saca el objeto de la mano (`hold`).
- **Créditos de cabecera**: con `ui.captionStyle: "credit"`, `ui.caption` muestra nombres grandes en negrita y mayúsculas; un salto de línea dentro del texto parte el nombre. El binding `ui.captionAt` los coloca: 0 abajo al centro, 1 abajo a la derecha, 2 arriba a la izquierda, 3 en el centro.
- **KIZAO, inicio y color como el vídeo**:
  - **Etalonaje**: sin la ventanilla quemada (`gate` 0) ni el tono naranja. Lleva `temperature` −0,1, negros lechosos teal, sombras teal, altas luces blanco cálido, más contraste y halación, y cielo azul saturado.
  - **Cortes del vídeo**:
    - 0–6,9 s: la autopista.
    - 6,9 s: el cíclope recostado en el asiento de atrás del sedán (`ride2`), con la escopeta guardada y un fallo de aberración a 9,5 s.
    - 10 s: la jeringuilla verde colgando sobre el maletín en el asiento de encaje (`primitive` pegadas al coche).
    - 16 s: la bailarina de cromo ardiendo contra el cielo.
    - 18,24 s: empieza el juego.
  - **Créditos sobre los primeros planos**: "Rauw Alejandro" (20,6 s, héroe), "Tainy" (22,9 s, conductora) y "Millennium Parade" (27,9 s).
- **KIZAO, más insertos del vídeo**:
  - **18,24 s**: el móvil de la lista de búsqueda «ALIVE». Es un `hologram` con `blend: "normal"` y la imagen `assets/ui/alive.webp`, encima de una `primitive` pegada al coche.
  - **La jeringuilla**: ahora el líquido verde se ve.
  - **27,9 s**: cuatro destellos de caras del reparto bajo «Millennium Parade», como el collage del vídeo.
  - **Tráfico**: empieza al terminar los créditos de cabecera (`T0` 25,2).
- **KIZAO, de 25 a 35 s como el vídeo**:
  - **25,2 s**: plano frontal del coche, desde delante del capó y mirando al parabrisas.
  - **26,8 s**: el sedán de lado.
  - **27,36 s**: la ciudad vista desde arriba, igual que antes.
  - **Primeros coches**: llegan a los 30,9, 33,2 y 35,5 s, ya terminados los insertos; antes uno caía en plena vista cenital.
  - **Perfil de la conductora**: pasa a 33,6 s, entre dos coches.
- **KIZAO, de 36 a 43 s**:
  - **35,8 s**: la trasera del sedán.
  - **36,7 s**: primer plano de su matrícula «PUT ME ON».
  - **42 s**: el héroe sonriendo en primer plano, entre dos zarpazos.
  - No cae ningún coche ni zarpazo durante estos insertos.
- **KIZAO, de 44 a 55 s**:
  - **44 s**: el cíclope con la escopeta dentro del coupé.
  - **51,5 s**: un sedán del carril contrario salta, vuelca y explota (un `vehicle` con `y`/`tilt`, más `fire` y `pointLight`).
  - **54 s**: los guantes de la conductora al volante.
- **KIZAO, de 82 a 92 s**:
  - **82,6 s**: primer plano del héroe con el ceño fruncido antes de entrar en el sueño, con un fallo de aberración en el corte.
  - **El sueño en ojo de pez** (`dreamLook`): frío y azulado como en el vídeo, sin la ventanilla quemada (`gate` 0) y con el brillo de los bordes en cian.
- **KIZAO, de 108 a 116 s**:
  - **La esfera roja** sobre las nubes es de un rojo más profundo (`#a8122e`), como en el vídeo.
- **KIZAO, de 120 a 137 s**: la bailarina de cromo ardiendo, como en el vídeo.
  - Tres planos entre embestidas del duelo, nunca durante el aviso ni el golpe: primer plano a 126,3 s, los pies a 133,1 s y entera a 135,35 s.
  - El fuego propio de la bailarina (`dancerBurn`) también arde en este tramo.
- **KIZAO, de 145 a 160 s**: niebla blanca densa (`voidFog`) durante los primeros planos del tiroteo y el plano de la bala, como el fondo blanco del vídeo. Se nota sobre todo en el plano de la bala (157,9 s); dentro de la cabina apenas cambia, porque las paredes están muy cerca.
- **Fondo liso (motor)**: el `look` tiene la prop `void` (0..1), y todo lo que está más lejos de la cámara que `voidDepth` metros, cielo incluido, se vuelve `voidColor` liso. Sirve para dejar un personaje sobre una página en blanco.
  - `voidAt` (prop) cambia esa distancia plano a plano.
  - Usa el buffer de profundidad y se aplica después de las líneas de tinta, así que las siluetas se conservan.
  - Con `void` 0 no cambia nada.
- **KIZAO, de 145 a 160 s**: los primeros planos del tiroteo (`voidAt` 1,25) y el plano de la bala (`voidAt` 3,5) van sobre fondo blanco, como en el vídeo. Sustituye a la niebla blanca anterior.
- **KIZAO, 161,85 s**: medio segundo a negro (`frame.fade`) tras la explosión del cohete, como el corte a negro del vídeo antes de la toma larga.
- **KIZAO, 160–181 s cortado como el vídeo**: la toma larga (`longTake`) dura ahora solo hasta 162,35 s.
  - **162,35 s** (`girlFall`): la chica a cámara lenta entre pétalos, ladeada y sorprendida.
  - **170 s**: el cíclope con el bazuca, riéndose (`thug.happy`).
  - **172,4 s** (`beanieGrab`, `grabPress`): una mano con guante de lana (`gloveHand`) cae sobre la cara de la chica del gorro, con los dedos abiertos alrededor del ojo, y el robot se le acerca (`bot`).
  - **176,45 s** (`fistLight`): puño de cuero blanco (`leatherHand`) con un medallón en forma de ojo que estalla en luz.
  - **177 s**: la conductora.
  - **179,3 s** (`heroHang`): el héroe boca abajo, con roll π.
  - **Entre ellos** (`climaxSide`): los dos coches de lado, para que se vea el forcejeo del clímax.
- **KIZAO, 170 s** (`cyclopsLaugh`): el plano del cíclope riéndose ahora va pegado a él dentro del coupé. Antes era un plano frontal de los coches en el que no se le veía. El bazuca vuelve a estar visible de 170 a 171,6 s.
- **Pantalla de título sobre la pieza (motor)**: con `ui.start.backdrop { t, blend }`, el título se muestra encima de la propia pieza en vez de sobre negro.
  - La escena queda parada en el segundo `t`, que por defecto es donde empieza la partida. El reloj propio de las entidades sigue corriendo, así que el fuego, las motas y los bailarines se mueven.
  - Al pulsar Jugar, el título se disuelve durante `blend` segundos (1,4 por defecto) y la pieza arranca desde ese mismo fotograma.
  - Las bindings pueden leer `fromTitle`, que vale 1 en una partida que empezó desde ese plano. Sirve para saltarse un fundido de entrada.
  - Con `?autoplay` (el teatro de la web), con `?from` y en el visualizador no hay plano de fondo, así que el fundido se mantiene.
  - Al volver al menú, la escena regresa a ese plano.
- **KIZAO, título**:
  - Va sobre el plano gran angular del sol rojo (`sphereWide`, t 0), con `blend` de 1,6 s.
  - Tipografía: Dela Gothic One para el título y las tarjetas, y Zen Kaku Gothic New para los textos, ambas de Google Fonts.
  - El fundido desde negro del inicio solo se aplica si no se viene del título.
- **Fondo del título en bucle (motor)**: `ui.start.backdrop.loop` (en segundos) hace que la pieza se reproduzca sola y en silencio de `t` a `t + loop`. Al llegar al final vuelve a `t` con un fundido encadenado de `fade` segundos (1,2 por defecto). En ese tramo no puede haber entrada del jugador, y las reglas no se disparan.
  - Si se pulsa Jugar a mitad del bucle, el fotograma que está en pantalla se funde con el de `t` mientras el título se disuelve, y la canción arranca desde `t`.
- **KIZAO, título**: el fondo es un bucle de 6,4 s del avance de cámara hacia el sol rojo, con un fundido de 1,4 s al volver al inicio.
- **Bucle seamless del título (motor), sustituye a `loop` / `fade`**: el bucle ya no avanza la pieza ni hace fundidos de imagen.
  - `ui.start.backdrop.sway { x, y, z (m), yaw, pitch, roll (°), period (s) }`: la canción se queda parada en `t` y la cámara del plano flota sobre un recorrido cerrado. Como vuelve exactamente al mismo punto cada `period`, el bucle no tiene costura.
  - Al pulsar Jugar, el balanceo se suaviza hasta cero durante `blend` segundos y la cámara vuelve a su plano sin corte.
- **KIZAO, título**:
  - Balanceo de 9 s sobre el plano del sol rojo.
  - El coche empieza a unos 190 m y, al pulsar Jugar, se acerca a ritmo constante hasta quedar a unos 10 m en el primer corte (6,9 s). Esto sale de `car.z`, que suma `-56 + 19.2·t` antes de los 6,9 s y solo afecta a lo que se ve: la mecánica sigue usando `cruise.z`.
- **Resolución adaptativa (motor)**: ahora nunca baja de un píxel de render por píxel CSS (o de la densidad de la pantalla, si es menor). Antes podía bajar a 0,75 y la imagen se veía pixelada, con las líneas de tinta 1,7 veces más gruesas. Cuando falta rendimiento, primero se quitan efectos y después se baja la resolución, hasta ese mínimo.
- **`look.outlineAlpha` (motor)**: controla con cuánta fuerza se pintan las líneas de tinta, de 0 a 1 (por defecto 1).
- **KIZAO, contorno**: líneas del `look` con `outline` 0,8, `outlineTint` 1 (un tono más oscuro del color que hay debajo, no tinta negra) y `outlineAlpha` 0,45. Además, los avatares ya no usan el contorno negro de MToon, más cerca del CG del vídeo.
- **Look de película (motor)**: nuevos parámetros del `look`, todos a 0 / 1 por defecto (sin cambio en otras obras):
  - `letterbox`: relación de aspecto de la imagen (2,39 = scope). Pone bandas negras, y el `gate`, la viñeta y los bordes blandos se ajustan a la imagen, no a la pantalla.
  - `grainSize` / `grainColor`: grano en grumos de N píxeles y con cada capa de color por separado, como en película. Con 1 / 0 es el grano de antes.
  - `diffusion`: filtro de niebla (Pro-Mist): las zonas claras se difuminan suavemente sobre lo que las rodea.
  - `softEdges`: la lente se ablanda y emborrona hacia las esquinas.
  - `diffusion` y `softEdges` caen con el resto de efectos caros cuando falta rendimiento.
- **`vehicle.rearSeat` (motor)**: color propio del asiento trasero, tapizado en bandas cosidas (vacío = el color de `interior`, liso).
- **KIZAO, imagen**: `letterbox` 2,39, grano 1,8 px con color, `diffusion` 0,22, `softEdges` 0,45 y `gate` 0,18 en los dos looks. Sol bajo a la derecha del plano inicial con halo contenido. Asiento trasero del sedán beige tapizado, como en el vídeo.
- **KIZAO, profundidad de campo**: todos los planos tienen apertura según la distancia al sujeto (primeros planos 1, medios 0,6, persecuciones 0,2, generales 0). En los primeros planos el foco se fija en la distancia al punto al que mira la cámara (el `focus 0` enfoca la raíz del sujeto, sus pies o el centro del coche).
- **Prefab `skyline` (motor, `engine/skyline.js`)**: filas de edificios de ciudad a ambos lados de un corredor (su eje +z local, `length` metros; `turn` lo gira).
  - Filas: de `near` a `far` del eje, `rows` filas; las del fondo crecen según `growth`.
  - Edificios: torres o bloques con ventanas (fachadas de la calle o de oficina con bandas de vidrio, según `office`), a veces con la parte alta más estrecha (`setbacks`).
  - Detalle: pretil; en el tejado, casetas y depósitos sobre patas (`clutter`) y mástiles de antena (`masts`); rótulos verticales hacia la carretera o carteles sobre el tejado (`signs`, `signColors`).
  - `keepClear` deja suelo libre alrededor de los monumentos: círculos `x:z:radio` en los ejes del skyline, separados por `;`.
  - Todo va fusionado: una llamada de dibujo por material (3 en total).
- **Prefab `landmark` (motor)**: un monumento. `kind` puede ser:
  - `lattice`: torre de celosía, de dos colores alternos si hay `colorB`;
  - `saucer`: mirador con disco (`crown` > 0: cuenco con barandillas y, encima, un cono de celosía rematado en bola que ocupa esa parte de la altura);
  - `spire`: torre con aguja y estrella;
  - `billboard`: cartel sobre patas con texto real (`text`, `ink`, `vertical`);
  - `crane`: grúa torre;
  - `control`: columna con cabina escalonada.
  - `lights` añade luz roja de aviso en la cima.
- **KIZAO, ciudad de la autopista**:
  - Las cajas y cilindros sueltos del plano inicial se han sustituido por un `skyline`: 4 filas a ambos lados de los 2,5 km de autopista, sobre la ciudad baja.
  - 7 monumentos donde estaban las piezas del vídeo: mirador con disco y dos torres de celosía a la izquierda; torre de control, aguja, grúa y el cartel 解体工事 a la derecha.
  - Visibles hasta los 57,9 s, como el resto de la ciudad. La neblina de la autopista sube a 0,0026.
- **`skyline`, más detalle (motor)**:
  - Dos fachadas nuevas:
    - `apartments`: balcones con barandilla maciza o de barrotes, puertas correderas, cortinas, ropa tendida y aparatos de aire acondicionado;
    - `concrete`: aletas verticales de hormigón con franjas de ventana, y marcas del encofrado.
  - Todas las fachadas propias llevan suciedad: chorretones bajo las ventanas y manchas.
  - Formas nuevas:
    - `wings`: un ala más baja al lado del bloque principal;
    - `crowns`: remate escalonado de una o dos plantas más estrechas.
  - 5 llamadas de dibujo en total.
- **KIZAO**: la aguja con estrella se ha movido a la izquierda del cartel 解体工事 para que se vea en el plano inicial, junto al sol rojo.
- **`look.sunHaze` (motor)**: neblina iluminada por el sol. El aire brilla más cuanto más lejos está y cuanto más cerca de la dirección del sol, con lo que los edificios lejanos se funden en luz.
  - `sunHazeDir`: dónde está el sol; conviene que coincida con `sky.sunDirection`.
  - `sunHazeColor`: color de la neblina.
  - `sunHazeDepth`: distancia en metros a la que llega a ~63 % de espesor.
  - `sunHazeSpread`: cuánto se concentra alrededor del sol.
  - `sunHazeHeight`: cuánto adelgaza hacia arriba (~10 la pega al horizonte, así lo alto del cielo y los objetos elevados conservan su color).
  - Necesita el buffer de profundidad.
- **KIZAO**: neblina dorada (`#ffdcaa`, 0,75, `spread` 18, `height` 10, profundidad 420 m) hacia el sol bajo de la derecha del plano inicial. El sol rojo conserva su color.
- **`avatar.finish: glass` (motor)**: piel de gel o cristal en `chromeColor`: capa transparente, brillo satinado y bordes que se aclaran según el ángulo (fresnel), con el centro más hondo. El sombreado cel no la toca: los materiales con `userData.noToon` quedan fuera.
- **Ojo de cíclope (motor)**:
  - `lid` (0–1) añade un párpado superior del color `lidColor`, con su borde como línea oscura; el ojo se hunde en la cara.
  - `eyeIris` añade un iris de color alrededor de la pupila.
  - Disponible en `avatar`; en `character` funciona igual cuando se le pasan los mismos campos.
- **KIZAO, el cíclope en el taxi (6,9–10 s)**:
  - Ya no va girado 180° contra los asientos delanteros: va sentado de cara a la marcha en el banco trasero (`seat2` z −0,82), algo hundido (`lift` −0,08).
  - El plano `thugBack` lo mira de frente desde entre los asientos delanteros, con el banco tapizado detrás, como en el vídeo.
  - Acabado `glass` en `#5fb2c6`, párpado a 0,34 e iris gris (mirada aburrida).
- **Prefab `prop` (motor, `engine/props.js`)**: objetos pequeños y detallados para primeros planos, a escala real (`scale` los multiplica). `attach` los sujeta al marco de otra entidad, de modo que dentro de un coche se quedan quietos aunque gire.
  - `syringe`: émbolo y botón, aletas, cilindro de cristal graduado, tapón y aguja. El líquido se ajusta con `fluidColor`, `fill` y `glow`. Cuelga desde su extremo superior y se balancea con las props `swing` y `sway`.
  - `briefcase`: maletín rígido con cantos redondeados, junta metálica, asa, dos cierres y cantoneras. Su carcasa queda fuera del sombreado cel para que el borde de luz (rim) no ilumine toda la tapa.
  - `stool`: taburete acolchado con un tapete de ganchillo calado por encima y por los lados.
- **Desenfoque de movimiento dentro de un coche (motor)**: cuando la cámara de un plano `chase` u `orbit` está dentro de los límites de su objetivo, el desenfoque mide el movimiento de la cámara respecto a ese objetivo (`post.motionFrame`), no respecto al mundo. Así lo que viaja dentro del coche queda nítido. Antes, con el coche a velocidad de autopista, todo el interior salía emborronado. También vale si el objetivo es un personaje sentado en el coche (`ride`). Los planos desde fuera del coche no cambian.
- **KIZAO, plano de la jeringuilla (10–16 s)**: las primitivas sueltas se han sustituido por los props `syringe` (líquido verde), `briefcase` y `stool`. La jeringa cuelga en primer término y se mece un poco; detrás quedan el maletín negro sobre el taburete con encaje, y al fondo los asientos rojos con sus fundas de ganchillo. A los 11,8 s, el plano `syringeRack` hace un cambio de foco de la jeringa al maletín mientras la cámara se acerca despacio, como en el vídeo.
- **Luz principal que sigue al sol (motor)**: `moonLight` admite dos parámetros nuevos, `sky` (la entidad cielo) y `sunLift`, y una prop `sunFollow` (0–1). Con `sunFollow` a 1, la luz llega desde el sol de ese cielo y no desde los offsets, así que si la cámara mira al sol todo queda a contraluz. `sunLift` es la altura mínima desde la que llega: un sol en el horizonte solo rozaría el suelo. El cielo expone `sunDir()`.
- **`primitive.fog` (motor)**: con `false`, el objeto no recibe niebla aunque esté lejos; sirve para un sol o una luna.
- **KIZAO, luz de la toma inicial (0–6,9 s)**:
  - Contraluz como en el vídeo: la luz principal sigue al sol (`sun.sunFollow`), la luz ambiente baja a 0,3 y el look propio `openLook` lleva sombras más hondas y azuladas (`toonShadow` 0,62, `toonShadeColor` `#8c9cc6`) y un borde de luz cálido. Las fachadas que miran a cámara quedan en sombra azul grisácea.
  - El sol se ha movido a `[0.092, 0.062, -1]`, justo donde se pierde la autopista, con un resplandor cálido más ancho (`sunHaze` 0,85, `spread` 10).
  - La esfera de la toma inicial es ahora `openSun`, un objeto con luz, de rojo carmesí y con un filo cálido por detrás. Del resto se encarga `introSun`, plana y sin niebla: a los 36 s salía casi blanca por la niebla de la autopista.
- **Bandas negras como señal de juego (motor)**:
  - Nuevo parámetro del look `playBars` (0–1): cuánto se cierran las bandas del `letterbox` mientras el jugador tiene el control (alguna hoja con `input` activa).
  - Con 0, las bandas se abren en menos de un segundo al empezar una mecánica y se cierran al acabar, así que marcan qué partes solo se miran y en cuáles se juega. Con 1 (por defecto) no cambia nada.
  - El viñeteado, la ventanilla de película y los bordes suaves se ajustan al cuadro mientras se abren.
  - Las expresiones disponen además de `interactive` (1 mientras el jugador tiene el control).
- **KIZAO**: `playBars` 0 en todos sus looks. Ahora llevan bandas las escenas entre mecánicas (57,9–62,34 s y desde los 209 s); el resto, que es jugable, va a pantalla completa.
- **`controlFrom` en las hojas (motor)**: momento de la canción (en segundos) en que el jugador toma el control de una hoja con `input`. Antes de ese momento la hoja funciona sola, por ejemplo para mover el coche en una intro que solo se mira: `held()` y los ritmos de pulsación no registran nada, las pulsaciones se ignoran, el jugador automático del visualizador espera y no aparecen las bandas abiertas ni los controles. Se añaden `sheets.controls(id, t)` y `sheets.playable(t)`.
- **KIZAO**: la hoja `cruise` lleva `controlFrom` 16. La intro (0–16 s: toma inicial, cíclope y jeringuilla) se ve con bandas y el control empieza con la bailarina de fuego.
- **Cabina (motor)**:
  - Las expresiones disponen de `cabin`, que vale 1 cuando el plano activo es un `chase` con la cámara dentro de un vehículo, también si el objetivo es alguien que va montado en él. Se calcula a partir del plano, así que la luz ya es la correcta en el primer fotograma de cada corte.
  - El look tiene una prop nueva, `shadow`, que multiplica `toonShadow`.
  - `moonLight` admite `altOffset` y la prop `alt` (0–1), que indican otro punto desde el que puede llegar la luz.
- **KIZAO, interiores**: mientras `cabin` vale 1, la luz principal entra baja y de lado (`altOffset` [-22, 7, 6]), el ambiente baja a 0,3, las sombras del cel shading se oscurecen (`shadow` 0,55) y la exposición sube a 1,12, de modo que las ventanillas se queman un poco. Limitación: las caras de los VRM usan su propio material (MToon), que no pasa por el cel shading del motor, así que siguen planas.
- **`avatar.tone` (prop, motor)**: brillo de la ropa y el cuerpo de un avatar toon (1 = como está pintado). Para una camisa blanca a pleno sol en un primer plano: 0,5 conserva los pliegues en vez de quemarse. No afecta a la cabeza de un `headModel`.
- **`avatar.shade` (motor)**: controla cuánto modela la luz los materiales MToon del VRM. En VRoid la sombra se parece mucho al color iluminado, así que la cara se ve plana haga lo que haga la luz. `shade` (0–1) oscurece la sombra y la enfría un poco, hace que más zona caiga en ella (`shadingShift`) y que la luz ambiente también siga la forma (`giEqualization`). La prop `shade` (≥ 0) sustituye al parámetro durante un tiempo y se puede ligar, por ejemplo, a `cabin`. Las caras VRoid suelen tener las normales hacia delante, así que el resultado depende sobre todo de si la luz llega por delante o por detrás.
- **KIZAO, caras**: los avatares con acabado toon llevan `shade` 0,3, que sube a 0,6 dentro del coche. La luz de cabina ahora entra por delante y de lado (`altOffset` [-14, 6, 16]), así que las caras quedan iluminadas con un lado en sombra.
- **Encaje (`engine/lace.js`)**:
  - `laceTexture(tinta, fondo, forma)` pinta encaje de flores sobre el color de lo que hay debajo. La tela es opaca y solo se recorta el borde festoneado: así no parpadea de lejos ni recibe una línea negra en cada agujero. Formas: `drape` (festón a los lados y abajo), `band` (solo abajo, se repite a lo ancho) y `round` (tapete).
  - `drapeGeometry` cuelga la tela del canto de un respaldo: baja por delante, pasa por encima y cae por detrás.
  - Lo usan `vehicle.seatCover` (color del encaje; el fondo es `interior`) y el prop `stool` (`colorB` sobre `color`).
- **Purpurina y coleta (`engine/glitter.js`, prefab `character`)**:
  - `glitter` (0 = apagado) cubre la piel de escamas que destellan cuando el cuerpo gira (`glitterColor`, y algunas de `glitterColorB`; `skin` es el tono que hay debajo). Van pegadas al cuerpo en su postura de reposo, así que no resbalan al moverse, y las que ocupan menos de un píxel se promedian para que no hiervan.
  - `ponytail` es el largo en metros de una coleta (`ponytailColor`) con peso e inercia. Se simula en el sistema del propio cuerpo, así que un coche en marcha no la arrastra. Necesita `model`.
  - `ponytailWidth` es su grosor (m), `ponytailFray` (0..1) le suelta mechones que se abren hacia la punta y `ponytailSticks` le clava dos palillos en el nudo.
  - `hairX` / `hairY` / `hairZ` (props, m/s², en los ejes del cuerpo) la empujan: un golpe corto y fuerte (60–150 durante 0,1 s) es un latigazo.
  - `silver` (prop, 0..1) convierte la piel de purpurina en papel de plata arrugado: `silverColor` es lo que refleja por arriba y `silverTint` por debajo y en los bordes.
  - `glasses: oval` son unas gafas pequeñas de cristal ovalado (`glassesColor`, `glassesFit`, `glassesSize`) para cualquier modelo con hueso de cabeza; no obligan a vestir el cuerpo como el resto de accesorios.
- **Fuego con forma (`fire.style`)**: `sprites` es el de siempre. `flames` usa pocas tarjetas grandes con lenguas de llama dibujadas dentro; tapan lo que tienen detrás, así que se ven también contra un cielo claro. `smoke` son las mismas tarjetas, suaves, para bruma. En estos dos, `size` y `height` son el ancho y el alto de cada tarjeta, bastan 15–40 (`count`) y `opacity` dice cuánto cubren.
- **KIZAO, bailarina de fuego**: cuerpo de purpurina azul, coleta, llamas delante y detrás, chispas y humo claro de fondo. En el 16 gira de perfil a frente (`fireDancer.turn`). El plano `fireDancerCU` sigue a `fireCar`, no a ella, porque un plano `chase` gira con su objetivo y anularía el giro. La bailarina plateada del 99–110 lleva la misma purpurina y coleta. A partir del 120 la piel es de plata (`silver`), y en el 131 la coleta da un latigazo (`fireDancer.hairX/Y/Z`).
- **KIZAO, el resto de fuegos**: el coche que vuelca (52 s), el muro de fuego (165–169 s) y el coche del cíclope (160–209 s) usan `flames`, cada uno con su `smoke` (`flipSmoke`, `wallSmoke`, `alienSmoke`). El del cíclope arde desde el maletero: las llamas tapan lo que tienen detrás, y repartidas por todo el coche cubrían las caras en los planos de cabina. `nitro` sigue con `sprites`, porque es un chorro de escape. La base de las llamas es redondeada e irregular para que no se vea un corte recto en el suelo.
- **`controlTo` en las hojas (motor)**: la pareja de `controlFrom`. Desde ese segundo el jugador deja de controlar la hoja, que sigue funcionando sola, y vuelven las bandas negras.
- **Tarjetas de título (`ui.cards`)**: `titleSize` y `outlineSize` (× su tamaño), `gap` (separación entre ambos) y `y` (positivo = abajo), los dos en % del alto de pantalla, para encajar el rótulo alrededor de la imagen. `shadow` es el color de una sombra dura desplazada bajo el título.
- **KIZAO, plano del título (200,16–209 s)**: el coche arde de perfil en la autopista de la apertura, con el héroe en el techo y la chica en brazos, como en el vídeo. Plano `titleBurn`; entidades `titleSun`, `titleFireL/R/F`, `titleSmoke`, `titleSparks`, `titleGlow`. Las hojas `climax` y `onfoot` llevan `controlTo` 200,16. La pose es fija y no depende de cómo haya jugado cada uno.
- **Puertas que se abren (`vehicle.doors`, motor)**: `left`, `right` o `both` separan las puertas delanteras de un `sedan` con `interior`. La prop `door` (0 = cerrada, 1 = abierta 70°) las gira sobre su bisagra, con su ventanilla, su retrovisor y su tapizado. `doorL` (≥ 0) mueve solo la izquierda; con el valor 2 la puerta está arrancada. Sin `doors`, el coche se construye como antes.
- **Humo que se despeja (`fire.cover`, motor)**: prop que multiplica `opacity` en los estilos `flames`, `smoke` y `billow`, para que una nube aparezca o se disipe con el tiempo.
- **Humo con volumen (`fire.style` = `billow`, motor)**: bocanadas redondas con luz y sombra que nacen en `area`, crecen hasta `size` y se quedan atrás. `drift` (m/s en x, y, z) dice hacia dónde se las lleva el aire, `life` cuánto dura cada una, `light` de qué lado viene la luz (−1 izquierda, 0 arriba, 1 derecha), y `core` / `body` / `tip` son la parte iluminada, la media y la sombra. Para neumáticos quemados y choques.
- **KIZAO, título**: la puerta del conductor está abierta y él, sentado de lado con las piernas fuera (ranura `s1`, clip `sit`). Al empezar, `titleBurst` (humo bajo, delante) y `titleHaze` (bruma azul, detrás) tapan la escena y se despejan mientras crece el fuego.
- **Brazos abiertos y viento (`avatar`, motor)**: la prop `arms` (0..1) abre los brazos en cruz por encima de la animación; `armsUp` y `armsFront` (en cuartos de vuelta, ±) los suben o los adelantan. `windX`, `windY` y `windZ` son un viento sobre el pelo y la ropa suelta, en ejes del mundo (0,3 brisa, 1,5 caída). Necesita `physics`.
- **Pétalos (`motes.shape` = `petal`, motor)**: en vez de motas de luz, pétalos opacos y curvados que giran y aletean. `size` es su largo; conviene `twinkle` 0.
- **Autopistas elevadas (`road`, motor)**: `turn` gira la carretera sobre su inicio (grados), `barrier` levanta un muro en cada borde y `deck` da grosor al tablero (`barrierColor`).
- **KIZAO, la caída (163,41–167,51 s)**: plano `girlFall` desde arriba. La chica cae de espaldas sobre un cruce de autopistas propio (`fallRoadA/B/C`, `fallCity`, `fallGround`, `fallPetals`, en x = 6000). Antes hay negro, como en el vídeo (162,12–163,41 s). `climax` lleva `controlFrom` 167,51: hasta ahí no se juega y se ven las bandas.

- **Anillos y espirales (`road`, motor)**: con `radius` (m, 0 = la línea ondulada de siempre) la carretera gira en círculo hacia +x (negativo: hacia −x). `climb` son los metros que sube por vuelta, `bank` el peralte en grados (borde exterior más alto) y `piers` pone un pilar cada tantos metros, de `pierDepth` de alto. Tras `s` metros, con `a = s / radius`: `x = radius·(1 − cos a)`, `z = radius·sin a`, `y = climb·a / 2π`; a `o` metros del centro se suma `o·cos a` a x, `−o·sin a` a z y `−o·tan(bank)` a y. Un coche la recorre con esas mismas fórmulas en sus bindings.
- **`vehicle.pitch` (motor)**: morro arriba, en vueltas (negativo = abajo), para cuestas.
- **KIZAO, el cruce de autopistas (110,18–120,58 s)**: el coche cae sobre una espiral que baja alrededor de una torre roja (`spiral`, `spiralTower`, en x = 9000), con anillos por encima (`spiralRing…`), ciudad (`spiralCity`, `spiralBlocks`), sol rojo (`spiralMoon`) y bruma propia (`spiralFog`). Tomas: `aerial` (la cámara cae con el coche), `landChase`, `spiralHigh` (114,2) y `spiralTowerCam` (115,4). Desde 116,38 va por un tablero recto elevado (`spiralDeck`).
  - `fly.lz` y `fly.lx` siguen siendo los metros recorridos y el desvío lateral; los bindings de `car` y `alien` los pasan a la espiral (`a = (lz + 30) / 34`).
  - Se conduce hasta aterrizar: `fly` lleva `controlTo` 114, y desde entonces salen las bandas negras y el coche se centra solo. El aterrizaje se juzga igual que antes.
- **Neón por plantas (`street.neon`, motor)**: colores separados por comas; un tubo de luz rodea cada planta de cada edificio (`neonHeight` de alto). La luz corre por la calle en oleadas: una cada `neonEvery` metros, con `neonTail` de esa distancia encendida. Props: `neonGlow` (brillo, 0 = apagado y sin coste), `neonAt` (dónde van las olas, en metros, p. ej. `t * 40`) y `neonAll` (todo encendido).
- **`tendrils` (motor, `engine/tendrils.js`)**: cables o tentáculos que brotan de un cuerpo (`attach`, `position`, `direction` en sus ejes; −z = la espalda) y se retuercen. Props `grow` (0..1, cuánto han salido) y `sway`.
- **`vehicle.ghost` (motor)**: con 1 el coche desaparece y solo queda su volante (hace falta `interior`); quien va dentro parece volar.
- **`avatar.eyeGlow` (motor)**: los ojos se vuelven luz pura, del color `eyeGlowColor`. **`moonLight.power`** multiplica la intensidad de la luz principal.
- **KIZAO, el sueño de neón (84,27–92,06 s)**: el coche se esfuma y el héroe vuela con el volante por la `avenue`, con las plantas de neón en oleadas.
  - Tomas: `dreamHead` (84,27, la nuca), `dreamChase` (85, desde arriba; `frame.roll` da una vuelta entera hasta 89,5), `dreamSelfie` (89,55, de frente), `dreamWings` (91, los cables `dreamCables` abiertos) y `dreamFace` (91,6).
  - Tiene su propio acabado, `neonLook`, con el brillo de borde neutro para que el asfalto quede gris; `dreamLook` empieza ahora en 92,06.
  - El juego no cambia: los mandos siguen al revés hasta 92,06. Ya no se usan el coche gigante ni 14 de las 18 cintas de neón.
- **Rótulos a pincel (`ui.cards[].brush`, `engine/brush.js`)**: el título de una tarjeta pintado con una brocha medio seca en vez de con una tipografía.
  - Un trazo por línea, con puntos `x,y,ancho` (x de 0 a 100 a lo ancho del rótulo; y en la misma unidad, hacia abajo). `dry 0.8` al final de la línea deja ese trazo más seco.
  - `brushDry` (lo seca que va la brocha) y `brushRough` (lo rotos que quedan los extremos), de 0 a 1. `title` se conserva como nombre para lectores de pantalla.
  - Las tarjetas con pincel miden el título, el contorno y el `gap` sobre el mayor marco 16:9 que cabe en la pantalla, así que conservan su composición en cualquier tamaño.
  - Para cualquier tarjeta: `color`, `outlineColor` y `outlineWidth` (× el grosor de la línea).
  - En el Studio, todo esto está en UI → *Title and credit cards*. KIZAO lo usa en キザオ (200,16–209 s).
- **Calles viejas (`street.age`, `street.ivy`, `engine/streetage.js`)**: `age` (0 = como nueva) es la proporción de casas de tablas, chapa ondulada o ladrillo.
  - Trae persianas pintadas, puertas correderas, fruterías, carteles, bajantes, aparatos de aire, cajas de botellas, toldos a rayas y asfalto gastado. En las escaleras, barandillas de tres barras a los lados y ninguna en medio.
  - `ivy` es la proporción de casas (y de muros de escalera) con hiedra. La disposición de la calle no cambia con ninguno de los dos.
  - En todas las calles: los arbustos tienen hojas y los obstáculos son cajas de botellas, cubos de metal, vallas y conos de verdad.
- **Tramos de solo mirar (`watch` en las hojas)**: `"69.77-71.48, 72.48-74.62"`. Entre esos segundos el jugador no controla la hoja y vuelven las bandas negras; `interactive` vale 0, así que las fórmulas pueden conducir solas mientras tanto. En el Studio: Sheets → *Only watched during (s)*.
- **Sombras de una calle entera (`moonLight`)**: props `reach` (medio ancho en metros de la zona con sombras; 8 por defecto) y `ahead` (esa zona, adelantada en z), y el parámetro `shadowMap` (resolución; 2048 para `reach` 30).
- **`userData.noRim` en un material**: sin luz de borde en el cel shading (para hojas).
- **KIZAO, el callejón (57,9–84,27 s)**: la `street` lleva `age` 0,8 e `ivy` 0,4, y tiene su acabado propio, `alleyLook` (sombra verdosa, sol bajo de lado y aire claro al fondo).
  - Planos: `stairsUp` (69,77, la escalera de lado, subiendo), `stairsDown` (72,48, de lado, bajando) y `stairsFront` (73,75, de frente, con la cámara inclinada).
  - En el plano del héroe (65,2–66,35), de la escalera a la chica (69,77–76,91) y desde 80,36 hasta el sueño hay bandas, el coche se conduce solo y no puede chocar. Al volver el control sigue esquivando solo medio segundo (`handBack`), y hasta 1,3 s (`handWait`) si el jugador aún no ha pulsado.
- **Coches de goma (`vehicle.rubber`, `engine/rubber.js`)**: la carrocería entera se arquea, se retuerce, se estira y se aplasta como en los dibujos animados, con su sombra, sus asientos y quien va dentro.
  - Sola, responde a la conducción con muelles: los giros la curvan y la retuercen, la pendiente la arquea, acelerar o frenar la estira o la encoge, y al aterrizar se aplasta y rebota. `jelly` dice cuánto (1 = tal cual, 0 = rígida).
  - Para posarla a mano (se suma a lo anterior): `arc` (plátano visto de lado: + con las puntas arriba, − abajo; radianes en cada punta), `nose` y `tail` (una sola punta), `snake` (plátano visto desde arriba), `twist` (el morro contra la cola), `stretch`, `squash` y `swell` (+ morro grande, − cola grande).
  - Solo los coches con `rubber` tienen la malla más dividida y pagan el coste.
- **KIZAO, coches de goma en el callejón (57,9–84,27 s)**: `car` y `alien`. En las escaleras el coche salta (`drive.hp` = 0..1 en cada salto) y `drive.rush` lo frena delante de la cámara y lo acelera antes y después. En los planos de caras va rígido, para no mover el encuadre.
  - Las ruedas de un coche con `rubber` giran con la marcha (más despacio que las de verdad, para que se note) y las de delante se orientan en los giros. Al ladearse (`tilt`) se apoya en dos ruedas en vez de hundirse en el suelo.
- **KIZAO, los coches según el tramo**: como en el vídeo, rígidos hasta 30,78 s. En la persecución por la autopista (30,78–57,9 s) casi no se deforman (`jelly` 0,35), pero se ladean hasta ponerse a dos ruedas. En el callejón son de goma y se ladean en los saltos.
  - Humo: `driftSmoke` en el derrape (55,48–57,85 s) y al entrar en el callejón; `tyreSmoke` en los giros fuertes y al aterrizar.
- **Una esquina a medida** (`engine/shopfront.js`): `street` genera una calle entera desde una semilla; estas dos piezas sirven para montar a mano un sitio concreto en el que la cámara se queda quieta.
  - `shopfront`: un edificio. `shops` dice qué hay en la planta baja, de izquierda a derecha (`burst`, `doors`, `graffiti`, `grocer`, `tent`, `mahjong`, `posters`, `shutter`). Lleva rótulo con texto de verdad (`sign`, `signSmall`), cartel de caja que se lee hacia abajo (`box`), letras grandes en la fachada o en un lateral (`board`, `boardSide`), toldo (`awning`) y suelo gastado delante (`apron`). Con el mismo `texSeed`, `litWindows` y `texInk` que una calle, comparte sus texturas.
  - `stairway`: escalera exterior que sube alejándose de su frente, con barandillas y rellano.
- **`keys(x, x0, v0, x1, v1, …)` en las fórmulas**: un valor que pasa por puntos clave con una curva suave que no se pasa de los picos. Sirve para animar un movimiento a mano: `car.x = keys(t - 67.7, 0, -9.5, 0.3, -3.4, 0.8, 4.1, 1.5, 0)`.
- **KIZAO, el derrape ante la tienda «UFO»** (66–69,77 s, no interactivo): plano fijo `ufoCorner` con el decorado `ufoShop`, `ufoBar`, `ufoLeft`, `ufoTop` y `ufoStairs`. Los dos coches usan las mismas curvas `keys()`: el gris empieza en 66 s y el blanco en 67,7 s. El humo es `ufoSmoke`.
- **KIZAO, al recuperar el volante** en el callejón los choques no cuentan durante `handBack` segundos: el corte podía caer con el coche ya encima de un obstáculo.
- **`flip` en los vehículos**: vueltas de campana hacia delante, en vueltas completas (negativo = hacia atrás). El coche gira por el centro de la carrocería, no por las ruedas, y sus pasajeros giran con él. Hay que darle altura con `y` para que no roce el suelo.
- **KIZAO, las volteretas** (72,48–74,62 s, no interactivo): los dos coches bajan la escalera dando una vuelta completa, en un solo plano de frente (`stairsFront`). El giro va con el avance por la escalera (`drive.z` y `alien.z` de 208 a 238), así que siempre acaba al tocar el suelo.
- **Materiales del `look`** (con `toon` activo; todo a 0 = como antes):
  - `gloss`: la pintura de los coches refleja el sitio, más fuerte de refilón. `glossSky`, `glossHorizon` y `glossGround` son sus colores; `glossWalls`, la altura de las paredes a los lados (0 = carretera abierta, ~1,3 = callejón).
  - `wear`: manchas, chorretones y grano en edificios y suelos. `relief`: sus bultos a la luz. `sheen`: el suelo gastado recoge el cielo de refilón.
  - `dapple`: el sol llega a manchas, como entre hojas y cables, solo sobre edificios y suelos. `dappleSize`: metros por mancha.
  - Los reciben los materiales marcados con `material.userData.paint` (carrocerías) o `material.userData.wear` (`street`, `shopfront`, `skyline`, asfalto y barreras de `road`). `userData.noRim` quita la luz de contorno, que en un suelo rasante lo lavaba entero.
- **Sombras de contacto** (`occlusion`, `occlusionSize`, `occlusionColor` en el `look`): oscurecen esquinas, aleros y bajos a partir de la profundidad, a media resolución. El medidor de rendimiento las quita primero en equipos lentos.
- **`shaded` en `road`**: el asfalto recibe la luz de la escena y la sombra de los coches (apagado = color plano).
- Las props `gloss`, `dapple` y `occlusion` del `look` multiplican su parámetro, para subirlas o bajarlas por plano.
- **Fachadas con volumen (`street.volume` de 0 a 1, `shopfront.volume` sí/no; `engine/facade.js`)**: construye lo que antes estaba solo pintado: marcos, alféizares, tejadillos y rejas justo donde la textura tiene sus ventanas, listones en las paredes de madera, aleros de tejas, postes y cajón de persiana en las tiendas, faldón y brazos en los toldos, balcones con barrotes, cables y contadores. En `street` necesita `age` y no cambia la distribución de la calle; las barandillas y los postes pasan a ser redondos.
  - Lo pequeño (marcos, rejas, listones, cables) no da sombra y solo se dibuja a menos de 70 m de la cámara (`FINE` en `street.js`). El resto va en tramos de 35 m, para no dibujar los que no se ven.
- **Carrocerías con curvas (`vehicle.curves`, `engine/bodywork.js`)**: para `sedan` y `coupe`. Costados abombados, cabina que se cierra hacia el techo, aletas sobre las ruedas, morro y cola que se estrechan, capó y techo curvos, pasos de rueda redondos y bajos más cerca del suelo. 0 = como antes, 1 = lo normal, hasta 1,5. Es compatible con `rubber`, las puertas y el interior; las ruedas no se tocan.
- **KIZAO**: `volume` 0,85 en la calle del callejón y activado en los edificios de la tienda «UFO»; `curves` 1 en `car`, `alien`, `dancerCar`, `fireCar` y `flipCar`.
- **Arranque y shaders**: three.js prepara un programa por cada material y por cada número de luces visibles. Al cargar, `warmUp` aplica antes el cel shading (si algún `look` lo usa), para no compilar dos veces, y un `vehicle` con `lightIntensity` 0 no crea su luz. Con `?debug`, la consola dice cuántos programas se preparan (KIZAO: 172, antes 279). Para no subirlos, mejor pocas luces y siempre las mismas que muchas que aparecen y desaparecen.
- **Volar entre nubes (`engine/cloudscape.js`)**: tres piezas nuevas.
  - `cloudscape`: un cielo de nubes por todas partes, también por debajo. `top`, `horizon` y `bottom` son el aire; `lit` y `shade`, las nubes; `cover`, cuánto cielo ocupan; `size` y `wisp`, su tamaño y lo deshilachadas que están; `sunDirection`, `sunColor` y `sunGlow`, el sol. Puede haber varios (uno por momento), pero solo uno visible a la vez. Tapa el `sky` normal, que sigue dando luz y reflejos.
  - `cloudbank`: jirones de nube que pasan junto a la cámara. Están quietos en el mundo y se repiten a lo largo de z. `clear` deja libre el centro del camino, para no tapar lo que el jugador tiene que ver; `near` los desvanece al acercarse.
  - `glints`: destellos de cuatro puntas sobre algo brillante (`attach`), cada vez en un sitio.
- **`debris`**: `spread` reparte las piezas hasta esos metros más hacia fuera (decorado, no obstáculos), y los coches lejanos tienen cristales, parachoques y faros. **`primitive.detail`**: lados de una esfera, para que las grandes no se vean poligonales.
- **KIZAO, el vuelo (103,2–110,18 s)**: tres cielos, como en el vídeo. `goldSky` (nubes doradas, chatarra `flyJunk` y el coche gris dando vueltas), `hazeSky` (bruma azul con la bailarina) y `blueSky` (azul con el sol rojo). Cada uno tiene su `cloudbank` y su `fog`; los dos primeros, también su `look`. La calle se oculta durante el vuelo.
  - El primer obstáculo llega medio segundo más tarde: antes chocaba hasta el piloto automático. `floaters.start` y `floaters.gap` deben cuadrar con `D0` y `G` de la hoja `fly` (`D0` = posición z + `start`).
- **Borde de autopista (`roadside`, `engine/roadside.js`)**: lo que hay a los lados de una autopista elevada. No trae asfalto: se pone sobre un `road` o un `street` (con `alleys` 1, un `street` se queda sin edificios).
  - Murete (`wall`), barandilla (`handrail`), valla metálica que se inclina hacia la calzada (`fence`, `fenceHeight`, `fenceLean`, `wire`), farolas (`lamps`, `lampHeight`, `lampArm`), pórticos con señales (`gantries`, `signText`: «grande|pequeño», separadas por comas), líneas de carril (`lanes`), losa y pilares (`deck`, `piers`). Los lados son `left` / `right` mirando hacia +z (left = +x).
  - Sus piezas largas van cortadas cada 5 m para doblarse con `frame.bend`, `coil` y `twist`. Cualquier pieza larga nueva que se use con ellos tiene que hacer lo mismo: si solo tiene vértices en las puntas, no sigue a la calzada.
- **KIZAO, el duelo (120,58–200,16 s)**: autopista elevada al anochecer, como en el vídeo. `expressway` es solo la calzada y la rampa final; `duelSide`, los bordes; `duelSkyline`, `duelCity`, `duelGround` y `duelTower*`, la ciudad; `duelOver*` y `duelBeside`, las otras autopistas. Tiene cielo (`duskSky`), niebla (`duskFog`) y `duelLook` propios. Las fórmulas de `look.*` están copiadas en `duelLook.*`: si se cambia una, hay que cambiar la otra.
  - La calzada mide 17 m porque el coche gris, al coger impulso, se separa hasta 9 m del centro.
  - En los planos de la bailarina de fuego (120,58–122,34, 126,3–127,15, 133,1–133,95 y 135,35–136,2 s) solo se ven ella, su coche, `fireSky` y las chispas (`fireSparks`, `fireGlints`): la autopista y los otros coches se ocultan.
- **Andamio (`scaffold`, en `engine/roadside.js`)**: tubos, diagonales y tablones. `size` es ancho, alto y fondo; `bay` y `level`, la distancia entre postes y entre pisos; `planks` y `braces`, cuántos huecos los llevan; `ragged`, lo irregular que acaba por arriba.
- **Barrera `roadblock` de `street`**: dos caballetes amarillos, dos barras a rayas y la señal redonda de «通行止» por las dos caras. Sigue siendo rompible con `knocked`.
- **`burst` con `shape: pole`**: trozos de barra, para barreras y vallas rotas. **`primitive.pattern`**: pavimento de anillos (`rings`) o de losas (`grid`) sobre el color, con `patternSize` metros por pieza.
- **KIZAO, la carrera y la rampa (92,06–99,93 s)**: barrio viejo al atardecer, como en el vídeo. `runStreet` es la calle con las 5 barreras; `runRamp`, `runPaving` y `runWall*`, la rampa de hormigón; alrededor, `runSpiral`, `runRoof`, `runScaf*`, `runBridge` y la ciudad (`runSkyline`, `runGround`). Tiene cielo, niebla y look propios (`runSky`, `runFog`, `runLook`). `avenue` queda solo para el sueño de neón.
  - La hoja `dream` tiene `watch` en 92,06–93,25 (plano `barrierCam`: el coche rompe solo la primera barrera) y en 97,15–101,6 (la rampa en espiral, el parabrisas amarillo y los coches en el aire): ahí hay bandas y no se conduce. Quedan 4 barreras para el jugador; sin tocar nada se rompe solo la primera y el resultado sigue siendo perder.
  - Las barreras de `runStreet` (`position` z + `obstacleStart`, `obstacleGap`) deben cuadrar con `B0` y `G` de la hoja, y la rampa (z 745–785, 7 m) con `R1` y `H`.
- **Metal pulido de perfil (`engine/chrome.js`)**: dos piezas nuevas.
  - `beastHead`: cabeza de bestia cromada, mirando hacia −x. Es una tarjeta plana con el volumen calculado en el shader: solo funciona de perfil, con la cámara en su +z. `crack` (0–1) extiende las grietas desde el morro y `burst` (0–1) revienta el cráneo y lo incendia. `backdrop` debe ser el color del fondo (el de `look.void`), porque los bordes y las llamas se mezclan con él.
  - `bullet`: bala estriada que apunta hacia +x. `turn` la hace girar sobre su eje y `tilt` la levanta.
- **KIZAO, la bala (157,9–160,38 s)**: plano fijo `bulletCam` en un decorado aparte (x 8000) sobre fondo blanco, con `beastHead`, `bullet`, `beastSparks` y `beastShards`. El impacto es en 159,2 s. Si `shoot.lethal` es verdadero, el cráneo revienta; si no, la bala rebota y solo quedan unas grietas. La hoja `shoot` tiene `watch` en 157,63–160,38: ahí hay bandas.
- **Rampa en espiral (`helixRamp`, `engine/helix.js`)**: rampa de aparcamiento que sube alrededor de un tambor, con muretes, pilares, vigas y pavimento de anillos; las vueltas de arriba hacen de techo.
  - `radius` es el del centro del carril; `climb`, los metros que sube por vuelta; `from` y `to`, dónde empieza y acaba, en vueltas. Para llevar un coche por ella con un ángulo `a` en radianes: x = radius · cos(a), y = climb · a / 2π, z = radius · sin(a), `heading` = −a / 2π.
  - `glow`, `glowAt` y `glowSide` pintan una luz cálida en suelo y muros. No es una luz real, así que no obliga a compilar más shaders.
- **KIZAO, la rampa en espiral (97,15–98,7 s, no interactivo)**: decorado aparte (x 8000, z 3000) con `helix`, `helixCity`, `helixGround` y `helixLook`. Plano `helixIn` (los coches suben y derrapan) y plano `helixOut` (a dos ruedas contra el muro, con `helixSparks*`, y el coche gris pasa al lado). Los coches siguen fórmulas fijas mientras la hoja `dream` avanza sin ellos, y en el salto vuelven a la hoja.
  - La hoja `dream` tiene ahora 5 barreras (`N`, igual que `runStreet.obstacles`) y `lucid` pide 4.
- **Líquido en el aire (`splash`, `engine/splash.js`)**: un chorro espeso a cámara lenta, con brazos, gotas y trozos de comida.
  - `path` son los puntos por los que vuela ("x y z, x y z, …"); `width`, el radio de la parte más gruesa; `bits`, los trozos: bun, heel, patty, cheese, tomato, lettuce, ice, fry, cup, lid.
  - `flow` (0..1) es cuánto ha salido ya y `age` cuánto lleva volando: se hincha y los trozos giran. Con `grow` y x / y / z se lanza contra la cámara.
- **Ropa de los personajes**: `hat: hood` es una capucha puesta (en `character` y `avatar`); `loose` separa la camiseta y el pantalón del cuerpo (0,03 = sudadera; solo `character`); `hold: cup` pone un vaso de café en la mano, colocado con `holdOffset` y `holdTurn`.
- **KIZAO, el peatón (80,36–82,05 s, no interactivo)**: esquina aparte (x 8000, z 5000) con `pedShop`, `pedStairs`, `pedWall`, `pedBooth` y `pedHouse*`. Plano `pedSlide` (el coche gris derrapa y `pedWaits` está delante con el café) y, en 80,83, plano `pedHit` (cámara lenta: `ped` sale despedido junto al capó y `pedSplash` acaba tapando la cámara). El coche es `alien`, con fórmulas fijas; el del jugador sigue su calle sin cambios. Sustituye al plano `shopTrack`.
- **Parabrisas manchado y retrovisor (`vehicle`, `engine/stain.js`)**: solo en `sedan` y `coupe` con `interior`; todo apagado por defecto.
  - `stainColor` activa la mancha y la prop `stain` (0..1) la extiende por dentro del cristal desde `stainFrom`, con un borde irregular de color `stainEdge`. No usa luces.
  - `mirror` cuelga un retrovisor. Su reflejo es una calle pintada, no un segundo render. `headliner` pone un techo interior oscuro. La prop `lining` a 0 los oculta (en KIZAO solo se ven en `pedCabin`, y el techo también en `juicePOV`).
- **Transición `window`** (cue `shot`): el plano nuevo aparece dentro de un marco de la imagen anterior y la cámara entra por él. `at` y `size` dicen dónde está el marco; en el panel de cues son los cuatro números que salen al elegirla.
- **KIZAO, dentro del coche gris (82,05–84,27 s, no interactivo)**: en la avenida (`avenue`). Plano `pedCabin` (`beanie` y `thug` gritan, el parabrisas se mancha y la cámara va al retrovisor); en 82,8, `mirrorStreet` con la transición `window` (el coche blanco, `car`, viene a dos ruedas); en 83,5, `heroEyes`. Durante el plano, `sun.power` y `ambient.intensity` bajan según se tapa el cristal. Sustituye a la vuelta al plano `drive`. Si cambias el final de `pedCabin`, ajusta `at` y `size` del cue 82,8.
- **Líquido en el parabrisas (`vehicle`, `juiceColor`)**: como la mancha, pero translúcido: tiñe lo que hay detrás y brilla con el sol. La prop `juice` (0..1) lo extiende desde los dos lados y la parte alta; al bajar se retira hacia los lados y se abre en huecos (`juiceHoles`).
- **Conos (`cones`, `engine/cones.js`)**: fila de conos de tráfico con una barra a rayas; una sola malla. `slope` los inclina en una rampa.
- **KIZAO, el parabrisas amarillo (98,7–99,93 s, no interactivo)**: plano `juicePOV`, desde dentro del coche gris (`alien`), que sube por `runRamp` hacia `runCones` con el sol de frente (`juiceSky`, `juiceLook`). Para hacerle sitio, la rampa en espiral dura 1,55 s en vez de 2,4: sus fórmulas van a 1,5× y `helixOut` entra en 97,98. El coche blanco no se oculta, baja 60 m: ocultarlo apaga su luz y obliga a compilar otros programas.
- **Destello de los faros (`vehicle`, `flareColor`, `engine/flare.js`)**: un halo en cada faro, más fuerte cuanto más mira el coche a la cámara. La prop `flare` lo enciende. Son sprites, no luces; siguen a la carrocería si el coche es de goma. `under` pone detalle en los bajos (sedan y coupe), para planos desde abajo.
- **KIZAO, los coches desde abajo (99,93–101,9 s, no interactivo)**: plano fijo `skyBelow`, mirando al cielo (`belowSky`) en x = 6000, lejos de la calle. `alien` se dobla (`arc`), `car` da vueltas hasta la cámara con los faros encendidos, y vuelan `skyConeA/B/C`, las barras `skyBarA/B` y el borde de la rampa (`skyBlock`). Las posiciones salen de la posición en pantalla y la distancia en cada momento. Como en el vídeo, sustituye al salto visto de lado y al capó: los planos `rampLeap` y `hoodPOV` siguen en la pieza, sin usar.
- **Ojo en primerísimo plano (`eyeMacro`, `engine/eyeball.js`)**: un ojo dibujado por shader en una tarjeta plana (iris con fibras, pupila, párpados, pestañas y piel), para planos a los que no llega el ojo de un personaje. `burn` lo sobreexpone y `fringe` separa los colores en el borde.
- **KIZAO, hasta el ojo (101,9–103,2 s, no interactivo)**: `eyeDive` (plano `path` sobre `hero`) va del capó al ojo atravesando el parabrisas; en 102,96, el plano `eyeIris` pasa a `eyeBig` y acaba en blanco. El destello de los faros tapa el primer corte y un fogonazo, el segundo. `car` está quieto en x = 6000, y = 90, bajo `belowSky`.
  - La hoja `fly` empieza en 101,6, pero con `watch` hasta 103,2, y `x` y `z` esperan hasta entonces: los obstáculos esperan también (ver las gigantes, más abajo).
- **Aviso de controles (`teach`)**: sale cuando el jugador puede conducir de verdad (después de `controlFrom` y fuera de `watch`), no al empezar la hoja.
- **Luz de borde de color (`look`: props `edge`, `edgeAt`, `edgeHue`, `edgeX`, `edgeY`; param `edgeWidth`)**: un contraluz en `post.js` sobre lo que está más cerca que `edgeAt`, solo por el lado al que apunta `edgeX`/`edgeY`. Usa la profundidad: no añade luces ni programas. Va bien con `void` (fondo blanco).
- **Cara de dibujo (`gagFace`, `engine/gagface.js`)**: ojo saltón, boca enorme con dientes y lengua, sobre la cabeza de un avatar. **Retrovisor (`rearMirror`, `engine/rearview.js`)**: tarjeta fija delante de la cámara con un hueco redondeado. `eyeMacro` gana el prop `glint` (destello en el iris).
- **KIZAO, retratos del tiroteo (139,31–155,4 s)**: sobre fondo blanco (`duelLook.void`), en un plató vacío en x = 6000–6030, y = 120.
  - `heroHowl` (139,31–141,4, no interactivo: `watch` de `shoot`): el protagonista boca abajo, gritando. `cyclopsHowl` (146–147): el cíclope con el bazuca, delante de `stageWall` para que se vea el humo. `mirrorDriver` (148,25–149,38). `beanieYell` (154), `girlStare` (154,52) y `girlIris` (155,02).
  - El inserto del cíclope cae entre dos cohetes; el anterior (145,22–146,24) tapaba uno. De 154 a 155,4 no se ve la mira, así que pulsar no cuenta como disparo.
- **Degradado en las formas (`primitive`: `colorB`, `gradient`)**: el color pasa a `colorB` a lo largo de una dirección, en los ejes de la forma. **Tamaño de las lentejuelas (`character`: `glitterSize`)**: 1 = purpurina fina; 2 o más para cuerpos vistos de cerca.
- **KIZAO, las gigantes (107,35–109,65 s, no interactivo)**: cámara a ras de suelo (`giants`, y = 400) y cuatro bailarinas (`giant0`–`giant3`) que pasan por encima en bucle. La fase `keys(...)` de `giantN.z` vale un entero cada vez que una está sobre la cámara. Parecen gigantes por la perspectiva: miden 1,7 m. `giantSun` (con degradado), `giantCity`, `giantSky` y `giantLook` solo existen en ese plano, y `frame.twist` se anula (torcía el sol, por lejano). Después, `womanTail` hasta 110,18.
  - El vuelo se conduce de 103,2 a 105,64 con dos obstáculos (`D0` 844, `G` 29) y siempre con `flyChase`. Antes eran seis, y tres caían mientras la cámara miraba a la bailarina. Si se cambian `D0`, `G` o `N`, hay que cambiar igual `start`, `gap` y `count` de `floaters`.
- **KIZAO, el conductor**: rastas cortas (esculpidas en `driver-head.glb`), gafas `shades`, collar (`beads`) y guantes (`engine/trinkets.js`, `engine/wardrobe.js`). La americana, con solapas y raya diplomática, va pintada en la textura `Tops` de `driver.vrm`, así que su `look` ya no tiñe esa parte. El plano de 22,9 s es `driverWheel`.
- **Cabeza modelada (`headModel`, `engine/headmodel.js`)**: un `.glb` que sustituye a la cabeza de un `avatar`, con mirada y formas animables. Detalles en `docs/motor/04d-prefabs-props-y-efectos.md`.
- **Gestos con inercia (`engine/muscles.js`)**: las expresiones de los avatares y de las cabezas con `mimic` nunca saltan de una pose a otra: se tensan rápido y se relajan más despacio. No uses `sin` rápidos para que una boca «hable»: queda de dibujo barato. Una expresión sostenida basta. El único grito de dibujo animado de KIZAO es `beanieScream` (49,6–50,4 s, `beanieHead.pop`), como en el vídeo.
- **Luz propia de una cara (`headModel`, acabado `skin`)**: con `key` la cara tiene su propia luz (`keyTurn`, `keyLift`, `keyColor`). `keyShade` a 1 la vuelve dura: nariz, cejas y pómulos dan sombra sobre la propia cara. `keySoft` difumina ese borde, `keyGain` multiplica la luz y `shadeColor` es el color de la parte en sombra. No añade luces a la escena: el mapa de profundidad se dibuja solo mientras `keyShade` está activo (y una vez al cargar). `chin` (≈ 1) evita que la barbilla se estire al levantar la cabeza.
- **Cara clavada a mano (`avatar.posed`)**: a 1, el avatar no parpadea solo y su cabeza modelada cambia de gesto en un dibujo, sin suavizarlo. Para planos con poses clave.
- **Telas y cielos en las formas (`primitive`)**: forma `drape` (un paño sobre un respaldo) y dibujos `lace` (encaje: `color` = fondo, `colorB` = hilo) y `clouds` (cielo pintado para una ventana: `color` = cielo, `colorB` = nube iluminada).
- **KIZAO, el retrato del protagonista (20,6-22,9 s)**: la cabeza se ajustó a marcas tomadas sobre cinco fotogramas del vídeo (solo posiciones, sin usar sus píxeles). La cámara y la inclinación de la cabeza son las que salieron de ese ajuste. Las entidades `port*` son el interior de este plano: pared, montante, ventana, reposacabezas y teléfono.
- **Expresiones y ojos (`headModel`)**: además de `open`, `smile`, `grit`, `angry`, `brows`, `wide`, `blink` y `smirk`, hay `cocky` (párpados pesados y una ceja arriba), `worry` (cejas de miedo o pena), `laugh` y `frown` (boca abierta, contenta o disgustada) y `oo` (labios redondos). Se suman entre sí; una cabeza sin esa forma la ignora. Las formas pueden llevar normales, y entonces la luz cambia con el gesto. Ojos: `pupil` (× su tamaño), `white` (brillo del blanco) y el prop `irisGlow` (luz propia del iris, 0–2).
- **KIZAO, las caras**: `beanieHead`, `heroHead`, `driverHead` y `girlHead` son cabezas (`*-head.glb`) sobre los avatares VRM, que solo ponen el cuerpo. **Base**: dos personajes de Blender Studio, **Snow** (héroe y conductor) y **Rain** (chica y chico del gorro), © Blender Foundation | studio.blender.org, **CC-BY**: el crédito es obligatorio y está en las tarjetas finales (`ui.cards`) y en `catalog.json`; no quitarlo. Las expresiones salen de los controles de cara de los propios artistas, no de fórmulas. Quienes comparten base llevan otra forma de cabeza, no solo otro pelo: una deformación amplia y suave, igual para todas las expresiones, que alrededor de los ojos solo mueve y escala. La barba del conductor es la propia piel levantada, así sigue cada gesto. El color va en los vértices (`paint` vacío), y en los primeros planos la cara lleva luz propia (`key`). A esos `.vrm` se les han quitado la miniatura, las texturas y las formas de la cara oculta: para volver a la cara original hay que recuperarlos de antes de este cambio. El coche usa su forro oscuro (`lining`) solo en los retratos del héroe. **Doble exposición (141,6–144,1 s)**: `ghostFace` es la cabeza del chico del gorro, sola ante un fondo blanco (`portraitBg`), filmada por `portraitCam` y mezclada en `screen`: el blanco borra la carretera fuera de la cara, como en el vídeo.
- **Acabado `glass` del avatar**: refleja una habitación simulada (cielo claro, horizonte brillante y suelo oscuro) y se aclara en los bordes, para que parezca vidrio grueso.
- **KIZAO, el cíclope**: cuerpo desnudo de vidrio (la ropa del modelo va oculta en `look`) y dos cabezas esculpidas a medida: `cyclopsHead` (`cyclops-calm.glb`, tranquila) y `gag` (`cyclops-gag.glb`, de dibujo animado, en 146–147 y 170–171,6 s). En el cupé va sentado más bajo para que el techo no le corte la cabeza.
- **Guantes y mangas (`avatar`: `gloves`, `sleeves`; `engine/wardrobe.js`)**: se recortan del propio cuerpo del VRM según los huesos de cada vértice y se separan unos milímetros de la piel, así que siguen cualquier clip. En KIZAO los llevan el conductor y la del gorro.
- **Ropa modelada (`avatar`: `outfit`, `outfitHides`; props `outfit`, `flutter`; `engine/outfit.js`)**: un `.glb` con piel que se une a los huesos del avatar por su nombre. El forro se oscurece solo y las partes sueltas (alfa del color de vértice) ondean. Un morph `still` guarda cómo cuelga sin viento; `flutter` 0..1 va de ahí a la forma abierta. En KIZAO, la sudadera y el top desteñido de la chica (`girl-outfit.glb`): colgando en el coche, abierta en las dos caídas. También lleva un pantalón ancho oscuro (`outfitHides` quita la falda del modelo) y la capucha puesta en el final. La piel que tapa siempre el pantalón se ha quitado de `girl.vrm` para que no asome.
- **Barba e iris irisado (`avatar`: `beard`, `beardColor`, `beardFit`; prop `prism`; `engine/faceextras.js`)**: una segunda piel sobre la malla de la cara o del iris (mismos huesos y gestos), pintada según la forma en reposo: se mueve con la boca y no toca las texturas del modelo. **Boca en primer plano (`mouthMacro`, `engine/mouthmacro.js`)**: labios, dientes, bigote, perilla y aros de nariz en una tarjeta plana, como `eyeMacro`.
- **KIZAO, primeros planos del protagonista**, en el decorado de las gigantes: `heroGaze` (106,2–107,35, iris irisado), `heroOut` (110,18–111,15, brazos abiertos entre los edificios) y `mouthBigShot` (111,15–111,95).
  - El control del aterrizaje empieza en 111,95 (antes, en 110,18): `watch` de `fly` llega hasta ahí y `lx` no se mueve mientras tanto. El coche toca suelo en 113,62, como antes.
- **Cuerpo de luz (`avatar` con `finish: glass`: prop `spirit`, param `spiritColor`)**: la piel de gel pasa a ser luz: interior de color profundo, bordes casi blancos y corrientes que suben por dentro. De 0 a 1; por encima de 1, más brillo (para un golpe). Con 0 no cambia nada.
- **KIZAO, la pelea de luz (179,3–191,8)**:
  - `heroHang` (179,3–181,15): el protagonista cuelga cabeza abajo junto al coche, agarrado al canto de la puerta (`hangDoor`), con los ojos encendidos y el fuego detrás.
  - Explosión a su espalda hasta 185,2 (`blast`, `blastSmoke` y `bigBoom`, que se reutiliza).
  - Dentro del coche, el cíclope es de luz azul y destella con cada puñetazo acertado (`onfoot.punchT`). `lightFaces` (188,75) sustituye a `girlScream`, y `lightKick` (190,18) a `coupeInside`, que se sigue usando en 49,6.
  - Los tiempos y teclas de `onfoot` no cambian.
- **Lápida con pantalla (`stele`, `engine/stele.js`)**: marco, panel hundido y zócalo. Con `screen`, el panel muestra barras de luz (`rows`, `dark`, `light`); la prop `fire` lo pone al rojo con un dibujo (`picture`) y `pale` deja la piedra pálida. `scatter` tiene la misma forma (`shape: stele`) para ponerlas por docenas.
- **Cielo (`sky`)**: `haze` / `hazeColor` / `hazeSize` (aire cálido alrededor del sol; también prop), `height` (a qué altura se llega al color de arriba) y una franja de luz en el horizonte (`bandColor`, `bandWidth`; props `band` y `bandWide`).
- **Terreno: `lumps` / `lumpSize`**: suelo pisado e irregular, dibujado con la luz.
- **Pagoda: `door`** (la habitación central es una puerta abierta; usar `roomsPerSide` impar), **`slant`** (persianas inclinadas) y **`facets`** (caras planas).
- **Tentación, Provocación (37,55–57,7)**: desierto `provDunes`, lápidas `tombs` y `tombA/B/C`, y `stone` (una `stele`) en lugar de las seis piezas de antes. El sol (`sun`) da sombras hacia la cámara y `provFill` ilumina las caras que se ven. La mártir recorre `provPath` de derecha a izquierda y sale de cuadro antes de la mecánica.
- **Tentación, Anhelo (57,7–75,6)**: torre de 12 plantas; se juega en las 9 primeras (`pagoda.active` no pasa de la última). `longA/B/C` bailan en las puertas de las plantas cercanas a la que se juega. El horizonte es `redSky.band`: crece hacia 67 y se queda en una línea hacia 71,6.
- **Tele arcade (`crt`, `engine/crt.js`)**: pantalla dibujada por un shader. Los ladrillos rotos saltan fuera del cristal, la bola deja estela y arde (`charge`), la pala cede (`squash`), y hay `flash`, `noise`, `beam`, `power` y `roll`.
- **Mar: `light`** (con `lightColor`, `lightAt`, `lightReach`): una lámpara cerca del agua que ilumina las crestas.
- **Tentación, Constricción (112,55–120,63)**: tele roja → ámbar (113,1) → roja (115). Cada golpe frena la bola un instante (`go`) y mueve la tele. Cada tercer ladrillo (`pierce`) la bola va cargada y lo atraviesa, y acelera con la pala (`faster`, hasta `top`): así se puede llegar al corazón. Si no se llega, la tele se apaga a las 120,4.
- **Plano propio del título (`ui.start.backdrop.shot`)**: nombre de un plano `static` para la cámara del menú; al pulsar, pasa al plano de la pieza mientras el título se disuelve (`blend`). `backdrop` funciona ahora también con `layout: poster`.
- **`pointLight`: props `dx/dy/dz`** (la mueven en metros desde su `position`).
- **Arreglo, cuellos retorcidos (`character`)**: `alive` y `headPitch` sumaban su giro al del fotograma anterior en los huesos que ningún clip escribe, y la cabeza de un personaje sin clip se iba doblando sola. Ahora ese giro se quita antes de cada fotograma.
- **Tentación, menú**: `d1` en silueta contra `titleWall`, iluminada desde atrás por `introRed`. Al empezar (`fromTitle`), la misma luz pasa a sus pies en 2,4 s y sigue la introducción.
- **Rutinas de baile (`character`: `routine`, `routineGap`; `engine/routine.js`)**: un baile escrito como posturas clave, en grados, sin clip. Formato y props en `docs/motor/04c-prefabs-personajes-y-vehiculos.md`.
- **Tentación, bailarina central (`d1`)**: en el menú está congelada en la postura del vídeo. Al empezar arranca muy despacio y sigue su rutina a un 45 % de velocidad (`d1.clock`). Las otras cuatro salen del negro en unos 3 s cada una (`d2`–`d5.shade`), antes del telón rojo. En el cierre (`t > 200`) vuelve a la postura inicial, quieta.
- **Tentación, el grupo de la intro (`d2`–`d5`)**: composición del vídeo original. `d2` (rodilla arriba), `d3` (arabesque de perfil) y `d4` (doblada hacia delante) llevan `routine` lenta con `clock`; `d5` usa `pose6`. La cámara de `introB`/`introC` sube, y `introKey` está baja y lejos (offset z 8.6) para que las cinco sombras caigan grandes en `curtain`; más cerca, mancha de blanco el suelo delante de la cámara.
- **Tentación, Elusión (`dancerE`)**: pose de ballet del vídeo (`pose6`: brazos cruzados sobre la cabeza, una pierna recogida atrás); se inclina entera y, cerca de caerse, abre un poco los brazos (`clipMix`). Ella y las cinco del inicio llevan la venda negra.
- **Tentación, aspecto de Elusión**: como el vídeo. `limoCar` es una brasa (ventanas encendidas, carrocería oscura); `terrain` usa `contour`, `shine` y `lightFrom: limoCar`; las líneas rojas se encienden en cada compás y se apagan poco a poco (`terrain.veinGlow` con `barPhase()`).
- **Tentación, cierre (`beach*`, `skyCouple*`, `duneR/L`)**: como el vídeo: cielo malva con el horizonte blanco (`beachSky.band`), sol pequeño a la derecha, arena marrón, dunas y la pareja gigante. La pareja y la limusina cambian de sitio con cada plano (expresiones de `x`/`z` cortadas en 187.55, 192.74 y 196.78): si se mueve un corte, hay que mover también esos tiempos. `beachCar` es el buggy que cae.
- **Tentación, Provocación y Anhelo como el vídeo**: `provLook.sunHaze` (prop nueva: × el velo del sol) sube al atardecer y baja a 0,004, no a 0, para no cambiar de shader a mitad de escena. Las lápidas bajo la torre (`longTombs`) se apoyan en `provDunes` con `floor`. Los avisos salen abajo (`ui.toastTop` 82) para no tapar a la pareja del final.
- **Tentación, Escape como el vídeo**: el mar es una red de hilos (`sea.web`) y la calzada, piedra gastada (`causeway.wear`). A los 82 s, con el cambio de plano, salen las vetas rojas (`sea.veins`), el agua se llena (`sea.murk`) y la piedra se tiñe (`causeway.stain`). El techo de Persecución usa la misma red, más pálida.
- **Tentación, Constricción y Risk como el vídeo**: el mar de la tele usa `sea.web`. En Risk, hasta el salto (129,28) las luces casi se apagan para que las dunas hagan silueta contra `riskSky.band`; `riskTowerLight` ilumina solo la torre. En la parte azul, `blueSky.dawn` vale 1 porque el sol solo se dibuja con `dawn`.
- **Tentación, el beso como el vídeo**: `terrain` puede mojarse: `wetColor` (vacío = nunca), prop `wet` (cuánto coge ese tono) y prop `glint` (camino del sol sobre las ondas, `glintColor`, con el sol hacia `glintDir`; debe coincidir con `sky.sunDirection`). `blueSky.dawn` y `blueFog.dawn` llevan la luz de lila a azul verdoso (141,6–144,4). `coupleLight` y `coupleHeart` son dos luces sin sombra entre los cuerpos.
- **Materia (`engine/matter.js`)**: dureza sin texturas para cualquier `MeshStandardMaterial`. `wear` (manchas, chorretones y poros) en `wreck`, `stele`, `pagoda`, `steppedTower` y `scatter`; `wet` (charcos que reflejan el horizonte) en `causeway`; `shine` (refleja el sitio: su niebla y su luz ambiente, sin mapas) en `vehicle`, `buggy` y `character`. Todo a 0 = el material de siempre.
- **Iconos del HUD sobre su propio color**: `ui.cueInk` es el color del icono y `ui.cueShade` pone una mancha oscura detrás (rojo sobre cielo rojo). En `lathe`, `toolShade` hace lo mismo con la herramienta y `warnColor` es su color al cavar de más: que no sea el de `toolColor`.
- **Tentación, realismo**: iconos en rojo #ff1420; sombras de contacto (`look.occlusion`) en Provocación, Anhelo, Risk y el final; `sunHaze` en Risk y el final. Se paga con `sun.shadowMap` 1536 y `riskDunes.segments` 130.
- **Rayos de luz** (`look.rays`): haces que salen del sol y que tapan los cuerpos y los objetos. `raysSky` (el cielo cuyo sol siguen) o `raysDir`; `raysLength`, `raysSpread`, `raysStreaks` (0 = resplandor uniforme), `raysDepth` (m de aire para verlos: lo cercano queda en silueta), `raysColor`; propiedad `rays` para subirlos y bajarlos. Con el valor alto y muchos haces parece un cartel: 0.4–0.5 basta.
- **Cintas de la venda** (`character.tails`, `tailsWidth`; `engine/cloth.js`): los dos cabos sueltos, tela con física en el mundo (correr y girar los arrastra). Propiedades `tail` (cuánto se ve) y `windX/Y/Z`. En pausa (`clock` fijo) cuelgan quietas.
- **Polvo que reacciona**: en `motes`, `target` + `reach` + propiedad `push` (las motas se apartan y siguen la estela; un pulso las empuja hacia fuera). En `dust`, `steps`: con un personaje como `target`, tantas motas de arena en cada pisada.
- **Tentación, aire y tela**: rayos en Provocación, el beso y la playa; cintas en la mártir (todas sus escenas) y en la bailarina central; `provSteps`, `beachSteps`, `giantSteps`, `escSteps`; `riskDust.push` late al tallar. Se paga con menos segmentos en `provDunes` (146) y `beachSand` (172).
- **Tentación, el final como en el vídeo**: aire gris y horizonte blanco (`beachSky`, `beachFog`, `beachAmb`, `beachLook`), calor solo junto al sol y el fuego. En el plano de las piernas `beachSea.z` acerca el mar y se ocultan lápidas, brasas y limusina. Enfoque de lente suave (`aperture` 0.06–0.16) en los planos cercanos; los de juego quedan nítidos.
- **Tentación, el salto y la caída**: `riskLeap` es un plano fijo (uno que sigue al gigante anula el salto). La caída a blanco usa `look.void` con `voidAt` atado a la altura de la cámara: el suelo se borra y la pareja se queda, y del blanco sale el cuerpo.
- **Tentación, un solo rojo**: `#ff1420`. Está en `ui.accent` y `ui.accentHi`, en las imágenes de `assets/ui` y en los colores de las entidades. Los tonos oscuros son ese mismo rojo con menos luz; el fuego sigue naranja.
- **Título en marcha (motor)**: `ui.start.backdrop.drive { speed, from, length, ease, boost, axis }` hace que la cámara del título avance de verdad por la escena.
  - No hay bucle ni salto atrás: cerca de `length` metros la velocidad se va apagando.
  - Al empezar, la velocidad sube sin corte hasta la del primer plano (más `boost`) en `ease` segundos. El segundo plano ya no lleva desplazamiento.
  - Fórmulas: `titleRun` (metros), `titleSpeed` (m/s) y `titleTime` (segundos en el título). Valen 0 sin `drive`, en el Studio y desde el segundo plano. Lo que viaja con la cámara (el coche, el sol) suma `titleRun` a su posición.
- **Sonido en el título (motor)**: un sonido de `sounds.list` con `title: true` también se oye en la pantalla de título. El navegador puede retenerlo hasta la primera tecla, clic o toque.
- **Empezar con los dos lados (motor)**: `ui.start.press: "both"`. Detalles en `docs/motor/11-interfaz-hud-y-menus.md`.
- **KIZAO, título**: la cámara retrocede a 8 m/s con el coche detrás y pasa a 20 m/s al empezar. Suenan viento, motor lejano, un acorde grave y coches que pasan; el motor sube y se apaga cuando entra la canción (2 s).
- **Teclas grandes (motor)**: `ui.keys`, `keys` en la hoja y `ui.keyCue`. Detalles en `docs/motor/11-interfaz-hud-y-menus.md`.
- **Tentación, claridad**: teclas grandes en todas las secciones. **Anhelo**: si solo se mantiene una tecla, la otra parpadea (`alone`, `missing`). **Riesgo**: cada tecla lleva escrito lo que hace.
  - **Constricción**: cada golpe seguido carga la bola (`power`, hasta `need`) y atraviesa un ladrillo más (`through`); fallar le quita `drop`. Pasado el muro, `pull` la lleva al corazón. La ayuda solo da el primer golpe, desviado para que haya que moverse.
  - **Persecución**: el corazón parpadea al acercarse (`near`). `steered` cuenta los segundos al volante: sin conducir, la nota no pasa de 1.
