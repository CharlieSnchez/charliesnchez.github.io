# Benchmark de videoclips para ludoclips

Investigación de referencia para Beast Arts: qué hacen bien los videoclips urbanos (y algunos clásicos de oficio) y cómo convertir eso en planos, secciones y mecánicas de un ludoclip hecho con **Ludo** y **Ludo Studio**.

Ver también: `docs/motor/05-camara-y-planos.md` · `docs/motor/08-audio-y-sincronia.md` · `docs/motor/10-look-y-postproceso.md` · `docs/motor/14-recetas.md`

---

## Introducción

Un ludoclip no es un videoclip con controles encima. Pero un videoclip resuelve en tres o cuatro minutos el mismo problema que nosotros: cómo sostener la atención siguiendo una canción, con muy poca narración y mucha imagen. Este documento recoge 25 vídeos (urbano latino y español, hip-hop estadounidense, Japón/anime y unos cuantos clásicos de oficio) y saca de ellos:

1. **Qué recurso los hace memorables** (el "momento" que todo el mundo recuerda).
2. **Cómo se relaciona el montaje con la música** (ritmo de corte, planos secuencia, cambios de beat).
3. **Qué se traduce a jugable**, nombrando la función de Ludo que ya lo permite o marcando **"necesita función nueva: …"**.

**Advertencias de método.** No he medido cortes por minuto ni BPM fotograma a fotograma; cuando doy una cifra de ritmo, tempo o número de planos que no viene de una fuente, la marco como *(no verificado)*. Los créditos de dirección se han contrastado con prensa especializada (Promonews, Shots, Stash, CGWORLD, Wikipedia, Rolling Stone…) y las discrepancias se indican. Las descripciones de escenas que vienen de memoria o de reseñas generales se señalan como tales.

**Regla de la casa que aplica todo el documento:** la sincronía musical es sutil y **la cámara nunca hace zoom en el beat**. Cuando un vídeo usa "zoom al golpe" lo citamos como algo a *no* copiar o lo traducimos a otro canal (luz, `frame.flash`, `aberration`, corte).

---

## Tabla comparativa

| Videoclip | Artista | Director | Año | Recurso clave | Qué nos llevamos |
| --- | --- | --- | --- | --- | --- |
| Tú me dejaste de querer | C. Tangana ft. Niño de Elche, La Húngara | Santos Bacana (Little Spain) | 2020 | Lo popular filmado como alta cultura; viaje de escenario a escenario | Cambio de "lugar" como cambio de sección; luz cálida de sobremesa |
| Ingobernable | C. Tangana ft. Gipsy Kings | No verificado | 2021 | Fiesta coral, cámara entre la gente | Cámara "invitada" con `path` entre personajes |
| Malamente (Cap. 1: Augurio) | Rosalía | Nicolás Méndez (CANADA) | 2018 | Capítulos con título; iconografía española remezclada | Capítulos con card; símbolos como presagio |
| Saoko | Rosalía | Valentin Petit | 2022 | Banda de motoristas, montaje premiado, cambios bruscos de energía | Conducción en grupo; montaje de choque en las rupturas de la canción |
| Yo Perreo Sola | Bad Bunny | Stillz y Bad Bunny | 2020 | Tres looks drag, neón, mensaje final en pantalla | Cambio de "piel" por sección; texto final con intención |
| Monaco | Bad Bunny | Stillz | 2023 | Lujo de época, ritmo pausado, cameos | Contraste tempo de canción / tempo de imagen |
| Safaera | Bad Bunny ft. Jowell & Randy, Ñengo Flow | Vídeo no verificado | 2020 | La canción cambia de beat muchas veces | Estructura "medley": un minijuego por beat |
| Colores (era) | J Balvin | Colin Tilley | 2020 | Un color = una canción | Paleta por sección con `look` |
| Mi Gente | J Balvin & Willy William | Créditos en disputa (JP Valencia / 36 Grados) | 2017 | Medellín, multitud, color saturado | Masa de gente que reacciona a la música |
| BZRP Music Session #52 | Bizarrap & Quevedo | Formato Bizarrap | 2022 | Formato fijo, cero narrativa, el estribillo como evento | Formato repetible; "el momento" reservado |
| HUMBLE. | Kendrick Lamar | Dave Meyers & the Little Homies | 2017 | Cuadros-tableau, simetría, cabeza en llamas | Tableaux fijos como "estaciones"; simetría central |
| Alright | Kendrick Lamar | Colin Tilley & the Little Homies | 2015 | Blanco y negro, Kendrick vuela | Vuelo sobre la ciudad como mecánica de libertad |
| Not Like Us | Kendrick Lamar | Dave Free & Kendrick Lamar | 2024 | Fiesta de barrio en Compton, vuelta de honor | Final-celebración con la comunidad |
| This Is America | Childish Gambino | Hiro Murai | 2018 | Planos largos, primer término bailando / fondo caótico | Dos capas: lo que juegas delante, lo que pasa detrás |
| SICKO MODE | Travis Scott ft. Drake | Dave Meyers & Travis Scott | 2018 | Cada cambio de beat cambia el mundo | Cambio de beat = cambio de mundo con `transition` |
| HIGHEST IN THE ROOM | Travis Scott | Dave Meyers & Travis Scott | 2019 | Ciudad onírica, humo, combate "videojuego" | Pelea estilo arcade dentro de un videoclip |
| L$D | A$AP Rocky | Dexter Navy (con Rocky) | 2015 | Tokio de neón, transiciones continuas, *Enter the Void* | Transiciones de luz (`luma`) y flotar por la ciudad |
| MONTERO (Call Me By Your Name) | Lil Nas X | Tanu Muino & Lil Nas X | 2021 | Bajada por la barra al infierno | Caída vertical como transición entre mundos |
| Cellophane | FKA twigs | Andrew Thomas Huang | 2019 | Pole dance real + CG, caída al vacío | Cuerpo real + mundo imposible; caída lenta |
| The Rain (Supa Dupa Fly) | Missy Elliott | Hype Williams | 1997 | Fisheye, traje hinchable | Fisheye como firma, no como efecto puntual |
| Lucid Dreams | Juice WRLD | Cole Bennett | 2018 | Grafismo animado encima de imagen real | Capa 2D/UI que dibuja sobre el mundo |
| KIZAO | MILLENNIUM PARADE ft. Rauw Alejandro & Tainy | Cota Mori & Shu Sasaki | 2024 *(año del vídeo no verificado con fuente primaria)* | Persecución anime, 20+ estudios, insertos sobre blanco | Nuestra fuente directa |
| Fly with me | MILLENNIUM PARADE | Shu Sasaki & Yuhei Kanbe (PERIMETRON) | 2020 | Asia futura "creíble", evita clichés cyberpunk | Lista de "qué no hacer" en el look |
| SPECIALZ / Hakujitsu | King Gnu | OSRIN (PERIMETRON) | 2023 / 2019 | Dirección de arte, encuadres pictóricos | Composición fija y cuidada en los momentos tranquilos |
| Around the World / Star Guitar | Daft Punk / The Chemical Brothers | Michel Gondry | 1997 / 2002 | Cada instrumento es un personaje; el paisaje es la partitura | El mundo como partitura: objetos colocados en los golpes |
| Weapon of Choice | Fatboy Slim | Spike Jonze | 2001 | Un plano casi continuo, baile en un vestíbulo vacío, vuelo | Espacio vacío + cuerpo + una escalada final |

