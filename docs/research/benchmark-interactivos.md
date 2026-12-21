# Benchmark: videoclips interactivos y música jugable

**Beast Arts · Research · Diciembre 2026**

## Qué es esto y cómo leerlo

Este documento revisa unos 25 precedentes de **videoclip interactivo** y de **música convertida en experiencia jugable**: desde los experimentos de Chris Milk con Google (2010–2011) hasta los conciertos de Fortnite y Roblox, pasando por apps-álbum, filtros AR y webs WebGL de lanzamiento. El objetivo es saber qué funcionó, qué no y por qué, para tomar mejores decisiones con los ludoclips (TENTACIÓN, KIZAO y los que vengan) y con cómo los vendemos.

Contexto propio, para medir todo contra lo nuestro:

- Un **ludoclip** es un videoclip jugable de 3–4 minutos que se abre desde un enlace en el navegador (móvil y PC), sin instalar nada. La canción es el reloj maestro. Corre sobre nuestro motor **Ludo** y se monta con **Ludo Studio**.
- El término sale del TFG del fundador, *"Devising the ludoclip: a videoludic approach to cinematography and videoclip rhythm"*. Según lo que tenemos en el repo (`about.html`, `docs/ENGINE.md`), el trabajo explora las posibilidades comerciales, artísticas y lúdicas del videoclip interactivo, y los límites de aplicar métodos de desarrollo de videojuegos al cine y al revés. Una idea central es que **un ludoclip no es un juego de ritmo**: encadena mecánicas cuyas reglas cambian con la canción, y el input transforma la puesta en escena. **No hemos encontrado el texto publicado en buscadores ni repositorios abiertos**, así que no citamos nada más de él.
- Precedente propio: **A Medias Verdades** (Abhir & Recycled J), filtro de Instagram con Spark AR en el que había que detectar mensajes de WhatsApp maliciosos, que coincidían con la letra, asintiendo o negando con la cabeza. Más de 50.000 partidas durante el lanzamiento (dato interno).

Convenciones:

- **[verificado]**: cifra publicada por la empresa responsable o por varios medios que citan a esa fuente.
- **[no verificado]**: cifra de una sola fuente secundaria, estimación de terceros o dato que el propio autor da sin método.
- **[sin datos]**: no hemos encontrado cifras públicas.

Si vas con prisa, lee la tabla, **Qué funciona / qué no** y **Oportunidades para Beast Arts**.

---

## Tabla comparativa

| Proyecto | Artista | Año | Plataforma | Tipo de interacción | Resultado | Lección para ludoclips |
|---|---|---|---|---|---|---|
| Neon Bible (beonlineb.com) | Arcade Fire | 2007 | Web (Flash) | Ratón controla manos y cabeza del cantante | Prensa especializada; hoy se ve rudimentario [sin datos de audiencia] | La interacción más simple ya genera "efecto juguete"; envejece rápido si es solo novedad técnica |
| The Wilderness Downtown | Arcade Fire | 2010 | Web, solo Chrome (HTML5, Street View) | Escribes la dirección de tu infancia; ventanas coreografiadas | Grand Prix Cannes Lions, Best of Show SXSW 2011 [verificado]; visitas [sin datos] | La personalización (tu casa, tu nombre) convierte el clip en algo tuyo y compartible |
| 3 Dreams of Black | Rome (Danger Mouse & Daniele Luppi) | 2011 | Web, WebGL | Pilotar la cámara en tramos 3D entre tramos dibujados | "Primera película WebGL" (D&AD); hoy apagada | Alternar tramos guiados y tramos libres; la tecnología punta caduca y la pieza muere |
| Lights | Ellie Goulding | 2011 | Web, WebGL/three.js | Paisaje infinito que reacciona a la música; puedes mirar o tocar | Encargo de Interscope vía Tool of North America [sin datos] | Pedir poco al usuario y recompensar mucho; analizar stems para marcar energía |
| Like a Rolling Stone | Bob Dylan | 2013 | Web, Interlude | Zapping entre 16 "canales" de TV que cantan la canción | +1 M vistas en 24 h, +1,5 M en 36 h; "96 % de engagement" [no verificado] | Una sola mecánica muy clara, fiel a la letra, basta para hacerse viral |
| Just a Reflektor | Arcade Fire | 2013 | Web + móvil como mando | El móvil se conecta al PC y actúa de linterna/espejo | Premios; complejo de arrancar [sin datos] | Emparejar dos pantallas es mágico pero cada paso extra pierde gente |
| 24 Hours of Happy | Pharrell Williams | 2013 | Web | Saltar a cualquier hora de un vídeo de 24 h | Fenómeno de prensa; clave en el éxito de "Happy" [sin datos de la web] | La "navegación del tiempo" de una canción es interacción suficiente |
| PolyFauna | Radiohead | 2014 | App iOS/Android | Mundo generativo táctil a partir de "Bloom" | Gratuita, bien recibida [sin datos] | Pieza de fans fieles; la app como formato limita alcance |
| Ink | Coldplay | 2014 | Web, Interlude | Elegir caminos; 300+ recorridos | Mucha conversación social [sin cifras] | Ramas = repetición, pero solo si cada rama se siente distinta |
| Biophilia | Björk | 2011 | App iPad/iPhone | Cada canción, una app-instrumento educativa | Sin cifras de ventas; críticas por desconexión música-app | Si la interacción no explica la canción, el público general no entra |
| Fantom (y Mezzanine) | Massive Attack | 2016 / 2018 | App iOS | Sensores (cámara, movimiento, pulso, hora) remezclan stems | Novedad de prensa [sin datos] | Mezclas personales sí; app instalable, no |
| Saturnz Barz (VR 360) + Humanz app | Gorillaz | 2017 | YouTube 360 + app AR | Mirar alrededor; fiesta de escucha AR | Mejor estreno VR de la historia de YouTube en su día [verificado, NME] | Ir a donde ya está el público (YouTube) gana a la app propia |
| Pharos AR | Childish Gambino | 2019 | App iOS/Android (Unity + ARCore) | Mundo AR multijugador con tema inédito "Algorhythm" | +50.000 descargas en App Store, nota 4,9 (Unity, junio 2019) [no verificado] | Exclusiva musical como gancho; aun así, techo bajo por instalación |
| Astronomical | Travis Scott | 2020 | Fortnite | Concierto-viaje jugable de ~9 min | 12,3 M concurrentes, 27,7 M únicos, 45,8 M asistencias [verificado, Epic]; ~20 M $ para el artista [no verificado, Forbes] | Corto, espectacular, cada canción = un mundo y una regla física distinta |
| Lil Nas X Concert | Lil Nas X | 2020 | Roblox | Concierto con minijuegos y búsqueda de objetos | 33 M visitas (no únicas) [verificado, Roblox]; merch "de siete cifras" [no verificado] | Público joven y masivo; las cifras de "visitas" no son personas |
| Rift Tour | Ariana Grande | 2021 | Fortnite | Concierto-viaje con secciones jugables | "Millones de fans" [sin cifra oficial]; críticas por brevedad | Mismo formato que Travis Scott; la segunda vez sorprende menos |
| Kid A Mnesia Exhibition | Radiohead | 2021 | PC/Mac/PS5 (Unreal), gratis | Museo explorable con música remezclada | Nota 4,9 en Epic Store; prensa: "no es un juego" | Pieza de autor para fans; casi sin mecánica |
| 1989 Vault (Google) | Taylor Swift | 2023 | Buscador de Google | Fans resuelven 33 M de puzles para revelar títulos | Hecho en menos de un día; Google se colapsó [verificado] | La meta colectiva con contador y recompensa real moviliza al fandom |
| Fortnite Festival | Varios (The Weeknd, Billie Eilish, Karol G, Gorillaz…) | 2023– | Fortnite | Juego de ritmo + concierto jugable por temporada | 236 artistas y más de un billón de notas en el primer año [verificado, Epic] | El juego de ritmo es un mercado ya ocupado; nosotros vamos por otro lado |
| Remix: The Finale | Eminem, Snoop Dogg, Ice Spice, Juice WRLD | 2024 | Fortnite | Concierto-evento en directo | 14,3 M concurrentes [no verificado, Fortnite.gg; Epic dice "más de 14 M"] | El rap y lo urbano son el género que más arrastra en estos formatos |
| Beat Saber packs | Imagine Dragons, Linkin Park, Billie Eilish, Kendrick Lamar… | 2019– | VR (Quest, PC, PS) | Juego de ritmo con paquetes por artista | 4 M copias y 40 M canciones de DLC vendidas [verificado, Oculus]; ~180 M $ [estimación] | Las discográficas pagan por "packs" por artista; formato replicable en pequeño |
| Sayonara Wild Hearts | Simogo / Daniel Olsén y Linnea Olsson | 2019 | Apple Arcade, Switch, PS4, PC, Xbox | "Álbum pop que se juega", 23 niveles = 23 temas | Premios (Apple Design Award, Unity Awards) [ventas sin datos] | El modelo más cercano a lo nuestro, pero como álbum completo y no como single |
| A Medias Verdades | Abhir & Recycled J | — | Instagram (Spark AR) | Asentir/negar con la cabeza ante mensajes que son la letra | 50.000+ partidas en el lanzamiento [dato interno] | Ya demostramos que una mecánica sencilla ligada a la letra funciona en lo urbano |

