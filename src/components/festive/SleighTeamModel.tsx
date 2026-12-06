import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";

/*
 * Santa's sleigh team, all in 3D: "Santa Claus" by DobleU (CC BY 4.0), posed
 * seated, riding the "Holiday decorated Sled" by assetfactory (Sketchfab
 * Standard licence, no credit required), pulled by two pairs of "Realistic
 * Deer" by pighunt3r15 (CC BY 4.0). The CC BY models are credited wherever the
 * team appears. Licence notes sit beside each model in public/santa/.
 *
 * The team is laid out facing +X, Y up, with the sleigh's centre at the origin
 * and every foot and runner at y = 0. Used by the contact globe and the footer.
 */
export const SLED_URL = "/santa/sled/sled.gltf";
export const DEER_URL = "/santa/deer/deer.gltf";
// A rigged (Mixamo) Santa, so he can be posed sitting; he faces +Z.
export const SANTA_URL = "/santa/santa.glb";

export const SANTA_CREDIT = {
  label: "Santa Claus by DobleU",
  modelUrl: "https://sketchfab.com/3d-models/bc1abd353b614173af16f6a4a2b6ab1a",
};

export const DEER_CREDIT = {
  label: "Realistic Deer by pighunt3r15",
  modelUrl: "https://sketchfab.com/3d-models/realistic-deer-76039b75cdc0492a80680c2404725496",
  licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
};

// Everything below is a share of the sleigh's length.
const DEER_LENGTH = 0.6;
const PAIR_GAP = 0.09; // between sleigh and first pair, and between pairs
const SIDE_GAP = 0.36; // between the two deer of a pair, as a share of a deer's length
// Santa's standing height, and where his hips sit, as shares of the sleigh's
// height and length: on the seat, a little behind the middle.
const SANTA = { height: 1.0, seatY: 0.5, seatX: -0.11 };

// The seated pose: where each limb points, in Santa's own space (facing +Z,
// his left towards +X). Thighs forward, shins down, upper arms down and
// forward, forearms reaching ahead to the reins.
const SEATED: [RegExp, RegExp, [number, number, number]][] = [
  [/LeftUpLeg/, /LeftLeg_/, [0.12, -0.12, 1]],
  [/RightUpLeg/, /RightLeg_/, [-0.12, -0.12, 1]],
  [/LeftLeg_/, /LeftFoot/, [0.04, -1, 0.15]],
  [/RightLeg_/, /RightFoot/, [-0.04, -1, 0.15]],
  [/LeftArm_/, /LeftForeArm/, [0.35, -0.75, 0.55]],
  [/RightArm_/, /RightForeArm/, [-0.35, -0.75, 0.55]],
  [/LeftForeArm/, /LeftHand_/, [0.08, -0.2, 1]],
  [/RightForeArm/, /RightHand_/, [-0.08, -0.2, 1]],
];

/**
 * Pose a rigged figure by aiming bones: each bone is turned so the line to its
 * child points the given way. Works whatever the bones' own axes are.
 */
function poseSeated(root: THREE.Object3D) {
  const bones: THREE.Bone[] = [];
  root.traverse((o) => {
    if ((o as THREE.Bone).isBone) bones.push(o as THREE.Bone);
  });
  const find = (pattern: RegExp) => bones.find((b) => pattern.test(b.name));
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const want = new THREE.Vector3();
  const turn = new THREE.Quaternion();
  const boneWorld = new THREE.Quaternion();
  const parentWorld = new THREE.Quaternion();
  root.updateMatrixWorld(true);
  const rootMatrix = root.matrixWorld.clone();
  for (const [bonePattern, childPattern, dir] of SEATED) {
    const bone = find(bonePattern);
    const child = find(childPattern);
    if (!bone || !child || !bone.parent) continue;
    bone.getWorldPosition(a);
    child.getWorldPosition(b);
    const current = b.sub(a).normalize();
    want.set(...dir).transformDirection(rootMatrix);
    turn.setFromUnitVectors(current, want);
    bone.getWorldQuaternion(boneWorld);
    bone.parent.getWorldQuaternion(parentWorld);
    bone.quaternion.copy(parentWorld.invert().multiply(turn.multiply(boneWorld)));
    root.updateMatrixWorld(true);
  }
  return find(/Hips/);
}

/** Total length of the team (sleigh plus both pairs), as a multiple of the sleigh's length. */
export const TEAM_LENGTH = 1 + 2 * (PAIR_GAP + DEER_LENGTH);

/**
 * Size a model to `length` along X (or Y with axis "y"), feet (lowest point)
 * at y = 0, centred in X and Z. Measured in the model's own space: a cached
 * model may also be on show elsewhere (the hat is on the header), inside a
 * scaled group, and that scale must not count.
 */
