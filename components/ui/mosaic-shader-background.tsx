"use client";

import * as React from "react";

/*
 * Mosaic Shader Background: one WebGL fragment shader with three scenes.
 * "mosaic" is soft light quantised into rounded tiles, "prism" is diagonal
 * spectral facets on slate, "waves" is flowing silk on plum. Switching the
 * `scene` prop does not crossfade: the sky re-tiles into the next scene cell
 * by cell, from the bottom up. Children sit on top. Without WebGL a painted
 * CSS gradient stays in place.
 */

export type MosaicScene = "mosaic" | "prism" | "waves";
export type MosaicAccent = "ice" | "ember" | "lime" | "atari" | "igor";

export interface MosaicShaderBackgroundProps {
  /** Which scene is showing. Changing it re-tiles the sky into the new one. */
  scene?: MosaicScene;
  /** Tints the light: project palettes (`atari`, `igor`) or `ice`, `ember`, `lime`. */
  accent?: MosaicAccent;
  /** Optional custom hex color (e.g. from dynamic Modern / Nano Banana themes). */
  accentHex?: string;
  /** A soft light follows the pointer across the mosaic. */
  interactive?: boolean;
  /** Seconds a re-tile takes. */
  transition?: number;
  /** Must be a definite length. */
  height?: string;
  children?: React.ReactNode;
  className?: string;
}

const SCENES: MosaicScene[] = ["mosaic", "prism", "waves"];

const ACCENTS: Record<MosaicAccent, [number, number, number]> = {
  ice: [0.38, 0.80, 1.0],
  ember: [1.0, 0.62, 0.34],
  lime: [0.72, 0.95, 0.38],
  atari: [0.98, 0.68, 0.20],
  igor: [0.98, 0.26, 0.42],
};

function hexToRgbNorm(hex?: string): [number, number, number] | null {
  if (!hex) return null;
  const clean = hex.replace("#", "").trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return [r, g, b];
}

const VERT = "attribute vec2 aPos;void main(){gl_Position=vec4(aPos,0.0,1.0);}";