---

## 1. Los pioneros de la web (2007–2014)

### 1.1 Arcade Fire, "Neon Bible" (2007) y "Just a Reflektor" (2013)

**Qué era.** Ambos son de Vincent Morisset. En *Neon Bible* (beonlineb.com, anagrama del título) el ratón movía las manos y la cabeza flotante de Win Butler; si hacías clic en la cabeza salían letras. *Just a Reflektor* pedía conectar el móvil al ordenador: el teléfono hacía de foco de luz o espejo sobre un vídeo filmado.

**Interacción y canción.** En *Neon Bible* el gesto es decorativo. En *Reflektor* la idea de reflejo de la letra se convierte en mecánica (tu móvil refleja la escena), y ahí está la gracia.

**Qué funcionó.** Prensa y premios; asentaron la imagen de Arcade Fire como banda "de la web".

**Qué no.** Morisset ya lo decía en 2007: "los vídeos tradicionales se ven sobre todo en YouTube". La pieza interactiva convive con el vídeo y casi nunca lo sustituye. *Reflektor* exige dos dispositivos y un emparejado: muy poca gente llega a la experiencia completa. La interacción de 2007 hoy se ve rudimentaria.

**Lección.** Una mecánica que traduce una palabra clave de la letra (reflejo, espera, mentira) es más fuerte que una interacción genérica. Cada paso previo (emparejar, permitir sensores, instalar) es un embudo.

### 1.2 Arcade Fire, "The Wilderness Downtown" (2010)

**Qué era.** Vídeo interactivo para "We Used to Wait", dirigido por Chris Milk con Google Creative Lab, Aaron Koblin y B-Reel. Pedía la dirección de tu infancia y abría ventanas coreografiadas con imágenes de Google Maps y Street View de tu calle mientras sonaba la canción. Al final podías escribir una postal a tu yo de niño.

**Tecnología.** HTML5 (vídeo, audio, canvas), solo en Chrome. Era un escaparate de Chrome y HTML5.

**Resultado.** Grand Prix en Cannes Lions 2011, Grand Clio y Best of Show en SXSW Interactive 2011 [verificado]. No hemos encontrado cifras de visitas fiables [sin datos].

**Qué funcionó.** La **personalización emocional**: la canción habla de nostalgia y la pieza te enseña tu propia casa. Cada visionado es único y por eso se comparte ("mira lo que me ha salido a mí").

**Qué no.** Funcionaba solo en un navegador, muchas ventanas emergentes, mucha CPU, y dependía de APIs de terceros. Hoy no funciona como en 2010. El patrocinador (Google) era a la vez cliente y razón de ser: era tanto anuncio de Chrome como videoclip.

**Lección.** El mayor premio de la categoría lo ganó una pieza **corta, personal y ligada a la letra**. Para nosotros, un dato del jugador (su nombre, su ciudad, la hora local, su manera de jugar) puede alterar la puesta en escena y dar un final "tuyo". Y hay que diseñar para que la pieza siga viva años después: sin dependencias externas.

### 1.3 Rome, "3 Dreams of Black" (2011)

**Qué era.** Película interactiva de Chris Milk (con North Kingdom, Mirada y Google) para "Black", del disco *ROME* de Danger Mouse y Daniele Luppi, con Jack White y Norah Jones. Alterna tramos en 2D dibujado con tramos 3D en los que el usuario guía el vuelo con el ratón. D&AD la llama la primera película en WebGL. Google publicó el código.

**Qué funcionó.** La estructura **guiado/libre**: el director controla la narración y, en ciertos momentos, cede el control. Es muy parecida a nuestra alternancia entre planos y mecánicas.

**Qué no.** Requisitos de hardware altos para 2011. Hoy está apagada; Google la archiva como "experimento ya no activo".

**Lección.** Nuestro enfoque (el autor manda en la cámara y la interacción cambia la escena dentro de cada tramo) tiene precedente prestigioso. Y conviene **conservar una versión en vídeo** de cada ludoclip para cuando la tecnología del navegador cambie.

### 1.4 Ellie Goulding, "Lights" (2011)

