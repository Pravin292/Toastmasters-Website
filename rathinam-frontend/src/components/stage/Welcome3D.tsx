import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { MeshReflectorMaterial, Text } from '@react-three/drei';
import * as THREE from 'three';
import { SEEN_KEY } from './welcomeSeen';
import '../../styles/welcome.css';

const AUTO_MS = 7600; // the scene plays, then the login page appears

// Toastmasters brand colours
const BLUE = '#004165'; // Loyal Blue
const MAROON = '#772432'; // True Maroon
const YELLOW = '#f2df74'; // Happy Yellow
const GRAY = '#a9b2b1'; // Cool Gray
const SKY = '#2aa0e0';
const VELVET = '#92293e';

const ease = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t));
const span = (t: number, a: number, b: number) => ease((t - a) / (b - a));

type Clock = React.MutableRefObject<number>;

/** A velvet curtain: a plane with deep vertical folds, so the light catches the ridges. It gathers toward the wings as it opens. */
const Curtain: React.FC<{ side: -1 | 1; clock: Clock }> = ({ side, clock }) => {
  const group = useRef<THREE.Group>(null);
  const W = 7.6;
  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(W, 12, 150, 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      pos.setZ(i, Math.sin(x * 7.2) * 0.22 + Math.sin(x * 2.3 + 1) * 0.12);
    }
    g.translate(-side * (W / 2), 0, 0); // origin at the outer edge, so scaling gathers the folds there
    g.computeVertexNormals();
    return g;
  }, [side]);

  useFrame(() => {
    const g = group.current;
    if (g) g.scale.x = 1 - span(clock.current, 1.0, 3.2) * 0.8;
  });

  return (
    <group ref={group} position={[side * W, 0.4, 0.5]}>
      <mesh geometry={geometry}>
        <meshStandardMaterial color={VELVET} roughness={0.85} metalness={0.02} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
};

/** The back of the stage: a sky-blue wall with a big Happy Yellow sun and Toastmasters rings. */
const BackWall: React.FC = () => {
  const texture = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 8;
    c.height = 256;
    const g = c.getContext('2d')!;
    const grad = g.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#bfe3f7');
    grad.addColorStop(1, '#f3fafe');
    g.fillStyle = grad;
    g.fillRect(0, 0, 8, 256);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  return (
    <group position={[0, 0.4, -3.4]}>
      <mesh>
        <planeGeometry args={[40, 16]} />
        <meshBasicMaterial map={texture} />
      </mesh>
      <mesh position={[0, 0.6, 0.02]}>
        <circleGeometry args={[3.1, 72]} />
        <meshBasicMaterial color={YELLOW} />
      </mesh>
      <mesh position={[0, 0.6, 0.03]}>
        <ringGeometry args={[3.45, 3.6, 96]} />
        <meshBasicMaterial color={SKY} />
      </mesh>
      <mesh position={[0, 0.6, 0.03]}>
        <ringGeometry args={[4.0, 4.07, 96]} />
        <meshBasicMaterial color={MAROON} transparent opacity={0.55} />
      </mesh>
    </group>
  );
};

/** A microphone on a stand, in Toastmasters blue and yellow. */
const Microphone: React.FC<{ clock: Clock }> = ({ clock }) => {
  const group = useRef<THREE.Group>(null);
  useFrame(({ clock: c }) => {
    const g = group.current;
    if (!g) return;
    const rise = span(clock.current, 1.6, 3.4);
    g.position.y = -2.3 + rise * 0.3 + Math.sin(c.elapsedTime * 1.2) * 0.02;
    g.rotation.y = Math.sin(c.elapsedTime * 0.5) * 0.4;
    g.scale.setScalar(0.45 + rise * 0.33);
  });
  return (
    <group ref={group}>
      <mesh position={[0, -0.05, 0]}>
        <cylinderGeometry args={[0.62, 0.74, 0.1, 48]} />
        <meshStandardMaterial color={YELLOW} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.85, 0]}>
        <cylinderGeometry args={[0.045, 0.055, 1.8, 20]} />
        <meshStandardMaterial color={GRAY} roughness={0.4} metalness={0.2} />
      </mesh>
      <group position={[0, 2.18, 0]} rotation={[0.18, 0, 0]}>
        <mesh>
          <capsuleGeometry args={[0.25, 0.52, 10, 28]} />
          <meshStandardMaterial color={BLUE} roughness={0.35} metalness={0.15} />
        </mesh>
        <mesh scale={1.045}>
          <capsuleGeometry args={[0.25, 0.52, 10, 28]} />
          <meshStandardMaterial color="#ffffff" wireframe />
        </mesh>
        <mesh position={[0, -0.02, 0]}>
          <torusGeometry args={[0.255, 0.035, 12, 40]} />
          <meshStandardMaterial color={YELLOW} roughness={0.3} />
        </mesh>
        <mesh position={[0, -0.46, 0]}>
          <cylinderGeometry args={[0.16, 0.1, 0.2, 24]} />
          <meshStandardMaterial color={MAROON} roughness={0.4} />
        </mesh>
      </group>
    </group>
  );
};

