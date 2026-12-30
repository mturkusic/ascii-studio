export function generateSantaDataUrl(size = 800) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  // Čista crna pozadina
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, size, size);

  const cx = size / 2;

  // Kapa (tijelo kape)
  const hatGrad = ctx.createLinearGradient(cx - 180, 80, cx + 180, 320);
  hatGrad.addColorStop(0, '#444444');
  hatGrad.addColorStop(0.5, '#d0d0d0');
  hatGrad.addColorStop(1, '#222222');
  ctx.fillStyle = hatGrad;
  ctx.beginPath();
  ctx.moveTo(cx - 170, 300);
  ctx.quadraticCurveTo(cx - 40, 60, cx + 210, 150);
  ctx.quadraticCurveTo(cx + 150, 220, cx + 165, 300);
  ctx.closePath();
  ctx.fill();

  // Coflek na vrhu kape
  const pomGrad = ctx.createRadialGradient(cx + 215, 165, 8, cx + 215, 165, 48);
  pomGrad.addColorStop(0, '#ffffff');
  pomGrad.addColorStop(1, '#555555');
  ctx.fillStyle = pomGrad;
  ctx.beginPath();
  ctx.arc(cx + 215, 165, 46, 0, Math.PI * 2);
  ctx.fill();

  // Krzneni rub kape
  const brimGrad = ctx.createLinearGradient(cx, 250, cx, 340);
  brimGrad.addColorStop(0, '#ffffff');
  brimGrad.addColorStop(0.5, '#dcdcdc');
  brimGrad.addColorStop(1, '#666666');
  ctx.fillStyle = brimGrad;
  ctx.beginPath();
  ctx.roundRect(cx - 195, 255, 390, 75, 38);
  ctx.fill();

  // Lice
  const faceGrad = ctx.createRadialGradient(cx, 405, 20, cx, 415, 160);
  faceGrad.addColorStop(0, '#b5b5b5');
  faceGrad.addColorStop(1, '#3a3a3a');
  ctx.fillStyle = faceGrad;
  ctx.beginPath();
  ctx.ellipse(cx, 415, 145, 140, 0, 0, Math.PI * 2);
  ctx.fill();

  // Obrve (guste, bijele)
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(cx - 58, 368, 42, 16, -0.18, 0, Math.PI * 2);
  ctx.ellipse(cx + 58, 368, 42, 16, 0.18, 0, Math.PI * 2);
  ctx.fill();

  // Oči (jasni kontrasti za zoom fokus)
  [cx - 55, cx + 55].forEach((ex) => {
    ctx.fillStyle = '#111111';
    ctx.beginPath();
    ctx.ellipse(ex, 402, 22, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#e5e5e5';
    ctx.beginPath();
    ctx.arc(ex, 402, 9, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(ex, 402, 4.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex - 3, 399, 2.5, 0, Math.PI * 2);
    ctx.fill();
  });

  // Nos
  const noseGrad = ctx.createRadialGradient(cx - 8, 435, 5, cx, 445, 34);
  noseGrad.addColorStop(0, '#f5f5f5');
  noseGrad.addColorStop(1, '#555555');
  ctx.fillStyle = noseGrad;
  ctx.beginPath();
  ctx.ellipse(cx, 445, 28, 22, 0, 0, Math.PI * 2);
  ctx.fill();

  // Brada (velika, teksturirana)
  const beardGrad = ctx.createRadialGradient(cx, 540, 40, cx, 575, 240);
  beardGrad.addColorStop(0, '#ffffff');
  beardGrad.addColorStop(0.65, '#bdbdbd');
  beardGrad.addColorStop(1, '#262626');
  ctx.fillStyle = beardGrad;
  ctx.beginPath();
  ctx.moveTo(cx - 165, 430);
  ctx.quadraticCurveTo(cx - 210, 620, cx - 80, 725);
  ctx.quadraticCurveTo(cx, 770, cx + 80, 725);
  ctx.quadraticCurveTo(cx + 210, 620, cx + 165, 430);
  ctx.quadraticCurveTo(cx, 515, cx - 165, 430);
  ctx.closePath();
  ctx.fill();

  // Brkovi
  ctx.fillStyle = '#f8f8f8';
  ctx.beginPath();
  ctx.moveTo(cx, 470);
  ctx.bezierCurveTo(cx - 35, 445, cx - 125, 465, cx - 135, 518);
  ctx.bezierCurveTo(cx - 85, 525, cx - 35, 505, cx, 492);
  ctx.bezierCurveTo(cx + 35, 505, cx + 85, 525, cx + 135, 518);
  ctx.bezierCurveTo(cx + 125, 465, cx + 35, 445, cx, 470);
  ctx.fill();

  return c.toDataURL('image/png');
}