const FRAG = `precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform float uMix;
uniform vec2 uPtr;
uniform float uPtrOn;
uniform vec3 uAccent;

float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){
  vec2 i = floor(p); vec2 f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p){ float v = 0.0; float a = 0.5; for (int i = 0; i < 4; i++){ v += a * noise(p); p = p * 2.03 + 17.0; a *= 0.5; } return v; }
vec3 spectrum(float x){ return 0.5 + 0.5 * cos(6.28318 * (x + vec3(0.0, 0.33, 0.67))); }

vec3 mosaic(vec2 frag){
  float cell = max(uRes.y / 30.0, 9.0);
  vec2 id = floor(frag / cell);
  vec2 f = fract(frag / cell);
  vec2 p = (id + 0.5) * cell / uRes.y;
  float ax = uRes.x / uRes.y;
  float t = uTime * 0.07;
  vec2 l1 = vec2(ax * 0.5 + 0.38 * sin(t * 2.1), 0.56 + 0.14 * cos(t * 1.7));
  vec2 l2 = vec2(ax * 0.5 - 0.55 * cos(t * 1.3), 0.2 + 0.1 * sin(t * 2.3));
  vec2 l3 = vec2(ax * 0.5 + 0.62 * cos(t * 0.9 + 2.0), 0.86 + 0.08 * sin(t * 1.1));
  float L = 0.62 * exp(-2.6 * dot(p - l1, p - l1)) + 0.42 * exp(-3.8 * dot(p - l2, p - l2)) + 0.3 * exp(-5.0 * dot(p - l3, p - l3));
  L += uPtrOn * 0.55 * exp(-14.0 * dot(p - uPtr, p - uPtr));
  float n = fbm(p * 3.0 + vec2(t * 1.6, -t * 1.1));
  L *= 0.45 + n;
  float h = hash(id);
  L *= 0.8 + 0.28 * sin(uTime * (0.5 + h * 1.4) + h * 40.0);
  L = clamp(L, 0.0, 1.0);
  L = floor(L * 8.0 + h * 0.6) / 8.0;
  vec2 q = abs(f - 0.5);
  float tile = smoothstep(0.47, 0.41, max(q.x, q.y));
  vec3 baseWarm = vec3(0.28, 0.19, 0.12);
  vec3 col = mix(baseWarm, uAccent, smoothstep(0.2, 0.8, n)) * L * 0.52;
  col = mix(col, uAccent * L * 0.82, 0.35 * L);
  col *= tile * (0.82 + 0.36 * f.y);
  return col + vec3(0.032, 0.024, 0.018);
}

vec3 prism(vec2 frag){
  vec2 p = frag / uRes.y;
  float t = uTime * 0.055;
  vec3 darkBase = mix(vec3(0.03, 0.05, 0.09), uAccent * 0.18, 0.42);
  vec3 col = mix(darkBase, darkBase * 2.1, smoothstep(-0.2, 1.3, p.y + p.x * 0.15));
  float d = dot(p, normalize(vec2(1.0, -0.58)));
  float warp = fbm(vec2(d * 1.2 - t, p.y * 0.8 + t)) * 0.7;
  float bands = d * 2.6 + warp - t * 1.6;
  float s = fract(bands);
  float facet = smoothstep(0.0, 0.03, s) * (1.0 - smoothstep(0.03, 0.6, s));
  vec3 spec = mix(spectrum(bands * 0.31 + p.y * 0.25 + t * 0.5), uAccent, 0.52);
  float beam = exp(-pow((d - (0.55 + 0.35 * sin(t * 2.0))) * 2.4, 2.0));
  col += spec * facet * (0.10 + 0.32 * beam);
  col += spec * beam * 0.07;
  float glint = pow(max(0.0, 1.0 - abs(s - 0.02) * 30.0), 3.0) * beam;
  col += vec3(0.92, 0.96, 1.0) * glint * 0.20;
  col += uAccent * 0.04;
  return col;
}

vec3 waves(vec2 frag){
  vec2 p = frag / uRes.y;
  float t = uTime * 0.12;
  vec3 bgLow = mix(vec3(0.05, 0.02, 0.05), uAccent * 0.10, 0.35);
  vec3 bgHigh = mix(vec3(0.14, 0.05, 0.11), uAccent * 0.24, 0.45);
  vec3 col = mix(bgLow, bgHigh, smoothstep(0.0, 1.1, p.y));
  for (int i = 0; i < 5; i++){
    float fi = float(i);
    float y = 0.52 + (fi - 2.0) * 0.055
      + 0.16 * sin(p.x * (1.5 + fi * 0.3) + t * (1.0 + fi * 0.22) + fi * 1.7)
      + 0.05 * sin(p.x * 3.7 - t * 1.4 + fi * 2.3);
    float dist = abs(p.y - y);
    vec3 c = mix(spectrum(fi * 0.16 + p.x * 0.12 - t * 0.25), uAccent, 0.62);
    col += c * (exp(-dist * 42.0) * 0.28 + exp(-dist * 7.0) * 0.06);
  }
  col *= 0.88 + 0.24 * fbm(p * 2.2 + t);
  return col;
}

void main(){
  vec2 frag = gl_FragCoord.xy;
  float m = clamp(uMix, 0.0, 2.0);
  vec3 a; vec3 b = vec3(0.0); float k;
  if (m < 1.0) { k = m; a = mosaic(frag); if (k > 0.001) b = prism(frag); }
  else { k = m - 1.0; a = prism(frag); if (k > 0.001) b = waves(frag); }
  float cell = max(uRes.y / 30.0, 9.0);
  float thr = hash(floor(frag / cell) + 7.0) * 0.65 + (frag.y / uRes.y) * 0.35;
  float w = smoothstep(thr - 0.06, thr + 0.06, k * 1.12 - 0.06);
  vec3 col = mix(a, b, w);
  vec2 uv = frag / uRes;
  float vig = smoothstep(1.25, 0.25, length((uv - 0.5) * vec2(1.0, 1.15)));
  col *= 0.55 + 0.45 * vig;
  col += (hash(frag + fract(uTime)) - 0.5) / 255.0;
  gl_FragColor = vec4(col, 1.0);
}`;

