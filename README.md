# Diapsalmata

Sitio para laboratorio de I+D en ciencias de la computación teórica e ingeniería de sistemas, construido con **Astro 6**, **WebGL 2 (`GLSL ES 3.00`)**, **MDX**, **KaTeX**, **Shiki**, **View Transitions** y tipografía variable autoalojada (`Host Grotesk`, `Geist Mono` y `Source Serif 4`).

Trabajar exclusivamente en local. No publicar ni sincronizar con hosting externo sin una instrucción explícita del autor.

## Comandos en local

Desarrollo en vivo (`http://127.0.0.1:4188/`):

```sh
npm run dev
```

Compilar salida estática en `dist/` y previsualizar:

```sh
npm run build
npm run preview
```

## Estructura

- `src/data/site.ts`: configuración sobria del laboratorio, perfil `About`, contacto opcional y catálogo de las tres secciones (`Notes`, `Research`, `Projects`).
- `src/components/`:
  - `WebGLStage.astro`: escenario espacial continuo en **WebGL 2** de doble pasada (cámara inicial en cobalto frío → matriz arquitectónica en blanco frío `#F4F7FC`, retícula métrica con deformación analítica, mezcla continua perspectiva/ortográfica y 12 regímenes geométricos 3D acoplados al scroll y a cada entrada del catálogo).
  - `Masthead.astro`: cabecera fija suiza con cambio de superficie entre la cámara cobalto y el cuerpo blanco frío.
  - `GlyphTile.astro` y `LabEmblem.astro`: iconografía esquemática geométrica del laboratorio.
  - `FormalBlock.astro` y `DiagramFigure.astro`: entornos matemáticos (`Definition`, `Theorem`, `Lemma`, `Invariant`, `Proof` con `∎`) y figuras interactivas aisladas en `iframe`.
  - `Footer.astro`: pie arquitectónico en cobalto abisal.
- `src/pages/research/grados-de-turing-y-subtopos.mdx`: plantilla de autoría en MDX con ecuaciones LaTeX compiladas estáticamente con KaTeX, barra de progreso de lectura, índice lateral con *scroll-spy* activo y bloques de código con copiado instantáneo.
- `public/diagrams/`: diagramas HTML autocontenidos ejecutados bajo `sandbox="allow-scripts"`.