---

## Análisis por videoclip

Formato de cada ficha: **Concepto · Montaje y música · Cámara · Look · Artista · Momento · Traducción a Ludo.**

### 1. C. Tangana — "Tú me dejaste de querer" (2020)
- **Concepto:** dirigido por Santos Bacana para Little Spain, el colectivo de Tangana. Según la ficha de Wikipedia, empieza en la azotea de un hotel de Madrid, con lujo y desgana, y pasa a un avión donde él recuerda a una mujer. Es la carta de presentación de *El Madrileño*: rumba y flamenco tratados como pop de primera.
- **Montaje y música:** pocas transiciones vistosas; el peso está en la puesta en escena y en dejar cantar a Niño de Elche y La Húngara. Ritmo de corte moderado *(no medido)*.
- **Cámara:** encuadres compuestos, movimiento suave; el cambio de escenario (azotea → avión) funciona como cambio de sección.
- **Look:** cálido, de sobremesa, sin artificio digital visible.
- **Artista:** performance integrada en una pequeña narración; Tangana como anfitrión que comparte plano con otros cantantes.
- **Momento:** el avión como lugar de la memoria (detalle de escenas más allá de la ficha: no verificado).
- **Traducción a Ludo:** cada cambio de **lugar** (receta 1, "Varios lugares en una pieza") marca una sección; el viaje en avión es un plano `static` o `chase` interior largo con poca interacción, una pausa jugable. El `look` de sobremesa: `highlights` cálidos, `halation` 0.2–0.3, `grain` bajo. Lección para TENTACIÓN: Tangana se filma con respeto y calma; no todo tiene que ir rápido.

### 2. C. Tangana — "Ingobernable" (2021)
- **Concepto:** homenaje con Gipsy Kings, Nicolás Reyes y Tonino Baliardo, del mismo disco. No he podido verificar director ni desglose de escenas; lo incluyo por su tono de fiesta coral y porque es parte del lenguaje que TENTACIÓN cita.
- **Qué nos llevamos (como hipótesis):** cámara que se mueve **entre** la gente, como un invitado más, en lugar de mirarla desde fuera.
- **Traducción a Ludo:** plano `path` con waypoints entre `character`s sentados o de pie, `aperture` 0.5–0.7 para que los cuerpos cercanos se desenfoquen y el foco "ruede" de uno a otro. Interacción mínima: elegir a quién mira la cámara (receta 17, "Elección narrativa").

### 3. Rosalía — "Malamente (Cap. 1: Augurio)" (2018)
- **Concepto:** primer vídeo de *El Mal Querer*, dirigido por Nicolás Méndez (CANADA). El disco se plantea como novela por capítulos y el vídeo lleva el número y el título del capítulo. Toreros novatos, motos, flamenco, iconografía española remezclada con estética urbana.
- **Montaje y música:** cortes en los golpes de palmas y en la base, intercalando cuadros simbólicos (presagios) con baile. Nominado al Grammy Latino al mejor vídeo corto y vídeo del año para Pitchfork.
- **Cámara:** encuadres frontales muy compuestos, planos detalle de objetos-símbolo, algún movimiento lateral sobre coreografía.
- **Look:** saturado, sol duro, dorados y rojos; tipografía de capítulo como parte de la identidad.
- **Artista:** performance coreografiada dentro de viñetas; cada viñeta es un símbolo.
- **Momento:** la imagen del "presagio" (el título lo dice) y la mezcla torero/moto/chándal.
- **Traducción a Ludo:** **capítulos** (`piece.json → chapters`) con **card** de título (`ui.card`, receta 14) al inicio de cada sección: "Cap. 2: …". Los planos-símbolo son `static` cortos con un objeto `primitive` o prop iluminado; cada uno anuncia lo que viene (avisos diegéticos para la mecánica). Muy aplicable a TENTACIÓN, que ya tiene estructura de capítulos.

### 4. Rosalía — "Saoko" (2022)
- **Concepto:** dirigido por Valentin Petit (producción Division). Rosalía al frente de una banda de motoristas mujeres que hacen acrobacias; rodado en Kiev, sobre todo en el puente Podilskyi, más una gasolinera ficticia en plató con croma.
- **Montaje y música:** la canción alterna reguetón, jazz y ruido; el montaje acompaña esas rupturas con cambios bruscos de energía. Petit y Jon Echeveste ganaron el MTV VMA a mejor montaje.
- **Cámara:** cámara cerca de las motos, en movimiento, mucha energía física *(descripción general, sin desglose técnico verificado)*.
- **Look:** gris urbano, luz natural fría, contraste con el maquillaje y el vestuario.
- **Artista:** líder de grupo; la banda es el decorado.
- **Momento:** la banda de motos rodeando a Rosalía.
- **Traducción a Ludo:** conducción en grupo: el jugador lleva un `vehicle` y otros `vehicle` le acompañan en formación con offsets (bindings sobre su posición). Cuando la canción rompe, **corte seco** sin transición más `frame.flash` 0.2 y un cambio de `look`. Para KIZAO: la formación de coches/motos alrededor del héroe en la persecución.

### 5. Bad Bunny — "Yo Perreo Sola" (2020)
- **Concepto:** dirigido por Bad Bunny y Stillz. Tres looks drag del artista, entorno de club y neón; cierra con un mensaje en pantalla: si no quiere bailar contigo, respeta. Vulture lo eligió mejor vídeo de 2020.
- **Montaje y música:** cortes rápidos entre looks y espacios, siguiendo el perreo *(cadencia no medida)*.
- **Cámara:** encuadres de pasarela, frontales, contrapicados de poder.
- **Look:** rosas, rojos y azules de neón; superficies brillantes.
- **Artista:** performance pura, con el cuerpo y el vestuario como narración.
- **Momento:** el primer look drag y el texto final.
- **Traducción a Ludo:** **cambio de "piel" por sección**: el avatar cambia de modelo o material en cada estribillo (cambio de `visible` entre varios `character` en el mismo sitio, con corte en `downbeat`). El texto final con intención: `ui.caption` con `ui.captionStyle 'credit'` en el outro. Usar el texto como **firma ética** del ludoclip, no como chiste.

