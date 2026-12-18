import React, { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { hasWebGL } from './webgl';

// Toastmasters brand colours and bright tints
const PALETTE = ['#004165', '#772432', '#f2df74', '#2aa0e0', '#a9b2b1', '#a8324b'];

/** Soft 3D shapes drifting slowly behind the page, in the club's colours. */
const Floaters: React.FC<{ count?: number }> = ({ count = 16 }) => {
  const group = useRef<THREE.Group>(null);
  const items = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        kind: i % 5,
        colour: PALETTE[i % PALETTE.length],
        x: ((i * 37) % 26) - 13 + Math.sin(i) * 1.5,
        y: ((i * 53) % 14) - 7,
        z: -8 + ((i * 17) % 6),
        size: 0.5 + ((i * 29) % 10) / 10,
        speed: 0.12 + ((i * 13) % 10) / 60,
        phase: i * 1.7,
      })),
    [count],
  );

  useFrame(({ clock }) => {
    const g = group.current;
    if (!g) return;
    const t = clock.elapsedTime;
    g.children.forEach((child, i) => {
      const it = items[i];
      child.position.y = it.y + Math.sin(t * it.speed + it.phase) * 0.7;
      child.position.x = it.x + Math.cos(t * it.speed * 0.7 + it.phase) * 0.4;
      child.rotation.x = t * it.speed * 0.8 + it.phase;
      child.rotation.y = t * it.speed;
    });
  });

  return (
    <group ref={group}>
      {items.map((it, i) => (
        <mesh key={i} position={[it.x, it.y, it.z]} scale={it.size}>
          {it.kind === 0 && <icosahedronGeometry args={[0.8, 0]} />}
          {it.kind === 1 && <torusGeometry args={[0.7, 0.24, 16, 40]} />}
          {it.kind === 2 && <octahedronGeometry args={[0.85]} />}
          {it.kind === 3 && <sphereGeometry args={[0.65, 28, 28]} />}
          {it.kind === 4 && <boxGeometry args={[1, 1, 1]} />}
          <meshStandardMaterial color={it.colour} transparent opacity={0.26} roughness={0.35} metalness={0.05} />
        </mesh>
      ))}
    </group>
  );
};

/** The living background of the signed-in app. It is decoration only, so it is skipped for reduced motion and small screens. */
const StageBackdrop: React.FC = () => {
  const skip =
    typeof window !== 'undefined' &&
    (window.matchMedia('(prefers-reduced-motion: reduce)').matches || window.innerWidth < 720 || !hasWebGL());
  if (skip) return null;
  return (
    <div className="stage-backdrop" aria-hidden="true">
      <Canvas flat dpr={[1, 1.5]} gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }} camera={{ position: [0, 0, 8], fov: 50 }}>
        <ambientLight intensity={1.6} />
        <directionalLight position={[4, 6, 6]} intensity={1.6} />
        <Floaters />
      </Canvas>
    </div>
  );
};

export default StageBackdrop;