**Qué era.** Vídeo 3D interactivo de HelloEnjoy, encargado por Interscope a través de Tool of North America. Three.js y WebGL, más de 12.000 líneas. Un paisaje infinito que evoluciona con la música; esferas de luz sincronizadas con los golpes; se puede mirar sin tocar o interactuar.

**Lección.** Es casi un antepasado técnico directo de Ludo. Sus autores destacaron dos ideas: **pedir poco al usuario y recompensarle mucho**, y **analizar los stems** para definir estructura y energía (lo que hacemos con `analysis.json`). También es el ejemplo más claro de **cómo se encarga**: discográfica → agencia de producción → estudio técnico.

### 1.5 Bob Dylan, "Like a Rolling Stone" (2013) y el modelo Interlude/Eko

**Qué era.** Primer videoclip oficial de la canción, 48 años después, hecho con la tecnología de Interlude (Yoni Bloch) y dirigido por Vania Heymann. Una tele con 16 canales (concurso, noticias, teletienda, rap con Danny Brown…) y en todos los personajes cantan la letra. El usuario hace zapping sin que la canción se corte. Salió en bobdylan.com junto a la caja recopilatoria.

**Resultado.** Interlude habló de más de 1 millón de visitas en 24 horas; Fox News, de más de 1,5 millones en 36 horas. El director habló de "un 96 % de engagement" sin explicar cómo se mide [no verificado]. Premios D&AD y Cannes (Titanium).

**Qué funcionó.** **Una sola mecánica, entendible en un segundo** (cambiar de canal) y fiel al tema (una canción sobre caer y dar vueltas, vista a través del ruido de la tele). Nada que aprender. La canción nunca se corta, así que la música sigue siendo lo principal.

**El modelo Interlude/Eko después.** Interlude levantó 15 M $ en 2014, abrió gratis su editor Treehouse, hizo vídeos como "Ink" de Coldplay (2014; más de 300 recorridos, de la agencia Blind) y en 2016 pasó a llamarse Eko. Después se orientó a contenidos de marca y comercio (empresa conjunta con Walmart en 2018). Es decir: **el vídeo musical interactivo de ramas fue un escaparate, no un negocio sostenible por sí solo**.

**Lección.** Nuestra herramienta (Ludo Studio) es como el Treehouse de Interlude: un editor propio que abarata producir. Pero el negocio estuvo en vender piezas a marcas y discográficas, no en el formato en sí. Y una mecánica "que se entiende sin tutorial" fue lo que viralizó.

### 1.6 Pharrell Williams, "24 Hours of Happy" (2013)

**Qué era.** El primer videoclip de 24 horas, de We Are From LA (producción de Iconoclast), en 24hoursofhappy.com. La canción se repetía unas 360 veces con 400 personas bailando por Los Ángeles a cada hora del día. Un reloj en pantalla dejaba saltar a cualquier minuto.

**Qué funcionó.** Interacción mínima (navegar el tiempo) y una idea que se cuenta en una frase. La prensa la recogió en todas partes y el vídeo corto derivado se convirtió en un fenómeno.

**Lección.** "El tiempo de la canción como espacio que se explora" es una mecánica legítima. Nosotros ya tenemos "saltar a cualquier frame" (`?from=`): podría ser una función pública (capítulos, compartir un momento exacto).

### 1.7 Google Creative Lab y Chrome Experiments

*JAM with Chrome* (2012) permitía tocar en banda con amigos desde el navegador (19 instrumentos, modo fácil). *Chrome Music Lab* (2016) es un conjunto educativo con Web Audio, con código abierto. Ninguno publicó cifras de uso [sin datos]. Tampoco hemos encontrado un proyecto web interactivo relevante de Daft Punk que se pueda documentar con fuentes.

**Lección.** Durante una década, el gran financiador de los videoclips web fue **una tecnológica que quería demostrar su navegador**. Esa fuente de dinero ya no existe en la misma forma. Hoy los equivalentes son las plataformas (Epic, Roblox, Snap, TikTok) que pagan o facilitan contenido musical para atraer usuarios.

---

## 2. Apps-álbum y piezas de autor (2011–2021)

### 2.1 Björk, *Biophilia* (2011)

**Qué era.** Primer "álbum-app": una app para iPad/iPhone en la que cada canción era una pequeña app-instrumento con contenido educativo (cristales, virus, ciclos lunares). Scott Snibbe fue uno de sus diseñadores. Hoy está en el MoMA.

**Resultado.** No se publicaron cifras de ventas [sin datos].

**Críticas.** The Harvard Crimson la llamó "un experimento fallido de transmedia" porque la interacción se queda en la superficie de la canción; Eye Magazine la vio "formalmente convencional"; Drowned in Sound temió que el disco se recordara más por la app que por las canciones. Además, solo funcionaba en iOS, y la propia Björk sugirió que los piratas ampliarían su disponibilidad.

**Lección.** Dos riesgos para nosotros: (1) **si la mecánica no ilumina la canción, el público general no entra**, solo los fans, y (2) **una plataforma cerrada** (iOS, app instalable) limita el alcance. El navegador es nuestra ventaja.

### 2.2 Radiohead, *PolyFauna* (2014) y *Kid A Mnesia Exhibition* (2021)

*PolyFauna*: app gratuita iOS/Android con Universal Everything, mundo generativo táctil a partir de "Bloom". Luego publicó stems nuevos de Thom Yorke. *Kid A Mnesia Exhibition*: museo explorable en Unreal (Namethemachine y Arbitrarily Good Productions, publicado por Epic, gratis en PC/Mac/PS5). Nota 4,9 en Epic Store; la prensa insistió en que "no es un juego, es una exposición".

**Lección.** Radiohead lo hace para ampliar el universo de fans que ya tiene. Para un artista con base fiel, **la exploración sin objetivos vale**. Para lanzar un single urbano a un público que no conoce al artista, no: hace falta reto, ritmo y final.

### 2.3 Massive Attack, *Fantom* (2016) y *Mezzanine* (2018)

App "reproductor sensorial" de Robert Del Naja: usa cámara, movimiento, ubicación, hora (y pulso, según algunas fuentes) para remezclar los stems. En 2016 publicaron así temas nuevos; en 2018 lo usaron para el 20.º aniversario de *Mezzanine*, con mezclas que se podían compartir.

**Lección.** "Tu versión de la canción" es muy atractiva y compartible. Pero la app instalable y los permisos de sensores frenan. En un ludoclip, **la forma de jugar ya es un sensor**: podemos generar una versión única (planos, colores, final) sin pedir permisos.

### 2.4 Gorillaz: VR 360 y apps AR (2017) y Fortnite Festival (2025)

