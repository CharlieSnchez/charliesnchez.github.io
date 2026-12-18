# 16 · Glosario

Términos que se usan en el motor, el Studio y esta documentación, por orden alfabético. Entre paréntesis, el nombre tal como aparece en el código o el JSON.

Ver también: `00-indice.md` · `01-vision-general.md` · `02-anatomia-de-una-pieza.md`

---

| Término | Significado |
| --- | --- |
| **Act** (`acts`) | Fila de la actuación de un `avatar`: a qué segundo empieza qué clip, a qué velocidad, en qué capa (`full`/`upper`). |
| **Altrate** (`altRate`) | Pulsaciones alternadas izquierda/derecha por segundo; la base de "machacar". |
| **Análisis** (`analysis.json`) | Beats, compás, bandas y bombos de la canción; alimenta las funciones musicales. |
| **Anchor** (`anchor(part)`) | Punto de una entidad al que miran o se pegan cámaras y otras entidades: `root`, `chest`, `head`. |
| **Aperture / focus** | Lente de un plano: profundidad de campo y distancia de foco. |
| **Autoplay** (`auto`) | Fórmulas que dicen cuándo un jugador fantasma mantiene cada botón; usadas por el visualizer y `?sim=auto`. |
| **Avatar** | Prefab de personaje anime VRM con clips de Mixamo, cara y físicas. |
| **Beast Runtime** | El motor (`engine/*.js`) que reproduce una pieza en el navegador. |
| **BEAST STUDIO** | El editor visual (`/studio/?piece=<slug>`) que escribe los JSON de la pieza. |
| **Bend** (`frame.bend`…) | Mundo curvado: la geometría se dobla con la distancia (también `twist`, `coil`). |
| **Binding** | Regla `destino ← fórmula` evaluada cada paso; conecta lógica y escena. |
| **Blend** | Movimiento de cámara del plano anterior al nuevo durante N segundos (mismo mundo). |
| **Bombo** (`kick`, `onsets`) | Golpe de graves real detectado en la canción. |
| **Budget / tier** | Presupuesto de rendimiento (`low`/`mid`/`high`). Ver `12`. |
| **Card** (`ui.cards`) | Pantalla completa de título o créditos que se muestra con `ui.card`. |
| **Capítulo** (`chapters`) | Tramo con nombre de la línea de tiempo; navegable desde la barra inferior. |
| **Catálogo** (`catalog.json`) | Fuente de verdad de la web: lista de experiencias. |
| **Clip** | Animación `.glb` (normalmente de Mixamo) aplicada a un personaje. |
| **Cue** (`cues.json`) | Evento en un segundo de la canción: plano, inicio/fin de mecánica, evento, final. |
| **Desenlace** (`outcome`) | Resultado de una hoja al terminar (`outcomes[].when` o `default`). |
| **Destino** (`target`) | Lo que escribe un binding: `entidad.prop`, `frame.*`, `ui.*`, `world.*`. |
| **Determinismo** | Todo se calcula desde el tiempo de canción y el estado de las hojas, así que saltar da el mismo resultado. |
| **Doble exposición** (`double`) | Otro plano filmado a la vez y superpuesto (`screen`/`inside`/`mix`). |
| **Downbeat** | Primer beat del compás. |
| **dt** | Paso de simulación (1/60 s). |
| **Entidad** | Instancia de un prefab en la escena, con `id`, `params` y props. |
| **Evento** (`event.<name>`) | Instante marcado por un cue `event`, legible en fórmulas. |
| **Fórmula** (`expr`) | Expresión del lenguaje propio (`expr.js`): operadores, funciones de la lista, sin JavaScript. |
| **Frame** (`frame.*`) | Destinos globales del fotograma: formato, fundido, zoom, roll, fisheye, cámara lenta… |
| **Gramática de input** (`grammar.js`) | Historial de pulsaciones que responde `altRate`, `held`, `chord`… |
| **Hoja** (`sheet`) | Mecánica escrita como hoja de cálculo: params, vars, onPress/onRelease/update, desenlaces. |
| **Hold** (plano) | Segundos que espera un plano antes de su animación `to…`. |
| **Hold** (preview, `&hold`) | Modo en que la pieza espera quieta en el primer fotograma hasta que la página le dice `play`. |
| **HUD** | Interfaz de juego: indicadores, icono central, barras, prompts (`classic` / `trio`). |
| **Lane** | Uno de los dos "botones" lógicos: 0 izquierda, 1 derecha. |
| **Live** (transición) | El plano saliente sigue moviéndose durante la transición. |
| **Look** | Entidad de acabado visual: bloom, gradación, película, toon, contorno. |
| **Ludoclip** | Videoclip jugable: la canción marca el tiempo y el jugador interpreta cada sección con dos botones. |
| **Maniquí** (`mannequin.js`) | Figura procedural del prefab `character`, con poses por props. |
| **Mecánica** | Hoja con input activa durante una sección. |
| **Param** | Valor fijo de una entidad o plano (no animable); se edita en el Studio. |
| **Pieza** | Una experiencia hecha con el motor: carpeta `experiences/<slug>/` con `piece.json`, `cues.json`, `analysis.json`, canción y assets. |
| **Plano** (`shot`) | Definición de cámara con tipo (`static`, `follow`, `chase`, `path`…). |
| **Posproceso** (`post.js`) | Pase final en la GPU: look, lente, transiciones, fisheye, warp. |
| **Prefab** | Tipo de entidad (`PREFABS` en `prefabs.js`): declara params, props y cómo se crea. |
| **Prop** | Valor animable de una entidad; destino de bindings, con un valor de reposo. |
| **Reposo** | Valor de una prop/destino cuando ningún binding la escribe (se restablece cada paso). |
| **Regla** (`rule`) | Condición que, una vez por partida, desbloquea un secreto o muestra un aviso. |
| **Retargeting** | Traducir un clip de un esqueleto (Mixamo) a otro (VRM o modelo propio). |
| **Secreto** | Coleccionable desbloqueado por una regla; se guarda en el navegador. |
| **Simular** (`simulateTo`, `?sim`) | Reconstruir el estado avanzando la lógica en pasos de 1/60 desde el inicio; también jugar con un patrón de input. |
| **Slot** | Clip de `avatar` controlado por el juego (`sN` peso, `sNt` progreso). |
| **Smooth** | Velocidad (1/s) con que un binding persigue su valor. |
| **Teach** | Animación del HUD que enseña cómo pulsar al empezar una mecánica. |
| **Theatre** (Theatre.js) | Editor de keyframes (`Camera`, `Keys`) integrado como capa opcional. |
| **Toon** | Cel shading del look (`toon.js`). |
| **Transición** | Mezcla de imágenes en un corte: `dissolve`, `zoom`, `luma`, `whip`, `burn`, `warp`. |
| **Vault** | Experiencias privadas cifradas (`bundle.enc`) servidas por `sw.js` en `/vault/`. |
| **Visualizer** | Modo en que la pieza se juega sola en bucle (previews, `?visualizer`). |
| **VRM** | Formato de personaje humanoide (VRoid) que usa el prefab `avatar`. |
| **warmUp** | Precalentado al cargar: compila shaders y sube texturas de cada plano. |
| **World** (`world.*`) | Variables globales de la pieza (`piece.world`), escribibles por bindings. |
