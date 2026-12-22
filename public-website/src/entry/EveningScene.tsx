import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

/**
 * The entrance: dunes at dusk under an evening-blue sky, and one column of white light standing in the distance.
 * Everything is generated here (shaders and a few canvas gradients): no photographs, models or AI imagery.
 *
 * Scrolling (progress 0 → 1, written by EntryHero) carries the camera towards the light. The scene reads the progress
 * every frame, smoothed, so it glides rather than steps.
 */

export interface EntryProgress {
  /** Scroll progress through the entrance, 0 to 1. */
  p: number;
  /** Pointer position, -1 to 1 on each axis, for a little parallax. */
  mx: number;
  my: number;
}

const COLUMN = new THREE.Vector3(0, 0, -64);
const COLUMN_H = 42;

/* 2D simplex noise: Ian McEwan, Ashima Arts (MIT licence), https://github.com/ashima/webgl-noise */
const NOISE = /* glsl */ `
  vec3 permute(vec3 x) { return mod(((x * 34.0) + 1.0) * x, 289.0); }
  float snoise(vec2 v) {
    const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
    vec2 i = floor(v + dot(v, C.yy));
    vec2 x0 = v - i + dot(i, C.xx);
    vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
    vec4 x12 = x0.xyxy + C.xxzz;
    x12.xy -= i1;
    i = mod(i, 289.0);
    vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
    vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
    m = m * m;
    m = m * m;
    vec3 x = 2.0 * fract(p * C.www) - 1.0;
    vec3 h = abs(x) - 0.5;
    vec3 ox = floor(x + 0.5);
    vec3 a0 = x - ox;
    m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
    vec3 g;
    g.x = a0.x * x0.x + h.x * x0.y;
    g.yz = a0.yz * x12.xz + h.yz * x12.yw;
    return 130.0 * dot(m, g);
  }
`;

/* The evening palette (linear colour, before tone mapping). */
const SKY = /* glsl */ `
  const vec3 ZENITH = vec3(0.004, 0.010, 0.032);
  const vec3 MID = vec3(0.014, 0.036, 0.100);
  const vec3 HORIZON = vec3(0.075, 0.125, 0.240);
`;

/* ── Sky ──────────────────────────────────────────────────────────────── */
const skyVertex = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_Position = p.xyww;
  }
