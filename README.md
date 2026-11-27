# Diapsalmata

Sitio para laboratorio de I+D en ciencias de la computación teórica e ingeniería de sistemas, construido con **Astro 6**, **MDX**, **KaTeX**, **Shiki**, **View Transitions** y tipografía variable autoalojada (`Host Grotesk`, `Geist Mono` y `Source Serif 4`).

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
  - `CoverCurtain.astro`: portada a pantalla completa (`100svh`) en blanco arquitectónico frío (`#F4F6FA`) estilo *Ink & Switch* invertido (texto a la izquierda, espacio visual modular a la derecha en `public/cover-figure.jpg`), que al hacer scroll sube como cortina y transforma su franja inferior de `60px` en la barra de navegación translúcida fija.
  - `Masthead.astro`: cabecera fija translúcida para páginas interiores (`About` y artículos) con cápsula cuadrada deslizante en hover.
  - `GlyphTile.astro` y `ArrowSwap.astro`: iconografía esquemática geométrica cuadrada y micro-interacciones cinéticas de doble flecha enmascarada.
  - `FormalBlock.astro` y `DiagramFigure.astro`: entornos matemáticos (`Definition`, `Theorem`, `Lemma`, `Invariant`, `Proof` con `∎`) y figuras interactivas aisladas en `iframe`.
  - `Footer.astro`: pie arquitectónico de alto contraste.
- `src/pages/research/grados-de-turing-y-subtopos.mdx`: plantilla de autoría en MDX con ecuaciones LaTeX compiladas estáticamente con KaTeX, barra de progreso de lectura, índice lateral con *scroll-spy* activo y bloques de código con copiado instantáneo.
- `public/diagrams/`: diagramas HTML autocontenidos ejecutados bajo `sandbox="allow-scripts"`.
