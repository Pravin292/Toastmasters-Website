import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';
import type { IntroClock } from '../clock';
import { EARTH, MOON, SPACE, YEAR } from './planets';
import { EARTH_TILT, type Journey } from './journey';
import { PlanetLabel } from './Bodies';

/**
 * Day side: NASA Blue Marble Next Generation. Night side: NASA Black Marble city lights, shown only where the Sun
 * has set, with a soft terminator. A faint specular glint on the oceans (where the imagery is blue) adds the sheen
 * the eye expects of water seen from orbit.
 */
const earthVertex = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vPosW;
  void main() {
    vUv = uv;
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vec4 w = modelMatrix * vec4(position, 1.0);
    vPosW = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

const earthFragment = /* glsl */ `
  uniform sampler2D dayMap;
  uniform sampler2D nightMap;
  uniform vec3 sunPos;
  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vPosW;
  void main() {
    vec3 n = normalize(vNormalW);
    vec3 l = normalize(sunPos - vPosW);
    vec3 v = normalize(cameraPosition - vPosW);
    float d = dot(n, l);
    vec3 day = texture2D(dayMap, vUv).rgb;
    vec3 night = texture2D(nightMap, vUv).rgb;
    float daylight = smoothstep(-0.08, 0.22, d);
    vec3 lit = day * (0.015 + 1.05 * max(d, 0.0));
    float ocean = smoothstep(0.02, 0.12, day.b - day.r);
    vec3 h = normalize(l + v);
    lit += vec3(0.9, 0.93, 1.0) * pow(max(dot(n, h), 0.0), 60.0) * ocean * 0.22 * step(0.0, d);
    vec3 lights = pow(night, vec3(1.4)) * vec3(1.0, 0.86, 0.66) * 1.6 * (1.0 - smoothstep(-0.25, 0.05, d));
    gl_FragColor = vec4(lit * daylight + lights + day * 0.004, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/** A thin limb of atmosphere, brighter on the lit side. Back faces only, so it reads as a halo, not a skin. */
const atmoVertex = /* glsl */ `
  varying vec3 vNormalW;
  varying vec3 vPosW;
  void main() {
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vec4 w = modelMatrix * vec4(position, 1.0);
    vPosW = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;
const atmoFragment = /* glsl */ `
  uniform vec3 sunPos;
  uniform vec3 centre;
  varying vec3 vNormalW;
  varying vec3 vPosW;
  void main() {
    vec3 v = normalize(cameraPosition - vPosW);
    float rim = pow(1.0 - abs(dot(normalize(vNormalW), v)), 5.0);
    float lit = smoothstep(-0.35, 0.6, dot(normalize(vPosW - centre), normalize(sunPos - centre)));
    vec3 col = vec3(0.36, 0.6, 1.0) * rim * lit * 0.75;
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function Earth({ clock, journey }: { clock: IntroClock; journey: Journey }) {
  const [day, night, clouds, moonMap] = useTexture([
    SPACE + 'earth-day.jpg',
    SPACE + 'earth-night.jpg',
    SPACE + 'earth-clouds.jpg',
    SPACE + MOON.texture,
  ]);
  for (const t of [day, night, moonMap]) t.colorSpace = THREE.SRGBColorSpace;
  day.anisotropy = 8;

  const group = useRef<THREE.Group>(null);
  const surface = useRef<THREE.Mesh>(null);
  const cloudMesh = useRef<THREE.Mesh>(null);
  const moon = useRef<THREE.Mesh>(null);
  const pos = useMemo(() => new THREE.Vector3(), []);

  const uniforms = useMemo(
    () => ({ dayMap: { value: day }, nightMap: { value: night }, sunPos: { value: new THREE.Vector3(0, 0, 0) } }),
    [day, night],
  );
  const atmoUniforms = useMemo(() => ({ sunPos: { value: new THREE.Vector3() }, centre: { value: new THREE.Vector3() } }), []);

  useFrame(({ camera }) => {
    const t = clock.t;
    journey.earthPosition(t, pos);
    group.current?.position.copy(pos);
    atmoUniforms.centre.value.copy(pos);
    const spin = journey.earthSpin(t);
    if (surface.current) surface.current.rotation.y = spin;
    // Clouds drift a little faster than the ground, as weather systems do.
    if (cloudMesh.current) {
      cloudMesh.current.rotation.y = spin * 1.04 + 0.6;
      // The clouds part as the camera comes down over India, so the globe meets the cloud-free satellite imagery.
      const altitude = camera.position.distanceTo(pos) - EARTH.radius;
      const k = Math.min(1, Math.max(0, (altitude - 1.15) / (2.3 - 1.15)));
      const material = cloudMesh.current.material as THREE.MeshStandardMaterial;
      material.opacity = 0.85 * k * k * (3 - 2 * k);
      cloudMesh.current.visible = material.opacity > 0.002;
    }
    if (moon.current) {
      const a = (2 * Math.PI * t) / ((MOON.periodDays / 365.25) * YEAR) + 1.1;
      moon.current.position.set(Math.cos(a) * MOON.orbit, Math.sin(a) * 0.14, -Math.sin(a) * MOON.orbit);
      moon.current.rotation.y = a; // tidally locked: the same face always towards Earth
    }
  });

  return (
    <group ref={group}>
      <group rotation={EARTH_TILT}>
        <mesh ref={surface}>
          <sphereGeometry args={[EARTH.radius, 160, 80]} />
          <shaderMaterial vertexShader={earthVertex} fragmentShader={earthFragment} uniforms={uniforms} />
        </mesh>
        <mesh ref={cloudMesh} scale={1.008}>
          <sphereGeometry args={[EARTH.radius, 128, 64]} />
          <meshStandardMaterial alphaMap={clouds} transparent depthWrite={false} color="#ffffff" roughness={1} opacity={0.85} />
        </mesh>
      </group>
      <mesh scale={1.016}>
        <sphereGeometry args={[EARTH.radius, 96, 48]} />
        <shaderMaterial
          vertexShader={atmoVertex}
          fragmentShader={atmoFragment}
          uniforms={atmoUniforms}
          side={THREE.BackSide}
          transparent
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      <mesh ref={moon}>
        <sphereGeometry args={[MOON.radius, 48, 24]} />
        <meshStandardMaterial map={moonMap} roughness={1} />
      </mesh>
      <PlanetLabel name="Earth" clock={clock} offset={2.0} />
    </group>
  );
}