### 6. Bad Bunny — "Monaco" (2023)
- **Concepto:** dirigido por Stillz. Ambiente de época, lujo de cena con Al Pacino y cameo de Checo Pérez.
- **Montaje y música:** ritmo de imagen más lento que la canción: planos largos, actuaciones contenidas.
- **Cámara:** clásica, de cine de época; encuadres estables.
- **Look:** cálido, de película antigua.
- **Momento:** el cameo de Al Pacino.
- **Traducción a Ludo:** **contraste de tempo**: un tramo con muy pocos cortes y plano `static` con `toPos` lento sobre una base rápida, que da clase y respiro. Look "película de época": `grain` 0.3, `gate` 0.4, `weave` 0.2, `vignette` 0.5, `leak`. Útil para TENTACIÓN en los tramos de tentación/lujo.

### 7. Bad Bunny — "Safaera" (2020)
- **Concepto:** la canción encadena muchos beats distintos (homenaje al reguetón de los 2000). No he podido verificar el director ni el contenido de un vídeo oficial; lo incluyo como **referencia de estructura**.
- **Qué nos llevamos:** una canción "medley" pide una pieza medley.
- **Traducción a Ludo:** cada cambio de beat es un **capítulo** con su propia hoja de mecánica (`sheets`): conducción, bloqueo a tiempo, machacar… Los cambios de tempo los detecta `analysis.json` en modo `tracked`. Ojo: con cambios de tempo, las mecánicas deterministas deben usar el periodo de *cada* sección (como hace KIZAO con `R0 + k·P`).

### 8. J Balvin — era "Colores" (2020) y "Mi Gente" (2017)
- **Concepto:** *Colores* es un disco donde cada canción se llama como un color; Colin Tilley dirigió varios vídeos ("Rojo", "Morado", "Blanco", "Amarillo", "Azul", "Gris" en una casa bajo el agua y gris, "Negro" animado). "Mi Gente": Medellín, masas, color; créditos discrepantes (IMDb: dirige JP Valencia; IMVDb: 36 Grados).
- **Montaje y música:** cortes en el beat, mucha coreografía de grupo.
- **Look:** cada vídeo es monocromo o domina un color; la paleta *es* el concepto.
- **Momento:** el universo entero teñido de un color.
- **Traducción a Ludo:** **paleta por sección**: un `look` por lugar con `saturation`, `shadows`/`highlights` (y los nuevos `lift`, `gamma`, `temperature`) que tiñen todo. En TENTACIÓN, el rojo como "color dueño" se gana más fuerza si otras secciones lo niegan (secciones frías para que el rojo vuelva con más intensidad). Multitudes que reaccionan: `scatter` o varios `character` con `energy()` en su animación, sin mover la cámara.

### 9. Bizarrap — "BZRP Music Sessions #52" con Quevedo (2022)
- **Concepto:** el formato Bizarrap: estudio, el productor en su mesa, el artista cantando a cámara. Sin narrativa. La Session 52 superó los 1.000 millones de reproducciones en Spotify. Quevedo quiso quitar el estribillo de "Quédate" y Bizarrap le dijo que era la mejor parte.
- **Montaje y música:** el formato depende del estribillo: el gran momento se reserva y llega una vez. Los easter eggs (la gorra de Residente que cambia de letra, un cameo de Patricio Estrella) alimentan la conversación. Detalles de cámara del formato: no verificados.
- **Traducción a Ludo:** dos ideas. (a) **Formato repetible**: un tipo de pieza "session" barata de producir (un solo lugar, dos personajes, un `look`), con un único momento grande. (b) **Easter eggs**: los secretos (`ui` tiene secretos y coleccionables) como motor de redes; un objeto que cambia de un ludoclip a otro anuncia el siguiente.

### 10. Kendrick Lamar — "HUMBLE." (2017)
- **Concepto:** dirigido por Dave Meyers y the Little Homies (Kendrick y Dave Free). Serie de cuadros: Kendrick como Jesús en una Última Cena, cabeza en llamas, golfistas en un coche, plano bajo un puente con cámara desorientadora.
- **Montaje y música:** cada sección es un *tableau* y el corte cambia de cuadro con la frase rapeada. Base lenta y pesada *(tempo no verificado)*.
- **Cámara:** simetría central, frontalidad, movimientos extraños (el plano del puente gira y desorienta, según el DP James Cunningham en el desglose de Cinematography Database).
- **Look:** cambia por cuadro; blanco limpio, cálido, frío.
- **Artista:** centro geométrico de todo plano.
- **Momento:** la Última Cena y la cabeza ardiendo.
- **Traducción a Ludo:** **estaciones-tableau**: un capítulo hecho de 5–8 planos `static` simétricos (cámara en el eje, `fov` 35–45), uno por frase, con el jugador haciendo **una acción por cuadro** (receta 5, golpes en el beat: un bloqueo o un toque por tableau). La cabeza en llamas: prefab `fire` sobre la parte `head`. El plano del puente: `static` con `toRoll` lento (no `frame.roll` en el beat). Encaja con TENTACIÓN (escenas-símbolo) y con los insertos de KIZAO.

### 11. Kendrick Lamar — "Alright" (2015)
- **Concepto:** Colin Tilley & the Little Homies. Todo en blanco y negro; Kendrick vuela por California y rapea encima de una farola. Imágenes de protesta y violencia policial. Casi siete minutos.
- **Cámara:** grandes planos aéreos, cámara que acompaña el vuelo.
- **Look:** B/N de alto contraste (colorista Trevor Durtschi, Ntropic).
- **Momento:** Kendrick volando sobre la ciudad y el final en la farola.
- **Traducción a Ludo:** **vuelo como libertad**: una sección donde el avatar vuela sobre la ciudad con la conducción "mantener para girar" (receta 3), cámara `chase` con `lag` 0.4 y `align: full`. B/N con `saturation` 0 en el `look` y `contrast` 1.3. El contraste B/N → color puede marcar el estribillo final.

