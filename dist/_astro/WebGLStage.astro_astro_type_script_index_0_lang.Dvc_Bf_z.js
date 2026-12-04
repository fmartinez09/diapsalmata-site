const Ve=`#version 300 es
  precision highp float;
  layout(location = 0) in vec2 a_quad;
  out vec2 v_ndc;
  void main() {
    v_ndc = a_quad;
    gl_Position = vec4(a_quad, 0.0, 1.0);
  }`,qe=`#version 300 es
  precision highp float;
  in vec2 v_ndc;
  out vec4 fragColor;

  uniform vec2 u_res;
  uniform float u_dpr;
  uniform float u_splitY;
  uniform vec2 u_focalCenter;
  uniform vec2 u_pointer;
  uniform float u_time;
  uniform float u_warpStrength;
  uniform float u_orthoMix;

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

  void main() {
    vec2 fragPx = gl_FragCoord.xy;
    vec2 cssPx = fragPx / u_dpr;
    vec2 resCss = u_res / u_dpr;

    // Normalized aspect-corrected offset from active 3D optical center
    vec2 focalPx = (u_focalCenter * 0.5 + 0.5) * resCss;
    vec2 delta = (cssPx - focalPx) / min(resCss.x, resCss.y);
    float r = length(delta);

    // Subtle pointer caustic + metric lensing around the 3D manifold
    vec2 ptrPx = (u_pointer * 0.5 + 0.5) * resCss;
    vec2 dPtr = (cssPx - ptrPx) / min(resCss.x, resCss.y);
    float ptrR2 = dot(dPtr, dPtr) + 0.06;

    float spin = (1.0 - u_orthoMix) * u_warpStrength;
    vec2 swirl = vec2(-delta.y, delta.x) * (0.055 * spin / (r * r + 0.09));
    vec2 radialPull = -delta * (0.045 * spin / (r + 0.18));
    vec2 ptrShift = -dPtr * (0.012 / ptrR2);

    vec2 warpedPx = cssPx + (swirl + radialPull + ptrShift) * min(resCss.x, resCss.y);

    // Anti-aliased 64px architectural grid + 256px major subdivisions
    vec2 gMinor = warpedPx / 64.0;
    vec2 dMinor = abs(fract(gMinor - 0.5) - 0.5) / fwidth(gMinor);
    float lineMinor = 1.0 - min(min(dMinor.x, dMinor.y), 1.0);

    vec2 gMajor = warpedPx / 256.0;
    vec2 dMajor = abs(fract(gMajor - 0.5) - 0.5) / fwidth(gMajor);
    float lineMajor = 1.0 - min(min(dMajor.x, dMajor.y), 1.0);

    float dither = bayer4(fragPx) * (1.0 / 255.0);

    // Sharp architectural cut (diapsalma) between Deep Cobalt Chamber and Cryo-White Body
    float inChamber = smoothstep(u_splitY - 1.2 * u_dpr, u_splitY + 1.2 * u_dpr, fragPx.y);

    // 1. Deep Cryo-Cobalt Chamber shading
    float glow = exp(-2.4 * r * r);
    vec3 cobaltVoid = vec3(0.020, 0.082, 0.278);     // #051547
    vec3 cobaltMid  = vec3(0.035, 0.145, 0.455);     // #092574
    vec3 cobaltCore = vec3(0.068, 0.245, 0.745);     // #113EC0
    vec3 chamberCol = mix(cobaltVoid, cobaltMid, clamp(1.0 - 0.55 * r, 0.0, 1.0));
    chamberCol = mix(chamberCol, cobaltCore, 0.52 * glow);
    float chamberGrid = 0.055 * lineMinor + 0.095 * lineMajor;
    chamberCol += vec3(0.45, 0.65, 1.0) * chamberGrid * (0.45 + 0.55 * glow);

    // 2. Cold Architectural White (#F4F7FC) shading
    vec3 cryoBase = vec3(0.957, 0.969, 0.988);       // #F4F7FC
    vec3 cryoCool = vec3(0.925, 0.948, 0.986);
    float apertureMask = exp(-2.1 * r * r);
    vec3 cryoCol = mix(cryoBase, cryoCool, 0.45 * apertureMask);
    float cryoGrid = (0.032 + 0.055 * apertureMask) * lineMinor + 0.065 * lineMajor;
    cryoCol = mix(cryoCol, vec3(0.078, 0.278, 0.902), cryoGrid);

    vec3 col = mix(cryoCol, chamberCol, inChamber) + dither;
    fragColor = vec4(col, 1.0);
  }`,We=`#version 300 es
  precision highp float;
  layout(location = 0) in vec4 a_elem; // x: u [0..1], y: v [0..1], z: kind (0=curve, 1=fiber, 2=point), w: seed

  uniform float u_time;
  uniform int u_modeA;
  uniform int u_modeB;
  uniform float u_modeMix;
  uniform float u_orthoMix;
  uniform vec2 u_rot;         // x: pitch, y: yaw
  uniform vec2 u_focalCenter; // NDC center of optical window
  uniform vec2 u_focalScale;  // Aspect-adjusted scale in NDC
  uniform float u_dpr;

  out float v_emphasis;
  out float v_alpha;
  out float v_depth;
  out float v_isPoint;

  #define PI 3.14159265359
  #define TAU 6.28318530718

  struct Sample3D {
    vec3 pos;
    float emphasis;
    float alpha;
  };

  mat3 rotXY(float pitch, float yaw) {
    float cp = cos(pitch), sp = sin(pitch);
    float cy = cos(yaw),   sy = sin(yaw);
    mat3 rx = mat3(
      1.0, 0.0, 0.0,
      0.0,  cp, -sp,
      0.0,  sp,  cp
    );
    mat3 ry = mat3(
       cy, 0.0, sy,
      0.0, 1.0, 0.0,
      -sy, 0.0, cy
    );
    return rx * ry;
  }

  Sample3D evalMode(int mode, float u, float v, float kind, float seed, float t) {
    Sample3D s;
    s.pos = vec3(0.0);
    s.emphasis = 0.35;
    s.alpha = 0.72;

    if (mode == 0) {
      // 0: PORTADA — Diapsalmata Clifford / Lorentzian Geodesic Fibration with Cesura Cuts
      if (kind < 0.5) {
        float shell = floor(v * 3.0) / 2.0; // 0, 0.5, 1.0
        float idxInShell = fract(v * 3.0);
        float majorR = mix(0.62, 1.08, shell);
        float minorR = mix(0.22, 0.42, 1.0 - shell * 0.5);
        float phi = TAU * u + idxInShell * TAU + t * (0.18 - 0.09 * shell);
        float psi = 3.0 * TAU * u - idxInShell * TAU + t * 0.24;
        float rRing = majorR + minorR * cos(psi);
        s.pos = vec3(rRing * cos(phi), minorR * sin(psi) * 1.18, rRing * sin(phi));
        // Rhythmic diapsalma cesura intervals
        float cesura = sin(u * TAU * 3.0 + seed * TAU + t * 0.4);
        s.alpha = smoothstep(-0.55, -0.15, cesura) * mix(0.45, 0.92, 1.0 - shell * 0.4);
        s.emphasis = smoothstep(0.55, 0.98, sin(u * TAU * 2.0 - t * 0.9 + seed * TAU));
      } else {
        float ang = v * TAU + t * 0.14;
        float rad = mix(0.38, 1.24, u);
        float y = (u - 0.5) * 0.9 * cos(v * TAU * 2.0 + t * 0.3);
        s.pos = vec3(rad * cos(ang), y, rad * sin(ang));
        s.alpha = 0.28;
        s.emphasis = 0.2;
      }
    } else if (mode == 1) {
      // 1: NOTES 01.1 — Partial Trace Sampling
      float laneY = (v - 0.5) * 1.75;
      float laneZ = sin(v * 17.0) * 0.42;
      float sampled = step(0.76, fract(seed * 7.13 + 0.15));
      if (kind < 0.5) {
        float x = (u - 0.5) * 2.45;
        float pulse = sin(u * 18.0 - t * 2.4 + seed * TAU) * 0.045;
        float stepWave = tanh(sin(u * 9.0 + seed * 11.0 - t * 0.8) * 3.0) * 0.05;
        s.pos = vec3(x, laneY + pulse + stepWave * sampled, laneZ);
        float windowGate = smoothstep(0.35, 0.42, abs(fract(u * 2.0 - t * 0.18 + seed) - 0.5));
        s.emphasis = sampled * (1.0 - windowGate * 0.5);
        s.alpha = mix(0.14, 0.95, sampled);
      } else {
        // Vertical sampling gates
        float gateIdx = floor(v * 5.0) / 4.0;
        float gx = (gateIdx - 0.5) * 1.9;
        s.pos = vec3(gx, (u - 0.5) * 1.85, (fract(v * 5.0) - 0.5) * 0.7);
        s.emphasis = 0.65;
        s.alpha = 0.32;
      }
    } else if (mode == 2) {
      // 2: NOTES 01.2 — Infinite Telemetry Streams
      float band = (v - 0.5) * 1.65;
      float x = (u - 0.5) * 2.55;
      if (kind < 0.5) {
        float phase = u * 14.0 - t * (1.9 + 0.8 * seed) + v * 8.0;
        float y = band * 0.72 + 0.16 * sin(phase) * cos(u * 5.0 - t * 0.6);
        float z = (seed - 0.5) * 0.85 + 0.18 * cos(phase * 0.8);
        s.pos = vec3(x, y, z);
        float packet = pow(0.5 + 0.5 * sin(u * 10.0 - t * 2.8 + seed * TAU), 4.0);
        s.emphasis = packet;
        s.alpha = 0.34 + 0.62 * packet;
      } else {
        float xSlice = (floor(v * 8.0) / 7.0 - 0.5) * 2.2;
        float th = u * TAU;
        s.pos = vec3(xSlice, 0.42 * sin(th), 0.42 * cos(th));
        s.alpha = 0.18;
        s.emphasis = 0.25;
      }
    } else if (mode == 3) {
      // 3: NOTES 01.3 — Evaluation Methods with Bombadil (Temporal Invariant Corridors)
      if (kind < 0.5) {
        float x = (u - 0.5) * 2.4;
        float base = (v - 0.5) * 1.5;
        // Clamp trajectories into verified modal invariant corridors around x = -0.6, 0.0, 0.6
        float corr = exp(-14.0 * pow(sin(x * 2.6), 2.0));
        float freeY = base + 0.22 * sin(u * 12.0 - t * 1.5 + seed * TAU);
        float lockedY = round(base * 3.0) / 3.0;
        float z = (seed - 0.5) * 0.75 * (1.0 - 0.55 * corr);
        s.pos = vec3(x, mix(freeY, lockedY, corr * 0.78), z);
        s.emphasis = corr;
        s.alpha = 0.38 + 0.56 * corr;
      } else {
        // 3 Orthographic square temporal verification frames (Box / Diamond)
        float fIdx = floor(v * 3.0) - 1.0; // -1, 0, 1
        float fx = fIdx * 0.72;
        float p = u * 4.0;
        float seg = floor(p);
        float f = fract(p) * 2.0 - 1.0;
        float halfW = 0.78;
        vec2 sq = seg < 1.0 ? vec2(f, 1.0) : seg < 2.0 ? vec2(1.0, -f) : seg < 3.0 ? vec2(-f, -1.0) : vec2(-1.0, f);
        s.pos = vec3(fx, sq.y * halfW, sq.x * halfW * 0.68);
        s.emphasis = 0.9;
        s.alpha = 0.55;
      }
    } else if (mode == 4) {
      // 4: RESEARCH 02.1 — Turing Degrees and Subtoposes (Sheaf Sheets & Lawvere-Tierney Closures)
      float sheet = floor(v * 5.0) - 2.0; // -2..2
      float row = fract(v * 5.0);
      if (kind < 0.5) {
        float x = (u - 0.5) * 1.95;
        float z = (row - 0.5) * 1.65;
        // Closure operator j contracts sheets toward central closed subtopos
        float jClosure = 0.24 * exp(-1.8 * (x * x + z * z)) * (0.65 + 0.35 * sin(t * 0.7));
        float y = sheet * (0.36 - jClosure * 0.22) + 0.08 * sin(x * 3.2 + z * 2.6 + t * 0.5);
        s.pos = vec3(x, y, z);
        s.emphasis = step(abs(sheet), 0.5) * 0.85 + jClosure * 1.4;
        s.alpha = mix(0.38, 0.92, step(abs(sheet), 1.1));
      } else {
        // Vertical geometric morphism fibers between subtopos levels
        float gx = (floor(v * 6.0) / 5.0 - 0.5) * 1.5;
        float gz = (fract(v * 6.0) - 0.5) * 1.5;
        s.pos = vec3(gx, (u - 0.5) * 1.55, gz);
        s.emphasis = 0.75;
        s.alpha = 0.42;
      }
    } else if (mode == 5) {
      // 5: RESEARCH 02.2 — Relative Hypercomputation: MH and Kerr (Ergosphere + Frame-Dragged Cauchy Funnel)
      if (kind < 0.5) {
        // Null & timelike geodesics plunging with Lense-Thirring frame dragging
        float r = mix(1.32, 0.20, pow(u, 0.86));
        float frameDrag = 1.65 / (r * r + 0.09);
        float theta = v * TAU + frameDrag + t * 0.28;
        float funnelY = 0.58 - 0.38 / (r + 0.21);
        s.pos = vec3(r * cos(theta), funnelY, r * sin(theta));
        s.emphasis = smoothstep(0.75, 0.24, r);
        s.alpha = 0.36 + 0.62 * smoothstep(1.3, 0.28, r);
      } else {
        // Oblate Kerr ergosphere meridian shell around the throat
        float pol = u * PI;
        float az = v * TAU - t * 0.15;
        float aSpin = 0.88;
        float rErgo = 0.48 * (1.0 + sqrt(max(0.02, 1.0 - aSpin * aSpin * cos(pol) * cos(pol))));
        s.pos = vec3(rErgo * sin(pol) * cos(az), 0.32 + 0.55 * rErgo * cos(pol), rErgo * sin(pol) * sin(az));
        s.emphasis = 0.7;
        s.alpha = 0.26;
      }
    } else if (mode == 6) {
      // 6: RESEARCH 02.3 — Coalgebras and Bisimulation (Model S <-> Quotient T via Witness Relation R)
      if (kind < 0.5) {
        float isRight = step(0.58, v);
        if (isRight < 0.5) {
          // Left: Rich non-deterministic coalgebra S (3 intertwined state lobes)
          float lobe = floor((v / 0.58) * 3.0);
          float ang = u * TAU * 2.0 + lobe * 2.094 + t * 0.55;
          float rad = 0.42 + 0.16 * sin(u * TAU * 3.0 + seed * TAU);
          s.pos = vec3(-0.74 + rad * cos(ang) * 0.78, rad * sin(ang) + (lobe - 1.0) * 0.24, 0.36 * sin(ang * 0.5 + lobe));
          s.emphasis = 0.45;
          s.alpha = 0.64;
        } else {
          // Right: Minimal canonical bisimulation quotient T = S/~
          float qIdx = (v - 0.58) / 0.42;
          float ang = u * TAU + t * 0.55;
          float rad = 0.46;
          s.pos = vec3(0.76 + rad * cos(ang) * 0.72, rad * sin(ang), (qIdx - 0.5) * 0.58);
          s.emphasis = 0.78;
          s.alpha = 0.54;
        }
      } else {
        // Horizontal witness fibers (s, t) in R bridging S and T
        float wy = (floor(v * 7.0) / 6.0 - 0.5) * 1.15;
        float wz = sin(v * 19.0 + t * 0.4) * 0.28;
        float wx = mix(-0.68, 0.72, u);
        float arc = 0.12 * sin(u * PI);
        s.pos = vec3(wx, wy + arc, wz);
        s.emphasis = 0.85 * pow(0.5 + 0.5 * sin(u * PI * 4.0 - t * 2.0 + v * 9.0), 2.0);
        s.alpha = 0.36;
      }
    } else if (mode == 7) {
      // 7: RESEARCH 02.4 — Deterministic Simulation Testing (Seeded Fault-Injection Tree)
      float x = -1.25 + u * 2.5;
      if (kind < 0.5) {
        // Binary/ternary deterministic branching across 5 epochs
        int bits = int(v * 64.0);
        float b1 = float((bits >> 0) & 1) * 2.0 - 1.0;
        float b2 = float((bits >> 1) & 1) * 2.0 - 1.0;
        float b3 = float((bits >> 2) & 1) * 2.0 - 1.0;
        float b4 = float((bits >> 3) & 1) * 2.0 - 1.0;
        float y = 0.46 * b1 * smoothstep(0.08, 0.28, u)
                + 0.25 * b2 * smoothstep(0.30, 0.52, u)
                + 0.13 * b3 * smoothstep(0.54, 0.76, u);
        float z = 0.42 * b2 * smoothstep(0.16, 0.38, u)
                + 0.22 * b4 * smoothstep(0.45, 0.72, u);
        s.pos = vec3(x, y, z);
        float activeRun = step(0.84, fract(v * 3.0 - floor(t * 0.65) * 0.17));
        s.emphasis = activeRun;
        s.alpha = mix(0.32, 0.96, activeRun);
      } else {
        // Discrete logical-clock epoch planes
        float ex = -1.25 + (floor(v * 5.0) / 4.0) * 2.5;
        s.pos = vec3(ex, (u - 0.5) * 1.55, (fract(v * 5.0) - 0.5) * 0.9);
        s.emphasis = 0.4;
        s.alpha = 0.22;
      }
    } else if (mode == 8) {
      // 8: PROJECTS 03.1 — OpenTelemetry in FoundationDB (Distributed Transaction Span Waterfall)
      float row = floor(v * 18.0);
      float y = (row / 17.0 - 0.5) * 1.68;
      float zPlane = (mod(row, 3.0) - 1.0) * 0.42;
      if (kind < 0.5) {
        float spanStart = -1.15 + fract(row * 0.19) * 0.85;
        float spanLen = 0.45 + fract(row * 0.37) * 0.95;
        float x = spanStart + u * spanLen;
        s.pos = vec3(x, y, zPlane);
        float activeSpan = smoothstep(0.25, 0.0, abs(fract(t * 0.28 - row * 0.06) - 0.5));
        s.emphasis = activeSpan;
        s.alpha = 0.45 + 0.52 * activeSpan;
      } else {
        // Parent-child causal RPC connectors
        float cx = (floor(v * 9.0) / 8.0 - 0.5) * 1.8;
        s.pos = vec3(cx, (u - 0.5) * 1.68, (mod(floor(v * 9.0), 3.0) - 1.0) * 0.42);
        s.emphasis = 0.55;
        s.alpha = 0.30;
      }
    } else if (mode == 9) {
      // 9: PROJECTS 03.2 — Traces for Bedrock (4 Stratified Architectural Planes & Routed Trace Bundles)
      if (kind < 0.5) {
        // Vertical routed trace bundles weaving through 4 horizontal service layers
        float y = (u - 0.5) * 1.72;
        float bx = (floor(v * 8.0) / 7.0 - 0.5) * 1.5;
        float bz = (mod(floor(v * 24.0), 3.0) - 1.0) * 0.52;
        float routeShift = 0.18 * tanh(sin(u * PI * 3.0 + seed * TAU) * 3.0);
        s.pos = vec3(bx + routeShift, y, bz - routeShift * 0.6);
        float tokenPulse = pow(0.5 + 0.5 * sin(u * 10.0 - t * 2.2 + seed * TAU), 3.0);
        s.emphasis = tokenPulse;
        s.alpha = 0.36 + 0.58 * tokenPulse;
      } else {
        // Horizontal architectural strata
        float layerY = (floor(v * 4.0) / 3.0 - 0.5) * 1.5;
        float lx = (u - 0.5) * 1.85;
        float lz = (fract(v * 4.0) - 0.5) * 1.45;
        s.pos = vec3(lx, layerY, lz);
        s.emphasis = 0.5;
        s.alpha = 0.32;
      }
    } else if (mode == 10) {
      // 10: PROJECTS 03.3 — API Catalog (3D Polyhedral Bipartite Schema Graph)
      if (kind < 0.5) {
        float nNodes = 12.0;
        float aIdx = floor(v * nNodes);
        float bIdx = mod(aIdx * 5.0 + floor(seed * 4.0) + 1.0, nNodes);
        float aAng = (aIdx / nNodes) * TAU;
        float bAng = (bIdx / nNodes) * TAU + PI / nNodes;
        vec3 pA = vec3(0.95 * cos(aAng), 0.55 * sin(aAng * 2.0), 0.95 * sin(aAng));
        vec3 pB = vec3(0.46 * cos(bAng), -0.45 * cos(bAng * 2.0), 0.46 * sin(bAng));
        vec3 mid = vec3(pB.x, pA.y, pB.z);
        s.pos = u < 0.5 ? mix(pA, mid, u * 2.0) : mix(mid, pB, (u - 0.5) * 2.0);
        float ping = pow(0.5 + 0.5 * sin(u * PI * 2.0 - t * 1.8 + aIdx), 3.0);
        s.emphasis = ping;
        s.alpha = 0.38 + 0.52 * ping;
      } else {
        float ring = step(0.5, v);
        float r = mix(0.46, 0.95, ring);
        float ang = u * TAU;
        float y = mix(-0.45 * cos(ang * 2.0), 0.55 * sin(ang * 2.0), ring);
        s.pos = vec3(r * cos(ang), y, r * sin(ang));
        s.emphasis = 0.75;
        s.alpha = 0.55;
      }
    } else {
      // 11: PROJECTS 03.4 — Deterministic VM and PRISM (4x4x4 Orthogonal State-Machine Lattice)
      int id = int(v * 48.0);
      int axis = id / 16;
      int rem = id - axis * 16;
      float c1 = (float(rem / 4) / 3.0 - 0.5) * 1.44;
      float c2 = (float(rem - (rem / 4) * 4) / 3.0 - 0.5) * 1.44;
      float lineCoord = (u - 0.5) * 1.44;
      if (axis == 0) s.pos = vec3(lineCoord, c1, c2);
      else if (axis == 1) s.pos = vec3(c1, lineCoord, c2);
      else s.pos = vec3(c1, c2, lineCoord);

      // Highlight active Markov transition walk through the lattice
      vec3 cursor = vec3(
        (floor(mod(t * 1.1, 4.0)) / 3.0 - 0.5) * 1.44,
        (floor(mod(t * 0.7 + 1.0, 4.0)) / 3.0 - 0.5) * 1.44,
        (floor(mod(t * 0.5 + 2.0, 4.0)) / 3.0 - 0.5) * 1.44
      );
      float dist = length(s.pos - cursor);
      float nearState = smoothstep(0.68, 0.08, dist);
      s.emphasis = nearState;
      s.alpha = 0.28 + 0.68 * nearState;
    }

    return s;
  }

  void main() {
    Sample3D sA = evalMode(u_modeA, a_elem.x, a_elem.y, a_elem.z > 1.5 ? 0.0 : a_elem.z, a_elem.w, u_time);
    Sample3D sB = evalMode(u_modeB, a_elem.x, a_elem.y, a_elem.z > 1.5 ? 0.0 : a_elem.z, a_elem.w, u_time);

    float m = u_modeMix * u_modeMix * (3.0 - 2.0 * u_modeMix);
    vec3 pos = mix(sA.pos, sB.pos, m);
    float emphasis = mix(sA.emphasis, sB.emphasis, m);
    float alpha = mix(sA.alpha, sB.alpha, m);

    mat3 R = rotXY(u_rot.x, u_rot.y);
    vec3 vPos = R * pos;

    // Continuous Perspective <-> Orthographic projection blend
    float camDist = 3.55;
    float depth = max(0.45, camDist - vPos.z);
    vec2 pPersp = vPos.xy * (2.25 / depth);
    vec2 pOrtho = vPos.xy * 0.64;
    vec2 pLocal = mix(pPersp, pOrtho, u_orthoMix);

    vec2 ndc = u_focalCenter + pLocal * u_focalScale;
    gl_Position = vec4(ndc, clamp(-vPos.z * 0.2, -0.95, 0.95), 1.0);

    v_isPoint = step(1.5, a_elem.z);
    if (v_isPoint > 0.5) {
      gl_PointSize = mix(2.8, 5.4, emphasis) * u_dpr;
      alpha = mix(0.45, 1.0, emphasis);
    } else {
      gl_PointSize = 1.0;
    }

    v_emphasis = emphasis;
    v_alpha = alpha;
    v_depth = clamp((vPos.z + 1.4) / 2.8, 0.0, 1.0);
  }`,Ge=`#version 300 es
  precision highp float;
  in float v_emphasis;
  in float v_alpha;
  in float v_depth;
  in float v_isPoint;
  out vec4 fragColor;

  uniform float u_splitY;
  uniform float u_dpr;

  void main() {
    if (v_isPoint > 0.5) {
      vec2 pc = gl_PointCoord * 2.0 - 1.0;
      if (dot(pc, pc) > 1.0) discard;
    }

    // Real-time chromatic inversion across the Cobalt Chamber / Cryo-White cut
    float inChamber = smoothstep(u_splitY - 1.2 * u_dpr, u_splitY + 1.2 * u_dpr, gl_FragCoord.y);

    // Over Deep Cobalt Chamber: Glacier White + Electric Sapphire
    vec3 chamberBase = mix(vec3(0.32, 0.56, 1.0), vec3(0.96, 0.98, 1.0), v_emphasis);
    float chamberAlpha = v_alpha * mix(0.48, 0.96, v_depth);

    // Over Cold Architectural White: Slate Cobalt + Pure Electric Cobalt / Obsidian
    vec3 cryoMuted = vec3(0.18, 0.34, 0.72);
    vec3 cryoVivid = mix(vec3(0.078, 0.278, 0.902), vec3(0.03, 0.08, 0.24), step(0.82, v_emphasis));
    vec3 cryoBase = mix(cryoMuted, cryoVivid, clamp(v_emphasis * 1.15, 0.0, 1.0));
    float cryoAlpha = v_alpha * mix(0.36, 0.92, 0.35 + 0.65 * v_depth);

    vec3 col = mix(cryoBase, chamberBase, inChamber);
    float a = mix(cryoAlpha, chamberAlpha, inChamber);

    fragColor = vec4(col, clamp(a, 0.0, 1.0));
  }`;function Me(a,e,c){const i=a.createShader(e);return i?(a.shaderSource(i,c),a.compileShader(i),a.getShaderParameter(i,a.COMPILE_STATUS)?i:(console.error(a.getShaderInfoLog(i)),a.deleteShader(i),null)):null}function Re(a,e,c){const i=Me(a,a.VERTEX_SHADER,e),S=Me(a,a.FRAGMENT_SHADER,c);if(!i||!S)return null;const m=a.createProgram();return m?(a.attachShader(m,i),a.attachShader(m,S),a.linkProgram(m),a.getProgramParameter(m,a.LINK_STATUS)?m:(console.error(a.getProgramInfoLog(m)),null)):null}function He(){const a=document.querySelector("[data-webgl-canvas]");if(!a||a.dataset.bound==="true")return;a.dataset.bound="true";const e=a.getContext("webgl2",{alpha:!1,antialias:!0,powerPreference:"high-performance"});if(!e)return;const c=Re(e,Ve,qe),i=Re(e,We,Ge);if(!c||!i)return;document.documentElement.classList.add("webgl-ready");const S=e.createVertexArray();e.bindVertexArray(S);const m=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,m),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0);const C=64,N=96,ae=28,O=44,re=256,h=[],V=t=>{const o=Math.sin(t*127.1+311.7)*43758.5453123;return o-Math.floor(o)};for(let t=0;t<C;t++){const o=t/(C-1),r=V(t+1);for(let s=0;s<N;s++){const n=s/N,f=(s+1)/N;h.push(n,o,0,r),h.push(f,o,0,r)}}for(let t=0;t<ae;t++){const o=t/(ae-1),r=V(t+200);for(let s=0;s<O;s++){const n=s/O,f=(s+1)/O;h.push(n,o,1,r),h.push(f,o,1,r)}}const ie=h.length/4;for(let t=0;t<re;t++){const o=t%C,r=Math.floor(t/C),s=o/(C-1),n=V(o+1),f=(r+.5)/4;h.push(f,s,2,n)}const Te=re,se=e.createVertexArray();e.bindVertexArray(se);const Ee=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,Ee),e.bufferData(e.ARRAY_BUFFER,new Float32Array(h),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,4,e.FLOAT,!1,0,0),e.bindVertexArray(null);const p={res:e.getUniformLocation(c,"u_res"),dpr:e.getUniformLocation(c,"u_dpr"),splitY:e.getUniformLocation(c,"u_splitY"),focalCenter:e.getUniformLocation(c,"u_focalCenter"),pointer:e.getUniformLocation(c,"u_pointer"),time:e.getUniformLocation(c,"u_time"),warpStrength:e.getUniformLocation(c,"u_warpStrength"),orthoMix:e.getUniformLocation(c,"u_orthoMix")},d={time:e.getUniformLocation(i,"u_time"),modeA:e.getUniformLocation(i,"u_modeA"),modeB:e.getUniformLocation(i,"u_modeB"),modeMix:e.getUniformLocation(i,"u_modeMix"),orthoMix:e.getUniformLocation(i,"u_orthoMix"),rot:e.getUniformLocation(i,"u_rot"),focalCenter:e.getUniformLocation(i,"u_focalCenter"),focalScale:e.getUniformLocation(i,"u_focalScale"),dpr:e.getUniformLocation(i,"u_dpr"),splitY:e.getUniformLocation(i,"u_splitY")};let q=0,g=0,x=1,L=-1,b=0,B=!0;const ne=()=>{B=!1};window.addEventListener("scroll",ne,{passive:!0});let _=null,w=0,P=.38,y=.28,M=0,R=0,U=!1,W=0,G=0,le=.3,ce=0,I=.3,Y=0,z=.35,D=0,A=.42;const H=window.matchMedia("(prefers-reduced-motion: reduce)").matches;function X(t){t!==g&&((x>=.98||x>.5)&&(q=g),g=t,x=0)}const fe=document.querySelector("[data-cobalt-chamber]"),T=document.querySelector("[data-aperture-top]"),J=document.querySelector("[data-aperture-sticky]");document.getElementById("notes");const de=document.getElementById("research"),me=document.getElementById("projects"),pe=document.querySelector("[data-optical-regime]"),ue=document.querySelector("[data-optical-subject]"),v=document.querySelector("[data-toggle-projection]"),he=document.querySelector("[data-reset-orbit]"),K=Array.from(document.querySelectorAll("[data-stage-variant]")),k={0:["diapsalmata","Chile"],2:["01 · Notes","Notes"],4:["02 · Research","Research"],8:["03 · Projects","Projects"]};function Z(t,o){pe&&(pe.textContent=t),ue&&(ue.textContent=o)}K.forEach(t=>{const o=Number(t.dataset.stageVariant||0),r=t.dataset.stageSection||"",s=t.dataset.stageTitle||"",n=()=>{L!==o&&(L=o,K.forEach(f=>{f===t?f.dataset.active="true":delete f.dataset.active}),X(o),Z(r,s))};t.addEventListener("pointerenter",()=>{B&&n()}),t.addEventListener("pointermove",()=>{B=!0,n()}),t.addEventListener("focusin",n),t.addEventListener("click",n)}),v&&v.addEventListener("click",()=>{const t=_===null?w<.5:!_;_=t,v.setAttribute("aria-pressed",String(t)),v.textContent=t?"Proj: Ortho":"Proj: Persp"}),he&&he.addEventListener("click",()=>{L=-1,K.forEach(r=>delete r.dataset.active),_=null,P=.38,y=.28,M=0,R=0,X(b);const[t,o]=k[b]||k[0];Z(t,o),v&&(v.setAttribute("aria-pressed","false"),v.textContent="Proj: Auto")});const ve=[T,J].filter(t=>!!t),ge=t=>{U=!0,W=t.clientX,G=t.clientY,t.currentTarget.setPointerCapture?.(t.pointerId)},xe=t=>{if(B=!0,le=t.clientX/Math.max(1,window.innerWidth)*2-1,ce=-(t.clientY/Math.max(1,window.innerHeight)*2-1),!U)return;const o=t.clientX-W,r=t.clientY-G;W=t.clientX,G=t.clientY,M=o*.0065,R=r*.0055,P+=M,y=Math.max(-1.15,Math.min(1.15,y+R))},be=()=>{U=!1};ve.forEach(t=>t.addEventListener("pointerdown",ge)),window.addEventListener("pointermove",xe,{passive:!0}),window.addEventListener("pointerup",be,{passive:!0});let Q=0,Le=performance.now();const _e=t=>{if(Q=requestAnimationFrame(_e),document.hidden)return;const o=window.innerWidth,r=window.innerHeight,s=Math.min(window.devicePixelRatio||1,2),n=Math.round(o*s),f=Math.round(r*s);(a.width!==n||a.height!==f)&&(a.width=n,a.height=f,e.viewport(0,0,n,f));let F=r;fe&&(F=fe.getBoundingClientRect().bottom);const ye=(r-F)*s,Ae=r*.46;let E=0;if(F<r*.52&&(E=2,de&&de.getBoundingClientRect().top<=Ae&&(E=4),me&&me.getBoundingClientRect().top<=Ae&&(E=8)),E!==b&&(b=E,L<0)){X(b);const[l,u]=k[b]||k[0];Z(l,u)}let $=o*.72,ee=r*.5,te=Math.min(o,r)*.42;const oe=Math.max(0,Math.min(1,1-F/Math.max(1,r*.85)));if(T&&J){const l=T.getBoundingClientRect(),u=J.getBoundingClientRect(),Ce=l.left+l.width*.5,we=l.top+l.height*.5,Pe=Math.min(l.width,l.height),je=u.left+u.width*.5,Ne=u.top+u.height*.5,Oe=Math.min(u.width,u.height);$=Ce+(je-Ce)*oe,ee=we+(Ne-we)*oe,te=Pe+(Oe-Pe)*oe}else if(T){const l=T.getBoundingClientRect();$=l.left+l.width*.5,ee=l.top+l.height*.5,te=Math.min(l.width,l.height)}const Be=$/Math.max(1,o)*2-1,Ue=-(ee/Math.max(1,r)*2-1),Ie=te/Math.max(1,Math.min(o,r))*.84;z+=(Be-z)*.16,D+=(Ue-D)*.16,A+=(Ie-A)*.16,x=Math.min(1,x+(H?.25:.055));const j=g,Ye=j>=8||j===3?1:0;w+=((_!==null?_?1:0:Ye)-w)*.08,I+=(le-I)*.08,Y+=(ce-Y)*.08,U||(P+=M,y=Math.max(-1.15,Math.min(1.15,y+R)),M*=.92,R*=.92,H||(P+=.0016));const Se=H?1.5:(t-Le)*.001,ze=r/Math.max(1,o),De=o>=r?A*ze:A,ke=o>=r?A:A*(o/Math.max(1,r)),Fe=j===5?1.65:j===0?1.15:.65;e.disable(e.BLEND),e.useProgram(c),e.bindVertexArray(S),e.uniform2f(p.res,n,f),e.uniform1f(p.dpr,s),e.uniform1f(p.splitY,ye),e.uniform2f(p.focalCenter,z,D),e.uniform2f(p.pointer,I,Y),e.uniform1f(p.time,Se),e.uniform1f(p.warpStrength,Fe),e.uniform1f(p.orthoMix,w),e.drawArrays(e.TRIANGLE_STRIP,0,4),e.enable(e.BLEND),e.blendFunc(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA),e.useProgram(i),e.bindVertexArray(se),e.uniform1f(d.time,Se),e.uniform1i(d.modeA,q),e.uniform1i(d.modeB,g),e.uniform1f(d.modeMix,x),e.uniform1f(d.orthoMix,w),e.uniform2f(d.rot,y+Y*.12,P+I*.14),e.uniform2f(d.focalCenter,z,D),e.uniform2f(d.focalScale,De,ke),e.uniform1f(d.dpr,s),e.uniform1f(d.splitY,ye),e.drawArrays(e.LINES,0,ie),e.drawArrays(e.POINTS,ie,Te),e.bindVertexArray(null)};Q=requestAnimationFrame(_e),document.addEventListener("astro:before-swap",()=>{cancelAnimationFrame(Q),ve.forEach(t=>t.removeEventListener("pointerdown",ge)),window.removeEventListener("scroll",ne),window.removeEventListener("pointermove",xe),window.removeEventListener("pointerup",be),document.documentElement.classList.remove("webgl-ready")},{once:!0})}document.addEventListener("astro:page-load",He);
