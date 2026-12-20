import { useEffect, useRef, useState, type RefObject } from 'react';

export interface OverheadBrewShaderConfig {
  imageWidth: number;
  imageHeight: number;
  alignY: 'center' | 'bottom';
  /** Quadratic Bezier centerline of the real photographed water stream (image pixels) */
  stream: {
    x0: number;
    y0: number;
    cx: number;
    cy: number;
    x1: number;
    y1: number;
    wStart: number;
    wEnd: number;
  };
  /** Exact inner coffee bloom ellipse inside the crinkled paper filter (image pixels) */
  bloom: {
    cx: number;
    cy: number;
    rx: number;
    ry: number;
  };
  /** Exact bounding ellipse of the photographed steam plume above the filter (image pixels) */
  steam: {
    cx: number;
    cy: number;
    rx: number;
    ry: number;
  };
  /** Exact sunlit amber caustic reflection zone beside the carafe (image pixels) */
  caustic: {
    cx: number;
    cy: number;
    rx: number;
    ry: number;
  };
}

export const DESKTOP_OVERHEAD_SHADER: OverheadBrewShaderConfig = {
  imageWidth: 1672,
  imageHeight: 941,
  alignY: 'center',
  stream: {
    x0: 1390,
    y0: 266,
    cx: 1344,
    cy: 382,
    x1: 1320,
    y1: 526,
    wStart: 22,
    wEnd: 14,
  },
  bloom: {
    cx: 1303,
    cy: 526,
    rx: 106,
    ry: 94,
  },
  steam: {
    cx: 1272,
    cy: 245,
    rx: 105,
    ry: 210,
  },
  caustic: {
    cx: 1478,
    cy: 814,
    rx: 126,
    ry: 104,
  },
};

export const MOBILE_OVERHEAD_SHADER: OverheadBrewShaderConfig = {
  imageWidth: 1024,
  imageHeight: 1536,
  alignY: 'bottom',
  stream: {
    x0: 769,
    y0: 526,
    cx: 716,
    cy: 712,
    x1: 674,
    y1: 926,
    wStart: 25,
    wEnd: 15.5,
  },
  bloom: {
    cx: 662,
    cy: 932,
    rx: 128,
    ry: 104,
  },
  steam: {
    cx: 626,
    cy: 642,
    rx: 112,
    ry: 206,
  },
  caustic: {
    cx: 806,
    cy: 1268,
    rx: 142,
    ry: 118,
  },
};

const VERTEX_SHADER = `
attribute vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

// Real-time photographic optical flow & refraction shader:
// Animates the ACTUAL photographed pixels of the water stream, coffee bloom foam,
// rising wispy steam, and sunlit carafe caustics — zero synthetic stickers or cartoon shapes.
const FRAGMENT_SHADER = `
precision highp float;

uniform sampler2D uTex;
uniform vec2 uResolution;
uniform vec2 uImageSize;
uniform float uAlignBottom;
uniform float uTime;

// Stream quadratic Bezier in normalized image UV (top-left origin)
uniform vec2 uS0;
uniform vec2 uSC;
uniform vec2 uS1;
uniform vec2 uSW; // x = wStart, y = wEnd (in UV height units)

// Coffee bloom ellipse in normalized image UV
uniform vec4 uBloom; // xy = center, zw = radii

// Steam plume ellipse in normalized image UV
uniform vec4 uSteam; // xy = center, zw = radii

// Carafe amber caustic ellipse in normalized image UV
uniform vec4 uCaustic; // xy = center, zw = radii

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
  for (int i = 0; i < 4; i++) {
    v += a * vnoise(p);
    p = rot * p * 2.03 + vec2(11.3, 7.7);
    a *= 0.5;
  }
  return v;
}

float luma(vec3 c) {
  return dot(c, vec3(0.299, 0.587, 0.114));
}

// Fast distance & parameter t along the quadratic Bezier water stream in aspect-corrected space
vec3 streamEval(vec2 uv, float aspect) {
  vec2 p = vec2(uv.x * aspect, uv.y);
  vec2 a = vec2(uS0.x * aspect, uS0.y);
  vec2 b = vec2(uSC.x * aspect, uSC.y);
  vec2 c = vec2(uS1.x * aspect, uS1.y);

  float bestD = 1e6;
  float bestT = 0.0;
  float bestSide = 0.0;

  for (int i = 0; i <= 14; i++) {
    float t = float(i) / 14.0;
    float mt = 1.0 - t;
    vec2 q = mt * mt * a + 2.0 * mt * t * b + t * t * c;
    vec2 diff = p - q;
    float d = length(diff);
    if (d < bestD) {
      bestD = d;
      bestT = t;
      vec2 tang = normalize(2.0 * mt * (b - a) + 2.0 * t * (c - b));
      vec2 nrm = vec2(-tang.y, tang.x);
      bestSide = dot(diff, nrm);
    }
  }
  return vec3(bestD, bestT, bestSide);
}

