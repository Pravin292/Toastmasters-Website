import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import '../../styles/welcome.css';

/**
 * The opening: a Toastmasters meeting hall at night. The camera starts behind the audience and drifts toward a lit stage with
 * a wooden lectern and microphone in front of the club's emblem. When the visitor clicks "Enter the club" the camera
 * flies over the audience, past the lectern and through the emblem into the app.
 */

const FLIGHT_S = 3.4;

/** Read by the light beams and dust so they fade out as the camera flies through them (they are costly up close). */
const flightState = { p: 0 };
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1);
  return t * t * (3 - 2 * t);
};
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp01 = (n: number) => Math.min(Math.max(n, 0), 1);

/** Tiny deterministic random so the audience looks the same every time. */
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

// ---------- materials made in code (no downloads) ----------

function useWoodTexture() {
  return useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 1024;
    const g = c.getContext('2d')!;
    const r = rng(7);
    const plank = 128;
    for (let i = 0; i < 8; i++) {
      const base = 78 + r() * 26;
      g.fillStyle = `rgb(${base + 40},${base + 8},${base - 22})`;
      g.fillRect(0, i * plank, 1024, plank);
      for (let k = 0; k < 90; k++) {
        g.strokeStyle = `rgba(${40 + r() * 30},${12 + r() * 14},${4},${0.05 + r() * 0.09})`;
        g.lineWidth = 1 + r() * 2;
        g.beginPath();
        const y = i * plank + r() * plank;
        g.moveTo(0, y);
        g.bezierCurveTo(300, y + (r() - 0.5) * 14, 700, y + (r() - 0.5) * 14, 1024, y + (r() - 0.5) * 6);
        g.stroke();
      }
      g.fillStyle = 'rgba(0,0,0,0.55)';
      g.fillRect(0, i * plank, 1024, 2);
      const joint = r() * 900 + 60;
      g.fillRect(joint, i * plank, 2, plank);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(3, 2);
    t.anisotropy = 8;
    return t;
  }, []);
}

/** A soft round glow (used for the light behind the emblem and for dust motes). */
function useGlowTexture() {
  return useMemo(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d')!;
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.35, 'rgba(255,255,255,0.45)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }, []);
}

// ---------- the room ----------

const Curtain: React.FC<{ width: number; height: number; position: [number, number, number]; color: string; folds?: number; rotationY?: number }> = ({
  width,
  height,
  position,
  color,
  folds = 14,
  rotationY = 0,
}) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(width, height, 220, 1);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      p.setZ(i, Math.sin((x / width) * Math.PI * 2 * folds) * 0.22 + Math.sin((x / width) * Math.PI * 2 * folds * 2.3) * 0.04);
    }
    g.computeVertexNormals();
    return g;
  }, [width, height, folds]);
  return (
    <mesh geometry={geo} position={position} rotation={[0, rotationY, 0]} receiveShadow castShadow>
      <meshPhysicalMaterial color={color} roughness={0.8} sheen={1} sheenRoughness={0.45} sheenColor="#ff8aa0" side={THREE.DoubleSide} />
    </mesh>
  );
};

const Emblem: React.FC = () => {
  const [tm, rt] = useTexture(['/assets/toastmasters-logo.png', '/assets/rathinam-logo.png']);
  tm.colorSpace = rt.colorSpace = THREE.SRGBColorSpace;
  const halo = useRef<THREE.Mesh>(null);
  const glow = useGlowTexture();
  useFrame((s) => {
    if (halo.current) (halo.current.material as THREE.MeshBasicMaterial).opacity = 0.62 + Math.sin(s.clock.elapsedTime * 1.3) * 0.08;
  });
  return (
    <group position={[0, 4.2, -7.55]}>
      {/* a soft glow behind the emblem */}
      <mesh ref={halo} position={[0, -0.3, -0.05]}>
        <planeGeometry args={[11, 11]} />
        <meshBasicMaterial map={glow} color="#ffcf80" transparent opacity={0.62} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh>
        <planeGeometry args={[3.9, (3.9 * 295) / 337]} />
        <meshBasicMaterial map={tm} transparent toneMapped={false} />
      </mesh>
      <mesh position={[0, 3.05, 0]}>
        <planeGeometry args={[4.2, (4.2 * 203) / 1024]} />
        <meshBasicMaterial map={rt} transparent toneMapped={false} />
      </mesh>
    </group>
  );
};

