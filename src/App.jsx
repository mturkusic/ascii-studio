import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Upload,
  RotateCcw,
  Video,
  Square,
  Download,
  Maximize2,
  Minimize2,
  SlidersHorizontal,
  Share2,
  Sparkles,
  X,
  Check,
  Image as ImageIcon,
  Layers,
  Palette,
  ZoomIn,
  Focus,
  Globe,
  Sun,
  Film,
  Zap,
  BookOpen,
  Waves,
  Bomb,
  Activity
} from 'lucide-react';

// Color Themes (Luxury Gold is default for Santa)
const COLOR_THEMES = {
  matrix: {
    id: 'matrix',
    label: 'Matrix Green',
    preview: '#00ff66',
    glow: 'rgba(0, 255, 102, 0.78)',
    badge: null
  },
  gold: {
    id: 'gold',
    label: 'Luxury Gold',
    preview: '#ffd700',
    glow: 'rgba(255, 200, 0, 0.78)',
    badge: 'DEFAULT'
  },
  cyan: {
    id: 'cyan',
    label: 'Cyber Cyan',
    preview: '#00f0ff',
    glow: 'rgba(0, 240, 255, 0.78)',
    badge: null
  },
  crimson: {
    id: 'crimson',
    label: 'Crimson Noir',
    preview: '#ff2a5f',
    glow: 'rgba(255, 42, 95, 0.78)',
    badge: null
  },
  monochrome: {
    id: 'monochrome',
    label: 'Pure Mono',
    preview: '#f8fafc',
    glow: 'rgba(255, 255, 255, 0.65)',
    badge: null
  }
};

const CHARSETS = {
  matrix: ' 01アイウエオカキクケコサシスセソタチツテト@#$%&',
  ascii: ' .:-=+*#%@',
  binary: '01',
  stipple: '•'
};

const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const easeInOutQuart = (t) =>
  t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;

