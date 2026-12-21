# Benchmark de juegos musicales para ludoclips

Investigación de juegos cercanos a lo que hacemos: piezas cortas en las que una canción manda y el jugador interviene con muy poco input. El objetivo no es copiar juegos de ritmo "de notas", sino entender qué trucos de diseño, cámara y estructura podemos llevar a un ludoclip (3–4 min, una canción, dos botones, lenguaje de videoclip) y cómo se expresarían en **Ludo** y **Ludo Studio**.

Ver también: `docs/research/herramientas.md` (inventario de herramientas; no se repite aquí) · `docs/motor/00-indice.md`.

**Cómo leer este documento**

- Cada juego tiene una ficha: qué es, cómo manda la música, estructura, cámara y lenguaje visual, accesibilidad, duración y rejugabilidad, y **qué nos llevamos**, con la función de Ludo que lo haría posible o la etiqueta **«necesita función nueva»**.
- Lo que no he podido comprobar en una fuente está marcado como **[sin verificar]**. El resto viene de las fuentes listadas al final (entrevistas, charlas de GDC, Wikipedia, reseñas).
- Vocabulario: *on-rails* = el personaje avanza solo por un recorrido fijo y el jugador solo se desvía o reacciona; *cuantizar* = encajar un sonido o una acción en la rejilla del beat más cercano; *ventana de tiempo* = margen antes/después del beat en el que una pulsación cuenta como buena; *QTE* = "quick time event", pulsar el botón que aparece en pantalla en el momento justo.

---

## 1. Tabla comparativa

| Juego | Año | Plataforma | Mecánica núcleo | Cómo usa la música | Lo que nos llevamos |
| --- | --- | --- | --- | --- | --- |
| Sayonara Wild Hearts | 2019 | Switch, PS4, Apple Arcade, PC, Xbox (después PS5, Switch 2) | On-rails a toda velocidad: mover + 1 botón contextual | Un nivel = una canción; sigue "el flujo" del tema, no nota a nota | Álbum pop jugable, cambio de género por canción, saltar tras fallar, vehículos |
| Rez / Rez Infinite | 2001 / 2016 | DC, PS2 → PS4/PSVR, PC, Quest, PS5 | Rail shooter: marcar hasta 8 objetivos y soltar | Los disparos se cuantizan al beat y añaden capas a la música | El input del jugador suena *dentro* de la canción |
| Thumper | 2016 | PC, PS4, VR, Switch, Xbox, móvil | 1 botón + 1 stick sobre un raíl a gran velocidad | Cada golpe/curva cae en el beat; compás distinto por nivel | Sensación de velocidad, curvas "apoyándose", feedback brutal |
| Hi-Fi Rush | 2023 | Xbox, PC, PS5 | Beat'em up de acción | Todo el mundo (escenario, enemigos, andar) se mueve al beat; los ataques se sincronizan solos | El mundo baila; premiar el beat, no castigar fallos |
| Beat Saber | 2018/2019 | VR | Cortar bloques en una dirección con dos sables | Bloques colocados a mano en el beat | Legibilidad: color = mano, flecha = dirección; modo "No Fail" |
| Just Shapes & Beats | 2018 | PC, Switch, PS4, Xbox | Esquivar formas que aparecen en el beat | Los peligros nacen y se mueven con la música | Esquivar como "baile"; rebobinar a checkpoint |
| Tetris Effect | 2018 | PS4/VR, PC, Quest, Xbox, Switch, PS5 | Tetris | Música reactiva hecha en buena parte con los propios sonidos del juego | Viaje por escenas que cambian de mundo y género |
| Lumines | 2004 | PSP y otras | Puzle de bloques 2×2 | Una línea barre el tablero al tempo; cada "skin" cambia música y visual | Un elemento que marca el tempo de forma visible |
| Audiosurf | 2008 | PC | Conducir y recoger bloques por carriles | El circuito se genera analizando tu canción | Geometría que dibuja la canción (subidas = intensidad) |
| Pistol Whip | 2019 | VR | Rail shooter: disparar y esquivar | Acción sincronizada; cada canción es una "película" | Escena = póster de película; ayuda al apuntado |
| Metal: Hellsinger | 2022 | PC, PS5, Xbox | FPS: disparar en el beat | El medidor "Fury" añade instrumentos; la voz entra arriba | Recompensa = la canción se completa |
| Crypt of the NecroDancer | 2015 | PC, consolas, móvil | Roguelike: moverse solo en el beat | Tempo más rápido en zonas profundas; el nivel dura lo que la canción | El fallo cuesta multiplicador, no la vida; modo "sin beat" |
| Rhythm Heaven | 2006– | GBA, DS, Wii, 3DS, Switch | Minijuegos de 1–2 min | Las señales son sobre todo **sonoras** | Enseñar por el oído; remix final; saltar tras 3 fallos |
| Patapon | 2007 | PSP, PS4, Switch/PS5/PC | Dar órdenes con secuencias de tambor | Llamada y respuesta; "Fever" cambia la música | Llamada-respuesta como vocabulario de dos botones |
| Unbeatable | 2025 | PC, PS5, Xbox | Ritmo en dos carriles + aventura | Canciones pop-punk / J-rock con historia | Look anime 2D en 3D; dos carriles = dos botones |
| Spin Rhythm XD | 2020 | PC, consolas, VR | Girar una rueda para casar colores | Notas mapeadas a mano | Accesibilidad completa (velocidad, efectos, sin fallo) |
| Geometry Dash | 2013 | Móvil, PC | Un botón, autoscroll | Obstáculos diseñados sobre la música | Reinicio instantáneo, modo práctica con checkpoints |
| Neon White | 2022 | PC, Switch, PS, Xbox | FPS de speedrun en niveles cortos | Banda sonora de Machine Girl como motor de ritmo (no sincronizada) | Medallas por tiempo; rejugar corto y adictivo |
| Sound Shapes | 2012 | PS3, Vita, PS4 | Plataformas | Recoger notas construye la música | Coleccionar = componer |
| Melody's Escape (1 y 2) | 2014 / 2022 | PC | Runner generado desde tu biblioteca | Detecta BPM e intensidad; velocidad según la energía | Análisis automático → ritmo del mundo |

---

## 2. Sayonara Wild Hearts (Simogo, 2019) — análisis en profundidad

### Qué es
Simogo lo define como un **"álbum pop de videojuego"**: 23 niveles, cada uno ligado a una canción, que se juegan en orden como un disco pero que luego se pueden rejugar sueltos (Wikipedia). Una partida completa dura **alrededor de una hora** (Kotaku: "en torno a una hora", 4+ h en total con rejugadas). Ganó, entre otros, un BAFTA a Logro Artístico, el premio D.I.C.E. a juego portátil del año y un Webby a Mejor Diseño. Es la referencia más cercana a un ludoclip que existe.

