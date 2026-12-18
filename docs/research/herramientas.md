# Inventario de herramientas para ludoclips

**Beast Arts · Research · Diciembre 2026**

## Qué es esto y cómo leerlo

Este documento recoge las herramientas externas que podrían ayudarnos a producir ludoclips (videoclips jugables de unos 3 minutos que se abren desde un enlace en móvil y PC) **más rápido y con más calidad**, **sin abandonar nuestro motor** (Beast Runtime + BEAST STUDIO sobre three.js).

Cada recomendación parte de un problema concreto que tuvimos en **TENTACIÓN** (port del prototipo de Unity para C. Tangana) o en **KIZAO** (adaptación fan del videoclip anime de MILLENNIUM PARADE). En la columna "Cómo nos ayuda" se indica a qué problema responde.

- **Esfuerzo de adopción**: *bajo* = se usa en una tarde, *medio* = pide algo de integración en el pipeline o en el Studio, *alto* = cambia el flujo de trabajo o exige aprender una herramienta nueva.
- **Prioridad**: *Alta* = ataca un problema que ya nos ha costado días; *Media* = mejora clara, pero no urgente; *Baja* = conviene conocerla.
- **Coste**: cuando el precio no está claro o cambia a menudo, ponemos "ver web". Hemos comprobado que cada herramienta existe y se mantenía en 2025–2026. Las que tienen el mantenimiento en duda llevan un aviso.

Si tienes poco tiempo, ve directamente a **Top 10 para empezar ya** y a **Licencias y riesgos**.

---

## 1. Assets 3D: modelado, generación y bibliotecas