const Lectern: React.FC = () => {
  const wood = useWoodTexture();
  return (
    <group position={[0, 0.3, -2.6]}>
      <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.05, 1.0, 0.68]} />
        <meshStandardMaterial map={wood} roughness={0.38} metalness={0.05} />
      </mesh>
      {/* sloped reading surface */}
      <mesh position={[0, 1.04, 0.02]} rotation={[-0.32, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.18, 0.07, 0.8]} />
        <meshStandardMaterial map={wood} roughness={0.3} />
      </mesh>
      {/* brass trim */}
      <mesh position={[0, 0.98, 0.37]} castShadow>
        <boxGeometry args={[1.08, 0.04, 0.03]} />
        <meshStandardMaterial color="#c9a24b" metalness={1} roughness={0.28} />
      </mesh>
      {/* emblem plate on the front */}
      <mesh position={[0, 0.5, 0.345]}>
        <circleGeometry args={[0.26, 48]} />
        <meshStandardMaterial color="#0c2d4f" roughness={0.35} metalness={0.4} />
      </mesh>
      <mesh position={[0, 0.5, 0.348]}>
        <ringGeometry args={[0.26, 0.29, 48]} />
        <meshStandardMaterial color="#c9a24b" metalness={1} roughness={0.25} />
      </mesh>
      {/* microphone: stand, gooseneck and capsule */}
      <group position={[-0.28, 1.1, 0.1]} rotation={[-0.32, 0, 0]}>
        <mesh position={[0, 0.02, 0]} castShadow>
          <cylinderGeometry args={[0.07, 0.085, 0.03, 32]} />
          <meshStandardMaterial color="#14161a" metalness={0.9} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.2, 0]} castShadow>
          <cylinderGeometry args={[0.009, 0.009, 0.38, 12]} />
          <meshStandardMaterial color="#cfd3d8" metalness={1} roughness={0.2} />
        </mesh>
        <mesh position={[0.05, 0.4, 0.04]} rotation={[0.9, 0, -0.5]} castShadow>
          <cylinderGeometry args={[0.009, 0.009, 0.14, 12]} />
          <meshStandardMaterial color="#cfd3d8" metalness={1} roughness={0.2} />
        </mesh>
        <mesh position={[0.1, 0.45, 0.1]} rotation={[1.2, 0, -0.6]} castShadow>
          <capsuleGeometry args={[0.032, 0.09, 8, 24]} />
          <meshStandardMaterial color="#1b1d22" metalness={0.85} roughness={0.32} />
        </mesh>
      </group>
      {/* a glass of water, because there always is one */}
      <mesh position={[0.36, 1.13, -0.02]} castShadow>
        <cylinderGeometry args={[0.04, 0.032, 0.1, 24]} />
        <meshPhysicalMaterial color="#cfe9ff" roughness={0.05} transparent opacity={0.55} />
      </mesh>
    </group>
  );
};

const SHIRTS = ['#2c3f5c', '#5a2433', '#3b3f4a', '#34546f', '#6b5340', '#262d3a'];
const HAIR = ['#1d1713', '#2e2018', '#46301f', '#0f0c0a', '#5a4430', '#2a2a30'];