Para *Humanz* (2017), "Saturnz Barz" salió también en vídeo 360/VR de Jamie Hewlett. NME informó de que batió el récord de estreno de un vídeo VR en YouTube (el récord anterior era de 1,3 millones de visitas en 48 horas) [verificado en NME]. La campaña incluía además una app AR de "fiesta de escucha" (con B-Reel y Deutsche Telekom). En 2025 Gorillaz fueron los "Icons" de la temporada 10 de Fortnite Festival.

**Lección.** El 360 funcionó porque **vivía en YouTube**, donde ya estaba el público; la app, no tanto (sin cifras). Una banda virtual encaja de forma natural en los mundos jugables. KIZAO (anime) también.

### 2.5 Childish Gambino, *Pharos AR* (2019)

App gratuita de MediaMonks con Unity y ARCore, multijugador entre Android e iOS, con mundo visual sacado de su show en cúpula de 2018. Era el único sitio para escuchar el inédito "Algorhythm". Unity habló de más de 50.000 descargas en App Store con nota 4,9 en junio de 2019 [no verificado].

**Lección.** **La exclusiva musical** (escuchar algo antes que nadie) es el mejor gancho para que alguien haga el esfuerzo. Aun así, 50.000 descargas son pocas para un artista de ese tamaño: la instalación es el cuello de botella. Nuestro filtro de A Medias Verdades tuvo un orden de magnitud similar con artistas mucho más pequeños, porque no había que instalar nada.

### 2.6 Kanye West, *Only One* (anunciado en 2016)

Juego sobre la canción "Only One" y la madre del artista (ella sube al cielo a lomos de un caballo alado), de Encyclopedia Pictura. Tráiler en el E3 de 2016. No hemos encontrado noticias de su lanzamiento.

**Lección.** Los juegos de artista largos y ambiciosos se quedan a menudo en anuncio. Una pieza de 3–4 minutos, atada a un single, es producible y se puede lanzar en fecha.

---

## 3. La era de las plataformas: Fortnite, Roblox, VR (2019–2026)

### 3.1 Travis Scott, *Astronomical* (Fortnite, abril de 2020)

**Qué era.** Concierto-viaje de unos 9 minutos dentro de Fortnite, en cinco pases. Un Travis gigante, y cada canción cambiaba el mundo y la física: nadar bajo el agua, volar por el espacio, ser lanzado por el aire. Estrenó un tema con Kid Cudi ("The Scotts").

**Resultado.** 12,3 millones de jugadores simultáneos en el primer pase y 27,7 millones de únicos, que asistieron 45,8 millones de veces [verificado, Epic]. Forbes estimó que el artista ganó unos 20 M $ con actuación y merch, frente a 1,7 M $ por un concierto de su gira [no verificado; Epic no lo confirmó].

**Qué funcionó.** Formato **corto**, **un mundo y una regla física por canción**, espectáculo de cámara y escala que no cabe en un concierto real, horario de evento con cuenta atrás, y objetos digitales para comprar.

**Qué no.** Era más "espectáculo en el que te mueves" que juego: la interacción del jugador apenas importaba. Y depende de una plataforma ajena que se queda la relación con el público.

**Lección.** Es el mejor argumento comercial que existe para nuestro formato: **la estructura de Astronomical es la de un ludoclip** (canción = reloj, cada tramo cambia reglas, puesta en escena de director). La diferencia: nosotros lo hacemos **en un enlace, sin Fortnite**, propiedad del artista, y con mecánicas que sí importan.

### 3.2 Lil Nas X en Roblox (noviembre de 2020)

Concierto en Roblox con minijuegos y búsqueda de objetos alrededor, para el lanzamiento de "Holiday". 33 millones de visitas en los pases [verificado, Roblox], luego 36 millones. Ojo: **son visitas, no personas**. Un directivo de Roblox habló de ventas de merch "de siete cifras" [no verificado]; los ingresos por objetos ligados al concierto fueron al artista y a la discográfica.

**Lección.** El público de Roblox es muy joven. Y cuidado al leer cifras: en nuestros informes debemos separar **visitas**, **jugadores únicos** y **partidas completas**.

### 3.3 Ariana Grande, *Rift Tour* (Fortnite, agosto de 2021)

Mismo formato que Astronomical, en cinco pases, con skin de pago. Epic solo habló de "millones de fans" [sin cifra oficial]. TechRadar dijo que no estuvo a la altura: Ariana desaparecía siete minutos y seis canciones después de entrar.

**Lección.** **La novedad se gasta**: la segunda gran pieza del mismo formato ya no genera la misma conversación. Cada ludoclip necesita una idea de juego propia, no una plantilla.

### 3.4 Fortnite Festival y los conciertos-evento (2023–2026)

Fortnite Festival es un juego de ritmo tipo Guitar Hero con "Jam Tracks" de pago y un artista "Icon" por temporada: The Weeknd, Billie Eilish, Karol G (con un concierto jugable en cinco partes hecho por Magnopus), Hatsune Miku, Sabrina Carpenter, Bruno Mars, Gorillaz, Lil Tecca… En su primer año, Epic contó 236 artistas y más de un billón de notas tocadas. El concierto "Remix: The Finale" (noviembre de 2024: Eminem, Snoop Dogg, Ice Spice y homenaje a Juice WRLD) llegó a unos 14,3 millones de jugadores simultáneos según Fortnite.gg; Epic dijo "más de 14 millones".

**Lección.** (1) El **juego de ritmo con catálogo** ya tiene dueño (Epic, Beat Saber). No competimos ahí, y el TFG ya lo dice: el ludoclip no es un juego de ritmo. (2) **Lo urbano (rap, reguetón, trap) es lo que más público arrastra** en estos formatos, lo que encaja con nuestro foco. (3) Karol G demuestra que hay apetito latino.

### 3.5 *Beat Saber*: los "packs" de artista como distribución

Juego de ritmo VR de Beat Games (Meta). Packs de pago por artista o sello: Imagine Dragons, Linkin Park, Billie Eilish, Interscope (Kendrick Lamar, Maroon 5…), unos 15 $ por pack o 2 $ por canción. Oculus anunció 4 millones de copias y 40 millones de canciones de DLC vendidas; Road to VR estimó unos 180 M $ de ingresos [estimación].

**Lección.** Demuestra que las discográficas **licencian canciones para experiencias jugables por artista** y que se puede cobrar por canción. Un catálogo de ludoclips por artista o por sello ("pack de 3 ludoclips") es un formato vendible.

### 3.6 *Sayonara Wild Hearts* (Simogo / Annapurna, 2019) — breve

Se presenta como "un álbum pop que se juega": 23 niveles cortos, cada uno con su tema. Salió a la vez en Apple Arcade, Switch y PS4, y ganó, entre otros, un Apple Design Award. No hay cifras de ventas públicas. Otra investigación del equipo la analiza a fondo.

