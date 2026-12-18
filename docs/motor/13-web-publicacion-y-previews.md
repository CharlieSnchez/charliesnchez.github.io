# 13 · Web, publicación y previews

La web beastarts.tv es estática (GitHub Pages) y todo lo que muestra sale de `experiences/catalog.json`. `tools/build.py` valida el catálogo y genera la página compartible de cada experiencia; un push a `main` despliega. Las piezas del motor pueden mostrarse en vivo como preview (visualizer) sin corte respecto a su portada.

Ver también: `02-anatomia-de-una-pieza.md` · `12-rendimiento-y-presupuestos.md` · `15-flujo-de-trabajo-y-pruebas.md` · `docs/PUBLICAR.md` (guía original)

---

## 1. Mapa de la web

| Ruta | Qué es |
| --- | --- |
| `/` (`index.html`) | Home: carrusel de destacadas (`featured`) con botón Play (abre el **teatro**, `assets/theatre.js`) + archivo con buscador y filtros por `type`. |
| `/x/<slug>/` | Página compartible de cada experiencia (generada; `<title>` y etiquetas OG reales para previsualizaciones), con reproductor y relacionadas. |
| `/experiences/<slug>/` | La pieza en sí (se carga en un iframe). |
| `/about.html` | Portfolio anterior. |
| `/vault/<slug>/` | Experiencias privadas desbloqueadas, servidas por el Service Worker `sw.js`. |
| `sitemap.xml`, `404.html` | Generados. |

El **teatro** reproduce una experiencia donde estás: pantalla completa en móvil, casi toda la pantalla en escritorio; la pieza abre en su propio menú (sin autoplay) y el puntero normal reaparece mientras está abierto.

## 2. El catálogo (`experiences/catalog.json`)

```json
{
  "slug": "kizao", "title": "KIZAO", "type": "Ludoclip", "kind": "hosted", "date": "2026-12-14",
  "summary": "Una frase.", "description": "Texto largo.\n\nPárrafos con línea en blanco.",
  "tags": ["ludoclip"], "input": ["keyboard", "touch"], "duration": "3 min 40 s",
  "accent": "#c8201c", "aspect": "16/9",
  "cover": { "image": "experiences/kizao/cover.jpg", "share": "experiences/kizao/share.jpg" },
  "entry": "experiences/kizao/index.html",
  "preview": "visualizer", "budget": { "tier": "mid", "maxMB": 8 },
  "links": [], "credits": "…", "featured": true
}
```

| Campo | Obligatorio | Notas |
| --- | --- | --- |
| `slug` | sí | minúsculas-con-guiones; URL `/x/<slug>/`. No cambiarlo tras publicar. |
| `title`, `summary` | sí | |
| `type` | sí | Etiqueta libre; genera los filtros del archivo. |
| `kind` | sí | `hosted` (se juega aquí, necesita `entry`) · `video` (necesita `youtube`: id) · `external` (con `primary: { label, url }`). |
| `date` | sí | `YYYY-MM-DD`; ordena el sitio (más recientes primero). |
| `description`, `tags`, `duration`, `credits`, `links` | no | Las URLs del texto se convierten en enlaces. |
| `input` | no | `touch`, `keyboard`, `mouse`, `gamepad`, `tilt`, `camera`, `microphone`, `headphones`, `head tracking`, `vr`. |
| `aspect` | no | `16/9` por defecto; `9/16` vertical. |
| `allow` | no | Permisos extra del iframe (`["camera", "microphone"]`). |
| `accent` | no | Color en la web. |
| `featured` | no | Entra en el carrusel. |
| `hidden` | no | Fuera del sitemap y de las relacionadas. |
| `protected` | no | Privada con contraseña (`entry` → `bundle.enc`). |
| `cover.image` / `cover.share` / `cover.video` | no | Portada sin texto · imagen con título para compartir · vídeo de hover. |
| `preview` | no | `"visualizer"`: preview en vivo de una pieza del motor. |
| `budget` | no | `{ tier, maxMB }`: límite de peso de descarga (ver `12`). |

