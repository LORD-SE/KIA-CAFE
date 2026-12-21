import { useEffect, useRef } from 'react';

export interface PourSceneConfig {
  imageWidth: number;
  imageHeight: number;
  alignY: 'center' | 'bottom';
  /** Parabolic water stream control points in natural image pixels */
  stream: {
    x0: number;
    y0: number;
    cx1: number;
    y1: number;
    cx2: number;
    y2: number;
    x3: number;
    y3: number;
    wStart: number;
    wEnd: number;
  };
  /** Filter entry crater & steam origin width in natural image pixels */
  filter: {
    x: number;
    y: number;
    steamSpreadX: number;
    rimHalfW: number;
  };
  /** Coffee drip stream inside the glass server in natural image pixels */
  drip: {
    x: number;
    yStart: number;
    yEnd: number;
    wTop: number;
    wBot: number;
  };
  /** Espresso pool surface ripple bounds in natural image pixels */
  pool: {
    x: number;
    y: number;
    maxRx: number;
    maxRy: number;
  };
}

export const DESKTOP_POUR_CONFIG: PourSceneConfig = {
  imageWidth: 1376,
  imageHeight: 768,
  alignY: 'center',
  stream: {
    x0: 1004,
    y0: 134,
    cx1: 962,
    y1: 178,
    cx2: 932,
    y2: 248,
    x3: 920,
    y3: 326,
    wStart: 13.5,
    wEnd: 8.2,
  },
  filter: {
    x: 920,
    y: 326,
    steamSpreadX: 118,
    rimHalfW: 110,
  },
  drip: {
    x: 890,
    yStart: 548,
    yEnd: 688,
    wTop: 10,
    wBot: 6.5,
  },
  pool: {
    x: 890,
    y: 688,
    maxRx: 96,
    maxRy: 13.5,
  },
};

export const MOBILE_POUR_CONFIG: PourSceneConfig = {
  imageWidth: 768,
  imageHeight: 1376,
  alignY: 'bottom',
  stream: {
    x0: 599,
    y0: 470,
    cx1: 558,
    y1: 524,
    cx2: 526,
    y2: 616,
    x3: 512,
    y3: 728,
    wStart: 12.2,
    wEnd: 7.4,
  },
  filter: {
    x: 512,
    y: 728,
    steamSpreadX: 96,
    rimHalfW: 88,
  },
  drip: {
    x: 495,
    yStart: 962,
    yEnd: 1098,
    wTop: 8.5,
    wBot: 5.5,
  },
  pool: {
    x: 495,
    y: 1098,
    maxRx: 88,
    maxRy: 13,
  },
};

// ---------------------------------------------------------------------------
//  WebGL Real-Time Clear Hot Water Refraction & Braided Laminar Pour Shader
//  Calibrated specifically for sunlit warm plaster walls: crystal-clear
//  refracted background, subtle warm-amber edge refraction creases (never dark
//  oil/chocolate!), asymmetric helical liquid ripples, and live white sunlit
//  specular pockets moving seamlessly down the true ballistic parabola.
// ---------------------------------------------------------------------------

const STREAM_VERTEX_SHADER = `
attribute vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const STREAM_FRAGMENT_SHADER = `
precision highp float;

uniform sampler2D uBaseTex;
uniform float uHasBaseTex;
uniform vec2 uResolution;
uniform vec2 uImageSize;
uniform float uAlignBottom;
uniform float uPourTime; // seconds since water begins slipping over spout lip

// Cubic Bezier control points in image pixels (top-left origin)
uniform vec2 uP0;
uniform vec2 uP1;
uniform vec2 uP2;
uniform vec2 uP3;
uniform vec2 uWidth; // x = start width px, y = end width px

float sq(float x) {
  return x * x;
}

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float noise2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x),
    mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

vec2 bezierPt(float t) {
  float mt = 1.0 - t;
  return mt * mt * mt * uP0
       + 3.0 * mt * mt * t * uP1
       + 3.0 * mt * t * t * uP2
       + t * t * t * uP3;
}

