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
  /** Draw the logo image. Off, it only shapes where the hat lands (for a logo drawn elsewhere). */
  showLogo?: boolean;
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
  showLogo = true,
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
  const live = React.useRef({ logoSize, logoX, logoBase, depth, hatWidth, hatX, hatY, hatRotate, anchorX, anchorY, speed, snow, wind, interactive, ground, groundLight, groundShade, groundBox, glint, showLogo, onLand });
  live.current = { logoSize, logoX, logoBase, depth, hatWidth, hatX, hatY, hatRotate, anchorX, anchorY, speed, snow, wind, interactive, ground, groundLight, groundShade, groundBox, glint, showLogo, onLand };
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
        if (options.showLogo) ctx.drawImage(image, lx, ly, lw, lh);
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