### Cómo manda la música
- **No es un juego de ritmo** según sus autores: querían la música en el centro pero siguiendo "el flujo" del tema, no casar notas, porque los juegos de ritmo "dan mucho miedo" a mucha gente (entrevista en Nintendo Everything).
- La música marca el **arco del nivel** (entradas, subidas, estribillos), y en algunos momentos concretos pide pulsar el botón **a tiempo con la música** para saltar o esquivar (Wikipedia).
- Proceso: el compositor Daniel Olsén hacía bocetos de 30 s a 2 min y el director Simon Flesser los probaba contra niveles en construcción, a veces pidiendo otro *feel* (NPR). Olsén dice que música, juego y visual debían "turnarse para tirar del juego hacia delante" (simogo.com). Discutían juntos **cada sección y cada transición** de cada nivel.
- Los efectos de sonido y la música comparten material: arpegios y texturas "brillantes" inspiradas en los efectos recorren todas las canciones; Olsén dice que difuminar la línea entre música y efectos mejoró el resultado (simogo.com).
- La paleta nació de la música: las canciones eran "en tonos morados, rosas y azules" y el prototipo cambió de colores para casar (Apple Developer).

### Cambio de género por canción
La gran lección: **cada canción es un juego distinto con los mismos dos controles**. Hay niveles de moto, de coche, de barco, de vuelo, de correr por un bosque persiguiendo un ciervo ("Forest Ghost"), un mundo de realidad virtual, tramos de disparar marcando enemigos al estilo *Rez* y jefes con pulsaciones a tiempo (Wikipedia, Kotaku). En "Parallel Universes" (moto) el nivel **alterna entre dos versiones del mismo recorrido al ritmo de la música**, lo que obliga a recordar qué viene (Game Developer).

La regla que lo hace posible: **"los objetos nuevos no necesitan interacciones nuevas"**. Simogo recortó todo lo que se salía de mover + un botón (un cañón, un arco con su propio control, un jefe que exigía mover dos clones a la vez) y presentaba cada objeto nuevo poco a poco para que el jugador aprendiera que no hacía falta aprender nada (Game Developer). Tampoco hay tutorial tradicional en todo el juego.

### "No puedes perder de verdad"
- Chocar con un obstáculo o proyectil devuelve al **último checkpoint**, muy cercano (Wikipedia).
- Si fallas repetidamente un tramo, el juego **te deja saltarlo**, perdiendo solo los puntos posibles (Wikipedia). La canción y la historia siguen.
- La puntuación (corazones recogidos, pulsaciones a tiempo, no chocar) da **bronce, plata u oro** por nivel (Wikipedia): el reto está en la nota, no en poder terminar.

### Vehículos (lo que más nos importa por KIZAO y TENTACIÓN)
- Las referencias declaradas no son los *endless runners* sino los rail shooters (*Sin & Punishment*, *Space Harrier*, *Star Fox*) y *Out Run* (Game Developer, Wikipedia).
- La cámara se mueve y hace zoom constantemente. Simogo descubrió que el mismo gesto se siente muy distinto según la distancia y si la cámara se desplaza o gira, así que **ajustaron la respuesta del control a la perspectiva y el zoom de cada momento**, para que el personaje se quede en el mismo sitio relativo de la pantalla (Apple Developer).
- Al ir tan rápido "no puedes tener mucho detalle": formas simples y **un color y una forma distintos para peligros, cosas buenas, personajes y vehículos**, con máximo contraste contra el fondo (Apple Developer).

### Estructura y narración
- Historia mínima (una ruptura sentimental contada en pocas frases por una narradora, Queen Latifah, añadida a última hora), deliberadamente en segundo plano; prioridad a la jugabilidad, el ambiente y la emoción (Nintendo Everything, Wikipedia).
- Personajes basados en los Arcanos Mayores del tarot; estética de moteros *café racer*, *teddy girls*, chicas mágicas y "sopa de cultura pop" (Nintendo World Report, Apple). Espíritu "sin vergüenza" de Eurovisión.
- Niveles cortos, arcade, con QTE y peleas contra bandas rivales (Game Developer).
- La tipografía del menú "parpadea y baila al beat" (Kotaku). **[sin verificar]** el detalle de las fuentes concretas, el modo de rejugado continuo del álbum y los acertijos del zodiaco como secretos (solo he visto un logro de "acertijo de Scorpius" en RAWG).

### Qué nos llevamos
1. **Un ludoclip = un "nivel" de SWH**: canción entera, mismos dos controles, varios "juegos" distintos por sección. Ya lo hacemos con capítulos y hojas (`chapters`, `mechanic.start/end`). La regla de Simogo nos sirve de filtro: si una mecánica nueva pide aprender una forma nueva de pulsar, cámbiala.
2. **Saltar tras fallar**: necesita función nueva → "**reintento corto + saltar**" (ver patrón 3).
3. **Código de color para peligros/premios** independiente del look de cada plano: hoy se hace a mano con materiales; podría ser una paleta semántica en `look` (**necesita función nueva** ligera).
4. **Control adaptado al encuadre**: en Ludo la hoja calcula en espacio del mundo; si el plano cambia de distancia o de lado, la misma pulsación se siente distinta. Regla de diseño: en planos lejanos sube `maxYaw`/`steerIn`; en planos laterales invierte o reinterpreta el input (se hace con fórmulas que lean `shot`).
5. **Corte en dos realidades al beat** (Parallel Universes): dos planos o dos mundos alternando con `shot` en `downbeat`, o doble exposición (`double`, `doubleMode`).
6. **Tipografía que baila**: `ui.caption` y cards existen, pero no laten. **Necesita función nueva**: `ui.captionPulse` (escala/brillo ← `beat()`).

---

## 3. Rez / Rez Infinite (United Game Artists → Enhance, 2001 / 2016)

- **Qué es**: rail shooter donde eres un hacker que limpia virus; marcas hasta **8 objetivos** y los disparas (Wikipedia).
- **Música**: los impactos están **cuantizados**: aunque dispares impreciso, el sonido cae en el beat y en la tonalidad, y añade capas al tema (Wikipedia; PlayStation Blog, entrevista a Adam Freeland). La canción de cada área está construida para desmontarse: se reproducen en bucle y se apilan sus partes según avanzas por las secciones ("layers"). Destruir nodos sube la "capa" (hasta 10) y cambia música, escenario y enemigos.
- **Fallar**: recibir un golpe te devuelve a una forma anterior; solo pierdes si te golpean en la forma más baja. Mizuguchi quería que los errores, que otros shooters castigan, **se integraran en la partitura** (MCV).
- **Estructura**: 5 áreas, cada una con jefe final. El Área 5 cuenta la evolución de la vida (océano → tierra → espacio) solo con música, imagen y palabras sueltas en las transiciones; el tema empieza pesado y acaba "épico y eufórico", con una calma justo antes del jefe (PlayStation Blog).
- **Visual**: alambres vectoriales, inspiración en Kandinsky y la sinestesia (mezclar sentidos: ver sonidos, sentir colores). La vibración del mando es parte de la "partitura".
- **Lección de su sucesor *Child of Eden***: hubo que eliminar la latencia del input antes de que el juego fuera divertido; el jugador debe oír su acción volver al instante (Game Developer).

