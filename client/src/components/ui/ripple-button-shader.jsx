import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

const VERTEX_SHADER = `
attribute vec2 a_pos;
void main() {
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

const buildFragmentShader = (surfaceCode) => `
precision mediump float;

uniform vec2 u_size;
uniform vec2 u_resolution;
uniform float u_radius;
uniform float u_time;
uniform vec3 u_ripples[4]; // xy = origin in CSS px (top-down), z = start time (-1 inactive)

#define size u_size

float roundedBoxSDF(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

float edge(vec2 p) {
  vec2 halfSize = u_size * 0.5;
  float r = min(u_radius, min(halfSize.x, halfSize.y));
  float d = roundedBoxSDF(p - halfSize, halfSize, r);
  return max(-d, 0.0);
}

float label(vec2 p) {
  vec2 halfSize = u_size * 0.5;
  vec2 box = vec2(halfSize.x * 0.68, halfSize.y * 0.42);
  float d = roundedBoxSDF(p - halfSize, box, 6.0);
  return 1.0 - smoothstep(-2.0, 10.0, d);
}

float ring(vec2 p, float width, float offset) {
  float total = 0.0;
  float maxRadius = length(u_size) * 1.65;
  for (int i = 0; i < 4; i++) {
    float start = u_ripples[i].z;
    if (start < 0.0) continue;
    float age = u_time - start;
    if (age < 0.0 || age > 0.65) continue;
    float progress = age / 0.65;
    float r = age * maxRadius * 1.25 + offset;
    float dist = abs(length(p - u_ripples[i].xy) - r);
    float fade = (1.0 - progress) * (1.0 - progress);
    float w = max(width, 0.5);
    total += exp(-(dist * dist) / (w * w * 1.8)) * fade;
  }
  return clamp(total, 0.0, 1.5);
}

float ring(vec2 p, float width) {
  return ring(p, width, 0.0);
}

float wake(vec2 p, float width) {
  float total = 0.0;
  float maxRadius = length(u_size) * 1.65;
  for (int i = 0; i < 4; i++) {
    float start = u_ripples[i].z;
    if (start < 0.0) continue;
    float age = u_time - start;
    if (age < 0.0 || age > 0.65) continue;
    float progress = age / 0.65;
    float r = age * maxRadius * 1.25;
    float d = r - length(p - u_ripples[i].xy);
    if (d < 0.0) continue;
    float fade = (1.0 - progress) * (1.0 - progress);
    float w = max(width, 1.0);
    total += exp(-d / w) * smoothstep(0.0, 4.0, d) * fade;
  }
  return clamp(total, 0.0, 1.2);
}

${surfaceCode}

void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution;
  vec2 p = vec2(uv.x * u_size.x, (1.0 - uv.y) * u_size.y);
  vec3 col = surface(p);
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

function compileShader(gl, type, source) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.warn('RippleButtonShader compile error:', gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

/**
 * WebGL prism-glass ripple shader button (zero dependencies, graceful CSS fallback).
 * Supports rendering as a `<button>` or any component via `as` (e.g. React Router `Link`).
 */
export const NAVY_BUTTON_SHADER = `
vec3 spectrum(float x) {
  return exp(-pow((x - vec3(.76, .5, .24)) * 3.6, vec3(2)));
}

vec3 surface(vec2 p) {
  float y = p.y / size.y;
  float rim = edge(p);
  float lens = ring(p, 8., -8.) - ring(p, 8., 8.);

  // Smooth navy glass (#0B2253) with subtle prismatic rim refraction.
  float bent = y + lens * .16;
  vec3 c = mix(vec3(.078, .196, .451), vec3(.031, .094, .239), smoothstep(0., 1., bent));
  c *= mix(1., .82, smoothstep(.38, .58, bent));
  vec3 light = .20 + spectrum(clamp(p.x / size.x + lens * .06, 0., 1.));
  c += light * exp(-rim * 1.1) * smoothstep(.5, 1., y) * .72;
  c += light * exp(-rim / 8.) * smoothstep(.45, 1., y) * .28;
  c += exp(-abs(rim - 1.2) * 1.8) * (1. - smoothstep(0., .5, y)) * .32;

  // Red leads the wave and blue trails it, around a white crest.
  vec3 light_wave = vec3(ring(p, 6., 5.), ring(p, 6.), ring(p, 6., -5.));
  light_wave += .8 * ring(p, 2.) + vec3(.22, .16, .52) * wake(p, 28.);
  return c + light_wave * mix(1., .55, label(p));
}
`;

export function RippleButtonShader({
  as: Component = 'button',
  shader,
  children,
  className = '',
  onPointerDown,
  onPointerEnter,
  onClick,
  navigateDelay = 0,
  borderRadius = 16,
  to,
  ...rest
}) {
  const navigate = useNavigate();
  const hostRef = useRef(null);
  const canvasRef = useRef(null);
  const lastRippleAtRef = useRef(0);
  const navTimerRef = useRef(null);
  const wakeRenderRef = useRef(null);
  const ripplesRef = useRef([
    { x: 0, y: 0, t: -1 },
    { x: 0, y: 0, t: -1 },
    { x: 0, y: 0, t: -1 },
    { x: 0, y: 0, t: -1 },
  ]);
  const nextSlotRef = useRef(0);
  const startTimeRef = useRef(performance.now());

  const spawnRipple = (clientX, clientY) => {
    const el = hostRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = typeof clientX === 'number' ? clientX - rect.left : rect.width * 0.5;
    const y = typeof clientY === 'number' ? clientY - rect.top : rect.height * 0.5;
    const perfNow = performance.now();
    const now = (perfNow - startTimeRef.current) / 1000;
    const slot = nextSlotRef.current % 4;
    ripplesRef.current[slot] = { x, y, t: now };
    nextSlotRef.current += 1;
    lastRippleAtRef.current = perfNow;
    wakeRenderRef.current?.();
  };

  useEffect(
    () => () => {
      if (navTimerRef.current) clearTimeout(navTimerRef.current);
    },
    []
  );

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas || typeof window === 'undefined') return undefined;

    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return undefined;
    }

    const gl = canvas.getContext('webgl', { alpha: false, antialias: true, powerPreference: 'low-power' });
    if (!gl) return undefined;

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, buildFragmentShader(shader));
    if (!vs || !fs) return undefined;

    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.warn('RippleButtonShader link error:', gl.getProgramInfoLog(program));
      return undefined;
    }
    gl.useProgram(program);

    const posBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const posLoc = gl.getAttribLocation(program, 'a_pos');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const uSize = gl.getUniformLocation(program, 'u_size');
    const uResolution = gl.getUniformLocation(program, 'u_resolution');
    const uRadius = gl.getUniformLocation(program, 'u_radius');
    const uTime = gl.getUniformLocation(program, 'u_time');
    const uRipples = gl.getUniformLocation(program, 'u_ripples[0]');

    let width = 1;
    let height = 1;
    let cachedRadius = borderRadius;
    const rippleUniformArray = new Float32Array(12);
    let rafId = 0;

    const drawFrame = (elapsed) => {
      gl.uniform2f(uSize, width, height);
      gl.uniform2f(uResolution, canvas.width, canvas.height);
      gl.uniform1f(uRadius, cachedRadius);
      gl.uniform1f(uTime, elapsed);

      let hasActiveRipple = false;
      for (let i = 0; i < 4; i += 1) {
        const r = ripplesRef.current[i];
        rippleUniformArray[i * 3] = r.x;
        rippleUniformArray[i * 3 + 1] = r.y;
        rippleUniformArray[i * 3 + 2] = r.t;
        if (r.t >= 0 && elapsed - r.t <= 0.72) {
          hasActiveRipple = true;
        }
      }
      gl.uniform3fv(uRipples, rippleUniformArray);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      return hasActiveRipple;
    };

    const render = () => {
      const elapsed = (performance.now() - startTimeRef.current) / 1000;
      const keepGoing = drawFrame(elapsed);
      if (keepGoing) {
        rafId = requestAnimationFrame(render);
      } else {
        rafId = 0;
      }
    };

    const wake = () => {
      if (!rafId) {
        rafId = requestAnimationFrame(render);
      }
    };
    wakeRenderRef.current = wake;

    const resize = () => {
      const rect = host.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const nextW = Math.max(rect.width, 1);
      const nextH = Math.max(rect.height, 1);
      const nextRadius = parseFloat(getComputedStyle(host).borderTopLeftRadius) || borderRadius;
      const targetW = Math.round(nextW * dpr);
      const targetH = Math.round(nextH * dpr);
      if (
        nextW === width &&
        nextH === height &&
        nextRadius === cachedRadius &&
        canvas.width === targetW &&
        canvas.height === targetH
      ) {
        return;
      }
      width = nextW;
      height = nextH;
      cachedRadius = nextRadius;
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
      // Draw 1 crisp static frame immediately on mount/resize (0% idle GPU)
      drawFrame((performance.now() - startTimeRef.current) / 1000);
    };

    resize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(host);

    return () => {
      wakeRenderRef.current = null;
      if (rafId) cancelAnimationFrame(rafId);
      ro?.disconnect();
      gl.deleteBuffer(posBuffer);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.deleteProgram(program);
    };
  }, [shader, borderRadius]);

  const handlePointerDown = (e) => {
    if (!rest.disabled) spawnRipple(e.clientX, e.clientY);
    onPointerDown?.(e);
  };

  const handlePointerEnter = (e) => {
    if (!rest.disabled) spawnRipple(e.clientX, e.clientY);
    onPointerEnter?.(e);
  };

  const handleClick = (e) => {
    onClick?.(e);
    if (!to || !navigateDelay || e.defaultPrevented) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    e.preventDefault();
    if (performance.now() - lastRippleAtRef.current > 180) {
      spawnRipple(e.clientX, e.clientY);
    }
    if (navTimerRef.current) return;
    navTimerRef.current = setTimeout(() => {
      navTimerRef.current = null;
      navigate(to);
    }, navigateDelay);
  };

  return (
    <Component
      ref={hostRef}
      to={to}
      onPointerDown={handlePointerDown}
      onPointerEnter={handlePointerEnter}
      onClick={handleClick}
      className={`relative isolate overflow-hidden ${className}`}
      {...rest}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full rounded-[inherit]"
      />
      <span className="relative z-10 inline-flex items-center justify-center">{children}</span>
    </Component>
  );
}

export default RippleButtonShader;
