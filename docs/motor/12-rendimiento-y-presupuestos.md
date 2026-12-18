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

| Condición (p90 del tiempo de fotograma) | Acción |
| --- | --- |
| > 1,2 × `frameMs` durante 1,5 s | Primero baja los efectos a nivel 1 (sin motion blur ni profundidad de campo). |
| Sigue por encima | Baja el DPR en pasos de 0,25 hasta un mínimo de 0,75. |
| < 0,75 × `frameMs` durante 4 s | Sube el DPR un paso. |
| < 0,75 × `frameMs` durante 6 s | Vuelve a efectos completos (nivel 2). |

## 4. Precalentado (`warmUp`)

Al cargar, antes de la pantalla de título, el reproductor salta a cada cue de plano, compila los shaders de lo visible y sube las texturas a la GPU, para que ningún corte tartamudee la primera vez. Precarga además todos los modelos de la pieza.

## 5. Costes medidos (ENGINE.md, Iris Xe)

| Elemento | Coste aproximado |
| --- | --- |
| Look (bloom + gradación), 2000×1125 | +1,5–1,7 ms |
| Profundidad de campo, 1536×1152 | ≈ 1,4 ms |
| Motion blur | ≈ 0,4 ms |
| Composite sin efectos (copia) | ≈ el MSAA del lienzo |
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
