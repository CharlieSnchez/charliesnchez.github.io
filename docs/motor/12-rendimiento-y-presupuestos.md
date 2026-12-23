# 12 · Rendimiento y presupuestos

Cada pieza declara un **tier** de presupuesto (`low`, `mid`, `high`) que fija límites de draw calls, triángulos, texturas, geometrías, tiempo de fotograma y resolución. Con `?debug` un medidor los muestra en vivo; en juego, el motor se adapta solo (quita efectos y baja la resolución) si el dispositivo no llega.

Ver también: `10-look-y-postproceso.md` · `13-web-publicacion-y-previews.md` · `15-flujo-de-trabajo-y-pruebas.md`

---

## 1. Tiers (`engine/perf.js → TIERS`)

| Tier | drawCalls | triángulos | texturas | geometrías | frameMs | dprMax | dprTouch | maxMB (descarga) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `low` | 60 | 80 000 | 12 | 80 | 33,3 (30 fps) | 1.25 | 1.25 | 5 |
| `mid` | 150 | 300 000 | 32 | 250 | 16,7 (60 fps) | 2 | 1.5 | 12 |
| `high` | 400 | 1 500 000 | 64 | 600 | 16,7 | 2 | 2 | 25 |

- `dprMax` limita la resolución (devicePixelRatio) en escritorio; `dprTouch` en dispositivos táctiles.
- El tier `low` desactiva el bloom.
- Las texturas propias del posproceso (destinos de render) no cuentan.

### Dónde se declara (atención: hay dos sitios)
| Sitio | Lo usa | Para |
| --- | --- | --- |
| `piece.json → budget` (`{ "tier": "high" }`, límites sueltos opcionales) | El reproductor en runtime (`player.js` lee `doc.budget`) | Medidor, DPR, bloom, adaptación. |
| `experiences/catalog.json → budget` (`{ "tier": "mid", "maxMB": 8 }`) | `tools/build.py` | **Error de build** si el peso de la carpeta de la pieza (todos sus archivos en disco, o el `bundle.enc`) supera `maxMB` (por defecto el del tier: 5 / 12 / 25 MB). El deploy falla con ese mensaje. |

> `perf.js` tiene una función `loadBudget` que leería el catálogo, pero el reproductor no la usa. Mantén ambos valores coherentes a mano. Ejemplo actual: KIZAO dice `high` en `piece.json` y `mid` / 8 MB en el catálogo.

## 2. El medidor (`?debug`)

Añade `?debug` a la URL de la pieza (o el Studio). Muestra cada fotograma, en verde/ámbar/rojo respecto al presupuesto:
- draw calls, triángulos, texturas, geometrías, tiempo de fotograma (p50/p90), DPR actual y nivel de efectos;
- "CARGA MÁX": los picos medidos desde el arranque.

Además, `window.__player` queda expuesto (ver `15-flujo-de-trabajo-y-pruebas.md`) y el arranque registra `[warmUp] N cuts…`.

## 3. Adaptación automática (en juego)

La calidad tiene escalones (`perf.steps`). Primero se quita lo que menos se nota:

| Nivel | Suavizado de bordes | Efectos | Resolución |
| --- | --- | --- | --- |
| 0 | 4 muestras | todos | completa |
| 1 | 2 | todos | completa |
| 2 | 2 | sin motion blur, profundidad de campo ni similares | completa |
| 3 y más | 2 | igual que el 2 | baja de 0,25 en 0,25, hasta el mínimo |

- **Cuándo cambia**: si va lento durante 1,5 s, baja un nivel; si le sobra tiempo durante 5 s, sube uno. Si al subir vuelve a ir lento, espera cada vez más antes de probar otra vez (hasta 4 minutos).
- **Qué mide**: el tiempo real de trabajo de la CPU y de la GPU (`EXT_disjoint_timer_query_webgl2`, donde existe), no solo el tiempo entre fotogramas. En una pantalla de 60 Hz el fotograma nunca baja de 16,7 ms, así que con eso solo no se sabría si sobra tiempo.
- No cuenta las pausas de más de 200 ms (pestaña tapada) ni las transiciones.
- **Recuerda el nivel** de cada pieza durante 14 días (`localStorage`, `ludo.quality:<slug>`), para no empezar a tirones en un equipo lento.
- Para probar un nivel a mano: `__player.perf.adaptive = false; __player.perf.setLevel(2)`.

## 4. Carga y precalentado (`warmUp`)

