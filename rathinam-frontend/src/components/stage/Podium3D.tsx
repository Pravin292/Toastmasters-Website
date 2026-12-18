import React, { useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';

export interface PodiumEntry {
  name: string;
  points: number;
}

const YELLOW = '#f2df74';
const SKY = '#2aa0e0';
const MAROON = '#772432';
const BLUE = '#004165';
const FONT = '/fonts/montserrat-latin-800-normal.woff';
const FONT_MID = '/fonts/montserrat-latin-700-normal.woff';

const ease = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : 1 - (1 - t) ** 3);

interface BlockProps {
  x: number;
  h: number;
  color: string;
  numeral: string;
  numeralColor: string;
  entry?: PodiumEntry;
  delay: number;
  /** Lifts the name higher, to leave room for the crown. */
  lift?: number;
}

/** One podium step that rises out of the floor, with the member's name and points above it. */
const Block: React.FC<BlockProps> = ({ x, h, color, numeral, numeralColor, entry, delay, lift = 0 }) => {
  const box = useRef<THREE.Mesh>(null);
  const numeralRef = useRef<THREE.Object3D>(null);
  const label = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const k = ease((clock.elapsedTime - delay) / 0.9);
    if (box.current) {
      box.current.scale.y = Math.max(k, 0.0001);
      box.current.position.y = (h * k) / 2;
    }
    if (numeralRef.current) numeralRef.current.position.y = h * k * 0.5;
    if (label.current) {
      label.current.position.y = h * k + 0.12 + lift;
      label.current.visible = k > 0.55;
    }
  });

  return (
    <group position={[x, 0, 0]}>
      <mesh ref={box} position={[0, 0, 0]}>
        <boxGeometry args={[1.9, h, 1.5]} />
        <meshStandardMaterial color={color} roughness={0.4} />
      </mesh>
      <Text ref={numeralRef} position={[0, h * 0.5, 0.76]} fontSize={0.95} font={FONT} color={numeralColor} anchorX="center" anchorY="middle">
        {numeral}
      </Text>
      {entry && (
        <group ref={label}>
          <Text position={[0, 0.5, 0]} fontSize={0.24} maxWidth={2.5} font={FONT} color="#ffffff" anchorX="center" anchorY="bottom" textAlign="center">
            {entry.name}
          </Text>
          <Text position={[0, 0.28, 0]} fontSize={0.2} font={FONT_MID} color={YELLOW} anchorX="center" anchorY="bottom">
            {`${entry.points} pts`}
          </Text>
        </group>
      )}
    </group>
  );
};

/** A crown for the winner. */
const Crown: React.FC<{ y: number }> = ({ y }) => {
  const g = useRef<THREE.Group>(null);
  const points = useMemo(() => Array.from({ length: 5 }, (_, i) => (i / 5) * Math.PI * 2), []);
  useFrame(({ clock }) => {
    if (!g.current) return;
    g.current.rotation.y = clock.elapsedTime * 0.9;
    g.current.position.y = y + 0.4 + Math.sin(clock.elapsedTime * 2) * 0.04;
    g.current.scale.setScalar(ease((clock.elapsedTime - 1.1) / 0.6) * 1.8);
  });
  return (
    <group ref={g} position={[0, y, 0]} scale={0.0001}>
      <mesh>
        <cylinderGeometry args={[0.42, 0.38, 0.26, 28, 1, true]} />
        <meshStandardMaterial color={YELLOW} side={THREE.DoubleSide} roughness={0.3} />
      </mesh>
      {points.map((a, i) => (
        <group key={i} position={[Math.cos(a) * 0.4, 0.26, Math.sin(a) * 0.4]}>
          <mesh>
            <coneGeometry args={[0.1, 0.32, 16]} />
            <meshStandardMaterial color={YELLOW} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.22, 0]}>
            <sphereGeometry args={[0.065, 16, 16]} />
            <meshStandardMaterial color={MAROON} roughness={0.3} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

const Stage: React.FC<{ entries: PodiumEntry[] }> = ({ entries }) => {
  const rig = useRef<THREE.Group>(null);
  const { pointer, camera } = useThree();
  useFrame(() => {
    if (rig.current) {
      rig.current.rotation.y += (pointer.x * 0.35 - rig.current.rotation.y) * 0.05;
      rig.current.rotation.x += (-pointer.y * 0.08 - rig.current.rotation.x) * 0.05;
    }
    camera.lookAt(0, 1.5, 0);
  });
  const [first, second, third] = entries;
  return (
    <>
      <ambientLight intensity={1.4} />
      <directionalLight position={[3, 7, 6]} intensity={1.8} />
      <pointLight position={[-5, 3, 4]} intensity={22} color="#ffe96a" />
      <group ref={rig}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
          <circleGeometry args={[3.9, 64]} />
          <meshBasicMaterial color="#00263b" transparent opacity={0.28} />
        </mesh>
        <Block x={-2.4} h={1.5} color={SKY} numeral="2" numeralColor="#ffffff" entry={second} delay={0.35} />
        <Block x={0} h={2.2} color={YELLOW} numeral="1" numeralColor={BLUE} entry={first} delay={0.1} lift={0.95} />
        <Block x={2.4} h={1.05} color={MAROON} numeral="3" numeralColor="#ffffff" entry={third} delay={0.6} />
        {first && <Crown y={2.2} />}
      </group>
    </>
  );
};

/** The top three on the leaderboard, standing on a 3D podium. */
const Podium3D: React.FC<{ entries: PodiumEntry[] }> = ({ entries }) => (
  <div className="podium3d" role="img" aria-label={`Podium: ${entries.map((e, i) => `${i + 1}. ${e.name}, ${e.points} points`).join('; ')}`}>
    <Canvas flat dpr={[1, 1.75]} camera={{ position: [0, 3.0, 7.2], fov: 44 }} gl={{ alpha: true, antialias: true }}>
      <Stage entries={entries} />
    </Canvas>
  </div>
);

export default Podium3D;