/** Lettering with real depth: copies stacked back through z, maroon at the back, blue in front. */
const DeepText: React.FC<{
  children: string;
  size: number;
  y: number;
  clock: Clock;
  from: number;
  font: string;
  front: string;
  spacing?: number;
}> = ({ children, size, y, clock, from, font, front, spacing = 0.02 }) => {
  const layers = 6;
  const refs = useRef<Array<{ fillOpacity: number } | null>>([]);
  const group = useRef<THREE.Group>(null);
  useFrame(() => {
    const k = span(clock.current, from, from + 1.4);
    refs.current.forEach((r) => {
      if (r) r.fillOpacity = k;
    });
    if (group.current) {
      group.current.position.y = y - (1 - k) * 0.5;
      group.current.rotation.x = (1 - k) * 0.9;
    }
  });
  return (
    <group ref={group} position={[0, y, 0]}>
      {Array.from({ length: layers + 1 }, (_, i) => {
        const isFront = i === layers;
        const shade = new THREE.Color('#4a1320').lerp(new THREE.Color(MAROON), i / layers);
        return (
          <Text
            key={i}
            ref={(r: unknown) => {
              refs.current[i] = r as { fillOpacity: number } | null;
            }}
            position={[0, 0, -(layers - i) * 0.014]}
            fontSize={size}
            font={font}
            anchorX="center"
            anchorY="middle"
            letterSpacing={spacing}
            maxWidth={9}
            textAlign="center"
            color={isFront ? front : `#${shade.getHexString()}`}
            fillOpacity={0}
            outlineWidth={isFront ? size * 0.014 : 0}
            outlineColor="#ffffff"
          >
            {children}
          </Text>
        );
      })}
    </group>
  );
};

