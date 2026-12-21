import { useEffect, useRef, useState, type RefObject } from 'react';

export interface OverheadBrewShaderConfig {
  imageWidth: number;
  imageHeight: number;
  alignY: 'center' | 'bottom';
  /** Exact inner coffee bloom ellipse inside the crinkled paper filter (image pixels) */
  bloom: {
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
  imageWidth: 1376,
  imageHeight: 768,
  alignY: 'center',
  bloom: {
    cx: 1072,
    cy: 434,
    rx: 86,
    ry: 72,
  },
  caustic: {
    cx: 1216,
    cy: 664,
    rx: 104,
    ry: 85,
  },
};

export const MOBILE_OVERHEAD_SHADER: OverheadBrewShaderConfig = {
  imageWidth: 848,
  imageHeight: 1264,
  alignY: 'bottom',
  bloom: {
    cx: 544,
    cy: 788,
    rx: 104,
    ry: 80,
  },
  caustic: {
    cx: 667,
    cy: 1043,
    rx: 118,
    ry: 97,
  },
};

const VERTEX_SHADER = `
attribute vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

// Ambient photographic shader for the water-free Opportunity scene:
// animates subtle coffee surface shimmer and sunlit carafe caustics.
const FRAGMENT_SHADER = `
precision highp float;

uniform sampler2D uTex;
uniform vec2 uResolution;
uniform vec2 uImageSize;
uniform float uAlignBottom;
uniform float uTime;

uniform vec4 uBloom;
uniform vec4 uCaustic;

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


void main() {
  float scale = max(uResolution.x / uImageSize.x, uResolution.y / uImageSize.y);
  vec2 drawSize = uImageSize * scale;
  float offsetX = (uResolution.x - drawSize.x) * 0.5;
  float offsetY = uAlignBottom > 0.5 ? (uResolution.y - drawSize.y) : (uResolution.y - drawSize.y) * 0.5;
  float cssY = uResolution.y - gl_FragCoord.y;
  vec2 uv = vec2((gl_FragCoord.x - offsetX) / drawSize.x, (cssY - offsetY) / drawSize.y);

  vec3 baseCol = texture2D(uTex, clamp(uv, 0.0, 1.0)).rgb;
  float baseLum = luma(baseCol);
  vec3 col = baseCol;

  // 1. Subtle warm shimmer on the brewed coffee bloom bubbles
  vec2 bRel = (uv - uBloom.xy) / uBloom.zw;
  float bDist = length(bRel);
  float coffeeOnly = 1.0 - smoothstep(0.56, 0.80, baseLum);
  float bloomMask = (1.0 - smoothstep(0.74, 1.0, bDist)) * coffeeOnly;
  if (bloomMask > 0.005) {
    float shimmer = vnoise(uv * 160.0 + vec2(uTime * 0.4, -uTime * 0.35));
    float foamRim = smoothstep(0.14, 0.54, baseLum);
    float pulse = smoothstep(0.72, 0.96, shimmer) * foamRim * (0.5 + 0.5 * sin(uTime * 3.8 + shimmer * 18.0));
    col += vec3(1.0, 0.89, 0.72) * pulse * 0.14 * bloomMask;
  }

  // 2. Living amber carafe caustics beside the glass server
  vec2 cRel = (uv - uCaustic.xy) / uCaustic.zw;
  float cDist = length(cRel);
  float warmAmber = smoothstep(0.18, 0.52, baseCol.r - baseCol.b);
  float causticMask = (1.0 - smoothstep(0.25, 1.0, cDist)) * warmAmber;
  if (causticMask > 0.005) {
    float cWave =
      fbm(uv * vec2(28.0, 22.0) + vec2(uTime * 0.48, -uTime * 0.36)) *
      vnoise(uv * vec2(42.0, 34.0) - vec2(uTime * 0.72, uTime * 0.42));
    float shimmer = (cWave - 0.24) * 0.24 * causticMask;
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

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(program, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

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

    const W = config.imageWidth;
    const H = config.imageHeight;
    gl.uniform2f(gl.getUniformLocation(program, 'uImageSize'), W, H);
    gl.uniform1f(gl.getUniformLocation(program, 'uAlignBottom'), config.alignY === 'bottom' ? 1 : 0);
    gl.uniform4f(
      gl.getUniformLocation(program, 'uBloom'),
      config.bloom.cx / W,
      config.bloom.cy / H,
      config.bloom.rx / W,
      config.bloom.ry / H,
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
    const startTime = performance.now();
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
