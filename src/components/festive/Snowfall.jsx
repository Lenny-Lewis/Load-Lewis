import { useEffect, useRef } from "react";
import useInView from "../../hooks/useInView";

const FROST = [219, 234, 254]; // --frost, #dbeafe

const makeFlake = (width, height, anywhere) => ({
  x: Math.random() * width,
  y: anywhere ? Math.random() * height : -10,
  r: 0.6 + Math.random() * 1.8,
  speed: 12 + Math.random() * 26, // px per second
  drift: 6 + Math.random() * 14, // sideways sway, px
  phase: Math.random() * Math.PI * 2,
  alpha: 0.25 + Math.random() * 0.55,
});

/**
 * Slow frost-blue snow on a plain 2D canvas. It fills its positioned parent,
 * ignores the pointer, stops drawing when it is off screen or the tab is
 * hidden, and shows still flakes when the visitor prefers reduced motion.
 */
const Snowfall = ({ desktopCount = 60, mobileCount = 25, className = "" }) => {
  const canvasRef = useRef(null);
  const { elementRef, isInView } = useInView({ rootMargin: "100px" });

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!ctx) return undefined;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const count = window.matchMedia("(max-width: 767px)").matches ? mobileCount : desktopCount;
    let width = 0;
    let height = 0;
    let flakes = [];
    let rafId = 0;
    let last = 0;

    const draw = (time) => {
      ctx.clearRect(0, 0, width, height);
      for (const f of flakes) {
        const x = f.x + Math.sin(time / 1600 + f.phase) * f.drift;
        ctx.beginPath();
        ctx.arc(x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${FROST[0]},${FROST[1]},${FROST[2]},${f.alpha})`;
        ctx.fill();
      }
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      flakes = Array.from({ length: count }, () => makeFlake(width, height, true));
      draw(performance.now());
    };

    const tick = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      for (let i = 0; i < flakes.length; i += 1) {
        flakes[i].y += flakes[i].speed * dt;
        if (flakes[i].y > height + 10) flakes[i] = makeFlake(width, height, false);
      }
      draw(now);
      rafId = requestAnimationFrame(tick);
    };

    const start = () => {
      if (reduceMotion || rafId || !isInView || document.hidden) return;
      last = performance.now();
      rafId = requestAnimationFrame(tick);
    };
    const stop = () => {
      cancelAnimationFrame(rafId);
      rafId = 0;
    };
    const onVisibility = () => (document.hidden ? stop() : start());

    resize();
    start();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      stop();
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [isInView, desktopCount, mobileCount]);

  return (
    <div ref={elementRef} aria-hidden="true" className={`pointer-events-none absolute inset-0 ${className}`}>
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
};

export default Snowfall;
