import React, { useEffect, useRef, useState } from 'react';

const GOOGLE_COLORS = ['#4285F4', '#EA4335', '#FBBC05', '#34A853'];

const THEMES = [
  null,
  { name: "IO-Unity", bg: "#020408", primary: "#4285F4", type: "bot", tone: 880 },
  { name: "Neural-Mesh", bg: "#010805", primary: "#EA4335", type: "data", tone: 440 },
  { name: "Bio-Cortex", bg: "#040108", primary: "#FBBC05", type: "leaf", tone: 660 },
  { name: "Eco-Stream", bg: "#01050a", primary: "#34A853", type: "flare", tone: 554 },
  { name: "Root-Sync", bg: "#0a0501", primary: "#4285F4", type: "dust", tone: 329.63 },
  { name: "Data-Burst", bg: "#080104", primary: "#EA4335", type: "ember", tone: 261.63 },
  { name: "Growth-Node", bg: "#010808", primary: "#FBBC05", type: "bubble", tone: 196.00 },
  { name: "Fiber-Path", bg: "#05010a", primary: "#34A853", type: "wisp", tone: 440 },
  { name: "Core-Bloom", bg: "#010408", primary: "#4285F4", type: "star", tone: 523 },
  { name: "Origin", bg: "#000000", primary: "#fff", type: "origin", tone: 392 }
];

class Spore {
  x: number; y: number; tx: number; ty: number; c: string; size: number; angle: number; length: number;
  constructor(x: number, y: number, tx: number, ty: number, c: string) {
    this.x = x; this.y = y; this.tx = tx; this.ty = ty; this.c = c;
    this.size = 1 + Math.random() * 2;
    this.angle = Math.random() * Math.PI * 2;
    this.length = 5 + Math.random() * 15;
  }
  update(mx: number, my: number, turbulence: number) {
    const dx = mx - this.x;
    const dy = my - this.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const force = Math.max(0, 1 - dist / 300);
    this.x += (this.tx - this.x) * 0.1 + (Math.cos(this.angle) * turbulence * force);
    this.y += (this.ty - this.y) * 0.1 + (Math.sin(this.angle) * turbulence * force);
    this.angle += 0.05;
  }
  draw(ctx: CanvasRenderingContext2D, zoom: number) {
    ctx.strokeStyle = this.c;
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.lineTo(this.x + Math.cos(this.angle) * this.length * zoom, this.y + Math.sin(this.angle) * this.length * zoom);
    ctx.stroke();
  }
}

class Particle {
  x: number;
  y: number;
  type: string;
  vx: number;
  vy: number;
  life: number;
  decay: number;
  size: number;
  color: string;

  constructor(x: number, y: number, type: string, color: string) {
    this.x = x;
    this.y = y;
    this.type = type;
    const ang = Math.random() * Math.PI * 2;
    const force = 2 + Math.random() * 8;
    this.vx = Math.cos(ang) * force;
    this.vy = Math.sin(ang) * force;
    this.life = 1.0;
    this.decay = 0.01 + Math.random() * 0.02;
    this.size = 2 + Math.random() * 5;
    this.color = color;
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;
    if (this.type === 'bubble') this.vy -= 0.2;
    else if (this.type === 'dust') this.vy += 0.15;
    else if (this.type === 'ember') this.vy -= 0.1;
    else this.vy += 0.05;
    this.life -= this.decay;
  }

