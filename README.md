# SAYED · Cinematic Portfolio

Plain HTML, CSS and vanilla JavaScript with GSAP + ScrollTrigger (ScrollToPlugin is used only for smooth nav clicks).
No frameworks, no build step, no CDN requests: GSAP and both fonts are bundled locally.

Open `index.html` through any local server (for example `python3 -m http.server`) or upload the folder to any static host.

## Structure
- `index.html`  Hero, About, Skills, Projects, Journey, Contact
- `css/style.css`  Design tokens at the top. Base = phone / tablet-portrait layout, one `@media` block = laptop / desktop layout
- `js/main.js`  The camera, the sticky hero shot, scroll-scrubbed reveals, navigation
- `img/hero.webp`  IMAGE 2, the only portrait on the site (1024 × 1535, same pixels as your PNG, smaller download)
- `img/icons/*.svg`  Placeholder icons for the Contact links. Replace each file with your own icon (same file name), or change the `src` in `index.html`
- `img/hero.png`  Your original transparent PNG, kept as the source file. It is not loaded by the page

## Edit your content
Search `index.html` for `<!-- EDIT -->`: introduction, the three close-up cards, biography, skills, project descriptions, journey steps, and every contact link (Email, WhatsApp, LinkedIn, GitHub, Instagram).

## The portrait never deforms
The portrait is one fixed `<img>` with its natural 1024:1535 ratio (`width:auto` + `aspect-ratio`). The camera in `js/main.js` only applies `translate()` and ONE uniform `scale()` to the whole image, so nothing can stretch or squeeze.
If you swap the portrait, update `AR` (width / height) and the `FACE` focus point at the top of `main.js`, and the `aspect-ratio` on `.portrait` in the CSS.

## Camera shots (js/main.js → SHOTS)
Each shot is `shot(height, focus, screenX, screenY, extras)`:
- `height`  portrait height in viewport-heights (the zoom)
- `focus`   the point in the image the camera looks at (`FACE` or `FEET`)
- `screenX / screenY`  where that point sits on screen (0 to 1)

| Scroll | Shot |
| --- | --- |
| Hero | wide portrait, then a dolly-in to the sunglasses close-up with three cards |
| About | content left, portrait moves right |
| Skills | content right, portrait moves left and pushes in |
| Projects | content left, portrait right with a slow push-in |
| Journey | content right, portrait left |
| Contact | content left, portrait right, camera pulls back |

### Zoom variations between sections
`TRAVEL` (just under `SHOTS`) holds one number per move between sections. Above 1 the camera punches in while it crosses the screen, below 1 it pulls out, 1 is a plain glide.

### Gap between sections on phones
In `css/style.css`, the two `var(--vh)` numbers on `.scene` set the space above and below each section.

There are two sets: `wide` (desktop) and `stack` (phones / portrait tablets). Every section has a start and an end shot, so the camera keeps drifting while you read and glides to the next framing between sections. Everything is tied to the scroll position, so scrolling backwards replays it in reverse.

## What changed in this version
- Loader removed completely. The site opens on the Hero.
- The two red vertical lines beside the close-up were removed, along with the clipping window they belonged to.
- The portrait was being forced into an 856:1024 box (which squeezed it). It now always keeps its natural ratio.
- New sections: Skills, Projects, Journey, Contact.
- Latest: footer removed, zoom-in / zoom-out variations added to every left-right camera move, smaller gaps between sections on phones, image placeholders for the Contact icons.

## Notes
- Only `transform` and `opacity` are animated. Cards use no backdrop blur. Only the navbar does.
- `prefers-reduced-motion`: slide-in reveals are switched off and the camera follows the scroll with minimal easing.