export function fitModel(scene: THREE.Object3D, length: number, axis: "x" | "y" = "x") {
  scene.updateMatrixWorld(true);
  const toOwn = scene.matrixWorld.clone().invert();
  const box = new THREE.Box3();
  const part = new THREE.Box3();
  scene.traverse((object) => {
    if (!(object as THREE.Mesh).isMesh) return;
    part.makeEmpty().expandByObject(object);
    box.union(part.applyMatrix4(toOwn));
  });
  if (box.isEmpty()) box.setFromObject(scene).applyMatrix4(toOwn);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const scale = length / (size[axis] || 1);
  return {
    scale,
    height: size.y * scale,
    width: size.z * scale,
    position: [-center.x * scale, -box.min.y * scale, -center.z * scale] as [number, number, number],
  };
}

const MAX_DELTA = 0.1;

/** The sleigh with Santa, two pairs of reindeer and gold reins; the reindeer gallop gently. */
export default function SleighTeamModel({ length, color }: { length: number; color: THREE.ColorRepresentation }) {
  const { scene: sledScene } = useGLTF(SLED_URL);
  const { scene: deerScene } = useGLTF(DEER_URL);
  const { scene: santaScene } = useGLTF(SANTA_URL);
  const sled = useMemo(() => sledScene.clone(true), [sledScene]);
  const deer = useMemo(() => [0, 1, 2, 3].map(() => deerScene.clone(true)), [deerScene]);
  // Measured standing, then posed seated; `hips` is where his hips end up, in
  // his own (unscaled) space, so they can be set on the seat.
  const santa = useMemo(() => {
    const model = cloneSkinned(santaScene);
    // Posed bones move him outside his bind-pose bounds; never cull him.
    model.traverse((o) => {
      o.frustumCulled = false;
    });
    model.position.set(0, 0, 0);
    model.rotation.set(0, 0, 0);
    model.scale.set(1, 1, 1);
    model.updateMatrixWorld(true);
    const standing = new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3()).y || 1;
    const hipsBone = poseSeated(model);
    const hips = hipsBone ? hipsBone.getWorldPosition(new THREE.Vector3()) : new THREE.Vector3();
    return { model, standing, hips };
  }, [santaScene]);
  const sledFit = useMemo(() => fitModel(sledScene, length), [sledScene, length]);
  const santaScale = (sledFit.height * SANTA.height) / santa.standing;
  const deerFit = useMemo(() => fitModel(deerScene, length * DEER_LENGTH), [deerScene, length]);

  // Where each reindeer stands, and the reins from the sleigh's front to each.
  const layout = useMemo(() => {
    const sledFront = length / 2;
    const deerLength = length * DEER_LENGTH;
    const gap = length * PAIR_GAP;
    const side = (deerFit.width + deerLength * SIDE_GAP) / 2;
    const first = sledFront + gap + deerLength / 2;
    const second = first + deerLength + gap;
    const spots = [
      [first, -side],
      [first, side],
      [second, -side],
      [second, side],
    ] as const;
    const reinFrom = new THREE.Vector3(sledFront * 0.9, sledFit.height * 0.55, 0);
    const reins: number[] = [];
    for (const [x, z] of spots) {
      reins.push(...reinFrom.toArray(), x - deerLength * 0.3, deerFit.height * 0.42, z);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(reins, 3));
    return { spots, geometry };
  }, [length, deerFit, sledFit]);
  useEffect(() => () => layout.geometry.dispose(), [layout]);

  // A gentle gallop: each reindeer bobs and rocks, slightly out of step.
  const deerRefs = useRef<(THREE.Group | null)[]>([]);
  const clock = useRef(Math.random() * 10);
  useFrame((_, delta) => {
    clock.current += Math.min(delta, MAX_DELTA);
    const bob = length * DEER_LENGTH * 0.06;
    deerRefs.current.forEach((d, i) => {
      if (!d) return;
      const beat = clock.current * 7 + i * 1.3;
      d.position.y = Math.sin(beat) * bob;
      d.rotation.z = Math.cos(beat) * 0.08;
    });
  });

  return (
    <group>
      {/* The sled faces -X, so it is turned round to lead with its front. */}
      <group rotation={[0, Math.PI, 0]}>
        <group scale={sledFit.scale} position={sledFit.position}>
          <primitive object={sled} />
        </group>
      </group>
      {/* Santa, seated with his hips on the seat, turned from facing +Z to facing +X. */}
      <group position={[length * SANTA.seatX, sledFit.height * SANTA.seatY, 0]} rotation={[0, Math.PI / 2, 0]}>
        <group scale={santaScale} position={santa.hips.clone().multiplyScalar(-santaScale).toArray()}>
          <primitive object={santa.model} />
        </group>
      </group>
      {layout.spots.map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <group
            ref={(el) => {
              deerRefs.current[i] = el;
            }}
          >
            <group scale={deerFit.scale} position={deerFit.position}>
              <primitive object={deer[i]} />
            </group>
          </group>
        </group>
      ))}
      <lineSegments geometry={layout.geometry}>
        <lineBasicMaterial color={color} transparent opacity={0.85} toneMapped={false} />
      </lineSegments>
    </group>
  );
}