**Qué nos llevamos**
- **El input suena**. Ludo hoy no reproduce ningún sonido al pulsar (solo el "tic" de la cuenta atrás). **Necesita función nueva**: `sfx` por hoja, cuantizados a la rejilla de `analysis.json` (al siguiente 1/8 o 1/16) y en la tonalidad del tema (samples ya afinados). Es la mejora con más impacto por coste de todo este informe.
- **Capas por progreso**: con stems (pistas separadas de la canción) se puede subir el volumen de una capa según lo bien que juegas. **Necesita función nueva**: `song.stems` + destino `audio.<stem>` (0..1) en bindings. Sin stems, una versión barata es un filtro paso-bajo que se abre con la intensidad (`audio.lowpass ←`, también nuevo).
- **Contar sin palabras con palabras sueltas**: `ui.caption` con una palabra por transición, como en el Área 5.

---

## 4. Thumper (Drool, 2016)

- **Qué es**: "violencia rítmica" (*rhythm violence*), término que sus autores (Marc Flury, programador; Brian Gibson, bajista de Lightning Bolt, música y arte) acuñaron como reclamo (Game Developer). Un escarabajo de metal sobre un raíl a velocidad muy alta.
- **Controles**: un botón y un stick. Pulsar en las notas iluminadas, apoyarse contra las paredes en las curvas, saltar pinchos, aguantar el impacto.
- **Curvas**: primero eran una dirección; luego añadieron **mantener un botón mientras giras**, lo que hizo el movimiento "más pesado, menos endeble"; querían juntar "inclinarse hacia un lado y prepararse para el impacto". De ahí nació la **curva perfecta** (bonus por timing) que los expertos usan para alargar el vuelo (Game Developer).
- **Velocidad**: un campo en rejilla con giros de 90° rompía el flujo; quitar la rejilla y doblar la malla en curvas suaves aumentó la sensación de velocidad. Una **ligera inclinación hacia arriba de la pista** deja ver lo que viene (casi nadie lo nota). Bloom, desenfoque radial y viñeta intensifican la velocidad. El mundo hecho de cubos donde **cada cubo es un beat o un compás** ata la imagen a la música (charla GDC 2017, resumen en Thumbsticks).
- **Herramientas**: los niveles se montaban como en un secuenciador musical (pistas de música, curvas, golpes y ángulo de pista), y cada momento tenía su propia URL para compartir errores entre los dos autores (GDC 2017). Ludo ya tiene algo parecido (`?from=` y el panel de cues).
- **Fallar**: un escudo; el primer golpe lo rompe, el segundo te devuelve al **checkpoint**. Los niveles van por segmentos que puedes repetir; cada segmento da puntuación y nota. Cada nivel usa un **compás distinto ligado a su número** (de 1/2 a 9/8) (Wikipedia).
- **VR**: al ir tan rápido, las curvas parecen teletransportes y no marean; bajaron el campo de visión de 150° a 100° y duplicaron la escala de los objetos para que los jefes dominen la vista.

**Qué nos llevamos**
- **Curva con peso**: en la conducción de TENTACIÓN/KIZAO ya "mantenemos para girar". Añadir "curva perfecta": si sueltas en la ventana del beat al salir de la curva, pequeño acelerón + destello (`frame.flash`, `streaks`). Se hace con la hoja actual (`heldFor`, `beatPhase()`).
- **Ver lo que viene**: inclinar el mundo hacia arriba con `frame.bend` negativo/positivo pequeño (ya existe) en tramos de esquivar.
- **Velocidad = posproceso**: `frame.zoom` con la velocidad, `streaks`, `look` con aberración y viñeta; añadir desenfoque radial **necesita función nueva** (`look.radialBlur`).
- **Cubos = beats**: tramos de carretera, farolas o líneas pintadas espaciados exactamente un beat a la velocidad del coche (como ya hacen los obstáculos de `street`, 25,1 m = 2 beats).

---

## 5. Hi-Fi Rush (Tango Gameworks, 2023)

- **Qué es**: beat'em up cómico de dibujos animados; Chai lleva el ritmo "en la cabeza" tras un accidente. Charla GDC 2024 de John Johanas: *Developing Hi-Fi RUSH Backwards*.
- **Todo al beat**: el objetivo era que "absolutamente todo, de los elementos del escenario al combate", se sincronizara con la banda sonora, sin concesiones (TechRadar). Escenario y enemigos se mueven al ritmo y Chai camina al beat (Kotaku).
- **Ataques**: "el juego te sincroniza todo", de modo que te sientes a tiempo aunque falles (Inverse). Fallar no cuesta nada; acertar da **bonus**. Johanas dice que diseñar alrededor del fallo es "lo fácil". Incluso machacando botones se puede terminar el juego, con peor nota (Kotaku).
- **Ayudas visuales opcionales**: el gato robot 808 que late al beat (tres estilos), una barra de ritmo en pantalla, modo de un solo botón para los QTE y modo de acción automática en fácil/normal. Las dejaron todas porque a unos les servía una y a otros otra (Inverse, Kotaku).
- **Música**: original más licencias (Nine Inch Nails, The Prodigy en jefes). Guitarras deliberadamente imperfectas, "como si tocara alguien aprendiendo" (TechRadar). Tope de 160 BPM en campaña; el modo "BPM Rush" lo sube a 200.

**Qué nos llevamos**
- **El mundo baila, la cámara no**. Esto ya es nuestra regla de oro (`08`): pulsos en luces, brillos, materiales, con `kick()`/`downbeat()`. Hi-Fi Rush va más lejos: **animaciones** al beat (farolas que se inclinan, carteles que botan, personajes de fondo que cabecean). **Necesita función nueva**: un prop genérico `bob`/`sway` en entidades (escala/inclinación ← fórmula) o un modificador de animación que cuantice los clips de `character` al beat (`clipSync: "beat"`).
- **Acción cuantizada**: cuando el jugador pulsa en un golpe (bloquear en `duel`), mostrar la respuesta *en el siguiente beat* (o en el beat más cercano) aunque la pulsación llegue algo antes. Se puede hacer en la hoja (`respondAt = t + (1 - beatPhase()) * 60/bpm`); falta exponer `bpm` a las fórmulas (**función nueva pequeña**: `bpm()` o `beatLen()`).
- **Indicador de beat opcional**: el ◇ del HUD `trio` ya tiene `ui.pulse`; enlazarlo a `beat()` en tramos de timing es nuestro "808".