`;
const skyFragment = /* glsl */ `
  ${SKY}
  uniform vec3 uLightDir;
  varying vec3 vDir;
  float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
  void main() {
    vec3 d = normalize(vDir);
    float y = d.y;
    vec3 col = mix(HORIZON, MID, smoothstep(0.0, 0.2, y));
    col = mix(col, ZENITH, smoothstep(0.2, 0.85, y));
    if (y < 0.0) col = HORIZON * 0.85;
    // Light from the column scattering in the evening air.
    float g = max(dot(d, uLightDir), 0.0);
    col += vec3(0.78, 0.86, 1.0) * (pow(g, 160.0) * 0.55 + pow(g, 22.0) * 0.07 + pow(g, 4.0) * 0.018);
    // The first stars, only high in the sky.
    vec3 cell = floor(d * 620.0);
    float s = step(0.9982, hash(cell)) * smoothstep(0.22, 0.7, y);
    col += vec3(0.85, 0.9, 1.0) * s * (0.35 + 0.65 * hash(cell + 3.1));
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function Sky() {
  const uniforms = useMemo(
    () => ({ uLightDir: { value: new THREE.Vector3(COLUMN.x, COLUMN_H * 0.55, COLUMN.z).normalize() } }),
    [],
  );
  return (
    <mesh renderOrder={-1} frustumCulled={false}>
      <sphereGeometry args={[900, 48, 24]} />
      <shaderMaterial vertexShader={skyVertex} fragmentShader={skyFragment} uniforms={uniforms} side={THREE.BackSide} depthWrite={false} />
    </mesh>
  );
}

/* ── Dunes ────────────────────────────────────────────────────────────── */
const groundVertex = /* glsl */ `
  ${NOISE}
  uniform vec3 uColumn;
  varying vec3 vWorld;
  varying vec3 vNormal;
  float height(vec2 p) {
    float d = length(p - uColumn.xz);
    float dunes = snoise(p * 0.011) * 4.2 + snoise(p * 0.027 + vec2(3.1, 1.7)) * 1.7 + snoise(p * 0.065) * 0.45;
    dunes += sin(p.x * 0.022 + snoise(p * 0.008) * 2.4) * 1.3;
    float nearColumn = smoothstep(14.0, 70.0, d);
    float path = smoothstep(5.0, 42.0, abs(p.x));
    float h = dunes * mix(0.18, 1.0, nearColumn) * mix(0.3, 1.0, path);
    // Big dunes rising on the horizon.
    float far = smoothstep(110.0, 320.0, length(p - vec2(0.0, -40.0)));
    h += far * (16.0 + 14.0 * snoise(p * 0.004 + 7.0));
    return h - 0.6;
  }
  void main() {
    vec2 p = position.xz;
    float h = height(p);
    float e = 0.6;
    vec3 n = normalize(vec3(height(p - vec2(e, 0.0)) - height(p + vec2(e, 0.0)), 2.0 * e, height(p - vec2(0.0, e)) - height(p + vec2(0.0, e))));
    vec3 w = vec3(p.x, h, p.y);
    vWorld = w;
    vNormal = n;
    gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
  }
`;
const groundFragment = /* glsl */ `
  ${NOISE}
  ${SKY}
  uniform vec3 uColumn;
  uniform float uColumnH;
  uniform float uPulse;
  varying vec3 vWorld;
  varying vec3 vNormal;
  void main() {
    vec3 n = normalize(vNormal);
    float camDist = distance(cameraPosition, vWorld);
    // Wind ripples in the sand: fine, wavy ridges that fade with distance.
    float warp = snoise(vWorld.xz * 0.05) * 3.0;
    float r = snoise(vec2(vWorld.x * 0.85 + warp, vWorld.z * 0.22));
    float near = 1.0 - smoothstep(10.0, 90.0, camDist);
    n = normalize(n + vec3(r * 0.07, 0.0, r * 0.03) * near);

    vec3 sand = vec3(0.44, 0.45, 0.52);
    // Evening sky light from above, a little bounce from below.
    vec3 ambient = mix(vec3(0.008, 0.010, 0.020), vec3(0.030, 0.048, 0.100), n.y * 0.5 + 0.5);
    // Last light of dusk, low from the left, so the dunes keep their shape.
    vec3 key = vec3(0.045, 0.065, 0.14) * max(dot(n, normalize(vec3(-0.7, 0.35, -0.25))), 0.0);
    // The column: light from the nearest point on it.
    vec3 q = vec3(uColumn.x, clamp(vWorld.y, 0.0, uColumnH), uColumn.z);
    vec3 L = q - vWorld;
    float dist = length(L);
    float atten = 3.6 / (1.0 + pow(dist * 0.075, 2.0));
    vec3 light = vec3(1.0, 0.98, 0.95) * max(dot(n, L / dist), 0.0) * atten * uPulse;
    vec3 col = sand * (ambient + key + light);
    // A soft sheen on the sand facing the light.
    vec3 v = normalize(cameraPosition - vWorld);
    vec3 h = normalize(L / dist + v);
    col += vec3(0.9, 0.95, 1.0) * pow(max(dot(n, h), 0.0), 40.0) * atten * 0.06;
    // Evening haze towards the horizon.
    float fog = 1.0 - exp(-camDist * 0.0042);
    col = mix(col, HORIZON * 0.7, fog);
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function Dunes({ detail }: { detail: number }) {
  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(1400, 1400, detail, detail);
    g.rotateX(-Math.PI / 2);
    return g;
  }, [detail]);
  const uniforms = useMemo(
    () => ({ uColumn: { value: COLUMN.clone() }, uColumnH: { value: COLUMN_H }, uPulse: { value: 1 } }),
    [],
  );
  useFrame(({ clock }) => {
    uniforms.uPulse.value = 1 + Math.sin(clock.elapsedTime * 0.8) * 0.04;
  });
  return (
    <mesh geometry={geometry} frustumCulled={false}>
      <shaderMaterial vertexShader={groundVertex} fragmentShader={groundFragment} uniforms={uniforms} />
    </mesh>
  );
}

/* ── The column of light ──────────────────────────────────────────────── */
function gradientTexture(draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, w = 256, h = 256) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function LightColumn() {
  const glow = useRef<THREE.Mesh>(null);
  const textures = useMemo(() => {
    // A tall, soft halo: strong falloff across, gentle along its height.
    const halo = gradientTexture((g, w, h) => {
      const img = g.createImageData(w, h);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const dx = (x / (w - 1)) * 2 - 1;
          const dy = (y / (h - 1)) * 2 - 1;
          const across = Math.exp(-dx * dx * 22) * 0.75 + Math.exp(-dx * dx * 4) * 0.25;
          const along = Math.pow(Math.max(0, 1 - Math.abs(dy) ** 2.2), 1.4);
          const a = across * along;
          const i = (y * w + x) * 4;
          img.data[i] = 235;
          img.data[i + 1] = 243;
          img.data[i + 2] = 255;
          img.data[i + 3] = Math.round(a * 255);
        }
      }
      g.putImageData(img, 0, 0);
    }, 128, 256);
    const flare = gradientTexture((g, w, h) => {
      const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      r.addColorStop(0, 'rgba(255,255,255,1)');
      r.addColorStop(0.12, 'rgba(240,246,255,0.55)');
      r.addColorStop(0.4, 'rgba(200,220,255,0.12)');
      r.addColorStop(1, 'rgba(180,205,255,0)');
      g.fillStyle = r;
      g.fillRect(0, 0, w, h);
    });
    return { halo, flare };
  }, []);
  useEffect(() => () => { textures.halo.dispose(); textures.flare.dispose(); }, [textures]);

  // The halo always turns to face the camera (around the vertical axis only).
  useFrame(({ camera, clock }) => {
    const m = glow.current;
    if (!m) return;
    m.rotation.y = Math.atan2(camera.position.x - COLUMN.x, camera.position.z - COLUMN.z);
    (m.material as THREE.MeshBasicMaterial).opacity = 0.34 + Math.sin(clock.elapsedTime * 0.8) * 0.03;
  });

  return (
    <group position={COLUMN}>
      <mesh position={[0, COLUMN_H / 2, 0]}>
        <boxGeometry args={[2.6, COLUMN_H, 0.8]} />
        <meshBasicMaterial color={[2.4, 2.45, 2.55]} toneMapped={false} />
      </mesh>
      <mesh ref={glow} position={[0, COLUMN_H * 0.52, 0]}>
        <planeGeometry args={[30, COLUMN_H * 1.35]} />
        <meshBasicMaterial map={textures.halo} transparent opacity={0.34} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
      <sprite position={[0, 0.6, 0.6]} scale={[44, 11, 1]}>
        <spriteMaterial map={textures.flare} transparent opacity={0.55} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </sprite>
    </group>
  );
}

/* ── Dust in the light ────────────────────────────────────────────────── */
const dustVertex = /* glsl */ `
  uniform float uTime;
  uniform float uPixel;
  attribute float aSpeed;
  attribute float aSize;
  varying float vAlpha;
  void main() {
    vec3 p = position;
    p.y = mod(p.y + uTime * aSpeed, 34.0);
    p.x += sin(uTime * 0.3 + position.z) * 0.6;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = aSize * uPixel * (60.0 / -mv.z);
    float toColumn = length(p.xz - vec2(0.0, -64.0));
    vAlpha = (0.25 + 0.75 * (1.0 - smoothstep(4.0, 30.0, toColumn))) * smoothstep(0.0, 3.0, p.y) * (1.0 - smoothstep(26.0, 34.0, p.y));
  }
`;
const dustFragment = /* glsl */ `
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d) * vAlpha;
    gl_FragColor = vec4(vec3(0.92, 0.96, 1.0) * a, a);
  }
