import { Component, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useAnimations, useGLTF } from "@react-three/drei";
import { Box3, LoopOnce, Matrix4, Vector3 } from "three";

import CanvasLoader from "../../Loader";

import { HERO_MODEL } from "./heroModel";

// Framing, like the robot's: the model is scaled to HERO_MODEL.fill of the
// frame's height with its feet at y = 0, and the camera is aimed so the top of
// the head sits just under the top of the frame. Any export fits without hand-tuning.
const CAMERA_DISTANCE = 6.8;
const FOV = 30;
const VIEW_HEIGHT = 2 * CAMERA_DISTANCE * Math.tan(((FOV / 2) * Math.PI) / 180);
const HEIGHT = VIEW_HEIGHT * (HERO_MODEL.fill ?? 1.25);
const TOP_MARGIN = 0.04; // gap above the head, as a share of the frame's height
// HERO_MODEL.raise lifts the model on screen, as a share of the frame's height.
// Where the camera looks (and sits, level) so the top of the model is `top`
// (a share of the frame's height) below the frame's top edge.
const lookY = (top) => HEIGHT + VIEW_HEIGHT * (top - (HERO_MODEL.raise ?? 0)) - VIEW_HEIGHT / 2;
const LOOK_AT = [0, lookY(TOP_MARGIN), 0];
// The same for lining up with the headline, allowing for perspective: a highest
// point behind the model's middle is drawn a little nearer the frame's centre.
const CROWN_SCALE = 1 - (HEIGHT * (HERO_MODEL.crown ?? 0)) / CAMERA_DISTANCE;
const levelLookY = (top) => HEIGHT - VIEW_HEIGHT * (0.5 - top) * CROWN_SCALE;
// On wide screens the headline starts level with, or just above, the frame. The
// canvas reaches this many px above the frame there, so the hat is never cut off.
const OVERHANG = 48;
// From the line box's top to the top of the "S" in "Shaping", in em.
const CAP_TOP = 0.27;

/**
 * The top of the hero's first headline line ("Shaping …") as a share of this
 * frame's height, so the model's head lines up with it (negative when the
 * headline starts above the frame, as far as the canvas reaches). Null when the
 * headline is not beside the frame (stacked layouts), to keep the default.
 */
function headlineTopShare(frame) {
  const line = document.querySelector("#hero .hero-text h1");
  if (!frame || !line) return null;
  const box = frame.getBoundingClientRect();
  const text = line.getBoundingClientRect();
  if (!box.height || text.right > box.left + 1) return null;
  // The cap height starts a little below the line box's top.
  const style = getComputedStyle(line);
  const fontSize = parseFloat(style.fontSize) || 0;
  // Ignore the headline's own entrance slide (a translate while it animates in).
  const slide = style.transform && style.transform !== "none" ? new DOMMatrixReadOnly(style.transform).m42 : 0;
  const share = (text.top - slide + fontSize * CAP_TOP - box.top) / box.height;
  return share * box.height > -OVERHANG && share < 0.6 ? share : null;
}

/**
 * Keeps the camera aimed so the model's top sits at `top` of the frame. The
 * canvas may reach `overhang` px above the frame: the view is extended upwards
 * by that much, so the model keeps its size and place.
 */
function CameraAim({ top, overhang }) {
  const camera = useThree((state) => state.camera);
  const invalidate = useThree((state) => state.invalidate);
  const { width, height } = useThree((state) => state.size);
  useEffect(() => {
    const y = top === null ? lookY(TOP_MARGIN) : levelLookY(top);
    camera.position.y = y;
    camera.lookAt(0, y, 0);
    const frameHeight = height - overhang;
    if (width > 0 && frameHeight > 0) {
      camera.manual = true; // the projection is set here, not by react-three-fiber
      camera.aspect = width / frameHeight;
      if (overhang) camera.setViewOffset(width, frameHeight, 0, -overhang, width, height);
      else camera.clearViewOffset();
    }
    invalidate();
  }, [camera, invalidate, top, overhang, width, height]);
  return null;
}
const TURN = 0.45; // how far (radians) the model turns towards the mouse at the screen's edge
// On arrival the model faces the visitor; turning to follow the mouse fades in
// after FOLLOW_DELAY seconds, over FOLLOW_FADE seconds.
const FOLLOW_DELAY = 1.5;
const FOLLOW_FADE = 1.5;
const DRAG_SPEED = 1.6; // radians turned when dragging across the whole frame

const prefersReducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

const announceReady = () => {
  window.__HERO_3D_READY__ = true;
  window.dispatchEvent(new CustomEvent("hero-3d-ready"));
};

// Mouse position across the window, from -1 (left) to 1 (right).
const pointer = { x: 0 };

// Drag to turn: how far it has been turned, whether a drag is under way, and
// the spin it keeps for a moment after letting go.
const drag = { yaw: 0, active: false, lastX: 0, spin: 0 };

const Santa = () => {
  const group = useRef(null);
  const { scene, animations } = useGLTF(HERO_MODEL.url);
  const { actions, names } = useAnimations(animations, group);
  const reduceMotion = useMemo(prefersReducedMotion, []);
  // When the model first drew, to fade in mouse-following from there.
  const shownAt = useRef(null);

  const fit = useMemo(() => {
    // Leave out the parts listed in HERO_MODEL.hide, and size the model by what is left.
    const hide = HERO_MODEL.hide ?? [];
    scene.traverse((object) => {
      if (!object.isMesh) return;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      if (materials.some((m) => hide.some((pattern) => pattern.test(m?.name ?? "")))) object.visible = false;
    });
    // The loaded model is cached and shared between mounts, so it is never
    // resized itself (that is done by the wrapper below), and it is measured in
    // its own space: the result is the same however often this runs.
    scene.position.set(0, 0, 0);
    scene.rotation.set(0, 0, 0);
    scene.scale.set(1, 1, 1);
    scene.updateMatrixWorld(true);
    const toScene = new Matrix4().copy(scene.matrixWorld).invert();
    const box = new Box3();
    const part = new Box3();
    scene.traverse((object) => {
      if (!object.isMesh || !object.visible) return;
      if (object.isSkinnedMesh) object.boundingBox = null; // re-measure in the current pose
      part.makeEmpty().expandByObject(object);
      box.union(part.applyMatrix4(toScene));
    });
    if (box.isEmpty()) box.setFromObject(scene).applyMatrix4(toScene);
    const size = box.getSize(new Vector3());
    const center = box.getCenter(new Vector3());
    const scale = HEIGHT / (size.y || 1);
    if (import.meta.env.DEV) {
      console.info("[festive] model measured", {
        size: size.toArray().map((n) => +n.toFixed(2)),
        min: box.min.toArray().map((n) => +n.toFixed(2)),
        scale: +scale.toFixed(4),
      });
    }
    return { scale, position: [-center.x * scale, -box.min.y * scale, -center.z * scale] };
  }, [scene]);

  useEffect(announceReady, []);

  // The model's one clip is a single-frame standing pose (it is modelled with
  // its arms out). Apply it and hold it, for everyone, motion or not.
  useEffect(() => {
    const action = names.length ? actions[names[0]] : null;
    if (!action) return undefined;
    action.setLoop(LoopOnce, 1);
    action.clampWhenFinished = true;
    action.reset().play();
    return () => action.stop();
  }, [actions, names]);

  // Dragging turns it round. Otherwise: a slow breathing sway, a turn towards
  // the mouse, and any spin left over from a drag winding down.
  useFrame(({ clock }, delta) => {
    const g = group.current;
    if (!g) return;
    if (reduceMotion) {
      g.rotation.y = drag.yaw;
      return;
    }
    if (!drag.active && drag.spin) {
      drag.yaw += drag.spin;
      drag.spin *= Math.pow(0.04, delta);
      if (Math.abs(drag.spin) < 0.0005) drag.spin = 0;
    }
    const t = clock.elapsedTime;
    if (shownAt.current === null) shownAt.current = t;
    const since = t - shownAt.current - FOLLOW_DELAY;
    const followWeight = Math.min(1, Math.max(0, since / FOLLOW_FADE));
    const follow = drag.active ? 0 : (pointer.x * TURN + Math.sin(t * 0.5) * 0.04) * followWeight;
    const target = drag.yaw + follow;
    g.rotation.y += (target - g.rotation.y) * Math.min(1, delta * (drag.active ? 14 : 3));
    g.rotation.z = Math.sin(t * 0.9) * 0.012;
    g.scale.y = 1 + Math.sin(t * 1.6) * 0.005;
  });

  return (
    <group ref={group}>
      {/* HERO_MODEL.turn faces a model towards the camera if it was not modelled that way. */}
      <group rotation={[0, HERO_MODEL.turn ?? 0, 0]}>
        <group scale={fit.scale} position={fit.position}>
          <primitive object={scene} />
        </group>
      </group>
    </group>
  );
};

