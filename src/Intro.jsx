import { useEffect, useRef, useState } from 'react';

const CHARS = '01アイウエオカキクケコ@#$%&';

// Uvodni ekran: naslov se sklapa od znakova, a zatim se raspršuje u portret
export default function Intro({ ready, lang, onDone }) {
  const canvasRef = useRef(null);
  const [percent, setPercent] = useState(0);
  const live = useRef({});
  useEffect(() => {
    live.current = { ready, onDone };
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const w = window.innerWidth;
    const h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = w * dpr;
    canvas.height = h * dpr;

    const off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    const g = off.getContext('2d', { willReadFrequently: true });
    g.font = `900 ${Math.min(150, w / 7)}px Arial, sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#fff';
    g.fillText('ASCII STUDIO', w / 2, h / 2 - 30);
    const data = g.getImageData(0, 0, w, h).data;
    const step = w < 640 ? 3 : 5;
    const dots = [];
    for (let y = 0; y < h; y += step) {
      for (let x = 0; x < w; x += step) {
        if (data[(y * w + x) * 4 + 3] > 128) {
          dots.push({
            x,
            y,
            sx: Math.random() * w,
            sy: Math.random() * h,
            delay: Math.random() * 0.6,
            char: CHARS[Math.floor(Math.random() * CHARS.length)]
          });
        }
      }
    }

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf;
    let start = 0;
    let leaving = 0;
    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      start ||= now;
      const t = (now - start) / 1000;
      const progress = Math.min(1, t / (reduced ? 0.3 : 3.2));
      setPercent(Math.round((live.current.ready ? progress : Math.min(progress, 0.9)) * 100));
      // ne čekamo sliku beskonačno
      if (!leaving && progress === 1 && (live.current.ready || t > 8)) leaving = now;
      const out = leaving ? (now - leaving) / 700 : 0;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = `rgba(0,0,0,${1 - out})`;
      ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = Math.max(0, 1 - out);
      ctx.fillStyle = '#ffd24a';
      ctx.font = `700 ${step * 1.4}px monospace`;
      for (const d of dots) {
        const k = reduced ? 1 : Math.max(0, Math.min(1, (t - d.delay) / 1.5));
        const e = 1 - Math.pow(1 - k, 3);
        const boom = 1 + out * out * 3;
        const x = d.sx + (d.x - d.sx) * e;
        const y = d.sy + (d.y - d.sy) * e;
        ctx.fillText(d.char, w / 2 + (x - w / 2) * boom, h / 2 + (y - h / 2) * boom);
      }
      ctx.globalAlpha = 1;
      if (out >= 1) {
        cancelAnimationFrame(raf);
        live.current.onDone();
      }
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="fixed inset-0 z-[60] cursor-pointer" onClick={onDone}>
      <canvas ref={canvasRef} className="w-full h-full block" />
      <div className="absolute left-1/2 -translate-x-1/2 bottom-[22%] w-64 text-center font-mono text-[11px] text-amber-200">
        <div className="h-1 rounded-full bg-white/10 overflow-hidden mb-2">
          <div className="h-full bg-amber-400" style={{ width: `${percent}%` }} />
        </div>
        {percent}% · {lang === 'bhs' ? 'dodirni za preskakanje' : 'tap to skip'}
      </div>
    </div>
  );
}
