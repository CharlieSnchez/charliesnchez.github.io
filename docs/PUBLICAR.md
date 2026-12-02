# Publicar una experiencia en beastarts.tv

La web es estática (GitHub Pages). Todo lo que aparece en ella sale de **un único archivo**:
[`experiences/catalog.json`](../experiences/catalog.json). Cada experiencia tiene su página compartible en
`https://www.beastarts.tv/x/<slug>/`, que genera automáticamente `tools/build.py` en cada push a `main`.

## Probar en local

```
python tools/serve.py
```

Abre http://localhost:8791. El servidor ejecuta el build al arrancar: si `catalog.json` tiene errores,
los lista en la consola (y el deploy fallará con el mismo mensaje).

## Añadir una experiencia nueva

1. Crea la carpeta `experiences/<slug>/` con un `index.html` y todos sus recursos (rutas relativas).
   - Cada experiencia corre aislada en un iframe: puede usar WebGL, Canvas, Web Audio, vídeo, el motor que sea.
   - Debe ocupar el 100% de la ventana y adaptarse a cualquier tamaño (el reproductor decide el formato).
   - Si necesita audio, arráncalo tras un toque/clic (iOS lo exige).
2. Añade dos imágenes 16:9 (1280×720 aprox., JPG):
   - `cover.jpg` — fotograma limpio, **sin texto** (la web pone el título encima).
   - `share.jpg` — con título, para las previsualizaciones en WhatsApp/X/etc.
3. Añade la entrada en `catalog.json` (las más recientes salen primero; `featured: true` la mete en el carrusel):

```json
{
  "slug": "mi-experiencia",
  "title": "Mi Experiencia",
  "type": "Ludoclip",
  "kind": "hosted",
  "date": "2027-01-15",
  "summary": "Una frase. Sale en tarjetas y en las previsualizaciones al compartir.",
  "description": "Texto largo.\n\nLos párrafos se separan con una línea en blanco. Las URLs se convierten en enlaces.",
  "tags": ["ludoclip", "artista"],
  "input": ["touch", "keyboard"],
  "duration": "3 min",
  "accent": "#ff2a2a",
  "aspect": "16/9",
  "cover": { "image": "experiences/mi-experiencia/cover.jpg", "share": "experiences/mi-experiencia/share.jpg" },
  "entry": "experiences/mi-experiencia/index.html",
  "links": [{ "label": "Escúchala en Spotify", "url": "https://open.spotify.com/..." }],
  "credits": "Dirección: …",
  "featured": true
}
```

4. Commit + push a `main`. El workflow valida, genera las páginas y publica.

### Campos

| Campo | Obligatorio | Notas |
| --- | --- | --- |
| `slug` | sí | minúsculas-con-guiones; es la URL `/x/<slug>/`. No lo cambies tras publicar (rompe enlaces compartidos). |
| `kind` | sí | `hosted` (se juega aquí), `video` (YouTube, con `"youtube": "<id>"`), `external` (enlace fuera, con `"primary": {label,url}`). |
| `type` | sí | Etiqueta libre (Ludoclip, Gamified experience…). Crea los filtros del archivo automáticamente. |
| `date` | sí | `YYYY-MM-DD`. Ordena todo el sitio. |
| `input` | no | `touch`, `keyboard`, `mouse`, `gamepad`, `tilt`, `camera`, `microphone`, `headphones`, `head tracking`, `vr`. |
| `aspect` | no | `16/9` por defecto. Usa `9/16` para experiencias verticales. |
| `allow` | no | Permisos extra del iframe, p. ej. `["camera", "microphone"]`. |
| `accent` | no | Color de la experiencia en la web. |
| `featured` | no | Sale en el carrusel de la home. |
| `budget` | no | `{ "tier": "low" \| "mid" \| "high", "maxMB": n }`. El build falla si la experiencia pesa más. Ver [ENGINE.md](ENGINE.md). |

Para animar cámara/efectos con el sequencer (Studio) y el medidor de "carga máxima", ver [ENGINE.md](ENGINE.md).

## Experiencias con contraseña

El repositorio es **público**: el código fuente de una experiencia privada **nunca** se sube tal cual.

1. Guarda el código en `private/<slug>/` (esta carpeta está en `.gitignore`).
2. Abre http://localhost:8791/tools/protect.html, elige el slug y una contraseña (mín. 8 caracteres).
   Genera `experiences/<slug>/bundle.enc` (cifrado AES-256, clave derivada de la contraseña).
3. En `catalog.json`: `"kind": "hosted"`, `"protected": true`, `"entry": "experiences/<slug>/bundle.enc"`.
4. Comparte el enlace y la contraseña **por canales distintos**.

Para cambiar la contraseña o actualizar la experiencia, vuelve a generar el `bundle.enc`: quien la tuviera
desbloqueada tendrá que introducir la contraseña de nuevo. Guarda las contraseñas en vuestro gestor de
contraseñas (no en el repo). La portada, el título y la descripción **sí son públicos**.

Límites: el visitante descarga y descifra el bundle entero antes de jugar, así que mantenlo ligero (< 25 MB).
Los navegadores en modo privado sin Service Workers (p. ej. Firefox privado) no pueden abrir previews privados.

## Estructura

```
index.html                 Home: carrusel de destacadas + archivo con buscador
about.html                 Portfolio anterior (About / Contact)
experiences/catalog.json   Fuente de verdad
experiences/<slug>/        Cada experiencia (o su bundle.enc)
assets/                    CSS/JS compartido (site, watch, vault)
sw.js                      Sirve las experiencias privadas desbloqueadas desde /vault/<slug>/
tools/build.py             Genera /x/<slug>/, sitemap.xml y 404.html (no se edita lo generado)
tools/templates/watch.html Plantilla de la página de cada experiencia
tools/serve.py             Servidor local
tools/protect.html         Cifrador de experiencias privadas
private/                   Fuentes privadas (NO se suben)
```
