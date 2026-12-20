import type { ShaderPreset } from '../data/media';

export interface ScientificShaderOptions {
  initialPreset: ShaderPreset;
  interactive?: boolean;
  lowPower?: boolean;
}

export interface ScientificShaderController {
  setPreset: (preset: ShaderPreset, immediate?: boolean) => void;
  setScroll: (value: number) => void;
  destroy: () => void;
}

const PRESET_INDEX: Record<ShaderPreset, number> = {
  spacetime: 0,
  photonics: 1,
  distributed: 2,
  bio: 3,
  crypto: 4,
  tomography: 5
};

const VERT_SRC = `#version 300 es
precision highp float;
layout(location = 0) in vec2 a_pos;
out vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

const FRAG_SRC = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform vec2 u_res;
uniform float u_time;
uniform vec2 u_pointer;
uniform float u_scroll;
uniform int u_presetA;
uniform int u_presetB;
uniform float u_mix;

#define PI 3.14159265359
#define TAU 6.28318530718

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
  for (int i = 0; i < 5; i++) {
    v += a * noise(p);
    p = rot * p * 2.02 + vec2(11.3, 4.7);
    a *= 0.5;
  }
  return v;
}

float bayer4(vec2 p) {
  ivec2 ip = ivec2(mod(p, 4.0));
  int idx = ip.x + ip.y * 4;
  float m[16] = float[16](
     0.0,  8.0,  2.0, 10.0,
    12.0,  4.0, 14.0,  6.0,
     3.0, 11.0,  1.0,  9.0,
    15.0,  7.0, 13.0,  5.0
  );
  return (m[idx] + 0.5) / 16.0 - 0.5;
}

float gridLine(vec2 p, float scale, float width) {
  vec2 g = abs(fract(p * scale - 0.5) - 0.5);
  float d = min(g.x, g.y);
  return 1.0 - smoothstep(0.0, width, d);
}

// 0: Spacetime & Computability (Kerr gravitational lensing + warped geodesic lattice)
vec3 sceneSpacetime(vec2 uv, vec2 p, float t, vec2 ptr) {
  vec2 center = vec2(0.08, -0.02) + ptr * 0.06;
  vec2 q = p - center;
  float r = length(q);
  float ang = atan(q.y, q.x);

  // Gravitational deflection + gentle Lense-Thirring frame dragging
  float rs = 0.23;
  float swirl = 0.34 / (r * r + 0.14);
  float deflect = 1.0 + (rs * rs * 1.45) / (r * r + 0.06);
  vec2 warped = vec2(
    cos(ang + swirl * 0.32 + t * 0.045),
    sin(ang + swirl * 0.32 + t * 0.045)
  ) * r * deflect;

  // Geodesic coordinate web bent around the event horizon
  float minorG = gridLine(warped + vec2(t * 0.03, u_scroll * 0.25), 5.5, 0.022);
  float majorG = gridLine(warped + vec2(t * 0.03, u_scroll * 0.25), 1.375, 0.013);

  // Accretion rings (tilted disk)
  vec2 diskP = vec2(q.x * 0.92 + q.y * 0.22, (q.y * 0.92 - q.x * 0.22) * 3.1);
  float diskR = length(diskP);
  float diskBand = exp(-12.0 * pow(diskR - 0.42, 2.0));
  float diskSpiral = fbm(vec2(atan(diskP.y, diskP.x) * 3.0 + diskR * 9.0 - t * 0.45, diskR * 6.0));
  float diskGlow = diskBand * (0.35 + 0.95 * diskSpiral);

  // Upper/lower gravitationally lensed photon ring
  float photonRing = exp(-48.0 * pow(r - 0.265, 2.0)) * (0.75 + 0.25 * sin(ang * 2.0 - t * 0.7));
  float outerHalo = exp(-3.4 * max(r - 0.22, 0.0));
  float starNoise = smoothstep(0.986, 0.998, hash21(floor(warped * 95.0)));

  // Obsidian + cryo-cobalt + electric ice palette
  vec3 col = vec3(0.020, 0.032, 0.068);
  vec3 cobaltDeep = vec3(0.062, 0.172, 0.502);
  vec3 cobaltBright = vec3(0.240, 0.510, 1.000);
  vec3 ice = vec3(0.840, 0.910, 1.000);
  vec3 amberTrace = vec3(0.42, 0.58, 0.92);

  col += cobaltDeep * outerHalo * 0.85;
  col += mix(cobaltDeep, cobaltBright, 0.55) * (minorG * 0.22 + majorG * 0.34) * smoothstep(0.18, 0.55, r);
  col += mix(cobaltBright, amberTrace, diskSpiral * 0.35) * diskGlow * 1.15;
  col += ice * photonRing * 1.12;
  col += ice * starNoise * 0.55 * smoothstep(0.32, 0.75, r);

  // Crisp subtle horizon caustics
  float horizonMask = smoothstep(0.238, 0.268, r);
  col *= mix(0.08, 1.0, horizonMask);
  // Subtle inner Hawking rim
  col += cobaltBright * exp(-90.0 * pow(r - 0.246, 2.0)) * 0.65;

  // Vignette keeping central headline super readable
  float vig = smoothstep(1.65, 0.38, length(p * vec2(0.85, 1.0)));
  col *= mix(0.42, 1.0, vig);
  // Atmospheric depth darken slightly at center-middle for crisp white display text
  col *= 1.0 - 0.28 * exp(-6.0 * (p.x * p.x * 0.45 + p.y * p.y * 1.6));
  return col;
}

// 1: Photonics & Partial-Trace Observability (laser interferometry + caustics)
vec3 scenePhotonics(vec2 uv, vec2 p, float t, vec2 ptr) {
  vec2 s1 = vec2(-0.58, 0.14) + ptr * 0.08;
  vec2 s2 = vec2(0.56, -0.18) - ptr * 0.06;
  vec2 s3 = vec2(0.04, 0.48) + vec2(sin(t * 0.35) * 0.14, 0.0);

  float d1 = length(p - s1);
  float d2 = length(p - s2);
  float d3 = length(p - s3);

  float w1 = sin(d1 * 34.0 - t * 2.1);
  float w2 = sin(d2 * 30.0 - t * 1.85 + 1.1);
  float w3 = sin(d3 * 24.0 - t * 1.35 + 2.3);
  float interf = (w1 + w2 * 0.9 + w3 * 0.65) / 2.55;
  float fringe = pow(0.5 + 0.5 * interf, 3.0);
  float sharpFringe = smoothstep(0.76, 0.96, 0.5 + 0.5 * interf);

  // Coherent optical beams passing through subtle lens tilt
  float beamA = exp(-19.0 * abs(p.y - p.x * 0.34 + 0.08 * sin(p.x * 3.0 + t * 0.5)));
  float beamB = exp(-28.0 * abs(p.y + p.x * 0.28 - 0.12 * cos(p.x * 2.6 - t * 0.4)));
  float beamCore = exp(-95.0 * abs(p.y - p.x * 0.34 + 0.08 * sin(p.x * 3.0 + t * 0.5)));

  // Fine prism scanline & partial-trace vertical gates
  float gate = smoothstep(0.965, 1.0, cos(p.x * 16.0 - t * 0.25)) * 0.35;
  float env = exp(-1.1 * dot(p, p));

  vec3 col = vec3(0.018, 0.026, 0.056);
  vec3 cobalt = vec3(0.078, 0.278, 0.902);
  vec3 cyan = vec3(0.220, 0.720, 0.960);
  vec3 ice = vec3(0.840, 0.945, 1.000);

  col += mix(cobalt, cyan, 0.5 + 0.5 * sin(p.x * 2.2 - t * 0.3)) * fringe * 0.58 * (0.45 + 0.75 * env);
  col += ice * sharpFringe * 0.24 * env;
  col += cyan * beamA * 0.42 + cobalt * beamB * 0.36;
  col += ice * beamCore * 0.46;
  col += cobalt * gate * 0.45;
  return col;
}

// 2: Distributed Systems & Consistency (causal lattice + commit wavefronts)
vec3 sceneDistributed(vec2 uv, vec2 p, float t, vec2 ptr) {
  // Subtle pseudo-3D tilt toward vanishing horizon
  float persp = 1.0 / (1.35 + (p.y + 0.55) * 0.82);
  vec2 plane = vec2(p.x * persp * 2.4, (p.y + 0.55) * persp * 2.8) + ptr * 0.14;

  // Multi-strata consensus grid
  float g1 = gridLine(plane + vec2(0.0, t * 0.14), 3.0, 0.025);
  float g2 = gridLine(plane + vec2(0.0, t * 0.14), 0.75, 0.014);

  // Diagonal causal light-cone bands
  float coneA = smoothstep(0.92, 0.995, cos((p.x + p.y * 0.85) * 14.0 - t * 1.4));
  float coneB = smoothstep(0.93, 0.995, cos((p.x - p.y * 0.85) * 12.0 + t * 1.05));

  // Commit wavefront rings sweeping across distributed shards
  float waveR = fract(t * 0.16);
  float wave = exp(-55.0 * pow(length(p - vec2(-0.18, -0.05)) - waveR * 1.65, 2.0));
  float wave2 = exp(-60.0 * pow(length(p - vec2(0.28, 0.12)) - fract(t * 0.16 + 0.5) * 1.5, 2.0));

  // Quorum nodes on grid intersections
  vec2 cell = floor((plane + vec2(0.0, t * 0.14)) * 3.0);
  vec2 cellUv = fract((plane + vec2(0.0, t * 0.14)) * 3.0) - 0.5;
  float h = hash21(cell);
  float nodeActive = step(0.74, h) * (0.55 + 0.45 * sin(t * 2.6 + h * TAU));
  float node = exp(-42.0 * dot(cellUv, cellUv)) * nodeActive;

  // Strata horizon fade
  float horizon = smoothstep(-0.85, 0.25, -p.y + 0.35);

  vec3 col = vec3(0.022, 0.036, 0.082);
  vec3 cobalt = vec3(0.085, 0.305, 0.945);
  vec3 steel = vec3(0.320, 0.560, 0.980);
  vec3 ice = vec3(0.860, 0.925, 1.000);

  col += cobalt * (g1 * 0.28 + g2 * 0.42) * horizon;
  col += steel * (coneA + coneB) * 0.18;
  col += ice * (wave + wave2) * 0.38;
  col += mix(steel, ice, 0.6) * node * 1.05 * horizon;

  // Atmospheric upper glow
  col += vec3(0.04, 0.12, 0.34) * exp(-2.8 * length(p - vec2(0.0, 0.15)));
  return col;
}

// 3: Bioinformatics & Digital Twins (polarized birefringent crystal / cellular microscopy)
vec3 sceneBio(vec2 uv, vec2 p, float t, vec2 ptr) {
  // Multiple organic crystalline nuclei evoking dark-field polarized microscopy
  vec2 q = p * 1.35 + ptr * 0.08;
  float field = 0.0;
  float radialFan = 0.0;
  float edgeGlow = 0.0;
  float tintMix = 0.0;

  for (int i = 0; i < 7; i++) {
    float fi = float(i);
    vec2 center = vec2(
      sin(fi * 2.18 + 0.6 + t * 0.07) * 0.72,
      cos(fi * 1.63 + 1.1 - t * 0.06) * 0.48
    );
    vec2 d = q - center;
    float r = length(d);
    float ang = atan(d.y, d.x);
    float rad = 0.24 + 0.09 * sin(fi * 3.1 + 0.4);
    float petal = 0.032 * sin(ang * (5.0 + mod(fi, 3.0)) + t * 0.18);
    float m = smoothstep(rad + petal + 0.04, rad + petal - 0.02, r);
    // Maltese-cross polarization fan inside spherulite
    float fan = pow(abs(sin(ang * 2.0 + fi * 0.7 + t * 0.05)), 1.6);
    float striations = 0.55 + 0.45 * sin(ang * 28.0 + r * 24.0);
    float rim = exp(-65.0 * pow(r - (rad + petal), 2.0));

    field = max(field, m);
    radialFan = max(radialFan, m * fan * striations * (0.45 + 0.55 * smoothstep(0.02, rad, r)));
    edgeGlow += rim * 0.55;
    tintMix += m * (0.5 + 0.5 * sin(fi * 1.9 + r * 5.0));
  }

  float bioNoise = fbm(q * 4.5 + vec2(t * 0.05, -t * 0.04));
  // Mineral dark-field palette: deep slate-obsidian, sapphire, ice-teal & restrained gold birefringence
  vec3 col = vec3(0.024, 0.032, 0.048);
  vec3 sapphire = vec3(0.11, 0.31, 0.72);
  vec3 iceCyan = vec3(0.56, 0.80, 0.94);
  vec3 mineralAmber = vec3(0.76, 0.62, 0.39);
  vec3 pearl = vec3(0.90, 0.94, 0.98);

  vec3 crystalColor = mix(sapphire, iceCyan, smoothstep(0.2, 0.8, bioNoise));
  crystalColor = mix(crystalColor, mineralAmber, smoothstep(0.58, 0.94, fract(tintMix * 0.65 + bioNoise * 0.4)) * 0.55);

  col += crystalColor * radialFan * 0.95;
  col += sapphire * field * 0.18;
  col += pearl * edgeGlow * 0.34;

  // Fine dark contour vein
  float contour = smoothstep(0.025, 0.0, abs(fract(bioNoise * 8.0) - 0.5));
  col += iceCyan * contour * 0.08 * (1.0 - field * 0.4);
  return col;
}

// 4: Cryptography & Financial Protocols (architectural lattice + elliptic torus contours)
vec3 sceneCrypto(vec2 uv, vec2 p, float t, vec2 ptr) {
  vec2 q = p + ptr * 0.06;
  // Architectural brutalist vault ribs in slight perspective
  vec2 qRot = mat2(0.96, -0.28, 0.28, 0.96) * q;
  float ribMajor = gridLine(qRot + vec2(t * 0.025, 0.0), 4.5, 0.026);
  float ribMinor = gridLine(qRot + vec2(t * 0.025, 0.0), 18.0, 0.04);

  // Elliptic-curve style level set: y^2 - x^3 + ax - b
  vec2 ec = q * 2.15;
  float a = -1.25 + 0.28 * sin(t * 0.35);
  float b = 0.42;
  float fEc = ec.y * ec.y - ec.x * ec.x * ec.x - a * ec.x - b;
  float curveMain = exp(-18.0 * abs(fEc));
  float curveEcho = smoothstep(0.07, 0.0, abs(fract(fEc * 0.85) - 0.5)) * 0.35;

  // Sweeping vertical verification curtain
  float scanX = sin(t * 0.38) * 0.85;
  float scanGlow = exp(-12.0 * abs(q.x - scanX));
  float scanLine = exp(-160.0 * abs(q.x - scanX));

  vec3 col = vec3(0.022, 0.028, 0.048);
  vec3 steel = vec3(0.28, 0.42, 0.68);
  vec3 cobalt = vec3(0.11, 0.34, 0.95);
  vec3 silver = vec3(0.82, 0.88, 0.96);

  col += steel * (ribMajor * 0.30 + ribMinor * 0.09);
  col += cobalt * curveEcho * 0.62;
  col += silver * curveMain * 0.48;
  col += cobalt * scanGlow * 0.26;
  col += silver * scanLine * 0.42;

  // Subtle architectural lighting gradient
  float diag = smoothstep(-0.9, 0.8, q.x * 0.6 + q.y * 0.8);
  col *= mix(0.62, 1.15, diag);
  return col;
}

// 5: Calm architectural contour field (Act III left specimen plate, static to pointer)
vec3 sceneTomography(vec2 uv, vec2 p, float t) {
  vec2 drift = vec2(t * 0.018, -t * 0.011);
  vec2 q = p * vec2(0.95, 1.05);

  float ridge = sin(q.y * 3.1 + q.x * 1.15 + drift.x) * 0.22
              + cos(q.x * 2.2 - q.y * 0.85 - drift.y * 1.2) * 0.14;
  float broadField = fbm(q * 1.15 + drift) * 0.52 + ridge * 0.42 + uv.y * 0.58;

  float scaled = broadField * 6.5;
  float dIso = abs(fract(scaled) - 0.5);
  float fw = max(fwidth(scaled), 0.015);
  float iso = 1.0 - smoothstep(0.018, 0.018 + fw * 1.35, dIso);

  float majorScaled = broadField * 2.167;
  float dMajor = abs(fract(majorScaled) - 0.5);
  float majorIso = 1.0 - smoothstep(0.012, 0.012 + max(fwidth(majorScaled), 0.01) * 1.4, dMajor);

  vec3 abyss = vec3(0.022, 0.029, 0.044);
  vec3 slate = vec3(0.115, 0.165, 0.245);
  vec3 slateMid = vec3(0.240, 0.335, 0.465);
  vec3 ice = vec3(0.760, 0.845, 0.945);
  vec3 cobaltMute = vec3(0.145, 0.310, 0.620);

  float strataShade = smoothstep(0.15, 1.05, broadField);
  float glowCenter = exp(-1.35 * dot(p * vec2(0.88, 1.05), p * vec2(0.88, 1.05)));

  vec3 col = mix(abyss, slate, strataShade * 0.68);
  col = mix(col, mix(slateMid, cobaltMute, 0.35), glowCenter * 0.36 * strataShade);

  col += mix(slateMid, ice, 0.42) * iso * (0.14 + 0.12 * glowCenter);
  col += ice * majorIso * (0.18 + 0.14 * glowCenter);

  float edgeVig = smoothstep(1.38, 0.32, length(p * vec2(0.92, 0.86)));
  col *= mix(0.62, 1.0, edgeVig);
  return col;
}

vec3 evalPreset(int idx, vec2 uv, vec2 p, float t, vec2 ptr) {
  if (idx == 0) return sceneSpacetime(uv, p, t, ptr);
  if (idx == 1) return scenePhotonics(uv, p, t, ptr);
  if (idx == 2) return sceneDistributed(uv, p, t, ptr);
  if (idx == 3) return sceneBio(uv, p, t, ptr);
  if (idx == 4) return sceneCrypto(uv, p, t, ptr);
  return sceneTomography(uv, p, t);
}

void main() {
  vec2 uv = v_uv;
  vec2 p = (gl_FragCoord.xy - 0.5 * u_res) / min(u_res.x, u_res.y);

  vec3 colA = evalPreset(u_presetA, uv, p, u_time, u_pointer);
  vec3 col = colA;
  if (u_mix > 0.001 && u_presetB != u_presetA) {
    vec3 colB = evalPreset(u_presetB, uv, p, u_time, u_pointer);
    col = mix(colA, colB, smoothstep(0.0, 1.0, u_mix));
  }

  col += bayer4(gl_FragCoord.xy) * (1.2 / 255.0);
  fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

function compileShader(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.warn('WebGL shader compile warning:', gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function draw2DFallback(canvas: HTMLCanvasElement, preset: ShaderPreset) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(1, Math.round(rect.width));
  const h = Math.max(1, Math.round(rect.height));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const grad = ctx.createRadialGradient(w * 0.52, h * 0.45, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
  if (preset === 'bio') {
    grad.addColorStop(0, '#1e4b8f');
    grad.addColorStop(0.55, '#0f2035');
    grad.addColorStop(1, '#070a10');
  } else if (preset === 'photonics') {
    grad.addColorStop(0, '#1660a8');
    grad.addColorStop(0.55, '#0b1c3a');
    grad.addColorStop(1, '#060a14');
  } else {
    grad.addColorStop(0, '#1447e6');
    grad.addColorStop(0.45, '#0c1f58');
    grad.addColorStop(1, '#070b14');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(180, 210, 255, 0.14)';
  ctx.lineWidth = 1;
  const step = 48;
  for (let x = 0; x < w; x += step) {
    ctx.beginPath();
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, h);
    ctx.stroke();
  }
  for (let y = 0; y < h; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(w, y + 0.5);
    ctx.stroke();
  }
}

export function mountScientificShader(
  canvas: HTMLCanvasElement,
  options: ScientificShaderOptions
): ScientificShaderController {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: options.lowPower ? 'low-power' : 'high-performance'
  });

  if (!gl) {
    let fallbackPreset = options.initialPreset;
    draw2DFallback(canvas, fallbackPreset);
    return {
      setPreset(preset) {
        fallbackPreset = preset;
        draw2DFallback(canvas, fallbackPreset);
      },
      setScroll() {},
      destroy() {}
    };
  }

  const vert = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
  const frag = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
  if (!vert || !frag) {
    draw2DFallback(canvas, options.initialPreset);
    return {
      setPreset(preset) {
        draw2DFallback(canvas, preset);
      },
      setScroll() {},
      destroy() {}
    };
  }

  const program = gl.createProgram();
  if (!program) {
    draw2DFallback(canvas, options.initialPreset);
    return { setPreset() {}, setScroll() {}, destroy() {} };
  }
  gl.attachShader(program, vert);
  gl.attachShader(program, frag);
  gl.linkProgram(program);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn('WebGL program link warning:', gl.getProgramInfoLog(program));
    draw2DFallback(canvas, options.initialPreset);
    return { setPreset() {}, setScroll() {}, destroy() {} };
  }

  const vao = gl.createVertexArray();
  const vbo = gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
    gl.STATIC_DRAW
  );
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const uRes = gl.getUniformLocation(program, 'u_res');
  const uTime = gl.getUniformLocation(program, 'u_time');
  const uPointer = gl.getUniformLocation(program, 'u_pointer');
  const uScroll = gl.getUniformLocation(program, 'u_scroll');
  const uPresetA = gl.getUniformLocation(program, 'u_presetA');
  const uPresetB = gl.getUniformLocation(program, 'u_presetB');
  const uMix = gl.getUniformLocation(program, 'u_mix');

  let presetA = PRESET_INDEX[options.initialPreset];
  let presetB = presetA;
  let mixVal = 0;
  let transitioning = false;
  let transitionStart = 0;
  const transitionDuration = 680;

  let scrollVal = 0;
  let targetPtrX = 0;
  let targetPtrY = 0;
  let ptrX = 0;
  let ptrY = 0;

  let rafId = 0;
  let isVisible = true;
  let destroyed = false;
  const startTime = performance.now();

  const maxDpr = options.lowPower ? 1.25 : 1.75;

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    const w = Math.max(1, Math.round(rect.width * dpr));
    const h = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0, 0, w, h);
  };

  const renderFrame = (now: number) => {
    if (destroyed) return;
    resize();

    if (transitioning) {
      const p = Math.min(1, (now - transitionStart) / transitionDuration);
      mixVal = p;
      if (p >= 1) {
        presetA = presetB;
        mixVal = 0;
        transitioning = false;
      }
    }

    ptrX += (targetPtrX - ptrX) * 0.08;
    ptrY += (targetPtrY - ptrY) * 0.08;

    const elapsed = reducedMotion ? 1.6 : (now - startTime) * 0.001;

    gl.useProgram(program);
    gl.bindVertexArray(vao);
    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform1f(uTime, elapsed);
    gl.uniform2f(uPointer, ptrX, ptrY);
    gl.uniform1f(uScroll, scrollVal);
    gl.uniform1i(uPresetA, presetA);
    gl.uniform1i(uPresetB, presetB);
    gl.uniform1f(uMix, mixVal);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  };

  const loop = (now: number) => {
    if (destroyed) return;
    if (isVisible) {
      renderFrame(now);
      if (!reducedMotion) {
        rafId = requestAnimationFrame(loop);
      } else {
        rafId = 0;
      }
    } else {
      rafId = 0;
    }
  };

  const startLoop = () => {
    if (destroyed || rafId) return;
    if (reducedMotion) {
      renderFrame(performance.now());
    } else {
      rafId = requestAnimationFrame(loop);
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    targetPtrX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    targetPtrY = -((e.clientY - rect.top) / rect.height - 0.5) * 2;
  };

  const onResize = () => {
    if (reducedMotion) {
      renderFrame(performance.now());
    } else {
      resize();
    }
  };

  const io = new IntersectionObserver(
    (entries) => {
      const entry = entries[0];
      isVisible = Boolean(entry?.isIntersecting);
      if (isVisible) {
        startLoop();
      } else if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    },
    { rootMargin: '120px 0px' }
  );
  io.observe(canvas);

  window.addEventListener('resize', onResize, { passive: true });
  if (options.interactive !== false) {
    window.addEventListener('pointermove', onPointerMove, { passive: true });
  }

  renderFrame(performance.now());
  if (!reducedMotion) {
    startLoop();
  }

  return {
    setPreset(preset, immediate = false) {
      const next = PRESET_INDEX[preset];
      if (immediate || reducedMotion || next === presetB && transitioning) {
        if (immediate || reducedMotion) {
          presetA = next;
          presetB = next;
          mixVal = 0;
          transitioning = false;
          renderFrame(performance.now());
        }
        return;
      }
      if (next === presetA && !transitioning) return;
      if (transitioning && mixVal > 0.5) {
        presetA = presetB;
      }
      presetB = next;
      mixVal = 0;
      transitioning = true;
      transitionStart = performance.now();
      startLoop();
    },
    setScroll(value) {
      scrollVal = value;
      if (reducedMotion) {
        renderFrame(performance.now());
      }
    },
    destroy() {
      destroyed = true;
      if (rafId) cancelAnimationFrame(rafId);
      io.disconnect();
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointerMove);
      gl.deleteBuffer(vbo);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(program);
      gl.deleteShader(vert);
      gl.deleteShader(frag);
    }
  };
}