const Audience: React.FC = () => {
  const seats = useRef<THREE.InstancedMesh>(null);
  const backs = useRef<THREE.InstancedMesh>(null);
  const heads = useRef<THREE.InstancedMesh>(null);
  const bodies = useRef<THREE.InstancedMesh>(null);
  // where each person sits, kept so they can sway a little without being rebuilt
  const people = useRef<{ x: number; z: number; hy: number; phase: number; lean: number }[]>([]);
  const tmp = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => {
    const r = rng(42);
    const m = new THREE.Object3D();
    const c = new THREE.Color();
    let s = 0;
    let h = 0;
    for (let row = 0; row < 7; row++) {
      const z = 4.2 + row * 1.15;
      const count = 17;
      for (let i = 0; i < count; i++) {
        const x = (i - (count - 1) / 2) * 0.82 + (Math.abs(i - 8) > 3 ? (i < 8 ? -0.7 : 0.7) : 0); // an aisle either side
        m.rotation.set(0, 0, 0);
        m.scale.set(1, 1, 1);
        m.position.set(x, 0.43, z);
        m.updateMatrix();
        seats.current!.setMatrixAt(s, m.matrix);
        m.position.set(x, 0.78, z + 0.22);
        m.updateMatrix();
        backs.current!.setMatrixAt(s, m.matrix);
        s++;
        if (r() < 0.7) {
          people.current[h] = { x: x + (r() - 0.5) * 0.08, z, hy: 1.02 + r() * 0.12, phase: r() * Math.PI * 2, lean: (r() - 0.5) * 0.06 };
          heads.current!.setColorAt(h, c.set(HAIR[Math.floor(r() * HAIR.length)]));
          bodies.current!.setColorAt(h, c.set(SHIRTS[Math.floor(r() * SHIRTS.length)]));
          h++;
        }
      }
    }
    [seats, backs].forEach((ref) => {
      ref.current!.count = s;
      ref.current!.instanceMatrix.needsUpdate = true;
    });
    [heads, bodies].forEach((ref) => {
      ref.current!.count = h;
      if (ref.current!.instanceColor) ref.current!.instanceColor.needsUpdate = true;
    });
  }, []);

  // The audience breathes and shifts a little: a slow sway, never the same for two people.
  useFrame((state) => {
    if (flightState.p > 0.6 || !heads.current || !bodies.current) return;
    const t = state.clock.elapsedTime;
    const list = people.current;
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      const sway = Math.sin(t * 0.7 + p.phase) * 0.012 + p.lean;
      const bob = Math.sin(t * 1.1 + p.phase * 1.7) * 0.01;
      tmp.rotation.set(0, 0, 0);
      tmp.scale.set(1, 1.08, 1);
      tmp.position.set(p.x + sway, p.hy + bob, p.z + 0.02);
      tmp.updateMatrix();
      heads.current.setMatrixAt(i, tmp.matrix);
      tmp.scale.set(1.45, 1, 0.75);
      tmp.position.set(p.x + sway * 0.6, 0.78 + bob * 0.5, p.z + 0.04);
      tmp.updateMatrix();
      bodies.current.setMatrixAt(i, tmp.matrix);
    }
    heads.current.instanceMatrix.needsUpdate = true;
    bodies.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      <instancedMesh ref={seats} args={[undefined, undefined, 130]} castShadow receiveShadow>
        <boxGeometry args={[0.52, 0.08, 0.5]} />
        <meshStandardMaterial color="#4a1a2a" roughness={0.7} />
      </instancedMesh>
      <instancedMesh ref={backs} args={[undefined, undefined, 130]} castShadow receiveShadow>
        <boxGeometry args={[0.52, 0.62, 0.07]} />
        <meshStandardMaterial color="#5a2033" roughness={0.7} />
      </instancedMesh>
      <instancedMesh ref={heads} args={[undefined, undefined, 130]}>
        <sphereGeometry args={[0.095, 20, 16]} />
        <meshStandardMaterial color="#ffffff" roughness={0.85} />
      </instancedMesh>
      <instancedMesh ref={bodies} args={[undefined, undefined, 130]}>
        <capsuleGeometry args={[0.15, 0.16, 6, 16]} />
        <meshStandardMaterial color="#ffffff" roughness={0.95} />
      </instancedMesh>
    </group>
  );
};

/**
 * Things near the camera, so the hall has depth: the backs of a few heads at the bottom edge of the frame,
 * and out-of-focus lights drifting past. Both fade away once the flight starts.
 */