### Validación (`build.py`) — cualquier error para el deploy
- Campos obligatorios, `kind` válido, fecha ISO.
- `hosted`: `entry` existe; `protected` ⇔ `entry` termina en `.enc`; peso ≤ `budget.maxMB`.
- `video`: tiene `youtube`.
- `cover.image/video/share` existen (salvo URLs).

## 3. Probar y publicar

```
python tools/serve.py          # http://localhost:8791 (solo 127.0.0.1); ejecuta build.py al arrancar
```
1. Carpeta `experiences/<slug>/` con `index.html` y recursos (rutas relativas). Una pieza del motor tiene además `piece.json`, `cues.json`, `analysis.json`, la canción y `assets/`.
2. `cover.jpg` (16:9, ~1280×720, sin texto) y `share.jpg` (con título).
3. Entrada en `catalog.json`.
4. Commit y push a `main` → `.github/workflows/pages.yml` ejecuta `build.py`, copia el sitio con rsync (excluye `tools`, `docs`, `studio`, `private`) y publica en GitHub Pages.

Nota: el Studio (`/studio/`) y la documentación **no** se publican; solo existen en local.

### Canciones y derechos (`.gitignore`)
`experiences/*/song.*` está ignorado por defecto (las canciones con licencia nunca van al repo público). Excepciones explícitas para piezas con derechos aclarados o uso legítimo (Tentación, KIZAO). Si no, publica la pieza cifrada.

## 4. Previews en vivo (visualizer)

- En el archivo, las fichas con `"preview": "visualizer"` (y `kind: hosted`, no protegidas) cargan la pieza al pasar el ratón: `/experiences/<slug>/?visualizer&muted&hold`. Una sola a la vez; se destruye al salir. En móvil (sin hover) se ve la portada.
- **Sin corte**: la portada es el primer fotograma del visualizer. Con `&hold`, la pieza se queda quieta en ese fotograma y envía `postMessage({ bx: 'preview', ev: 'ready' })` (tras 3 fotogramas); la página la muestra encima de la portada (idénticas) y le responde `{ bx: 'preview', cmd: 'play' }`. Al salir funde de vuelta a la portada.
- **Capturar la portada**: Studio → *UI → Visualizer → Capture cover (first frame)*. Abre la pieza en `&hold`, le pide `cmd: 'poster'`, recibe `ev: 'poster', url` y guarda `experiences/<slug>/cover.jpg` (con viñeta y fundido, tal como se ve). Apunta `cover.image` ahí. Vuelve a capturarla si cambias el inicio o la escena inicial. Guarda la pieza antes.
- **Con vídeo** (`cover.video`): `cover.image` debe ser su primer fotograma exacto:
  ```
  ffmpeg -i videos/x.mp4 -frames:v 1 -vf "scale=in_color_matrix=bt709:out_color_matrix=bt601:out_range=pc" -q:v 2 experiences/x/cover.jpg
  ```
  Sin la matriz bt709 los colores no casan con los del navegador.

## 5. Experiencias privadas (vault)

El repositorio es público: el código de una experiencia privada nunca se sube en claro.
1. Fuente en `private/<slug>/` (ignorado por git).
2. `http://localhost:8791/tools/protect.html` → slug + contraseña (mín. 8 caracteres) → `experiences/<slug>/bundle.enc` (AES-256, clave derivada de la contraseña).
3. Catálogo: `"kind": "hosted"`, `"protected": true`, `"entry": "experiences/<slug>/bundle.enc"`.
4. Comparte enlace y contraseña por canales distintos.

El visitante descarga y descifra el bundle entero (mantenlo < 25 MB); `sw.js` sirve los archivos desde `/vault/<slug>/`. Navegadores privados sin Service Workers no pueden abrirlas. Portada, título y descripción sí son públicos.
