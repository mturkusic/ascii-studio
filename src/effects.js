// Snijeg i vatromet od znakova, iscrtavaju se iza portreta
export function createEffects() {
  const flakes = Array.from({ length: 110 }, () => ({
    x: Math.random(),
    y: Math.random(),
    speed: 0.02 + Math.random() * 0.06,
    size: 7 + Math.random() * 9,
    phase: Math.random() * 6.3
  }));
  let sparks = [];
  let wait = 0;

  return function draw(ctx, w, h, dt, fireworks, burst = 0, snow = true) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#dbeafe';
    for (const f of snow ? flakes : []) {
      f.y = (f.y + f.speed * dt) % 1;
      ctx.globalAlpha = 0.15 + f.size / 40;
      ctx.font = `${f.size}px monospace`;
      ctx.fillText('*', f.x * w + Math.sin(f.y * 12 + f.phase) * 14, f.y * h);
    }

    wait -= dt;
    let shots = burst;
    if (fireworks && wait <= 0) {
      wait = 0.35 + Math.random() * 0.5;
      shots += 1;
    }
    while (shots-- > 0) {
      const x = w * (0.1 + Math.random() * 0.8);
      const y = h * (0.12 + Math.random() * 0.45);
      const hue = Math.floor(Math.random() * 360);
      for (let i = 0; i < 70; i++) {
        const a = (i / 70) * Math.PI * 2;
        const v = 60 + Math.random() * 190;
        sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, hue, char: '*+·01'[i % 5] });
      }
    }

    ctx.font = '700 14px monospace';
    for (const s of sparks) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 90 * dt;
      s.vx *= 0.985;
      s.life -= dt * 0.6;
      ctx.globalAlpha = Math.max(0, s.life);
      ctx.fillStyle = `hsl(${s.hue}, 100%, 65%)`;
      ctx.fillText(s.char, s.x, s.y);
    }
    sparks = sparks.filter((s) => s.life > 0);
    ctx.restore();
  };
}

export function textCanvas(lines) {
  const c = document.createElement('canvas');
  const g = c.getContext('2d');
  const font = '900 150px Arial, sans-serif';
  g.font = font;
  c.width = Math.ceil(Math.max(...lines.map((l) => g.measureText(l).width))) + 80;
  c.height = lines.length * 180 + 60;
  g.font = font;
  g.fillStyle = '#fff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  lines.forEach((l, i) => g.fillText(l, c.width / 2, 120 + i * 180));
  return c;
}

export const NEW_YEAR = new Date(2027, 0, 1, 0, 0, 0);

export function countdownLabel(ms) {
  const s = Math.ceil(ms / 1000);
  if (s <= 10) return String(s);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;
}