// If the model can't load (missing file, bad export), hand back to the robot.
class LoadBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onError?.();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/**
 * The festive stand-in for the hero robot: a model that turns to follow the
 * mouse and can be dragged round. It only draws while `active` (on screen).
 */
const SantaCanvas = ({ active = true, onError }) => {
  // Line the model's head up with the headline's first line; measured again on
  // resize and once the page's entrance animations have settled.
  const frameRef = useRef(null);
  const [headTop, setHeadTop] = useState(null);
  const overhang = headTop === null ? 0 : OVERHANG;
  useEffect(() => {
    const measure = () => setHeadTop(headlineTopShare(frameRef.current));
    measure();
    const timers = [600, 1600, 3200].map((ms) => window.setTimeout(measure, ms));
    const observer = new ResizeObserver(measure);
    if (frameRef.current) observer.observe(frameRef.current);
    window.addEventListener("resize", measure);
    return () => {
      timers.forEach(window.clearTimeout);
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  // Every visit starts facing the visitor: no turn left over from a drag on an
  // earlier visit, and no mouse position picked up while the intro played.
  useEffect(() => {
    drag.yaw = 0;
    drag.spin = 0;
    drag.active = false;
    pointer.x = 0;
  }, []);

  useEffect(() => {
    const onMove = (event) => {
      pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  const onPointerDown = (event) => {
    if (event.button !== 0 || event.target.closest("a")) return;
    drag.active = true;
    drag.lastX = event.clientX;
    drag.spin = 0;
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const onPointerMove = (event) => {
    if (!drag.active) return;
    const dx = event.clientX - drag.lastX;
    drag.lastX = event.clientX;
    const turn = (dx / event.currentTarget.clientWidth) * DRAG_SPEED * Math.PI;
    drag.yaw += turn;
    drag.spin = turn;
  };
  const endDrag = () => {
    drag.active = false;
  };

  return (
    <div
      ref={frameRef}
      className="relative h-full w-full cursor-grab active:cursor-grabbing"
      style={{ touchAction: "pan-y" }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onLostPointerCapture={endDrag}
    >
      <LoadBoundary onError={onError}>
        <div className="w-full" style={{ height: `calc(100% + ${overhang}px)`, marginTop: -overhang }}>
          <Canvas
            className="h-full w-full"
            frameloop={active ? "always" : "never"}
            dpr={[1, 2]}
            camera={{ position: [0, LOOK_AT[1], CAMERA_DISTANCE], fov: FOV }}
            onCreated={({ camera }) => camera.lookAt(...LOOK_AT)}
          >
            <ambientLight intensity={0.55} />
            <hemisphereLight args={["#dbeafe", "#0b0b0b", 0.6]} />
            <directionalLight position={[-3, 5, 4]} intensity={2.2} />
            <directionalLight position={[3, 3, -4]} intensity={1.4} color="#fbbf24" />
            <CameraAim top={headTop} overhang={overhang} />
            <Suspense fallback={<CanvasLoader />}>
              <Santa />
            </Suspense>
          </Canvas>
        </div>
      </LoadBoundary>
      {HERO_MODEL.author && (
        <p className="absolute bottom-3 right-4 z-10 text-[11px] text-white/35 [&_a:hover]:text-white/70 [&_a]:transition-colors">
          <a href={HERO_MODEL.modelUrl} target="_blank" rel="noopener noreferrer">
            {HERO_MODEL.label} by {HERO_MODEL.author}
          </a>
          {" · "}
          <a href={HERO_MODEL.licenseUrl} target="_blank" rel="noopener noreferrer">
            CC BY
          </a>
        </p>
      )}
    </div>
  );
};

export default SantaCanvas;
