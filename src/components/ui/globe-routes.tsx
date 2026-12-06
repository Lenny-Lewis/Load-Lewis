"use client";
import { Component, Suspense, useEffect, useMemo, useRef, type MutableRefObject, type ReactNode } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

import { isFestive } from "@/lib/season";
import SleighTeamModel from "@/components/festive/SleighTeamModel";

/*
 * Airline-style routes: from one hub, a glowing line shoots along the great
 * circle to each destination, and a ring pulses where it lands. Faint lines keep
 * the whole network visible between flights. Render this inside the globe's
 * spinning group so the routes turn with the Earth.
 */

export interface GlobeLocation {
  lat: number;
  lng: number;
  label?: string;
}

export interface GlobeRoutesConfig {
  /** Where every route starts */
  origin: GlobeLocation;
  destinations: GlobeLocation[];
  color?: string;
}

const CYCLE_SECONDS = 7; // one flight, plus the wait until the next on this route
const FLIGHT_SHARE = 0.62; // the part of the cycle the line is moving
const TAIL = 0.42; // length of the glowing part, as a share of the route
const SEGMENTS = 72;
const MAX_DELTA = 0.1; // rendering pauses off-screen, so a delta can be huge

// In season the moving lines become Santa's sleigh and reindeer, trailing a
// short wake of gold. Flights are slower and only every other route carries a
// sleigh, so the sky stays readable rather than swarming.
const FESTIVE = {
  color: "#f3d98b",
  cycle: 12,
  flightShare: 0.55,
  tail: 0.16,
  base: 0.07,
};

// Santa's sleigh team (see festive/SleighTeamModel), sized to the globe.
const SLED_LENGTH = 0.13; // the sleigh's length, as a share of the globe's radius

const _basis = new THREE.Matrix4();
const _x = new THREE.Vector3();
const _y = new THREE.Vector3();
const _z = new THREE.Vector3();

/** Same mapping as the globe's Earth texture. */
export function locationToVector(lat: number, lng: number, radius: number) {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -(radius * Math.sin(phi) * Math.cos(theta)),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta),
  );
}

/** Great-circle path, lifted off the surface; longer routes fly higher. */
function routeCurve(from: GlobeLocation, to: GlobeLocation, radius: number) {
  const a = locationToVector(from.lat, from.lng, 1);
  const b = locationToVector(to.lat, to.lng, 1);
  const angle = a.angleTo(b);
  const lift = 0.05 + 0.32 * (angle / Math.PI);
  const sinAngle = Math.sin(angle) || 1;
  const points: THREE.Vector3[] = [];
  for (let i = 0; i <= SEGMENTS; i++) {
    const t = i / SEGMENTS;
    const point = a
      .clone()
      .multiplyScalar(Math.sin((1 - t) * angle) / sinAngle)
      .add(b.clone().multiplyScalar(Math.sin(t * angle) / sinAngle))
      .normalize();
    points.push(point.multiplyScalar(radius * (1.002 + lift * Math.sin(Math.PI * t))));
  }
  return new THREE.CatmullRomCurve3(points);
}

const VERTEX = `
  varying float vAlong;
  void main() {
    vAlong = uv.x;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// uHead is the tip of the moving line. Behind it the glow fades over uTail, and
// the tip itself runs close to white.
const FRAGMENT = `
  uniform vec3 uColor;
  uniform float uHead;
  uniform float uTail;
  uniform float uBase;
  varying float vAlong;
  void main() {
    float glow = vAlong > uHead ? 0.0 : smoothstep(uHead - uTail, uHead, vAlong);
    float alpha = max(glow, uBase);
    gl_FragColor = vec4(mix(uColor, vec3(1.0), pow(glow, 5.0) * 0.85), alpha);
    #include <colorspace_fragment>
  }
