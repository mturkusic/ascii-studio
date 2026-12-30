// Igre: pokret pred kamerom, pljesak i 8K izvoz

const COLS = 48;
const ROWS = 36;

export function createMotion() {
  const canvas = document.createElement('canvas');
  canvas.width = COLS;
  canvas.height = ROWS;
  const g = canvas.getContext('2d', { willReadFrequently: true });
  const energy = new Float32Array(COLS * ROWS);
  let prev = null;

  return {
    update(video) {
      g.setTransform(-1, 0, 0, 1, COLS, 0); // kao ogledalo
      g.drawImage(video, 0, 0, COLS, ROWS);
      const data = g.getImageData(0, 0, COLS, ROWS).data;
      const gray = new Float32Array(COLS * ROWS);
      for (let i = 0; i < gray.length; i++) {
        gray[i] = (data[i * 4] + data[i * 4 + 1] + data[i * 4 + 2]) / 3;
        const moved = prev && Math.abs(gray[i] - prev[i]) > 30;
        energy[i] = moved ? 1 : energy[i] * 0.75;
      }
      prev = gray;
    },
    // u, v su položaj unutar slike (0 do 1)
    at(u, v) {
      const x = Math.max(0, Math.min(COLS - 1, Math.floor(u * COLS)));
      const y = Math.max(0, Math.min(ROWS - 1, Math.floor(v * ROWS)));
      return energy[y * COLS + x];
    }
  };
}

// Sluša mikrofon i javlja nagle glasne zvukove; ništa se ne snima
export async function createClapDetector() {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const audio = new (window.AudioContext || window.webkitAudioContext)();
  await audio.resume();
  const analyser = audio.createAnalyser();
  analyser.fftSize = 1024;
  audio.createMediaStreamSource(stream).connect(analyser);
  const samples = new Float32Array(analyser.fftSize);
  let average = 0.02;
  let last = 0;

  return {
    check(now) {
      analyser.getFloatTimeDomainData(samples);
      let sum = 0;
      for (const s of samples) sum += s * s;
      const level = Math.sqrt(sum / samples.length);
      const loud = level > 0.12 && level > average * 2.5 && now - last > 600;
      average = average * 0.95 + level * 0.05;
      if (!loud) return 0;
      last = now;
      return Math.min(1, level * 3);
    },
    stop() {
      stream.getTracks().forEach((t) => t.stop());
      audio.close();
    }
  };
}

function render(image, longSide, { charset, colorAt, caption, threshold, contrast }) {
  const scale = longSide / Math.max(image.width, image.height);
  const width = Math.round(image.width * scale);
  const height = Math.round(image.height * scale);
  const cell = longSide / 480;
  const cols = Math.floor(width / cell);
  const rows = Math.floor(height / cell);

  const small = document.createElement('canvas');
  small.width = cols;
  small.height = rows;
  const sg = small.getContext('2d', { willReadFrequently: true });
  sg.drawImage(image, 0, 0, cols, rows);
  const data = sg.getImageData(0, 0, cols, rows).data;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext('2d');
  if (!g) return null;
  g.fillStyle = '#000';
  g.fillRect(0, 0, width, height);
  // neki uređaji ne mogu napraviti ovako veliko platno
  if (g.getImageData(0, 0, 1, 1).data[3] !== 255) return null;

  g.font = `700 ${cell * 1.25}px monospace`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const i = (y * cols + x) * 4;
      const [r, gr, b] = [data[i], data[i + 1], data[i + 2]];
      let lum = (0.299 * r + 0.587 * gr + 0.114 * b - 128) * contrast + 128;
      lum = Math.max(0, Math.min(255, lum));
      if (lum <= threshold) continue;
      g.fillStyle = colorAt(lum, r, gr, b);
      g.fillText(charset[Math.min(charset.length - 1, Math.floor((lum / 255) * charset.length))], (x + 0.5) * cell, (y + 0.5) * cell);
    }
  }

  const size = longSide / 45;
  g.font = `700 ${size}px Arial, sans-serif`;
  g.shadowColor = '#000';
  g.shadowBlur = size / 2;
  g.fillStyle = '#fff';
  g.fillText(caption, width / 2, height - size * 1.4, width * 0.95);
  return canvas;
}

export async function exportLarge(image, options) {
  for (const longSide of [7680, 4096]) {
    const canvas = render(image, longSide, options);
    const blob = canvas && (await new Promise((done) => canvas.toBlob(done, 'image/png')));
    if (!blob) continue;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ascii-portret-${canvas.width}x${canvas.height}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    return `${canvas.width}×${canvas.height}`;
  }
  return null;
}