| Herramienta | Qué hace | Cómo nos ayuda | Coste/licencia | Esfuerzo | Prioridad |
|---|---|---|---|---|---|
| [Blender](https://www.blender.org) + [VRM Add-on for Blender](https://vrm-addon-for-blender.info) | DCC (programa de modelado y animación) libre. El add-on importa y exporta VRM 0.x/1.0 con huesos humanoides, expresiones y spring bones | Sentar a los personajes en los coches, ajustar las piernas, poner props en las manos con un hueso de anclaje y preparar poses o expresiones extra (gritos) antes de exportar. Hoy lo resolvemos a mano en código | Gratis (GPL / MIT) | Medio | **Alta** |
| [VRoid Studio](https://vroid.com/en/studio) | Editor de personajes anime que exporta VRM | Personajes anime propios, con licencia clara, en vez de depender de modelos de terceros | Gratis | Bajo | **Alta** |
| [VRoid Hub](https://hub.vroid.com) / [BOOTH](https://booth.pm) | Catálogo y tienda de modelos VRM con condiciones de uso por modelo | Encontrar rápido personajes anime de calidad (como en KIZAO). **Hay que revisar las condiciones de cada modelo** (ver Licencias) | Gratis o de pago según el modelo | Bajo | Media |
| [Kenney](https://kenney.nl/assets) · [Quaternius](https://quaternius.com) · [Poly Pizza](https://poly.pizza) | Bibliotecas low-poly (coches, ciudad, props), la mayoría CC0 | Relleno de tráfico, calles y multitudes con muy pocos polígonos y una textura compartida, lo que ayuda con el límite de 32 texturas | CC0 (Poly Pizza: mezcla de CC0 y CC-BY, revisar) | Bajo | **Alta** |
| [Sketchfab](https://sketchfab.com) | Mercado y biblioteca de modelos, muchos descargables en glTF | Coches con detalle y escenarios concretos (la autopista de KIZAO). Se filtra por licencia CC o se compra | Gratis o de pago por modelo | Bajo | Media |
| [Poly Haven](https://polyhaven.com) · [ambientCG](https://ambientcg.com) | HDRIs, texturas PBR y modelos CC0 | Cielos e iluminación (HDRI) y materiales base con licencia limpia | CC0 | Bajo | Media |
| [Meshy](https://www.meshy.ai) · [Tripo](https://www.tripo3d.ai) · [Rodin (Hyper3D)](https://hyper3d.ai) | Generación de 3D con IA a partir de texto o imagen, con texturizado y a veces auto-rig | Props secundarios rápidos (escombros, armas, objetos de fondo). La topología y el número de texturas hay que repasarlos antes de entrar al motor | Freemium. Los derechos comerciales dependen del plan: ver web | Bajo | Media |
| [Hunyuan3D](https://github.com/Tencent/Hunyuan3D-2) · [TRELLIS](https://github.com/microsoft/TRELLIS) | Modelos abiertos de imagen→3D que se pueden correr en local | Generación sin coste por crédito. **Ojo: la licencia comunitaria de Hunyuan3D 2.0 excluye la UE y el Reino Unido**, así que en España no la podemos usar. TRELLIS (Microsoft) se publica con licencia MIT | Gratis (con las licencias indicadas) | Alto (GPU local) | Baja |

---

## 2. Animación: mocap, retargeting, pies y lip sync

| Herramienta | Qué hace | Cómo nos ayuda | Coste/licencia | Esfuerzo | Prioridad |
|---|---|---|---|---|---|
| [Cascadeur](https://cascadeur.com) | Animación por keyframes asistida por física (AutoPosing, AutoPhysics, inbetweening con IA desde la versión 2025.1) | Coreografiar las peleas sobre los beats con impactos creíbles y pies bien plantados. Sirve para corregir clips de Mixamo con *skating* de pies | Free (sin uso comercial y solo exporta .casc), Indie y Pro: ver web | Medio | **Alta** |
| [Rokoko Vision](https://www.rokoko.com/products/vision) | Mocap con IA a partir de vídeo, con una o dos cámaras | Grabarnos con el móvil haciendo el movimiento exacto de la referencia (pelea, baile) en lugar de buscar el clip más parecido en Mixamo | Hay tier gratuito con límites. Doble cámara y planes de pago: ver web | Bajo | **Alta** |
| [Move One (Move.ai)](https://www.move.ai) | Mocap desde un solo iPhone o vídeo, de más calidad | Lo mismo que Rokoko, pero con mejor resultado cuando la pieza lo merece | Starter desde unos 18 $/mes en la documentación oficial: ver web | Bajo | Media |
| [DeepMotion Animate 3D](https://www.deepmotion.com) · [Plask](https://plask.ai) | Mocap desde vídeo en el navegador | Alternativas para comparar resultados. Plask tiene API de pago por uso | Freemium: ver web | Bajo | Baja |
| [Mixamo](https://www.mixamo.com) | Auto-rig y biblioteca de clips | Lo seguimos usando, pero **hubo caídas de login y descarga en junio de 2025**. Conviene guardar en local todo lo que descarguemos | Gratis con Adobe ID, royalty-free | — | (ya en uso) |
| [AccuRIG 2 / ActorCore](https://actorcore.reallusion.com/auto-rig) | Auto-rig gratuito y una biblioteca de más de 4.500 motions | Rigging rápido de GLB (como los assets de TENTACIÓN). **Según CG Channel, las motions de ActorCore solo se pueden usar dentro de AccuRIG**: confirmar el EULA antes de usarlas | Gratis (rig). Motions de pago | Bajo | Media |
| [Rhubarb Lip Sync](https://github.com/DanielSWolf/rhubarb-lip-sync) | Genera, desde un audio, una lista de formas de boca (A–H, X) con tiempos | Bocas para gritos y frases en KIZAO: se traduce a las expresiones VRM `aa/ih/ou/ee/oh` y se mete como cue en la timeline. Mejor si se pasa sobre la pista de voz separada (ver Demucs) | Gratis (MIT) | Bajo | **Alta** |
| [Auto-Rig Pro](https://superhivemarket.com/products/auto-rig-pro) (Blender) | Rig, retargeting con IK y bakeo de clips | Retargeting con IK de pies y bloqueo de contactos, que es la solución "de libro" al *foot skating* que en TENTACIÓN ajustamos a mano | De pago (Superhive): ver web | Medio | Media |

> **Herramienta propia que recomendamos crear:** un script que mida la velocidad del pie apoyado en cada clip y calcule automáticamente la velocidad de reproducción, o la de desplazamiento del root. Es justo lo que hicimos a mano en TENTACIÓN. Se puede añadir a `tools/` junto a `vrm-slim.js`.

---

## 3. Optimización y pipeline glTF

| Herramienta | Qué hace | Cómo nos ayuda | Coste/licencia | Esfuerzo | Prioridad |
|---|---|---|---|---|---|
| [glTF Transform](https://gltf-transform.dev) (CLI y librería JS) | Procesa glTF por lotes: dedup, weld, simplify, instance, join, resize de texturas, KTX2, Meshopt, Draco | Un solo comando de "optimize" antes de subir cada asset: se juntan mallas que comparten material (menos draw calls), se reducen texturas y se comprime. Encaja con nuestro pipeline JS sin build | Gratis (MIT) | Bajo | **Alta** |
| [gltfpack / meshoptimizer](https://meshoptimizer.org/gltf/) | Optimizador de glTF muy rápido (cuantización, Meshopt, simplificación) | Reduce el peso de coches y escenarios. La decodificación de Meshopt en three.js es ligera, y en móvil suele ser preferible a Draco | Gratis (MIT) | Bajo | **Alta** |
| [KTX-Software (toktx) / Basis Universal](https://github.com/KhronosGroup/KTX-Software) | Texturas KTX2 comprimidas para la GPU (ETC1S/UASTC) | Mucha menos memoria de GPU en móvil y descargas más ligeras. three.js las carga con `KTX2Loader` | Gratis (Apache 2.0) | Medio | **Alta** |
| [glTF Validator](https://github.khronos.org/glTF-Validator/) | Valida ficheros glTF/GLB | Detectar a tiempo errores en los assets importados (FBX→GLB de TENTACIÓN, VRM) | Gratis | Bajo | Media |
| [glTF Report / gltf.report](https://gltf.report) | Inspector web de glTF (basado en glTF Transform) | Ver de un vistazo draw calls, texturas y peso de un asset antes de meterlo en una pieza | Gratis | Bajo | Media |
| [three.js editor](https://threejs.org/editor/) | Editor web oficial de three.js | Revisar un GLB rápido con la misma versión de three.js que usamos | Gratis | Bajo | Baja |
| [FBX2glTF](https://github.com/facebookincubator/FBX2glTF) / exportador glTF de Blender | Conversión de FBX a glTF | Ports desde Unity (como TENTACIÓN). Blender es la ruta más fiable y FBX2glTF sirve para lotes. Este último tiene poco mantenimiento | Gratis | Bajo | Baja |

> **Draco frente a Meshopt:** Draco comprime algo más la geometría, pero cuesta más decodificarla en móvil. Para nosotros, Meshopt + KTX2 es el punto de partida recomendado.

---

## 4. Render y look en three.js

| Herramienta | Qué hace | Cómo nos ayuda | Coste/licencia | Esfuerzo | Prioridad |
|---|---|---|---|---|---|
| [BatchedMesh](https://threejs.org/docs/#api/en/objects/BatchedMesh) / [InstancedMesh](https://threejs.org/docs/#api/en/objects/InstancedMesh) (three.js core) | Agrupan muchas mallas en un solo draw call | Es la solución directa al **147/150 draw calls en la autopista** de KIZAO: tráfico y multitudes con 1–3 draw calls. Combinado con atlas o array textures, también baja el número de texturas (29/32) | Gratis | Medio | **Alta** |
| [three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh) | BVH para raycast y colisiones rápidas | Raycast barato contra escenarios grandes: pies sobre el terreno, apuntado, cámara que no atraviesa paredes | Gratis (MIT) | Bajo | Media |
| [pmndrs/postprocessing](https://github.com/pmndrs/postprocessing) | Librería de post-proceso que fusiona efectos en menos pasadas | Referencia y posible sustituto de partes de nuestro post (bloom, DOF, SMAA, outline). Fusionar pasadas ahorra fill-rate en móvil | Gratis (Zlib) | Medio | Media |
| [three-vrm](https://github.com/pixiv/three-vrm) (MToon) | Carga VRM, expresiones, lookAt, spring bones y el material MToon | Ya lo usamos. Aprovechar mejor **MToon** (sombra en bandas, rim, outline por normales) para el look anime, en vez de duplicarlo en nuestro toon | Gratis (MIT) | Bajo | **Alta** |
| [three.js WebGPURenderer + TSL](https://threejs.org/docs/#manual/en/introduction/WebGPU) | Renderer WebGPU con lenguaje de shaders por nodos (TSL), con fallback a WebGL2 | A medio plazo: más partículas en GPU (fuego, explosiones), compute shaders y mejor CPU. **No migrar todavía**: basta con prototipar un efecto aislado y medir | Gratis | Alto | Baja |
| [Theatre.js](https://www.theatrejs.com) | Keyframing visual | Ya lo usamos. **Riesgo: no hay release desde 2023 ni actividad pública desde 2024.** Fijar la versión, guardar una copia local (vendoring) y no depender más de él (ver Riesgos) | Gratis (Apache 2.0 / AGPL para studio) | — | (riesgo) |
| [Spector.js](https://spector.babylonjs.com) | Captura un frame WebGL y lista cada draw call, estado y textura | Ver *qué* consume los draw calls y las texturas en una escena concreta, sin adivinar | Gratis (MIT) | Bajo | **Alta** |

---

## 5. Audio y sincronía

| Herramienta | Qué hace | Cómo nos ayuda | Coste/licencia | Esfuerzo | Prioridad |
|---|---|---|---|---|---|
| [Beat This!](https://github.com/CPJKU/beat_this) (CPJKU, ISMIR 2024) | Tracker de beats **y downbeats** con red neuronal, de lo mejor del estado del arte. También existe una versión ONNX/WebGPU de la comunidad | Beats y compases más fiables que nuestro análisis JS en canciones difíciles. Los downbeats nos dan el "1" del compás para coreografía y cues | Gratis (MIT) | Bajo (CLI Python o Colab) | **Alta** |
| [Demucs](https://github.com/adefossez/demucs) / [Ultimate Vocal Remover](https://github.com/Anjok07/ultimatevocalremovergui) | Separa la canción en stems (voz, batería, bajo, resto) | Sincronizar por instrumento: golpes de pelea con la batería, bocas con la voz, efectos con el bajo. **El repo de Meta está archivado desde 2025**. El fork del autor sigue con mantenimiento mínimo. UVR es una GUI fácil para no programadores | Gratis (MIT) | Bajo | **Alta** |
| [Sonic Visualiser](https://www.sonicvisualiser.org) + Vamp plugins | Ver el audio, anotar marcas a mano y lanzar análisis de beats y onsets | Revisar y corregir a ojo los beats calculados y exportar marcas en CSV a cues. Herramienta ideal para diseñadores | Gratis (GPL) | Bajo | **Alta** |
| [Essentia](https://essentia.upf.edu) (Python) / [Essentia.js](https://mtg.github.io/essentia.js/) | Librería completa de análisis musical (ritmo, tonalidad, onsets, energía) | Extraer tonalidad, energía y secciones para guiar intensidad y color. La versión JS tiene pocas releases recientes, así que para análisis offline mejor la de Python | Gratis (AGPL; licencia comercial disponible) | Medio | Media |
| [librosa](https://librosa.org) | Análisis de audio en Python (onsets, espectros, segmentación) | Scripts offline a medida, por ejemplo para detectar secciones o picos de energía y mapearlos a transiciones | Gratis (ISC) | Medio | Media |
| [aubio](https://aubio.org) | Detección de onsets, pitch y tempo en C/Python con CLI | Onsets rápidos por línea de comandos para efectos puntuales | Gratis (GPL) | Bajo | Baja |
| [madmom](https://github.com/CPJKU/madmom) | Clásico de beat y downbeat tracking (DBN) | Referencia. Tiene problemas de compatibilidad con Python moderno; Beat This! lo sustituye | Gratis (BSD) | Medio | Baja |

---

## 6. Rendimiento y QA

| Herramienta | Qué hace | Cómo nos ayuda | Coste/licencia | Esfuerzo | Prioridad |
|---|---|---|---|---|---|
| [stats-gl](https://github.com/RenaudRohlinger/stats-gl) | Overlay de FPS, tiempo de CPU y **tiempo de GPU real** (timer queries) para WebGL2 y WebGPU, compatible con three.js | Responde a "no podemos medir fps reales": el tiempo de GPU por frame no depende del throttling de rAF. Se integra como overlay de debug con `?perf` | Gratis (MIT) | Bajo | **Alta** |
| Depuración remota en dispositivo real: [Chrome `chrome://inspect`](https://developer.chrome.com/docs/devtools/remote-debugging) (Android) y [Safari Web Inspector](https://developer.apple.com/documentation/safari-developer-tools/inspecting-ios) (iOS) | DevTools completos (Performance, memoria) conectados a un móvil por USB | La forma más barata y fiable de medir en móvil de verdad. Montar un "kit de dispositivos" con un Android de gama media y un iPhone antiguo | Gratis | Bajo | **Alta** |
| [Chrome DevTools Performance](https://developer.chrome.com/docs/devtools/performance) | Perfil de CPU y GPU, frames, long tasks | Encontrar picos (GC, carga de assets en mitad de la pieza, shaders que compilan tarde) | Gratis | Bajo | Media |
| [BrowserStack](https://www.browserstack.com) / [LambdaTest](https://www.lambdatest.com) | Navegadores en móviles reales en la nube | Comprobar en muchos modelos que la pieza arranca, se ve y suena (sobre todo iOS Safari). Para medir fps finos vale más el dispositivo físico | De pago, con prueba: ver web | Bajo | Media |
| [Playwright](https://playwright.dev) | Automatiza navegadores (Chromium, WebKit, Firefox), capturas y vídeo | Regresión visual: capturar frames en tiempos fijos de la canción y compararlos con la versión anterior. También sirve para correr los "jugadores simulados" en headless y para generar share cards | Gratis (Apache 2.0) | Medio | **Alta** |
| [Lighthouse](https://developer.chrome.com/docs/lighthouse) / [WebPageTest](https://www.webpagetest.org) | Auditorías de carga (peso, tiempo hasta interactivo) | Vigilar el tiempo de arranque desde el enlace en 4G, que es lo primero que nota el jugador | Gratis (WPT tiene plan de pago) | Bajo | Media |

> **Nota:** Firebase Test Lab está pensado para apps nativas y no nos aporta nada frente a BrowserStack o los dispositivos propios.

---

## 7. Referencia y análisis de vídeo

| Herramienta | Qué hace | Cómo nos ayuda | Coste/licencia | Esfuerzo | Prioridad |
|---|---|---|---|---|---|
| [ffmpeg](https://ffmpeg.org) | Navaja suiza de vídeo | Extraer fotogramas de la referencia a tiempos exactos (`-ss`), montar comparativas lado a lado (`hstack`) o superpuestas (`blend`) entre nuestra captura y el original, y detectar cortes (`select='gt(scene,0.3)'`) | Gratis | Bajo | **Alta** |
| [PySceneDetect](https://www.scenedetect.com) | Detecta cortes de plano y exporta una lista con tiempos | El desglose de planos (*shot breakdown*) del videoclip original sale en minutos y se convierte directamente en "shots" del Studio | Gratis (BSD) | Bajo | **Alta** |
| [mpv](https://mpv.io) | Reproductor con avance frame a frame, zoom y bucles A-B | Estudiar la referencia fotograma a fotograma (TENTACIÓN, KIZAO) con el tiempo exacto en pantalla | Gratis | Bajo | Media |
| [DaVinci Resolve](https://www.blackmagicdesign.com/products/davinciresolve) | Editor y etalonaje profesional (versión gratuita) | Montar la referencia contra nuestra captura en timeline, marcar planos y sacar LUTs para nuestro *grade* | Gratis / Studio de pago | Medio | Media |
| [Kyno](https://lesspain.software/kyno/) | Visor y organizador de media | Revisar y anotar mucho material de referencia. Desde que lo compró Signiant tiene poco desarrollo (v1.9 en 2025) | De pago: ver web | Bajo | Baja |

> **Recomendación propia:** añadir al Studio un **overlay de referencia** (un `<video>` semitransparente, sincronizado con el reloj de la canción, en modo *onion-skin*). Es la herramienta con mejor relación esfuerzo/impacto para recrear piezas fieles a una referencia.

---

## 8. Hosting, distribución y analítica

| Herramienta | Qué hace | Cómo nos ayuda | Coste/licencia | Esfuerzo | Prioridad |
|---|---|---|---|---|---|
| [Cloudflare R2](https://www.cloudflare.com/developer-platform/products/r2/) | Almacenamiento de objetos sin coste de salida | Sacar audio, GLB y VRM pesados del repo. GitHub Pages recomienda sitios de menos de 1 GB y tiene un límite blando de ancho de banda, y la descarga de assets es nuestro mayor consumo | Tier gratuito y luego por GB: ver web | Medio | Media |
| [Cloudflare Workers (static assets)](https://developers.cloudflare.com/workers/static-assets/) / Pages | Hosting estático en CDN global, con previews por rama | Alternativa a GitHub Pages con previews por PR y cabeceras configurables (caché, COOP/COEP). Cloudflare empuja ahora Workers como plataforma principal | Gratis para estáticos: ver web | Medio | Baja |
| [Plausible](https://plausible.io) / [Umami](https://umami.is) | Analítica sin cookies y respetuosa con la privacidad (Plausible está alojado en la UE) | Medir cuánta gente abre, empieza y termina cada pieza sin banner de cookies. Funnel sencillo con eventos | Plausible de pago (ver web). Umami es open source y se puede autoalojar o usar su cloud | Bajo | **Alta** |
| [PostHog](https://posthog.com) | Analítica de producto: funnels, eventos, session replay | Analizar las partidas a fondo: dónde fallan, en qué fase abandonan y la dificultad real frente a la simulada. Necesita consentimiento si se activa el replay | Tier gratuito generoso: ver web | Medio | Media |
| [Sentry](https://sentry.io) | Captura de errores JS en producción | Saber cuándo una pieza falla en un móvil concreto (contexto WebGL perdido, VRM que no carga) sin que nadie nos lo cuente | Plan Developer gratis: ver web | Bajo | **Alta** |
| Share cards (Open Graph) generadas con Playwright en `build.py` | Imagen `og:image` por pieza a partir de un frame del visualizer | Enlaces atractivos en WhatsApp, X o Instagram, que es nuestro canal principal de distribución | Gratis | Bajo | Media |

---

## 9. IA y productividad del equipo

| Herramienta | Qué hace | Cómo nos ayuda | Coste/licencia | Esfuerzo | Prioridad |
|---|---|---|---|---|---|
| [Claude Code](https://docs.claude.com/en/docs/claude-code) (skills, subagentes, hooks, MCP) | Agentes de código con flujos reutilizables | Convertir en **skills** las tareas que se repiten (importar VRM, optimizar asset, medir clip, ajustar dificultad). Así las sesiones son más cortas y menos dependientes de la memoria de cada uno | Suscripción: ver web | Bajo | **Alta** |
| [Playwright MCP](https://github.com/microsoft/playwright-mcp) | Permite a los agentes controlar un navegador real | Que los agentes prueben el Studio en un Chromium con la ventana en foco o headless, sin el throttling del navegador integrado | Gratis | Bajo | Media |
| [Blender MCP](https://github.com/ahujasid/blender-mcp) | Conecta un agente con Blender | Automatizar tareas de Blender (sentar personajes, añadir huesos de prop, exportar en lote). Proyecto comunitario: revisar madurez antes de depender de él | Gratis (MIT) | Medio | Baja |
| [Adobe Firefly](https://www.adobe.com/products/firefly.html) / [ComfyUI](https://www.comfy.org) | Generación de imagen para concept art y texturas | Concept art y texturas de fondo (carteles, cielos, decals). Firefly se vende como apto para uso comercial; con ComfyUI, la licencia depende del modelo | Ver web | Medio | Media |
| Plantillas de Notion | Fichas estándar por pieza: referencia, desglose de planos, lista de assets con licencia, presupuesto de rendimiento, checklist de QA | Menos tiempo perdido al arrancar cada pieza y licencias documentadas desde el principio | Incluido | Bajo | Media |

---

## Alternativas de motor (para comparar, no para migrar)

- **[PlayCanvas](https://playcanvas.com)**: motor web open source con editor colaborativo de pago y muy optimizado para móvil. *Veredicto:* la mejor referencia para "editor no-code + web". Merece la pena copiar ideas de su editor, no migrar.
- **[Needle Engine](https://needle.tools)**: exporta escenas de Unity o Blender a three.js. *Veredicto:* habría acortado el port de TENTACIÓN desde Unity, pero tiene licencia por puesto y otro runtime. Útil solo como puente puntual para importar escenas.
- **[Babylon.js](https://www.babylonjs.com)**: motor web completo de Microsoft con un gran inspector y herramientas. *Veredicto:* sólido, pero cambiar no resuelve ninguno de nuestros problemas y perderíamos todo el runtime.
- **[react-three-fiber](https://r3f.docs.pmnd.rs)**: three.js con React. *Veredicto:* su ecosistema (drei, postprocessing, r3f-perf) es una buena fuente de piezas sueltas, pero no encaja con nuestro runtime sin build.
- **Unity / Godot (export web)**: *Veredicto:* arranque pesado y peor experiencia en iOS cuando se abre desde un enlace. Descartados para el formato ludoclip.

---

## Top 10 para empezar ya

1. **stats-gl + depuración remota en móviles reales.** Es lo que más nos falta: medir el tiempo real de GPU y fps en un Android de gama media y en un iPhone. *Primer paso:* añadir stats-gl con `trackGPU` como overlay detrás de `?perf` en el player y comprar o designar dos dispositivos de prueba.
2. **glTF Transform (+ Meshopt + KTX2) como paso obligatorio del pipeline.** Ataca a la vez el peso, las texturas (29/32) y parte de los draw calls. *Primer paso:* un `tools/optimize-asset` que ejecute `gltf-transform optimize --compress meshopt --texture-compress ktx2` y comparar el antes y el después en la autopista de KIZAO.
3. **BatchedMesh / InstancedMesh para tráfico y multitudes.** Es la salida directa al 147/150 de la autopista. *Primer paso:* crear un prefab "tráfico instanciado" que dibuje todos los coches de un modelo en un solo draw call y medirlo con Spector.js.
4. **Spector.js.** Para saber exactamente qué gasta los draw calls y las texturas antes de optimizar a ciegas. *Primer paso:* capturar un frame de la autopista de KIZAO y listar los 20 draw calls más prescindibles.
5. **Beat This! + Sonic Visualiser.** Beats y downbeats fiables, y una herramienta visual para que un diseñador los revise y corrija. *Primer paso:* pasar las canciones de KIZAO y TENTACIÓN por Beat This!, cargar el resultado en Sonic Visualiser y comparar con nuestro análisis actual.
6. **Demucs / UVR (stems).** Abre la sincronía por instrumento (golpes con la batería, bocas con la voz). *Primer paso:* separar los stems de KIZAO y generar onsets solo de la batería para cuadrar la pelea.
7. **Rokoko Vision (mocap con el móvil) + Cascadeur.** Coreografías exactas a partir de la referencia y pies sin *skating*. *Primer paso:* grabar 10 segundos de la pelea de KIZAO, procesarlos en Rokoko Vision, limpiar los contactos en Cascadeur y comparar con el clip de Mixamo actual.
8. **ffmpeg + PySceneDetect + overlay de referencia en el Studio.** Recrear una referencia deja de ser un trabajo artesanal. *Primer paso:* sacar con PySceneDetect la lista de planos del videoclip de KIZAO y montar un comparativo `hstack` de nuestra captura contra el original.
9. **Rhubarb Lip Sync → expresiones VRM.** Bocas de grito y frases sin animarlas a mano. *Primer paso:* pasar el stem de voz de un grito por Rhubarb y escribir el mapeo de las formas A–H a `aa/ih/ou/ee/oh` como cue.
10. **Sentry + Plausible/Umami.** Saber si las piezas fallan y si la gente las termina. *Primer paso:* añadir el snippet de Sentry y tres eventos (abrir, empezar, terminar) al player compartido.

**Extra (sin coste):** fijar la versión de **Theatre.js** y guardar una copia local, y convertir en skills de Claude Code los procesos que ya repetimos.

---

## Licencias y riesgos

**Assets generados con IA**
- Los derechos de uso comercial dependen del plan. En Meshy, Tripo y Rodin, el tier gratuito suele tener restricciones o pedir atribución (CC BY). Usar planes de pago para cualquier pieza pública y guardar captura de los términos vigentes el día de la generación.
- En muchas jurisdicciones lo generado por IA puede no estar protegido por copyright, así que no se puede asumir exclusividad sobre esos assets.
- **Hunyuan3D 2.0: su licencia comunitaria excluye la UE y el Reino Unido.** Siendo un estudio en España, no debemos usarla. TRELLIS (MIT) no tiene esa restricción, aunque conviene revisar las dependencias.
- Con ComfyUI o Stable Diffusion, la licencia depende de cada checkpoint (algunos prohíben uso comercial o superar cierta facturación).

**Música y adaptaciones fan**
- KIZAO es una adaptación fan de un videoclip y de una canción con derechos. En España y la UE no existe un "fair use" amplio como en EE. UU. y las excepciones (parodia, cita) son estrechas. Publicar la canción completa y una recreación del videoclip requiere **permiso del sello o del artista** o tratarlo como pieza privada o de portfolio sin difusión.
- La misma cautela aplica a personajes de anime reconocibles: el riesgo es de marca y de derechos de autor, no solo musical.

**Mixamo**
- Personajes y animaciones royalty-free para uso personal y comercial, según la FAQ de Adobe. Hay que contar con caídas del servicio (junio de 2025), así que conviene archivar los clips en local.

**ActorCore / AccuRIG**
- El auto-rig es gratuito, pero **según CG Channel, las motions de ActorCore solo se pueden usar dentro de AccuRIG**. Leer el EULA antes de exportar motions a nuestras piezas.

**Modelos VRM**
- Cada VRM lleva **metadatos de licencia propios** (VRM 1.0: uso comercial, violencia, contenido sexual, modificación, redistribución, atribución). Las condiciones de VRoid Hub y BOOTH las fija cada autor y son vinculantes. Antes de usar un modelo, comprobar que permite: uso comercial (si monetizamos), escenas de violencia (peleas de KIZAO), modificación (nuestro `vrm-slim.js` lo modifica) y redistribución (servimos el fichero públicamente).
- Recomendación: un registro de licencias por pieza (en la plantilla de Notion) con el enlace al modelo y una captura de sus términos.

**Dependencias**
- **Theatre.js**: sin releases desde 2023. Guardar una copia local, fijar la versión y tener un plan B (nuestras propias curvas de keyframes en `piece.json`).
- **Demucs**: el repo original está archivado y el fork del autor tiene mantenimiento mínimo. Funciona, pero hay que fijar versiones de PyTorch.
- **Essentia.js**: pocas releases recientes. Usar Essentia en Python para el análisis offline.
- **CDN de three.js**: fijar las versiones exactas en el import map, como ya hacemos.

---

## Fuentes

- Blender: https://www.blender.org · VRM Add-on for Blender: https://vrm-addon-for-blender.info
- VRoid Studio: https://vroid.com/en/studio · VRoid Hub: https://hub.vroid.com · BOOTH: https://booth.pm
- Kenney: https://kenney.nl · Quaternius: https://quaternius.com · Poly Pizza: https://poly.pizza · Sketchfab: https://sketchfab.com · Poly Haven: https://polyhaven.com · ambientCG: https://ambientcg.com
- Meshy: https://www.meshy.ai · Tripo: https://www.tripo3d.ai · Rodin: https://hyper3d.ai · Comparativa de precios 3D IA (nov. 2026): https://www.3daistudio.com/3d-generator-ai-comparison-alternatives-guide/ai-3d-generator-pricing-compared
- Hunyuan3D 2.0 (licencia): https://huggingface.co/tencent/Hunyuan3D-2/blob/main/LICENSE · TRELLIS: https://github.com/microsoft/TRELLIS
- Cascadeur (planes): https://cascadeur.com/plans · Cascadeur 2025.1: https://www.cgchannel.com/2025/04/nekki-releases-cascadeur-2025-1-with-ai-based-inbetweening/
- Rokoko Vision: https://www.rokoko.com/products/vision · Rokoko precios: https://rokoko.com/pricing/
- Move One precios: https://docs.move.ai/knowledge/move-one-pricing · DeepMotion: https://www.deepmotion.com · Plask: https://plask.ai/pricing
- Mixamo FAQ: https://helpx.adobe.com/creative-cloud/faq/mixamo-faq.html · Caída de Mixamo en 2025: https://community.adobe.com/t5/mixamo-discussions/mixamo-login-amp-download-broken-due-to-outdated-account-url/m-p/15378115
- AccuRIG 2.0: https://www.cgchannel.com/2025/07/rig-and-animate-3d-characters-for-free-with-accurig-2-0/
- Rhubarb Lip Sync: https://github.com/DanielSWolf/rhubarb-lip-sync · Auto-Rig Pro: https://superhivemarket.com/products/auto-rig-pro
- glTF Transform: https://gltf-transform.dev · meshoptimizer/gltfpack: https://meshoptimizer.org/gltf/ · KTX-Software: https://github.com/KhronosGroup/KTX-Software · glTF Validator: https://github.khronos.org/glTF-Validator/ · gltf.report: https://gltf.report
- three.js docs: https://threejs.org/docs/ · three-mesh-bvh: https://github.com/gkjohnson/three-mesh-bvh · pmndrs/postprocessing: https://github.com/pmndrs/postprocessing · three-vrm: https://github.com/pixiv/three-vrm
- Theatre.js releases: https://www.theatrejs.com/docs/0.5/releases · repo: https://github.com/theatre-js/theatre
- Spector.js: https://spector.babylonjs.com · stats-gl: https://github.com/RenaudRohlinger/stats-gl
- Beat This!: https://github.com/CPJKU/beat_this · paper: https://arxiv.org/abs/2407.21658
- Demucs (fork mantenido): https://github.com/adefossez/demucs · repo archivado: https://github.com/facebookresearch/demucs · UVR: https://github.com/Anjok07/ultimatevocalremovergui
- Sonic Visualiser: https://www.sonicvisualiser.org · Essentia: https://essentia.upf.edu · Essentia.js: https://github.com/MTG/essentia.js · librosa: https://librosa.org · aubio: https://aubio.org · madmom: https://github.com/CPJKU/madmom
- Chrome remote debugging: https://developer.chrome.com/docs/devtools/remote-debugging · Safari Web Inspector: https://developer.apple.com/documentation/safari-developer-tools/inspecting-ios
- BrowserStack: https://www.browserstack.com · LambdaTest: https://www.lambdatest.com · Playwright: https://playwright.dev · Playwright MCP: https://github.com/microsoft/playwright-mcp · Lighthouse: https://developer.chrome.com/docs/lighthouse · WebPageTest: https://www.webpagetest.org
- ffmpeg: https://ffmpeg.org · PySceneDetect: https://www.scenedetect.com · mpv: https://mpv.io · DaVinci Resolve: https://www.blackmagicdesign.com/products/davinciresolve · Kyno 1.9 (2025): https://digitalproduction.com/2025/09/19/kyno-update-still-alive-still-useful/
- Cloudflare R2: https://www.cloudflare.com/developer-platform/products/r2/ · Workers static assets / migración desde Pages: https://developers.cloudflare.com/workers/static-assets/migrate-from-pages/
- Plausible: https://plausible.io · Umami: https://umami.is · PostHog: https://posthog.com · Sentry: https://sentry.io
- Claude Code: https://docs.claude.com/en/docs/claude-code · Blender MCP: https://github.com/ahujasid/blender-mcp · Adobe Firefly: https://www.adobe.com/products/firefly.html · ComfyUI: https://www.comfy.org
- PlayCanvas: https://playcanvas.com · Needle Engine: https://needle.tools · Babylon.js: https://www.babylonjs.com · react-three-fiber: https://r3f.docs.pmnd.rs