vec2 bezierTan(float t) {
  float mt = 1.0 - t;
  return 3.0 * mt * mt * (uP1 - uP0)
       + 6.0 * mt * t * (uP2 - uP1)
       + 3.0 * t * t * (uP3 - uP2);
}

// Closest point along the cubic Bezier in natural image pixel coordinates
vec4 closestOnStream(vec2 imgPx) {
  float bestD = 1e6;
  float bestT = 0.0;

  const int N = 28;
  for (int i = 0; i <= N; i++) {
    float t = float(i) / float(N);
    vec2 q = bezierPt(t);
    vec2 diff = imgPx - q;
    float d = dot(diff, diff);
    if (d < bestD) {
      bestD = d;
      bestT = t;
    }
  }

  float stepT = 0.5 / float(N);
  for (int j = 0; j < 2; j++) {
    vec2 tang = bezierTan(bestT);
    vec2 q = bezierPt(bestT);
    float len2 = max(dot(tang, tang), 1e-4);
    float dt = dot(imgPx - q, tang) / len2;
    bestT = clamp(bestT + clamp(dt, -stepT, stepT), 0.0, 1.0);
    stepT *= 0.5;
  }

  vec2 q = bezierPt(bestT);
  vec2 tang = normalize(bezierTan(bestT));
  vec2 nrm = vec2(-tang.y, tang.x);
  if (nrm.x < 0.0) nrm = -nrm;

  vec2 diff = imgPx - q;
  float side = dot(diff, nrm);
  float along = dot(diff, tang);
  return vec4(abs(side), bestT, side, along);
}

// Compute natural real-time gooseneck pour profile:
// 0.00-0.14s: glossy clear meniscus slips over spout lip
// 0.14-0.58s: smooth gravity-accelerated descent with crisp leading drop & braided tail
// 0.58s+:     continuous steady braided-laminar hot water stream (matching studio photography)
void streamShape(
  float t,
  float pt,
  out float headT,
  out float leftEdge,
  out float rightEdge,
  out float waveSlope,
  out float tipRound
) {
  // Natural brisk gravity fall (~0.56s from spout mouth to coffee bed)
  float u1 = smoothstep(0.0, 0.16, pt);
  float u2 = clamp((pt - 0.10) / 0.48, 0.0, 1.0);
  headT = clamp(0.11 * u1 + 0.89 * pow(max(u2, 1e-4), 1.55), 0.0, 1.0);

  // Continuity thinning under gravity (wider at spout lip, slender entering filter)
  float baseHalfW = 0.5 * mix(uWidth.x, uWidth.y, pow(max(clamp(t, 0.0, 1.0), 1e-4), 0.72));

  // Real gooseneck pours have a subtle asymmetric braided surface-tension ripple
  // Using monotonic non-shearing yWarp (never multiplying pt * t!) so ripples never glitch over time
  float yWarp = pow(max(clamp(t, 0.0, 1.0), 1e-4), 0.72) * 20.0;
  float tFlow = mod(pt, 120.0);
  float phaseL = yWarp - tFlow * 11.5;
  float phaseR = yWarp - tFlow * 11.5 + 2.05;

  // Stronger scalloped ripples on the fresh leading tail, gently settling into silky braided flow
  float leadEnv = smoothstep(0.18, 0.42, pt) * (1.0 - smoothstep(0.62, 1.05, pt));
  float rippleAmp = 0.075 + 0.11 * leadEnv;
  float edgeEnv = smoothstep(0.0, 0.08, t);

  float rippleL = (sin(phaseL) * 0.72 + sin(phaseL * 1.9 + 0.8) * 0.28) * rippleAmp * edgeEnv;
  float rippleR = (sin(phaseR) * 0.72 + sin(phaseR * 1.9 + 1.4) * 0.28) * rippleAmp * edgeEnv;

  // Brief clear teardrop fullness right at the leading tip while falling
  float falling = 1.0 - smoothstep(0.55, 0.76, pt);
  float distHead = max(0.0, headT - t);
  float dropBelly = falling * exp(-sq((distHead - 0.045) / 0.055)) * 0.38;
  float waist = falling * smoothstep(0.12, 0.35, pt) * -0.18 * exp(-sq((distHead - 0.18) / 0.08));

  // Soft spout-lip meniscus collar hugging the curved bevel opening
  float lipFlare = 0.18 * exp(-t * 28.0);

  // Rounded spherical leading tip cap while mid-air
  tipRound = 1.0;
  if (headT < 0.996) {
    float capSpan = mix(0.055, 0.042, u2);
    float dCap = (headT - t) / capSpan;
    if (dCap <= 0.0) tipRound = 0.0;
    else if (dCap < 1.0) tipRound = sqrt(max(0.0, 1.0 - sq(1.0 - dCap)));
  } else {
    tipRound = 1.0 - smoothstep(0.96, 1.0, t);
  }

  float scaleCommon = (1.0 + dropBelly + waist + lipFlare) * tipRound;
  leftEdge  = -baseHalfW * max(0.0, scaleCommon + rippleL * tipRound);
  rightEdge =  baseHalfW * max(0.0, scaleCommon + rippleR * tipRound);

  waveSlope = (cos(phaseL) - cos(phaseR)) * 0.5 * (0.28 + leadEnv * 0.35);
}