const Foreground: React.FC = () => {
  const glow = useGlowTexture();
  const bokeh = useRef<THREE.Points>(null);
  const silhouettes = useRef<THREE.Group>(null);
  const { positions, phases } = useMemo(() => {
    const r = rng(21);
    const n = 26;
    const p = new Float32Array(n * 3);
    const ph = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      p[i * 3] = (r() - 0.5) * 10;
      p[i * 3 + 1] = 0.6 + r() * 4.6;
      p[i * 3 + 2] = 8.6 + r() * 3.4;
      ph[i] = r() * Math.PI * 2;
    }
    return { positions: p, phases: ph };
  }, []);
  const heads = useMemo(() => {
    const r = rng(5);
    return [-4.2, -2.6, -1.1, 0.9, 2.5, 4.1].map((x) => ({ x: x + (r() - 0.5) * 0.5, y: 0.55 + r() * 0.35, s: 1.5 + r() * 0.5 }));
  }, []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const fade = 1 - smooth(0.05, 0.3, flightState.p);
    if (silhouettes.current) silhouettes.current.visible = fade > 0.01;
    if (bokeh.current) {
      const mat = bokeh.current.material as THREE.PointsMaterial;
      mat.opacity = 0.32 * fade * (0.8 + Math.sin(t * 0.6) * 0.2);
      bokeh.current.position.x = Math.sin(t * 0.12) * 0.5;
      bokeh.current.position.y = Math.sin(t * 0.17) * 0.12;
      bokeh.current.visible = fade > 0.01;
    }
  });

  return (
    <group>
      <group ref={silhouettes}>
        {heads.map((h, i) => (
          <group key={i} position={[h.x, h.y, 12.7]}>
            <mesh position={[0, 0.32 * h.s, 0]}>
              <sphereGeometry args={[0.2 * h.s, 24, 18]} />
              <meshStandardMaterial color="#0a0a0e" roughness={0.9} />
            </mesh>
            <mesh position={[0, -0.12 * h.s, 0]} scale={[1.9, 1, 0.8]}>
              <capsuleGeometry args={[0.26 * h.s, 0.4 * h.s, 6, 18]} />
              <meshStandardMaterial color="#0a0c12" roughness={0.95} />
            </mesh>
          </group>
        ))}
      </group>
      <points ref={bokeh}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" array={positions} count={positions.length / 3} itemSize={3} />
          <bufferAttribute attach="attributes-aPhase" array={phases} count={phases.length} itemSize={1} />
        </bufferGeometry>
        <pointsMaterial map={glow} color="#ffd9a0" size={1.1} transparent opacity={0.3} depthWrite={false} blending={THREE.AdditiveBlending} sizeAttenuation />
      </points>
    </group>
  );
};

/** The pool of light the spot throws on the boards of the stage. */
const StagePool: React.FC = () => {
  const glow = useGlowTexture();
  return (
    <mesh position={[0, 0.32, -2.6]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[7.5, 4.2]} />
      <meshBasicMaterial map={glow} color="#ffd9a0" transparent opacity={0.5} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
    </mesh>
  );
};

/** A visible shaft of light: a cone that fades with distance from the lamp and glows at its edges. */
const Beam: React.FC<{ position: [number, number, number]; target: [number, number, number]; color: string; radius?: number; strength?: number }> = ({
  position,
  target,
  color,
  radius = 2.4,
  strength = 0.2,
}) => {
  const group = useRef<THREE.Group>(null);
  const length = useMemo(() => new THREE.Vector3(...position).distanceTo(new THREE.Vector3(...target)), [position, target]);
  useEffect(() => {
    const g = group.current!;
    g.position.set(...position);
    g.lookAt(...target);
  }, [position, target]);
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        uniforms: { uColor: { value: new THREE.Color(color) }, uStrength: { value: strength } },
        vertexShader: `varying vec3 vN; varying vec3 vV; varying float vH;
          void main(){ vec4 wp = modelMatrix * vec4(position,1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - wp.xyz); vH = 1.0 - uv.y; gl_Position = projectionMatrix * viewMatrix * wp; }`,
        fragmentShader: `uniform vec3 uColor; uniform float uStrength; varying vec3 vN; varying vec3 vV; varying float vH;
          void main(){ float f = pow(abs(dot(normalize(vN), normalize(vV))), 1.6); float fall = pow(1.0 - vH, 1.2); gl_FragColor = vec4(uColor, f * fall * uStrength); }`,
      }),
    [color, strength],
  );
  useFrame(() => {
    mat.uniforms.uStrength.value = strength * (1 - smooth(0.35, 0.75, flightState.p));
    if (group.current) group.current.visible = flightState.p < 0.78;
  });
  return (
    <group ref={group}>
      {/* after lookAt the group's +Z axis points at the target: lay the cone along it with its apex at the lamp */}
      <mesh position={[0, 0, length / 2]} rotation={[Math.PI / 2, 0, 0]} material={mat}>
        <coneGeometry args={[radius, length, 56, 1, true]} />
      </mesh>
    </group>
  );
};

