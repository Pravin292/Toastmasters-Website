import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, useTexture } from '@react-three/drei';
import * as THREE from 'three';
import type { IntroClock } from '../clock';
import { PLANETS, SPACE, SUN_RADIUS, YEAR, orbitalPosition, spinAngle, tiltRad, type PlanetSpec } from './planets';

const tmp = { x: 0, y: 0, z: 0 };

/** The Milky Way (a real all-sky photograph mosaic), far away and dimmed so planets stay the subject. */
export function Starfield() {
  const map = useTexture(SPACE + 'milky-way.jpg');
  map.colorSpace = THREE.SRGBColorSpace;
  return (
    <mesh scale={[-1, 1, 1]} rotation={[0.42, 0, 0.18]} renderOrder={-1}>
      <sphereGeometry args={[1400, 64, 32]} />
      <meshBasicMaterial map={map} side={THREE.BackSide} color="#9a9a9a" depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

/** A soft radial falloff for the Sun's corona: the only glow in the film, and kept faint. */
function coronaTexture() {
  const s = 256;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  grad.addColorStop(0, 'rgba(255,236,200,0.9)');
  grad.addColorStop(0.22, 'rgba(255,214,160,0.35)');
  grad.addColorStop(0.5, 'rgba(255,190,130,0.08)');
  grad.addColorStop(1, 'rgba(255,180,120,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, s, s);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function Sun({ clock }: { clock: IntroClock }) {
  const map = useTexture(SPACE + 'sun.jpg');
  map.colorSpace = THREE.SRGBColorSpace;
  const corona = useMemo(coronaTexture, []);
  const body = useRef<THREE.Mesh>(null);
  useFrame(() => {
    // The Sun turns once in about 25 days.
    if (body.current) body.current.rotation.y = clock.t * 0.012;
  });
  return (
    <group>
      <mesh ref={body}>
        <sphereGeometry args={[SUN_RADIUS, 64, 32]} />
        <meshBasicMaterial map={map} color={[1.35, 1.2, 1.05]} toneMapped={false} />
      </mesh>
      <sprite scale={SUN_RADIUS * 4.2}>
        <spriteMaterial map={corona} blending={THREE.AdditiveBlending} depthWrite={false} transparent opacity={0.6} toneMapped={false} />
      </sprite>
      {/* Sunlight: no falloff over these compressed distances, as space has nothing to scatter it. */}
      <pointLight intensity={3.1} decay={0} color="#fff6ec" />
    </group>
  );
}

/** Each planet's orbit as a faint line, so the system reads as a system. */
export function Orbits({ startDays }: { startDays: number }) {
  const lines = useMemo(
    () =>
      PLANETS.map((p) => {
        const pts: THREE.Vector3[] = [];
        // Sample a full lap by stepping time across one period.
        for (let i = 0; i <= 256; i++) {
          orbitalPosition(p, (i / 256) * p.period * YEAR, startDays, tmp);
          pts.push(new THREE.Vector3(tmp.x, tmp.y, tmp.z));
        }
        const geo = new THREE.BufferGeometry().setFromPoints(pts);
        return { id: p.id, geo };
      }),
    [startDays],
  );
  return (
    <group>
      {lines.map(({ id, geo }) => (
        <lineLoop key={id} geometry={geo}>
          <lineBasicMaterial color="#c9d3e0" transparent opacity={0.1} depthWrite={false} />
        </lineLoop>
      ))}
    </group>
  );
}

/** Saturn's rings: a flat annulus whose texture runs from the inner edge to the outer edge. */
function Rings({ spec }: { spec: NonNullable<PlanetSpec['rings']> & { radius: number } }) {
  const map = useTexture(SPACE + spec.texture);
  map.colorSpace = THREE.SRGBColorSpace;
  const geo = useMemo(() => {
    const inner = spec.inner * spec.radius;
    const outer = spec.outer * spec.radius;
    const g = new THREE.RingGeometry(inner, outer, 160, 1);
    const pos = g.attributes.position;
    const uv = g.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const r = Math.hypot(pos.getX(i), pos.getY(i));
      uv.setXY(i, (r - inner) / (outer - inner), 0.5);
    }
    return g;
  }, [spec]);
  return (
    <mesh geometry={geo} rotation={[-Math.PI / 2, 0, 0]}>
      {/* Ring ice also glows faintly from the unlit side, as sunlight passes through it; without this the far face is black. */}
      <meshStandardMaterial map={map} emissiveMap={map} emissive="#ffffff" emissiveIntensity={0.28} transparent side={THREE.DoubleSide} depthWrite={false} roughness={1} metalness={0} />
    </mesh>
  );
}

/** Labels shown only during the wide view, faded by the clock (no React re-render per frame). */
export function useLabelFade(clock: IntroClock, from: number, to: number) {
  const ref = useRef<HTMLSpanElement>(null);
  useFrame(() => {
    const el = ref.current;
    if (!el) return;
    const t = clock.t;
    const a = Math.min(1, Math.max(0, (t - from) / 1.2)) * Math.min(1, Math.max(0, (to - t) / 1.2));
    el.style.opacity = a.toFixed(3);
  });
  return ref;
}

export function PlanetLabel({ name, clock, offset }: { name: string; clock: IntroClock; offset: number }) {
  const ref = useLabelFade(clock, 1.2, 7.2);
  return (
    <Html position={[0, offset, 0]} center zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
      <span ref={ref} className="space-label" style={{ opacity: 0 }}>{name}</span>
    </Html>
  );
}

/** One planet: orbit position, axial tilt and spin are all functions of intro time. */
export function Planet({ spec, clock, startDays }: { spec: PlanetSpec; clock: IntroClock; startDays: number }) {
  const map = useTexture(SPACE + spec.texture);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const group = useRef<THREE.Group>(null);
  const body = useRef<THREE.Mesh>(null);
  const segments = spec.radius > 2 ? 96 : 64;

  useLayoutEffect(() => {
    group.current?.position.set(0, 0, 0);
  }, []);

  useFrame(() => {
    const t = clock.t;
    orbitalPosition(spec, t, startDays, tmp);
    group.current?.position.set(tmp.x, tmp.y, tmp.z);
    if (body.current) body.current.rotation.y = spinAngle(spec, t);
  });

  return (
    <group ref={group}>
      <group rotation={[-tiltRad(spec), 0, 0]}>
        <mesh ref={body}>
          <sphereGeometry args={[spec.radius, segments, segments / 2]} />
          <meshStandardMaterial map={map} roughness={0.92} metalness={0} />
        </mesh>
        {spec.rings && <Rings spec={{ ...spec.rings, radius: spec.radius }} />}
      </group>
      <PlanetLabel name={spec.name} clock={clock} offset={spec.radius + (spec.rings ? 2.2 : 1.6)} />
    </group>
  );
}
