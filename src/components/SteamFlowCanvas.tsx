import { useEffect, useRef } from 'react';

export interface SteamFlowConfig {
  imageWidth: number;
  imageHeight: number;
  alignY: 'center' | 'bottom';
  /** Left & right natural image X coords on the bare wall just outside the real steam plume */
  wallLeftX: number;
  wallRightX: number;
  /** Center base of the real photographed steam plume right above the filter rim (image px) */
  originX: number;
  originY: number;
  /** Half-width of the real photographed steam plume at its base (image px) */
  baseWidth: number;
  /** Height of the real photographed steam plume above the filter rim (image px) */
  plumeHeight: number;
  /** Width spread factor as the plume widens upward */
  spreadFactor: number;
  /** Horizontal lean of the real photographed steam plume (+ right, - left) in image px */
  driftX: number;
  /** Hard vertical ceiling boundary (image px): pixels at/below are locked (protects filter rim) */
  minRimY: number;
  /** Hard horizontal boundary (image px): pixels at/right are locked (protects kettle spout) */
  maxSafeX: number;
  /** Continuous vertical rise travel fraction per seamless cycle */
  riseTravel: number;
  /** Gentle organic curl/billow amplitude */
  curlStrength: number;
  /** Seamless cycle rate in Hz (lower = calmer, silkier rising motion) */
  cycleRate: number;
}

export const ABOUT_DESKTOP_STEAM_FLOW: SteamFlowConfig = {
  imageWidth: 1376,
  imageHeight: 768,
  alignY: 'center',
  wallLeftX: 640,
  wallRightX: 1020,
  originX: 830,
  originY: 292,
  baseWidth: 162,
  plumeHeight: 292,
  spreadFactor: 1.55,
  driftX: -55,
  minRimY: 292,
  maxSafeX: 1376,
  riseTravel: 0.072,
  curlStrength: 0.011,
  cycleRate: 0.105,
};

export const ABOUT_MOBILE_STEAM_FLOW: SteamFlowConfig = {
  imageWidth: 768,
  imageHeight: 1376,
  alignY: 'bottom',
  wallLeftX: 310,
  wallRightX: 620,
  originX: 468,
  originY: 708,
  baseWidth: 132,
  plumeHeight: 455,
  spreadFactor: 1.58,
  driftX: -22,
  minRimY: 708,
  maxSafeX: 768,
  riseTravel: 0.062,
  curlStrength: 0.012,
  cycleRate: 0.1,
};

export const OPPORTUNITY_DESKTOP_STEAM_FLOW: SteamFlowConfig = {
  imageWidth: 1376,
  imageHeight: 768,
  alignY: 'center',
  wallLeftX: 890,
  wallRightX: 1118,
  originX: 1018,
  originY: 276,
  baseWidth: 108,
  plumeHeight: 268,
  spreadFactor: 1.5,
  driftX: 44,
  minRimY: 276,
  maxSafeX: 1124,
  riseTravel: 0.068,
  curlStrength: 0.01,
  cycleRate: 0.105,
};

export const OPPORTUNITY_MOBILE_STEAM_FLOW: SteamFlowConfig = {
  imageWidth: 848,
  imageHeight: 1264,
  alignY: 'bottom',
  wallLeftX: 410,
  wallRightX: 615,
  originX: 505,
  originY: 586,
  baseWidth: 102,
  plumeHeight: 330,
  spreadFactor: 1.46,
  driftX: 48,
  minRimY: 586,
  maxSafeX: 622,
  riseTravel: 0.06,
  curlStrength: 0.011,
  cycleRate: 0.1,
};

const VERTEX_SHADER = `
attribute vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

// Pure Continuous Real-Steam Flow Shader:
// - Extracts ONLY the photographed steam veil above the bare warm wall (zero added steam/wisps).
// - Keeps the wall, sunlight shadows, paper filter, and kettle spout 100% locked.
// - Advects the steam continuously along its own natural spine curve using symmetric
//   dual-phase upward flow and silky low-frequency curl waves (never pinches or stalls).
// - Writes un-premultiplied RGBA directly (gl.disable(gl.BLEND)) so there is zero dark halo.
const FRAGMENT_SHADER = `
precision highp float;

uniform sampler2D uBaseTex;
uniform float uHasBaseTex;
uniform vec2 uResolution;
uniform vec2 uImageSize;
uniform float uAlignBottom;
uniform float uTime;

uniform vec2 uWallX;        // x = wallLeftX, y = wallRightX (image px)
uniform vec2 uOrigin;       // natural image px
uniform vec2 uBounds;       // x = baseWidth, y = plumeHeight
uniform vec2 uShape;        // x = spreadFactor, y = driftX
uniform vec2 uSafeBounds;   // x = minRimY, y = maxSafeX
uniform vec3 uFlow;         // x = riseTravel, y = curlStrength, z = cycleRate