void main() {
  if (uPourTime <= 0.002) {
    gl_FragColor = vec4(0.0);
    return;
  }

  float scale = max(uResolution.x / uImageSize.x, uResolution.y / uImageSize.y);
  vec2 drawSize = uImageSize * scale;
  float offsetX = (uResolution.x - drawSize.x) * 0.5;
  float offsetY = uAlignBottom > 0.5
    ? (uResolution.y - drawSize.y)
    : (uResolution.y - drawSize.y) * 0.5;

  float fragY = uResolution.y - gl_FragCoord.y;
  vec2 imgPx = vec2((gl_FragCoord.x - offsetX) / scale, (fragY - offsetY) / scale);
  vec2 imgUV = imgPx / uImageSize;

  // Fast bounding-box reject
  vec2 bbMin = min(min(uP0, uP1), min(uP2, uP3)) - vec2(32.0);
  vec2 bbMax = max(max(uP0, uP1), max(uP2, uP3)) + vec2(32.0);
  if (imgPx.x < bbMin.x || imgPx.x > bbMax.x || imgPx.y < bbMin.y || imgPx.y > bbMax.y) {
    gl_FragColor = vec4(0.0);
    return;
  }

  vec4 info = closestOnStream(imgPx);
  float t = info.y;
  float side = info.z;
  float along = info.w;

  // Tuck slightly behind spout metal lip (drawn over by kettle PNG)
  if (along < -7.0 && t <= 0.001) {
    gl_FragColor = vec4(0.0);
    return;
  }

  float headT, leftE, rightE, waveSlope, tipRound;
  streamShape(t, uPourTime, headT, leftE, rightE, waveSlope, tipRound);

  // Subtle sunlit cast shadow on the cream plaster wall (shifted slightly down-right)
  float shadowAlpha = 0.0;
  vec4 shInfo = closestOnStream(imgPx - vec2(6.5, 4.0));
  if (shInfo.y <= headT && shInfo.y > 0.015) {
    float shH, shL, shR, shW, shT;
    streamShape(shInfo.y, uPourTime, shH, shL, shR, shW, shT);
    float shHalf = max(0.5, (shR - shL) * 0.72);
    float sDist = shInfo.x / shHalf;
    shadowAlpha = (1.0 - smoothstep(0.0, 1.0, sDist)) * 0.09 * smoothstep(0.015, 0.08, shInfo.y) * smoothstep(0.0, 0.14, uPourTime);
  }

  float centerOff = 0.5 * (leftE + rightE);
  float halfW = max(0.001, 0.5 * (rightE - leftE));
  float localSide = side - centerOff;
  float aa = max(0.55, 0.95 / max(scale, 0.25));

  float waterMask = 0.0;
  if (halfW > 0.35 && t <= headT + 0.01) {
    waterMask = (1.0 - smoothstep(halfW - aa, halfW + aa, abs(localSide))) * smoothstep(-0.006, 0.014, t);
    if (t <= 0.002) {
      waterMask *= smoothstep(-5.0, 1.5, along);
    }
  }

  if (waterMask <= 0.002 && shadowAlpha <= 0.002) {
    gl_FragColor = vec4(0.0);
    return;
  }

  vec3 outRGB = vec3(0.42, 0.29, 0.20);
  float outA = shadowAlpha;

  if (waterMask > 0.002) {
    // Normalized cylindrical coordinate s in [-1, 1] (-1 = sunlit left edge, +1 = shaded right edge)
    float s = clamp(localSide / halfW, -1.0, 1.0);
    float nz = sqrt(max(0.0, 1.0 - s * s));

    vec2 tang = normalize(bezierTan(t));
    vec2 nrm = vec2(-tang.y, tang.x);
    if (nrm.x < 0.0) nrm = -nrm;

    // -----------------------------------------------------------------------
    // 1. CRYSTAL-CLEAR REFRACTION OF THE ACTUAL SUNLIT PLASTER WALL
    // -----------------------------------------------------------------------
    // Monotonic non-shearing gravity coordinate (zero flickering/glitching over time!)
    float yWarp = pow(max(clamp(t, 0.0, 1.0), 1e-4), 0.72) * 20.0;
    float tFlow = mod(uPourTime, 120.0);
    float braid = sin(yWarp - tFlow * 11.5 + s * 2.1);
    float micro = noise2(vec2(s * 2.6, yWarp * 0.68 - tFlow * 6.8)) - 0.5;
    float refrShift = s * (0.009 + 0.007 * nz) + braid * 0.002 + micro * 0.0022;
    vec2 refrUV = imgUV - nrm * refrShift + tang * (waveSlope * 0.004);

    vec3 bg = uHasBaseTex > 0.5
      ? texture2D(uBaseTex, clamp(refrUV, 0.002, 0.998)).rgb
      : vec3(0.92, 0.85, 0.74);

    // Clear hot water stays bright & translucent warm ivory-amber (matches sunlit room!)
    vec3 waterCol = mix(bg, bg * vec3(1.03, 0.98, 0.91), 0.35);

    // -----------------------------------------------------------------------
    // 2. SUBTLE WARM-AMBER REFRACTION CREASES (modulated by moving twist!)
    //    No dark chocolate outline — reads unmistakably as clear hot water!
    // -----------------------------------------------------------------------
    float creaseWave = sin(yWarp - tFlow * 11.5);
    float creasePos = 0.54 + creaseWave * 0.12;
    float creaseL = exp(-sq((s + creasePos) / 0.19));
    float creaseR = exp(-sq((s - creasePos + 0.06) / 0.21));
    float edgeSoft = smoothstep(0.72, 1.0, abs(s));
    float warmTintAmt = clamp((creaseL * 0.36 + creaseR * 0.52 + edgeSoft * 0.28) * (0.72 + 0.32 * abs(braid)), 0.0, 0.62);

    // Natural warm honey-bronze refraction hue matching the photographed Opportunity stream
    vec3 amberRefract = vec3(0.50, 0.33, 0.20);
    // Warm dark metal reflection strictly in the top 10% emerging from the bronze spout
    float spoutTint = exp(-t * 22.0);
    vec3 creaseCol = mix(amberRefract, vec3(0.28, 0.16, 0.09), spoutTint * 0.52);
    waterCol = mix(waterCol, creaseCol, warmTintAmt * 0.72);

    // -----------------------------------------------------------------------
    // 3. MOVING SUNLIT WHITE SPECULAR POCKETS (NO static vertical bars!)
    //    Bright glints ride naturally on the crests of the twisting liquid wave.
    // -----------------------------------------------------------------------
    float glintPulseL = smoothstep(0.05, 0.92, sin(yWarp - tFlow * 11.5 + 0.3));
    float glintPulseR = smoothstep(0.15, 0.95, sin(yWarp - tFlow * 11.5 + 2.35));
    float streakCore = smoothstep(0.45, 0.92, noise2(vec2(s * 4.8, yWarp * 0.92 - tFlow * 9.2)));

    // Crisp organic light ribbons along the sunlit left & bouncing right curve
    float specL = exp(-sq((s + 0.68 - 0.08 * creaseWave) / 0.11)) * (0.36 + 0.64 * glintPulseL);
    float specR = exp(-sq((s - 0.64 + 0.08 * sin(yWarp - tFlow * 11.5 + 2.05)) / 0.11)) * (0.24 + 0.52 * glintPulseR);
    // Translucent bright center refraction filament
    float specCenter = exp(-sq((s + 0.08 - braid * 0.14) / 0.24)) * streakCore * 0.48;

    // Glossy curved specular crescent on the falling leading tip
    float tipGlint = 0.0;
    if (headT < 0.996) {
      float cd = (headT - t) / 0.045;
      tipGlint = exp(-sq((cd - 0.36) / 0.26)) * smoothstep(0.05, 0.75, -s) * 0.78;
    }

    // Tiny crisp highlight right on the spout lip meniscus
    float lipGlint = exp(-t * 30.0) * exp(-sq((s + 0.55) / 0.22)) * 0.55;

    float specSum = specL * 0.86 + specR * 0.62 + specCenter + tipGlint + lipGlint;
    waterCol = mix(waterCol, vec3(1.0, 0.985, 0.955), clamp(specSum * 0.88, 0.0, 0.94));

    float wA = waterMask * 0.92;
    float combinedA = wA + outA * (1.0 - wA);
    outRGB = (waterCol * wA + outRGB * outA * (1.0 - wA)) / max(combinedA, 1e-4);
    outA = combinedA;
  }

  gl_FragColor = vec4(clamp(outRGB, 0.0, 1.0), clamp(outA, 0.0, 1.0));
}
`;

function compileShader(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

interface SplashDrop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  age: number;
  life: number;
}

interface CoffeeBead {
  t: number;
  speed: number;
  radius: number;
}

export interface PourFluidCanvasProps {
  config: PourSceneConfig;
  active: boolean;
  reducedMotion: boolean;
  /** Delay before water starts falling from spout (syncs with kettle entry tilt) */
  pourDelaySec?: number;
  /** Clean background plate URL for real-time Snell's Law liquid refraction */
  baseImageSrc?: string;
  /** Legacy optional water-stream image URL (kept for compatibility, unused in shader path) */
  waterImageSrc?: string;
  className?: string;
}

export function PourFluidCanvas({
  config,
  active,
  reducedMotion,
  pourDelaySec = 0,
  baseImageSrc,
  className = '',
}: PourFluidCanvasProps) {
  const glCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fxCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Layer 1: WebGL Clear Hot Water Stream Shader
  useEffect(() => {
    const canvas = glCanvasRef.current;
    if (!canvas || reducedMotion || !active) return;

    const gl = canvas.getContext('webgl', {
      alpha: true,
      antialias: true,
      depth: false,
      stencil: false,
      premultipliedAlpha: false,
      preserveDrawingBuffer: false,
    });
    if (!gl) return;

    const vs = compileShader(gl, gl.VERTEX_SHADER, STREAM_VERTEX_SHADER);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, STREAM_FRAGMENT_SHADER);
    if (!vs || !fs) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return;
    }
    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(program, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      1,
      1,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      new Uint8Array([233, 214, 190, 255]),
    );

    const uHasBaseTex = gl.getUniformLocation(program, 'uHasBaseTex');
    gl.uniform1f(uHasBaseTex, 0);
    gl.uniform1i(gl.getUniformLocation(program, 'uBaseTex'), 0);

    let disposed = false;
    let img: HTMLImageElement | null = null;
    const onImgLoad = () => {
      if (disposed || !img || img.naturalWidth === 0) return;
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.uniform1f(uHasBaseTex, 1);
    };

    if (baseImageSrc) {
      img = new Image();
      img.decoding = 'async';
      img.src = baseImageSrc;
      if (img.complete && img.naturalWidth > 0) {
        onImgLoad();
      } else {
        img.addEventListener('load', onImgLoad, { once: true });
      }
    }

    const s = config.stream;
    gl.uniform2f(gl.getUniformLocation(program, 'uImageSize'), config.imageWidth, config.imageHeight);
    gl.uniform1f(gl.getUniformLocation(program, 'uAlignBottom'), config.alignY === 'bottom' ? 1 : 0);
    gl.uniform2f(gl.getUniformLocation(program, 'uP0'), s.x0, s.y0);
    gl.uniform2f(gl.getUniformLocation(program, 'uP1'), s.cx1, s.y1);
    gl.uniform2f(gl.getUniformLocation(program, 'uP2'), s.cx2, s.y2);
    gl.uniform2f(gl.getUniformLocation(program, 'uP3'), s.x3, s.y3);
    gl.uniform2f(gl.getUniformLocation(program, 'uWidth'), s.wStart, s.wEnd);

    const uResolution = gl.getUniformLocation(program, 'uResolution');
    const uPourTime = gl.getUniformLocation(program, 'uPourTime');

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const cssW = Math.max(1, rect.width);
      const cssH = Math.max(1, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uResolution, canvas.width, canvas.height);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    let rafId = 0;
    const startTime = performance.now();
    let contextLost = false;

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
      cancelAnimationFrame(rafId);
    };
    canvas.addEventListener('webglcontextlost', handleContextLost, false);

    const render = (now: number) => {
      if (contextLost || disposed) return;
      const elapsed = (now - startTime) * 0.001;
      const pourTime = Math.max(0, elapsed - pourDelaySec);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (pourTime > 0.002) {
        gl.uniform1f(uPourTime, pourTime);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      if (img) img.removeEventListener('load', onImgLoad);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      gl.deleteTexture(texture);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [active, baseImageSrc, config, pourDelaySec, reducedMotion]);

  // Layer 2: 2D Canvas splash crown micro-droplets, coffee beads, meniscus ripples & curling steam
  useEffect(() => {
    const canvas = fxCanvasRef.current;
    if (!canvas || reducedMotion || !active) return;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let rafId = 0;
    let cssW = 0;
    let cssH = 0;
    let scale = 1;
    let offsetX = 0;
    let offsetY = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      cssW = Math.max(1, rect.width);
      cssH = Math.max(1, rect.height);
      const maxDpr = window.innerWidth < 1024 ? 1.5 : 2;
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      scale = Math.max(cssW / config.imageWidth, cssH / config.imageHeight);
      const drawW = config.imageWidth * scale;
      const drawH = config.imageHeight * scale;
      offsetX = (cssW - drawW) * 0.5;
      offsetY = config.alignY === 'bottom' ? cssH - drawH : (cssH - drawH) * 0.5;
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const tx = (x: number) => offsetX + x * scale;
    const ty = (y: number) => offsetY + y * scale;

    const beads: CoffeeBead[] = Array.from({ length: 5 }, (_, i) => ({
      t: i / 5,
      speed: 0.92 + Math.random() * 0.35,
      radius: 2.2 + Math.random() * 1.8,
    }));

    const drops: SplashDrop[] = Array.from({ length: 12 }, (_, i) => ({
      x: 0,
      y: 0,
      vx: (Math.random() - 0.5) * 78,
      vy: -32 - Math.random() * 56,
      r: 0.95 + Math.random() * 1.45,
      age: (i / 12) * 0.58,
      life: 0.36 + Math.random() * 0.26,
    }));

    const d = config.drip;
    const pl = config.pool;

    let last = performance.now();
    let elapsed = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      elapsed += dt;

      ctx.clearRect(0, 0, cssW, cssH);

      const pourTime = Math.max(0, elapsed - pourDelaySec);
      // Matches shader leading drop arrival at t ~ 0.58s
      const impactIntensity = Math.min(1, Math.max(0, (pourTime - 0.54) / 0.16));

      // 1. Filter crater splash glow & crisp glossy micro-droplets once water hits the grounds
      if (impactIntensity > 0.01) {
        const fx = tx(config.filter.x);
        const fy = ty(config.filter.y);
        const pulse = 0.5 + 0.5 * Math.sin(elapsed * 9.5);
        const cr = (13 + pulse * 4) * scale;
        const cg = ctx.createRadialGradient(fx, fy, 0.8, fx, fy, cr);
        cg.addColorStop(0, `rgba(255, 250, 238, ${(0.44 * impactIntensity).toFixed(3)})`);
        cg.addColorStop(0.45, `rgba(255, 240, 212, ${(0.20 * impactIntensity).toFixed(3)})`);
        cg.addColorStop(1, 'rgba(255, 240, 212, 0)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.ellipse(fx, fy, cr * 1.25, cr * 0.48, 0, 0, Math.PI * 2);
        ctx.fill();

        for (let r = 0; r < 2; r++) {
          const ru = (elapsed * 1.55 + r * 0.5) % 1;
          const rrx = (5 + 20 * ru) * scale;
          const rry = (1.5 + 4.8 * ru) * scale;
          const ra = Math.sin(ru * Math.PI) * 0.30 * impactIntensity;
          ctx.strokeStyle = `rgba(255, 248, 234, ${ra.toFixed(3)})`;
          ctx.lineWidth = Math.max(0.7, 1.2 * (1 - ru * 0.5) * scale);
          ctx.beginPath();
          ctx.ellipse(fx, fy, rrx, rry, 0, 0, Math.PI * 2);
          ctx.stroke();
        }

        for (const dr of drops) {
          dr.age += dt;
          if (dr.age >= dr.life) {
            dr.age = 0;
            dr.vx = (Math.random() - 0.5) * 74;
            dr.vy = -30 - Math.random() * 52;
            dr.life = 0.34 + Math.random() * 0.26;
          }
          const u = dr.age / dr.life;
          const dx = dr.vx * dr.age;
          const dy = dr.vy * dr.age + 150 * dr.age * dr.age;
          if (dy > 6) continue;
          const dropAlpha = (1 - u) * 0.72 * impactIntensity;
          const px = tx(config.filter.x + dx);
          const py = ty(config.filter.y + dy);
          const rr = dr.r * scale;

          ctx.fillStyle = `rgba(255, 249, 236, ${dropAlpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(px, py, rr, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 2. Coffee drip stream glints & falling amber beads inside the glass server
      const dripTop = ty(d.yStart);
      const dripBot = ty(d.yEnd);
      const dripX = tx(d.x);
      ctx.save();
      for (const b of beads) {
        b.t = (b.t + dt * b.speed * (0.7 + b.t * 0.9)) % 1;
        const by = dripTop + (dripBot - dripTop) * b.t;
        const alpha = Math.sin(b.t * Math.PI) * 0.62;
        const bw = (d.wTop + (d.wBot - d.wTop) * b.t) * 0.42 * scale;
        ctx.fillStyle = `rgba(218, 128, 36, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(dripX, by, Math.max(1.2, bw), b.radius * scale, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 3. Concentric espresso meniscus ripples in the glass server
      const pX = tx(pl.x);
      const pY = ty(pl.y);
      for (let i = 0; i < 4; i++) {
        const u = (elapsed * 0.55 + i * 0.25) % 1;
        const rx = (8 + pl.maxRx * u) * scale;
        const ry = (1.5 + pl.maxRy * u) * scale;
        const alpha = Math.sin(u * Math.PI) * (1 - u * 0.5) * 0.34;
        ctx.strokeStyle = `rgba(255, 224, 174, ${alpha.toFixed(3)})`;
        ctx.lineWidth = Math.max(0.8, (1.8 - u * 0.8) * scale);
        ctx.beginPath();
        ctx.ellipse(pX, pY, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [active, config, pourDelaySec, reducedMotion]);

  if (reducedMotion) return null;

  return (
    <>
      <canvas
        ref={glCanvasRef}
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
      />
      <canvas
        ref={fxCanvasRef}
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
      />
    </>
  );
}