**Lección para el negocio.** Es lo más parecido a un ludoclip en lo artístico, pero es un **producto de juego** (lo financia un editor y se vende en tiendas), no un **encargo de lanzamiento musical**. Su banda sonora vive también en Spotify y Apple Music: se escucha como disco. Nosotros vamos por el lado del encargo, con opción de pieza propia.

---

## 4. Social, AR y la era TikTok

### 4.1 Filtros y efectos AR para lanzamientos

- **Snapchat**: en 2021 añadió el catálogo de Sony Music a Sounds y estrenó "Sound Lenses" (efectos con música). En 2024 un efecto de Billie Eilish adelantó "L'Amour De Ma Vie" e invitaba a grabar reacciones. Un directivo de Geffen contó que un efecto lanzado por un artista llegó a lo más alto de Shazam en pocos días [anecdótico, sin cifras].
- **TikTok**: efectos de marca y música; el caso de Epic Records con 21 Savage (*american dream*) preguntaba "¿eres inmigrante?" y respondía con un adelanto del disco. Sin cifras públicas.
- **A Medias Verdades** (nuestro): 50.000+ partidas con una mecánica de asentir o negar ligada a la letra. Para el tamaño de los artistas, es un resultado muy bueno.

**Lección.** El efecto AR es **la pieza de menor fricción** (vive dentro de la app que el fan ya usa) y su salida natural es un vídeo publicado. Por eso se difunde. Su límite: es corto, pequeño y el creador depende de la plataforma, que a veces cierra (Meta cerró Spark AR para terceros en enero de 2025, dato de conocimiento general que conviene comprobar antes de citarlo fuera).

### 4.2 Taylor Swift × Google, "1989 Vault" (septiembre de 2023)

Buscando "Taylor Swift" en Google aparecía una cámara acorazada; había que resolver 89 tipos de puzle, y la meta colectiva era **33 millones de puzles resueltos** para revelar los títulos de las canciones inéditas. Se consiguió en menos de un día, y el sistema se cayó por el tráfico [verificado].

**Lección.** **Meta colectiva + contador público + recompensa real (información nueva)**. Esto podemos hacerlo: un contador global de partidas que desbloquee algo (un tramo extra, un título, una fecha).

### 4.3 Charli XCX, *brat* (2024): el generador como meme

La portada verde con tipografía básica se convirtió en meme y aparecieron decenas de "brat generators" (la mayoría hechos por terceros). Es un ejemplo de **herramienta de creación compartible**: escribes tu frase y sale una imagen "oficial" que publicas.

**Lección.** Lo más compartido no es la experiencia, sino **la imagen que te llevas de ella**. Cada ludoclip debería producir un artefacto compartible y con la estética de la pieza.

### 4.4 Spotify Wrapped como patrón de difusión

No es un videoclip, pero es el mayor caso de "experiencia personal → historia compartible" de la música: en 2024, según medios, 250 millones de usuarios en 65 horas y unos 575 millones de veces compartido [no verificado]; Spotify habló de más de 500 millones en 2025. El formato son pantallas verticales, una cifra por pantalla y una tarjeta final pensada para Stories.

**Lección.** Nuestra pantalla final de ludoclip debería copiar ese patrón: **resumen vertical, personal, con 1–3 datos y botón de compartir** (y una versión en vídeo corto con la canción).

### 4.5 Webs WebGL de lanzamiento (Awwwards y Codrops)

- **Önnu Jónu Son** (2024): web audiovisual de álbum con línea de tiempo de 11 canciones que se publicaban una a una; ganó Site of the Month en Awwwards.
- **Track** (Little Workshop): experiencia musical WebGL/WebVR, Site of the Day.
- **LXSTNGHT / F/MEMORY** (Filip Zrnzevic, Codrops, agosto de 2026): tres piezas three.js para sus propios discos, entre ellas un Space Invaders 3D con jukebox y siete mundos que se recorren en vuelo. Dejó lecciones de rendimiento: limitar píxeles en vez de fiarse del devicePixelRatio, evitar blend modes CSS sobre el canvas y fusionar geometría (las llamadas de dibujo bajaron de 1.421 a 25). Analiza la música **offline** y coreografía en lugar de reaccionar en vivo, igual que nosotros.

**Lección.** Hay una escena activa de webs musicales en WebGL, pero casi todas son **escaparates del álbum** (navegar canciones y visuales) y no juegos. El hueco "videoclip jugable con dirección de cámara" sigue poco ocupado. Los premios de Awwwards/FWA son un canal de prestigio barato para nosotros.

---

## 5. Lo que dice la academia

- **Michelle Forelle**, "The Wilderness Online: How Interactivity Is Changing Music Videos on the Internet" (*AoIR Selected Papers of Internet Research*, 2015). Trata el videoclip interactivo como nuevo campo de estudio y repasa su historia y sus variantes.
- **Tesis del Trinity College Dublin (2015)**: propone una definición de videoclip interactivo y concluye que la mayoría **no son interactivos en sentido pleno** según la definición de Heeter: el usuario apenas cambia algo.
- **Palomar y Sardá (Universidad Rey Juan Carlos)**: el formato como adaptación del videoclip al medio interactivo online.
- **Barboza (2015)**, sobre los vídeos interactivos de Arcade Fire, y un estudio de la UNESP con semiótica sobre tres piezas de Chris Milk.
- **Hypebot (2012)**, guía práctica que clasifica los tipos y concluye que no hay un "mejor" tipo.
- **"Devising the ludoclip"** (TFG del fundador de Beast Arts): no está indexado públicamente. Si lo publicamos (repositorio universitario, PDF en beastarts.tv, DOI en Zenodo), sería la única referencia académica que defiende **un formato con mecánicas que importan**. Eso responde justo a la crítica principal de la literatura: que "interactivo" casi siempre significa poco.

---

## Qué funciona / qué no

### Funciona (con pruebas)

