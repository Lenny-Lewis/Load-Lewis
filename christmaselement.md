You are given a task to integrate an existing React component in the codebase

The codebase should support:
- shadcn project structure  
- Tailwind CSS
- Typescript

If it doesn't, provide instructions on how to setup project via shadcn CLI, install Tailwind or Typescript.

Determine the default path for components and styles. 
If default path for components is not /components/ui, provide instructions on why it's important to create this folder
Copy-paste this component to /components/ui folder:
```tsx
santa-hat-logo.tsx
"use client";

import * as React from "react";

export type SantaHatLogoApi = {
  replay: () => void;
  tip: () => void;
  toss: () => void;
};

export type SantaHatLogoProps = Omit<React.ComponentProps<"div">, "children"> & {
  src: string;
  hat: string;
  alt?: string;
  logoSize?: number;
  logoX?: number;
  logoBase?: number;
  depth?: number;
  hatWidth?: number;
  hatX?: number;
  hatY?: number;
  hatRotate?: number;
  hatAnchor?: number[];
  hatTail?: number[][] | false;
  autoPlay?: boolean;
  delay?: number;
  speed?: number;
  snow?: number;
  wind?: number;
  interactive?: boolean;
  ground?: boolean;
  groundLight?: string;
  groundShade?: string;
  groundSrc?: string;
  groundBox?: number[];
  glint?: boolean;
  actionLabel?: string;
  apiRef?: { current: SantaHatLogoApi | null };
  onLand?: () => void;
};

type Flake = { x: number; y: number; z: number; r: number; vy: number; sway: number; phase: number; rate: number; alpha: number };
type Dust = { x: number; y: number; vx: number; vy: number; r: number; life: number; age: number; alpha: number };

const TAU = Math.PI * 2;
const DROP = 0.7;
const FALL = 0.62;
const TOSS = 0.78;

const STYLE = `
.shl-root{position:relative;display:block;width:100%;height:100%;overflow:hidden;isolation:isolate;touch-action:pan-y}
.shl-canvas{position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none}
.shl-hit{position:absolute;margin:0;padding:0;border:0;background:transparent;border-radius:12%;cursor:pointer;-webkit-tap-highlight-color:transparent}
.shl-hit:focus-visible{outline:2px solid rgb(255 255 255 / .9);outline-offset:6px}
`;

function clamp(value: number, low: number, high: number) {
  return value < low ? low : value > high ? high : value;
}

function hash(n: number) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function softDot(size: number, core: number) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const g = canvas.getContext("2d");
  if (g) {
    const half = size / 2;
    const fill = g.createRadialGradient(half, half, 0, half, half, half);
    fill.addColorStop(0, "rgb(255 255 255 / 1)");
    fill.addColorStop(core, "rgb(255 255 255 / .9)");
    fill.addColorStop(1, "rgb(255 255 255 / 0)");
    g.fillStyle = fill;
    g.fillRect(0, 0, size, size);
  }
  return canvas;
}

function scanEdges(image: HTMLImageElement, width: number, height: number) {
  const top = new Float32Array(width).fill(-1);
  const bottom = new Float32Array(width).fill(-1);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext("2d", { willReadFrequently: true });
  if (!g) return null;
  g.drawImage(image, 0, 0, width, height);
  let data: Uint8ClampedArray;
  try {
    data = g.getImageData(0, 0, width, height).data;
  } catch {
    return null;
  }
  for (let x = 0; x < width; x += 1) {
    for (let y = 0; y < height; y += 1) {
      if ((data[(y * width + x) * 4 + 3] ?? 0) > 110) {
        top[x] = y;
        break;
      }
    }
    for (let y = height - 1; y >= 0; y -= 1) {
      if ((data[(y * width + x) * 4 + 3] ?? 0) > 110) {
        bottom[x] = y;
        break;
      }
    }
  }
  return { top, bottom };
}

function splitHat(image: HTMLImageElement, tail: number[][] | false) {
  const w = image.naturalWidth;
  const h = image.naturalHeight;
  const body = document.createElement("canvas");
  body.width = w;
  body.height = h;
  const bg = body.getContext("2d");
  if (!bg) return null;
  bg.drawImage(image, 0, 0);
  if (!tail || tail.length < 3) return { body, tail: null as HTMLCanvasElement | null, pivotX: 0, pivotY: 0 };
  const a = tail[0] ?? [0, 0];
  const b = tail[1] ?? [0, 0];
  const ax = (a[0] ?? 0) * w;
  const ay = (a[1] ?? 0) * h;
  const bx = (b[0] ?? 0) * w;
  const by = (b[1] ?? 0) * h;
  const length = Math.max(1, Math.hypot(bx - ax, by - ay));
  let nx = -(by - ay) / length;
  let ny = (bx - ax) / length;
  const far = tail[Math.floor(tail.length / 2)] ?? [0, 0];
  if (((far[0] ?? 0) * w - ax) * nx + ((far[1] ?? 0) * h - ay) * ny < 0) {
    nx = -nx;
    ny = -ny;
  }
  const inset = w * 0.03;
  const trace = (g: CanvasRenderingContext2D, shift: number) => {
    g.beginPath();
    tail.forEach((point, index) => {
      const moved = index < 2 ? shift : 0;
      const x = (point[0] ?? 0) * w + nx * moved;
      const y = (point[1] ?? 0) * h + ny * moved;
      if (index === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    });
    g.closePath();
  };
  bg.globalCompositeOperation = "destination-out";
  bg.fillStyle = "rgb(0 0 0)";
  trace(bg, inset);
  bg.fill();
  const swing = document.createElement("canvas");
  swing.width = w;
  swing.height = h;
  const sg = swing.getContext("2d");
  if (!sg) return { body, tail: null as HTMLCanvasElement | null, pivotX: 0, pivotY: 0 };
  sg.fillStyle = "rgb(0 0 0)";
  sg.shadowColor = "rgb(0 0 0)";
  sg.shadowBlur = w * 0.008;
  trace(sg, 0);
  sg.fill();
  sg.shadowBlur = 0;
  sg.globalCompositeOperation = "source-in";
  sg.drawImage(image, 0, 0);
  return { body, tail: swing, pivotX: (ax + bx) / 2 / w, pivotY: (ay + by) / 2 / h };
}

export function SantaHatLogo({
  src,
  hat,
  alt = "Logo wearing a Santa hat",
  logoSize = 0.4,
  logoX = 0.5,
  logoBase = 0.78,
  depth = 0,
  hatWidth,
  hatX,
  hatY,
  hatRotate = 6,
  hatAnchor,
  hatTail = false,
  autoPlay = true,
  delay = 0.2,
  speed = 1,
  snow = 1,
  wind = 12,
  interactive = true,
  ground = true,
  groundLight = "rgb(170 190 236)",
  groundShade = "rgb(84 108 172)",
  groundSrc,
  groundBox,
  glint = true,
  actionLabel = "Toss the hat",
  apiRef,
  onLand,
  className,
  ref,
  ...rest
}: SantaHatLogoProps) {
  const rootRef = React.useRef(null as HTMLDivElement | null);
  const canvasRef = React.useRef(null as HTMLCanvasElement | null);
  const hitRef = React.useRef(null as HTMLButtonElement | null);
  const anchorX = hatAnchor?.[0] ?? 0.372;
  const anchorY = hatAnchor?.[1] ?? 0.985;
  const live = React.useRef({ logoSize, logoX, logoBase, depth, hatWidth, hatX, hatY, hatRotate, anchorX, anchorY, speed, snow, wind, interactive, ground, groundLight, groundShade, groundBox, glint, onLand });
  live.current = { logoSize, logoX, logoBase, depth, hatWidth, hatX, hatY, hatRotate, anchorX, anchorY, speed, snow, wind, interactive, ground, groundLight, groundShade, groundBox, glint, onLand };
  const engine = React.useRef(null as SantaHatLogoApi | null);
  const relayout = React.useRef(null as (() => void) | null);
  const tailKey = hatTail ? hatTail.map((point) => point.join(",")).join(";") : "";

  React.useEffect(() => {
    relayout.current?.();
  }, [logoSize, logoX, logoBase, depth, hatWidth, hatX, hatY, hatRotate, anchorX, anchorY, snow, ground, groundLight, groundShade]);

  React.useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dot = softDot(48, 0.3);
    const haze = softDot(64, 0.04);
    const image = new Image();
    const hatImage = new Image();
    const groundLayer = groundSrc ? new Image() : null;
    let groundReady = false;
    const tailShape = tailKey ? tailKey.split(";").map((pair) => pair.split(",").map(Number)) : false;
    let parts = null as ReturnType<typeof splitHat>;
    let drift = null as HTMLCanvasElement | null;
    let driftX = 0;
    let driftY = 0;
    let driftW = 0;
    let driftH = 0;
    let logoReady = false;
    let hatReady = false;
    let W = 1;
    let H = 1;
    let dpr = 1;
    let lx = 0;
    let ly = 0;
    let lw = 1;
    let lh = 1;
    let u = 1;
    let hw = 1;
    let hh = 1;
    let restX = 0;
    let restY = 0;
    let flakes: Flake[] = [];
    let dust: Dust[] = [];
    let time = 0;
    let last = 0;
    let frame = 0;
    let visible = true;
    let disposed = false;
    let playAt = -1;
    let landAt = -1;
    let landPower = 1;
    let landed = false;
    let tipAt = -1;
    let tossAt = -1;
    let glintAt = -1;
    let phi = 0;
    let phiV = 0;

    const ready = () => logoReady && hatReady;

    const seedFlakes = () => {
      const scale = clamp(H / 900, 0.62, 1.35);
      const count = Math.round(clamp((W * H) / 7600, 40, 260) * live.current.snow);
      flakes = [];
      for (let i = 0; i < count; i += 1) {
        const pick = hash(i * 3.17 + 1);
        const z = pick < 0.44 ? 0 : pick < 0.82 ? 1 : 2;
        const a = hash(i * 5.3 + 2);
        const b = hash(i * 7.9 + 3);
        flakes.push({
          x: hash(i * 11.1 + 4) * W,
          y: hash(i * 13.7 + 5) * H,
          z,
          r: (z === 0 ? 0.8 + a * 0.9 : z === 1 ? 1.5 + a * 1.4 : 4 + a * 4.6) * scale,
          vy: (z === 0 ? 17 + b * 13 : z === 1 ? 40 + b * 30 : 92 + b * 56) * scale,
          sway: (z === 2 ? 16 : 9) + a * 12,
          phase: b * TAU,
          rate: 0.45 + a * 0.8,
          alpha: z === 0 ? 0.26 + b * 0.3 : z === 1 ? 0.64 + b * 0.34 : 0.1 + b * 0.16,
        });
      }
    };

    const buildDrift = (bottom: Float32Array, cols: number) => {
      drift = null;
      if (!live.current.ground || groundLayer) return;
      let a = -1;
      let b = -1;
      const rows = Math.round(lh);
      for (let i = 0; i < cols; i += 1) {
        if ((bottom[i] ?? -1) >= rows - Math.max(3, rows * 0.03)) {
          if (a < 0) a = i;
          b = i;
        }
      }
      if (a < 0) {
        a = 0;
        b = cols - 1;
      }
      const reach = lw * 0.3;
      driftW = b - a + reach * 2;
      driftH = lh * 0.26;
      driftX = lx + a - reach;
      const foot = lh * 0.1;
      driftY = ly + lh - foot;
      const sprite = document.createElement("canvas");
      sprite.width = Math.max(2, Math.round(driftW * dpr));
      sprite.height = Math.max(2, Math.round(driftH * dpr));
      const g = sprite.getContext("2d");
      if (!g) return;
      g.scale(dpr, dpr);
      const rise = (t: number) => lh * 0.062 * Math.sin(Math.PI * t) ** 0.85 * (0.72 + 0.16 * Math.sin(t * 8.3 + 0.7) + 0.12 * Math.sin(t * 19.1 + 2.4));
      const trace = () => {
        g.beginPath();
        g.moveTo(0, foot + lh * 0.02);
        for (let k = 0; k <= 80; k += 1) {
          const t = k / 80;
          g.lineTo(driftW * t, foot + lh * 0.014 - rise(t));
        }
        g.lineTo(driftW, foot + lh * 0.02);
      };
      trace();
      g.lineTo(driftW, driftH);
      g.lineTo(0, driftH);
      g.closePath();
      const body = g.createLinearGradient(0, foot - lh * 0.06, 0, driftH);
      body.addColorStop(0, live.current.groundLight);
      body.addColorStop(0.42, live.current.groundShade);
      body.addColorStop(1, live.current.groundShade);
      g.fillStyle = body;
      g.fill();
      trace();
      g.strokeStyle = "rgb(255 255 255 / .2)";
      g.lineWidth = Math.max(1, 1.2 * u);
      g.shadowColor = "rgb(255 255 255 / .35)";
      g.shadowBlur = 4 * u;
      g.stroke();
      g.shadowBlur = 0;
      g.globalCompositeOperation = "destination-in";
      const down = g.createLinearGradient(0, foot - lh * 0.06, 0, driftH);
      down.addColorStop(0, "rgb(0 0 0 / .94)");
      down.addColorStop(0.3, "rgb(0 0 0 / .8)");
      down.addColorStop(0.62, "rgb(0 0 0 / .34)");
      down.addColorStop(1, "rgb(0 0 0 / 0)");
      g.fillStyle = down;
      g.fillRect(0, 0, driftW, driftH);
      const across = g.createLinearGradient(0, 0, driftW, 0);
      across.addColorStop(0, "rgb(0 0 0 / 0)");
      across.addColorStop(0.22, "rgb(0 0 0 / 1)");
      across.addColorStop(0.78, "rgb(0 0 0 / 1)");
      across.addColorStop(1, "rgb(0 0 0 / 0)");
      g.fillStyle = across;
      g.fillRect(0, 0, driftW, driftH);
      drift = sprite;
    };

    const layout = () => {
      const rect = root.getBoundingClientRect();
      W = Math.max(1, rect.width);
      H = Math.max(1, rect.height);
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      seedFlakes();
      if (!ready()) return;
      const options = live.current;
      const ratio = image.naturalWidth / Math.max(1, image.naturalHeight);
      lh = Math.max(24, Math.min(H * options.logoSize, (W * 0.56) / ratio));
      lw = lh * ratio;
      lx = Math.round(W * options.logoX - lw / 2);
      ly = Math.round(H * options.logoBase - lh);
      u = lh / 320;
      const cols = Math.max(8, Math.round(lw));
      const rows = Math.max(8, Math.round(lh));
      const edges = scanEdges(image, cols, rows);
      let ledgeA = 0;
      let ledgeB = cols - 1;
      let ledgeY = 0;
      if (edges) {
        let best = Infinity;
        for (let i = 0; i < cols; i += 1) {
          const y = edges.top[i] ?? -1;
          if (y >= 0 && y < best) best = y;
        }
        let start = -1;
        let width = 0;
        for (let i = 0; i <= cols; i += 1) {
          const y = i < cols ? (edges.top[i] ?? -1) : -1;
          const on = y >= 0 && y - best <= rows * 0.035;
          if (on && start < 0) start = i;
          if (!on && start >= 0) {
            if (i - start > width) {
              width = i - start;
              ledgeA = start;
              ledgeB = i - 1;
            }
            start = -1;
          }
        }
        ledgeY = best === Infinity ? 0 : best;
      }
      const span = (ledgeB - ledgeA + 1) / cols;
      hw = lw * (options.hatWidth ?? clamp(span * 1.25, 0.3, 0.92));
      hh = (hw * hatImage.naturalHeight) / Math.max(1, hatImage.naturalWidth);
      restX = lx + lw * (options.hatX ?? (ledgeA + ledgeB + 1) / 2 / cols);
      restY = ly + lh * (options.hatY ?? ledgeY / rows + options.depth + 0.006);
      buildDrift(edges ? edges.bottom : new Float32Array(cols).fill(rows), cols);
      const hit = hitRef.current;
      if (hit) {
        hit.style.left = `${Math.min(lx, restX - hw * options.anchorX)}px`;
        hit.style.top = `${restY - hh}px`;
        hit.style.width = `${Math.max(lx + lw, restX + hw * (1 - options.anchorX)) - Math.min(lx, restX - hw * options.anchorX)}px`;
        hit.style.height = `${ly + lh - restY + hh}px`;
      }
    };

    const puff = (x: number, y: number, vx: number, vy: number, size: number, life: number) => {
      if (dust.length > 500) return;
      dust.push({ x, y, vx, vy, r: size, life, age: 0, alpha: 0.5 + Math.random() * 0.45 });
    };

    const impact = (power: number) => {
      landAt = time;
      landPower = power;
      phiV += 3.1 * power;
      const half = hw * live.current.anchorX;
      const count = Math.round(54 * power);
      for (let i = 0; i < count; i += 1) {
        const side = i % 2 ? 1 : -1;
        const along = 0.25 + Math.random() * 0.8;
        puff(restX + side * half * along, restY - Math.random() * 6 * u, side * (22 + Math.random() * 104) * u * power, -(10 + Math.random() * 78) * u * power, (0.32 + Math.random() * 0.62) * u, 0.7 + Math.random() * 1);
      }
      if (!landed) {
        landed = true;
        live.current.onLand?.();
      }
    };

    const replay = () => {
      playAt = time + 0.02;
      landAt = -1;
      landed = false;
      tipAt = -1;
      tossAt = -1;
      glintAt = playAt + 0.22;
      phi = 0;
      phiV = 0;
    };

    const tip = () => {
      if (landAt < 0 || tossAt >= 0 || time - landAt < 0.5) return;
      tipAt = time;
      phiV -= 2.6;
    };

    const toss = () => {
      if (landAt < 0 || tossAt >= 0 || time - landAt < 0.35) return;
      tossAt = time;
      tipAt = -1;
      phiV -= 1.6;
    };

    const api: SantaHatLogoApi = { replay, tip, toss };
    engine.current = api;
    if (apiRef) apiRef.current = api;

    const settle = () => {
      const s = time - landAt;
      if (landAt < 0 || s < 0) return { y: 0, rot: 0, sx: 1, sy: 1, dip: 0 };
      const k = landPower;
      const squash = Math.exp(-10 * s) * Math.cos(24 * s) * k;
      return {
        y: -4.5 * u * k * Math.exp(-7.5 * s) * Math.abs(Math.sin(13 * s)),
        rot: 0.085 * k * Math.exp(-4.4 * s) * Math.sin(12.5 * s + 0.5),
        sx: 1 + 0.055 * squash,
        sy: 1 - 0.1 * squash,
        dip: 4.2 * u * k * Math.exp(-9 * s) * Math.sin(19 * s),
      };
    };

    const pose = () => {
      const options = live.current;
      const rest = (options.hatRotate * Math.PI) / 180;
      if (reduce) return { show: true, x: restX, y: restY, rot: rest, sx: 1, sy: 1, dip: 0, air: 0 };
      if (playAt < 0) return { show: false, x: restX, y: restY, rot: rest, sx: 1, sy: 1, dip: 0, air: 1 };
      const t = time - (playAt + DROP);
      const fromY = -(restY + hh * 1.15);
      if (t < 0) return { show: false, x: restX, y: restY, rot: rest, sx: 1, sy: 1, dip: 0, air: 1 };
      if (t < FALL) {
        const p = t / FALL;
        const fall = 1 - p ** 1.85;
        return { show: true, x: restX - 10 * u * fall, y: restY + fromY * fall, rot: rest - 0.24 * fall, sx: 1 - 0.03 * (1 - fall), sy: 1 + 0.05 * (1 - fall), dip: 0, air: fall };
      }
      const s = settle();
      let x = restX;
      let y = restY + s.y;
      let rot = rest + s.rot;
      let air = 0;
      if (tipAt >= 0) {
        const q = time - tipAt;
        if (q > 1.7) tipAt = -1;
        else {
          rot += -0.23 * Math.exp(-3 * q) * Math.sin(6.6 * q);
          y += -5 * u * Math.exp(-3.2 * q) * Math.sin(Math.min(Math.PI, 6.6 * q));
        }
      }
      if (tossAt >= 0) {
        const p = (time - tossAt) / TOSS;
        if (p >= 1) {
          tossAt = -1;
          impact(0.62);
        } else {
          const arc = 4 * p * (1 - p);
          const turn = p * p * (3 - 2 * p);
          y = restY - hh * 0.46 * arc;
          x = restX + 10 * u * arc;
          rot = rest - TAU * turn;
          air = arc;
        }
      }
      return { show: true, x, y, rot, sx: s.sx, sy: s.sy, dip: s.dip, air };
    };

    const step = (dt: number) => {
      const options = live.current;
      if (playAt >= 0 && landAt < 0 && time - (playAt + DROP) >= FALL) impact(1);
      const falling = playAt >= 0 && landAt < 0 && time - (playAt + DROP) >= 0;
      const stiff = 10.5;
      const target = falling ? -0.24 : tossAt >= 0 ? -0.2 : 0;
      const idle = landAt >= 0 && tossAt < 0 ? 2.1 * Math.sin(time * 1.6) + 1.1 * Math.sin(time * 2.9 + 1) : 0;
      phiV += (-stiff * stiff * (phi - target) - 2 * 0.15 * stiff * phiV + idle) * dt;
      phi += phiV * dt;
      if (phi > 0.085) {
        phi = 0.085;
        phiV = -Math.abs(phiV) * 0.38;
      }
      if (phi < -0.5) {
        phi = -0.5;
        phiV = Math.abs(phiV) * 0.3;
      }
      for (const flake of flakes) {
        flake.phase += flake.rate * dt;
        flake.y += flake.vy * dt;
        flake.x += (options.wind * (0.5 + flake.z * 0.45) + Math.sin(flake.phase) * flake.sway * 0.55) * dt;
        if (flake.y > H + 14) {
          flake.y = -12 - Math.random() * 20;
          flake.x = Math.random() * W;
        }
        if (flake.x > W + 14) flake.x -= W + 28;
        if (flake.x < -14) flake.x += W + 28;
      }
      for (let i = dust.length - 1; i >= 0; i -= 1) {
        const p = dust[i];
        if (!p) continue;
        p.age += dt;
        p.vy += 300 * u * dt;
        p.vx *= 1 - 1.8 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.age > p.life) dust.splice(i, 1);
      }
    };

    const drawFlakes = (z: number) => {
      for (const flake of flakes) {
        if (flake.z !== z) continue;
        ctx.globalAlpha = flake.alpha;
        const size = flake.r * (z === 2 ? 1.6 : 1.3);
        ctx.drawImage(z === 2 ? haze : dot, flake.x - size, flake.y - size, size * 2, size * 2);
      }
      ctx.globalAlpha = 1;
    };

    const drawHat = (state: ReturnType<typeof pose>, part: HTMLCanvasElement, swing: number) => {
      const options = live.current;
      const px = hw * options.anchorX;
      const py = hh * options.anchorY;
      ctx.save();
      ctx.translate(state.x, state.y + state.dip);
      ctx.rotate(state.rot);
      ctx.scale(state.sx, state.sy);
      if (swing !== 0 && parts) {
        const qx = hw * parts.pivotX - px;
        const qy = hh * parts.pivotY - py;
        ctx.translate(qx, qy);
        ctx.rotate(swing);
        ctx.translate(-qx, -qy);
      }
      ctx.drawImage(part, -px, -py, hw, hh);
      ctx.restore();
    };

    const draw = () => {
      const options = live.current;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, W, H);
      if (!ready() || !parts) {
        drawFlakes(0);
        drawFlakes(1);
        drawFlakes(2);
        return;
      }
      const state = pose();
      const since = reduce ? 9 : playAt < 0 ? -1 : time - playAt;
      const appear = since < 0 ? 0 : clamp(since / 0.55, 0, 1);
      const grow = since < 0 ? 0 : 1 - (1 - clamp(since / 1.05, 0, 1)) ** 4;
      const scale = 0.93 + 0.07 * grow;
      const rise = (1 - grow) * 12 * u;
      const cx = lx + lw / 2;
      const foot = ly + lh;
      if (appear > 0) {
        ctx.save();
        ctx.translate(cx, foot + state.dip + rise);
        ctx.scale(scale, scale);
        ctx.translate(-cx, -foot);
        ctx.globalAlpha = appear;
        ctx.drawImage(image, lx, ly, lw, lh);
        ctx.globalAlpha = 1;
        ctx.restore();
        ctx.globalCompositeOperation = "source-atop";
        if (state.show) {
          const near = 1 - clamp(state.air, 0, 1);
          ctx.save();
          ctx.shadowColor = `rgb(0 6 64 / ${(0.22 + 0.5 * near).toFixed(3)})`;
          ctx.shadowBlur = (9 + 16 * (1 - near)) * u * dpr;
          ctx.shadowOffsetX = 20000;
          ctx.shadowOffsetY = (6 + 18 * (1 - near)) * u * dpr;
          ctx.translate(-20000 / dpr, 0);
          drawHat({ ...state, y: restY + (state.y - restY) * 0.25 }, parts.body, 0);
          ctx.restore();
        }
        if (options.glint && !reduce && glintAt >= 0) {
          const t = (time - glintAt) / 1.2;
          if (t >= 0 && t <= 1) {
            const p = -0.35 + 1.7 * (t * t * (3 - 2 * t));
            const gx = lx + lw * p;
            const gy = ly + lh * 0.5;
            const band = lw * 0.2;
            const sweep = ctx.createLinearGradient(gx - band * 0.86, gy - band * 0.5, gx + band * 0.86, gy + band * 0.5);
            sweep.addColorStop(0, "rgb(255 255 255 / 0)");
            sweep.addColorStop(0.5, "rgb(255 255 255 / .3)");
            sweep.addColorStop(1, "rgb(255 255 255 / 0)");
            ctx.fillStyle = sweep;
            ctx.fillRect(lx - 4, ly - 4, lw + 8, lh + 8);
          } else if (t > 1) {
            glintAt = time + 5.2;
          }
        }
        ctx.globalCompositeOperation = "destination-over";
        if (groundLayer && groundReady) {
          const box = options.groundBox ?? [-0.5, 0.66, 2, 0.64];
          ctx.globalAlpha = appear;
          ctx.drawImage(groundLayer, lx + lw * (box[0] ?? 0), ly + lh * (box[1] ?? 0), lw * (box[2] ?? 1), lh * (box[3] ?? 1));
          ctx.globalAlpha = 1;
        } else if (options.ground && !groundLayer) {
          const gx = driftX + driftW / 2;
          ctx.save();
          ctx.translate(gx, foot - lh * 0.01);
          ctx.scale(1, 0.17);
          const shadow = ctx.createRadialGradient(0, 0, 0, 0, 0, driftW * 0.5);
          shadow.addColorStop(0, `rgb(2 8 36 / ${(0.6 * appear).toFixed(3)})`);
          shadow.addColorStop(0.6, `rgb(2 8 36 / ${(0.22 * appear).toFixed(3)})`);
          shadow.addColorStop(1, "rgb(2 8 36 / 0)");
          ctx.fillStyle = shadow;
          ctx.beginPath();
          ctx.arc(0, 0, driftW * 0.5, 0, TAU);
          ctx.fill();
          ctx.restore();
        }
      }
      ctx.globalCompositeOperation = "destination-over";
      drawFlakes(0);
      ctx.globalCompositeOperation = "source-over";
      if (options.ground && drift && appear > 0) {
        ctx.globalAlpha = appear;
        ctx.drawImage(drift, driftX, driftY, driftW, driftH);
        ctx.globalAlpha = 1;
      }
      if (state.show) {
        drawHat(state, parts.body, 0);
        if (parts.tail) drawHat(state, parts.tail, reduce ? 0 : phi);
      }
      drawFlakes(1);
      for (const p of dust) {
        const fade = clamp(1 - p.age / p.life, 0, 1);
        ctx.globalAlpha = p.alpha * fade ** 0.8;
        const size = p.r * 2.6;
        ctx.drawImage(dot, p.x - size, p.y - size, size * 2, size * 2);
      }
      ctx.globalAlpha = 1;
      drawFlakes(2);
    };

    const tick = (now: number) => {
      frame = 0;
      if (disposed) return;
      const dt = clamp((now - last) / 1000, 0, 0.05) * live.current.speed;
      last = now;
      time += dt;
      step(dt);
      draw();
      if (visible) frame = requestAnimationFrame(tick);
    };

    const start = () => {
      if (reduce) {
        draw();
        return;
      }
      if (!frame && visible) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    };

    const begin = () => {
      if (!ready()) return;
      parts = splitHat(hatImage, tailShape);
      layout();
      if (autoPlay && playAt < 0) {
        playAt = time + delay;
        glintAt = playAt + 0.22;
      }
      start();
    };

    relayout.current = () => {
      layout();
      start();
    };
    const resize = new ResizeObserver(() => {
      layout();
      start();
    });
    resize.observe(root);
    const watch = new IntersectionObserver((entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
      if (visible) start();
    });
    watch.observe(root);
    const onVisibility = () => {
      visible = document.visibilityState !== "hidden";
      if (visible) start();
    };
    document.addEventListener("visibilitychange", onVisibility);
    image.onload = () => {
      logoReady = true;
      begin();
    };
    image.onerror = () => {
      if (image.crossOrigin !== null) {
        image.removeAttribute("crossorigin");
        image.src = src;
      }
    };
    hatImage.onload = () => {
      hatReady = true;
      begin();
    };
    if (groundLayer) {
      groundLayer.onload = () => {
        groundReady = true;
        start();
      };
      groundLayer.src = groundSrc ?? "";
    }
    image.crossOrigin = "anonymous";
    image.src = src;
    hatImage.src = hat;
    layout();
    start();

    return () => {
      disposed = true;
      if (frame) cancelAnimationFrame(frame);
      resize.disconnect();
      watch.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      image.onload = null;
      image.onerror = null;
      hatImage.onload = null;
      if (groundLayer) groundLayer.onload = null;
      relayout.current = null;
      engine.current = null;
      if (apiRef && apiRef.current === api) apiRef.current = null;
    };
  }, [src, hat, groundSrc, tailKey, autoPlay, delay, apiRef]);

  const setRoot = (node: HTMLDivElement | null) => {
    rootRef.current = node;
    if (typeof ref === "function") ref(node);
    else if (ref) ref.current = node;
  };

  return (
    <div ref={setRoot} className={["shl-root", className].filter(Boolean).join(" ")} {...rest}>
      <style>{STYLE}</style>
      <canvas ref={canvasRef} className="shl-canvas" role="img" aria-label={alt} />
      {interactive ? <button ref={hitRef} type="button" className="shl-hit" aria-label={actionLabel} onPointerEnter={(event) => (event.pointerType === "mouse" ? engine.current?.tip() : undefined)} onClick={() => engine.current?.toss()} /> : null}
    </div>
  );
}

export default SantaHatLogo;


demo.tsx
"use client";

import * as React from "react";
import { SantaHatLogo } from "@/components/ui/santa-hat-logo";
import type { SantaHatLogoApi } from "@/components/ui/santa-hat-logo";

const LOGO = "https://cdn.21st.dev/assets/mirror/5d/5d56e6ef11866c532651686eb66c7a085d0999e85d67c092d9dac58f264eca16.webp";
const HAT = "https://cdn.21st.dev/assets/mirror/5c/5ca3c9addebe72203291ee8af7d1493bbc80fe2202c9aed03a760771c71381c9.webp";
const SCENE = "https://cdn.21st.dev/assets/mirror/da/daaf1487edb2c385da5d15488af8ff1d124cffc435750754dd41164505a49d25.webp";
const GROUND = "https://cdn.21st.dev/assets/mirror/81/81d985b1eeece9b38c55aa0b7b448f61d657435459ae349d18eef094bf8b1216.webp";
const GROUND_BOX = [-0.5, 0.66, 2.55063, 0.64];
const HAT_ANCHOR = [0.45, 0.5];
const SERIF_FONT = "data:font/woff2;base64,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";
const SCENE_RATIO = 3072 / 1786;
const SCENE_FOCUS = 0.7;
const SNOW_LINE = 0.776;
const HAT_REACH = 1.45;
const TOP_FACE = 0.0318;
const LIGHTS = [
  [6.4, 7.6, 2.6, 0, 3.4, 0],
  [10.1, 17.9, 2.2, 0, 4.2, 1.1],
  [8.5, 25.8, 2.8, 0, 3.8, 0.4],
  [3.9, 29.3, 2, 1, 4.6, 2.2],
  [10.1, 35.5, 2.4, 0, 3.6, 0.8],
  [12.1, 41.7, 2.2, 0, 4.4, 1.7],
  [3.7, 48.7, 2.4, 0, 4, 0.2],
  [15.6, 50.5, 2, 0, 3.2, 2.6],
  [17.6, 2.2, 2.2, 0, 3.9, 1.4],
  [51, 1.1, 2.2, 0, 4.3, 0.6],
];
const HAT_TAIL = [
  [0.765, 0.615],
  [0.96, 0.54],
  [1.03, 0.54],
  [1.03, 1.03],
  [0.69, 1.03],
  [0.69, 0.77],
  [0.765, 0.72],
];

const DEMO_STYLE = `
@font-face{font-family:"SHD Serif";font-style:italic;font-weight:500;font-display:block;src:url(${SERIF_FONT}) format("woff2")}
.shd-demo{color:oklch(0.97 0.014 80)}
.shd-stage{position:relative;isolation:isolate;width:100%;height:min(100svh,1200px);min-height:520px;overflow:clip;background-color:oklch(0.17 0.03 50)}
.shd-bg{position:absolute;inset:0;width:100%;height:100%;max-width:none;object-fit:cover;object-position:50% 70%;user-select:none;pointer-events:none}
.shd-veil{position:absolute;inset:0;pointer-events:none;background:radial-gradient(64% 50% at 50% 58%,rgb(14 7 3 / 0),rgb(14 7 3 / .4) 100%),linear-gradient(180deg,rgb(14 7 3 / .66),rgb(14 7 3 / 0) 32%)}
.shd-logo{position:absolute;inset:0}
@keyframes shd-rise{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
@keyframes shd-twinkle{0%,100%{opacity:.16}50%{opacity:.9}}
.shd-copy>*{animation:shd-rise 1.1s cubic-bezier(.16,1,.3,1) both}
.shd-copy>*:nth-child(2){animation-delay:.12s}
.shd-copy>*:nth-child(3){animation-delay:.26s}
.shd-lights{position:absolute;pointer-events:none}
.shd-lights i{position:absolute;width:var(--s);height:var(--s);margin:calc(var(--s) * -.5);border-radius:50%;background:radial-gradient(closest-side,var(--c),transparent);animation:shd-twinkle var(--t) ease-in-out var(--d) infinite;mix-blend-mode:screen}
.shd-copy{position:absolute;left:0;right:0;top:clamp(18px,6.4%,64px);display:flex;flex-direction:column;align-items:center;gap:.5em;padding:0 20px;text-align:center;pointer-events:none}
.shd-eyebrow{font-size:clamp(10px,.84vw,12.5px);letter-spacing:.32em;text-transform:uppercase;font-weight:600;color:oklch(0.86 0.1 84)}
.shd-title{margin:0;font-family:"SHD Serif","Playfair Display",Georgia,"Times New Roman",serif;font-style:italic;font-weight:500;font-size:clamp(34px,min(6.2vw,9.6vh),84px);line-height:1;letter-spacing:-.012em;text-shadow:0 2px 26px rgb(14 6 2 / .7)}
.shd-text{margin:.2em 0 0;max-width:30em;font-size:clamp(12.5px,1.06vw,15.5px);line-height:1.5;color:oklch(0.94 0.02 80 / .8);text-shadow:0 1px 12px rgb(14 6 2 / .7)}
.shd-foot{position:absolute;left:0;right:0;bottom:clamp(14px,4.2%,38px);display:flex;justify-content:center;gap:10px;pointer-events:none}
.shd-button{pointer-events:auto;display:inline-flex;align-items:center;gap:.55em;height:2.75em;padding:0 1.35em;border:1px solid rgb(255 255 255 / .2);border-radius:999px;font:inherit;font-size:clamp(12px,1vw,14px);font-weight:600;letter-spacing:.01em;color:oklch(0.98 0.01 80);background:rgb(26 13 7 / .64);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);box-shadow:0 10px 30px rgb(14 6 2 / .45);cursor:pointer;transition:transform .5s cubic-bezier(.2,.8,.2,1),background-color .3s ease}
.shd-button:hover{background:rgb(44 22 11 / .78);transform:translateY(-1px)}
.shd-button:active{transform:translateY(0) scale(.98)}
.shd-button:focus-visible{outline:2px solid rgb(255 255 255 / .9);outline-offset:3px}
.shd-button svg{width:1.05em;height:1.05em}
@media (max-height:600px){.shd-text{display:none}}
@media (prefers-reduced-motion:reduce){.shd-button{transition:none}.shd-copy>*,.shd-lights i{animation:none}}
`;

export default function Demo({ autoplay = true }: { autoplay?: boolean }) {
  const stageRef = React.useRef(null as HTMLDivElement | null);
  const api = React.useRef(null as SantaHatLogoApi | null);
  const timers = React.useRef([] as number[]);
  const auto = React.useRef(autoplay);
  const [box, setBox] = React.useState({ base: 0.78, size: 0.34, left: 0, top: 0, width: 0, height: 0 });
  const [round, setRound] = React.useState(0);

  React.useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const measure = () => {
      const w = stage.clientWidth;
      const h = Math.max(1, stage.clientHeight);
      const imageH = Math.max(h, w / SCENE_RATIO);
      const imageW = imageH * SCENE_RATIO;
      const top = (h - imageH) * SCENE_FOCUS;
      const line = (top + imageH * SNOW_LINE) / h;
      const base = Math.min(0.86, Math.max(0.7, line));
      setBox({ base, size: Math.min(0.38, (base - 0.275) / HAT_REACH), left: (w - imageW) / 2, top, width: imageW, height: imageH });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  const clear = () => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  };

  React.useEffect(() => clear, []);

  const stop = () => {
    auto.current = false;
    clear();
  };

  const schedule = () => {
    clear();
    if (!auto.current) return;
    timers.current = [
      window.setTimeout(() => api.current?.tip(), 2300),
      window.setTimeout(() => api.current?.toss(), 4100),
      window.setTimeout(() => api.current?.replay(), 7600),
    ];
  };

  return (
    <div className="shd-demo w-full">
      <style>{DEMO_STYLE}</style>
      <div ref={stageRef} className="shd-stage" onPointerDown={stop} onKeyDown={stop}>
        <img className="shd-bg" src={SCENE} alt="" draggable={false} />
        <div className="shd-veil" aria-hidden="true" />
        <div className="shd-lights" aria-hidden="true" style={{ left: box.left, top: box.top, width: box.width, height: box.height }}>
          {LIGHTS.map((light, index) => (
            <i key={index} style={{ left: `${light[0]}%`, top: `${light[1]}%`, "--s": `clamp(14px,${light[2]}vw,${(light[2] ?? 2) * 16}px)`, "--c": light[3] ? "rgb(255 96 72 / .5)" : "rgb(255 206 128 / .5)", "--t": `${light[4]}s`, "--d": `${light[5]}s` } as React.CSSProperties} />
          ))}
        </div>
        <SantaHatLogo
          className="shd-logo"
          src={LOGO}
          hat={HAT}
          alt="21st.dev logo wearing a Santa hat"
          depth={TOP_FACE}
          hatTail={HAT_TAIL}
          hatAnchor={HAT_ANCHOR}
          hatWidth={1.0101}
          hatX={0.809}
          hatY={0.0763}
          hatRotate={0}
          groundSrc={GROUND}
          groundBox={GROUND_BOX}
          logoSize={box.size}
          logoBase={box.base}
          apiRef={api}
          onLand={schedule}
        />
        <div className="shd-copy" key={round}>
          <div className="shd-eyebrow">A holiday hat for 21st.dev</div>
          <h2 className="shd-title">Happy Holidays</h2>
          <p className="shd-text">Drop a Santa hat on any logo. Hover to tip it, click to toss it.</p>
        </div>
        <div className="shd-foot">
          <button
            type="button"
            className="shd-button"
            onClick={() => {
              setRound((n) => n + 1);
              api.current?.replay();
            }}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M3 12a9 9 0 1 0 3-6.7M3 4v5h5" />
            </svg>
            Replay
          </button>
        </div>
      </div>
    </div>
  );
}

```

Implementation Guidelines
 1. Analyze the component structure and identify all required dependencies
 2. Review the component's argumens and state
 3. Identify any required context providers or hooks and install them
 4. Questions to Ask
 - What data/props will be passed to this component?
 - Are there any specific state management requirements?
 - Are there any required assets (images, icons, etc.)?
 - What is the expected responsive behavior?
 - What is the best place to use this component in the app?

Steps to integrate
 0. Copy paste all the code above in the correct directories
 1. Install external dependencies
 2. Fill image assets with Unsplash stock images you know exist
 3. Use lucide-react icons for svgs or logos if component requires them