float hash21(vec2 p) {
  p = fract(p * vec2(127.1, 311.7));
  p += dot(p, p + 34.23);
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

float smoothNoise(vec2 p) {
  return
    vnoise(p) * 0.65 +
    vnoise(p * 1.9 + vec2(7.3, 4.1)) * 0.35;
}

vec2 smoothCurl(vec2 p) {
  float e = 0.14;
  float n1 = smoothNoise(p + vec2(0.0, e));
  float n2 = smoothNoise(p - vec2(0.0, e));
  float n3 = smoothNoise(p + vec2(e, 0.0));
  float n4 = smoothNoise(p - vec2(e, 0.0));
  return vec2(n1 - n2, n4 - n3) / (2.0 * e);
}

// Smooth bare-wall reference interpolated horizontally between left & right bare-wall samples
vec3 estimateWall(vec2 imgUV) {
  float uL = uWallX.x / uImageSize.x;
  float uR = uWallX.y / uImageSize.x;
  float maxY = (uSafeBounds.x - 4.0) / uImageSize.y;
  float dy = 12.0 / uImageSize.y;
  float y0 = clamp(imgUV.y - dy, 0.002, maxY);
  float y1 = clamp(imgUV.y,      0.002, maxY);
  float y2 = clamp(imgUV.y + dy, 0.002, maxY);

  vec3 cL = (
    texture2D(uBaseTex, vec2(uL, y0)).rgb +
    texture2D(uBaseTex, vec2(uL, y1)).rgb * 2.0 +
    texture2D(uBaseTex, vec2(uL, y2)).rgb
  ) * 0.25;
  vec3 cR = (
    texture2D(uBaseTex, vec2(uR, y0)).rgb +
    texture2D(uBaseTex, vec2(uR, y1)).rgb * 2.0 +
    texture2D(uBaseTex, vec2(uR, y2)).rgb
  ) * 0.25;

  float tX = clamp((imgUV.x - uL) / max(uR - uL, 0.001), 0.0, 1.0);
  return mix(cL, cR, tX);
}

// Generous soft outer fade mask — protects wall, rim, and kettle spout with zero pinching
float plumeMask(vec2 px) {
  float h = (uOrigin.y - px.y) / max(uBounds.y, 1.0);
  if (h <= 0.0 || h >= 1.06) return 0.0;
  float lean = (uShape.y / max(uBounds.x, 1.0)) * h;
  float localX = (px.x - uOrigin.x) / max(uBounds.x, 1.0) - lean;
  float spread = mix(0.95, uShape.x, clamp(h, 0.0, 1.0));
  float rx = localX / max(spread, 0.25);

  float rimFade = smoothstep(uSafeBounds.x - 1.0, uSafeBounds.x - 28.0, px.y);
  float rightFade = smoothstep(uSafeBounds.y - 1.0, uSafeBounds.y - 24.0, px.x);
  return
    (1.0 - smoothstep(0.45, 1.08, abs(rx))) *
    smoothstep(0.0, 0.14, h) *
    (1.0 - smoothstep(0.78, 1.06, h)) *
    rimFade *
    rightFade;
}

// Extract pure photographed steam signal without side-pinching lookups
vec3 sampleRealSteamRaw(vec2 imgUV) {
  vec2 minUV = vec2(0.002, 0.002);
  vec2 maxUV = vec2(
    (uSafeBounds.y - 3.0) / uImageSize.x,
    (uSafeBounds.x - 3.0) / uImageSize.y
  );
  if (imgUV.x < minUV.x || imgUV.x > maxUV.x || imgUV.y < minUV.y || imgUV.y > maxUV.y) {
    return vec3(0.0);
  }
  vec2 px = imgUV * uImageSize;
  float rimFade = smoothstep(uSafeBounds.x - 2.0, uSafeBounds.x - 24.0, px.y);
  float rightFade = smoothstep(uSafeBounds.y - 2.0, uSafeBounds.y - 20.0, px.x);
  float topFade = smoothstep(0.0, 26.0, px.y);
  float boxFade = rimFade * rightFade * topFade;
  if (boxFade <= 0.002) return vec3(0.0);

  vec3 col = texture2D(uBaseTex, imgUV).rgb;
  vec3 wall = estimateWall(imgUV);
  vec3 diff = max(col - wall, vec3(0.0));
  float lumDiff = dot(diff, vec3(0.299, 0.587, 0.114));

  // Ignore plaster texture noise — keep only true brighter photographed steam
  float gate = smoothstep(0.007, 0.032, lumDiff);
  return diff * gate * boxFade;
}

void main() {
  if (uHasBaseTex < 0.5) {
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

  if (imgPx.y >= uSafeBounds.x || imgPx.x >= uSafeBounds.y) {
    gl_FragColor = vec4(0.0);
    return;
  }

  float mask = plumeMask(imgPx);
  if (mask <= 0.002) {
    gl_FragColor = vec4(0.0);
    return;
  }

  vec2 imgUV = imgPx / uImageSize;
  float h = clamp((uOrigin.y - imgPx.y) / max(uBounds.y, 1.0), 0.0, 1.0);
  float t = mod(uTime, 600.0);
  float intro = smoothstep(0.0, 0.45, uTime);

  vec3 baseCol = texture2D(uBaseTex, imgUV).rgb;
  vec3 origSteam = sampleRealSteamRaw(imgUV);
  vec3 cleanWall = baseCol - origSteam;

  // Follow the steam's exact natural lean vector so it rises ALONG its curve without constricting
  float slopeX = -(uShape.y / uImageSize.x) * (uFlow.x / max(uBounds.y / uImageSize.y, 0.05));
  float riseScale = smoothstep(0.0, 0.18, h);

  // Silky low-frequency billowing curl traveling continuously upward
  vec2 curlUV = vec2(imgUV.x * 5.2, imgUV.y * 4.4 + t * 0.22);
  vec2 curl = smoothCurl(curlUV) * vec2(uFlow.y, uFlow.y * 0.4) * riseScale;
  float billow =
    (sin(h * 4.2 - t * 0.78) * 0.0046 + sin(h * 2.1 - t * 0.44 + 1.3) * 0.0032) * riseScale;

  // Symmetric dual-phase upward advection — constant smooth speed, zero pause, zero bounce
  vec2 flowStep = vec2(slopeX + curl.x, uFlow.x + curl.y);
  float phaseA = fract(uTime * uFlow.z);
  float phaseB = fract(phaseA + 0.5);
  float wB = 0.5 - 0.5 * cos(phaseA * 6.2831853);
  float wA = 1.0 - wB;

  vec2 swayVec = vec2(billow, 0.0);
  vec3 sA = sampleRealSteamRaw(imgUV + swayVec + flowStep * (phaseA - 0.5));
  vec3 sB = sampleRealSteamRaw(imgUV + swayVec + flowStep * (phaseB - 0.5));
  vec3 flowedSteam = sA * wA + sB * wB;

  vec3 outCol = mix(baseCol, cleanWall + flowedSteam, intro);
  // Direct un-premultiplied RGBA write (gl.disable(gl.BLEND)) => zero dark edge halo
  gl_FragColor = vec4(clamp(outCol, 0.0, 1.0), clamp(mask * intro, 0.0, 1.0));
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

export interface SteamFlowCanvasProps {
  config: SteamFlowConfig;
  baseImageSrc: string;
  active: boolean;
  reducedMotion: boolean;
  className?: string;
}

/**
 * Isolates and smoothly flows ONLY the real photographed steam pixels already present
 * in the image — adds zero synthetic steam, wisps, or haze, and leaves the wall,
 * shadows, paper filter, and kettle spout completely still.
 */
export function SteamFlowCanvas({
  config,
  baseImageSrc,
  active,
  reducedMotion,
  className = '',
}: SteamFlowCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || reducedMotion || !active) return;

    const gl = canvas.getContext('webgl', {
      alpha: true,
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
      new Uint8Array([0, 0, 0, 0]),
    );

    const uHasBaseTex = gl.getUniformLocation(program, 'uHasBaseTex');
    gl.uniform1f(uHasBaseTex, 0);
    gl.uniform1i(gl.getUniformLocation(program, 'uBaseTex'), 0);

    let disposed = false;
    const img = new Image();
    img.decoding = 'async';
    const onImgLoad = () => {
      if (disposed || img.naturalWidth === 0) return;
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.uniform1f(uHasBaseTex, 1);
    };
    img.src = baseImageSrc;
    if (img.complete && img.naturalWidth > 0) {
      onImgLoad();
    } else {
      img.addEventListener('load', onImgLoad, { once: true });
    }

    gl.uniform2f(gl.getUniformLocation(program, 'uImageSize'), config.imageWidth, config.imageHeight);
    gl.uniform1f(gl.getUniformLocation(program, 'uAlignBottom'), config.alignY === 'bottom' ? 1 : 0);
    gl.uniform2f(gl.getUniformLocation(program, 'uWallX'), config.wallLeftX, config.wallRightX);
    gl.uniform2f(gl.getUniformLocation(program, 'uOrigin'), config.originX, config.originY);
    gl.uniform2f(gl.getUniformLocation(program, 'uBounds'), config.baseWidth, config.plumeHeight);
    gl.uniform2f(gl.getUniformLocation(program, 'uShape'), config.spreadFactor, config.driftX);
    gl.uniform2f(gl.getUniformLocation(program, 'uSafeBounds'), config.minRimY, config.maxSafeX);
    gl.uniform3f(
      gl.getUniformLocation(program, 'uFlow'),
      config.riseTravel,
      config.curlStrength,
      config.cycleRate,
    );

    const uResolution = gl.getUniformLocation(program, 'uResolution');
    const uTime = gl.getUniformLocation(program, 'uTime');

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const cssW = Math.max(1, rect.width);
      const cssH = Math.max(1, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth < 1024 ? 1.15 : 1.5);
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uResolution, canvas.width, canvas.height);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    // Disable WebGL blending so un-premultiplied RGBA writes directly without squaring alpha
    gl.disable(gl.BLEND);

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
      gl.uniform1f(uTime, elapsed);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      img.removeEventListener('load', onImgLoad);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      gl.deleteTexture(texture);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [active, baseImageSrc, config, reducedMotion]);

  if (reducedMotion) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
    />
  );
}