### 12. Kendrick Lamar — "Not Like Us" (2024)
- **Concepto:** dirigido por Dave Free y Kendrick. Fiesta de barrio en Compton (plaza del ayuntamiento) y Watts, con cientos de vecinos y figuras de la Costa Oeste (Tommy the Clown, Mustard, DeMar DeRozan). Vuelta de honor.
- **Montaje y música:** montaje de celebración, muchas caras distintas, coreografía en grupo.
- **Momento:** la comunidad entera cantando el estribillo.
- **Traducción a Ludo:** **final-celebración**: el último capítulo no pide habilidad sino que recompensa, con la gente de todo el ludoclip reunida (personajes ya vistos). La cámara pasa entre ellos con `path`; el input añade gente o luces (cada pulsación enciende algo: `burst`, `motes`). Para KIZAO: el final podría reunir a todos los perseguidores y aliados.

### 13. Childish Gambino — "This Is America" (2018)
- **Concepto:** dirigido por Hiro Murai. Una nave industrial (Firestone); Glover baila con escolares en primer término mientras al fondo hay caos y violencia. Dos disparos rompen el tono de golpe.
- **Montaje y música:** según el equipo, seis tomas largas, muy coreografiadas, rodadas en dos semanas en 35 mm; pocas tomas por montaje y algo cortado en cámara. La canción alterna coro alegre y trap oscuro, y la imagen alterna con ella.
- **Cámara:** el DP Larkin Seiple habla de una cámara siempre a la deriva; "coreografía de cámara encima de la coreografía".
- **Look:** película, luz natural, nave blanca y neutra.
- **Artista:** performer cómico y amenazante a la vez; el baile tapa lo que pasa detrás.
- **Momento:** el primer disparo y el cambio brusco de canción.
- **Traducción a Ludo:** **dos capas**: delante juegas (ritmo, bailar, esquivar), detrás ocurre la historia, que solo ves si miras. Plano `track` o `path` lento sin cortes durante un estribillo entero (receta 10, "Plano secuencia"). El choque de tono: corte seco, `frame.flash`, `frame.exposure` bajo durante 0,3 s y cambio de hoja de mecánica. Muy aplicable a TENTACIÓN (traición: la amenaza está detrás mientras tú bailas delante).

### 14. Travis Scott — "SICKO MODE" (2018)
- **Concepto:** Dave Meyers con Travis Scott (algunas fuentes solo acreditan a Meyers). Houston surrealista de noche permanente; humo de colores, cambios de vestuario, Drake en su parte. Efectos de MOD durante tres días de rodaje.
- **Montaje y música:** la canción son "tres canciones en una" con cambios de beat (en torno a 1:00 y 2:48 según el archivo de UCLA). Exclaim apunta que el clip mete tantos efectos como cambios de beat tiene la canción. Que cada efecto coincida con una sección concreta: no verificado.
- **Cámara:** planos de grupo y de ciudad con mucha manipulación digital.
- **Look:** noche saturada, humo de color.
- **Momento:** el primer cambio de beat y lo que hace la imagen con él.
- **Traducción a Ludo:** **cambio de beat = cambio de mundo**. El cue `shot` con `transition: warp` y `live: true` (subir `frame.warp` antes y bajarlo después) o `burn` cuando el beat cambia. Es la forma más "videoclip" de ligar estructura musical y estructura de juego, y ya la tenemos.

### 15. Travis Scott — "HIGHEST IN THE ROOM" (2019)
- **Concepto:** Meyers y Scott. Ciudad futurista llena de humo, viaje alucinado; Travis pelea contra un ciborg morado al estilo *Street Fighter*.
- **Momento:** el combate tipo videojuego dentro del videoclip. (Una supuesta "caída de sueño" no la he podido verificar.)
- **Traducción a Ludo:** la pelea "videojuego" es exactamente nuestra receta 5 (bloquear a tiempo) y el duelo de KIZAO. Lección: **presentar la mecánica como cita** (encuadre lateral `twoShot`, HUD con barras grandes, `ui.prompt`) hace que el salto de videoclip a juego se perciba como intención estética, no como ruptura.

### 16. A$AP Rocky — "L$D" (2015)
- **Concepto:** dirigido por Dexter Navy (con Rocky). Tokio de noche (Shinjuku), luces de neón, viaje mental; Rocky dice que se inspiró en *Enter the Void*. Nominado al VMA de montaje.
- **Montaje y música:** transiciones constantes que funden un espacio en otro; Navy habla de técnicas de cámara y transiciones interesantes. Que sea un plano continuo: no verificado (más bien parece una cadena de transiciones).
- **Cámara:** flotante, alta, bajando y subiendo como un espíritu.
- **Look:** neón rojo/azul/verde, halos, desenfoque.
- **Momento:** la deriva por las calles llenas de luz.
- **Traducción a Ludo:** transición `luma` (el plano nuevo entra por sus zonas más brillantes) es perfecta para mundos de neón; encadenar 3–4 con `live: true`. Cámara `path` alta que baja hasta el personaje. `bloomStrength` alto, `halation`, `aberration` 0.2 permanente. Aplica al sueño de KIZAO.

### 17. Lil Nas X — "MONTERO (Call Me By Your Name)" (2021)
- **Concepto:** Tanu Muino y Lil Nas X. Jardín del Edén, juicio, y la famosa bajada por una barra de *pole dance* desde el cielo hasta el infierno, donde le hace un baile a Satán. Efectos de Mathematic.
- **Montaje y música:** secciones muy diferenciadas, cada una con su escenario.
- **Look:** Bosch y Renacimiento con CG; rosas pastel en el Edén, rojos en el infierno.
- **Momento:** la caída por la barra.
- **Traducción a Ludo:** **caída vertical como transición entre mundos**: plano `track` desde arriba con el personaje bajando por un eje; el mundo de abajo aparece con `transition: dissolve` o con `double` en `doubleMode: inside` (la silueta se llena del mundo nuevo) antes del corte. Jugable: mantener para frenar la caída y soltar en el aterrizaje (receta 7, "Cargar y soltar").

### 18. FKA twigs — "Cellophane" (2019)
- **Concepto:** Andrew Thomas Huang. Twigs hace *pole dance* real (meses de entrenamiento con Kelly Yvonne), luego una esfinge de CG con su cara, una caída al vacío y una caverna de arcilla roja.
- **Montaje y música:** canción lenta y desnuda; planos largos que respetan el cuerpo.
- **Look:** dorado, negro, luego tierra roja.
- **Momento:** la caída por el vacío.
- **Traducción a Ludo:** cuando la música se queda casi sola (puente), **cámara lenta** (`frame.timeScale` 0.3, receta 11) con caída larga y `aperture` 0.8. Mínima interacción: corregir el rumbo de la caída. Huang hace storyboard del vídeo entero antes de rodar: nuestro equivalente es el animatic en el Studio antes de producir assets.

