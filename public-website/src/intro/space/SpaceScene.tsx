import { Suspense, useEffect, useMemo } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';
import type { IntroClock } from '../clock';
import { createJourney, FOV, type Journey } from './journey';
import { PLANETS } from './planets';
import { Orbits, Planet, Starfield, Sun } from './Bodies';
import { Earth } from './Earth';
import { SPACE_TEXTURES } from '../config/assets';

export interface SpaceSceneProps {
  clock: IntroClock;
  /** Resolution scale: 1 on laptops, lower on phones. */
  dprMax: number;
  /** False once the film has moved on to the satellite imagery: nothing is drawn. */
  active: boolean;
  onReady: () => void;
}

/** Moves the camera along the journey. Reads the clock; never sets React state. */
function CameraRig({ clock, journey }: { clock: IntroClock; journey: Journey }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const pos = useMemo(() => new THREE.Vector3(), []);
  const target = useMemo(() => new THREE.Vector3(), []);
  const up = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    journey.camera(clock.t, size.height, pos, target, up);
    camera.position.copy(pos);
    camera.up.copy(up);
    camera.lookAt(target);
  }, -1);
  return null;
}

function Ready({ onReady }: { onReady: () => void }) {
  useEffect(() => {
    let raf = requestAnimationFrame(() => (raf = requestAnimationFrame(onReady)));
    return () => cancelAnimationFrame(raf);
  }, [onReady]);
  return null;
}

/** Frees the textures from the GPU and drei's cache when the scene is done. */
function ReleaseTextures() {
  useEffect(() => () => SPACE_TEXTURES.forEach((u) => useTexture.clear(u)), []);
  return null;
}

export default function SpaceScene({ clock, dprMax, active, onReady }: SpaceSceneProps) {
  const journey = useMemo(() => createJourney(), []);
  return (
    <Canvas
      frameloop={active ? 'always' : 'never'}
      dpr={[1, dprMax]}
      camera={{ fov: FOV, near: 0.005, far: 4000, position: [0, 80, 170] }}
      gl={{ antialias: true, powerPreference: 'high-performance', stencil: false, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.0 }}
      aria-hidden="true"
    >
      <color attach="background" args={['#000000']} />
      <ambientLight intensity={0.035} />
      <Suspense fallback={null}>
        <Starfield />
        <Sun clock={clock} />
        <Orbits startDays={journey.startDays} />
        {PLANETS.filter((p) => p.id !== 'earth').map((p) => (
          <Planet key={p.id} spec={p} clock={clock} startDays={journey.startDays} />
        ))}
        <Earth clock={clock} journey={journey} />
        <CameraRig clock={clock} journey={journey} />
        <Ready onReady={onReady} />
        <ReleaseTextures />
      </Suspense>
    </Canvas>
  );
}

