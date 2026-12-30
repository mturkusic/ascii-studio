import { useEffect, useRef, useState } from 'react';
import { textCanvas } from './effects.js';

// ASCII Svemir: 3D čestice koje grafička kartica pretapa iz oblika u oblik

const GLYPHS = '01@#$%&*+=アカサ7ZX';

const VERTEX = `
attribute vec3 aFrom, aTo, cFrom, cTo;
attribute float aSeed;
uniform float uMix, uTime, uBoom, uAspect, uZoom, uSize;
uniform vec2 uRot;
varying vec3 vColor;
varying float vGlyph;
void main() {
  float k = clamp(uMix * 1.6 - aSeed * 0.6, 0.0, 1.0);
  k = k * k * (3.0 - 2.0 * k);
  vec3 p = mix(aFrom, aTo, k);
  float fly = sin(k * 3.14159);
  float a = aSeed * 6.2831;
  p += vec3(cos(a * 7.0 + uTime), sin(a * 11.0 + uTime), sin(a * 5.0)) * fly * 0.7;
  p += 0.006 * vec3(sin(uTime * 2.0 + a * 9.0), cos(uTime * 1.7 + a * 13.0), 0.0);
  p += normalize(p + vec3(0.001)) * uBoom * (0.3 + aSeed * 1.4);
  float cy = cos(uRot.x), sy = sin(uRot.x), cx = cos(uRot.y), sx = sin(uRot.y);
  p = vec3(cy * p.x + sy * p.z, p.y, -sy * p.x + cy * p.z);
  p = vec3(p.x, cx * p.y - sx * p.z, sx * p.y + cx * p.z);
  float depth = 3.0 - p.z;
  float fit = min(1.0, uAspect * 1.1) * uZoom * 2.3;
  gl_Position = vec4(p.x * fit / uAspect / depth, p.y * fit / depth + 0.08, 0.0, 1.0);
  gl_PointSize = uSize * uZoom * 3.0 / depth;
  vColor = mix(cFrom, cTo, k) * (0.75 + 0.35 * p.z + fly * 0.6);
  vGlyph = floor(fract(aSeed * 91.7 + step(0.985, fract(aSeed * 37.0 + uTime * 0.3))) * ${GLYPHS.length}.0);
}`;

const FRAGMENT = `
precision mediump float;
uniform sampler2D uAtlas;
varying vec3 vColor;
varying float vGlyph;
void main() {
  float a = texture2D(uAtlas, vec2((vGlyph + gl_PointCoord.x) / ${GLYPHS.length}.0, gl_PointCoord.y)).a;
  if (a < 0.15) discard;
  gl_FragColor = vec4(vColor * a, a);
}`;

const rand = (a = 1) => (Math.random() - 0.5) * 2 * a;

function shape(n, make) {
  const pos = new Float32Array(n * 3);
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const [x, y, z, r, g, b] = make(i);
    pos.set([x, y, z], i * 3);
    col.set([r, g, b], i * 3);
  }
  return { pos, col };
}

// Tačke iz slike; svjetliji dijelovi su bliže gledaocu (reljef)
function fromImage(n, image, depth, tint) {
  const scale = 420 / Math.max(image.width, image.height);
  const w = Math.max(2, Math.round(image.width * scale));
  const h = Math.max(2, Math.round(image.height * scale));
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(image, 0, 0, w, h);
  const data = g.getImageData(0, 0, w, h).data;
  const lit = [];
  for (let i = 0; i < w * h; i++) {
    const lum = data[i * 4] * 0.3 + data[i * 4 + 1] * 0.59 + data[i * 4 + 2] * 0.11;
    if (data[i * 4 + 3] > 60 && lum > 14) lit.push(i);
  }
  if (!lit.length) lit.push(0);
  const size = 2.1 / Math.max(w, h);
  return shape(n, (k) => {
    const i = lit[Math.floor(((k + Math.random()) / n) * lit.length)];
    const [r, gr, b] = [data[i * 4] / 255, data[i * 4 + 1] / 255, data[i * 4 + 2] / 255];
    const lum = r * 0.3 + gr * 0.59 + b * 0.11;
    // sive fotografije dobijaju zlatnu boju
    const grey = Math.max(r, gr, b) - Math.min(r, gr, b) < 0.06;
    const color = tint || (grey ? [1, 0.78, 0.28] : [r, gr, b]);
    const strength = tint ? 1 : grey ? lum * 1.15 : 1;
    return [
      ((i % w) - w / 2) * size + rand(size / 2),
      (h / 2 - Math.floor(i / w)) * size + rand(size / 2),
      lum * depth + rand(0.02),
      color[0] * strength,
      color[1] * strength,
      color[2] * strength
    ];
  });
}