1. **Una mecánica que se entiende en un segundo y sale de la letra.** Dylan (zapping), A Medias Verdades (asentir/negar), Wilderness Downtown (tu casa). Las piezas que más se difundieron tenían una idea que se explica en una frase.
2. **Duración corta.** Astronomical duraba unos 9 minutos en total; el clip de Dylan, lo que dura la canción. Nuestros 3–4 minutos están en la zona buena.
3. **Cada tramo de la canción cambia las reglas del mundo.** Astronomical (agua, espacio, vuelo), 3 Dreams of Black (2D/3D), Sayonara Wild Hearts. Es exactamente la definición de ludoclip.
4. **Personalización y final propio.** Wilderness Downtown, Fantom, Ink (300+ recorridos), Wrapped. Lo que es "mío" se comparte.
5. **Exclusiva o recompensa real.** Pharos (tema inédito), 1989 Vault (títulos), Astronomical (estreno con Kid Cudi). Es la razón para hacer el esfuerzo.
6. **Ir donde ya está la gente.** El 360 de Gorillaz en YouTube, los filtros AR, Fortnite. Menos fricción = más público. Un enlace que abre al instante en el navegador del móvil es lo más parecido que tenemos.
7. **Momento de evento.** Cuenta atrás, horario, meta colectiva (Fortnite, 1989 Vault).
8. **Lo urbano arrastra.** Travis Scott, Lil Nas X, Eminem/Snoop, Karol G, Juice WRLD: los récords de audiencia en experiencias jugables son casi todos de rap, trap o reguetón.

### No funciona (con pruebas)

1. **Instalar una app.** Biophilia, PolyFauna, Fantom, Pharos: buena prensa, audiencias pequeñas o sin publicar. Pharos, de un artista enorme: unas 50.000 descargas.
2. **Plataforma cerrada o navegador concreto.** Biophilia (solo iOS), Wilderness Downtown (solo Chrome).
3. **Muchos pasos antes de empezar.** Reflektor (emparejar móvil y PC), permisos de sensores, pantallas de carga largas.
4. **Interacción decorativa.** Crítica a Biophilia y a casi todo el género (tesis del TCD): si lo que haces no cambia nada, la gente lo nota y vuelve a YouTube.
5. **Repetir la fórmula.** Rift Tour frente a Astronomical: menos sorpresa y críticas por breve.
6. **Piezas que dependen de APIs o tecnologías de terceros.** 3 Dreams of Black y Wilderness Downtown ya no se ven como se hicieron. Spark AR cerró.
7. **Proyectos largos sin fecha.** El juego de Kanye West.
8. **Cifras infladas o ambiguas.** "Visitas" frente a "personas", "engagement" sin definir. La prensa y los clientes acaban desconfiando.

---

## Distribución y negocio

### Cómo se encargan estas piezas

- **Cadena típica**: discográfica (equipo digital o de marketing del artista) → agencia o productora (Tool of North America, Iconoclast, B-Reel, MediaMonks) → estudio técnico (HelloEnjoy, North Kingdom, Universal Everything). Lights (Interscope → Tool → HelloEnjoy) es el ejemplo documentado.
- **Patrocinadores tecnológicos**: Google financió Wilderness Downtown, 3 Dreams of Black y Pharos para mostrar Chrome, WebGL o ARCore; Unity apoyó Pharos; Epic financia y publica Kid A Mnesia y los conciertos. Hoy, las plataformas que pagan por contenido musical son Epic, Roblox, Snap y TikTok.
- **Equipo del artista**: Gorillaz, Childish Gambino y Radiohead tienen directores creativos propios que encargan directamente.

### Presupuestos (lo que es público)

No hemos encontrado presupuestos publicados de un videoclip interactivo WebGL [sin datos]. Referencias indirectas:

- Videoclip convencional de discográfica: **30.000–250.000 $** según una guía de 2026 (Revid) [no verificado, fuente comercial].
- Fortnite: unos 20 M $ de ingresos para Travis Scott, sin datos de coste de producción [no verificado].
- Beat Saber: 2 $ por canción y unos 15 $ por pack al usuario.

**Propuesta para nosotros**: presentarnos como **"del precio de un videoclip"**, porque Ludo Studio abarata producir. Un rango de referencia: **un ludoclip estándar en el tramo bajo-medio de un videoclip de discográfica**, y un **filtro AR o una pieza corta** como entrada barata. Hay que validar con nuestros costes reales de TENTACIÓN y KIZAO antes de poner cifras en una propuesta.

### Cuándo lanzar (playbook)

| Momento | Qué hacer | Precedente |
|---|---|---|
| **Pre-lanzamiento (2–4 semanas antes)** | Teaser jugable de 30–60 s o filtro AR con un fragmento; meta colectiva ("X partidas desbloquean la fecha o el título") | 1989 Vault, Pharos, Billie Eilish en Snapchat |
| **Día del lanzamiento** | El ludoclip completo en un enlace en la bio del artista, a la vez que el vídeo de YouTube; captura vertical lista para Stories y TikTok | Dylan (junto a la caja), Wilderness Downtown |
| **Semanas 1–4** | Retos (mejor puntuación, final secreto), vídeos de reacción de creadores, versión "director's cut" en YouTube | Ink, Fortnite Festival |
| **Gira** | Pieza o tramo nuevo con imágenes del show; QR en pantallas del concierto; versión de instalación en el recinto | Pharos (nace del show), Alicia Keys en Snapchat |
| **Aniversario o reedición** | Ludoclip de un clásico del artista | Mezzanine (20.º aniversario), Dylan (48 años después) |

### Mecánicas de difusión

1. **Tarjeta final vertical** con estética de la pieza, 1–3 datos personales (tu puntuación, tu final, tu "tipo" de jugador) y la canción. Patrón Wrapped.
2. **Clip de 10–15 s autogenerado** de tu partida con el audio oficial, listo para TikTok o Reels. Así la experiencia se convierte en un contenido que suma escuchas en la propia plataforma (la métrica que le importa a la discográfica).
3. **Finales o variantes** que piden repetir y comparar ("¿a ti qué te salió?"). Ink, Wilderness Downtown.
4. **Enlace a un momento exacto** (`?from=`) para compartir "mira este segundo".
5. **Contador colectivo** y recompensa real.
6. **Página compartible con buena vista previa** (ya la tenemos: `/x/<slug>/` con OG). Asegurar que la imagen OG es la mejor captura.
7. **Botón "Escuchar en Spotify / Apple Music"** al terminar: es el puente hacia la métrica comercial.

### Métricas que importan (y cómo contarlas)

- **Partidas iniciadas** y **jugadores únicos** (separadas, a diferencia de Roblox).
- **Tasa de finalización** (llegar al final de la canción). Es nuestra mejor métrica frente al vídeo: en un ludoclip, terminar es escuchar el tema entero.
- **Tiempo medio** y **rejugadas por jugador**.
- **Compartidos** (tarjetas, clips, enlaces) y **usos del audio** en TikTok/Reels.
- **Clics a streaming** y, si la discográfica lo comparte, **subida de escuchas** en los días del lanzamiento.
- **Cobertura de prensa y premios** (Awwwards, FWA, Cannes, D&AD, Ciclope, Premios MIN).
- **Rendimiento**: % de sesiones en móvil que llegan a 30 fps y tiempo hasta el primer frame jugable (cada segundo de carga pierde jugadores).

