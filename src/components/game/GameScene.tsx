"use client";

import { Suspense, useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { TreeModel } from "./TreeModel";
import type { CharAction, GameTree, Plot } from "./types";
import { PLOTS } from "./types";

function House({ position, roofColor }: { position: [number, number, number]; roofColor: string }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.7, 0]} castShadow>
        <boxGeometry args={[2.2, 1.4, 1.8]} />
        <meshStandardMaterial color="#e8dcc3" roughness={0.95} />
      </mesh>
      <mesh position={[0, 1.85, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[1.9, 1, 4]} />
        <meshStandardMaterial color={roofColor} roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.5, 0.92]}>
        <boxGeometry args={[0.6, 1, 0.08]} />
        <meshStandardMaterial color="#6b4a2f" roughness={1} />
      </mesh>
    </group>
  );
}

function Rain({ visible }: { visible: boolean }) {
  const ref = useRef<THREE.Points>(null);
  const positions = useMemo(() => {
    const arr = new Float32Array(300 * 3);
    for (let i = 0; i < 300; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 30;
      arr[i * 3 + 1] = Math.random() * 12;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 30;
    }
    return arr;
  }, []);
  useFrame((_state, delta) => {
    const points = ref.current;
    if (!points || !visible) return;
    const pos = points.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < 300; i++) {
      let y = pos.getY(i) - delta * 9;
      if (y < 0) y = 12;
      pos.setY(i, y);
    }
    pos.needsUpdate = true;
  });
  if (!visible) return null;
  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color="#9fc8e8" size={0.12} transparent opacity={0.7} />
    </points>
  );
}

function Character({
  target,
  action,
  onArrived,
  followRef,
}: {
  target: { x: number; z: number } | null;
  action: CharAction;
  onArrived: () => void;
  followRef: React.MutableRefObject<{ x: number; z: number }>;
}) {
  const group = useRef<THREE.Group>(null);
  const arrived = useRef(false);
  const bob = useRef(0);

  useFrame((state, delta) => {
    const g = group.current;
    if (!g) return;
    const t = state.clock.elapsedTime;
    const tx = target ? target.x : g.position.x;
    const tz = target ? target.z : g.position.z;
    const dx = tx - g.position.x;
    const dz = tz - g.position.z;
    const dist = Math.hypot(dx, dz);
    if (target && dist > 0.35) {
      arrived.current = false;
      const speed = 3.2 * delta;
      const step = Math.min(speed, dist);
      g.position.x += (dx / dist) * step;
      g.position.z += (dz / dist) * step;
      g.rotation.y = Math.atan2(dx, dz);
      bob.current += delta * 10;
      g.position.y = Math.abs(Math.sin(bob.current)) * 0.08;
      g.rotation.x = 0;
    } else {
      g.position.y = 0;
      if (target && !arrived.current) {
        arrived.current = true;
        onArrived();
      }
      if (action === "digging" || action === "watering" || action === "planting") {
        g.rotation.x = Math.sin(t * 6) * 0.18;
      } else if (action === "celebrating") {
        g.position.y = Math.abs(Math.sin(t * 5)) * 0.25;
        g.rotation.x = 0;
      } else {
        g.rotation.x = Math.sin(t * 1.5) * 0.02;
      }
    }
    followRef.current = { x: g.position.x, z: g.position.z };
  });

  return (
    <group ref={group} position={[0, 0, 7]}>
      {/* body */}
      <mesh position={[0, 0.75, 0]} castShadow>
        <capsuleGeometry args={[0.28, 0.5, 4, 10]} />
        <meshStandardMaterial color="#2e7d4f" roughness={0.8} />
      </mesh>
      {/* head */}
      <mesh position={[0, 1.45, 0]} castShadow>
        <sphereGeometry args={[0.3, 14, 12]} />
        <meshStandardMaterial color="#e8b98a" roughness={0.7} />
      </mesh>
      {/* hair */}
      <mesh position={[0, 1.62, -0.05]} scale={[1, 0.6, 1]}>
        <sphereGeometry args={[0.3, 12, 10]} />
        <meshStandardMaterial color="#2b2118" roughness={1} />
      </mesh>
      {/* watering can in hand when watering */}
      {action === "watering" && (
        <mesh position={[0.42, 0.8, 0.25]} rotation={[0, 0, -0.5]}>
          <boxGeometry args={[0.28, 0.2, 0.2]} />
          <meshStandardMaterial color="#3a7bd5" roughness={0.5} metalness={0.2} />
        </mesh>
      )}
      {/* shovel when digging/planting */}
      {(action === "digging" || action === "planting") && (
        <mesh position={[0.42, 0.7, 0.25]} rotation={[0.4, 0, -0.4]}>
          <cylinderGeometry args={[0.03, 0.03, 0.9, 6]} />
          <meshStandardMaterial color="#8a6848" roughness={1} />
        </mesh>
      )}
    </group>
  );
}