### 19. Missy Elliott — "The Rain (Supa Dupa Fly)" (1997)
- **Concepto:** Hype Williams. Traje hinchable de June Ambrose, planos con ojo de pez, gafas de Alain Mikli.
- **Cámara:** **fisheye** casi permanente, con el artista muy cerca del objetivo; definió la estética del hip-hop de finales de los 90.
- **Momento:** el traje hinchable en fisheye.
- **Traducción a Ludo:** `frame.fisheye` como **firma de una sección entera**, no como efecto en el beat; con la cámara muy cerca (`follow` con offset corto, `near` 0.05) y `frame.zoom` fijo. Ya lo usamos en el sueño de KIZAO; la lección es mantenerlo estable el tramo entero.

### 20. Juice WRLD — "Lucid Dreams" (2018)
- **Concepto:** Cole Bennett (Lyrical Lemonade). Rodado en un día y montado en su ordenador. Elementos animados simples encima de la imagen real: calavera flotante, puerta a una casa en llamas.
- **Montaje y música:** el grafismo entra y sale con la voz y los golpes; la animación hace la sincronía, no la cámara.
- **Momento:** los dibujos que aparecen encima de la imagen.
- **Traducción a Ludo:** **capa 2D sobre el mundo**: el HUD (`ui`) ya dibuja encima; falta un sistema de *stickers* animados anclados a objetos o a pantalla, con entrada en el beat. **Necesita función nueva:** capa de grafismo 2D animado (sprites o SVG con keyframes, anclables a una entidad). Es la forma de sincronizar en el beat sin tocar la cámara.

### 21. MILLENNIUM PARADE ft. Rauw Alejandro & Tainy — "KIZAO"
- **Concepto:** dirigido por Cota Mori y Shu Sasaki; Khaki coordinó más de 20 estudios de animación (Stash). Todo en 3DCG (Maya para personajes, Blender para fondos, Houdini para efectos, según CGWORLD). Persecución larga en coche, personajes anime, primeros planos cortados en el beat, insertos sobre fondo blanco.
- **Montaje y música:** cada estudio aporta un tramo con su estilo, así que el vídeo cambia de "mano" mientras mantiene el hilo de la persecución.
- **Momento:** los primeros planos sobre blanco puro y la cámara lenta del tiroteo.
- **Traducción a Ludo:** es nuestra referencia directa (ver "Ideas concretas para KIZAO"). La sesión de KIZAO ya ha encontrado el límite: la niebla blanca no tapa el cielo ni las paredes cercanas. **Necesita función nueva:** "vacío" o *matte* por plano: pintar todo lo que no sea el personaje elegido de un color plano (máscara por entidad, sin tocar su look).

### 22. MILLENNIUM PARADE — "Fly with me" (2020)
- **Concepto:** PERIMETRON (Shu Sasaki y Yuhei Kanbe), tema de *Ghost in the Shell: SAC_2045*. Asia de un futuro cercano "creíble": la tecnología avanza pero la vida diaria se parece a hoy; señales de tráfico normales, no hologramas.
- **Lección de método:** reunieron referencias de **qué no hacer**: evitaron el cian/magenta de *Blade Runner* y los rótulos japoneses en neón como cliché. Nostalgia (pachinko, neón que se apaga) en lugar de futurismo.
- **Traducción a Ludo:** adoptar la práctica de una **lista anti-referencias** por pieza. Para KIZAO: evitar el cyberpunk cian/magenta genérico y buscar la paleta propia del vídeo (sombras verde azulado, luces cálidas, como ya está en el `look` de la calle).

### 23. King Gnu — "SPECIALZ" (2023) y "Hakujitsu" (2019)
- **Concepto:** ambos dirigidos por OSRIN (PERIMETRON). "SPECIALZ" fue el opening de *Jujutsu Kaisen* T2; "Hakujitsu" se rodó en el Helena International Hotel de Iwaki.
- **Qué nos llevamos:** encuadres de dirección de arte cuidadosa, composición casi pictórica, pocas florituras de cámara *(descripción general, no desglosada con fuente)*.
- **Traducción a Ludo:** en los tramos tranquilos, **plano fijo bien compuesto** (`static`, `fov` cerrado, `aperture` media) vale más que cualquier movimiento. Bueno para las transiciones entre capítulos.

### 24. Michel Gondry — Daft Punk "Around the World" (1997) y The Chemical Brothers "Star Guitar" (2002)
- **Concepto:** en "Around the World", cada grupo de bailarines (coreografía de Blanca Li) encarna un instrumento: robots, esqueletos, nadadoras, atletas, momias; se mueven solo cuando suena "su" instrumento. En "Star Guitar", el paisaje visto desde un tren (rodado en varios viajes por el mismo trayecto) está colocado para que postes, edificios y puentes pasen en los golpes; Gondry dibujó la música como una partitura gráfica.
- **Por qué es la referencia más importante para nosotros:** son **visualizadores hechos a mano**. La sincronía está en el mundo, no en la cámara.
- **Traducción a Ludo:** (a) "Around the World": cada grupo de entidades escucha una banda (`low()`, `mid()`, `high()`) o un `kick()`; nunca todas a la vez. (b) "Star Guitar": la receta de distancias en beats (obstáculos de `street` separados por dos beats a la velocidad del coche) llevada al **decorado**: farolas, pilares y carteles colocados donde pasarán en un golpe. La cámara va quieta en el tren y el mundo "toca" la canción.

### 25. Spike Jonze — Fatboy Slim "Weapon of Choice" (2001)
- **Concepto:** Christopher Walken baila solo en un vestíbulo de hotel vacío y acaba volando. Planos largos, casi sin cortes *(desglose de memoria, no verificado con fuente en esta investigación)*.
- **Lección:** un espacio vacío, un cuerpo y una escalada (de andar a bailar a volar) bastan para cuatro minutos.
- **Traducción a Ludo:** estructura de **escalada de verbos**: la mecánica de cada sección añade una capacidad (andar → girar → saltar → volar) en lugar de cambiar de juego. Encaja con la gramática de dos botones de Ludo.

---

## Patrones del videoclip urbano

Prioridad: **A** = hacerlo ya con lo que hay · **B** = merece la pena y cuesta poco · **C** = necesita función nueva o mucha producción.