const galaxy = (n) =>
  shape(n, () => {
    const r = Math.pow(Math.random(), 1.6) * 1.35;
    const a = (Math.floor(Math.random() * 4) * Math.PI) / 2 + r * 3.6 + rand(0.25);
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const y = rand(0.07) * (1.4 - r);
    // blago nagnuta da se vide kraci
    return [x, y * 0.8 - z * 0.6, z * 0.8 + y * 0.6, 1 - r * 0.6, 0.55, 0.35 + r * 0.6];
  });

const planet = (n) =>
  shape(n, (i) => {
    if (i % 4 === 0) {
      const a = Math.random() * Math.PI * 2;
      const r = 1.05 + Math.random() * 0.3;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      return [x, x * 0.3 + rand(0.01), z, 1, 0.75, 0.3];
    }
    const y = 1 - (i / n) * 2;
    const q = Math.sqrt(1 - y * y);
    const a = i * 2.39996;
    const land = Math.sin(Math.cos(a) * q * 5) + Math.sin(y * 7) + Math.sin(Math.sin(a) * q * 6) > 0.5;
    return [Math.cos(a) * q * 0.75, y * 0.75, Math.sin(a) * q * 0.75, land ? 0.3 : 0.1, land ? 1 : 0.5, land ? 0.5 : 1];
  });

const heart = (n) =>
  shape(n, () => {
    const t = Math.random() * Math.PI * 2;
    const s = Math.pow(Math.random(), 0.25);
    const x = 16 * Math.pow(Math.sin(t), 3);
    const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    return [(x / 17) * s, (y / 17) * s, rand(0.3) * Math.sqrt(1 - s * s * 0.9), 1, 0.12 + Math.random() * 0.2, 0.35];
  });

