import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import '../../styles/welcome.css';

const BLUE = '#004165';
const SKY = '#2aa0e0';
const MAROON = '#772432';
const YELLOW = '#f2df74';
const AUTO_MS = 6500;

/** Latitude and longitude lines drawn over the globe. */
function graticule(radius: number): THREE.BufferGeometry {
  const pts: number[] = [];
  const seg = 64;
  for (let lat = -60; lat <= 60; lat += 30) {
    const phi = (lat * Math.PI) / 180;
    for (let i = 0; i < seg; i++) {
      const a = (i / seg) * Math.PI * 2;
      const b = ((i + 1) / seg) * Math.PI * 2;
      pts.push(radius * Math.cos(phi) * Math.cos(a), radius * Math.sin(phi), radius * Math.cos(phi) * Math.sin(a));
      pts.push(radius * Math.cos(phi) * Math.cos(b), radius * Math.sin(phi), radius * Math.cos(phi) * Math.sin(b));
    }
  }
  for (let lon = 0; lon < 180; lon += 30) {
    const t = (lon * Math.PI) / 180;
    for (let i = 0; i < seg; i++) {
      const a = (i / seg) * Math.PI * 2;
      const b = ((i + 1) / seg) * Math.PI * 2;
      pts.push(radius * Math.cos(a) * Math.cos(t), radius * Math.sin(a), radius * Math.cos(a) * Math.sin(t));
      pts.push(radius * Math.cos(b) * Math.cos(t), radius * Math.sin(b), radius * Math.cos(b) * Math.sin(t));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  return g;
}

const Globe: React.FC<{ leaving: boolean }> = ({ leaving }) => {
  const spin = useRef<THREE.Group>(null);
  const ring = useRef<THREE.Group>(null);
  const lines = useMemo(() => graticule(1.512), []);
  const scale = useRef(0.2);

  useFrame((state, dt) => {
    const d = Math.min(dt, 0.05);
    if (spin.current) spin.current.rotation.y += d * 0.9;
    if (ring.current) ring.current.rotation.z += d * 0.45;
    // grows in at the start, and swells away when the scene is leaving
    const target = leaving ? 3.2 : 1;
    scale.current += (target - scale.current) * Math.min(1, d * (leaving ? 3 : 3.2));
    state.scene.scale.setScalar(scale.current);
  });

  return (
    <group position={[0, 0.7, 0]} rotation={[0.3, 0, -0.2]}>
      <group ref={spin}>
        <mesh>
          <sphereGeometry args={[1.5, 64, 48]} />
          <meshBasicMaterial color={SKY} />
        </mesh>
        <lineSegments geometry={lines}>
          <lineBasicMaterial color="#ffffff" transparent opacity={0.85} />
        </lineSegments>
        {/* the Toastmasters logo is a globe: a few markers stand for clubs around the world */}
        {[[0.6, 0.4], [2.1, -0.3], [3.6, 0.7], [4.9, 0.1], [5.7, -0.6]].map(([lon, lat], i) => {
          const r = 1.53;
          return (
            <mesh key={i} position={[r * Math.cos(lat) * Math.cos(lon), r * Math.sin(lat), r * Math.cos(lat) * Math.sin(lon)]}>
              <sphereGeometry args={[0.07, 16, 16]} />
              <meshBasicMaterial color={i % 2 ? YELLOW : MAROON} />
            </mesh>
          );
        })}
      </group>
      <group ref={ring} rotation={[1.0, 0, 0]}>
        <mesh>
          <torusGeometry args={[2.15, 0.045, 12, 120]} />
          <meshBasicMaterial color={YELLOW} />
        </mesh>
        <mesh position={[2.15, 0, 0]}>
          <sphereGeometry args={[0.15, 24, 24]} />
          <meshBasicMaterial color={MAROON} />
        </mesh>
      </group>
      <mesh rotation={[1.0, 0, 0]}>
        <torusGeometry args={[2.55, 0.02, 12, 120]} />
        <meshBasicMaterial color={BLUE} />
      </mesh>
    </group>
  );
};

interface WelcomeProps {
  onDone: () => void;
}

const WORDS = ['Rathinam', 'Toastmasters', 'Club'];

/** The opening: a turning globe, and the club's name. Then the login page. */
const Welcome3D: React.FC<WelcomeProps> = ({ onDone }) => {
  const [leaving, setLeaving] = useState(false);
  const [ready, setReady] = useState(false);
  const finished = useRef(false);

  const finish = () => {
    if (finished.current) return;
    finished.current = true;
    setLeaving(true);
    setTimeout(onDone, 800);
  };

  useEffect(() => {
    const t1 = setTimeout(() => setReady(true), 2600);
    const t2 = setTimeout(finish, AUTO_MS);
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Enter' || ev.key === 'Escape' || ev.key === ' ') finish();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      window.removeEventListener('keydown', onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className={`welcome3d welcome-globe ${leaving ? 'is-leaving' : ''}`} role="dialog" aria-label="Welcome to Rathinam Toastmasters Club">
      <Canvas flat dpr={[1, 1.75]} camera={{ position: [0, 0, 7.4], fov: 40 }} gl={{ antialias: true, alpha: true }} style={{ position: 'absolute', inset: 0 }}>
        <Globe leaving={leaving} />
      </Canvas>

      <header className="welcome3d-brand">
        <img src="/assets/toastmasters-logo.png" alt="" />
        <span />
        <img src="/assets/rathinam-logo.png" alt="" />
      </header>

      <h1 className="welcome-name" aria-label="Rathinam Toastmasters Club">
        <span className="welcome-name-small">Welcome to</span>
        {WORDS.map((w, i) => (
          <span key={w} className="welcome-name-word" style={{ animationDelay: `${0.5 + i * 0.35}s` }}>
            {w}
          </span>
        ))}
      </h1>

      <footer className="welcome3d-foot">
        <button type="button" className={`welcome3d-enter ${ready ? 'is-ready' : ''}`} onClick={finish} tabIndex={ready ? 0 : -1}>
          Enter the club
        </button>
        <div className="welcome3d-bar" aria-hidden="true">
          <span style={{ animation: `welcome-bar ${AUTO_MS}ms linear forwards` }} />
        </div>
      </footer>

      <button type="button" className="welcome3d-skip" onClick={finish}>
        Skip
      </button>
    </div>
  );
};

export default Welcome3D;