1. **El cambio de beat es un cambio de mundo.**
   - *Ejemplos:* SICKO MODE, Safaera, Saoko, This Is America.
   - *Por qué funciona:* el oyente siente la ruptura; si la imagen no la acompaña, el vídeo parece ir por detrás.
   - *En Ludo:* cue `shot` en el primer beat del nuevo tramo con `transition` (`warp` + `live`, `burn`, `whip`) o corte seco con `frame.flash`; cambio de `look`; capítulo nuevo con otra hoja de mecánica.
   - *Prioridad:* **A**.

2. **Tableaux: cuadros fijos y simétricos como estaciones.**
   - *Ejemplos:* HUMBLE., Malamente, Montero.
   - *Por qué funciona:* cada cuadro es una imagen que se puede compartir; la simetría centra al artista.
   - *En Ludo:* serie de planos `static` en el eje, uno por frase; una acción por cuadro (receta 5).
   - *Prioridad:* **A**.

3. **Plano secuencia en el momento de más tensión.**
   - *Ejemplos:* This Is America, Weapon of Choice, KIZAO (cámara lenta del tiroteo).
   - *Por qué funciona:* quitar los cortes cuando todo pide cortes crea tensión; el espectador busca qué mirar.
   - *En Ludo:* `path` con waypoints (receta 10) o `twoShot` con `push`; durante el plano, la sincronía va solo en luces.
   - *Prioridad:* **A**.

4. **Paleta por sección (el color como estructura).**
   - *Ejemplos:* Colores, Alright (B/N), Montero, Yo Perreo Sola.
   - *Por qué funciona:* el color dice en qué parte de la canción estás sin texto.
   - *En Ludo:* un `look` por lugar; `saturation`, `shadows`/`highlights`, `lift`/`gamma`/`temperature`.
   - *Prioridad:* **A**.

5. **El artista como centro geométrico y la cámara como cómplice.**
   - *Ejemplos:* HUMBLE., The Rain, Yo Perreo Sola.
   - *Por qué funciona:* el videoclip urbano es retrato; mirar a cámara implica.
   - *En Ludo:* `dollyTo` hasta la cabeza en los finales de frase; `follow` frontal con el personaje mirando a cámara en los estribillos.
   - *Prioridad:* **A**.

6. **Fondo y primer término cuentan cosas distintas.**
   - *Ejemplos:* This Is America, Not Like Us.
   - *Por qué funciona:* recompensa volver a ver; da profundidad sin explicar.
   - *En Ludo:* el jugador actúa en primer término; en el fondo, entidades animadas por cues (traición, persecución) que se pueden perder.
   - *Prioridad:* **B**.

7. **El mundo toca la música (no la cámara).**
   - *Ejemplos:* Star Guitar, Around the World, Lucid Dreams.
   - *Por qué funciona:* la sincronía se percibe como magia, no como efecto.
   - *En Ludo:* decorado colocado a distancias en beats; grupos de entidades ligados a una banda cada uno; `kick()` en luces.
   - *Prioridad:* **A** (decorado), **C** (capa de grafismo 2D).

8. **Formato y firma repetibles.**
   - *Ejemplos:* BZRP Sessions, Lyrical Lemonade, capítulos de Rosalía.
   - *Por qué funciona:* el público reconoce la marca antes que el contenido.
   - *En Ludo:* plantilla de pieza (pantalla *poster*, cards de capítulo, créditos con `captionStyle 'credit'`) idéntica en todos los ludoclips.
   - *Prioridad:* **B**.

9. **La mecánica presentada como cita de videojuego.**
   - *Ejemplos:* HIGHEST IN THE ROOM (Street Fighter), KIZAO (duelo).
   - *Por qué funciona:* el salto a "juego" parece una decisión de estilo.
   - *En Ludo:* `twoShot` lateral, barras de HUD, `ui.prompt`; receta 5 y receta 18.
   - *Prioridad:* **A**.

10. **Caída o vuelo como transición entre mundos.**
    - *Ejemplos:* Montero, Cellophane, Alright.
    - *Por qué funciona:* el movimiento vertical se lee como cambio de estado (cielo/infierno, sueño/vigilia).
    - *En Ludo:* `track` vertical + `dissolve`, o `double` con `doubleMode: inside`; mecánica cargar y soltar.
    - *Prioridad:* **B**.

11. **Texto en pantalla con intención.**
    - *Ejemplos:* Yo Perreo Sola (mensaje final), Malamente (capítulos), créditos de KIZAO.
    - *Por qué funciona:* el texto sitúa y firma.
    - *En Ludo:* `ui.card`, `ui.caption`, `ui.captionStyle 'credit'`, `ui.captionAt`. **Función nueva deseable:** texto 3D en el mundo (rótulos que la cámara atraviesa).
    - *Prioridad:* **B** / **C**.

12. **Insertos sobre vacío (fondo plano).**
    - *Ejemplos:* KIZAO (blanco), HUMBLE. (algunos fondos limpios), estética de anuncio de moda.
    - *Por qué funciona:* aísla un gesto en el golpe; sirve de "puntuación".
    - *En Ludo:* **necesita función nueva:** matte por entidad o "modo vacío" por plano (todo lo no marcado a un color plano, cielo incluido).
    - *Prioridad:* **C** (pero muy alta para KIZAO).

13. **Contraste de tempo: imagen lenta sobre canción rápida.**
    - *Ejemplos:* Monaco, Cellophane, cámara lenta de KIZAO.
    - *Por qué funciona:* la canción manda, la imagen respira; el contraste da peso.
    - *En Ludo:* `frame.timeScale` (receta 11) y planos largos sin cortes.
    - *Prioridad:* **A**.

---

## Gramática de montaje (chuleta)

Tipos de corte y transición, y cuándo usarlos según la sección de la canción. Todas las opciones se hacen con cues `shot` (`blend`, `transition`, `fade`, `live`, `hold`) y destinos `frame.*`.

