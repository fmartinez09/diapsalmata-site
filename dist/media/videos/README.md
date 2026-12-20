# Diapsalmata Video Drop-In Directory

Drop optimized looping video clips directly into this folder (`public/media/videos/`). Every slot already has a live procedural **WebGL 2** shader fallback, so the site renders completely with zero 404s when this folder is empty. As soon as a matching file is added and the site is rebuilt (`npm run build`) or served via `npm run dev`, the real clip activates automatically inside the Hero viewport, 3D Optical Plates, or Act III specimen card.

## Drop-in Filenames

| Slot | Required / Preferred | Optional WebM | Optional Poster | Recommended Subject |
| --- | --- | --- | --- | --- |
| Hero slide 1 | `hero-01.mp4` | `hero-01.webm` | `hero-01.webp` | Black holes, gravitational lensing, spacetime geometry |
| Hero slide 2 | `hero-02.mp4` | `hero-02.webm` | `hero-02.webp` | Optical bench, laser interferometry, dark-room photonics |
| Hero slide 3 | `hero-03.mp4` | `hero-03.webm` | `hero-03.webp` | Dark server racks, precision hardware, structured particle flow |
| Domain 01 · Distributed | `domain-distributed.mp4` | `domain-distributed.webm` | `domain-distributed.webp` | Data-center aisles, clock signals, ordered network topology |
| Domain 02 · Bioinformatics | `domain-bio.mp4` | `domain-bio.webm` | `domain-bio.webp` | Polarized crystal microscopy, fluorescence cells, molecular folding |
| Domain 03 · Photonics | `domain-photonics.mp4` | `domain-photonics.webm` | `domain-photonics.webp` | Prisms, fiber optics macro, coherent light beams in dark studio |
| Domain 04 · Cryptography | `domain-crypto.mp4` | `domain-crypto.webm` | `domain-crypto.webp` | Brutalist financial architecture at night, geometric vaults, steel grids |
| Act III Specimen | `manifesto-logic.mp4` | `manifesto-logic.webm` | `manifesto-logic.webp` | High-contrast MRI/tomography slice, oscilloscope trace, mechanical logic |

## Encoding Specs

- **Avoid animated `.webp`** for background/3D plates (CPU-decoded, heavy, hurts 60 FPS scrolling).
- Use **muted `.mp4` (H.264, `yuv420p`, `faststart`)** at `1920x1080` (or `1280x720` for domain plates), 6–12 seconds, steady or slow camera motion, strong dark contrast so fine wireframe overlays stay crisp.
- Keep target size roughly **2–6 MB per clip**.

## Quick Normalization with `ffmpeg`

```bash
ffmpeg -i input.mov -an -vf "scale=1920:-2,fps=30" \
  -c:v libx264 -preset slow -crf 24 -pix_fmt yuv420p \
  -movflags +faststart hero-01.mp4
```

Optional VP9 WebM:

```bash
ffmpeg -i hero-01.mp4 -an -c:v libvpx-vp9 -crf 33 -b:v 0 -row-mt 1 hero-01.webm
```

Optional static poster frame (`.webp`):

```bash
ffmpeg -i hero-01.mp4 -ss 00:00:01 -frames:v 1 -q:v 82 hero-01.webp
```
