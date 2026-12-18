import React, { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { RoundedBox, Sparkles, Text } from '@react-three/drei';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export interface PodiumEntry {
  name: string;
  points: number;
}

const FONT = '/fonts/montserrat-latin-800-normal.woff';
const FONT_MID = '/fonts/montserrat-latin-700-normal.woff';

const ease = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : 1 - (1 - t) ** 3);

/** A polished trophy cup, turned on a lathe: foot, stem, knop, bowl and two handles. */
const Trophy: React.FC<{ rise: React.MutableRefObject<number> }> = ({ rise }) => {
  const group = useRef<THREE.Group>(null);
  const profile = useMemo(
    () =>
      [
        [0.0, 0.0], [0.36, 0.0], [0.38, 0.04], [0.36, 0.09], [0.26, 0.13], [0.2, 0.18],
        [0.085, 0.24], [0.07, 0.34], [0.085, 0.44], [0.17, 0.5], [0.19, 0.56], [0.1, 0.62],
        [0.09, 0.72], [0.22, 0.8], [0.38, 0.94], [0.47, 1.1], [0.49, 1.26], [0.47, 1.36], [0.44, 1.38],
        [0.44, 1.33], [0.0, 1.0],
      ].map(([x, y]) => new THREE.Vector2(x, y)),
    [],
  );
  useFrame(({ clock }) => {
    if (!group.current) return;
    group.current.rotation.y = clock.elapsedTime * 0.55;
    const k = ease((clock.elapsedTime - 1.0) / 0.8);
    group.current.scale.setScalar(Math.max(k, 0.0001) * 0.95);
    group.current.position.y = rise.current + 0.02;
  });
  const gold = <meshPhysicalMaterial color="#e8b93a" metalness={1} roughness={0.18} clearcoat={0.4} envMapIntensity={1.6} />;
  return (
    <group ref={group}>
      <mesh castShadow>
        <latheGeometry args={[profile, 64]} />
        {gold}
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.5, 1.0, 0]} rotation={[0, 0, s > 0 ? -Math.PI / 2 : Math.PI / 2]} castShadow>
          <torusGeometry args={[0.2, 0.035, 16, 40, Math.PI]} />
          {gold}
        </mesh>
      ))}
      {/* a dark plinth under the cup */}
      <mesh position={[0, -0.05, 0]} castShadow>
        <cylinderGeometry args={[0.44, 0.48, 0.1, 48]} />
        <meshStandardMaterial color="#14161a" metalness={0.6} roughness={0.35} />
      </mesh>
    </group>
  );
};

/** A medal on a ribbon, standing on a small stand. */
const Medal: React.FC<{ metal: string; ribbon: string; label: string; rise: React.MutableRefObject<number>; delay: number }> = ({ metal, ribbon, label, rise, delay }) => {
  const group = useRef<THREE.Group>(null);
  const disc = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!group.current) return;
    const k = ease((clock.elapsedTime - delay) / 0.8);
    group.current.scale.setScalar(Math.max(k, 0.0001));
    group.current.position.y = rise.current + 0.02;
    if (disc.current) disc.current.rotation.z = Math.sin(clock.elapsedTime * 0.8 + delay) * 0.12;
  });
  return (
    <group ref={group}>
      <mesh position={[0, 0.05, 0]} castShadow>
        <cylinderGeometry args={[0.3, 0.34, 0.1, 40]} />
        <meshStandardMaterial color="#14161a" metalness={0.6} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.35, -0.02]} castShadow>
        <boxGeometry args={[0.05, 0.5, 0.05]} />
        <meshStandardMaterial color="#2a2d33" metalness={0.8} roughness={0.35} />
      </mesh>
      <group position={[0, 0.82, 0]}>
        {/* ribbon: two bands that meet at the ring */}
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.16, 0.42, -0.02]} rotation={[0, 0, s * -0.38]} castShadow>
            <boxGeometry args={[0.15, 0.62, 0.015]} />
            <meshStandardMaterial color={ribbon} roughness={0.55} />
          </mesh>
        ))}
        <mesh ref={disc} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.44, 0.44, 0.05, 64]} />
          <meshPhysicalMaterial color={metal} metalness={1} roughness={0.22} clearcoat={0.3} envMapIntensity={1.5} />
        </mesh>
        <mesh position={[0, 0, 0.03]}>
          <torusGeometry args={[0.37, 0.02, 12, 64]} />
          <meshPhysicalMaterial color={metal} metalness={1} roughness={0.15} envMapIntensity={1.6} />
        </mesh>
        <Text position={[0, 0, 0.06]} fontSize={0.34} font={FONT} color="#3a3f47" anchorX="center" anchorY="middle">
          {label}
        </Text>
        <mesh position={[0, 0.46, 0]} rotation={[0, 0, 0]} castShadow>
          <torusGeometry args={[0.05, 0.015, 12, 24]} />
          <meshStandardMaterial color={metal} metalness={1} roughness={0.25} />
        </mesh>
      </group>
    </group>
  );
};

interface StepProps {
  x: number;
  h: number;
  face: string;
  numeral: string;
  numeralColor: string;
  entry?: PodiumEntry;
  delay: number;
  children: (rise: React.MutableRefObject<number>) => React.ReactNode;
}

