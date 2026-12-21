# Moodboard visual para ludoclips

Referencias visuales sacadas del benchmarking (`benchmark-videoclips.md`, `benchmark-juegos.md`), con el vídeo oficial de cada una y cómo llevarla a **Ludo**. En Notion está con los vídeos embebidos, una hoja de capturas por vídeo (portada y fotogramas al 25 / 50 / 75 %, de las miniaturas de YouTube) y las paletas en imagen: *[Ludoclips] Benchmarking y R&D → Moodboard visual*.

Las paletas de KIZAO y TENTACIÓN son los colores reales de `piece.json` de cada pieza.

## 🎨 Color y paleta

El color como estructura: dice en qué parte de la canción estás sin una palabra. En Ludo, un look por lugar o por sección (saturation, shadows/highlights, lift/gamma/temperature).

### J Balvin — era «Colores» (Rojo)

*Colin Tilley · 2020* · [vídeo oficial](https://www.youtube.com/watch?v=_tG70FWd1Ds)

- **Mira:** El universo entero teñido de un color: cada canción del disco es un color.
- **Look:** Monocromo o un color dominante; la paleta es el concepto.
- **En Ludo:** Un look por sección; el color dice dónde estás. TENTACIÓN: el rojo como color propio.

### Kendrick Lamar — Alright

*Colin Tilley & the Little Homies · 2015* · [vídeo oficial](https://www.youtube.com/watch?v=Z-48u_uWMHY)

- **Mira:** Kendrick volando sobre la ciudad y el final en la farola.
- **Look:** Blanco y negro de alto contraste (color de Trevor Durtschi, Ntropic). Planos aéreos que acompañan el vuelo.
- **En Ludo:** saturation 0–0.2 en una sección para que el color vuelva con fuerza. Vuelo como mecánica de libertad.

### Lil Nas X — MONTERO (Call Me By Your Name)

*Tanu Muino & Lil Nas X · 2021* · [vídeo oficial](https://www.youtube.com/watch?v=6swmTBVI83k)

- **Mira:** La bajada por la barra hasta el infierno.
- **Look:** Bosch y Renacimiento con CG: rosas pastel en el Edén, rojos en el infierno.
- **En Ludo:** Caída vertical como transición entre mundos (track vertical + dissolve, o double inside). Cada mundo con su paleta.

### Bad Bunny — Yo Perreo Sola

*Stillz y Bad Bunny · 2020* · [vídeo oficial](https://www.youtube.com/watch?v=GtSRKwDCaZM)

- **Mira:** El primer look drag y el texto final.
- **Look:** Rosas, rojos y azules de neón; superficies brillantes; encuadres de pasarela y contrapicados.
- **En Ludo:** Cambio de «piel» por sección; texto final con intención (ui.caption).

### Rosalía — Malamente (Cap. 1: Augurio)

*Nicolás Méndez (CANADA) · 2018* · [vídeo oficial](https://www.youtube.com/watch?v=Rht7rBHuXW8)

- **Mira:** La mezcla torero / moto / chándal y el título de capítulo.
- **Look:** Saturado, sol duro, dorados y rojos; la tipografía de capítulo es parte de la identidad. Encuadres frontales muy compuestos.
- **En Ludo:** Card de capítulo con la tipografía de la pieza en cada sección; objetos-símbolo en primer plano.

### FKA twigs — cellophane

*Andrew Thomas Huang · 2019* · [vídeo oficial](https://www.youtube.com/watch?v=YkLjqFpBh84)

- **Mira:** La caída lenta por el vacío.
- **Look:** Dorado y negro, luego tierra roja. Cuerpo real dentro de un mundo imposible.
- **En Ludo:** Caída lenta (frame.timeScale) entre dos mundos con paletas opuestas.

### A$AP Rocky — L$D

*Dexter Navy · 2015* · [vídeo oficial](https://www.youtube.com/watch?v=Gx4JEBwVlXo)

- **Mira:** La deriva por calles llenas de luz.
- **Look:** Neón rojo, azul y verde, halos y desenfoque; cámara flotante, alta, como un espíritu.
- **En Ludo:** Transiciones de luz (transition: luma) y bloom; cámara que flota por la ciudad.

## 🎥 Encuadre y cámara

Cómo se coloca la cámara respecto al artista: simetría, cuadros fijos, cámara a la deriva, fisheye como firma. Recuerda la norma de la casa: la cámara no hace zoom al beat.

### Kendrick Lamar — HUMBLE.

*Dave Meyers & the Little Homies · 2017* · [vídeo oficial](https://www.youtube.com/watch?v=tvTRZJ-4EyI)

- **Mira:** La Última Cena y la cabeza en llamas.
- **Look:** Cuadros fijos y simétricos, uno por frase; cada cuadro con su luz (blanco limpio, cálido, frío).
- **En Ludo:** Planos static en el eje, una acción por cuadro. TENTACIÓN: tableaux frente a las teles CRT.

### Childish Gambino — This Is America

*Hiro Murai · 2018* · [vídeo oficial](https://www.youtube.com/watch?v=VYOjWnS4cMY)

- **Mira:** El primer disparo y el cambio brusco de canción; lo que pasa al fondo.
- **Look:** Película, luz natural, nave blanca y neutra; cámara siempre a la deriva, plano casi continuo.
- **En Ludo:** Dos capas: el jugador actúa delante y la historia pasa detrás (entidades animadas por cues). Plano secuencia en el momento de más tensión.

### Missy Elliott — The Rain (Supa Dupa Fly)

*Hype Williams · 1997* · [vídeo oficial](https://www.youtube.com/watch?v=hHcyJPTTn9w)

- **Mira:** El traje hinchable en fisheye.
- **Look:** Fisheye casi permanente, artista pegado al objetivo.
- **En Ludo:** frame.fisheye estable durante una sección entera, como firma; nunca como pulso en el beat.

### C. Tangana — Tú me dejaste de querer

*Santos Bacana (Little Spain) · 2020* · [vídeo oficial](https://www.youtube.com/watch?v=ltmO9XQVdSg)

- **Mira:** El paso de la azotea al avión como lugar de la memoria.
- **Look:** Cálido, de sobremesa, sin artificio digital visible; encuadres compuestos y movimiento suave.
- **En Ludo:** Cambio de lugar = cambio de sección; highlights cálidos. TENTACIÓN: un cierre tranquilo que deje la voz sola.

### Bad Bunny — MONACO

*Stillz · 2023* · [vídeo oficial](https://www.youtube.com/watch?v=_PJvpq8uOZM)

- **Mira:** El cameo de Al Pacino.
- **Look:** Cálido, de película antigua; cámara clásica y encuadres estables sobre una base rápida.
- **En Ludo:** Imagen lenta sobre canción rápida: plano largo con grain, gate, weave y leak.

### King Gnu — SPECIALZ

*OSRIN (PERIMETRON) · 2023* · [vídeo oficial](https://www.youtube.com/watch?v=fhzKLBZJC3w)

- **Mira:** Las composiciones casi pictóricas en los momentos tranquilos.
- **Look:** Dirección de arte muy cuidada, pocas florituras de cámara.
- **En Ludo:** Planos fijos compuestos como cuadros en las partes sin acción.

### King Gnu — Hakujitsu (白日)

*OSRIN (PERIMETRON) · 2019* · [vídeo oficial](https://www.youtube.com/watch?v=ony539T074w)

- **Mira:** Encuadres fijos y sobrios.
- **Look:** Composición contenida; el silencio visual deja respirar la canción.
- **En Ludo:** Pausas sin interacción: plano static largo con poco efecto.

### Fatboy Slim — Weapon of Choice

*Spike Jonze · 2001* · [vídeo oficial](https://www.youtube.com/watch?v=wCDIYvFmgW8)

- **Mira:** El baile en el vestíbulo vacío y el vuelo final.
- **Look:** Un plano casi continuo; espacio vacío + cuerpo + una escalada final.
- **En Ludo:** Un personaje, un espacio y una progresión clara hasta el clímax.

## 🔀 Montaje y cambio de mundo

Qué hace la imagen cuando la canción cambia, y cómo el mundo puede tocar la música. Ver la chuleta de cortes en el informe de videoclips.

### Travis Scott — SICKO MODE

*Dave Meyers & Travis Scott · 2018* · [vídeo oficial](https://www.youtube.com/watch?v=6ONRf7h3Mdk)

- **Mira:** El primer cambio de beat y lo que hace la imagen con él.
- **Look:** Noche saturada, humo de color, mucha manipulación digital.
- **En Ludo:** Cambio de beat = cambio de mundo: cue shot en el primer beat con transition (warp + live, burn, whip) y look nuevo.

### Bad Bunny — Safaera

*Vídeo sin créditos verificados · 2020* · [vídeo oficial](https://www.youtube.com/watch?v=jCQ_6XbATPc)

- **Mira:** Una canción que cambia de beat muchas veces.
- **Look:** Estructura de medley.
- **En Ludo:** Un minijuego por beat: cada tramo, una hoja de mecánica distinta.

### Rosalía — SAOKO

*Valentin Petit · 2022* · [vídeo oficial](https://www.youtube.com/watch?v=6o7bCAZSxsg)

- **Mira:** La banda de motos rodeando a Rosalía.
- **Look:** Gris urbano, luz natural fría, contraste con maquillaje y vestuario; cámara pegada a las motos.
- **En Ludo:** Conducción en grupo (formación que se recoloca en los downbeats); montaje de choque en las rupturas.

### The Chemical Brothers — Star Guitar

*Michel Gondry · 2002* · [vídeo oficial](https://www.youtube.com/watch?v=0S43IwBF0uM)

- **Mira:** El paisaje desde el tren: cada edificio y poste cae en un golpe.
- **Look:** El paisaje es la partitura.
- **En Ludo:** Decorado colocado a distancias en beats junto a la cámara chase. KIZAO: farolas y carteles de la calle.

### Daft Punk — Around the World

*Michel Gondry · 1997* · [vídeo oficial](https://www.youtube.com/watch?v=K0HSD_i2DvA)

- **Mira:** Cada grupo de bailarines es un instrumento.
- **Look:** Coreografía como diagrama de la canción.
- **En Ludo:** Grupos de entidades ligados cada uno a una banda de frecuencia; el mundo toca la música, no la cámara.

### Juice WRLD — Lucid Dreams

*Cole Bennett (Lyrical Lemonade) · 2018* · [vídeo oficial](https://www.youtube.com/watch?v=mzB1VGEGcSU)

- **Mira:** Los dibujos animados que aparecen encima de la imagen.
- **Look:** Grafismo 2D sobre imagen real.
- **En Ludo:** Función nueva: capa de grafismo 2D anclada a entidades, sincronía en el beat sin tocar la cámara.

### Bizarrap & Quevedo — BZRP Music Sessions #52

*Formato Bizarrap · 2022* · [vídeo oficial](https://www.youtube.com/watch?v=A_g3lMcWVy0)

- **Mira:** Un formato fijo donde el estribillo es el evento.
- **Look:** Mismo set y misma firma en cada sesión.
- **En Ludo:** Plantilla de pieza reconocible: pantalla poster, cards de capítulo y créditos iguales en todos los ludoclips.

## 🏙️ Comunidad, fiesta y finales

La masa de gente como personaje y el final como celebración.

### Kendrick Lamar — Not Like Us

*Dave Free & Kendrick Lamar · 2024* · [vídeo oficial](https://www.youtube.com/watch?v=H58vbez_m4E)

- **Mira:** La comunidad entera cantando el estribillo.
- **Look:** Fiesta de barrio en Compton, vuelta de honor.
- **En Ludo:** Final-celebración: el último estribillo reúne a los personajes y el input enciende luces en vez de examinar.

### J Balvin & Willy William — Mi Gente

*Créditos en disputa · 2017* · [vídeo oficial](https://www.youtube.com/watch?v=wnJ6LuUFpMo)

- **Mira:** La multitud de Medellín reaccionando a la música.
- **Look:** Color saturado, masa de gente.
- **En Ludo:** Multitudes (InstancedMesh) que reaccionan a kick() y energy().

### C. Tangana — Ingobernable

*Dirección no verificada · 2021* · [vídeo oficial](https://www.youtube.com/watch?v=uV0r4a2QVkQ)

- **Mira:** La fiesta coral con la cámara entre la gente.
- **Look:** Cámara invitada, cálida.
- **En Ludo:** Cámara path que pasa entre personajes.

## 🎌 Anime, PERIMETRON y peleas

La fuente directa de KIZAO y sus vecinos: anime de alta producción, dirección de arte de PERIMETRON y la pelea presentada como cita de videojuego.

### MILLENNIUM PARADE — KIZAO feat. Rauw Alejandro, Tainy

*Cota Mori & Shu Sasaki · empieza en los insertos sobre blanco (2:25)* · [vídeo oficial](https://www.youtube.com/watch?v=8BQSjP8DWfI&t=145s)

- **Mira:** Los primeros planos sobre blanco puro y la cámara lenta del tiroteo.
- **Look:** Persecución anime con 20+ estudios: cada tramo tiene su «mano».
- **En Ludo:** Nuestra fuente directa. look.void para los insertos; variar toonSteps / outline / toonGradient por capítulo.

### MILLENNIUM PARADE — Fly with me

*Shu Sasaki & Yuhei Kanbe (PERIMETRON) · 2020* · [vídeo oficial](https://www.youtube.com/watch?v=fuXZMQAD9vU)

- **Mira:** Una Asia futura «creíble».
- **Look:** Evita a propósito los clichés cyberpunk.
- **En Ludo:** Lista de anti-referencias al empezar cada pieza.

### Travis Scott — HIGHEST IN THE ROOM

*Dave Meyers & Travis Scott · 2019* · [vídeo oficial](https://www.youtube.com/watch?v=tfSS1e3kYeo)

- **Mira:** El combate tipo videojuego dentro del videoclip.
- **Look:** Ciudad onírica y humo.
- **En Ludo:** La mecánica presentada como cita: twoShot lateral, HUD con barras grandes, flash y aberración solo en los aciertos. KIZAO: el duelo.

## 🎮 Juegos: dirección de arte

Cómo se ven los juegos musicales que más se parecen a un ludoclip. Tráileres oficiales.

### Sayonara Wild Hearts

*Simogo · 2019* · [vídeo oficial](https://www.youtube.com/watch?v=WqIxMQ_t-q0)

- **Mira:** Un nivel por canción y un vehículo distinto en cada uno.
- **Look:** Neón rosa sobre negro, iconografía de tarot, tipografía de álbum pop.
- **En Ludo:** El modelo más cercano al ludoclip: cada sección, un juego; vehículos con mucha velocidad y un solo botón.

### Rez Infinite

*Enhance · 2016 (original 2001)* · [vídeo oficial](https://www.youtube.com/watch?v=YlDxEOwj5j8)

- **Mira:** Los disparos que suenan dentro de la canción.
- **Look:** Alambres vectoriales, inspiración en Kandinsky y la sinestesia.
- **En Ludo:** El jugador suena: sfx cuantizados. Una palabra enorme por fase.

### Thumper

*Drool · 2016* · [vídeo oficial](https://www.youtube.com/watch?v=WrgC-SqEF90)

- **Mira:** Las curvas a toda velocidad sobre el raíl.
- **Look:** Escarabajo cromado sobre un raíl infinito, oscuridad psicodélica, impactos brutales.
- **En Ludo:** Sensación de velocidad; «curva perfecta» con acelerón y destello.

### Hi-Fi Rush

*Tango Gameworks · 2023* · [vídeo oficial](https://www.youtube.com/watch?v=O2i1Vq3Odbg)

- **Mira:** Todo el escenario se mueve al beat.
- **Look:** Cel-shading de cómic, colores planos y onomatopeyas.
- **En Ludo:** El mundo baila (bob / sway), la cámara cuenta.

### Tetris Effect

*Monstars / Resonair · 2018* · [vídeo oficial](https://www.youtube.com/watch?v=PFVL6t8IHE8)

- **Mira:** El viaje por escenas que cambian de mundo y de género.
- **Look:** Partículas y luz que dibujan cada mundo.
- **En Ludo:** Cambio de mundo por sección con partículas (motes) que reaccionan a la música.

### Lumines Remastered

*Q Entertainment / Resonair · 2004 / 2018* · [vídeo oficial](https://www.youtube.com/watch?v=HFMko59UKvM)

- **Mira:** La línea que barre el tablero al tempo.
- **Look:** Cada «skin» cambia música y visual a la vez.
- **En Ludo:** Un elemento visible que marca el compás: las teles CRT de TENTACIÓN encendiéndose en secuencia (barPhase()).

### Pistol Whip

*Cloudhead Games · 2019* · [vídeo oficial](https://www.youtube.com/watch?v=JRigBUkEcFw)

- **Mira:** Cada canción como una película de acción.
- **Look:** Low poly de colores planos; cada nivel con su póster.
- **En Ludo:** Escena = póster: un look muy reconocible por capítulo.

### Metal: Hellsinger

*The Outsiders · 2022* · [vídeo oficial](https://www.youtube.com/watch?v=jFAFzl_Tr7s)

- **Mira:** La voz entra cuando juegas bien.
- **Look:** Infierno oscuro con fuego y metal.
- **En Ludo:** La canción como recompensa: abrir la mezcla (lowpass / stems).

### Just Shapes & Beats

*Berzerk Studio · 2018* · [vídeo oficial](https://www.youtube.com/watch?v=2VpqK2E8NRY)

- **Mira:** Esquivar formas que nacen en el beat.
- **Look:** Formas geométricas planas; el rosa siempre es peligro.
- **En Ludo:** Un color reservado para el peligro y otro para «pulsa ya» en toda la pieza.

### UNBEATABLE

*D-Cell Games · 2025* · [vídeo oficial](https://www.youtube.com/watch?v=Vkvi71znX_Q)

- **Mira:** Look anime 2D en escenarios 3D.
- **Look:** Ilustración anime con trazo sobre 3D.
- **En Ludo:** Referencia de toon + outline para personajes VRM.

### Neon White

*Angel Matrix · 2022* · [vídeo oficial](https://www.youtube.com/watch?v=X0b-qZTF0Mc)

- **Mira:** Niveles cortos de speedrun con medallas.
- **Look:** Anime + un cielo blanco y limpio con arquitectura flotante.
- **En Ludo:** Nota y medallas por capítulo; fondos limpios y claros.

### Beat Saber

*Beat Games · 2019* · [vídeo oficial](https://www.youtube.com/watch?v=vL39Sg2AqWg)

- **Mira:** Rojo y azul: cada mano tiene su color.
- **Look:** Neón rojo y azul sobre negro; legibilidad total.
- **En Ludo:** Color = acción; lectura inmediata a gran velocidad.

### Travis Scott × Fortnite — Astronomical

*Epic Games · 2020* · [vídeo oficial](https://www.youtube.com/watch?v=wYeFAlVC8qU)

- **Mira:** Cada tema cambia el mundo y sus físicas (agua, espacio, vuelo).
- **Look:** Escala gigante del artista sobre el mapa.
- **En Ludo:** El precedente de audiencia (27,7 M de jugadores únicos) y la definición misma de ludoclip.

## 🚫 Anti-referencias

- Cian y magenta cyberpunk genéricos y katakana decorativo («Fly with me» lo evita a propósito).
- Zoom de cámara en el beat: la sincronía va en luces, decorado y personajes.
- Flash o aberración en cada beat: cansa; resérvalos para golpes y aciertos.
- Fisheye como pulso: si se usa, que sea estable y durante una sección entera.
- Warp más de 2–3 veces por pieza.
- El color de aviso igual que el color del mundo (en TENTACIÓN, nada de avisos rojos sobre rojo).
- Interacción decorativa que no cambia nada en la imagen.

## 🏎️ Moodboard KIZAO

**Paleta (de `experiences/kizao/piece.json`):**

| Color | Uso |
| --- | --- |
| `#a7bfd4` | Cielo |
| `#93c8cf` | Sombras verde azulado |
| `#fff3e0` | Luces cálidas |
| `#f4f2ee` | Papel / vacío |
| `#55575b` | Asfalto |
| `#a39d93` | Acera |
| `#ffc98a` | Ventanas |
| `#ffb03a` | Naranja fuego |
| `#ff2a3a` | Rojo señal |
| `#c8201c` | Tinta de carteles |

**Reglas visuales:**

- Sombras verde azulado y luces cálidas: es la firma de la pieza.
- Fondo blanco puro en los insertos del tiroteo (look.void).
- Cada tramo de la persecución con su «mano» (toonSteps, outline, toonGradient), manteniendo la paleta.
- El rojo es para señales y avisos; el naranja para fuego y explosiones.
- Los tramos de carretera neón (neon0–neon17) usan rosa #ff3fa0, cian #3fe0ff y violeta #b46bff: vigilar que no se lean como el cyberpunk genérico de la lista de anti-referencias.

**Referencias:** KIZAO · Fly with me · HIGHEST IN THE ROOM · Star Guitar · This Is America · Sayonara Wild Hearts · Thumper

## 📺 Moodboard TENTACIÓN

**Paleta (de `experiences/tentacion/piece.json`):**

| Color | Uso |
| --- | --- |
| `#ff2a2a` | Rojo del mundo |
| `#730d14` | Vena |
| `#000000` | Negro |
| `#1a1229` | Amanecer arriba |
| `#d95c38` | Amanecer horizonte |
| `#2d6a72` | Teal profundo |
| `#4cb2a4` | Teal |
| `#6ff4ff` | Cian de contorno |
| `#8ff8ff` | Pantallas CRT |
| `#ffffff` | Blanco |

**Reglas visuales:**

- El rojo es el mundo: se gana negándolo (una sección casi en blanco y negro antes del estribillo final).
- Avisos y «pulsa ya» en blanco o cian, nunca en rojo sobre rojo.
- Las teles CRT (cian) marcan el compás.
- Teal y cian como contrapunto frío del rojo.
- Cierre sin efectos que deje la voz sola.

**Referencias:** Colores (Rojo) · Alright · HUMBLE. · This Is America · MONTERO · MONACO · Tú me dejaste de querer · Lumines