---

## 6. Beat Saber (Beat Games, 2018–2019)

- **Mecánica**: dos sables (rojo izquierda, azul derecha); bloques en una rejilla 4×3; los de flecha se cortan en esa dirección, los de punto en cualquiera; bombas que evitar y muros que esquivar con la cabeza. Puntos por amplitud del gesto, ángulo y precisión (Wikipedia).
- **Fallar**: barra de energía que empieza a la mitad; si se vacía, se acaba la canción. Modificador **"No Fail"**: la canción sigue aunque se vacíe, con peor rango (Wikipedia).
- **Mercado**: más de 4 millones de copias y 40 millones de canciones DLC vendidas en 2021; packs de artistas (Monstercat, Metallica…).

**Qué nos llevamos**: la **legibilidad por color y lado** (rojo = izquierda, azul = derecha) aplicada a `ui.prompt` y a los avisos del mundo (`marker`): el color del peligro debe decir qué botón pulsar. Y el "No Fail" como opción por defecto en un ludoclip, con rango como recompensa.

---

## 7. Just Shapes & Beats (Berzerk Studio, 2018)

- **Mecánica**: solo moverse y esquivar formas rosas (rayos, ondas, círculos) que **nacen y se mueven al beat** (Wikipedia). No hay ataque; el rosa se reserva para el peligro (Wikipedia describe los peligros como rosas; que el jugador nunca lo sea está [sin verificar]).
- **Fallar**: 3 golpes (6 en jefes) y tu forma se rompe; **rebobina al último checkpoint** (los jefes no tienen). Tres roturas = fin, pero pulsando Enter continúas desde el principio del nivel. En cooperativo un compañero te revive tocándote.
- **Historia**: modo historia con minijuegos entre niveles. **[sin verificar]** que sea totalmente sin texto.

**Qué nos llevamos**: esquivar como coreografía. En Ludo: `burst`, `debris` y `primitive` con posición ← fórmulas de `beatIndex()`/`beatPhase()`, y una hoja que mide distancia al jugador. **Un solo color reservado para el peligro** en toda la pieza.

---

## 8. Tetris Effect (Monstars / Resonair, 2018) y Lumines (Q Entertainment, 2004)

**Tetris Effect**
- 30 escenas con temas y música propios en el modo "Journey" (viaje) (Wikipedia). Mizuguchi: la mayor parte de la música está hecha **con los sonidos del propio juego**; solo algunas piezas, como "Connected", son canciones completas (Wccftech).
- Hydelic (compositores): banda sonora reactiva y generativa; no obliga a soltar piezas en el beat, pero "cuesta resistirse" en niveles fáciles. Ejemplo de construcción: una escena que empieza a oscuras arranca con un sonido grave lejano y la música crece al entrar en la siguiente zona (Splice).
- "Zone": parar el tiempo para limpiar más líneas.
- **[sin verificar]** que cada giro suene afinado en la tonalidad del tema (lo dicen jugadores, no he encontrado fuente primaria).

**Lumines**
- Una **línea del tiempo barre el tablero de izquierda a derecha al tempo** y borra los cuadrados hechos. Las canciones están en 4/4 para que **cada barrido dure dos compases**. Cada "skin" cambia fondo, colores, música, efectos y la velocidad del barrido (Wikipedia).

**Qué nos llevamos**: (1) un **elemento visible que marca el compás** (la línea de Lumines): una luz que recorre la carretera cada dos compases (`road`/`street` glow ← `barPhase()`), o un barrido en el HUD; (2) el "viaje": la pieza como sucesión de mundos con transición musical (ya lo hacemos con transiciones `warp`/`burn`/`luma`); (3) empezar oscuro y grave, y "abrir" el mundo con la música (`look`, `sky`, `fog` ← `energy()` con `smooth`).

---

## 9. Audiosurf (2008) y Melody's Escape (2014/2022)

- **Audiosurf**: analiza el archivo de la canción y genera una pista cuya **altura, superficie y trazado reflejan la dinámica** del tema; recoges bloques de colores (cálidos valen más) en carriles. Medallas bronce/plata/oro por canción y tres tablas de récords (Wikipedia). Su autor, Dylan Fitterer, cita *Rez* como gran influencia.
- **Melody's Escape**: corredor generado con tu biblioteca; detecta BPM y coloca obstáculos en el beat; 4 modos de movimiento según la intensidad; en la secuela la velocidad sigue la intensidad y el ánimo de la música y prima el "estado de flujo" sobre el reto (Steam).

**Qué nos llevamos**: ya tenemos `analysis.json` con `low/mid/high/energy`. Patrón barato: **velocidad del coche y altura de la carretera ← energía de la canción** (`spd` base × `lerp(0.85, 1.15, energy())` con `smooth` lento; `frame.coilUp ← energy()`), de modo que los estribillos "se sientan" más rápidos sin animarlo a mano.

---

## 10. Pistol Whip (Cloudhead Games, 2019)

- On-rails en VR: avanzas solo, disparas, esquivas balas, golpeas con la culata para recuperar vida. El auto-apuntado "hace justo lo suficiente" para que te concentres en la velocidad sin simplificar demasiado (Ars Technica vía Wikipedia).
- **Cada canción es una "película"**: el menú es una pared de pósteres; modificadores que suben o bajan la puntuación (dos pistolas, cargador limitado).
- **[sin verificar]** el bonus concreto por disparar en el beat.

**Qué nos llevamos**: (1) el **póster por ludoclip/escena** ya encaja con `ui.start.layout: "poster"`; (2) **ayuda generosa invisible** (aim assist): en nuestras hojas, que la ventana de acierto sea más ancha de lo que parece (`win` grande en `duel`) y que la cámara y los efectos vendan la precisión.

---

## 11. Metal: Hellsinger (The Outsiders, 2022)

- FPS: los ataques en el beat hacen más daño. El medidor **"Fury" sube al actuar en el beat y añade instrumentos a la canción**; dash y recarga a tiempo también cuentan. Los efectos del entorno (el fuego) laten al beat. Cada tema original lleva un vocalista invitado (Serj Tankian, Matt Heafy, Alissa White-Gluz…) (Wikipedia). **[sin verificar]** en fuente primaria que la voz entre solo en el multiplicador máximo (lo cuentan reseñas y jugadores).
- Más de 1 millón de copias; Golden Joystick a mejor audio.

**Qué nos llevamos**: **la canción como premio**. En un ludoclip urbano, que la voz o la base completa "entre" cuando el jugador lo está haciendo bien es muy potente (necesita stems, ver Rez). Versión sin stems: la canción siempre suena entera, pero el mundo se "enciende" (color, luces, multitud) con una variable de racha (`streak`) en la hoja.