  draw(ctx: CanvasRenderingContext2D) {
    ctx.globalAlpha = this.life;
    ctx.fillStyle = this.color;
    ctx.beginPath();
    if (this.type === 'bubble') {
      ctx.strokeStyle = this.color;
      ctx.lineWidth = 1;
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      ctx.stroke();
    } else if (this.type === 'bot') {
      ctx.rect(this.x - 3, this.y - 3, 6, 6);
      ctx.fill();
    } else {
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

class Branch {
  segments: { x1: number, y1: number, x2: number, y2: number, color: string, width: number }[] = [];
  opacity: number = 0;

  constructor(x: number, y: number, color: string) {
    const create = (nx: number, ny: number, angle: number, len: number, depth: number) => {
      if (depth === 0) return;
      const tx = nx + Math.cos(angle) * len;
      const ty = ny + Math.sin(angle) * len;
      this.segments.push({ x1: nx, y1: ny, x2: tx, y2: ty, color, width: depth * 1.2 });
      const count = 1 + Math.floor(Math.random() * 2);
      for (let i = 0; i < count; i++) {
        create(tx, ty, angle + (Math.random() - 0.5) * 1.2, len * 0.7, depth - 1);
      }
    };
    create(x, y, -Math.PI / 2 + (Math.random() - 0.5) * 0.5, 30 + Math.random() * 40, 6);
  }

  draw(ctx: CanvasRenderingContext2D) {
    if (this.opacity < 1) this.opacity += 0.05;
    ctx.globalAlpha = this.opacity;
    this.segments.forEach(s => {
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.width;
      ctx.beginPath();
      ctx.moveTo(s.x1, s.y1);
      ctx.lineTo(s.x2, s.y2);
      ctx.stroke();
    });
  }
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);

  const countdownRef = useRef(10);
  const [countdown, setCountdownState] = useState(10);
  const [params, setParamsState] = useState({ zoom: 1.0, turbulence: 1.0, sporeHeight: 1.0 });
  const paramsRef = useRef({ zoom: 1.0, turbulence: 1.0, sporeHeight: 1.0 });
  const morphPointsRef = useRef<Spore[]>([]);
  const updateMorphPointsRef = useRef<((num: number) => void) | null>(null);

  const [isMuted, setIsMuted] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const isMutedRef = useRef(false);
  const isPausedRef = useRef(false);

  const stateRef = useRef({
    particles: [] as Particle[],
    branches: [] as Branch[],
    trail: [] as { x: number, y: number }[],
    mx: 0, my: 0
  });

  const timeOffsetRef = useRef(0);
  const lastHiddenAtRef = useRef<number | null>(null);

  const setCountdown = (val: number) => {
    countdownRef.current = Math.max(1, Math.min(10, val));
    setCountdownState(countdownRef.current);
    if (updateMorphPointsRef.current) updateMorphPointsRef.current(countdownRef.current);
  };

  const setParams = (newParams: any) => {
    setParamsState(newParams);
    paramsRef.current = newParams;
  };

  const toggleMute = () => {
    isMutedRef.current = !isMutedRef.current;
    setIsMuted(isMutedRef.current);
    if (masterGainRef.current) {
      masterGainRef.current.gain.setTargetAtTime(isMutedRef.current ? 0 : 0.1, audioCtxRef.current?.currentTime || 0, 0.1);
    }
  };

  const togglePause = () => {
    isPausedRef.current = !isPausedRef.current;
    setIsPaused(isPausedRef.current);
  };

  const restart = () => {
    stateRef.current.particles = [];
    stateRef.current.branches = [];
    setCountdown(10);
    if (isPausedRef.current) togglePause();
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    let width = window.innerWidth || 800;
    let height = window.innerHeight || 600;
    let dpr = window.devicePixelRatio || 1;
    let rafId: number;

    const updateMorphPoints = (num: number) => {
      width = window.innerWidth || 800;
      height = window.innerHeight || 600;
      dpr = window.devicePixelRatio || 1;

      const tempCanvas = document.createElement('canvas');
      const tCtx = tempCanvas.getContext('2d', { willReadFrequently: true });
      if (!tCtx) return;

      tempCanvas.width = Math.max(1, width * dpr);
      tempCanvas.height = Math.max(1, height * dpr);

      const fontSize = Math.min(width, height) * 0.7;
      tCtx.font = `900 ${fontSize}px 'Inter', system-ui, sans-serif`;
      tCtx.textAlign = 'center';
      tCtx.textBaseline = 'middle';
      tCtx.fillStyle = '#ffffff';
      tCtx.fillText(num.toString(), (width / 2) * dpr, (height / 2) * dpr);

      try {
        const pixels = tCtx.getImageData(0, 0, tempCanvas.width, tempCanvas.height).data;
        const points: { x: number, y: number }[] = [];
        const step = Math.max(4, Math.floor(6 * dpr));
        for (let y = 0; y < tempCanvas.height; y += step) {
          for (let x = 0; x < tempCanvas.width; x += step) {
            if (pixels[(y * tempCanvas.width + x) * 4 + 3] > 128) {
              points.push({ x: x / dpr, y: y / dpr });
            }
          }
        }

        const next: Spore[] = [...morphPointsRef.current];
        if (next.length < points.length) {
          while (next.length < points.length) {
            const rx = (Math.random() - 0.5) * width + width / 2;
            const ry = (Math.random() - 0.5) * height + height / 2;
            next.push(new Spore(rx, ry, width / 2, height / 2, GOOGLE_COLORS[Math.floor(Math.random() * 4)]));
          }
        }

        points.forEach((p, i) => {
          const dx = p.x - width / 2;
          const dy = p.y - height / 2;

          let color = GOOGLE_COLORS[0];
          if (dx > 0 && dy < 0) color = GOOGLE_COLORS[3];
          if (dx < 0 && dy > 0) color = GOOGLE_COLORS[1];
          if (dx > 0 && dy > 0) color = GOOGLE_COLORS[2];

          if (next[i]) {
            next[i].tx = p.x;
            next[i].ty = p.y;
            next[i].c = color;
          }
        });
        morphPointsRef.current = next.slice(0, points.length);
      } catch (e) {
        console.error("Points update failed", e);
      }
    };

    updateMorphPointsRef.current = updateMorphPoints;

    const loop = () => {
      if (isPausedRef.current) {
        rafId = requestAnimationFrame(loop);
        return;
      }

      const cd = countdownRef.current;
      const { mx, my } = stateRef.current;
      const theme = THEMES[cd] || THEMES[10]!;

      ctx.fillStyle = theme.bg || '#000';
      ctx.fillRect(0, 0, width, height);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
      const time = (Date.now() - timeOffsetRef.current) * 0.001;
      for (let i = 0; i < 40; i++) {
        const px = (Math.sin(time * 0.2 + i * 500) * 0.5 + 0.5) * width;
        const py = (Math.cos(time * 0.3 + i * 700) * 0.5 + 0.5) * height;
        ctx.beginPath();
        ctx.arc(px, py, 0.5, 0, Math.PI * 2);
        ctx.fill();
      }

      stateRef.current.branches.forEach(b => b.draw(ctx));
      stateRef.current.particles = stateRef.current.particles.filter(p => p.life > 0);
      stateRef.current.particles.forEach(p => { p.update(); p.draw(ctx); });

      const p = paramsRef.current;
      morphPointsRef.current.forEach(spore => {
        spore.update(mx, my, p.turbulence * 12);
        spore.draw(ctx, p.zoom * p.sporeHeight);
      });

      rafId = requestAnimationFrame(loop);
    };

    const resize = () => {
      width = window.innerWidth || 800;
      height = window.innerHeight || 600;
      if (width <= 0 || height <= 0) return;

      dpr = window.devicePixelRatio || 1;
      canvas.width = Math.max(1, width * dpr);
      canvas.height = Math.max(1, height * dpr);
      canvas.style.width = width + 'px';
      canvas.style.height = height + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      updateMorphPoints(countdownRef.current);
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        lastHiddenAtRef.current = Date.now();
        cancelAnimationFrame(rafId);
      } else {
        if (lastHiddenAtRef.current !== null) {
          timeOffsetRef.current += Date.now() - lastHiddenAtRef.current;
          lastHiddenAtRef.current = null;
        }
        rafId = requestAnimationFrame(loop);
      }
    };

    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    resize();

    if ('fonts' in document) {
      (document as any).fonts.ready.then(() => {
        updateMorphPoints(countdownRef.current);
      });
    }

    rafId = requestAnimationFrame(loop);

    return () => {
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      cancelAnimationFrame(rafId);
      updateMorphPointsRef.current = null;
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent) => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      masterGainRef.current = audioCtxRef.current.createGain();
      masterGainRef.current.gain.setValueAtTime(isMutedRef.current ? 0 : 0.1, audioCtxRef.current.currentTime);
      masterGainRef.current.connect(audioCtxRef.current.destination);
    }
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume();
    }