function CameraFollow({
  follow,
  controlsRef,
  followRef,
}: {
  follow: boolean;
  controlsRef: React.RefObject<OrbitControlsImpl>;
  followRef: React.MutableRefObject<{ x: number; z: number }>;
}) {
  const { camera } = useThree();
  useFrame(() => {
    const c = controlsRef.current;
    if (!c || !follow) return;
    // Keep the camera target glued to the character while orbiting stays free.
    c.target.lerp(new THREE.Vector3(followRef.current.x, 1, followRef.current.z), 0.08);
    c.update();
    void camera;
  });
  return null;
}

export function GameScene({
  trees,
  selectedTreeId,
  selectedPlot,
  charTarget,
  charAction,
  onArrived,
  onSelectTree,
  onSelectPlot,
  onGroundClick,
  weatherCondition,
  night,
  follow,
}: {
  trees: GameTree[];
  selectedTreeId: string | null;
  selectedPlot: Plot | null;
  charTarget: { x: number; z: number } | null;
  charAction: CharAction;
  onArrived: () => void;
  onSelectTree: (tree: GameTree) => void;
  onSelectPlot: (plot: Plot) => void;
  onGroundClick: () => void;
  weatherCondition: string;
  night: boolean;
  follow: boolean;
}) {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const followRef = useRef({ x: 0, z: 7 });
  const occupied = (p: Plot) =>
    trees.some((t) => Math.hypot(t.plantingPosition.x - p.x, t.plantingPosition.z - p.z) < 1.6);
  const rainy = weatherCondition === "rainy";
  const sky = night ? "#16263f" : rainy ? "#7d94a6" : "#87ceeb";
  const lightIntensity = night ? 0.35 : rainy ? 0.7 : 1.2;

  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      camera={{ position: [10, 10, 14], fov: 50 }}
      onPointerMissed={onGroundClick}
      style={{ touchAction: "none" }}
    >
      <color attach="background" args={[sky]} />
      <fog attach="fog" args={[sky, 28, 55]} />
      <ambientLight intensity={night ? 0.35 : 0.6} />
      <directionalLight
        position={night ? [-6, 8, -4] : [8, 12, 6]}
        intensity={lightIntensity}
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      <Suspense fallback={null}>
        {/* Barren land */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[60, 60]} />
          <meshStandardMaterial color={night ? "#5a4a33" : "#a08050"} roughness={1} />
        </mesh>
        {/* Greening centre lawn — grows greener as trees live (tinted by count) */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} receiveShadow>
          <planeGeometry args={[20, 14]} />
          <meshStandardMaterial
            color={trees.filter((t) => t.isAlive).length >= 6 ? "#7fae62" : trees.length >= 3 ? "#8a9a58" : "#9a8a55"}
            roughness={1}
          />
        </mesh>
        {/* Pond */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-10, 0.02, -6]}>
          <circleGeometry args={[2.6, 24]} />
          <meshStandardMaterial color="#4a90c2" roughness={0.2} metalness={0.1} />
        </mesh>
        {/* Houses */}
        <House position={[-10, 0, 5]} roofColor="#b5542e" />
        <House position={[10, 0, -7]} roofColor="#7a4a8a" />
        <House position={[11, 0, 6]} roofColor="#b5542e" />
        {/* Bamboo fence along the back edge */}
        {Array.from({ length: 11 }, (_, i) => (
          <mesh key={i} position={[-10 + i * 2, 0.5, -9]} castShadow>
            <cylinderGeometry args={[0.05, 0.05, 1, 5]} />
            <meshStandardMaterial color="#c9a86a" roughness={1} />
          </mesh>
        ))}
        <mesh position={[0, 0.85, -9]}>
          <boxGeometry args={[21, 0.08, 0.08]} />
          <meshStandardMaterial color="#c9a86a" roughness={1} />
        </mesh>

        {/* Plantable plots */}
        {PLOTS.filter((p) => !occupied(p)).map((p) => {
          const isSel = selectedPlot && selectedPlot.x === p.x && selectedPlot.z === p.z;
          return (
            <mesh
              key={`${p.x},${p.z}`}
              position={[p.x, 0.08, p.z]}
              receiveShadow
              onClick={(e) => {
                e.stopPropagation();
                onSelectPlot(p);
              }}
              onPointerOver={(e) => {
                e.stopPropagation();
                document.body.style.cursor = "pointer";
              }}
              onPointerOut={() => {
                document.body.style.cursor = "auto";
              }}
            >
              <boxGeometry args={[1.7, 0.16, 1.7]} />
              <meshStandardMaterial color={isSel ? "#4f9b61" : "#6b4a2f"} roughness={1} />
            </mesh>
          );
        })}

        {/* Trees */}
        {trees.map((t) => (
          <TreeModel key={t.id} tree={t} selected={t.id === selectedTreeId} onSelect={onSelectTree} />
        ))}

        <Character target={charTarget} action={charAction} onArrived={onArrived} followRef={followRef} />
        <Rain visible={rainy} />
        <CameraFollow follow={follow} controlsRef={controlsRef} followRef={followRef} />
      </Suspense>
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableDamping
        dampingFactor={0.08}
        minDistance={6}
        maxDistance={32}
        maxPolarAngle={1.35}
        target={[0, 1, 0]}
      />
    </Canvas>
  );
}
