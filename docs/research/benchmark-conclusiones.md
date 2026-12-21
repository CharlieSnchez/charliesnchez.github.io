# Benchmarking y R&D · Conclusiones

Síntesis de tres investigaciones hechas en diciembre de 2026 para mejorar nuestros ludoclips:

- **Juegos** (`benchmark-juegos.md`): 20 juegos musicales y de ritmo, con Sayonara Wild Hearts en profundidad.
- **Videoclips** (`benchmark-videoclips.md`): 25 videoclips, sobre todo urbanos (C. Tangana, Rosalía, Bad Bunny, Kendrick Lamar, Travis Scott, MILLENNIUM PARADE…).
- **Precedentes interactivos** (`benchmark-interactivos.md`): unos 25 videoclips interactivos y experiencias musicales jugables (Wilderness Downtown, Astronomical en Fortnite, filtros AR…), con el lado de negocio.

Esta página junta lo que dicen los tres, lo ordena por prioridad y lo traduce a decisiones para Ludo, KIZAO y TENTACIÓN. Los detalles, ejemplos y fuentes están en cada informe. Los datos que no se pudieron verificar están marcados allí como *[sin verificar]* o *(no verificado)*.

---

## 1. Las diez conclusiones

1. **El ludoclip ya tiene un modelo probado: "un álbum pop que se juega".** Sayonara Wild Hearts (una canción por nivel, cada una con su juego) y Astronomical de Travis Scott (cada tema cambia el mundo y sus físicas; 27,7 M de jugadores únicos) son exactamente nuestra definición. Lo que nos diferencia es el formato: **un enlace que abre al instante en el móvil, sin instalar nada y propiedad del artista**.
2. **El cambio de sección de la canción es el momento más importante.** Lo dicen los tres informes: en los videoclips (SICKO MODE, Saoko, This Is America) el cambio de beat es un cambio de mundo; en los juegos, cada sección es un juego distinto; en los precedentes, cada tramo cambia las reglas. En Ludo: capítulo nuevo + `look` nuevo + transición en el primer beat.
3. **La sincronía buena la hace el mundo, no la cámara.** Gondry ("Star Guitar"), Hi-Fi Rush y Lumines coinciden: el decorado, las luces y los personajes de fondo bailan; la cámara cuenta la historia. Confirma nuestra norma de no usar zooms de cámara como sincronía y señala lo que falta en Ludo: que los **objetos** se muevan al beat, no solo las luces.
4. **Dos botones, muchos verbos.** Sayonara Wild Hearts descartó todo lo que necesitara más que "mover + un botón". Lo nuevo debe ser el mundo, no el control. Nuestras hojas ya siguen esta regla; hay que mantenerla como norma.
5. **Nadie debe "perder" la canción.** Sayonara Wild Hearts, Rhythm Heaven y Hi-Fi Rush trasladan el reto a la nota, las medallas y los secretos, y ofrecen saltar tras varios fallos. Ludo ya no corta la canción al fallar; falta un **reintento opcional** y una **nota** que dé ganas de repetir.
6. **El jugador tiene que sonar.** Rez, Lumines y Tetris Effect cuantizan lo que hace el jugador sobre la canción. Hoy Ludo no tiene ningún sonido ligado a lo que hace el jugador: es la mejora con más impacto por coste.
7. **Una mecánica que se entiende en un segundo y sale de la letra.** Las piezas interactivas que más se difundieron (el zapping de Dylan, la casa en Wilderness Downtown, asentir o negar en nuestro A Medias Verdades) se explican en una frase. Cada ludoclip necesita **su** idea; repetir plantilla desgasta (Rift Tour frente a Astronomical).
8. **Lo que se comparte es el resultado, no la experiencia.** Spotify Wrapped, el generador de *brat* y los finales personales de Fantom: la gente comparte "lo suyo". Nos faltan una **tarjeta final vertical** y un **clip de 10–15 s** de la partida, listos para TikTok y Reels.
9. **Lo urbano arrastra público en formatos jugables.** Los récords de audiencia en experiencias musicales jugables son casi todos de rap, trap o reguetón (Travis Scott, Lil Nas X, Karol G…). Nuestro foco es el correcto.
10. **Instalar algo mata el alcance; la permanencia hay que cuidarla.** Biophilia, Fantom o Pharos (artistas enormes) tuvieron audiencias pequeñas por ser apps. Y piezas web clásicas ya no se ven por depender de tecnologías de terceros: conviene grabar siempre una **versión en vídeo** de cada ludoclip.

---

## 2. Principios de diseño (norma para cada ludoclip)