/** Paper confetti in the brand colours, released when the curtains part. */
const Confetti: React.FC<{ clock: Clock; count?: number }> = ({ clock, count = 150 }) => {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const seeds = useMemo(
    () =>
      Array.from({ length: count }, () => ({
        x: (Math.random() - 0.5) * 11,
        z: -2 + Math.random() * 5,
        speed: 0.5 + Math.random() * 0.9,
        spin: (Math.random() - 0.5) * 6,
        phase: Math.random() * 10,
        delay: 2.4 + Math.random() * 1.6,
      })),
    [count],
  );
  const colours = useMemo(() => [BLUE, MAROON, YELLOW, SKY, GRAY].map((c) => new THREE.Color(c)), []);

  useEffect(() => {
    const m = mesh.current;
    if (!m) return;
    seeds.forEach((_, i) => m.setColorAt(i, colours[i % colours.length]));
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [seeds, colours]);

  useFrame(() => {
    const m = mesh.current;
    if (!m) return;
    const t = clock.current;
    seeds.forEach((s, i) => {
      const age = t - s.delay;
      if (age < 0) {
        dummy.scale.setScalar(0.0001);
      } else {
        const fall = (age * s.speed) % 9;
        dummy.position.set(s.x + Math.sin(age * 1.3 + s.phase) * 0.5, 5.2 - fall, s.z);
        dummy.rotation.set(age * s.spin, age * s.spin * 0.7, age * s.spin * 0.4);
        dummy.scale.set(0.16, 0.09, 1);
      }
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]} frustumCulled={false}>
      <planeGeometry />
      <meshBasicMaterial side={THREE.DoubleSide} />
    </instancedMesh>
  );
};

const Scene: React.FC<{ clock: Clock; leaving: boolean }> = ({ clock, leaving }) => {
  const { camera, pointer, size } = useThree();
  const narrow = size.width / size.height < 1.2;
  const titleScale = narrow ? 0.62 : 1;

  useFrame((_, dt) => {
    clock.current += dt;
    const t = clock.current;
    // slow push-in, a little parallax from the pointer, and a lunge forward when leaving
    const z = 9.4 - span(t, 0, 6) * 2.0 - (leaving ? 1.8 : 0);
    camera.position.x += (pointer.x * 0.7 - camera.position.x) * 0.04;
    camera.position.y += (0.4 + pointer.y * 0.35 - camera.position.y) * 0.04;
    camera.position.z += (z - camera.position.z) * 0.06;
    camera.lookAt(0, 0.2, 0);
  });

  return (
    <>
      <color attach="background" args={['#d6edf9']} />
      <fog attach="fog" args={['#d6edf9', 16, 34]} />
      <ambientLight intensity={1.25} />
      <directionalLight position={[3, 8, 8]} intensity={1.7} />
      <pointLight position={[-6, 2, 4]} intensity={30} color="#ff9fb4" />
      <pointLight position={[6, 3, 4]} intensity={26} color="#ffe96a" />

      {/* a bright polished stage floor that reflects the curtains and the lettering */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.35, 0]}>
        <planeGeometry args={[40, 30]} />
        <MeshReflectorMaterial
          color="#e8f3fb"
          roughness={0.5}
          metalness={0.1}
          mirror={0.7}
          blur={[300, 80]}
          mixBlur={1}
          mixStrength={7}
          resolution={768}
          depthScale={0.8}
          minDepthThreshold={0.4}
          maxDepthThreshold={1.3}
        />
      </mesh>

      <BackWall />

      <group scale={titleScale} position={[0, narrow ? 0.4 : 0.05, 0]}>
        <DeepText clock={clock} from={2.5} size={0.34} y={2.15} font="/fonts/montserrat-latin-700-normal.woff" front={MAROON} spacing={0.3}>
          WELCOME TO
        </DeepText>
        <DeepText clock={clock} from={3.0} size={0.8} y={1.15} font="/fonts/montserrat-latin-800-normal.woff" front={BLUE} spacing={-0.01}>
          {'Rathinam\nToastmasters Club'}
        </DeepText>
      </group>

      <Microphone clock={clock} />
      <Curtain side={-1} clock={clock} />
      <Curtain side={1} clock={clock} />

      {/* the valance across the top of the stage */}
      <mesh position={[0, 5.3, 0.9]}>
        <boxGeometry args={[22, 0.95, 0.5]} />
        <meshStandardMaterial color={BLUE} roughness={0.5} />
      </mesh>
      <mesh position={[0, 4.78, 1.16]}>
        <boxGeometry args={[22, 0.14, 0.06]} />
        <meshStandardMaterial color={YELLOW} roughness={0.35} />
      </mesh>

      <Confetti clock={clock} />
    </>
  );
};

interface WelcomeProps {
  onDone: () => void;
}

/** The opening scene: curtains part on a bright stage and the club's name appears in 3D. Then the app begins. */
const Welcome3D: React.FC<WelcomeProps> = ({ onDone }) => {
  const clock = useRef(0);
  const [leaving, setLeaving] = useState(false);
  const [ready, setReady] = useState(false);
  const [progress, setProgress] = useState(0);
  const finished = useRef(false);

  const finish = () => {
    if (finished.current) return;
    finished.current = true;
    setLeaving(true);
    try {
      sessionStorage.setItem(SEEN_KEY, '1');
    } catch {
      /* storage blocked: the scene simply plays again next time */
    }
    setTimeout(onDone, 800);
  };

  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wallStart = performance.now();
    const raf = { id: 0 };
    // The sequence follows the 3D scene's own clock, so a slow first frame (shader compile) can never cut it short.
    // A wall-clock cap makes sure it still ends on a very slow machine.
    const tick = () => {
      const sceneMs = clock.current * 1000;
      const wallMs = performance.now() - wallStart;
      setProgress(Math.min(sceneMs / AUTO_MS, 1));
      if (sceneMs > 3300) setReady(true);
      root.current?.setAttribute('data-scene-time', (clock.current).toFixed(2));
      if (sceneMs >= AUTO_MS || wallMs > 22000) finish();
      else raf.id = requestAnimationFrame(tick);
    };
    raf.id = requestAnimationFrame(tick);
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Enter' || ev.key === 'Escape' || ev.key === ' ') finish();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      cancelAnimationFrame(raf.id);
      window.removeEventListener('keydown', onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div ref={root} className={`welcome3d ${leaving ? 'is-leaving' : ''}`} role="dialog" aria-label="Welcome to Rathinam Toastmasters Club">
      <Canvas flat dpr={[1, 1.75]} camera={{ position: [0, 0.4, 9.4], fov: 46 }} gl={{ antialias: true }}>
        <Scene clock={clock} leaving={leaving} />
      </Canvas>

      <header className="welcome3d-brand">
        <img src="/assets/toastmasters-logo.png" alt="" />
        <span />
        <img src="/assets/rathinam-logo.png" alt="" />
      </header>

      <p className="welcome3d-sr">Welcome to Rathinam Toastmasters Club. Speak, lead, grow.</p>

      <footer className="welcome3d-foot">
        <p className="welcome3d-tag">Speak · Lead · Grow</p>
        <button type="button" className={`welcome3d-enter ${ready ? 'is-ready' : ''}`} onClick={finish} tabIndex={ready ? 0 : -1}>
          Enter the club
        </button>
        <div className="welcome3d-bar" aria-hidden="true">
          <span style={{ transform: `scaleX(${progress})` }} />
        </div>
      </footer>

      <button type="button" className="welcome3d-skip" onClick={finish}>
        Skip
      </button>
    </div>
  );
};

export default Welcome3D;