export default function Universe({ image, text, lang, onClose }) {
  const canvasRef = useRef(null);
  const api = useRef({});
  const [active, setActive] = useState(0);
  const [failed, setFailed] = useState(false);
  const bhs = lang === 'bhs';
  const names = bhs ? ['Portret', 'Galaksija', 'Planeta', 'Srce', 'Poruka'] : ['Portrait', 'Galaxy', 'Planet', 'Heart', 'Message'];

  useEffect(() => {
    const canvas = canvasRef.current;
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false });
    if (!gl) {
      setFailed(true);
      return;
    }
    const n = window.innerWidth < 768 ? 45000 : 110000;
    const lines = text.split('|').map((l) => l.trim()).filter(Boolean);
    const message = textCanvas(lines.length ? lines : ['2027']);
    const makers = [
      () => (image ? fromImage(n, image, 0.45) : galaxy(n)),
      () => galaxy(n),
      () => planet(n),
      () => heart(n),
      () => fromImage(n, message, 0.12, [0.85, 0.62, 0.18])
    ];
    const cache = [];
    const get = (i) => (cache[i] ||= makers[i]());

    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error(gl.getProgramInfoLog(program));
      setFailed(true);
      return;
    }
    gl.useProgram(program);

    const attribute = (name, size) => {
      const buffer = gl.createBuffer();
      const location = gl.getAttribLocation(program, name);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, size, gl.FLOAT, false, 0, 0);
      return (data) => {
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      };
    };
    const set = {
      aFrom: attribute('aFrom', 3),
      aTo: attribute('aTo', 3),
      cFrom: attribute('cFrom', 3),
      cTo: attribute('cTo', 3),
      aSeed: attribute('aSeed', 1)
    };
    set.aSeed(Float32Array.from({ length: n }, Math.random));

    const atlas = document.createElement('canvas');
    atlas.width = GLYPHS.length * 32;
    atlas.height = 32;
    const g = atlas.getContext('2d');
    g.font = '700 28px monospace';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#fff';
    Array.from(GLYPHS).forEach((ch, i) => g.fillText(ch, i * 32 + 16, 17));
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    // širina atlasa nije stepen broja 2, pa bez mipmapa
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);

    const u = Object.fromEntries(
      ['uMix', 'uTime', 'uBoom', 'uAspect', 'uZoom', 'uSize', 'uRot'].map((k) => [k, gl.getUniformLocation(program, k)])
    );

    let current = galaxy(n);
    let mix = 0;
    let index = 0;
    let since = 0;
    let boom = 0;
    let zoom = 1;
    let yaw = 0;
    let pitch = 0;
    let dragYaw = 0;
    let dragPitch = 0;

    const morph = (i) => {
      const target = get(i);
      // usred prelaza krećemo od onoga što je trenutno na ekranu
      const from = mix >= 0.5 && api.current.target ? api.current.target : current;
      set.aFrom(from.pos);
      set.cFrom(from.col);
      set.aTo(target.pos);
      set.cTo(target.col);
      current = from;
      api.current.target = target;
      mix = 0;
      since = 0;
      index = i;
      setActive(i);
    };
    api.current.go = morph;
    morph(0);

    const pointers = new Map();
    let moved = 0;
    const down = (e) => {
      canvas.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, [e.clientX, e.clientY]);
      moved = 0;
    };
    const move = (e) => {
      const last = pointers.get(e.pointerId);
      if (!last) return;
      const dx = e.clientX - last[0];
      const dy = e.clientY - last[1];
      if (pointers.size === 2) {
        const other = [...pointers].find(([id]) => id !== e.pointerId)[1];
        const before = Math.hypot(last[0] - other[0], last[1] - other[1]);
        const after = Math.hypot(e.clientX - other[0], e.clientY - other[1]);
        if (before) zoom = Math.max(0.5, Math.min(4, (zoom * after) / before));
      } else {
        dragYaw += dx * 0.008;
        dragPitch = Math.max(-1.2, Math.min(1.2, dragPitch + dy * 0.006));
      }
      moved += Math.abs(dx) + Math.abs(dy);
      pointers.set(e.pointerId, [e.clientX, e.clientY]);
    };
    const up = (e) => {
      if (pointers.delete(e.pointerId) && moved < 8) boom = 1;
    };
    const wheel = (e) => {
      e.preventDefault();
      zoom = Math.max(0.5, Math.min(4, zoom * Math.exp(-e.deltaY * 0.001)));
    };
    const tilt = (e) => {
      if (e.gamma === null || pointers.size) return;
      yaw = Math.max(-0.7, Math.min(0.7, e.gamma / 50));
      pitch = Math.max(-0.5, Math.min(0.5, (e.beta - 45) / 70));
    };
    const key = (e) => e.key === 'Escape' && api.current.close();
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('wheel', wheel, { passive: false });
    window.addEventListener('deviceorientation', tilt);
    window.addEventListener('keydown', key);

    let raf;
    let last = 0;
    let time = 0;
    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
      last = now;
      time += dt;
      since += dt;
      mix = Math.min(1, mix + dt / 2.6);
      boom *= Math.pow(0.04, dt);
      if (since > 8 && !pointers.size) morph((index + 1) % makers.length);

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.floor(canvas.clientWidth * dpr);
      const h = Math.floor(canvas.clientHeight * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
      gl.clearColor(0.008, 0.008, 0.025, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(u.uMix, mix);
      gl.uniform1f(u.uTime, time);
      gl.uniform1f(u.uBoom, boom);
      gl.uniform1f(u.uAspect, w / h);
      gl.uniform1f(u.uZoom, zoom);
      gl.uniform1f(u.uSize, Math.max(3, Math.min(w, h) / 150));
      // portret i poruka se samo blago njišu, ostalo se okreće
      const spin = index === 0 || index === 4 ? Math.sin(time * 0.6) * 0.45 : time * 0.35;
      gl.uniform2f(u.uRot, spin + yaw + dragYaw, pitch + dragPitch);
      gl.drawArrays(gl.POINTS, 0, n);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', up);
      canvas.removeEventListener('wheel', wheel);
      window.removeEventListener('deviceorientation', tilt);
      window.removeEventListener('keydown', key);
      api.current = {};
    };
  }, [image, text]);

  useEffect(() => {
    api.current.close = onClose;
  });

  return (
    <div className="fixed inset-0 z-[55] bg-black">
      <canvas ref={canvasRef} className="w-full h-full block touch-none cursor-grab" />
      <button onClick={onClose} className="absolute top-3 right-3 px-3 py-2 rounded-lg bg-white/10 text-xs text-white">
        ✕ {bhs ? 'Izlaz' : 'Exit'}
      </button>
      {failed ? (
        <p className="absolute inset-x-6 top-1/2 text-center text-sm text-zinc-300">
          {bhs ? 'Ovaj uređaj ne podržava 3D prikaz (WebGL).' : 'This device does not support 3D (WebGL).'}
        </p>
      ) : (
        <div className="absolute inset-x-2 bottom-3 flex flex-col items-center gap-2">
          <p className="text-[10px] font-mono text-zinc-400 text-center">
            {bhs ? 'Prevuci za okretanje · dodirni za eksploziju · dva prsta za zum' : 'Drag to rotate · tap to explode · pinch to zoom'}
          </p>
          <div className="flex flex-wrap justify-center gap-1.5">
            {names.map((name, i) => (
              <button
                key={name}
                onClick={() => api.current.go?.(i)}
                className={`px-3 py-2 rounded-lg text-xs font-semibold ${active === i ? 'bg-amber-400 text-black' : 'bg-white/10 text-white'}`}
              >
                {name}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