// #region retile
/** Ease for a re-tile: quick start, long settle. */
export function retileEase(t: number) {
  const x = Math.min(1, Math.max(0, t));
  return 1 - Math.pow(1 - x, 3);
}

/** Where the mix sits `elapsed` seconds into a re-tile from `from` to `to` lasting `duration`. */
export function mixAt(from: number, to: number, elapsed: number, duration: number) {
  if (duration <= 0) return to;
  return from + (to - from) * retileEase(elapsed / duration);
}
// #endregion retile

const useIsoLayoutEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect;

function useReducedMotion() {
  const [reduced, setReduced] = React.useState(false);
  useIsoLayoutEffect(() => {
    if (typeof matchMedia !== "function") return;
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => setReduced(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return reduced;
}

export default function MosaicShaderBackground({
  scene = "mosaic",
  accent = "atari",
  accentHex,
  interactive = true,
  transition = 1.15,
  height = "100svh",
  children,
  className,
}: MosaicShaderBackgroundProps) {
  const reduced = useReducedMotion();
  const rootRef = React.useRef<HTMLDivElement | null>(null);
  const target = Math.max(0, SCENES.indexOf(scene));
  const resolvedTint: [number, number, number] =
    hexToRgbNorm(accentHex) || ACCENTS[accent] || ACCENTS.atari;

  const state = React.useRef({
    mix: target,
    from: target,
    to: target,
    start: 0,
    ptr: [0.5, 0.5] as [number, number],
    ptrOn: 0,
    dirty: true,
    accentCurr: [...resolvedTint] as [number, number, number],
    accentTarget: [...resolvedTint] as [number, number, number],
  });

  // Update target color smoothly without recreating the WebGL context
  React.useEffect(() => {
    state.current.accentTarget = [...resolvedTint] as [number, number, number];
    state.current.dirty = true;
  }, [resolvedTint[0], resolvedTint[1], resolvedTint[2]]);

  // A new scene starts a cell-by-cell re-tile from wherever the sky is now
  React.useEffect(() => {
    const s = state.current;
    if (s.to === target) return;
    s.from = s.mix;
    s.to = target;
    s.start = performance.now();
    s.dirty = true;
  }, [target]);

  React.useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const canvas = document.createElement("canvas");
    canvas.className = "msb-canvas";
    root.prepend(canvas);
    const gl = canvas.getContext("webgl", {
      antialias: false,
      premultipliedAlpha: false,
      powerPreference: "low-power",
    });
    const fail = () => {
      root.dataset.sky = "fallback";
      canvas.remove();
    };
    if (!gl) return fail();

    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    };
    const vs = compile(gl.VERTEX_SHADER, VERT);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG);
    const prog = gl.createProgram();
    if (!vs || !fs || !prog) return fail();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return fail();
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "aPos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const U = {
      res: gl.getUniformLocation(prog, "uRes"),
      time: gl.getUniformLocation(prog, "uTime"),
      mix: gl.getUniformLocation(prog, "uMix"),
      ptr: gl.getUniformLocation(prog, "uPtr"),
      ptrOn: gl.getUniformLocation(prog, "uPtrOn"),
      accent: gl.getUniformLocation(prog, "uAccent"),
    };
    root.dataset.sky = "webgl";

    const s = state.current;
    let w = 0;
    let h = 0;
    const size = () => {
      const r = root.getBoundingClientRect();
      const scale = Math.min(window.devicePixelRatio || 1, 1.5) * 0.72;
      w = Math.max(1, Math.round(r.width * scale));
      h = Math.max(1, Math.round(r.height * scale));
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
      s.dirty = true;
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(root);

    let visible = true;
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
    });
    io.observe(root);

    const t0 = performance.now();
    let raf = 0;
    let ptrOn = 0;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (!visible) return;
      const moving = s.mix !== s.to;
      if (moving) {
        s.mix = reduced ? s.to : mixAt(s.from, s.to, (now - s.start) / 1000, transition);
        if (Math.abs(s.mix - s.to) < 0.0005) s.mix = s.to;
      }
      // Smoothly interpolate project accent RGB
      let accentMoving = false;
      for (let i = 0; i < 3; i++) {
        const diff = s.accentTarget[i] - s.accentCurr[i];
        if (Math.abs(diff) > 0.002) {
          s.accentCurr[i] += reduced ? diff : diff * 0.08;
          accentMoving = true;
        } else {
          s.accentCurr[i] = s.accentTarget[i];
        }
      }
      if (reduced && !s.dirty && !moving && !accentMoving) return;
      s.dirty = false;
      ptrOn += (s.ptrOn - ptrOn) * 0.08;
      gl.uniform2f(U.res, w, h);
      gl.uniform1f(U.time, reduced ? 12.0 : (now - t0) / 1000);
      gl.uniform1f(U.mix, s.mix);
      gl.uniform2f(U.ptr, s.ptr[0], s.ptr[1]);
      gl.uniform1f(U.ptrOn, reduced ? 0 : ptrOn);
      gl.uniform3f(U.accent, s.accentCurr[0], s.accentCurr[1], s.accentCurr[2]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    raf = requestAnimationFrame(frame);

    const move = (e: PointerEvent) => {
      const r = root.getBoundingClientRect();
      if (r.height <= 0) return;
      s.ptr = [(e.clientX - r.left) / r.height, (r.bottom - e.clientY) / r.height];
      s.ptrOn = 1;
    };
    const leave = () => {
      s.ptrOn = 0;
    };
    if (interactive) {
      window.addEventListener("pointermove", move, { passive: true });
      window.addEventListener("pointerleave", leave);
    }

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerleave", leave);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      canvas.remove();
    };
  }, [reduced, interactive, transition]);

  return (
    <div
      ref={rootRef}
      className={"msb-root" + (className ? " " + className : "")}
      style={{ ["--msb-h" as string]: height } as React.CSSProperties}
      data-scene={scene}
    >
      <style>{MSB_CSS}</style>
      <div className="msb-shade" aria-hidden="true" />
      {children != null && <div className="msb-content">{children}</div>}
    </div>
  );
}