/** Dust motes drifting through the light. */
const Dust: React.FC = () => {
  const ref = useRef<THREE.Points>(null);
  const glow = useGlowTexture();
  const { positions, speeds } = useMemo(() => {
    const r = rng(9);
    const n = 320;
    const p = new Float32Array(n * 3);
    const s = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      p[i * 3] = (r() - 0.5) * 12;
      p[i * 3 + 1] = r() * 8;
      p[i * 3 + 2] = -7 + r() * 17;
      s[i] = 0.04 + r() * 0.1;
    }
    return { positions: p, speeds: s };
  }, []);
  useFrame((_, dt) => {
    if (flightState.p > 0.6) {
      ref.current!.visible = false;
      return;
    }
    const a = ref.current!.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < speeds.length; i++) {
      let y = a.getY(i) - speeds[i] * dt;
      if (y < 0) y = 8;
      a.setY(i, y);
      a.setX(i, a.getX(i) + Math.sin(performance.now() / 4000 + i) * 0.0015);
    }
    a.needsUpdate = true;
  });
  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" array={positions} count={positions.length / 3} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial map={glow} color="#ffe6b8" size={0.07} transparent opacity={0.55} depthWrite={false} blending={THREE.AdditiveBlending} sizeAttenuation />
    </points>
  );
};