### Cómo puede vender un estudio pequeño

1. **Una frase**: "Tu single como un Astronomical, en un enlace, sin Fortnite, y es tuyo". Lleva cifras de Travis Scott y A Medias Verdades.
2. **Demo jugable en el móvil del cliente** en la reunión. Es nuestra gran ventaja frente a Fortnite o una app.
3. **Tres niveles de oferta**: (a) filtro o pieza corta de 30–60 s para el pre-lanzamiento; (b) ludoclip completo para el día de salida; (c) campaña (teaser + ludoclip + tarjetas y clips + informe de métricas).
4. **Plazos cerrados** ligados a la fecha de lanzamiento (el gran punto débil del sector, cf. Kanye West).
5. **Informe de resultados honesto** con las métricas de arriba, bien definidas.
6. **Socios**: agencias digitales de discográficas en España (Sony, Universal, Warner), sellos urbanos independientes y equipos creativos de artistas que ya cuidan la estética (C. Tangana es el modelo). En festivales: pantallas y QR.
7. **Prestigio barato**: presentar a Awwwards/FWA, publicar el TFG y un making-of técnico en Codrops o Medium.

---

## Oportunidades para Beast Arts

Ordenadas por prioridad (impacto/esfuerzo).

1. **Pantalla final compartible (Alta, esfuerzo bajo-medio).** Tarjeta vertical 9:16 con estética de la pieza, 1–3 datos de la partida, la canción y un botón de compartir (Web Share API en móvil) + "Escuchar en…". Es el patrón Wrapped/brat aplicado a TENTACIÓN y KIZAO. Se puede montar en el motor como elemento de HUD reutilizable.
2. **Clip de partida exportable (Alta, esfuerzo medio-alto).** Grabar los últimos 10–15 s del canvas con el audio (MediaRecorder) para publicar en TikTok/Reels. Es lo que convierte cada partida en promoción del single. Probar primero en escritorio y Android; iOS tiene limitaciones.
3. **Variantes y finales según la forma de jugar (Alta, esfuerzo medio).** Dos o tres finales o "looks" que dependan del rendimiento o de elecciones, para que la gente compare. Ludo Studio ya tiene cues y reglas que lo permiten.
4. **Kit de venta (Alta, esfuerzo bajo).** One-pager y deck con: definición del ludoclip, comparativa con Astronomical/Dylan/Wilderness, nuestras cifras, los tres niveles de oferta y el playbook de lanzamiento de este documento. Demo en móvil siempre lista.
5. **Medición seria (Alta, esfuerzo bajo).** Contar partidas, únicos, % de finalización, tiempo, rejugadas y compartidos, sin datos personales (analítica respetuosa con la privacidad). Sin esto no podemos repetir el argumento de A Medias Verdades con números.
6. **Teaser jugable de 30–60 s por ludoclip (Media, esfuerzo bajo).** Recorte de un tramo del ludoclip para pre-lanzamiento, con contador colectivo opcional ("a X partidas se desbloquea…").
7. **Publicar el TFG y un making-of (Media, esfuerzo bajo).** Da autoridad ("inventores del ludoclip") y nos pone en la conversación académica, que hoy critica la falta de interactividad real.
8. **Versión en vídeo de cada ludoclip (Media, esfuerzo bajo).** Una partida "de director" grabada para YouTube: alcance donde ya está el público (lección Gorillaz) y conservación a largo plazo (lección 3 Dreams of Black).
9. **Presentar a premios (Media, esfuerzo bajo).** Awwwards/FWA para la web, Ciclope y festivales de videoclip para la pieza, y Cannes/D&AD si hay campaña con discográfica.
10. **Ludoclip con dato personal (Baja-Media, esfuerzo medio).** Algo al estilo Wilderness Downtown, pero sin APIs externas: tu nombre en un cartel, la hora local cambia el cielo, tu ciudad en un rótulo. Pequeños toques que hacen "mío" el clip.
11. **Explorar plataformas como segunda ventana (Baja, esfuerzo alto).** Una versión para Fortnite (UEFN) o Roblox solo si un cliente lo pide; nuestro valor es el enlace propio.

**Qué no hacer**, según la evidencia: apps instalables, juego de ritmo de catálogo (ya es de Epic y Beat Saber), piezas que solo funcionen en un navegador o con permisos de sensores para empezar, e interacción decorativa que no cambie la escena.

---

## Fuentes

**Arcade Fire / Chris Milk / Google**
- MIT Docubase, The Wilderness Downtown: https://docubase.mit.edu/project/the-wilderness-downtown
- Chrome Blog (2010): https://chrome.googleblog.com/2010/08/arcade-fire-html5-and-chrome.html
- Google Experiments: https://experiments.withgoogle.com/the-wilderness-downtown
- Phys.org, SXSW 2011: https://phys.org/news/2011-03-google-chrome-scores-sxsw-interactive.html
- D&AD: https://www.dandad.org/annual/2020/entry/professional/18327
- MIT Docubase, Just a Reflektor: https://docubase.mit.edu/project/just-a-reflektor/
- The Fader, Neon Bible: https://www.thefader.com/2007/10/08/make-your-own-video-arcade-fire-neon-bible
- NZ Herald, vídeos web interactivos: https://nzherald.co.nz/technology/interactive-web-videos-clicking-with-bands/TEKK5NT5DZUIAKOGLII6MEWS5A
- Google Developers, 3 Dreams of Black: https://developers.googleblog.com/2011/05/dreams-in-3d-webgl-experience-for.html
- D&AD, 3 Dreams of Black: https://www.dandad.org/work/d-ad-awards-archive/3-dreams-of-black
- Creative Bloq, ROME: https://www.creativebloq.com/javascript/rome-project-showcases-webgl-5117006
- Aaron Koblin: https://www.aaronkoblin.com/project/rome-3-dreams-of-black/
- Creative Bloq, Lights (Ellie Goulding): https://www.creativebloq.com/3d/behind-scenes-lights-latest-webgl-sensation-11116660
- JAM with Chrome: https://blog.google/products-and-platforms/products/chrome/jam-with-chrome-play-music-live-with/
- Chrome Music Lab: https://developers.googleblog.com/introducing-chrome-music-lab/