---

## 12. Crypt of the NecroDancer (Brace Yourself Games, 2015) y Cadence of Hyrule (2019)

- Solo puedes moverte o atacar **en el beat**. Fallar el beat no hace daño directo, pero **reinicia el multiplicador de monedas**. Las zonas profundas tienen tempo más rápido; cada nivel dura lo que su canción y al terminar se abre una trampilla. Puedes usar tu propia música. En 2022 añadió un modo **"No Beat"** (Wikipedia).
- *Cadence of Hyrule* (Switch, 2019) traslada el sistema a Zelda.

**Qué nos llevamos**: fallar cuesta **puntos o brillo**, nunca la canción. Y el reloj de la canción como límite del nivel: ya es nuestra norma (la canción es el reloj).

---

## 13. Rhythm Heaven / Rhythm Tengoku (Nintendo + Tsunku, 2006–2026)

- Minijuegos de **1–2 minutos** agrupados de 4 a 6 y cerrados por un **remix** que mezcla los anteriores con una canción nueva (Wikipedia).
- **Las señales son sobre todo sonoras**: Tsunku propuso un juego de ritmo que no dependiera de indicadores visuales; a veces lo visual incluso engaña a propósito.
- Notas: "Try Again / OK / Superb". **Si fallas tres veces seguidas puedes saltar el minijuego**. Los "Perfect Campaign" son retos sin fallo opcionales.
- Es una influencia declarada de Sayonara Wild Hearts (sus remixes).

**Qué nos llevamos**: (1) **enseñar por el oído**: el golpe que hay que bloquear tiene un sonido previo propio (un "¡hey!", un claxon) a 1 beat de distancia (**necesita la función `sfx`**); (2) **el remix final**: el último minuto del ludoclip recupera las mecánicas de las fases anteriores en sucesión rápida (se hace ya con hojas y cues); (3) saltar tras tres fallos.

---

## 14. Patapon (Pyramid / SCE Japan Studio, 2007)

- Cuatro botones = cuatro tambores; secuencias de tambor dan órdenes (avanzar, atacar, defender, retirarse) y un borde que late marca el ritmo. Los Patapon **cantan de vuelta** tras cada orden (llamada y respuesta). Encadenar órdenes a tiempo lleva al modo **Fever**, que cambia la música y potencia al ejército; fallar o parar pierde el combo y el Fever (Wikipedia).
- Arte de Rolito, siluetas negras de papel recortado.

**Qué nos llevamos**: **llamada y respuesta** con dos botones. La canción "llama" (un motivo, un grito del vocalista) y el jugador responde con el patrón (alternar, a la vez, mantener). Encaja con nuestro vocabulario de dos botones (`07` §4). Siluetas sobre color plano: misma familia visual que la "nada blanca" que busca KIZAO (ver ideas).

---

## 15. Unbeatable (D-Cell Games, 2025)

- Juego de ritmo + aventura: Beat, vocalista, golpea objetivos que llegan **por dos carriles (arriba y abajo)** al ritmo; historia con zonas explorables y minijuegos. Estilo **anime 2D en entornos 3D** inspirado en anime de los 90 y 2000, sobre todo *FLCL*. Música pop-punk y J-rock (Peak Divide). Recepción mixta (71 en Metacritic PC) (Wikipedia).

**Qué nos llevamos**: la prueba de que el **anime cel-shaded en 3D** con música de banda funciona en juego de ritmo (KIZAO usa VRM y `toon.js`), y de que dos carriles bastan. Aviso: las críticas a la escritura recuerdan que el texto debe ser mínimo.

---

## 16. Spin Rhythm XD (Super Spin Digital, 2020)

- Girar una rueda de dos colores para casar notas; dificultad que escala añadiendo mecánicas. Equipo de 3 personas. Destaca por su **accesibilidad**: colores de nota personalizables, velocidad de pista, apagar casi todos los efectos visuales, modos sin fallo y práctica (IGF).

**Qué nos llevamos**: una **página de accesibilidad mínima** para ludoclips: reducir destellos y temblores (`frame.flash`, `frame.shake`, `fisheye`, `warp` multiplicados por un factor global), modo sin fallo, calibración de latencia. Ludo tiene `offsetMs` en el reloj pero **no hay pantalla para ajustarlo** (**necesita función nueva**: calibración en la pantalla de inicio o pausa).

---

## 17. Geometry Dash (RobTop, 2013)

- Un botón, autoscroll; los obstáculos se diseñan sobre la música; chocar te devuelve al inicio, pero el **modo práctica deja poner checkpoints**. Nueve modos de movimiento (nave, robot, araña…) que cambian lo que hace el mismo botón. Más de 1.100 millones de descargas en móvil (Wikipedia).

**Qué nos llevamos**: **un botón, muchos verbos** (como SWH): el mismo "mantener" es girar en un tramo, cargar en otro, frenar el tiempo en otro. Y el **porcentaje de progreso** como motivación (el jugador quiere "llegar más lejos"): **[sin verificar]** en fuente primaria, aunque es conocido en la comunidad.

---

## 18. Neon White (Angel Matrix, 2022)

- FPS de speedrun en niveles muy cortos; medallas bronce/plata/oro/"ace" por tiempo y una medalla roja secreta por superar el tiempo del director. Música de Machine Girl (Wikipedia). Las críticas alaban la mezcla de diseño de nivel y mejora del jugador, y critican la historia lenta.

**Qué nos llevamos**: la rejugabilidad nace de **metas visibles y cortas** (un tiempo a batir, una medalla secreta del autor). Para un ludoclip de 3–4 min: un "récord del estudio" por capítulo y secretos (`rules` + `secret.*`, ya existen).

---

## 19. Sound Shapes (Queasy Games, 2012)

- Plataformas donde **recoger monedas-nota construye la música** de la pantalla; temas de Beck y deadmau5; editor de niveles (Wikipedia).

**Qué nos llevamos**: coleccionar = componer. En un tramo de conducción, cada objeto recogido "enciende" una capa del mundo (luces, carteles, multitud) o, con stems, de la música.

---

## 20. Patrones transversales

Cada patrón: qué es, ejemplos, por qué funciona, cómo aplicarlo en Ludo y prioridad.

**1. Dos botones, muchos verbos**
- *Ejemplos*: SWH (mover + 1 botón contextual en 23 niveles), Thumper (1 botón + stick), Geometry Dash (9 modos con un botón).
- *Por qué funciona*: el jugador nunca piensa en el mando; toda su atención va a la música y la imagen. Lo nuevo es el mundo, no el control.
- *En Ludo*: ya existe (`teach`, `held`, `altRate`, `chord`, `holdAndTap`). Regla de diseño: cada hoja nueva debe poder enseñarse con uno de los `teach` existentes; si no, se replantea.
- *Prioridad*: **alta** (es norma de diseño, coste cero).