const Hall: React.FC = () => {
  const wood = useWoodTexture();
  const { scene, gl } = useThree();
  useEffect(() => {
    // image-based light so metal and varnish have something real to reflect (built in code, nothing is downloaded)
    const pm = new THREE.PMREMGenerator(gl);
    const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.22;
    scene.background = new THREE.Color('#05070d');
    scene.fog = new THREE.FogExp2('#070a14', 0.028);
    return () => {
      env.dispose();
      pm.dispose();
    };
  }, [gl, scene]);

  // The hall never moves, so its shadows are drawn once instead of every frame, and every material and texture is
  // prepared up front so nothing has to be compiled or uploaded in the middle of the fly-in.
  const frames = useRef(0);
  useFrame(({ gl: renderer, scene: sc, camera }) => {
    frames.current++;
    if (frames.current === 2) {
      renderer.compile(sc, camera);
    }
    if (frames.current === 4) {
      renderer.shadowMap.autoUpdate = false;
      renderer.shadowMap.needsUpdate = true;
    }
  });

  return (
    <group>
      {/* lights: a warm key on the lectern, a maroon wash and a blue wash on the curtains, a rim from behind */}
      <hemisphereLight args={['#33466e', '#241018', 0.55]} />
      <spotLight position={[0, 9.5, 2.5]} angle={0.34} penumbra={0.55} intensity={900} distance={26} color="#ffe2b0" castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.0004} target-position={[0, 0.5, -2.6]} />
      <spotLight position={[-7, 8, -2]} angle={0.5} penumbra={0.9} intensity={420} distance={24} color="#ff3b5c" target-position={[-4.5, 2.5, -7.5]} />
      <spotLight position={[7, 8, -2]} angle={0.5} penumbra={0.9} intensity={420} distance={24} color="#2f8dff" target-position={[4.5, 2.5, -7.5]} />
      <spotLight position={[0, 7, -9]} angle={0.9} penumbra={1} intensity={260} distance={22} color="#ffd9a0" target-position={[0, 1.4, 4]} />
      <pointLight position={[0, 5.5, 8]} intensity={46} distance={20} color="#9db4e6" />
      <pointLight position={[0, 3.2, 12.4]} intensity={9} distance={9} color="#ffb870" />

      {/* floor of the hall and the raised stage */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[60, 60]} />
        <meshStandardMaterial color="#1c0e14" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.15, -3.4]} receiveShadow castShadow>
        <boxGeometry args={[17, 0.3, 9.4]} />
        <meshStandardMaterial map={wood} roughness={0.3} metalness={0.05} envMapIntensity={1.4} />
      </mesh>
      <mesh position={[0, 0.27, 1.33]}>
        <boxGeometry args={[17, 0.03, 0.05]} />
        <meshBasicMaterial color="#ffcb6b" toneMapped={false} />
      </mesh>

      {/* walls and curtains */}
      <mesh position={[0, 5, -8]} receiveShadow>
        <planeGeometry args={[40, 14]} />
        <meshStandardMaterial color="#0b1f3a" roughness={0.9} />
      </mesh>
      <Curtain width={7.6} height={9.4} position={[-6.6, 4.7, -7.35]} color="#7a1226" />
      <Curtain width={7.6} height={9.4} position={[6.6, 4.7, -7.35]} color="#7a1226" />
      <Curtain width={7} height={9.4} position={[-10.7, 4.7, -3.4]} color="#5d0f1f" rotationY={Math.PI / 2} folds={12} />
      <Curtain width={7} height={9.4} position={[10.7, 4.7, -3.4]} color="#5d0f1f" rotationY={-Math.PI / 2} folds={12} />
      <mesh position={[0, 9.3, -7.3]}>
        <boxGeometry args={[18, 0.9, 0.3]} />
        <meshPhysicalMaterial color="#5d0f1f" roughness={0.8} sheen={1} sheenColor="#ff8aa0" />
      </mesh>

      <Emblem />
      <Lectern />
      <Audience />
      <StagePool />
      <Foreground />

      <Beam position={[0, 9.5, 2.5]} target={[0, 0.3, -2.6]} color="#ffe2b0" radius={2.6} strength={0.17} />
      <Beam position={[-7, 8, -2]} target={[-4.5, 0.3, -6]} color="#ff4a68" radius={1.9} strength={0.1} />
      <Beam position={[7, 8, -2]} target={[4.5, 0.3, -6]} color="#3f94ff" radius={1.9} strength={0.1} />
      <Dust />
    </group>
  );
};

// ---------- camera ----------

const smoothPointer = { x: 0, y: 0 };

const flightPath = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 2.45, 11.6),
  new THREE.Vector3(0.1, 2.95, 7.2),
  new THREE.Vector3(0.45, 2.25, 1.4),
  new THREE.Vector3(0.3, 1.9, -3.7),
  new THREE.Vector3(0, 2.4, -7.2),
]);

const Rig: React.FC<{ enteredAt: React.MutableRefObject<number | null>; onProgress: (p: number) => void }> = ({ enteredAt, onProgress }) => {
  const look = useMemo(() => new THREE.Vector3(), []);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const cam = state.camera as THREE.PerspectiveCamera;
    if (enteredAt.current === null) {
      // a slow drift in from the back of the hall
      const p = ease(clamp01(t / 9));
      // the camera also leans toward the pointer, eased so it never snaps
      const px = state.pointer.x;
      const py = state.pointer.y;
      smoothPointer.x += (px - smoothPointer.x) * 0.05;
      smoothPointer.y += (py - smoothPointer.y) * 0.05;
      cam.position.set(Math.sin(t * 0.25) * 0.18 + smoothPointer.x * 0.9, 2.45 + Math.sin(t * 0.3) * 0.03 + smoothPointer.y * 0.25, 14.4 - p * 2.8);
      look.set(smoothPointer.x * -0.6, 2.4 - p * 0.15 + smoothPointer.y * 0.2, -5);
      cam.lookAt(look);
      cam.fov = 42;
    } else {
      const p = clamp01((t - enteredAt.current) / FLIGHT_S);
      const e = ease(p);
      flightState.p = p;
      flightPath.getPoint(e, cam.position);
      look.set(0, 2.5 + e * 1.7, -8 - e * 3);
      cam.lookAt(look);
      cam.fov = 42 + e * 26; // the world stretches as we speed up
      onProgress(p);
    }
    cam.updateProjectionMatrix();
  });
  return null;
};