**Interlude / Eko**
- Rolling Stone, Dylan: https://www.rollingstone.com/music/news/bob-dylan-goes-interactive-in-like-a-rolling-stone-clip-20131119
- Fox News (cifras 36 h y 96 %): https://www.foxnews.com/entertainment/like-a-rolling-stone-bob-dylan-was-on-board-for-interactive-viral-video-director-says
- Quartz: https://qz.com/149197/the-israeli-start-up-behind-bob-dylan-great-new-interactive-video
- Cannes Lions: https://lovethework.com/work-awards/entries/bob-dylan-like-a-rolling-stone-140395
- Wikipedia, Eko: https://en.wikipedia.org/wiki/Eko_(media_production_company)
- Rolling Stone, Coldplay Ink: https://www.rollingstone.com/music/music-news/choose-your-own-coldplay-adventure-with-ink-video-50052/
- Pharrell, 24 Hours of Happy: https://www.rollingstone.com/music/news/pharrell-williams-creates-first-24-hour-music-video-20131121 · https://stereogum.com/1576102/pharrell-happy-24-hour-music-video/news

**Apps-álbum y piezas de autor**
- Wikipedia, Biophilia: https://en.wikipedia.org/wiki/Biophilia_(album)
- Harvard Crimson: https://thecrimson.com/article/2011/10/24/bjork-iphone-app
- Eye Magazine: https://www.eyemagazine.com/review/article/bjrks-slow-drip-app
- Scott Snibbe (PDF): https://www.snibbe.com/s/ScottSnibbetalksBjorksBiophiliaappsandinteractivemusic_Technology_.pdf
- PolyFauna, Engadget: https://www.engadget.com/2014/02/12/radiohead-release-free-experimental-ios-app-called-polyfauna/
- Kid A Mnesia, Unreal Engine: https://www.unrealengine.com/spotlights/creating-kid-a-mnesia-an-exclusive-look-at-radiohead-s-new-virtual-exhibit
- Kid A Mnesia, Epic Store: https://store.epicgames.com/p/kid-a-mnesia-exhibition
- Massive Attack Fantom, Vice: https://www.vice.com/en/article/massive-attacks-new-app-generates-unique-remixes-based-on-your-environment/
- Mezzanine app, The Quietus: https://thequietus.com/articles/25785-massive-attack-mezzanine-remix-app
- Gorillaz, NME (récord VR): https://www.nme.com/news/music/gorillaz-break-record-saturnz-barz-vr-video-2030640
- Gorillaz, Dazed (app AR): https://www.dazeddigital.com/music/article/35573/1/gorillaz-launch-their-own-augmented-reality-app
- Pharos AR, Google: https://blog.google/products/google-ar-vr/new-childish-gambino-app-pharos-ar/
- Pharos AR, Fast Company: https://fastcompany.com/90363068/how-and-why-childish-gambino-made-an-augmented-reality-app
- Kanye West, Only One: https://www.gamespot.com/articles/kanye-west-reveals-his-video-game-with-first-trail/1100-6434732/

**Plataformas**
- Travis Scott, PC Gamer: https://www.pcgamer.com/travis-scotts-fortnite-show-had-a-record-breaking-number-of-players
- Travis Scott, 27,7 M: https://www.videogamer.com/news/fortnite-recorded-over-27-million-unique-players-for-travis-scotts-concert
- Travis Scott, 20 M $ (NME sobre Forbes): https://www.nme.com/news/gaming-news/travis-scott-earned-20million-fortnite-concert-event-2829792
- Lil Nas X, PC Gamer: https://www.pcgamer.com/lil-nas-xs-roblox-concert-has-been-viewed-33-million-times
- Roblox, IQ Magazine (merch): https://www.iq-mag.net/2021/01/roblox-concert-market-going-get-lot-bigger/
- Rift Tour, Wikipedia: https://en.wikipedia.org/wiki/Rift_Tour
- Rift Tour, TechRadar: https://techradar.com/news/ariana-grandes-fortnite-concert-didnt-live-up-to-the-hype
- Fortnite Festival año uno: https://www.digitalmusicnews.com/2024/12/11/fortnite-festival-year-one-recap/
- Karol G, Variety: https://variety.com/2024/gaming/news/karol-g-fortnite-concert-festival-manana-sera-bonito-1236115883
- Gorillaz Icons: https://www.musicbusinessworldwide.com/gorillaz-named-as-fortnite-festival-season-10-icons/
- Remix: The Finale: https://musicbusinessworldwide.com/fortnites-remix-the-finale-concert-draws-over-14m-players-breaking-records
- Beat Saber, Road to VR: https://roadtovr.com/beat-saber-4-million-units-milestone-revenue/
- Sayonara Wild Hearts: https://www.simogo.com/sayonara-wild-hearts/ · https://en.wikipedia.org/wiki/Sayonara_Wild_Hearts

**Social y web**
- Snap, Sony Music y Sound Lenses: https://newsroom.snap.com/sounds-sony
- Billie Eilish en Snapchat: https://www.digitalmusicnews.com/2024/04/26/billie-eilish-snapchat-new-music-2024/
- VentureBeat, lenses de Snap y música: https://venturebeat.com/business/snap-lenses-that-help-musicians-go-viral-have-the-music-industry-swooning
- Adweek, 21 Savage TikTok: https://www.adweek.com/brand-marketing/epic-records-21-savage-immigrants-tiktok-filter/
- 1989 Vault, NBC: https://www.nbcnews.com/pop-culture/pop-culture-news/taylor-swift-partners-google-vault-song-reveal-seems-s-glitch-rcna105915
- 1989 Vault, ITV: https://itv.com/news/2023-09-20/how-nifty-swifties-cracked-33-million-puzzles-to-unveil-new-taylor-swift-songs
- Brat generators: https://programminginsider.com/how-brat-generators-turned-charli-xcxs-album-art-into-an-internet-wide-diy-aesthetic/
- Spotify Wrapped 2024 (secundaria): https://www.wdef.com/?p=2271401
- Spotify newsroom: https://newsroom.spotify.com/tag/2024-wrapped/
- Awwwards, Önnu Jónu Son: https://www.awwwards.com/anna-jonu-son-wins-site-of-the-month-september.html
- Little Workshop, Track: https://littleworkshop.fr/projects/track/
- Codrops, LXSTNGHT / F/MEMORY (2026): https://tympanus.net/codrops/2026/08/22/sixty-frames-for-the-record-a-three-js-game-seven-fly-throughs-and-a-wall-of-crts/
- Guía de presupuestos de videoclip (Revid): https://www.revid.ai/blog/how-much-does-a-music-video-cost

**Academia**
- Forelle (2015), SPIR: https://spir.aoir.org/ojs/index.php/spir/article/view/9066
- Tesis TCD (2015): https://publications.scss.tcd.ie/theses/diss/2015/TCD-SCSS-DISSERTATION-2015-038.pdf
- Palomar y Sardá: https://core.ac.uk/download/229023973.pdf
- Hypebot (2012): https://www.hypebot.com/hypebot/2012/12/a-quick-guide-to-music-video-interactivity.html
- "Devising the ludoclip": no encontrado en fuentes públicas; referencia interna en `about.html` y `docs/ENGINE.md`.