1. **Una idea de juego por pieza, que salga de la canción o de la letra**, explicable en una frase.
2. **Cada sección de la canción, un juego distinto**; al final, un *remix* breve que recupere 2–3 mecánicas anteriores (Rhythm Heaven, Sayonara Wild Hearts).
3. **Dos botones como máximo.** Cada hoja nueva se enseña con un `teach` existente; si no se puede, se replantea.
4. **Cambio de sección = cambio de mundo**: corte o transición en el primer beat, `look` nuevo y capítulo nuevo.
5. **La sincronía va en el mundo** (luces, decorado, personajes de fondo); la cámara no hace zooms al beat.
6. **Un color reservado para "pulsa ya"** en toda la pieza, distinto del color dominante del mundo.
7. **Avisar un beat antes** (visual y, cuando exista, sonoro): el reto es de ritmo, no de reflejos.
8. **Ventanas generosas y respuesta en el beat siguiente**: el jugador se siente preciso.
9. **La canción nunca se corta**; el reto está en la nota, los finales y los secretos.
10. **Final que celebra** (Not Like Us): el último estribillo recompensa en lugar de examinar.
11. **Lista de anti-referencias** al empezar cada pieza (como hizo PERIMETRON en "Fly with me"): qué clichés visuales evitar.

---

## 3. Estructura tipo de un ludoclip, por sección de la canción

| Sección | Imagen y montaje | Juego |
| --- | --- | --- |
| **Intro** | Pocos cortes, `blend` y fundidos; se establece el lugar y el `look`. Card de título si procede | La mecánica se presenta sin presión |
| **Estrofa** | Cortes a frase (cada 2–4 compases); la sincronía vive en las luces (`downbeat()`) | Mecánica base, ventanas amplias |
| **Pre-estribillo** | Sube el ritmo de corte o el contratiempo; la cámara se acerca con `dollyTo`/`toOffset` | Más densidad, aviso de lo que viene |
| **Estribillo / drop** | Corte en el primer downbeat, cambio de `look` o de mundo: aquí va "el momento" | La mecánica en su punto más intenso |
| **Puente** | Plano secuencia, cámara lenta (`frame.timeScale`), doble exposición o fondo plano | Interacción mínima o distinta |
| **Último estribillo** | Remix visual de los mundos anteriores | Remix de mecánicas (2–3, de 1–2 compases cada una) |
| **Outro** | Planos largos, créditos (`captionStyle 'credit'`), un plano tranquilo que deja la voz sola | Celebración, nota final, tarjeta para compartir |

La chuleta completa de cortes y transiciones (cuándo usar `whip`, `burn`, `warp`, `luma`, flash, cámara lenta…) está en `benchmark-videoclips.md` → *Gramática de montaje*.

---

## 4. Hoja de ruta para Ludo (funciones nuevas)

Ordenadas por impacto y coste, juntando lo que piden los tres informes. Todas deben poder configurarse desde Ludo Studio, sin código.

| # | Función | Para qué | Lo piden | Coste orientativo |
| --- | --- | --- | --- | --- |
| 1 | **Fondo plano por plano** (`look.matte` / `backdrop`): todo lo que no sea el sujeto, a un color liso, cielo incluido | Insertos sobre vacío (KIZAO 140–159 s), siluetas | Juegos, videoclips | Medio |
| 2 | **Sonido del jugador** (`sfx` por hoja, cuantizado a la rejilla de `analysis.json`) | Que el jugador "toque" la canción; avisos sonoros un beat antes | Juegos | Medio |
| 3 | **Objetos que bailan** (props `bob` / `sway` / `pulseScale`, `clipSync: "beat"` en personajes de fondo) | Sincronía en el mundo sin mover la cámara | Juegos, videoclips | Bajo–medio |
| 4 | **Calibración de latencia en la interfaz** (usa `clock.offsetMs`, ya existe) | Móviles con auriculares Bluetooth | Juegos | Bajo |
| 5 | **`bpm()` / `beatLen()` en fórmulas** | Respuestas en el beat siguiente, decorado a distancias en beats | Juegos, videoclips | Muy bajo |
| 6 | **Tarjeta final compartible** (9:16, datos de la partida, Web Share, "Escuchar en…") | Difusión y puente a streaming | Interactivos | Bajo–medio |
| 7 | **Clip de partida exportable** (últimos 10–15 s del canvas con audio) | TikTok / Reels | Interactivos | Medio–alto |
| 8 | **Nota y rango por capítulo** (guardados como los secretos) | Rejugabilidad | Juegos | Medio |
| 9 | **Reintentar tramo / saltar tras fallos** | Dominio sin frustración | Juegos | Medio |
| 10 | **"Reducir efectos"** (flash, shake, fisheye, warp y aberración ×0,3) | Accesibilidad | Juegos | Bajo |
| 11 | **`ui.captionPulse`** y **texto 3D en el mundo** | Tipografía que late y rótulos que la cámara atraviesa | Juegos, videoclips | Bajo / medio |
| 12 | **Filtro de la mezcla** (`audio.lowpass`/`highpass`); stems si el artista los da | "Abrir" la canción como recompensa | Juegos | Medio |
| 13 | **Paleta semántica** (`look.palette`: peligro, premio, jugador) | Lectura a gran velocidad | Juegos | Bajo |
| 14 | **`look.radialBlur`** | Sensación de velocidad | Juegos | Bajo |
| 15 | **Capa de grafismo 2D anclada**, animación *on twos*, pantalla partida | Estilo Lucid Dreams, anime más fiel, simultaneidad | Videoclips | Medio–alto |
| 16 | **Medición** (partidas, únicos, % que termina, rejugadas, compartidos), sin datos personales | Argumentos de venta con cifras | Interactivos | Bajo |