`;

/**
 * The sleigh team riding a route. `progress` holds how far along (0–1) the
 * flight is, or a value outside that range while grounded.
 */
function SleighTeam({
  curve,
  radius,
  progress,
  color,
}: {
  curve: THREE.CatmullRomCurve3;
  radius: number;
  progress: MutableRefObject<number>;
  color: THREE.Color;
}) {
  const team = useRef<THREE.Group>(null);

  useFrame(() => {
    const g = team.current;
    if (!g) return;
    const t = progress.current;
    const flying = t > 0 && t < 1;
    g.visible = flying;
    if (!flying) return;
    // The sleigh rides the tip of the gold wake; the team faces along the
    // route, upright off the surface. It grows in on take-off and shrinks away on landing.
    curve.getPointAt(t, g.position);
    curve.getTangentAt(t, _x);
    _y.copy(g.position).normalize();
    _y.addScaledVector(_x, -_y.dot(_x)).normalize();
    _z.crossVectors(_x, _y);
    g.quaternion.setFromRotationMatrix(_basis.makeBasis(_x, _y, _z));
    g.scale.setScalar(Math.min(1, t / 0.06, (1 - t) / 0.06));
  });

  return (
    <group ref={team} visible={false}>
      <SleighTeamModel length={radius * SLED_LENGTH} color={color} />
    </group>
  );
}

// If the sleigh model can't load, the routes simply fly without it rather than
// taking the whole globe down.
class SleighBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function Route({
  from,
  to,
  radius,
  color,
  offset,
  animate,
  festive = false,
  sled = false,
}: {
  from: GlobeLocation;
  to: GlobeLocation;
  radius: number;
  color: THREE.Color;
  offset: number;
  animate: boolean;
  /** Seasonal timing: slower flights and a short gold wake. */
  festive?: boolean;
  /** Fly Santa's sleigh along this route (only while animating). */
  sled?: boolean;
}) {
  const cycle = festive ? FESTIVE.cycle : CYCLE_SECONDS;
  const flightShare = festive ? FESTIVE.flightShare : FLIGHT_SHARE;
  const tail = festive ? FESTIVE.tail : TAIL;
  const curve = useMemo(() => routeCurve(from, to, radius), [from, to, radius]);
  const geometry = useMemo(
    () => new THREE.TubeGeometry(curve, SEGMENTS, radius * 0.0055, 6, false),
    [curve, radius],
  );
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        uniforms: {
          uColor: { value: color },
          // Held still, the whole route simply shows as a steady line.
          uHead: { value: animate ? 0 : 2 },
          uTail: { value: animate ? tail : 0.001 },
          uBase: { value: animate ? (festive ? FESTIVE.base : 0.13) : 0.45 },
        },
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        blending: THREE.AdditiveBlending,
      }),
    [color, animate, tail, festive],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);

  const landing = useMemo(() => {
    const position = locationToVector(to.lat, to.lng, radius * 1.003);
    const quaternion = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 0, 1),
      position.clone().normalize(),
    );
    return { position, quaternion };
  }, [to, radius]);

  const ring = useRef<THREE.Mesh>(null);
  const ringMaterial = useRef<THREE.MeshBasicMaterial>(null);
  const clock = useRef(offset * cycle);
  const showSled = sled && animate;
  // In season, a route without a sleigh stays a faint, still path.
  const moving = animate && (!festive || sled);
  // How far along the sleigh is; read by SleighTeam every frame.
  const progress = useRef(-1);

  useFrame((_, delta) => {
    if (!moving) return;
    clock.current += Math.min(delta, MAX_DELTA);
    const phase = (clock.current % cycle) / cycle;
    const head = (phase / flightShare) * (1 + tail);
    material.uniforms.uHead.value = head;
    // The sleigh rides the tip of the gold wake.
    progress.current = head;
    // Starts as the tip lands, then spreads and fades while the tail drains away.
    const pulse = Math.min(Math.max((head - 1) / 0.75, 0), 1);
    if (ring.current && ringMaterial.current) {
      const showing = head >= 1 && pulse < 1;
      ring.current.visible = showing;
      if (showing) {
        ring.current.scale.setScalar(1 + pulse * 3.2);
        ringMaterial.current.opacity = (1 - pulse) * 0.9;
      }
    }
  });

  return (
    <>
      <mesh geometry={geometry} material={material} />
      {showSled && (
        <SleighBoundary>
          <Suspense fallback={null}>
            <SleighTeam curve={curve} radius={radius} progress={progress} color={color} />
          </Suspense>
        </SleighBoundary>
      )}
      {/* The destination dot */}
      <mesh position={landing.position} quaternion={landing.quaternion}>
        <circleGeometry args={[radius * 0.012, 16]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>
      <mesh ref={ring} position={landing.position} quaternion={landing.quaternion} visible={false}>
        <ringGeometry args={[radius * 0.016, radius * 0.021, 32]} />
        <meshBasicMaterial
          ref={ringMaterial}
          color={color}
          transparent
          depthWrite={false}
          toneMapped={false}
          side={THREE.DoubleSide}
        />
      </mesh>
    </>
  );
}

/** The hub: a brighter dot with a steady outgoing pulse. */
function Hub({
  location,
  radius,
  color,
  animate,
}: {
  location: GlobeLocation;
  radius: number;
  color: THREE.Color;
  animate: boolean;
}) {
  const { position, quaternion } = useMemo(() => {
    const point = locationToVector(location.lat, location.lng, radius * 1.004);
    return {
      position: point,
      quaternion: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), point.clone().normalize()),
    };
  }, [location, radius]);
  const ring = useRef<THREE.Mesh>(null);
  const ringMaterial = useRef<THREE.MeshBasicMaterial>(null);
  const clock = useRef(0);

  useFrame((_, delta) => {
    if (!animate || !ring.current || !ringMaterial.current) return;
    clock.current += Math.min(delta, MAX_DELTA);
    const pulse = (clock.current % 2.4) / 2.4;
    ring.current.scale.setScalar(1 + pulse * 3);
    ringMaterial.current.opacity = (1 - pulse) * 0.8;
  });

  return (
    <>
      <mesh position={position} quaternion={quaternion}>
        <circleGeometry args={[radius * 0.021, 24]} />
        <meshBasicMaterial color="#ffffff" toneMapped={false} />
      </mesh>
      <mesh ref={ring} position={position} quaternion={quaternion} visible={animate}>
        <ringGeometry args={[radius * 0.026, radius * 0.032, 40]} />
        <meshBasicMaterial
          ref={ringMaterial}
          color={color}
          transparent
          depthWrite={false}
          toneMapped={false}
          side={THREE.DoubleSide}
        />
      </mesh>
    </>
  );
}

export function GlobeRoutes({
  routes,
  radius,
  animate,
}: {
  routes: GlobeRoutesConfig;
  radius: number;
  animate: boolean;
}) {
  const festive = isFestive();
  const color = useMemo(
    () => new THREE.Color(festive ? FESTIVE.color : (routes.color ?? "#8b5cf6")),
    [routes.color, festive],
  );
  return (
    <>
      <Hub location={routes.origin} radius={radius} color={color} animate={animate} />
      {routes.destinations.map((destination, index) => (
        <Route
          key={`${destination.lat},${destination.lng}`}
          from={routes.origin}
          to={destination}
          radius={radius}
          color={color}
          // Golden-ratio spacing, so flights set off in an irregular, busy rhythm.
          offset={(index * 0.618034) % 1}
          animate={animate}
          festive={festive}
          sled={festive && index % 2 === 0}
        />
      ))}
    </>
  );
}

export default GlobeRoutes;