**2. Cada sección de la canción, un "juego" distinto**
- *Ejemplos*: SWH (moto, ciervo, VR, shooter), Tetris Effect (viaje por escenas), Rhythm Heaven (minijuegos + remix).
- *Por qué funciona*: la variedad se apoya en la estructura del tema (verso, estribillo, puente) que el oyente ya entiende.
- *En Ludo*: `chapters` + `mechanic.start/end` en los cortes de sección + transiciones `warp`/`burn`/`whip`. Remix final = recuperar 2–3 hojas anteriores en los últimos 30–40 s.
- *Prioridad*: **alta**.

**3. No se puede perder de verdad (reintento corto + saltar)**
- *Ejemplos*: SWH (checkpoint + saltar tras fallos repetidos), Rhythm Heaven (saltar tras 3), Hi-Fi Rush (sin estado de fallo), Beat Saber "No Fail", NecroDancer (fallar = perder multiplicador).
- *Por qué funciona*: la canción es el producto; cortarla rompe la experiencia. El reto se traslada a la nota y a los secretos.
- *En Ludo*: hoy las hojas siempre terminan con un desenlace y la canción sigue, lo que ya es "no se pierde". Lo que falta es el **reintento opcional**: **necesita función nueva**: botón "Reintentar tramo" en la pantalla de fin de capítulo/pausa (el motor ya sabe saltar a `t` con simulación, `?from=`), y regla "si `outcome == fail` 2 veces en este dispositivo, ofrece el desenlace bueno". 
- *Prioridad*: **media** (el ludoclip ya fluye; esto añade dominio y rejugabilidad).

**4. El input suena dentro de la canción (cuantizado)**
- *Ejemplos*: Rez, Child of Eden, Tetris Effect, Lumines, Sound Shapes; los SFX de SWH comparten texturas con la música.
- *Por qué funciona*: el jugador se siente músico aunque sea impreciso; la cuantización convierte el error en groove.
- *En Ludo*: **necesita función nueva**: `sfx` por hoja (`onPress: [{ "sfx": "snare", "quantize": 0.25 }]`), programado con el `AudioContext` contra la rejilla de `analysis.json`, con samples afinados a la tonalidad y volumen bajo. Lo mínimo: un "golpe" al bloquear, un "whoosh" al esquivar, un acorde al acertar un `ui.prompt`.
- *Prioridad*: **alta**.

**5. La canción como recompensa (capas / stems)**
- *Ejemplos*: Rez (capas por progreso), Metal: Hellsinger (Fury añade instrumentos), Patapon (Fever cambia la música).
- *Por qué funciona*: la mejor recompensa en un juego musical es oír la canción "completa".
- *En Ludo*: **necesita función nueva**: `song.stems` (varias pistas sincronizadas) + destinos `audio.<stem>` en bindings. Versión barata: filtro paso-bajo/alto en la mezcla (`audio.lowpass`, `audio.highpass`) para "abrir" la canción en el drop.
- *Prioridad*: **media** (depende de tener stems del artista; para TENTACIÓN y KIZAO probablemente no los tengamos → priorizar el filtro).

**6. El mundo baila, la cámara manda**
- *Ejemplos*: Hi-Fi Rush (todo al beat), Thumper (cubos = beats), Metal: Hellsinger (fuego al beat), Lumines (barrido = 2 compases).
- *Por qué funciona*: el jugador "lee" el tempo en la periferia y anticipa sin mirar un indicador.
- *En Ludo*: ya existe para luces y brillos (`kick()`, `downbeat()`, `barPhase()`). **Necesita función nueva** para movimiento: props `bob`/`sway`/`pulseScale` genéricos en `primitive`, `scatter`, `street` (carteles), y `clipSync: "beat"` en personajes de fondo. Mantener la norma: la cámara no se mueve con la música.
- *Prioridad*: **alta**.

**7. Peligro y premio se leen por color y forma**
- *Ejemplos*: SWH (color distinto para peligros, premios, personajes y vehículos), Just Shapes & Beats (rosa = peligro), Beat Saber (rojo/azul = mano).
- *Por qué funciona*: a gran velocidad no hay tiempo para leer detalle.
- *En Ludo*: hoy se elige material a mano. **Función nueva ligera**: `look.palette` semántica (`danger`, `reward`, `player`) que los prefabs de obstáculos usen por defecto. Norma: un color reservado para "pulsa ya" en toda la pieza (en TENTACIÓN, el rojo de acento ya está muy usado: el peligro debería ser otro, p. ej. blanco o cian).
- *Prioridad*: **alta** (norma) / **media** (función).

**8. Ventanas generosas y ayuda invisible**
- *Ejemplos*: Hi-Fi Rush (sincroniza por ti), Pistol Whip (auto-apuntado), Rez (cuantiza los disparos).
- *Por qué funciona*: el jugador se siente preciso; la imagen y el sonido "venden" el acierto.
- *En Ludo*: ya se ajusta en hojas (`win` 0,5 s en `duel`). Añadir: respuesta visual **en el beat** siguiente (`bpm()`/`beatLen()`, **función nueva pequeña**) y **calibración de latencia** visible (usa `clock.offsetMs`, ya existe; falta UI).
- *Prioridad*: **alta** (calibración en móvil es crítica con Bluetooth).

**9. Ver lo que viene (telegrafiar a un beat)**
- *Ejemplos*: Thumper (pista inclinada hacia arriba), Rhythm Heaven (aviso sonoro), KIZAO `duel` (el rival se aparta 0,85 s antes).
- *Por qué funciona*: el reto pasa de "reflejos" a "ritmo": el jugador cuenta.
- *En Ludo*: `ui.prompt` + `ui.promptK`, `marker` en el mundo, `frame.bend` para levantar el horizonte, y (nuevo) un `sfx` de aviso un beat antes.
- *Prioridad*: **alta**.

**10. Velocidad = imagen, no números**
- *Ejemplos*: Thumper (bloom, desenfoque radial, viñeta, curvas suaves), SWH (zoom constante), Audiosurf/Melody's Escape (velocidad ← intensidad).
- *En Ludo*: `frame.zoom` ← velocidad, `streaks`, `trail`, `look.aberration`, `frame.coil`; velocidad base ← `energy()`. **Función nueva**: `look.radialBlur`.
- *Prioridad*: **media**.