| Recurso | Qué es en Ludo | Úsalo en | Evítalo en |
| --- | --- | --- | --- |
| Corte seco en el downbeat | cue `shot` sin `transition`, en el primer beat del compás | Estribillo, drop, rupturas | Intro (rompe la entrada) |
| Corte en contratiempo | cue entre beats (Shift para libre en el Studio) | Pre-estribillo, para crear tensión | Drop (el drop pide downbeat) |
| Blend (paneo entre planos) | `blend` 0.5–2 s | Estrofa, intro; mismo lugar | Entre lugares lejanos |
| Plano secuencia | `path` / `twoShot` / `track` largo | Puente, primer estribillo, momento de tensión | Tramos sin acción (aburre) |
| Fundido | `transition: dissolve`, `fade` 0.8–2 | Intro, outro, salto en el tiempo | Drop |
| Barrido | `transition: whip` + `dir` | Final de pre-estribillo hacia estribillo | Si ya hay mucho movimiento de cámara |
| Luma | `transition: luma` | Entrada a mundos de neón o luz | Escenas oscuras sin brillos |
| Quemado | `transition: burn` + `edge` | Ruptura violenta, final de capítulo | Momentos tiernos |
| Warp | `transition: warp` + `live` + `frame.warp` | Cambio de beat, entrada al sueño | Más de 2–3 veces por pieza |
| Doble exposición | `double`, `doubleMode: inside` | Puente, recuerdo, revelación | Estribillos rápidos |
| Flash | `frame.flash` 0.2–0.5 s | Golpe, disparo, ruptura de tono | En cada beat (cansa) |
| Cámara lenta | `frame.timeScale` 0.2–0.5 | Puente, clímax justo antes del último drop | Estrofas con letra densa |
| Hold antes del drop | Plano fijo o `hold` mantenido 1–2 compases | El silencio o *riser* antes del drop | — |
| Fisheye | `frame.fisheye` estable | Sección entera de sueño o euforia | Como pulso en el beat |

**Por sección:**
- **Intro:** pocos cortes, `blend` y fundidos; establecer el lugar y el `look`. Card de título si procede. La mecánica se presenta sin presión.
- **Estrofa:** cortes a frase (cada 2–4 compases), planos que cuentan; la sincronía vive en las luces (`downbeat()`).
- **Pre-estribillo:** sube la frecuencia de corte o el contratiempo; se acerca la cámara (`dollyTo`, `toOffset`), no con zoom en el beat.
- **Estribillo/drop:** corte en el primer downbeat, cambio de `look` o de mundo, mecánica en su momento más intenso. Aquí va "el momento".
- **Puente:** el lugar para el plano secuencia, la cámara lenta, la doble exposición o el vacío. Interacción mínima o distinta.
- **Outro:** devolver el control a la imagen: planos largos, créditos (`captionStyle 'credit'`), recompensa (fiesta final).

---

## Ideas concretas para KIZAO

1. **Matte de vacío blanco para los insertos** (patrón 12). Función nueva: lista de entidades "sujeto" por plano y todo lo demás a un color plano, cielo incluido, quizá con el contorno del `look` encima para que quede el trazo de la línea. Resuelve lo que la niebla no ha resuelto en 145–160 s. Es la prioridad técnica número uno de este informe para KIZAO.
2. **Cambio de "mano" por tramo**, como los 20+ estudios del vídeo: variar `toonSteps`, `outline` y `toonGradient` entre capítulos para que cada tramo de la persecución tenga su firma, manteniendo la paleta.
3. **Formación de vehículos** al estilo Saoko: aliados y perseguidores en offsets respecto al héroe, que se recolocan en los downbeats (movimiento de los coches, no de la cámara).
4. **Decorado "Star Guitar"**: pilares, farolas y carteles de la calle a distancias de beat (25,1 m = 2 beats a la velocidad del coche ya existe para obstáculos; extenderlo al decorado que pasa junto a la cámara `chase`).
5. **Duelo como cita de juego de lucha** (HIGHEST IN THE ROOM): reforzar el encuadre `twoShot` lateral y el HUD del duelo; un flash y `aberration` solo en los aciertos (receta 18).
6. **Lista anti-referencias** (Fly with me): nada de cian/magenta cyberpunk genérico ni rótulos en katakana decorativos; mantener sombras verde azulado y luces cálidas.
7. **Cámara lenta del tiroteo como plano secuencia** (This Is America): el tramo de 160,38 s en adelante sin cortes, con `path` que pase por la caída de la chica entre pétalos (`motes`) y `frame.timeScale` 0.3; comprobar contra 162–167 s del vídeo.
8. **Final-celebración** (Not Like Us): el último estribillo reúne a los personajes y la cámara pasa entre ellos; el input enciende luces o pétalos en lugar de exigir habilidad.

## Ideas concretas para TENTACIÓN

1. **Capítulos con card al estilo Malamente**: "Cap. 1: …" con la tipografía de títulos en cada cambio de sección; refuerza la narrativa de traición.
2. **Dos capas, This Is America**: mientras el jugador baila o conduce delante, al fondo se desarrolla la traición (personajes que se alejan, una tele CRT que muestra lo que no ves). Recompensa volver a jugar.
3. **El rojo se gana negándolo** (Colores, Alright): una sección fría o casi en B/N (`saturation` 0.2) justo antes del estribillo final para que el rojo vuelva con fuerza.
4. **Tableaux de las teles** (HUMBLE.): una serie de planos `static` simétricos frente a pantallas `crt`, una acción por cuadro.
5. **Tramo "Monaco"**: en los momentos de lujo y tentación, cortar menos: plano largo con `grain`, `gate`, `weave` y `leak`, sobre la base rápida.
6. **Caída al rojo** (Montero, Cellophane): una transición vertical hacia el mundo rojo, con `double` en `doubleMode: inside` (la silueta se llena del mundo de abajo) y la mecánica cargar y soltar.
7. **Respeto a Tangana** (Tú me dejaste de querer): un plano de cierre tranquilo, sin efecto, que deje la voz sola antes de los créditos.

---

## Funciones nuevas que sugiere este benchmark (resumen)

| Función | Para qué | Referencias |
| --- | --- | --- |
| Matte / vacío por plano | Insertos sobre fondo plano | KIZAO, HUMBLE. |
| Capa de grafismo 2D animado anclable | Sincronía en el beat sin tocar la cámara | Lucid Dreams |
| Texto 3D en el mundo | Rótulos que la cámara atraviesa | Malamente, capítulos |
| Animación "a pasos" (*on twos*) por entidad o pase | Aspecto anime más fiel, cambio de "mano" | KIZAO |
| Pantalla partida / multipanel | Simultaneidad (fondo y primer término) | This Is America (como alternativa), cómic |

---

## Fuentes