/** One lacquered podium step that rises out of the floor, with its number and an engraved nameplate on the front. */
const Step: React.FC<StepProps> = ({ x, h, face, numeral, numeralColor, entry, delay, children }) => {
  const body = useRef<THREE.Group>(null);
  const rise = useRef(0);
  useFrame(({ clock }) => {
    const k = ease((clock.elapsedTime - delay) / 0.9);
    rise.current = h * k;
    if (body.current) {
      body.current.scale.y = Math.max(k, 0.0001);
      body.current.position.y = (h * k) / 2;
    }
  });
  return (
    <group position={[x, 0, 0]}>
      <group ref={body}>
        <RoundedBox args={[1.9, h, 1.5]} radius={0.07} smoothness={5} castShadow receiveShadow>
          <meshPhysicalMaterial color="#f3efe6" roughness={0.28} clearcoat={0.7} clearcoatRoughness={0.15} />
        </RoundedBox>
        {/* coloured front panel */}
        <mesh position={[0, 0, 0.752]}>
          <planeGeometry args={[1.62, Math.max(h - 0.3, 0.2)]} />
          <meshStandardMaterial color={face} roughness={0.35} metalness={0.15} toneMapped={false} />
        </mesh>
      </group>
      <FrontLabels h={h} delay={delay} numeral={numeral} numeralColor={numeralColor} entry={entry} />
      {children(rise)}
    </group>
  );
};

const FrontLabels: React.FC<{ h: number; delay: number; numeral: string; numeralColor: string; entry?: PodiumEntry }> = ({ h, delay, numeral, numeralColor, entry }) => {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!g.current) return;
    const k = ease((clock.elapsedTime - delay) / 0.9);
    g.current.visible = k > 0.7;
    g.current.position.y = h * k;
  });
  return (
    <group ref={g}>
      <Text position={[0, -h * 0.33, 0.77]} fontSize={Math.min(h * 0.46, 0.85)} font={FONT} color={numeralColor} anchorX="center" anchorY="middle">
        {numeral}
      </Text>
      {entry && (
        <group position={[0, -h * 0.76 + 0.02, 0.77]}>
          <mesh position={[0, 0, -0.005]}>
            <planeGeometry args={[1.56, 0.46]} />
            <meshStandardMaterial color="#13202c" metalness={0.5} roughness={0.35} toneMapped={false} />
          </mesh>
          <Text position={[0, 0.07, 0]} fontSize={0.135} maxWidth={1.46} lineHeight={1.05} font={FONT} color="#ffffff" anchorX="center" anchorY="middle" textAlign="center">
            {entry.name}
          </Text>
          <Text position={[0, -0.12, 0]} fontSize={0.105} font={FONT_MID} color="#f2df74" anchorX="center" anchorY="middle">
            {`${entry.points} pts`}
          </Text>
        </group>
      )}
    </group>
  );
};

const Stage: React.FC<{ entries: PodiumEntry[] }> = ({ entries }) => {
  const rig = useRef<THREE.Group>(null);
  const { pointer, camera, gl, scene } = useThree();

  useEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.55;
    return () => {
      env.dispose();
      pm.dispose();
    };
  }, [gl, scene]);

  useFrame(() => {
    if (rig.current) {
      rig.current.rotation.y += (pointer.x * 0.22 - rig.current.rotation.y) * 0.05;
    }
    camera.lookAt(0, 1.2, 0);
  });
  const [first, second, third] = entries;
  return (
    <>
      <hemisphereLight args={['#cfe8ff', '#1d3550', 0.7]} />
      <directionalLight position={[3.5, 8, 6]} intensity={2.4} castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-6} shadow-camera-right={6} shadow-camera-top={6} shadow-camera-bottom={-3} shadow-bias={-0.0006} />
      <pointLight position={[-5, 3, 5]} intensity={26} color="#ffe9a8" />
      <pointLight position={[5, 2.5, -2]} intensity={30} color="#7cc8ff" />
      <group ref={rig}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.005, 0]} receiveShadow>
          <circleGeometry args={[4.6, 64]} />
          <shadowMaterial opacity={0.38} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
          <ringGeometry args={[3.3, 3.38, 96]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.35} />
        </mesh>

        <Step x={-2.25} h={1.45} face="#1a8fd0" numeral="2" numeralColor="#ffffff" entry={second} delay={0.3}>
          {(rise) => <Medal metal="#cfd6de" ribbon="#2a6fb5" label="2" rise={rise} delay={1.2} />}
        </Step>
        <Step x={0} h={2.1} face="#f2df74" numeral="1" numeralColor="#004165" entry={first} delay={0.05}>
          {(rise) => <Trophy rise={rise} />}
        </Step>
        <Step x={2.25} h={1.0} face="#772432" numeral="3" numeralColor="#ffffff" entry={third} delay={0.55}>
          {(rise) => <Medal metal="#b9773e" ribbon="#772432" label="3" rise={rise} delay={1.4} />}
        </Step>
        <Sparkles count={46} scale={[7, 4.2, 3]} position={[0, 2.2, 0]} size={3.2} speed={0.35} color="#fff4b0" opacity={0.8} />
      </group>
    </>
  );
};

/** The top three on the leaderboard: a lacquered podium with a trophy for first and medals for second and third. */
const Podium3D: React.FC<{ entries: PodiumEntry[] }> = ({ entries }) => (
  <div className="podium3d" role="img" aria-label={`Podium: ${entries.map((e, i) => `${i + 1}. ${e.name}, ${e.points} points`).join('; ')}`}>
    <Canvas shadows dpr={[1, 1.75]} camera={{ position: [0, 2.5, 7.1], fov: 40 }} gl={{ alpha: true, antialias: true }}>
      <Stage entries={entries} />
    </Canvas>
  </div>
);

export default Podium3D;