`;

function Dust({ count }: { count: number }) {
  const dpr = useThree((s) => s.viewport.dpr);
  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const speed = new Float32Array(count);
    const size = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 70;
      pos[i * 3 + 1] = Math.random() * 34;
      pos[i * 3 + 2] = -64 + (Math.random() - 0.5) * 90;
      speed[i] = 0.15 + Math.random() * 0.45;
      size[i] = 0.6 + Math.random() * 1.6;
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aSpeed', new THREE.BufferAttribute(speed, 1));
    g.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    return g;
  }, [count]);
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uPixel: { value: 1 } }), []);
  useFrame(({ clock }) => {
    uniforms.uTime.value = clock.elapsedTime;
    uniforms.uPixel.value = dpr;
  });
  return (
    <points geometry={geometry} frustumCulled={false}>
      <shaderMaterial vertexShader={dustVertex} fragmentShader={dustFragment} uniforms={uniforms} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  );
}

/* ── Camera ───────────────────────────────────────────────────────────── */
function CameraRig({ progress, still }: { progress: EntryProgress; still: boolean }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const s = useRef({ p: 0, mx: 0, my: 0 });
  const target = useMemo(() => new THREE.Vector3(), []);
  useFrame((_, dt) => {
    const k = 1 - Math.exp(-dt * (still ? 60 : 4.2));
    // With reduced motion the view stays put; the page simply fades to the light as you scroll.
    s.current.p += ((still ? 0 : progress.p) - s.current.p) * k;
    s.current.mx += ((still ? 0 : progress.mx) - s.current.mx) * (1 - Math.exp(-dt * 2.2));
    s.current.my += ((still ? 0 : progress.my) - s.current.my) * (1 - Math.exp(-dt * 2.2));
    const p = s.current.p;
    // Towards the light: steady at first, then drawn in.
    const e = p < 0.6 ? p * 0.9 : 0.54 + (p - 0.6) * 1.15;
    const z = 34 - e * 92;
    camera.position.set(s.current.mx * 1.4, 3.4 + e * 2.6 - s.current.my * 0.6, z);
    target.set(COLUMN.x + s.current.mx * 0.6, 11 + e * 6, COLUMN.z);
    camera.lookAt(target);
    camera.fov = 38 + e * 10;
    camera.updateProjectionMatrix();
  });
  return null;
}

function Ready({ onReady }: { onReady: () => void }) {
  useEffect(() => {
    let raf = requestAnimationFrame(() => (raf = requestAnimationFrame(onReady)));
    return () => cancelAnimationFrame(raf);
  }, [onReady]);
  return null;
}

export default function EveningScene({
  progress,
  active,
  still,
  onReady,
}: {
  progress: EntryProgress;
  /** False when the entrance is scrolled out of view: nothing is drawn. */
  active: boolean;
  /** Reduced motion: no parallax, no drift. */
  still: boolean;
  onReady: () => void;
}) {
  const small = typeof window !== 'undefined' && window.innerWidth < 700;
  return (
    <Canvas
      frameloop={active ? (still ? 'demand' : 'always') : 'never'}
      dpr={[1, small ? 1.5 : 1.75]}
      camera={{ fov: 38, near: 0.1, far: 2000, position: [0, 3.4, 34] }}
      gl={{ antialias: true, powerPreference: 'high-performance', stencil: false, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.0 }}
      aria-hidden="true"
    >
      <color attach="background" args={['#07101f']} />
      <Sky />
      <Dunes detail={small ? 220 : 340} />
      <LightColumn />
      {!still && <Dust count={small ? 260 : 520} />}
      <CameraRig progress={progress} still={still} />
      <Ready onReady={onReady} />
    </Canvas>
  );
}