**11. Contar sin palabras (o con una palabra)**
- *Ejemplos*: Rez Área 5 (una palabra por transición), SWH (narradora con muy pocas frases), Patapon (siluetas), Thumper (nada).
- *En Ludo*: `ui.caption` y cards; tipografía grande y breve en los cortes de sección. **Función nueva**: caption que late (`ui.captionPulse`) y estilos de entrada (golpe en `kick()`).
- *Prioridad*: **media**.

**12. Metas cortas, secretos y nota**
- *Ejemplos*: SWH (bronce/plata/oro), Audiosurf (medallas), Neon White (medalla del autor), Rhythm Heaven (Perfect Campaign), Beat Saber (rangos).
- *Por qué funciona*: una pieza de 3–4 min se rejuega si hay algo concreto que mejorar.
- *En Ludo*: secretos ya existen (`rules`, `secret.*`, `ui.secrets`). **Necesita función nueva**: puntuación/nota por capítulo y final (`score` en hojas + rango en `ui.end`), guardada en `localStorage` como los secretos.
- *Prioridad*: **media**.

**13. Paleta y fondo planos por plano**
- *Ejemplos*: SWH (formas simples sobre colores planos), Patapon (silueta sobre color), Hi-Fi Rush (cómic).
- *Por qué funciona*: en los insertos cortos el fondo plano concentra la vista en el personaje y en el golpe. Es también lo que pide KIZAO (fondo blanco puro en 140–159 s); la niebla no basta porque no cubre el cielo ni lo muy cercano.
- *En Ludo*: **necesita función nueva**: `look.matte` (o campo `backdrop` en el plano): pinta de un color liso todo lo que no esté en una lista de entidades (máscara por capas de render), cielo incluido.
- *Prioridad*: **alta** para KIZAO.

**14. Accesibilidad mínima**
- *Ejemplos*: Spin Rhythm XD, Hi-Fi Rush, NecroDancer "No Beat".
- *En Ludo*: **función nueva**: un ajuste "reducir efectos" que multiplique `flash`, `shake`, `fisheye`, `warp` y `aberration` por 0,3; calibración; modo sin fallo explícito.
- *Prioridad*: **media**.

---

## 21. Ideas concretas para KIZAO

- **Fondo blanco puro en los primeros planos del tiroteo (140–159 s)**: es la diferencia principal con el vídeo y la niebla no lo resuelve. Implementar `look.matte` / `backdrop` por plano (patrón 13) y aplicarlo a los insertos de la patada con pétalos, las gafas, el cíclope y el cohete. Mismo recurso que SWH y Patapon: figura sobre plano.
- **Embestidas del `duel` con sonido propio**: un `sfx` de aviso un beat antes (Rhythm Heaven) y un golpe metálico cuantizado al bloquear (Rez). Hoy el aviso es solo visual (el rival se aparta 0,85 s antes).
- **Curva perfecta en `drive`** (Thumper): si el jugador suelta el giro en la ventana de un beat al salir de la curva, acelerón corto con `streaks` y `frame.flash` 0,15. Variable `perfect` en la hoja con `heldFor` y `beatPhase()`.
- **Velocidad ← energía**: en la persecución, `spd` base × `lerp(0.9, 1.12, energy())` con `smooth` 1, y `frame.zoom` ya ligado a la velocidad: los estribillos se sentirán más rápidos sin tocar cues.
- **Ciudad que baila** (Hi-Fi Rush): carteles de `street` con `signGlow ← 0.8 + 0.4*kick(6)` (ya posible) y, con la función `bob`, carteles colgantes que botan en `downbeat`.
- **"Parallel Universes" en el sueño (82–92 s)**: alternar en cada compás entre dos versiones del mismo plano (normal / fisheye azul) con cues `shot` en `downbeat`, o doble exposición `inside` para que la silueta del coche contenga el otro mundo.
- **Remix final** (Rhythm Heaven): en el clímax, encadenar en ~20 s un bloqueo, un esquive y el machacar de `climax`, cada uno de 1–2 compases, antes del golpe final cargado.
- **Barrido de compás** (Lumines): una luz que recorre la carretera hacia delante cada dos compases (`road.glow` desplazado ← `barPhase()`), visible en los planos `chase`.
- **Créditos con tipografía que late**: los `ui.captionStyle 'credit'` recién añadidos podrían latir con `kick()` (función `ui.captionPulse`).

## 22. Ideas concretas para TENTACIÓN

- **Vocabulario de dos botones como "llamada y respuesta"** (Patapon): en Provocación o Elusión, la voz de C. Tangana "llama" y el jugador responde con el patrón que significa algo (alternar = discordia, a la vez = atracción). La respuesta suena (un `sfx` de palmada/cajón cuantizado) → el jugador forma parte del tema.
- **Color reservado para "pulsa ya"**: el rojo ya es el color del mundo de TENTACIÓN; los avisos (`ui.prompt`, `marker`, teles CRT que se encienden) deberían usar otro color único (blanco o cian) para leerse sobre el rojo (SWH, Just Shapes & Beats).
- **Teles CRT que bailan** (Hi-Fi Rush + Lumines): las teles del `scatter` encienden su pantalla en secuencia a lo largo del compás (`barPhase()`), como el barrido de Lumines: el jugador lee el tempo de reojo.
- **Conducción (Persecución, 94,6 s→)**: curva con peso y "curva perfecta" (Thumper); inclinar el horizonte hacia arriba (`frame.bend` pequeño) para ver venir las curvas; velocidad ← `energy()`.
- **Reintento opcional de Riesgo y Huida**: si `outcome.escape == "caught"` dos veces en el dispositivo, ofrecer en la pausa "reintentar tramo" (usa el salto con simulación que ya existe) o pasar al desenlace bueno (SWH, Rhythm Heaven).
- **Breakout en la tele (`constriction`) con sonido**: cada rebote de la bola suena cuantizado al 1/8 (Rez/Lumines); los ladrillos rotos "componen" un riff (Sound Shapes).
- **Una palabra por fase** (Rez Área 5): al entrar en cada capítulo, una palabra enorme (ELUSIÓN, PROVOCACIÓN…) que golpea en el primer `kick()` y se va en el siguiente compás; usa `ui.card`/`ui.caption` y su icono de capítulo.
- **Nota final**: rango por fase según los desenlaces (`outcome.*`) mostrado en `ui.end`, con los secretos como medalla "del autor" (Neon White).

---

## 23. Resumen de funciones nuevas sugeridas para Ludo