---

## 5. Para KIZAO (lo más valioso, en orden)

1. **Fondo blanco puro en los insertos del tiroteo (140–159 s)** con la función 1. La niebla no lo resuelve (ya probado). Es la diferencia principal con el vídeo.
2. **Sonido en el duelo**: aviso un beat antes de cada embestida y golpe metálico cuantizado al bloquear (función 2).
3. **"Curva perfecta"** en la conducción (Thumper): soltar el giro en la ventana de un beat al salir de la curva da un acelerón corto con `streaks` y un flash suave.
4. **Velocidad ← energía de la canción**: `spd` base × `lerp(0.9, 1.12, energy())`; los estribillos se sienten más rápidos sin tocar cues.
5. **Ciudad que baila**: carteles con `signGlow ← 0.8 + 0.4*kick(6)` (ya posible) y, con la función 3, carteles que botan en el downbeat. Decorado a distancias en beats, como en "Star Guitar".
6. **Duelo como cita de juego de lucha** (HIGHEST IN THE ROOM): `twoShot` lateral, HUD de duelo, flash y aberración solo en los aciertos.
7. **El plano secuencia a cámara lenta (160,38 s→)**: que el `path` pase por la caída de la chica entre pétalos y comprobarlo contra 162–167 s del vídeo.
8. **Remix final** de 20 s (bloqueo, esquive, machacar) antes del golpe final, y **último estribillo como celebración** con todos los personajes.
9. **Anti-referencias**: nada de cian/magenta cyberpunk genérico ni katakana decorativo; mantener sombras verde azulado y luces cálidas.

## 6. Para TENTACIÓN (lo más valioso, en orden)

1. **Color de aviso distinto del rojo** (blanco o cian) para `ui.prompt`, `marker` y las teles que se encienden: sobre el rojo no se leen.
2. **El rojo se gana negándolo**: una sección casi en blanco y negro (`saturation` 0.2) justo antes del estribillo final, para que el rojo vuelva con fuerza (Colores, Alright).
3. **Teles CRT que marcan el tempo**: encender sus pantallas en secuencia a lo largo del compás (`barPhase()`), como el barrido de Lumines.
4. **Dos capas, como This Is America**: el jugador actúa delante; al fondo se desarrolla la traición, que se puede perder (premia rejugar).
5. **Tableaux de las teles** (HUMBLE.): planos `static` simétricos frente a las CRT, una acción por cuadro.
6. **Conducción con peso**: "curva perfecta", horizonte un poco levantado (`frame.bend`) para ver venir las curvas y velocidad ← `energy()`.
7. **Una palabra por fase** (Rez): al entrar en cada capítulo, una palabra enorme (ELUSIÓN, PROVOCACIÓN…) que golpea en el primer `kick()`.
8. **Llamada y respuesta** (Patapon): la voz "llama" y el jugador responde; con la función 2, la respuesta suena.
9. **Reintento opcional** de Riesgo y Huida tras dos capturas, y **nota final** por fase con los secretos como medalla.
10. **Cierre tranquilo**: un plano sin efectos que deje la voz sola antes de los créditos (Tú me dejaste de querer).

---

## 7. Negocio y lanzamiento (resumen)

- **Pitch en una frase**: "Tu single como un Astronomical, en un enlace, sin Fortnite, y es tuyo". Demo jugable en el móvil del cliente en la propia reunión.
- **Tres niveles de oferta**: teaser jugable o filtro de 30–60 s (pre-lanzamiento) · ludoclip completo (día de salida) · campaña (teaser + ludoclip + tarjetas y clips + informe de métricas).
- **Calendario**: teaser 2–4 semanas antes; ludoclip el día del lanzamiento junto al vídeo; retos y finales secretos las semanas siguientes; tramo nuevo o QR en la gira.
- **Precio**: "del orden de un videoclip". No hay presupuestos públicos de piezas así; antes de dar cifras hay que calcular el coste real de TENTACIÓN y KIZAO.
- **Prestigio barato**: publicar el TFG/paper del ludoclip y un making-of técnico; presentar a Awwwards/FWA, Ciclope y festivales de videoclip.

## 8. Qué no hacer

- Apps instalables o plataformas cerradas como formato principal.
- Un juego de ritmo de catálogo (ya es terreno de Epic y Beat Saber): un ludoclip no es eso.
- Interacción decorativa que no cambie nada en la escena.
- Repetir la misma plantilla de juego en cada pieza.
- Depender de APIs o servicios de terceros para que la pieza funcione.
- Dar cifras ambiguas ("visitas" sin definir).

---

## 9. Pendiente de verificar

Antes de usar fuera del equipo cualquier cifra o crédito, revisar las marcas *[sin verificar]* de cada informe. Destacan: los ingresos de Travis Scott en Fortnite (~20 M $), las descargas de Pharos AR (~50.000), el cierre de Spark AR a terceros (enero de 2025), varios créditos de dirección ("Ingobernable", "Mi Gente", "SICKO MODE") y los BPM o recuentos de cortes, que no se midieron.