- **Descargas a la vez**: `boot.js` pide three.js y los módulos del motor desde el principio; `piece.json`, `cues.json` y el análisis se bajan en paralelo.
- **Recorrido**: el reproductor pasa la canción entera a pasos rápidos, una vez jugando y otra perdiendo. Solo evalúa los bindings que hacen falta para saber qué se ve (`bindings.essential`). Cada combinación nueva de luces y entidades es un «momento», y se piden sus programas, que se compilan en paralelo.
- **La carga solo espera a los primeros 20 s** de la pieza. Los demás momentos se preparan en la pantalla de título y, poco a poco, mientras se juega, empezando por el más próximo (`warmNext`). La espera tiene un tope de 4 s (en el Studio, ninguna): lo que no esté listo sigue preparándose después. Mientras el jugador tiene el control, solo se dibuja lo que hará falta en los 8 s siguientes.
- Cada momento se dibuja una vez en una imagen de 8×8 píxeles: algunos controladores no terminan el trabajo hasta que se dibuja.
- Un `mirrorFloor` necesita programas propios para lo que refleja; también se preparan.

### Menos trabajo por fotograma
- **Composite a medida**: `post.js` compila el último paso solo con los efectos que están activos. Hasta que está listo, dibuja con el completo, que da la misma imagen.
- **Transiciones en vivo**: el plano que sale se dibuja al 60 % de resolución.
- **Fórmulas**: `expr.js` convierte cada una en una sola función de JavaScript.
- **Lo oculto no se recalcula**: la escena se salta las posiciones de todo lo que tiene `visible` a 0 (huesos, piezas de coches). Quien necesite el sitio de algo oculto debe pedirlo (`getWorldPosition`, `updateWorldMatrix(true, false)`), no leer `matrixWorld` a secas.
- **Sombras a la medida**: `moonLight.shadowDetail` (metros por píxel, 0 = apagado) usa un mapa más pequeño cuando `reach` es corto. Con 0,016 y `reach` 8 baja de 2048 a 1024.
- **Ciudades sin sombra**: `street.shadows: false` para una ciudad que queda debajo o detrás, donde nadie ve la sombra que proyecta.
- **`roadside`**: farolas, líneas y carteles van en una sola malla por material.

## 5. Costes medidos (ENGINE.md, Iris Xe)

| Elemento | Coste aproximado |
| --- | --- |
| Look (bloom + gradación), 2000×1125 | +1,5–1,7 ms |
| Profundidad de campo, 1536×1152 | ≈ 1,4 ms |
| Motion blur | ≈ 0,4 ms |
| Composite completo → a medida (Tentación, 1920×1080) | 4,5 ms → 2,0–2,4 ms |
| Suavizado de bordes, 4 → 2 muestras (1920×1080) | −2 ms |
| Composite sin efectos (copia) | ≈ el MSAA del lienzo |
| Lo oculto sin recalcular (KIZAO, 3000 objetos) | −2 ms |
| Mapa de sombras 2048 → 1024 (KIZAO, `reach` 8) | −3 a −5 ms |
| Sombra de una ciudad entera bajo la autopista (KIZAO) | −2 a −4 ms |
| Avatares KIZAO tras atlas | ~430 → ~255 draw calls, ~270 → ~12 texturas |
| Cara VRoid tras `vrm-slim` | ~2,7 MB → ~0,2 MB |

## 6. Buenas prácticas

- **Instancia**: usa los prefabs instanciados (`scatter`, `motes`, `streaks`, `debris`, `blockGrid`, `fire`) en lugar de muchas `primitive`.
- **Oculta** lo que no se ve en cada plano (`visible` con una fórmula sobre `shot` o `t`): no cuesta draw calls.
- **Sombras**: desactívalas en props pequeños o lejanos (`shadows: false`, `castShadow: false`).
- **Texturas**: pasa los VRM por `vrm-slim` (1024 px); comprime imágenes de UI.
- **Música**: el `.mp3` cuenta en el peso que comprueba `build.py`.
- **Carpetas de trabajo**: `build.py` suma *todo* lo que hay en la carpeta de la pieza en disco, también archivos ignorados por git (p. ej. `assets/*/_src/` de KIZAO): en local el peso puede salir mucho mayor que en el deploy.
- **Prueba en el tier objetivo**: abre con `?debug` en un portátil modesto y en móvil.
- **Compara** con `?nofx` para saber cuánto cuesta el look.