export default function App() {
  // Refs
  const canvasRef = useRef(null);
  const stageRef = useRef(null);
  const particlesRef = useRef([]);
  const imgBoundsRef = useRef({ x: 0, y: 0, w: 0, h: 0 });
  const animRef = useRef(null);
  const startTimeRef = useRef(0);
  const lastFrameTimeRef = useRef(0);
  const fpsRef = useRef(60);
  const mouseRef = useRef({ x: -9999, y: -9999, active: false });
  const mediaRecorderRef = useRef(null);
  const recordedChunksRef = useRef([]);
  const explodeImpulseRef = useRef(0);

  // Image & Preset State
  const [imageObj, setImageObj] = useState(null);
  const [activePreset, setActivePreset] = useState('santa');
  const [fileName, setFileName] = useState('Real Santa Claus');
  const [isDragging, setIsDragging] = useState(false);

  // UI & Modal State (Na mobitelu je panel zatvoren na početku da se vidi cijela slika)
  const [lang, setLang] = useState('bhs');
  const [panelOpen, setPanelOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );
  const [guideOpen, setGuideOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [toast, setToast] = useState(null);

  // Rendering & Theme State
  const [renderMode, setRenderMode] = useState('matrix');
  const [customCharset] = useState(' .:-=+*#%@');
  const [colorTheme, setColorTheme] = useState('gold');
  const [glowEnabled, setGlowEnabled] = useState(true);
  const [stepSize, setStepSize] = useState(() =>
    typeof window !== 'undefined' && window.innerWidth < 768 ? 3 : 2
  );
  const [contrast, setContrast] = useState(1.35);
  const [brightness] = useState(0);
  const [threshold, setThreshold] = useState(12);

  // Animation & Physics State
  const [animMode, setAnimMode] = useState('vortex');
  const [wavePulse, setWavePulse] = useState(true);
  const [glitchShimmer, setGlitchShimmer] = useState(true);
  const [mousePhysics, setMousePhysics] = useState('repel');
  const [speedMultiplier] = useState(1.0);

  // Camera & 20x Micro-Zoom State
  const [focusNorm, setFocusNorm] = useState({ x: 0.5, y: 0.42 });
  const [manualZoom, setManualZoom] = useState(1.0);
  const [cameraMode, setCameraMode] = useState('auto');
  const [targetAutoZoom, setTargetAutoZoom] = useState(18.0);
  const [macroHud, setMacroHud] = useState(true);

  // Playback & Recording Telemetry
  const [isPlaying, setIsPlaying] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [telemetry, setTelemetry] = useState({
    time: 0,
    total: 22,
    phase: 'Spremno',
    currentZoom: 1.0,
    fps: 60
  });

  // Bilingual Dictionary
  const t = {
    bhs: {
      subtitle: 'Ultra HD Micro-Particle & ASCII Studio',
      guideBtn: 'Uputstvo',
      autoZoom: 'Auto-Zum',
      record: 'Snimi HD',
      stop: 'Zaustavi',
      settings: 'Studio Kontrole',
      demoPresets: 'Portret',
      santaPreset: 'Djed Mraz (Ultra HD)',
      upload: 'Učitaj Svoju Sliku',
      renderMode: 'Stil Prikaza',
      colorPreset: 'Tema Boja',
      glow: 'Fosforni Sjaj (Bloom)',
      animations: 'Profesionalne Animacije',
      vortex: 'Vortex Spajanje',
      rain: 'Matrix Kiša',
      wavePulse: 'Energija Talasa',
      glitch: 'Glitch Svjetlucanje',
      explodeBtn: 'Eksplozija & Sastavljanje',
      mousePhysics: 'Fizika Miša / Dodira',
      repel: 'Odbij',
      attract: 'Privuci',
      off: 'Isklj.',
      camera: 'Makro Kamera (1x – 20x)',
      manualZoom: 'Ručni Mikro-Zum',
      maxAutoZoom: 'Ciljani Auto-Zum',
      macroHud: 'Makro HUD Nišan',
      focusHint: 'Klikni ili tapni direktno na oči da zaključaš fokus zuma.',
      detailDensity: 'Ultra HD Gustoća (manje = više detalja)',
      contrast: 'Kontrast',
      threshold: 'Prag Pozadine',
      replay: 'Pokreni Ponovo',
      dropHere: 'Pusti sliku ovdje',
      dropSub: 'JPG, PNG, WebP (najbolje tamna pozadina)',
      guideTitle: 'Uputstvo za korištenje — ASCII Studio',
      guideClose: 'Zatvori Uputstvo'
    },
    en: {
      subtitle: 'Ultra HD Micro-Particle & ASCII Studio',
      guideBtn: 'Guide',
      autoZoom: 'Auto-Zoom',
      record: 'Record HD',
      stop: 'Stop',
      settings: 'Studio Controls',
      demoPresets: 'Portrait',
      santaPreset: 'Santa Claus (Ultra HD)',
      upload: 'Upload Your Photo',
      renderMode: 'Render Mode',
      colorPreset: 'Color Theme',
      glow: 'Phosphor Glow / Bloom',
      animations: 'Pro Animations',
      vortex: 'Vortex Assembly',
      rain: 'Matrix Rain',
      wavePulse: 'Wave Pulse',
      glitch: 'Glitch Shimmer',
      explodeBtn: 'Explode & Reform',
      mousePhysics: 'Mouse / Touch Physics',
      repel: 'Repel',
      attract: 'Attract',
      off: 'Off',
      camera: 'Macro Camera (1x – 20x)',
      manualZoom: 'Manual Micro-Zoom',
      maxAutoZoom: 'Target Auto-Zoom',
      macroHud: 'Macro HUD Crosshair',
      focusHint: 'Click or tap directly on the eyes to lock zoom focus.',
      detailDensity: 'Ultra HD Density (lower = finer detail)',
      contrast: 'Contrast',
      threshold: 'Background Threshold',
      replay: 'Replay',
      dropHere: 'Drop image here',
      dropSub: 'JPG, PNG, WebP (dark background works best)',
      guideTitle: 'User Guide — ASCII Studio',
      guideClose: 'Close Guide'
    }
  }[lang];

  const showToast = useCallback((message) => {
    setToast(message);
    setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 2800);
  }, []);

  // Pracenje fullscreen stanja
  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(
        Boolean(
          document.fullscreenElement ||
            document.webkitFullscreenElement ||
            document.mozFullScreenElement
        )
      );
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    document.addEventListener('webkitfullscreenchange', handleFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFsChange);
      document.removeEventListener('webkitfullscreenchange', handleFsChange);
    };
  }, []);

  const loadRealSanta = useCallback(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      setImageObj(img);
      setActivePreset('santa');
      setFileName('Real Santa Claus');
      setFocusNorm({ x: 0.5, y: 0.42 });
    };
    img.onerror = () => {
      showToast(
        lang === 'bhs'
          ? 'Sačuvaj sliku Djeda Mraza u public/santa.png'
          : 'Please save Santa image to public/santa.png'
      );
    };
    img.src = '/santa.png';
  }, [lang, showToast]);

  useEffect(() => {
    loadRealSanta();
  }, [loadRealSanta]);

  const buildParticles = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !imageObj) return;

    const viewW = canvas.clientWidth || window.innerWidth;
    const viewH = canvas.clientHeight || window.innerHeight;
    const pad = viewW < 640 ? 0.94 : 0.88;
    const scale = Math.min((viewW * pad) / imageObj.width, (viewH * pad) / imageObj.height);
    const drawW = Math.max(12, Math.floor(imageObj.width * scale));
    const drawH = Math.max(12, Math.floor(imageObj.height * scale));
    const offsetX = Math.floor((viewW - drawW) / 2);
    const offsetY = Math.floor((viewH - drawH) / 2);

    imgBoundsRef.current = { x: offsetX, y: offsetY, w: drawW, h: drawH };

    const off = document.createElement('canvas');
    off.width = drawW;
    off.height = drawH;
    const offCtx = off.getContext('2d');
    offCtx.drawImage(imageObj, 0, 0, drawW, drawH);

    const data = offCtx.getImageData(0, 0, drawW, drawH).data;
    const list = [];
    const activeCharset =
      renderMode === 'ascii'
        ? customCharset || CHARSETS.ascii
        : CHARSETS[renderMode] || CHARSETS.matrix;

    const effectiveStep = Math.max(1, stepSize);

    for (let y = 0; y < drawH; y += effectiveStep) {
      for (let x = 0; x < drawW; x += effectiveStep) {
        const i = (y * drawW + x) * 4;
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];

        let rawLum = 0.299 * r + 0.587 * g + 0.114 * b + brightness;
        let lum = (rawLum - 128) * contrast + 128;
        lum = Math.max(0, Math.min(255, lum));

        if (lum > threshold) {
          const normLum = lum / 255;

          const angle = Math.random() * Math.PI * 2;
          const dist = Math.max(viewW, viewH) * (0.45 + Math.random() * 0.65);
          const chaosX = viewW / 2 + Math.cos(angle) * dist;
          const chaosY = viewH / 2 + Math.sin(angle) * dist;
          const rainY = -Math.random() * viewH * 0.9 - 40;

          const expAngle = Math.atan2(offsetY + y - viewH / 2, offsetX + x - viewW / 2);
          const expDist = 180 + Math.random() * 480;

          const charIdx = Math.min(
            activeCharset.length - 1,
            Math.floor(normLum * activeCharset.length)
          );

          list.push({
            tx: offsetX + x,
            ty: offsetY + y,
            sx: animMode === 'rain' ? offsetX + x : chaosX,
            sy: animMode === 'rain' ? rainY : chaosY,
            ex: Math.cos(expAngle) * expDist,
            ey: Math.sin(expAngle) * expDist,
            rx: 0,
            ry: 0,
            lum,
            normLum,
            radius: Math.max(0.32, effectiveStep * 0.42 * (0.4 + normLum * 0.72)),
            char: activeCharset[charIdx],
            charIdx,
            delay: Math.random() * 0.85,
            phase: Math.random() * Math.PI * 2,
            swirl: (Math.random() - 0.5) * 140
          });
        }
      }
    }

    particlesRef.current = list;
  }, [imageObj, stepSize, contrast, brightness, threshold, renderMode, customCharset, animMode]);

  const getParticleColor = useCallback(
    (lumValue) => {
      const n = Math.max(0, Math.min(1, lumValue / 255));
      switch (colorTheme) {
        case 'matrix':
          return n > 0.88
            ? `rgb(${Math.round(180 * n)}, 255, ${Math.round(215 * n)})`
            : `rgb(${Math.round(n * 20)}, ${Math.round(n * 255)}, ${Math.round(n * 102)})`;
        case 'gold':
          return n > 0.88
            ? `rgb(255, ${Math.round(240 * n)}, ${Math.round(170 * n)})`
            : `rgb(${Math.round(n * 255)}, ${Math.round(n * 200)}, ${Math.round(n * 30)})`;
        case 'cyan':
          return n > 0.88
            ? `rgb(${Math.round(210 * n)}, 255, 255)`
            : `rgb(${Math.round(n * 25)}, ${Math.round(n * 240)}, ${Math.round(n * 255)})`;
        case 'crimson':
          return n > 0.88
            ? `rgb(255, ${Math.round(185 * n)}, ${Math.round(205 * n)})`
            : `rgb(${Math.round(n * 255)}, ${Math.round(n * 42)}, ${Math.round(n * 95)})`;
        case 'monochrome':
        default: {
          const c = Math.round(lumValue);
          return `rgb(${c}, ${c}, ${c})`;
        }
      }
    },
    [colorTheme]
  );

  const triggerExplode = () => {
    explodeImpulseRef.current = 1.0;
    showToast(lang === 'bhs' ? 'Eksplozija čestica aktivirana!' : 'Explode & Reform triggered!');
  };

  const startSequence = useCallback(
    (forceMode = null) => {
      if (!imageObj) return;
      if (animRef.current) cancelAnimationFrame(animRef.current);
      startTimeRef.current = 0;

      const activeCameraMode = forceMode || cameraMode;
      if (forceMode) setCameraMode(forceMode);
      setIsPlaying(true);

      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');

      const assembleDur = 3.0 / speedMultiplier;
      const holdDur = 2.6;
      const zoomDur = 13.0;
      const fadeDur = 2.2;
      const totalDur = assembleDur + holdDur + zoomDur + fadeDur;

      const activeCharset =
        renderMode === 'ascii'
          ? customCharset || CHARSETS.ascii
          : CHARSETS[renderMode] || CHARSETS.matrix;

      const render = (now) => {
        if (!startTimeRef.current) startTimeRef.current = now;
        const dt = lastFrameTimeRef.current ? (now - lastFrameTimeRef.current) / 1000 : 0.016;
        lastFrameTimeRef.current = now;
        if (dt > 0) {
          fpsRef.current = Math.round(fpsRef.current * 0.9 + (1 / dt) * 0.1);
        }

        const elapsed = (now - startTimeRef.current) / 1000;
        const tSec = Math.min(elapsed, totalDur);

        const dpr = isRecording ? 1.5 : Math.min(window.devicePixelRatio || 2, 2.5);
        const viewW = canvas.clientWidth || window.innerWidth;
        const viewH = canvas.clientHeight || window.innerHeight;

        if (
          canvas.width !== Math.floor(viewW * dpr) ||
          canvas.height !== Math.floor(viewH * dpr)
        ) {
          canvas.width = Math.floor(viewW * dpr);
          canvas.height = Math.floor(viewH * dpr);
        }

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, viewW, viewH);

        let zoom = manualZoom;
        let globalAlpha = 1.0;
        let phaseLabel = lang === 'bhs' ? 'Ručni mikro-pregled' : 'Manual Micro-View';

        if (activeCameraMode === 'auto') {
          if (tSec < assembleDur) {
            zoom = 1.0;
            phaseLabel = lang === 'bhs' ? '1. Spajanje čestica' : '1. Assembling';
          } else if (tSec < assembleDur + holdDur) {
            zoom = 1.0;
            phaseLabel = lang === 'bhs' ? '2. Ultra HD portret' : '2. Ultra HD Hold';
          } else if (tSec < assembleDur + holdDur + zoomDur) {
            const zp = (tSec - assembleDur - holdDur) / zoomDur;
            const eased = easeInOutQuart(zp);
            zoom = 1.0 + eased * (targetAutoZoom - 1.0);
            phaseLabel = lang === 'bhs' ? '3. Ekstremni mikro-zum' : '3. Extreme Micro-Zoom';
          } else {
            zoom = targetAutoZoom;
            globalAlpha = Math.max(0, 1 - (tSec - (totalDur - fadeDur)) / fadeDur);
            phaseLabel = lang === 'bhs' ? '4. Zatamnjenje' : '4. Fade Out';
          }
        }

        setTelemetry({
          time: activeCameraMode === 'auto' ? tSec : elapsed % totalDur,
          total: totalDur,
          phase: phaseLabel,
          currentZoom: zoom,
          fps: fpsRef.current
        });

        if (explodeImpulseRef.current > 0.002) {
          explodeImpulseRef.current *= 0.94;
        } else {
          explodeImpulseRef.current = 0;
        }
        const expFactor = explodeImpulseRef.current;

        const driftX = activeCameraMode === 'auto' && zoom > 1.5 ? Math.sin(elapsed * 0.45) * 2.2 : 0;
        const driftY = activeCameraMode === 'auto' && zoom > 1.5 ? Math.cos(elapsed * 0.35) * 1.6 : 0;

        const bounds = imgBoundsRef.current;
        const focusX = bounds.x + bounds.w * focusNorm.x;
        const focusY = bounds.y + bounds.h * focusNorm.y;

        ctx.save();
        ctx.translate(viewW / 2 + driftX, viewH / 2 + driftY);
        ctx.scale(zoom, zoom);
        ctx.translate(-focusX, -focusY);
        ctx.globalAlpha = globalAlpha;

        if (renderMode !== 'stipple') {
          const sharpFontSize = Math.max(1.4, stepSize * 1.25);
          ctx.font = `600 ${sharpFontSize}px "JetBrains Mono", monospace`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
        }

        const themeObj = COLOR_THEMES[colorTheme] || COLOR_THEMES.gold;
        if (glowEnabled) {
          ctx.shadowColor = themeObj.glow;
          ctx.shadowBlur = Math.max(1.2, Math.min(8, 10 / Math.sqrt(zoom)));
        } else {
          ctx.shadowBlur = 0;
        }

        const list = particlesRef.current;
        const mouse = mouseRef.current;
        const wavePosY = bounds.y + ((elapsed * 140) % (bounds.h + 160)) - 80;

        for (let i = 0; i < list.length; i++) {
          const p = list[i];
          let x = p.tx;
          let y = p.ty;
          let lum = p.lum;
          let drawChar = p.char;

          if (activeCameraMode === 'auto' && tSec < assembleDur) {
            const localT = Math.max(
              0,
              Math.min(1, (tSec - p.delay / speedMultiplier) / (assembleDur - p.delay / speedMultiplier))
            );
            const e = easeOutCubic(localT);
            if (animMode === 'vortex') {
              const wave = Math.sin(localT * Math.PI) * p.swirl;
              x = p.sx + (p.tx - p.sx) * e + wave * (1 - e);
              y = p.sy + (p.ty - p.sy) * e + Math.cos(localT * Math.PI) * p.swirl * 0.4 * (1 - e);
            } else {
              x = p.tx;
              y = p.sy + (p.ty - p.sy) * e;
            }
          }

          if (wavePulse) {
            const distToWave = Math.abs(p.ty - wavePosY);
            if (distToWave < 55) {
              const boost = (1 - distToWave / 55) * 88;
              lum = Math.min(255, lum + boost);
            }
          }

          if (glitchShimmer && renderMode !== 'stipple') {
            if (Math.sin(elapsed * 7.5 + p.phase * 10) > 0.96) {
              const glitchIdx = (p.charIdx + Math.floor(elapsed * 12)) % activeCharset.length;
              drawChar = activeCharset[glitchIdx];
              x += (Math.random() - 0.5) * stepSize * 0.9;
              lum = Math.min(255, lum + 50);
            }
          }

          if (expFactor > 0) {
            x += p.ex * expFactor;
            y += p.ey * expFactor;
          }

          if (mousePhysics !== 'off' && mouse.active && zoom < 4.0) {
            const worldMouseX = (mouse.x - viewW / 2) / zoom + focusX;
            const worldMouseY = (mouse.y - viewH / 2) / zoom + focusY;
            const dx = x + p.rx - worldMouseX;
            const dy = y + p.ry - worldMouseY;
            const distSq = dx * dx + dy * dy;
            const rad = 85 / zoom;
            if (distSq < rad * rad && distSq > 0.1) {
              const dist = Math.sqrt(distSq);
              const dir = mousePhysics === 'repel' ? 1 : -1;
              const force = ((rad - dist) / rad) * 26 * dir;
              p.rx += (dx / dist) * force * 0.28;
              p.ry += (dy / dist) * force * 0.28;
            }
          }

          p.rx *= 0.87;
          p.ry *= 0.87;

          ctx.fillStyle = getParticleColor(lum);

          if (renderMode === 'stipple') {
            ctx.beginPath();
            ctx.arc(x + p.rx, y + p.ry, p.radius, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillText(drawChar, x + p.rx, y + p.ry);
          }
        }

        ctx.restore();

        if (macroHud) {
          ctx.save();
          ctx.strokeStyle =
            colorTheme === 'gold'
              ? 'rgba(255, 215, 0, 0.38)'
              : colorTheme === 'matrix'
              ? 'rgba(0, 255, 102, 0.38)'
              : 'rgba(255, 255, 255, 0.28)';
          ctx.lineWidth = 1;
          const cx = viewW / 2;
          const cy = viewH / 2;
          const r = 20;
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.moveTo(cx - r - 14, cy);
          ctx.lineTo(cx - r + 4, cy);
          ctx.moveTo(cx + r - 4, cy);
          ctx.lineTo(cx + r + 14, cy);
          ctx.moveTo(cx, cy - r - 14);
          ctx.lineTo(cx, cy - r + 4);
          ctx.moveTo(cx, cy + r - 4);
          ctx.lineTo(cx, cy + r + 14);
          ctx.stroke();
          ctx.restore();
        }

        if (activeCameraMode === 'auto' && elapsed >= totalDur) {
          setIsPlaying(false);
          if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
            mediaRecorderRef.current.stop();
          }
        } else {
          animRef.current = requestAnimationFrame(render);
        }
      };

      animRef.current = requestAnimationFrame(render);
    },
    [
      imageObj,
      cameraMode,
      manualZoom,
      targetAutoZoom,
      speedMultiplier,
      focusNorm,
      renderMode,
      customCharset,
      stepSize,
      colorTheme,
      glowEnabled,
      animMode,
      wavePulse,
      glitchShimmer,
      mousePhysics,
      macroHud,
      lang,
      isRecording,
      getParticleColor
    ]
  );

  useEffect(() => {
    if (!imageObj) return;
    buildParticles();
    startSequence();
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, [
    imageObj,
    stepSize,
    contrast,
    brightness,
    threshold,
    renderMode,
    customCharset,
    animMode,
    buildParticles,
    startSequence
  ]);

  useEffect(() => {
    const onResize = () => {
      if (imageObj) buildParticles();
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [imageObj, buildParticles]);

  const loadImageFile = (file) => {
    if (!file || !file.type.startsWith('image/')) {
      showToast(
        lang === 'bhs' ? 'Odaberite JPG, PNG ili WebP sliku.' : 'Please select a JPG, PNG, or WebP image.'
      );
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        setImageObj(img);
        setActivePreset('custom');
        setFileName(file.name);
        setFocusNorm({ x: 0.5, y: 0.42 });
        showToast(lang === 'bhs' ? 'Slika učitana!' : 'Photo loaded!');
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  };

  const handleCanvasClick = (e) => {
    const canvas = canvasRef.current;
    const bounds = imgBoundsRef.current;
    if (!canvas || !bounds.w) return;

    const rect = canvas.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;
    const viewW = canvas.clientWidth;
    const viewH = canvas.clientHeight;
    const currentZ = telemetry.currentZoom || 1.0;
    const focusX = bounds.x + bounds.w * focusNorm.x;
    const focusY = bounds.y + bounds.h * focusNorm.y;

    const worldX = (clickX - viewW / 2) / currentZ + focusX;
    const worldY = (clickY - viewH / 2) / currentZ + focusY;

    const nx = (worldX - bounds.x) / bounds.w;
    const ny = (worldY - bounds.y) / bounds.h;

    if (nx >= 0 && nx <= 1 && ny >= 0 && ny <= 1) {
      setFocusNorm({ x: nx, y: ny });
      showToast(
        `${lang === 'bhs' ? 'Fokus zaključan' : 'Focus locked'}: ${Math.round(nx * 100)}%, ${Math.round(ny * 100)}%`
      );
    }
  };

  // Snima u .mp4 kad god pretraživač podržava (da se otvara na Windowsu i mobitelu), inače .webm
  const toggleRecording = () => {
    if (isRecording) {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
        mediaRecorderRef.current.stop();
      }
      setIsRecording(false);
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas || !imageObj) {
      showToast(lang === 'bhs' ? 'Sačekaj da se slika učita.' : 'Wait for image to load.');
      return;
    }

    if (!canvas.captureStream || typeof MediaRecorder === 'undefined') {
      showToast(lang === 'bhs' ? 'Pretraživač ne podržava snimanje.' : 'Recording not supported.');
      return;
    }

    try {
      startSequence('auto');

      setTimeout(() => {
        const stream = canvas.captureStream(30);

        let mimeType = 'video/webm';
        let ext = 'webm';

        if (MediaRecorder.isTypeSupported('video/mp4;codecs=avc1.42E01E,mp4a.40.2')) {
          mimeType = 'video/mp4;codecs=avc1.42E01E,mp4a.40.2';
          ext = 'mp4';
        } else if (MediaRecorder.isTypeSupported('video/mp4')) {
          mimeType = 'video/mp4';
          ext = 'mp4';
        } else if (MediaRecorder.isTypeSupported('video/webm;codecs=vp8')) {
          mimeType = 'video/webm;codecs=vp8';
          ext = 'webm';
        } else if (MediaRecorder.isTypeSupported('video/webm;codecs=vp9')) {
          mimeType = 'video/webm;codecs=vp9';
          ext = 'webm';
        }

        recordedChunksRef.current = [];
        const recorder = new MediaRecorder(stream, {
          mimeType,
          videoBitsPerSecond: 6000000
        });

        recorder.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) {
            recordedChunksRef.current.push(e.data);
          }
        };

        recorder.onerror = () => {
          setIsRecording(false);
          showToast(lang === 'bhs' ? 'Greška u kodeku snimanja.' : 'Recording codec error.');
        };

        recorder.onstop = () => {
          const blob = new Blob(recordedChunksRef.current, { type: mimeType });
          if (blob.size === 0) {
            showToast(
              lang === 'bhs'
                ? 'Video je prazan, probaj 3px gustoću.'
                : 'Video empty, try 3px density.'
            );
            setIsRecording(false);
            return;
          }
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `ascii-studio-ultra-hd-${Date.now()}.${ext}`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
          setIsRecording(false);
          showToast(
            lang === 'bhs'
              ? `HD Video preuzet (.${ext})!`
              : `HD Video saved (.${ext})!`
          );
        };

        mediaRecorderRef.current = recorder;
        recorder.start(250);
        setIsRecording(true);
        showToast(
          lang === 'bhs'
            ? `HD snimanje pokrenuto (.${ext})...`
            : `HD recording started (.${ext})...`
        );
      }, 150);
    } catch (err) {
      console.error('Recording error:', err);
      setIsRecording(false);
      showToast(lang === 'bhs' ? 'Greška pri pokretanju snimanja.' : 'Failed to start recording.');
    }
  };

  const downloadPNG = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `ascii-studio-ultra-hd-${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png', 1.0);
    link.click();
    showToast(lang === 'bhs' ? 'Ultra HD PNG slika preuzeta!' : 'Ultra HD PNG saved!');
  };

  const toggleFullscreen = () => {
    const el = stageRef.current;
    if (!document.fullscreenElement && !document.webkitFullscreenElement) {
      if (el?.requestFullscreen) {
        el.requestFullscreen().catch(() => {});
      } else if (el?.webkitRequestFullscreen) {
        el.webkitRequestFullscreen();
      } else {
        showToast(
          lang === 'bhs'
            ? 'Za cijeli ekran na iPhoneu koristi "Dodaj na početni ekran".'
            : 'Use "Add to Home Screen" for full screen on iOS.'
        );
      }
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      } else if (document.webkitExitFullscreen) {
        document.webkitExitFullscreen();
      }
    }
  };

  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'ASCII Studio - Ultra HD',
          text: 'Create Ultra HD micro-particle portraits with 20x micro-zoom!',
          url
        });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      showToast(lang === 'bhs' ? 'Link kopiran!' : 'Link copied!');
    } catch {
      showToast(lang === 'bhs' ? 'Spremno za dijeljenje.' : 'Ready to share.');
    }
  };

  return (
    <div
      ref={stageRef}
      className="relative w-full h-[100dvh] bg-black text-zinc-100 overflow-hidden select-none font-sans"
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        const file = e.dataTransfer.files?.[0];
        if (file) loadImageFile(file);
      }}
    >
      {/* Top Studio Bar (Prilagođen mobitelu i desktopu) */}
      <header className="fixed top-0 left-0 right-0 z-30 h-12 sm:h-14 px-2.5 sm:px-4 flex items-center justify-between bg-[#0a0a0c]/85 backdrop-blur-xl border-b border-white/10">
        <div className="flex items-center gap-2 min-w-0">
          <div
            className="w-7 h-7 sm:w-8 sm:h-8 shrink-0 rounded-lg border flex items-center justify-center"
            style={{
              backgroundColor: 'rgba(0,0,0,0.65)',
              borderColor: COLOR_THEMES[colorTheme].preview,
              boxShadow: glowEnabled ? `0 0 12px ${COLOR_THEMES[colorTheme].glow}` : 'none'
            }}
          >
            <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4" style={{ color: COLOR_THEMES[colorTheme].preview }} />
          </div>
          <div className="min-w-0">
            <h1 className="text-xs sm:text-sm font-semibold tracking-tight text-white leading-none flex items-center gap-1.5 truncate">
              ASCII Studio
              <span className="hidden xs:inline text-[9px] font-mono px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-400 border border-amber-500/30">
                HD
              </span>
            </h1>
            <p className="text-[10px] text-zinc-400 font-mono mt-0.5 hidden md:block truncate">
              {t.subtitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <button
            onClick={() => setGuideOpen(true)}
            className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg bg-zinc-900 border border-white/15 text-zinc-100 text-xs font-medium hover:bg-zinc-800 transition flex items-center gap-1.5"
            title={t.guideBtn}
          >
            <BookOpen className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden md:inline">{t.guideBtn}</span>
          </button>

          <button
            onClick={() => startSequence('auto')}
            className="flex items-center gap-1 px-2 sm:px-3 py-1.5 rounded-lg bg-amber-400 text-black text-xs font-semibold hover:bg-amber-300 transition active:scale-95"
            title={t.autoZoom}
          >
            <Film className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{t.autoZoom}</span>
          </button>

          <button
            onClick={toggleRecording}
            translate="no"
            className={`notranslate flex items-center gap-1 px-2 sm:px-3 py-1.5 rounded-lg text-xs font-medium transition active:scale-95 border ${
              isRecording
                ? 'bg-red-600 border-red-400 text-white animate-pulse'
                : 'bg-zinc-900 border-white/10 text-zinc-200 hover:bg-zinc-800'
            }`}
            title={isRecording ? t.stop : t.record}
          >
            {isRecording ? (
              <span key="rec-stop" className="flex items-center gap-1">
                <Square className="w-3 h-3 fill-current" />
                <span className="hidden sm:inline">{t.stop}</span>
              </span>
            ) : (
              <span key="rec-start" className="flex items-center gap-1">
                <Video className="w-3.5 h-3.5 text-red-400" />
                <span className="hidden sm:inline">{t.record}</span>
              </span>
            )}
          </button>

          <button
            onClick={downloadPNG}
            className="p-1.5 sm:p-2 rounded-lg bg-zinc-900 border border-white/10 text-zinc-300 hover:text-white hover:bg-zinc-800 transition"
            title="Ultra HD PNG"
          >
            <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>

          <button
            onClick={handleShare}
            className="hidden sm:flex p-2 rounded-lg bg-zinc-900 border border-white/10 text-zinc-300 hover:text-white hover:bg-zinc-800 transition"
            title="Share"
          >
            <Share2 className="w-4 h-4" />
          </button>

          <button
            onClick={() => setLang((l) => (l === 'bhs' ? 'en' : 'bhs'))}
            className="hidden sm:flex items-center gap-1 px-2 py-1.5 rounded-lg bg-zinc-900 border border-white/10 text-[10px] font-mono text-zinc-300 hover:text-white transition"
          >
            <Globe className="w-3 h-3" />
            {lang.toUpperCase()}
          </button>

          {/* Fullscreen dugme - sad VIDLJIVO i na mobitelu */}
          <button
            onClick={toggleFullscreen}
            className="p-1.5 sm:p-2 rounded-lg bg-zinc-900 border border-white/10 text-zinc-300 hover:text-white hover:bg-zinc-800 transition"
            title="Fullscreen"
          >
            {isFullscreen ? (
              <Minimize2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            )}
          </button>

          <button
            onClick={() => setPanelOpen((v) => !v)}
            className={`p-1.5 sm:p-2 rounded-lg border transition ${
              panelOpen
                ? 'bg-white/15 border-white/30 text-white'
                : 'bg-zinc-900 border-white/10 text-zinc-300 hover:text-white'
            }`}
            title={t.settings}
          >
            <SlidersHorizontal className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>
        </div>
      </header>

      {/* Main High-DPI Canvas (Podržava i miš i dodir na mobitelu) */}
      <canvas
        ref={canvasRef}
        onClick={handleCanvasClick}
        onMouseMove={(e) => {
          const rect = canvasRef.current?.getBoundingClientRect();
          if (!rect) return;
          mouseRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top, active: true };
        }}
        onMouseLeave={() => {
          mouseRef.current.active = false;
        }}
        onTouchStart={(e) => {
          const rect = canvasRef.current?.getBoundingClientRect();
          const touch = e.touches?.[0];
          if (!rect || !touch) return;
          mouseRef.current = { x: touch.clientX - rect.left, y: touch.clientY - rect.top, active: true };
        }}
        onTouchMove={(e) => {
          const rect = canvasRef.current?.getBoundingClientRect();
          const touch = e.touches?.[0];
          if (!rect || !touch) return;
          mouseRef.current = { x: touch.clientX - rect.left, y: touch.clientY - rect.top, active: true };
        }}
        onTouchEnd={() => {
          mouseRef.current.active = false;
        }}
        className="w-full h-full block cursor-crosshair pt-12 sm:pt-14 touch-none"
      />

      {/* Bottom Macro Telemetry HUD */}
      <div className="fixed bottom-3 left-3 right-3 sm:bottom-4 sm:left-4 sm:right-auto sm:w-[400px] z-20 pointer-events-none">
        <div className="bg-[#0a0a0c]/85 backdrop-blur-xl border border-white/10 rounded-xl px-3 py-2 sm:px-3.5 sm:py-2.5 shadow-2xl">
          <div className="flex items-center justify-between text-[10px] sm:text-[11px] font-mono mb-1.5">
            <span className="flex items-center gap-1.5 text-zinc-100 truncate">
              <span
                className={`w-2 h-2 shrink-0 rounded-full ${
                  isRecording
                    ? 'bg-red-500 animate-ping'
                    : isPlaying
                    ? 'bg-amber-400'
                    : 'bg-zinc-500'
                }`}
              />
              {telemetry.phase}
            </span>
            <span className="font-semibold shrink-0 ml-2" style={{ color: COLOR_THEMES[colorTheme].preview }}>
              {telemetry.currentZoom.toFixed(1)}x ZOOM
            </span>
          </div>

          <div className="w-full h-1 bg-zinc-800 rounded-full overflow-hidden mb-1">
            <div
              className="h-full transition-all duration-75"
              style={{
                width: `${Math.min(100, (telemetry.time / telemetry.total) * 100)}%`,
                backgroundColor: isRecording ? '#ef4444' : COLOR_THEMES[colorTheme].preview
              }}
            />
          </div>

          {macroHud && (
            <div className="flex items-center justify-between text-[9px] font-mono text-zinc-400">
              <span>
                XY: {Math.round(focusNorm.x * 100)}%, {Math.round(focusNorm.y * 100)}%
              </span>
              <span>{particlesRef.current.length.toLocaleString()} PTS</span>
              <span>{telemetry.fps} FPS</span>
            </div>
          )}
        </div>
      </div>

      {/* Drag & Drop Overlay */}
      {isDragging && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex flex-col items-center justify-center border-2 border-dashed border-amber-400 m-4 rounded-2xl pointer-events-none">
          <Upload className="w-12 h-12 text-amber-400 mb-3 animate-bounce" />
          <p className="text-lg font-semibold text-white">{t.dropHere}</p>
          <p className="text-xs text-zinc-400 mt-1">{t.dropSub}</p>
        </div>
      )}

      {/* Right Glassmorphic Studio Panel */}
      <aside
        className={`fixed top-12 sm:top-14 right-0 bottom-0 z-30 w-full sm:w-80 bg-[#0a0a0c]/95 backdrop-blur-2xl border-l border-white/10 transition-transform duration-300 ease-out flex flex-col ${
          panelOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
          <span className="text-xs font-semibold uppercase tracking-wider text-zinc-200">
            {t.settings}
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setLang((l) => (l === 'bhs' ? 'en' : 'bhs'))}
              className="sm:hidden flex items-center gap-1 px-2 py-1 rounded-md bg-zinc-900 border border-white/10 text-[10px] font-mono text-zinc-300"
            >
              <Globe className="w-3 h-3" />
              {lang.toUpperCase()}
            </button>
            <button
              onClick={() => setPanelOpen(false)}
              className="p-1 rounded-md text-zinc-400 hover:text-white hover:bg-white/10"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-5 text-xs">
          {/* 1. Santa Preset & Upload */}
          <section className="space-y-2">
            <span className="font-medium text-zinc-300 flex items-center gap-1.5">
              <ImageIcon className="w-3.5 h-3.5 text-zinc-400" /> {t.demoPresets}
            </span>
            <button
              onClick={loadRealSanta}
              className={`w-full flex items-center justify-center gap-1.5 py-2.5 rounded-lg border text-[11px] font-semibold transition ${
                activePreset === 'santa'
                  ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                  : 'bg-zinc-900/70 border-white/10 text-zinc-400 hover:text-white'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" /> {t.santaPreset}
            </button>

            <label className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-dashed border-white/20 bg-white/5 hover:bg-white/10 hover:border-amber-400/60 transition cursor-pointer">
              <Upload className="w-4 h-4 text-zinc-200" />
              <span className="font-medium text-white truncate">
                {activePreset === 'custom' ? fileName : t.upload}
              </span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) loadImageFile(file);
                }}
              />
            </label>
          </section>

          {/* 2. Animations & FX */}
          <section className="space-y-2 pt-2 border-t border-white/10">
            <span className="font-medium text-zinc-300 flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-amber-400" /> {t.animations}
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                onClick={() => setAnimMode('vortex')}
                className={`py-2 rounded-lg border text-[11px] font-medium transition ${
                  animMode === 'vortex'
                    ? 'bg-white text-black border-white font-semibold'
                    : 'bg-zinc-900/70 border-white/10 text-zinc-400 hover:text-white'
                }`}
              >
                {t.vortex}
              </button>
              <button
                onClick={() => setAnimMode('rain')}
                className={`py-2 rounded-lg border text-[11px] font-medium transition ${
                  animMode === 'rain'
                    ? 'bg-white text-black border-white font-semibold'
                    : 'bg-zinc-900/70 border-white/10 text-zinc-400 hover:text-white'
                }`}
              >
                {t.rain}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                onClick={() => setWavePulse((v) => !v)}
                className={`flex items-center justify-center gap-1.5 py-2 rounded-lg border text-[11px] transition ${
                  wavePulse
                    ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                    : 'bg-zinc-900/60 border-white/10 text-zinc-400'
                }`}
              >
                <Waves className="w-3.5 h-3.5" /> {t.wavePulse}
              </button>
              <button
                onClick={() => setGlitchShimmer((v) => !v)}
                className={`flex items-center justify-center gap-1.5 py-2 rounded-lg border text-[11px] transition ${
                  glitchShimmer
                    ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                    : 'bg-zinc-900/60 border-white/10 text-zinc-400'
                }`}
              >
                <Activity className="w-3.5 h-3.5" /> {t.glitch}
              </button>
            </div>

            <button
              onClick={triggerExplode}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-300 font-semibold hover:bg-amber-500/30 transition active:scale-95"
            >
              <Bomb className="w-4 h-4" /> {t.explodeBtn}
            </button>

            <div>
              <div className="flex justify-between text-[11px] text-zinc-400 mb-1 mt-1">
                <span>{t.mousePhysics}</span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                {[
                  { id: 'repel', label: t.repel },
                  { id: 'attract', label: t.attract },
                  { id: 'off', label: t.off }
                ].map((opt) => (
                  <button
                    key={opt.id}
                    onClick={() => setMousePhysics(opt.id)}
                    className={`py-1.5 rounded-lg border text-[10px] font-medium transition ${
                      mousePhysics === opt.id
                        ? 'bg-white/15 border-white/40 text-white'
                        : 'bg-zinc-900/60 border-white/10 text-zinc-400'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* 3. Color Themes */}
          <section className="space-y-2 pt-2 border-t border-white/10">
            <span className="font-medium text-zinc-300 flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5 text-zinc-400" /> {t.colorPreset}
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              {Object.values(COLOR_THEMES).map((theme) => (
                <button
                  key={theme.id}
                  onClick={() => setColorTheme(theme.id)}
                  className={`flex items-center justify-between px-2.5 py-2 rounded-lg border text-[11px] font-medium transition ${
                    colorTheme === theme.id
                      ? 'bg-white/15 border-white/60 text-white'
                      : 'bg-zinc-900/70 border-white/10 text-zinc-400 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-1.5 truncate">
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: theme.preview }}
                    />
                    <span className="truncate">{theme.label}</span>
                  </span>
                </button>
              ))}
            </div>
            <button
              onClick={() => setGlowEnabled((v) => !v)}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-lg border transition ${
                glowEnabled
                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                  : 'bg-zinc-900/60 border-white/10 text-zinc-400'
              }`}
            >
              <span className="flex items-center gap-1.5">
                <Sun className="w-3.5 h-3.5" /> {t.glow}
              </span>
              <span className="text-[10px] font-mono">{glowEnabled ? 'ON' : 'OFF'}</span>
            </button>
          </section>

          {/* 4. Render Mode */}
          <section className="space-y-2 pt-2 border-t border-white/10">
            <span className="font-medium text-zinc-300 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-zinc-400" /> {t.renderMode}
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              {[
                { id: 'matrix', label: 'Matrix Code' },
                { id: 'ascii', label: 'ASCII Chars' },
                { id: 'stipple', label: 'Stipple Dots' },
                { id: 'binary', label: 'Binary 0 / 1' }
              ].map((m) => (
                <button
                  key={m.id}
                  onClick={() => setRenderMode(m.id)}
                  className={`py-1.5 rounded-lg border text-[11px] font-medium transition ${
                    renderMode === m.id
                      ? 'bg-white text-black border-white font-semibold'
                      : 'bg-zinc-900/70 text-zinc-400 border-white/10 hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </section>

          {/* 5. 20x Macro Camera */}
          <section className="space-y-2.5 pt-2 border-t border-white/10">
            <span className="font-medium text-zinc-300 flex items-center gap-1.5">
              <ZoomIn className="w-3.5 h-3.5 text-amber-400" /> {t.camera}
            </span>
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-zinc-300">{t.manualZoom}</span>
                <span className="font-mono text-amber-400">{manualZoom.toFixed(1)}x</span>
              </div>
              <input
                type="range"
                min="1"
                max="20"
                step="0.2"
                value={manualZoom}
                onChange={(e) => {
                  setManualZoom(Number(e.target.value));
                  setCameraMode('manual');
                }}
                className="w-full accent-amber-400"
              />
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-zinc-300">{t.maxAutoZoom}</span>
                <span className="font-mono text-zinc-300">{targetAutoZoom.toFixed(0)}x</span>
              </div>
              <input
                type="range"
                min="4"
                max="20"
                step="1"
                value={targetAutoZoom}
                onChange={(e) => setTargetAutoZoom(Number(e.target.value))}
                className="w-full accent-white"
              />
            </div>
            <button
              onClick={() => setMacroHud((v) => !v)}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-lg border text-[11px] transition ${
                macroHud
                  ? 'bg-white/15 border-white/40 text-white'
                  : 'bg-zinc-900/60 border-white/10 text-zinc-400'
              }`}
            >
              <span className="flex items-center gap-1.5">
                <Focus className="w-3.5 h-3.5" /> {t.macroHud}
              </span>
              <span className="text-[10px] font-mono">{macroHud ? 'ON' : 'OFF'}</span>
            </button>
            <p className="text-[10px] text-zinc-500">{t.focusHint}</p>
          </section>

          {/* 6. Ultra HD Optics & Threshold */}
          <section className="space-y-2.5 pt-2 border-t border-white/10">
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-zinc-300">{t.detailDensity}</span>
                <span className="font-mono text-amber-400">{stepSize}px</span>
              </div>
              <input
                type="range"
                min="1"
                max="6"
                step="1"
                value={stepSize}
                onChange={(e) => setStepSize(Number(e.target.value))}
                className="w-full accent-amber-400"
              />
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-zinc-300">{t.contrast}</span>
                <span className="font-mono text-zinc-400">{contrast.toFixed(2)}x</span>
              </div>
              <input
                type="range"
                min="0.6"
                max="2.5"
                step="0.05"
                value={contrast}
                onChange={(e) => setContrast(Number(e.target.value))}
                className="w-full accent-white"
              />
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-zinc-300">{t.threshold}</span>
                <span className="font-mono text-zinc-400">{threshold}</span>
              </div>
              <input
                type="range"
                min="0"
                max="110"
                step="2"
                value={threshold}
                onChange={(e) => setThreshold(Number(e.target.value))}
                className="w-full accent-white"
              />
            </div>
          </section>
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-white/10 grid grid-cols-2 gap-2">
          <button
            onClick={() => startSequence('auto')}
            className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-white text-black font-semibold hover:bg-zinc-200 transition active:scale-95"
          >
            <RotateCcw className="w-3.5 h-3.5" /> {t.replay}
          </button>
          <button
            onClick={toggleRecording}
            translate="no"
            className={`notranslate flex items-center justify-center gap-1.5 py-2.5 rounded-xl font-semibold transition active:scale-95 ${
              isRecording
                ? 'bg-red-600 text-white hover:bg-red-500'
                : 'bg-zinc-900 text-white border border-white/15 hover:bg-zinc-800'
            }`}
          >
            {isRecording ? (
              <span key="panel-stop" className="flex items-center gap-1.5">
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>{t.stop}</span>
              </span>
            ) : (
              <span key="panel-start" className="flex items-center gap-1.5">
                <Video className="w-3.5 h-3.5" />
                <span>{t.record}</span>
              </span>
            )}
          </button>
        </div>
      </aside>

      {/* Built-in User Guide Modal */}
      {guideOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-[#0c0c0f] border border-white/15 rounded-2xl shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
              <div className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-amber-400" />
                <h2 className="text-sm font-semibold text-white">{t.guideTitle}</h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setLang((l) => (l === 'bhs' ? 'en' : 'bhs'))}
                  className="px-2.5 py-1 rounded-lg bg-zinc-800 border border-white/10 text-[11px] font-mono text-amber-300 hover:bg-zinc-700"
                >
                  {lang === 'bhs' ? 'Switch to EN' : 'Prebaci na BHS'}
                </button>
                <button
                  onClick={() => setGuideOpen(false)}
                  className="p-1 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-5 space-y-3.5 text-xs leading-relaxed text-zinc-300">
              {lang === 'bhs' ? (
                <>
                  <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                    <strong className="text-white block mb-1">1. Ultra HD mikro-čestice</strong>
                    Gustoća je podešena na <b>2px</b> (na mobitelu <b>3px</b> radi glatkog rada). Za maksimum detalja spusti na <b>1px</b>.
                  </div>
                  <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                    <strong className="text-white block mb-1">2. Fokus zuma (Klikni ili tapni na oči)</strong>
                    Klikni ili tapni direktno na oči Djeda Mraza kako bi zaključao centar <b>20x mikro-zuma</b>.
                  </div>
                  <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                    <strong className="text-white block mb-1">3. Preuzimanje Ultra HD slike i videa</strong>
                    Klikni ikonu za preuzimanje za <b>.png</b> ili <b>Snimi HD</b> za <b>.mp4</b> / <b>.webm</b> video.
                  </div>
                </>
              ) : (
                <>
                  <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                    <strong className="text-white block mb-1">1. Ultra HD Micro-Particles</strong>
                    Default density is <b>2px</b> (<b>3px</b> on mobile for smooth FPS). Slide to <b>1px</b> for max detail.
                  </div>
                  <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                    <strong className="text-white block mb-1">2. Set Zoom Focus</strong>
                    Click or tap directly on Santa&apos;s eyes to lock the target for the <b>20x micro-particle zoom</b>.
                  </div>
                  <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                    <strong className="text-white block mb-1">3. Export Ultra HD PNG & Video</strong>
                    Use the download icon for a sharp <b>.png</b> snapshot or <b>Record HD</b> to capture the animation as <b>.mp4</b> / <b>.webm</b>.
                  </div>
                </>
              )}
            </div>

            <div className="px-5 py-3 border-t border-white/10 flex justify-end">
              <button
                onClick={() => setGuideOpen(false)}
                className="px-4 py-2 rounded-xl bg-amber-400 text-black text-xs font-semibold hover:bg-amber-300 transition"
              >
                {t.guideClose}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-16 sm:bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-4 py-2 rounded-xl bg-zinc-900/95 border border-white/20 text-xs font-medium text-white shadow-2xl backdrop-blur-md whitespace-nowrap">
          <Check className="w-3.5 h-3.5 text-amber-400" />
          {toast}
        </div>
      )}
    </div>
  );
}