    const { clientX: x, clientY: y } = e;
    const currentTheme = THEMES[countdownRef.current]!;

    const pType = currentTheme.type;
    const pColor = currentTheme.primary;
    for (let i = 0; i < 20; i++) {
      stateRef.current.particles.push(new Particle(x, y, pType, pColor));
    }

    const osc = audioCtxRef.current.createOscillator();
    const g = audioCtxRef.current.createGain();
    osc.frequency.setValueAtTime(currentTheme.tone, audioCtxRef.current.currentTime);
    osc.frequency.exponentialRampToValueAtTime(currentTheme.tone * 0.5, audioCtxRef.current.currentTime + 0.4);
    g.gain.setValueAtTime(0.1, audioCtxRef.current.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtxRef.current.currentTime + 0.4);
    osc.connect(g);
    g.connect(masterGainRef.current!);
    osc.start();
    osc.stop(audioCtxRef.current.currentTime + 0.4);

    const dx = x - window.innerWidth / 2;
    const dy = y - window.innerHeight / 2;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist < 200) {
      let nextCountdown = countdownRef.current - 1;
      if (nextCountdown < 1) nextCountdown = 10;
      setCountdown(nextCountdown);

      for (let i = 0; i < 15; i++) {
        stateRef.current.branches.push(new Branch(
          Math.random() * window.innerWidth,
          window.innerHeight + 20,
          GOOGLE_COLORS[Math.floor(Math.random() * 4)]
        ));
      }
    } else {
      stateRef.current.branches.push(new Branch(x, y, currentTheme.primary));
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    stateRef.current.mx = e.clientX;
    stateRef.current.my = e.clientY;
    stateRef.current.trail.push({ x: e.clientX, y: e.clientY });
    if (stateRef.current.trail.length > 25) stateRef.current.trail.shift();
  };

  return (
    <div className="w-full h-full relative overflow-hidden bg-black font-mono selection:bg-white/20 touch-none" onPointerDown={handlePointerDown} onPointerMove={handlePointerMove}>
      <canvas ref={canvasRef} className="absolute inset-0 block w-full h-full" style={{ touchAction: 'none' }} />

      <div className="absolute top-6 left-6 w-64 p-6 bg-black/60 backdrop-blur-xl rounded-xl border border-white/10 space-y-4 text-[10px] tracking-widest uppercase z-10">
        <div className="text-white/40 mb-2 border-b border-white/5 pb-2 font-black">Visual Parameters</div>
        {[
          { label: 'Zoom (Z)', key: 'zoom', min: 0.1, max: 2, step: 0.1 },
          { label: 'Turbulence', key: 'turbulence', min: 0, max: 2, step: 0.1 },
          { label: 'Spore Height', key: 'sporeHeight', min: 0.1, max: 3, step: 0.1 },
        ].map(p => (
          <div key={p.key} className="space-y-1">
            <div className="flex justify-between items-center text-white/60">
              <span>{p.label}</span>
              <span className="font-bold text-white">{(params as any)[p.key].toFixed(1)}</span>
            </div>
            <input
              type="range" min={p.min} max={p.max} step={p.step}
              value={(params as any)[p.key]}
              onChange={e => setParams({ ...params, [p.key]: parseFloat(e.target.value) })}
              className="w-full h-1 bg-white/10 rounded-full appearance-none cursor-pointer accent-white"
            />
          </div>
        ))}
        <div className="flex gap-2 pt-2">
          {GOOGLE_COLORS.map(c => <div key={c} className="w-4 h-4 rounded-full border border-white/10 shadow-sm" style={{ backgroundColor: c }} />)}
        </div>
      </div>

      <div className="absolute top-6 right-6 w-64 p-6 bg-black/60 backdrop-blur-xl rounded-xl border border-white/10 text-[9px] tracking-widest uppercase z-10 font-mono">
        <div className="text-white/40 mb-4 border-b border-white/5 pb-2 font-black">Terminal Data</div>
        <div className="space-y-3">
          {[
            { label: 'Organism', val: countdown, color: 'text-yellow-400' },
            { label: 'Scale', val: 'C Major Pent.', color: 'text-white' },
            { label: 'Root Freq', val: `${THEMES[countdown]?.tone || 440} Hz`, color: 'text-white' },
            { label: 'Texture', val: 'Botanical / Fiber', color: 'text-white' },
          ].map((d, i) => (
            <div key={i} className="flex justify-between items-center">
              <span className="text-white/40">{d.label}</span>
              <span className={`font-black ${d.color}`}>{d.val}</span>
            </div>
          ))}
          <div className="pt-2 flex gap-1">
            <button
              onClick={toggleMute}
              className={`flex-1 py-1.5 border border-white/10 hover:bg-white/5 transition-colors rounded text-[8px] ${isMuted ? 'text-white' : 'text-white/60'}`}
            >
              {isMuted ? 'UNMUTE' : 'MUTE'}
            </button>
            <button
              onClick={togglePause}
              className={`flex-1 py-1.5 border border-white/10 hover:bg-white/5 transition-colors rounded text-[8px] ${isPaused ? 'text-white' : 'text-white/60'}`}
            >
              {isPaused ? 'PLAY' : 'PAUSE'}
            </button>
            <button
              onClick={restart}
              className="flex-1 py-1.5 border border-white/10 hover:bg-white/5 transition-colors rounded text-white/60 text-[8px]"
            >
              RESTART
            </button>
          </div>
        </div>
      </div>

      <div className="absolute bottom-10 w-full text-center pointer-events-none z-10">
        <div className="text-[10px] font-black uppercase tracking-[1em] text-white/30 animate-pulse">
          Touch the core to evolve life
        </div>
      </div>
    </div>
  );
}