vec2 streamTangentUV(float t) {
  float mt = 1.0 - t;
  vec2 d = 2.0 * mt * (uSC - uS0) + 2.0 * t * (uS1 - uSC);
  return normalize(d);
}

// Two-phase seamless flow-map sampler (never accumulates infinite UV distortion)
vec3 sampleFlow(vec2 uv, vec2 vel, float speed, float cycle) {
  float p0 = fract(uTime * speed + cycle);
  float p1 = fract(p0 + 0.5);
  float blend = abs(2.0 * p0 - 1.0);
  vec3 c0 = texture2D(uTex, clamp(uv - vel * (p0 - 0.5), 0.001, 0.999)).rgb;
  vec3 c1 = texture2D(uTex, clamp(uv - vel * (p1 - 0.5), 0.001, 0.999)).rgb;
  return mix(c0, c1, blend);
}

// Organic boiling foam + concentric ripples height field centered at the plunge point
float coffeeHeight(vec2 p, vec2 imp, float rNorm, float t) {
  float d = length(p - imp);
  // Concentric traveling ripples radiating outward from water impact
  float ripple =
    sin(d * 185.0 - t * 6.8) * exp(-d * 11.5) * 0.55 +
    sin(d * 310.0 - t * 10.2 + 1.4) * exp(-d * 15.0) * 0.25;
  // Swirling organic CO2 bloom bubbles rising continuously
  float angle = atan(p.y - imp.y, p.x - imp.x);
  vec2 swirlUV = vec2(d * 26.0 - t * 0.65, angle * 3.183 + t * 0.14);
  float boil = (fbm(swirlUV * 2.2) - 0.5) * 0.72;
  float micro = (vnoise(p * 145.0 - normalize(p - imp + 1e-4) * t * 1.15) - 0.5) * 0.45;
  return (ripple + boil + micro) * (1.0 - smoothstep(0.68, 1.0, rNorm));
}