- Wikipedia, "Tú Me Dejaste De Querer": https://en.wikipedia.org/wiki/T%C3%BA_Me_Dejaste_De_Querer
- Metalocus, créditos de "Tú me dejaste de querer": https://www.metalocus.es/es/noticias/tu-me-dejaste-de-querer-por-c-tangana-ft-nino-de-elche-y-la-hungara
- Remezcla, dirección de arte de *El Madrileño*: https://remezcla.com/features/music/art-direction-production-heres-c-tanganas-el-madrileno-came-together/
- Promonews, Rosalía "Malamente" (CANADA): https://promonews.tv/videos/2018/07/31/rosalía-malamente-cap1-augurio-canada/54330
- W Magazine, Nicolás Méndez / CANADA: https://www.wmagazine.com/culture/canada-nicolas-mendez-rosalia-pienso-en-tu-mira-tkn-video-ways-of-seeing-inter
- Promonews, Rosalía "Saoko" (Valentin Petit): https://www.promonews.tv/videos/2022/02/06/rosal%C3%ADa-saoko-valentin-petit/79831
- D&AD, Rosalía "Saoko": https://www.dandad.org/work/d-ad-awards-archive/rosalia-saoko
- Wikipedia, "Yo Perreo Sola": https://en.wikipedia.org/wiki/Yo_Perreo_Sola
- Rolling Stone, perfil de Stillz: https://www.rollingstone.com/music/music-features/stillz-music-videos-interview-1378625/
- The FADER, "Monaco": https://www.thefader.com/2023/10/13/watch-bad-bunny-parlay-with-al-pacino-in-the-monaco-video
- Rolling Stone, J Balvin "Gris" (Colin Tilley, era Colores): https://www.rollingstone.com/music/music-latin/j-balvin-gris-video-one-world-980984
- IMVDb, "Mi Gente": https://imvdb.com/video/j-balvin/mi-gente
- Wikipedia, "Quevedo: Bzrp Music Sessions, Vol. 52": https://en.wikipedia.org/wiki/Quevedo:_Bzrp_Music_Sessions,_Vol._52
- RPP, Quevedo y el estribillo de "Quédate": https://rpp.pe/musica/internacional/bizarrap-quevedo-quiso-eliminar-la-parte-de-quedate-en-la-session-52-noticia-1432246
- Promonews, Kendrick Lamar "HUMBLE.": https://promonews.tv/videos/2017/03/31/kendrick-lamar-humble-dave-meyers-little-homies/47102
- FACT, desglose de cinematografía de "HUMBLE.": https://factmag.com/2017/04/05/learn-about-kendrick-lamar-humble-video-cinematography
- MTV, Colin Tilley sobre "Alright": https://www.mtv.com/news/2201127/kendrick-lamar-alright-video-colin-tilley/
- CGW, "Alright" (color): https://www.cgw.com/Press-Center/Web-Exclusives/2015/Music-Video-Kendrick-Lamar-Alright.aspx
- The FADER, Kendrick y Dave Free / "Not Like Us": https://www.thefader.com/2024/07/09/kendrick-lamar-dave-free-music-videos-little-homies-not-like-us
- Billboard, rodaje de "Not Like Us": https://ca.billboard.com/music/rb-hip-hop/kendrick-lamar-films-not-like-us-video-compton-1235716187
- Kodak, Hiro Murai y Larkin Seiple: https://www.kodak.com/en/motion/blog-post/hiro-murai-larkin-seiple/
- PremiumBeat, entrevista al montador de "This Is America": https://www.premiumbeat.com/blog/interview-editor-this-is-america
- The FADER, Hiro Murai sobre "This Is America": https://thefader.com/2018/05/11/this-is-america-director-hiro-murai-music-video-interview
- Exclaim, "SICKO MODE": https://exclaim.ca/music/article/watch_travis_scotts_surreal_video_for_sicko_mode
- CGW, efectos de "SICKO MODE": https://www.cgw.com/Press-Center/Web-Exclusives/2018/Music-Video-Travis-Scott-Featuring-Drake-I-Sicko.aspx
- Rolling Stone, "SICKO MODE": https://www.rollingstone.com/music/music-news/travis-scott-sicko-mode-video-744816/
- Promonews, "HIGHEST IN THE ROOM": https://www.promonews.tv/videos/2019/10/08/travis-scott-highest-room-dave-meyers-travis-scott/61211
- Shots, A$AP Rocky "L$D": https://shots.net/news/view/87203-a-ap-rocky-lsd
- LBB, "L$D" en Tokio: https://www.lbbonline.com/news/take-a-trip-through-tokyo-with-aap-rockys-surreal-lsd-music-video
- Promonews, Lil Nas X "MONTERO": https://promonews.tv/videos/2021/04/01/lil-nas-x-montero-call-me-your-name-tanu-muino/70170
- BFI Sight & Sound, Tanu Muino: https://bfi.org.uk/sight-and-sound/features/tanu-muino-music-videos–lil-nas-x-cardi-b
- The FADER, Andrew Thomas Huang sobre "Cellophane": https://thefader.com/2019/04/29/andrew-thomas-huang-fka-twigs-cellophane-music-video-director
- Shots, "Cellophane" vídeo del año: https://shots.net/news/view/music-video-of-the-year-fka-twigs-cellophane
- Wikipedia, "The Rain (Supa Dupa Fly)": https://www.wikipedia.org/wiki/The_Rain_(Supa_Dupa_Fly)
- W Magazine, June Ambrose: https://www.wmagazine.com/story/june-ambrose-90s-hip-hop-music-video-missy-elliott-jay-z
- Wikipedia, Cole Bennett: https://en.wikipedia.org/wiki/Cole_Bennett
- BET, Cole Bennett: https://www.bet.com/article/rcvsg9/bet-awards-2025
- Rolling Stone, "KIZAO": https://www.rollingstone.com/music/music-latin/millennium-parade-rauw-alejandro-tainy-kizao-1235137508/
- CGWORLD, VFX de "KIZAO": https://cgworld.jp/regular/318-vfx-kizao.html
- Stash, Shu Sasaki y Khaki, "KIZAO": https://stashmedia.tv/tag/wow
- TOKION, PERIMETRON y "Fly with me": https://tokion.jp/en/2020/10/13/perimetrons-answer-to-cyberpunk/
- Stash, "Trepanation" (Ryoji Yamada): https://www.stashmedia.tv/millennium-parade-trepanation-music-video-by-ryoji-yamada/
- CGWORLD, King Gnu "SPECIALZ": https://cgworld.jp/regular/305-kgspecialz.html
- Wikipedia, "Hakujitsu": https://www.wikipedia.org/wiki/Hakujitsu
- Red Bull, vídeos de Michel Gondry: https://www.redbull.com/us-en/7-best-michel-gondry-directed-music-videos
- Kottke, "Star Guitar": https://kottke.org/09/10/star-guitar
- Unifrance, Gondry y Daft Punk: https://en.unifrance.org/news/13091/on-the-trail-of-michel-gondry-and-daft-punk
