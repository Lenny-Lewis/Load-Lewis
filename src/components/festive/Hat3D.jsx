import { Component, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import { Box3, Vector3 } from "three";

import useInView from "../../hooks/useInView";
import SantaHat from "./SantaHat";

const HAT_URL = "/santa/hat.glb";

const prefersReducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

// The hat, scaled to a width of 2 units, centred left to right, with its brim
// near the bottom of the view (so CSS can sit that edge on a letter), wobbling gently.
const BRIM_Y = -0.75;
const Hat = ({ onReady }) => {
  const group = useRef(null);
  const { scene } = useGLTF(HAT_URL);
  const reduceMotion = useMemo(prefersReducedMotion, []);

  // Measured in the model's own space; the cached model itself is never moved.
  const fit = useMemo(() => {
    scene.position.set(0, 0, 0);
    scene.rotation.set(0, 0, 0);
    scene.scale.set(1, 1, 1);
    scene.updateMatrixWorld(true);
    const box = new Box3().setFromObject(scene);
    const size = box.getSize(new Vector3());
    const center = box.getCenter(new Vector3());
    const scale = 2 / (Math.max(size.x, size.z) || 1);
    return { scale, position: [-center.x * scale, BRIM_Y - box.min.y * scale, -center.z * scale] };
  }, [scene]);

  useEffect(() => onReady?.(), [onReady]);

  useFrame(({ clock }) => {
    const g = group.current;
    if (!g || reduceMotion) return;
    const t = clock.elapsedTime;
    g.rotation.y = -0.5 + Math.sin(t * 0.7) * 0.35;
    g.rotation.z = Math.sin(t * 1.3) * 0.06;
  });

  return (
    <group ref={group} rotation={[0.25, -0.5, 0]}>
      <group scale={fit.scale} position={fit.position}>
        <primitive object={scene} />
      </group>
    </group>
  );
};

// If the 3D hat can't load, keep the drawn one.
class HatBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? <SantaHat /> : this.props.children;
  }
}

/**
 * A real 3D Christmas hat sitting on a letter. The drawn SVG hat shows until
 * the 3D one is ready (and stays if it fails). It only animates while on screen.
 */
const Hat3D = () => {
  const { elementRef, isInView } = useInView({ rootMargin: "100px" });
  const [ready, setReady] = useState(false);

  return (
    <HatBoundary>
      {!ready && <SantaHat />}
      <span
        ref={elementRef}
        className="festive-hat3d"
        style={{ opacity: ready ? 1 : 0 }}
        aria-hidden="true"
      >
        <Canvas
          frameloop={isInView ? "always" : "never"}
          dpr={[1, 2]}
          camera={{ position: [0, 0, 5], fov: 30 }}
          gl={{ alpha: true, antialias: true }}
          style={{ pointerEvents: "none" }}
        >
          <ambientLight intensity={0.8} />
          <directionalLight position={[-2, 4, 3]} intensity={2.4} />
          <directionalLight position={[3, 1, -2]} intensity={0.8} color="#fbbf24" />
          <Suspense fallback={null}>
            <Hat onReady={() => setReady(true)} />
          </Suspense>
        </Canvas>
      </span>
    </HatBoundary>
  );
};

export default Hat3D;