void main() {
  // Exact object-cover projection matching the CSS <img> 1:1
  float scale = max(uResolution.x / uImageSize.x, uResolution.y / uImageSize.y);
  vec2 drawSize = uImageSize * scale;
  float offsetX = (uResolution.x - drawSize.x) * 0.5;
  float offsetY = uAlignBottom > 0.5 ? (uResolution.y - drawSize.y) : (uResolution.y - drawSize.y) * 0.5;
  float cssY = uResolution.y - gl_FragCoord.y;
  vec2 uv = vec2((gl_FragCoord.x - offsetX) / drawSize.x, (cssY - offsetY) / drawSize.y);

  float aspect = uImageSize.x / uImageSize.y;
  vec3 baseCol = texture2D(uTex, clamp(uv, 0.0, 1.0)).rgb;
  float baseLum = luma(baseCol);

  // Subtle entrance ramp so brewing flows smoothly immediately on arrival
  float intro = smoothstep(0.0, 0.45, uTime);
  vec3 col = baseCol;

  // =========================================================================
  // 1. REAL PHOTOGRAPHED RISING STEAM (gentle upward curl advection)
  // =========================================================================
  vec2 sRel = (uv - uSteam.xy) / uSteam.zw;
  float sDist = length(sRel);
  float steamMask = (1.0 - smoothstep(0.45, 1.0, sDist)) * smoothstep(0.56, 0.74, baseLum);
  // Protect the crisp dark spout tip / kettle silhouette on the right
  vec3 stInfoPre = streamEval(uv, aspect);
  float halfWPre = mix(uSW.x, uSW.y, pow(max(stInfoPre.y, 0.0001), 0.72));
  steamMask *= smoothstep(halfWPre * 1.15, halfWPre * 2.4, stInfoPre.x);

  if (steamMask > 0.005) {
    float curlX = (fbm(uv * vec2(8.0, 6.0) + vec2(0.0, uTime * 0.22)) - 0.5) * 0.018;
    vec2 steamVel = vec2(curlX + 0.006, 0.036); // sample slightly lower pixels to drift UPWARD
    vec3 steamCol = sampleFlow(uv, steamVel, 0.42, 0.0);
    // Subtle shimmering sunlit vapor breath on real wispy highlights
    float wispWave = fbm(vec2(uv.x * 16.0 - curlX * 22.0, uv.y * 12.0 + uTime * 0.58));
    float wispGain = (wispWave - 0.46) * 0.068 * steamMask * intro;
    col = mix(col, steamCol, steamMask * 0.88 * intro) + vec3(1.0, 0.96, 0.89) * wispGain;
  }

  // =========================================================================
  // 2. REAL PHOTOGRAPHED COFFEE BLOOM, FOAMING BUBBLES & RIPPLES
  // =========================================================================
  vec2 bRel = (uv - uBloom.xy) / uBloom.zw;
  float bDist = length(bRel);
  // Strictly lock to the real dark coffee & golden foam pixels (NEVER warp bright paper filter!)
  float coffeeOnly = 1.0 - smoothstep(0.58, 0.82, baseLum);
  float bloomMask = (1.0 - smoothstep(0.76, 1.0, bDist)) * coffeeOnly;

  // Higher turbulence zone right where the pouring stream plunges into the grounds
  vec2 impDiff = vec2((uv.x - uS1.x) * aspect, uv.y - uS1.y);
  float impDist = length(impDiff);
  float plungeMask = exp(-impDist * impDist / 0.00145) * bloomMask;

  if (bloomMask > 0.005) {
    vec2 pAsp = vec2(uv.x * aspect, uv.y);
    vec2 impAsp = vec2(uS1.x * aspect, uS1.y);
    vec2 radDir = normalize(pAsp - impAsp + vec2(1e-5, 0.0));
    vec2 swirlDir = vec2(-radDir.y, radDir.x);

    // Dual-phase radial outward + gentle spiral advection using the REAL coffee foam texture
    float radialStrength = 0.0155 * (1.0 - smoothstep(0.18, 1.0, bDist)) + 0.008 * plungeMask;
    vec2 coffeeVelUV = (radDir * radialStrength + swirlDir * 0.0075 * (1.0 - bDist * 0.45));
    coffeeVelUV.x /= aspect;
    vec3 flowedCoffee = sampleFlow(uv, coffeeVelUV, 0.34, 0.31);

    // Second fine fast-churning layer right inside the frothy whitewater impact ring
    vec2 churnVel = (radDir * 0.022 + swirlDir * 0.016);
    churnVel.x /= aspect;
    vec3 churned = sampleFlow(uv, churnVel, 0.92, 0.77);
    flowedCoffee = mix(flowedCoffee, churned, plungeMask * 0.62);

    // Analytic surface normal from concentric impact ripples + organic CO2 degassing bubbles
    float eps = 0.0024;
    float h0 = coffeeHeight(pAsp, impAsp, bDist, uTime);
    float hx = coffeeHeight(pAsp + vec2(eps, 0.0), impAsp, bDist, uTime);
    float hy = coffeeHeight(pAsp + vec2(0.0, eps), impAsp, bDist, uTime);
    vec2 slope = vec2(h0 - hx, h0 - hy) / eps;

    // Gentle real-index-of-refraction pixel bend from the moving surface waves
    vec2 refractUV = uv + slope * 0.00028 * bloomMask * intro;
    vec3 refractCol = texture2D(uTex, clamp(refractUV, 0.0, 1.0)).rgb;
    vec3 coffeeCol = mix(flowedCoffee, refractCol, 0.38);

    // Physical Blinn-Phong morning-sun specular sheen matching the photo's upper-left window sun
    vec3 nrm = normalize(vec3(slope.x * 0.024, slope.y * 0.024, 1.0));
    vec3 lightDir = normalize(vec3(-0.68, -0.64, 0.36));
    vec3 viewDir = vec3(0.0, 0.0, 1.0);
    vec3 halfVec = normalize(lightDir + viewDir);
    float spec = pow(max(dot(nrm, halfVec), 0.0001), 22.0);
    float diff = dot(nrm, lightDir) * 0.5 + 0.5;

    // Only real golden foam rims & wet bubble caps catch bright sparkling highlights!
    float foamRim = smoothstep(0.14, 0.54, luma(coffeeCol));
    vec3 wetSheen = vec3(1.0, 0.87, 0.68) * spec * (0.28 + foamRim * 0.85) * bloomMask * intro;
    // Subtle dark trough / lit crest contrast on concentric ripples
    float crestLight = (diff - 0.5) * 0.22 * bloomMask * intro;

    // Organic effervescent CO2 bubble micro-twinkle strictly on real bright foam edges
    float bubbleCell = vnoise(vec2(uv.x * aspect, uv.y) * 185.0 - radDir * uTime * 2.2);
    float popPulse = smoothstep(0.76, 0.96, bubbleCell) * foamRim * (0.5 + 0.5 * sin(uTime * 8.5 + bubbleCell * 24.0));
    vec3 foamPop = vec3(1.0, 0.91, 0.76) * popPulse * 0.26 * bloomMask * intro;

    // Frothy plunge aeration right where the water pierces the bed
    float froth = (0.5 + 0.5 * fbm(vec2(impDiff * 130.0) - radDir * uTime * 3.8));
    vec3 impactAeration = vec3(1.0, 0.92, 0.78) * froth * plungeMask * 0.22 * intro;

    coffeeCol = coffeeCol * (1.0 + crestLight) + wetSheen + foamPop + impactAeration;
    col = mix(col, coffeeCol, bloomMask * 0.94 * intro);
  }

  // =========================================================================
  // 3. REAL PHOTOGRAPHED POURING WATER STREAM (gravity-accelerated UV flow)
  // =========================================================================
  vec3 stInfo = streamEval(uv, aspect);
  float stDist = stInfo.x;
  float stT = stInfo.y;
  float stSide = stInfo.z;
  float halfW = mix(uSW.x, uSW.y, pow(max(stT, 0.0001), 0.72));

  // Crisp feathered tube locked tightly to the photographed liquid column
  float streamRadial = 1.0 - smoothstep(halfW * 0.58, halfW * 1.12, stDist);
  // Protect the crisp dark metallic spout rim at the top (t=0) and feather cleanly into plunge foam (t=1)
  float streamEnds = smoothstep(0.01, 0.08, stT) * (1.0 - smoothstep(0.95, 1.0, stT));
  float streamMask = streamRadial * streamEnds;

  if (streamMask > 0.005) {
    vec2 tang = streamTangentUV(stT);
    // Gravity acceleration: noticeably faster rushing downward into the coffee filter
    float grav = mix(0.65, 1.75, stT);
    float edgeRipple = sin(stT * 28.0 - uTime * 24.0) * 0.0014 * (0.3 + stT * 0.7);
    vec2 nrmUV = vec2(-tang.y, tang.x);
    vec2 flowVel = tang * 0.082 * grav;

    // Seamless two-phase flow directly on the REAL glass-clear water stream pixels!
    vec3 waterCol = sampleFlow(uv + nrmUV * edgeRipple, flowVel, 1.45, 0.19);

    // Razor-sharp traveling refraction streaks modulated by the REAL water luminance
    float sideNorm = stSide / max(halfW, 1e-4);
    float longitudinal =
      vnoise(vec2(sideNorm * 5.2, stT * 10.5 - uTime * 11.5 * grav)) * 0.65 +
      vnoise(vec2(sideNorm * 11.0 + 3.1, stT * 21.0 - uTime * 18.0 * grav)) * 0.35;

    float waterHighlight = smoothstep(0.55, 0.94, luma(waterCol));
    // Crisp specular light glints flashing along the moving stream ridges
    float glint = smoothstep(0.54, 0.88, longitudinal) * (0.35 + waterHighlight * 0.95);
    // Slight cool-dark refractive trough between bright liquid beads for unmistakable speed & depth
    float trough = (0.44 - longitudinal) * 0.24;

    // Rim-focus brightness so the cylindrical water column catches golden morning light on its curve
    float rim = smoothstep(0.32, 0.88, abs(sideNorm));
    vec3 flowingStream =
      waterCol * (1.0 + trough * streamMask) +
      vec3(1.0, 0.96, 0.88) * glint * (0.22 + rim * 0.18) * streamMask * intro;

    col = mix(col, flowingStream, streamMask * 0.96 * intro);
  }

  // =========================================================================
  // 4. LIVING AMBER CARAFE CAUSTICS (subtle sunlight shimmer through coffee)
  // =========================================================================
  vec2 cRel = (uv - uCaustic.xy) / uCaustic.zw;
  float cDist = length(cRel);
  float warmAmber = smoothstep(0.18, 0.52, baseCol.r - baseCol.b);
  float causticMask = (1.0 - smoothstep(0.25, 1.0, cDist)) * warmAmber;
  if (causticMask > 0.005) {
    float cWave =
      fbm(uv * vec2(28.0, 22.0) + vec2(uTime * 0.48, -uTime * 0.36)) *
      vnoise(uv * vec2(42.0, 34.0) - vec2(uTime * 0.72, uTime * 0.42));
    float shimmer = (cWave - 0.24) * 0.24 * causticMask * intro;
    col += vec3(1.0, 0.72, 0.34) * max(-0.04, shimmer);
  }

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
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

export interface OverheadBrewShaderProps {
  config: OverheadBrewShaderConfig;
  imageRef: RefObject<HTMLImageElement | null>;
  active: boolean;
  reducedMotion: boolean;
}

/**
 * Single-pass WebGL optical flow & refraction shader animating the real
 * photographed water stream, blooming espresso foam, rising wispy steam,
 * and sunlit carafe caustics without any synthetic shapes or extra downloads.
 */
export function OverheadBrewShader({
  config,
  imageRef,
  active,
  reducedMotion,
}: OverheadBrewShaderProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const imgEl = imageRef.current;
    if (!canvas || !imgEl || reducedMotion || !active) {
      setReady(false);
      return;
    }

    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: false,
      preserveDrawingBuffer: false,
      powerPreference: 'default',
    });

    if (!gl) return;

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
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

    // Full-screen single triangle covering clip space
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(program, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    // Upload the already-loaded photograph as a single GPU texture (zero extra fetch!)
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    let textureUploaded = false;
    const uploadTexture = () => {
      if (!imgEl.complete || imgEl.naturalWidth === 0) return false;
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, imgEl);
      textureUploaded = true;
      setReady(true);
      return true;
    };

    const onImgLoad = () => {
      uploadTexture();
    };
    if (!uploadTexture()) {
      imgEl.addEventListener('load', onImgLoad, { once: true });
    }

    // Bind static geometric uniforms normalized to [0..1] image UV space
    const W = config.imageWidth;
    const H = config.imageHeight;
    gl.uniform2f(gl.getUniformLocation(program, 'uImageSize'), W, H);
    gl.uniform1f(gl.getUniformLocation(program, 'uAlignBottom'), config.alignY === 'bottom' ? 1 : 0);
    gl.uniform2f(gl.getUniformLocation(program, 'uS0'), config.stream.x0 / W, config.stream.y0 / H);
    gl.uniform2f(gl.getUniformLocation(program, 'uSC'), config.stream.cx / W, config.stream.cy / H);
    gl.uniform2f(gl.getUniformLocation(program, 'uS1'), config.stream.x1 / W, config.stream.y1 / H);
    gl.uniform2f(
      gl.getUniformLocation(program, 'uSW'),
      (config.stream.wStart * 0.5) / H,
      (config.stream.wEnd * 0.5) / H,
    );
    gl.uniform4f(
      gl.getUniformLocation(program, 'uBloom'),
      config.bloom.cx / W,
      config.bloom.cy / H,
      config.bloom.rx / W,
      config.bloom.ry / H,
    );
    gl.uniform4f(
      gl.getUniformLocation(program, 'uSteam'),
      config.steam.cx / W,
      config.steam.cy / H,
      config.steam.rx / W,
      config.steam.ry / H,
    );
    gl.uniform4f(
      gl.getUniformLocation(program, 'uCaustic'),
      config.caustic.cx / W,
      config.caustic.cy / H,
      config.caustic.rx / W,
      config.caustic.ry / H,
    );
    gl.uniform1i(gl.getUniformLocation(program, 'uTex'), 0);

    const uResolution = gl.getUniformLocation(program, 'uResolution');
    const uTime = gl.getUniformLocation(program, 'uTime');

    let cssW = 1;
    let cssH = 1;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      cssW = Math.max(1, rect.width);
      cssH = Math.max(1, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth < 1024 ? 1.5 : 2);
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uResolution, canvas.width, canvas.height);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    let rafId = 0;
    let startTime = performance.now();
    let contextLost = false;

    const handleContextLost = (event: Event) => {
      event.preventDefault();
      contextLost = true;
      setReady(false);
      cancelAnimationFrame(rafId);
    };
    canvas.addEventListener('webglcontextlost', handleContextLost, false);

    const render = (now: number) => {
      if (contextLost) return;
      if (textureUploaded) {
        const elapsed = (now - startTime) * 0.001;
        gl.uniform1f(uTime, elapsed);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      rafId = requestAnimationFrame(render);
    };

    startTime = performance.now();
    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      imgEl.removeEventListener('load', onImgLoad);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      gl.deleteTexture(texture);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [active, config, imageRef, reducedMotion]);

  if (reducedMotion) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full transition-opacity duration-500 ${
        ready ? 'opacity-100' : 'opacity-0'
      }`}
    />
  );
}