const MSB_CSS = `
.msb-root{position:relative;isolation:isolate;width:100%;height:var(--msb-h);min-height:320px;overflow:hidden;color:#f5f5f6;background:radial-gradient(60% 50% at 50% 55%,#2b2016,transparent 70%),#120f0c;transition:background .8s ease}
.msb-root[data-scene="prism"]{background:linear-gradient(120deg,#090f1d,#1a2c44 50%,#090f1d)}
.msb-root[data-scene="waves"]{background:radial-gradient(80% 60% at 50% 60%,#331120,transparent 70%),#12080d}
.msb-root :where(canvas){display:block;max-width:none}
.msb-canvas{position:absolute;inset:0;width:100%;height:100%;z-index:0;opacity:0;transition:opacity 1.1s ease}
.msb-root[data-sky="webgl"] .msb-canvas{opacity:1}
.msb-shade{position:absolute;inset:0;width:100%;height:100%;z-index:0;pointer-events:none;background:linear-gradient(180deg,rgba(12,9,7,.46),rgba(12,9,7,.18) 26%,rgba(12,9,7,.22) 74%,rgba(12,9,7,.62))}
.msb-content{position:absolute;inset:0;z-index:1}
@media (prefers-reduced-motion:reduce){
.msb-root,.msb-canvas{transition:none}
}
`;