interface WelcomeProps {
  onDone: () => void;
  /** Called when the flight ends: the app can mount now, hidden under the final fade. */
  onReveal?: () => void;
}

const Welcome3D: React.FC<WelcomeProps> = ({ onDone, onReveal }) => {
  const [phase, setPhase] = useState<'intro' | 'flying' | 'gone'>('intro');
  const [ready, setReady] = useState(false);
  const flashRef = useRef<HTMLDivElement>(null);
  const enteredAt = useRef<number | null>(null);
  const clockRef = useRef<THREE.Clock | null>(null);
  const done = useRef(false);

  useEffect(() => {
    const t = setTimeout(() => setReady(true), 3200);
    return () => clearTimeout(t);
  }, []);

  const enter = () => {
    if (phase !== 'intro') return;
    setPhase('flying');
    enteredAt.current = clockRef.current ? clockRef.current.elapsedTime : 0;
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') enter();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  // Called every frame during the flight: it touches the DOM directly, so React does not re-render 60 times a second.
  const progress = (p: number) => {
    if (flashRef.current) flashRef.current.style.opacity = String(clamp01((p - 0.62) / 0.38));
    if (p >= 1 && !done.current) {
      done.current = true;
      onReveal?.();
      setPhase('gone');
      setTimeout(onDone, 800);
    }
  };

  return (
    <div className={`welcome3d welcome-real ${phase === 'gone' ? 'is-leaving' : ''} ${phase === 'flying' ? 'is-flying' : ''}`} role="dialog" aria-label="Welcome to Rathinam Toastmasters Club">
      <Canvas
        shadows
        dpr={[1, 1.5]}
        camera={{ position: [0, 2.45, 14.4], fov: 42, near: 0.1, far: 80 }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        onCreated={({ clock }) => {
          clockRef.current = clock;
        }}
        style={{ position: 'absolute', inset: 0 }}
      >
        <Suspense fallback={null}>
          <Hall />
          <Rig enteredAt={enteredAt} onProgress={progress} />
        </Suspense>
      </Canvas>

      <div className="welcome-vignette" aria-hidden="true" />
      <div ref={flashRef} className="welcome-flash" aria-hidden="true" />


      <div className="welcome-lights" aria-hidden="true">
        <i className="green" />
        <i className="yellow" />
        <i className="red" />
      </div>
      <div className="welcome-grain" aria-hidden="true" />

      <h1 className="welcome-name" aria-label="Welcome to Rathinam Toastmasters Club">
        <span className="welcome-name-small" aria-hidden="true">Welcome to</span>
        <span className="welcome-name-word" aria-hidden="true">
          {'Rathinam Toastmasters Club'.split(' ').map((word, wi, words) => (
            <span className="welcome-word" key={wi}>
              {word.split('').map((ch, ci) => (
                <span className="welcome-char" key={ci} style={{ animationDelay: `${1.5 + (words.slice(0, wi).join(' ').length + ci) * 0.035}s` }}>
                  {ch}
                </span>
              ))}
            </span>
          ))}
        </span>
        <span className="welcome-name-tag" style={{ animationDelay: '2.7s' }} aria-hidden="true">Speak with confidence. Lead with purpose.</span>
      </h1>

      <button
        type="button"
        className="welcome3d-skip"
        onClick={() => {
          if (done.current) return;
          done.current = true;
          onReveal?.();
          setPhase('gone');
          setTimeout(onDone, 500);
        }}
      >
        Skip
      </button>

      <footer className="welcome3d-foot">
        <button type="button" className={`welcome3d-enter ${ready && phase === 'intro' ? 'is-ready' : ''}`} onClick={enter} tabIndex={ready && phase === 'intro' ? 0 : -1}>
          Enter the club
        </button>
      </footer>
    </div>
  );
};

export default Welcome3D;