| Función | Patrones | Coste estimado [sin verificar, a valorar por quien mantenga el motor] |
| --- | --- | --- |
| `sfx` por hoja, cuantizado a la rejilla y afinado | 4, 8, 9 | Medio |
| `look.matte` / `backdrop` por plano (fondo liso, cielo incluido) | 13 | Medio |
| Props `bob` / `sway` / `pulseScale` y `clipSync: "beat"` | 6 | Bajo–medio |
| Calibración de latencia en UI (usa `clock.offsetMs`) | 8, 14 | Bajo |
| `bpm()` / `beatLen()` en fórmulas | 8 | Muy bajo |
| Reintentar tramo / saltar tras fallos | 3 | Medio |
| Puntuación y rango por capítulo | 12 | Medio |
| `audio.lowpass` / stems `audio.<stem>` | 5 | Medio / alto |
| `look.radialBlur` | 10 | Bajo |
| `ui.captionPulse` | 11 | Bajo |
| "Reducir efectos" global | 14 | Bajo |
| `look.palette` semántica | 7 | Bajo |

---

## 24. Fuentes

**Sayonara Wild Hearts**
- Game Developer — Paring down the elegant control scheme of Sayonara Wild Hearts: https://www.gamedeveloper.com/design/paring-down-the-elegant-control-scheme-of-i-sayonara-wild-hearts-i-
- Wikipedia — Sayonara Wild Hearts: https://en.wikipedia.org/wiki/Sayonara_Wild_Hearts
- Apple Developer — Behind the Design: Sayonara Wild Hearts: https://developer.apple.com/news/?id=33kvkagk
- Nintendo Everything — entrevista (no rítmico, influencias): https://nintendoeverything.com/interview-sayonara-wild-hearts-dev-on-the-name-making-a-non-rhythm-music-game-more/
- Nintendo World Report — Rhythm Heaven goes pop: https://nintendoworldreport.com/feature/51677/rhythm-heaven-goes-pop-talking-sayonara-wild-hearts-with-simogo
- Simogo — Daniel Olsén sobre la música: https://simogo.com/work/sayonara-wild-hearts/daniel-about-sayonara-wild-hearts/
- NPR — Sayonara Wild Hearts, pop music: https://www.npr.org/2020/09/14/908365152/sayonara-wild-hearts-pop-music-lockdown-depression-recovery
- Kotaku — The Kotaku Review: https://kotaku.com/sayonara-wild-hearts-the-kotaku-review-1838219679
- RAWG (logro del acertijo de Scorpius): https://rawg.io/games/sayonara-wild-hearts

**Rez / Child of Eden / Tetris Effect / Lumines**
- Wikipedia — Rez: https://en.wikipedia.org/wiki/Rez_(video_game)
- PlayStation Blog — Classic Levels Deconstructed: Rez Infinite Area 5: https://blog.playstation.com/archive/2017/10/20/classic-levels-deconstructed-tetsuya-mizuguchi-musician-adam-freeland-dissect-rez-infinites-area-5
- MCV — Tetsuya Mizuguchi: Synaesthesia: https://www.mcvuk.com/development-news/tetsuya-mizuguchi-synaesthesia/
- Game Developer — Child of Eden: Mizuguchi demos his orchestra of blips: https://gamedeveloper.com/design/-i-child-of-eden-i-mizuguchi-demos-his-orchestra-of-blips
- Wikipedia — Tetris Effect: https://en.wikipedia.org/wiki/Tetris_Effect
- Wccftech — Interview with Tetsuya Mizuguchi: https://wccftech.com/interview-tetsuya-mizuguchi-synesthesia-tetris-effect-rez-lumines/
- Splice — Hydelic Q&A: https://splice.com/blog/hydelic-q-and-a/
- Wikipedia — Lumines: Puzzle Fusion: https://en.wikipedia.org/wiki/Lumines:_Puzzle_Fusion

**Thumper**
- GDC Vault — Seven Years in Alpha: Thumper Postmortem: https://gdcvault.com/play/1024291/Seven-Years-in-Alpha-Thumper
- Thumbsticks — GDC 17: How Thumper turned into something special: https://www.thumbsticks.com/gdc-17-how-thumper-turned-into-something-special/
- Game Developer — Q&A: The rhythm violence of Thumper: https://gamedeveloper.com/audio/q-a-the-rhythm-violence-of-i-thumper-i-
- Game Developer — How Thumper got its turns on track: https://gamedeveloper.com/design/how-i-thumper-i-got-its-turns-on-track
- Wikipedia — Thumper: https://en.wikipedia.org/wiki/Thumper_(video_game)

**Hi-Fi Rush**
- GDC Vault — Developing Hi-Fi RUSH Backwards: https://gdcvault.com/play/1034256/Developing-Hi-Fi-RUSH-Backwards
- TechRadar — The making of Hi-Fi Rush: https://www.techradar.com/gaming/the-making-of-hi-fi-rush-with-director-john-johanas
- Inverse — Hi-Fi Rush creative director interview: https://inverse.com/gaming/hi-fi-rush-creative-director-interview
- Kotaku — Hi-Fi Rush rhythm visual options: https://kotaku.com/hi-fi-rush-game-pass-rhythm-game-visual-options-1850053933
- Game Developer — Hi-Fi Rush devs retrospective: https://gamedeveloper.com/production/hi-fi-rush-devs-retrospective-rhythm-action-game

**Resto**
- Wikipedia — Beat Saber: https://en.wikipedia.org/wiki/Beat_Saber
- Wikipedia — Just Shapes & Beats: https://en.wikipedia.org/wiki/Just_Shapes_%26_Beats
- Wikipedia — Audiosurf: https://en.wikipedia.org/wiki/Audiosurf
- Steam — Melody's Escape: https://store.steampowered.com/app/270210 · Melody's Escape 2: https://store.steampowered.com/app/1829470
- Wikipedia — Pistol Whip: https://en.wikipedia.org/wiki/Pistol_Whip_(video_game)
- Wikipedia — Metal: Hellsinger: https://en.wikipedia.org/wiki/Metal:_Hellsinger
- Wikipedia — Crypt of the NecroDancer: https://en.wikipedia.org/wiki/Crypt_of_the_NecroDancer
- Wikipedia — Rhythm Heaven: https://en.wikipedia.org/wiki/Rhythm_Heaven
- Wikipedia — Patapon: https://en.wikipedia.org/wiki/Patapon
- Wikipedia — Unbeatable: https://en.wikipedia.org/wiki/Unbeatable_(video_game)
- IGF — Spin Rhythm XD: https://igf.com/entry/2024/spin-rhythm-xd
- UploadVR — Spin Rhythm XD VR review: https://www.uploadvr.com/spin-rhythm-xd-vr-review/
- Wikipedia — Geometry Dash: https://en.wikipedia.org/wiki/Geometry_Dash
- Wikipedia — Neon White: https://en.wikipedia.org/wiki/Neon_White
- Wikipedia — Sound Shapes: https://en.wikipedia.org/wiki/Sound_Shapes
- DEV Community — Building fair rhythm game judgement windows in JavaScript (reloj de audio único y calibración): https://dev.to/skywalker_2de7de5f97df567/building-fair-rhythm-game-judgement-windows-in-javascript-1og9
