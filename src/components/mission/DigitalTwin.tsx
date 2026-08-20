import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { useRef, useMemo } from "react";
import * as THREE from "three";

function WaveMesh() {
  const meshRef = useRef<THREE.Mesh>(null);
  const geo = useMemo(() => new THREE.PlaneGeometry(20, 20, 40, 40), []);
  const posAttr = geo.getAttribute("position") as THREE.BufferAttribute;
  const base = useMemo(() => Float32Array.from(posAttr.array), [posAttr]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    for (let i = 0; i < posAttr.count; i++) {
      const x = base[i * 3] ?? 0;
      const y = base[i * 3 + 1] ?? 0;
      posAttr.setZ(i, Math.sin(x * 0.6 + t * 1.4) * 0.45 + Math.cos(y * 0.5 + t) * 0.35);
    }
    posAttr.needsUpdate = true;
    geo.computeVertexNormals();
  });

  return (
    <mesh ref={meshRef} geometry={geo} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.6, 0]}>
      <meshStandardMaterial color="#0ea5e9" wireframe transparent opacity={0.55} />
    </mesh>
  );
}

function Buoy() {
  const group = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (!group.current) return;
    group.current.position.y = Math.sin(t * 1.4) * 0.35 - 0.1;
    group.current.rotation.x = Math.sin(t * 1.4) * 0.22;
    group.current.rotation.z = Math.cos(t * 1.1) * 0.16;
  });

  return (
    <group ref={group}>
      <mesh position={[0, 0, 0]} castShadow>
        <cylinderGeometry args={[0.7, 0.7, 1.6, 32]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.35} metalness={0.15} />
      </mesh>
      <mesh position={[0, 0.5, 0]}>
        <cylinderGeometry args={[0.72, 0.72, 0.22, 32]} />
        <meshStandardMaterial color="#0ea5e9" />
      </mesh>
      <mesh position={[0, 1.35, 0]}>
        <cylinderGeometry args={[0.04, 0.04, 1.1, 8]} />
        <meshStandardMaterial color="#64748b" />
      </mesh>
      <mesh position={[0, 1.95, 0]}>
        <sphereGeometry args={[0.12, 16, 16]} />
        <meshStandardMaterial color="#10b981" emissive="#10b981" emissiveIntensity={0.6} />
      </mesh>
    </group>
  );
}

export default function DigitalTwin() {
  return (
    <Canvas camera={{ position: [6, 4, 7], fov: 45 }} dpr={[1, 2]}>
      <color attach="background" args={["#f8fafc"]} />
      <ambientLight intensity={0.9} />
      <directionalLight position={[5, 8, 5]} intensity={1.1} />
      <hemisphereLight args={["#ffffff", "#cbd5e1", 0.6]} />
      <Buoy />
      <WaveMesh />
      <OrbitControls enablePan={false} minDistance={4} maxDistance={16} />
    </Canvas>
  );
}
