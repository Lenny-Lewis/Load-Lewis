import { Component, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import { Box3, Matrix4, Vector3 } from "three";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";

import useInView from "../../hooks/useInView";
import { hwfFitSize } from "../ui/halftone-wordmark-footer";

/*
 * Christmas on the footer: the Xmas Treeman, the robot the hero had before
 * Santa, standing on the "e" of the giant halftone "lennox".
 * Desktop only. Its position comes from measuring the wordmark exactly as the
 * footer sets it (same font, fit and crop), so it stays on its letter at any
 * width, and its size fits the room between the links and the word.
 */

const TREEMAN = {
  url: "/santa/treeman.glb",
  // The platform it stands on in the original scene: rings, a copper prop and a shield.
  hide: [/interloper_rings/, /xenint_copper/, /platform_shield/],
  credit: {
    label: "Xmas Treeman by rendysix",
    modelUrl: "https://sketchfab.com/3d-models/titan-xmas-treeman-cdb0985f780144e2aebb83510f0e22e3",
  },
};
// The model's front points along +x (it faces screen-right as exported);
// this quarter turn brings it round to face the camera.
const TREEMAN_FACING = -Math.PI / 2;
const LICENSE_URL = "https://creativecommons.org/licenses/by/4.0/";

// How far the robot sinks onto the letter's top, in px, so they read as resting there.
const SINK = 3;
// Seen slightly from above.
const TILT = 0.12;

const prefersReducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

/**
 * Where the wordmark's letters fall, in px from the footer's top-left. Mirrors
 * the layout in halftone-wordmark-footer.tsx (fit to 102% of the width,
 * centred, baseline pushed down by `crop` of the cap height).
 */
function measureWordmark({ width, height, wordmark, fontFamily, fontWeight, crop }) {
  const canvas = document.createElement("canvas");
  const m = canvas.getContext("2d");
  if (!m) return null;
  m.font = `${fontWeight} 100px ${fontFamily}`;
  const fit = hwfFitSize(m.measureText(wordmark).width, width * 1.02);
  m.font = `${fontWeight} ${fit}px ${fontFamily}`;
  const word = m.measureText(wordmark);
  const cap = word.actualBoundingBoxAscent || fit * 0.72;
  const x0 = (width - word.width) / 2;
  const baseline = height + cap * crop;
  const advance = (text) => m.measureText(text).width;

  // Each letter's left and right edge (by advance).
  const letters = [...wordmark].map((_, i) => {
    const left = x0 + advance(wordmark.slice(0, i));
    const right = x0 + advance(wordmark.slice(0, i + 1));
    return { left, right, center: (left + right) / 2 };
  });
  return {
    letters,
    // The x-height line the lowercase letters share (taken from "n").
    xTop: baseline - m.measureText("n").actualBoundingBoxAscent,
  };
}

// px (from the top-left) to world units for the centred orthographic camera.
const toWorld = (size, x, y) => [x - size.width / 2, size.height / 2 - y];

/** The Xmas Treeman standing on a letter, swaying slightly as if breathing. */
function Treeman({ center, top, height, reduceMotion }) {
  const { scene } = useGLTF(TREEMAN.url);
  const model = useMemo(() => cloneSkinned(scene), [scene]);
  // Leave out the platform, and size by what is left: feet on y = 0, centred.
  const fit = useMemo(() => {
    model.traverse((object) => {
      if (!object.isMesh) return;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      if (materials.some((mat) => TREEMAN.hide.some((pattern) => pattern.test(mat?.name ?? "")))) {
        object.visible = false;
      }
    });
    model.position.set(0, 0, 0);
    model.rotation.set(0, 0, 0);
    model.scale.set(1, 1, 1);
    model.updateMatrixWorld(true);
    const toModel = new Matrix4().copy(model.matrixWorld).invert();
    const box = new Box3();
    const part = new Box3();
    model.traverse((object) => {
      if (!object.isMesh || !object.visible) return;
      part.makeEmpty().expandByObject(object);
      box.union(part.applyMatrix4(toModel));
    });
    const sizeV = box.getSize(new Vector3());
    const c = box.getCenter(new Vector3());
    const scale = height / (sizeV.y || 1);
    return { scale, position: [-c.x * scale, -box.min.y * scale, -c.z * scale] };
  }, [model, height]);
  const size = useThree((state) => state.size);
  const group = useRef(null);
  const [x, y] = toWorld(size, center, top + SINK);

  useFrame(({ clock }) => {
    const g = group.current;
    if (!g || reduceMotion) return;
    const t = clock.elapsedTime;
    g.rotation.y = TREEMAN_FACING + Math.sin(t * 0.5) * 0.06;
    g.rotation.z = Math.sin(t * 0.9) * 0.012;
  });

  return (
    <group position={[x, y, 0]} rotation={[TILT, 0, 0]}>
      <group ref={group} rotation={[0, TREEMAN_FACING, 0]}>
        <group scale={fit.scale} position={fit.position}>
          <primitive object={model} />
        </group>
      </group>
    </group>
  );
}

// Losing the model only loses the robot, never the footer.
class PieceBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

const Piece = ({ children }) => (
  <PieceBoundary>
    <Suspense fallback={null}>{children}</Suspense>
  </PieceBoundary>
);

const FooterFestive = ({ wordmark, fontFamily, fontWeight, crop = 0.2 }) => {
  const root = useRef(null);
  const { elementRef, isInView } = useInView({ rootMargin: "200px" });
  const [layout, setLayout] = useState(null);
  const reduceMotion = useMemo(prefersReducedMotion, []);

  // Measure the footer and its wordmark (again on resize and once fonts load).
  useEffect(() => {
    const overlay = root.current;
    const footer = overlay?.parentElement?.querySelector(".hwf-root");
    if (!overlay || !footer) return undefined;
    let cancelled = false;
    const measure = () => {
      if (cancelled) return;
      const rect = footer.getBoundingClientRect();
      const top = footer.querySelector(".hwf-top");
      const topBottom = top ? top.getBoundingClientRect().bottom - rect.top : rect.height * 0.3;
      const word = measureWordmark({ width: rect.width, height: rect.height, wordmark, fontFamily, fontWeight, crop });
      if (word) setLayout({ width: rect.width, height: rect.height, topBottom, ...word });
    };
    measure();
    document.fonts?.load(`${fontWeight} 100px ${fontFamily}`).then(measure, () => {});
    const observer = new ResizeObserver(measure);
    observer.observe(footer);
    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, [wordmark, fontFamily, fontWeight, crop]);

  // The room between the links and the word's x-height, less a margin.
  const room = layout ? Math.max(40, layout.xTop - layout.topBottom - 16) : 0;
  const letters = layout?.letters ?? [];

  return (
    <div
      ref={(el) => {
        root.current = el;
        elementRef.current = el;
      }}
      className="pointer-events-none absolute inset-0 z-[2]"
    >
      {layout && letters.length >= 2 && (
        <>
          <Canvas
            className="absolute inset-0"
            style={{ position: "absolute", pointerEvents: "none" }}
            aria-hidden="true"
            orthographic
            camera={{ position: [0, 0, 1000], near: 0.1, far: 4000, zoom: 1 }}
            gl={{ alpha: true, antialias: true }}
            dpr={[1, 2]}
            frameloop={isInView ? "always" : "never"}
          >
            <ambientLight intensity={0.9} />
            <directionalLight position={[-300, 600, 800]} intensity={2.2} />
            <directionalLight position={[400, 200, -300]} intensity={0.8} color="#fbbf24" />
            <Piece>
              <Treeman
                center={letters[1].center}
                top={layout.xTop}
                height={Math.min(room, (letters[1].right - letters[1].left) * 1.5)}
                reduceMotion={reduceMotion}
              />
            </Piece>
          </Canvas>
          <p
            className="pointer-events-auto absolute right-[clamp(20px,3.4vw,44px)] z-[3] text-[11px] text-white/35 [&_a:hover]:text-white/70 [&_a]:transition-colors"
            style={{ top: layout.topBottom + 8 }}
          >
            <a href={TREEMAN.credit.modelUrl} target="_blank" rel="noopener noreferrer">
              {TREEMAN.credit.label}
            </a>
            {" · "}
            <a href={LICENSE_URL} target="_blank" rel="noopener noreferrer">
              CC BY
            </a>
          </p>
        </>
      )}
    </div>
  );
};

export default FooterFestive;
