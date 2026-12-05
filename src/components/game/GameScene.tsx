"use client";

import { Suspense, useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { TreeModel } from "./TreeModel";
import type { CharAction, GameTree, Plot } from "./types";
import { PLOTS, settlementStage } from "./types";

/** Deterministic pseudo-random so the desert looks the same on every load. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function House({ position, roofColor }: { position: [number, number, number]; roofColor: string }) {
  return (
    <group position={position}>
      {/* mud walls */}
      <mesh position={[0, 0.7, 0]} castShadow>
        <boxGeometry args={[2.2, 1.4, 1.8]} />
        <meshStandardMaterial color="#d9c39a" roughness={1} />
      </mesh>
      {/* thatch roof */}
      <mesh position={[0, 1.85, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[1.9, 1, 4]} />
        <meshStandardMaterial color={roofColor} roughness={1} />
      </mesh>
      <mesh position={[0, 0.5, 0.92]}>
        <boxGeometry args={[0.6, 1, 0.08]} />
        <meshStandardMaterial color="#6b4a2f" roughness={1} />
      </mesh>
    </group>
  );
}

function FruitStall({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.5, 0]} castShadow>
        <boxGeometry args={[1.6, 0.9, 0.9]} />
        <meshStandardMaterial color="#8a6848" roughness={1} />
      </mesh>
      <mesh position={[0, 1.25, 0]} rotation={[0.15, 0, 0]} castShadow>
        <boxGeometry args={[1.9, 0.08, 1.2]} />
        <meshStandardMaterial color="#e8862e" roughness={0.9} />
      </mesh>
      {[
        [-0.5, 1.05, 0.2],
        [0, 1.05, -0.1],
        [0.5, 1.05, 0.25],
      ].map((p, i) => (
        <mesh key={i} position={p as [number, number, number]}>
          <sphereGeometry args={[0.16, 8, 8]} />
          <meshStandardMaterial color={i === 1 ? "#c94f6d" : "#f08a1d"} roughness={0.6} />
        </mesh>
      ))}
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

/** A villager NPC: simple low-poly figure strolling between waypoints. */
function Villager({ home, color, seed }: { home: [number, number]; color: string; seed: number }) {
  const group = useRef<THREE.Group>(null);
  const waypoints = useMemo(() => {
    const rnd = mulberry32(seed);
    return Array.from({ length: 3 }, () => ({
      x: home[0] + (rnd() - 0.5) * 7,
      z: home[1] + (rnd() - 0.5) * 7,
    }));
  }, [home, seed]);
  const wp = useRef(0);
  const bob = useRef(0);
  useFrame((_state, delta) => {
    const g = group.current;
    if (!g) return;
    const target = waypoints[wp.current];
    const dx = target.x - g.position.x;
    const dz = target.z - g.position.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.4) {
      wp.current = (wp.current + 1) % waypoints.length;
      return;
    }
    const step = Math.min(0.9 * delta, dist);
    g.position.x += (dx / dist) * step;
    g.position.z += (dz / dist) * step;
    g.rotation.y = Math.atan2(dx, dz);
    bob.current += delta * 7;
    g.position.y = Math.abs(Math.sin(bob.current)) * 0.05;
  });
  return (
    <group ref={group} position={[home[0], 0, home[1]]}>
      <mesh position={[0, 0.55, 0]} castShadow>
        <capsuleGeometry args={[0.24, 0.45, 4, 8]} />
        <meshStandardMaterial color={color} roughness={0.9} />
      </mesh>
      <mesh position={[0, 1.25, 0]} castShadow>
        <sphereGeometry args={[0.26, 12, 10]} />
        <meshStandardMaterial color="#e8b98a" roughness={0.7} />
      </mesh>
      <mesh position={[0, 1.45, 0]}>
        <coneGeometry args={[0.34, 0.3, 10]} />
        <meshStandardMaterial color="#d9c08a" roughness={1} />
      </mesh>
    </group>
  );
}

/**
 * The player: a friendly farmer — straw hat, orange scarf, blue-grey tunic,
 * beard, boots. Built from primitives (style inspiration only, no copied
 * assets). Arms and legs swing while walking; he carries a clay pot on his
 * head when fetching water, and tilts a watering can when watering.
 */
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
  const legL = useRef<THREE.Mesh>(null);
  const legR = useRef<THREE.Mesh>(null);
  const armL = useRef<THREE.Mesh>(null);
  const armR = useRef<THREE.Mesh>(null);
  const drops = useRef<THREE.Group>(null);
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
    const walking = target !== null && dist > 0.35;
    if (walking) {
      arrived.current = false;
      const speed = 3.2 * delta;
      const step = Math.min(speed, dist);
      g.position.x += (dx / dist) * step;
      g.position.z += (dz / dist) * step;
      g.rotation.y = Math.atan2(dx, dz);
      bob.current += delta * 10;
      g.position.y = Math.abs(Math.sin(bob.current)) * 0.08;
      g.rotation.x = 0;
      const swing = Math.sin(bob.current) * 0.55;
      if (legL.current) legL.current.rotation.x = swing;
      if (legR.current) legR.current.rotation.x = -swing;
      if (armL.current) armL.current.rotation.x = -swing * 0.8;
      if (armR.current) armR.current.rotation.x = swing * 0.8;
    } else {
      g.position.y = action === "celebrating" ? Math.abs(Math.sin(t * 5)) * 0.25 : 0;
      if (target && !arrived.current) {
        arrived.current = true;
        onArrived();
      }
      const idle = Math.sin(t * 1.5) * 0.03;
      if (legL.current) legL.current.rotation.x = 0;
      if (legR.current) legR.current.rotation.x = 0;
      if (action === "digging" || action === "planting") {
        g.rotation.x = Math.sin(t * 6) * 0.18;
        if (armR.current) armR.current.rotation.x = -0.9 + Math.sin(t * 6) * 0.3;
        if (armL.current) armL.current.rotation.x = 0;
      } else if (action === "watering") {
        g.rotation.x = 0.12;
        if (armR.current) armR.current.rotation.x = -1.1;
        if (armL.current) armL.current.rotation.x = 0.2;
      } else if (action === "fetching") {
        g.rotation.x = 0;
        if (armL.current) armL.current.rotation.x = -2.6;
        if (armR.current) armR.current.rotation.x = -2.6;
      } else {
        g.rotation.x = idle;
        if (armL.current) armL.current.rotation.x = 0;
        if (armR.current) armR.current.rotation.x = 0;
      }
    }
    // Water droplets while watering.
    if (drops.current) {
      drops.current.visible = action === "watering";
      if (action === "watering") {
        drops.current.children.forEach((d, i) => {
          d.position.y -= delta * 3;
          if (d.position.y < 0) d.position.y = 0.9 - (i % 3) * 0.3;
        });
      }
    }
    followRef.current = { x: g.position.x, z: g.position.z };
  });

  return (
    <group ref={group} position={[0, 0, 7]}>
      {/* legs */}
      <mesh ref={legL} position={[-0.14, 0.3, 0]} castShadow>
        <cylinderGeometry args={[0.09, 0.11, 0.6, 8]} />
        <meshStandardMaterial color="#5a4632" roughness={1} />
      </mesh>
      <mesh ref={legR} position={[0.14, 0.3, 0]} castShadow>
        <cylinderGeometry args={[0.09, 0.11, 0.6, 8]} />
        <meshStandardMaterial color="#5a4632" roughness={1} />
      </mesh>
      {/* boots */}
      <mesh position={[-0.14, 0.06, 0.05]}>
        <boxGeometry args={[0.16, 0.12, 0.3]} />
        <meshStandardMaterial color="#3a2a1a" roughness={1} />
      </mesh>
      <mesh position={[0.14, 0.06, 0.05]}>
        <boxGeometry args={[0.16, 0.12, 0.3]} />
        <meshStandardMaterial color="#3a2a1a" roughness={1} />
      </mesh>
      {/* tunic */}
      <mesh position={[0, 0.85, 0]} castShadow>
        <capsuleGeometry args={[0.3, 0.5, 4, 10]} />
        <meshStandardMaterial color="#4a6b8a" roughness={0.85} />
      </mesh>
      {/* belt */}
      <mesh position={[0, 0.62, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.3, 0.045, 8, 16]} />
        <meshStandardMaterial color="#6b4a2f" roughness={1} />
      </mesh>
      {/* arms */}
      <mesh ref={armL} position={[-0.38, 0.95, 0]} castShadow>
        <cylinderGeometry args={[0.08, 0.09, 0.55, 8]} />
        <meshStandardMaterial color="#4a6b8a" roughness={0.85} />
      </mesh>
      <mesh ref={armR} position={[0.38, 0.95, 0]} castShadow>
        <cylinderGeometry args={[0.08, 0.09, 0.55, 8]} />
        <meshStandardMaterial color="#4a6b8a" roughness={0.85} />
      </mesh>
      {/* head */}
      <mesh position={[0, 1.5, 0]} castShadow>
        <sphereGeometry args={[0.3, 14, 12]} />
        <meshStandardMaterial color="#e8b98a" roughness={0.7} />
      </mesh>
      {/* eyes */}
      <mesh position={[-0.11, 1.54, 0.26]}>
        <sphereGeometry args={[0.035, 8, 8]} />
        <meshStandardMaterial color="#2b2118" roughness={0.5} />
      </mesh>
      <mesh position={[0.11, 1.54, 0.26]}>
        <sphereGeometry args={[0.035, 8, 8]} />
        <meshStandardMaterial color="#2b2118" roughness={0.5} />
      </mesh>
      {/* beard */}
      <mesh position={[0, 1.32, 0.14]} scale={[1, 0.7, 0.7]}>
        <sphereGeometry args={[0.2, 10, 8]} />
        <meshStandardMaterial color="#5a4632" roughness={1} />
      </mesh>
      {/* orange scarf */}
      <mesh position={[0, 1.24, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.24, 0.09, 8, 16]} />
        <meshStandardMaterial color="#e8862e" roughness={0.9} />
      </mesh>
      {/* straw hat: wide brim + dome */}
      <mesh position={[0, 1.74, 0]} castShadow>
        <cylinderGeometry args={[0.52, 0.52, 0.05, 16]} />
        <meshStandardMaterial color="#d9c08a" roughness={1} />
      </mesh>
      <mesh position={[0, 1.88, 0]} castShadow>
        <sphereGeometry args={[0.3, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#c9a86a" roughness={1} />
      </mesh>
      {/* clay pot balanced on the head while fetching water */}
      {action === "fetching" && (
        <mesh position={[0, 2.12, 0]} castShadow>
          <sphereGeometry args={[0.2, 10, 8]} />
          <meshStandardMaterial color="#b5542e" roughness={0.8} />
        </mesh>
      )}
      {/* watering can in hand when watering */}
      {action === "watering" && (
        <mesh position={[0.45, 0.75, 0.3]} rotation={[0, 0, -0.5]}>
          <boxGeometry args={[0.28, 0.2, 0.2]} />
          <meshStandardMaterial color="#3a7bd5" roughness={0.5} metalness={0.2} />
        </mesh>
      )}
      {/* shovel when digging/planting */}
      {(action === "digging" || action === "planting") && (
        <mesh position={[0.45, 0.65, 0.3]} rotation={[0.4, 0, -0.4]}>
          <cylinderGeometry args={[0.03, 0.03, 0.9, 6]} />
          <meshStandardMaterial color="#8a6848" roughness={1} />
        </mesh>
      )}
      {/* falling water droplets */}
      <group ref={drops} visible={false}>
        {[0, 1, 2, 3, 4].map((i) => (
          <mesh key={i} position={[0.45 + (i % 2) * 0.15, 0.9 - (i % 3) * 0.3, 0.5]}>
            <sphereGeometry args={[0.05, 6, 6]} />
            <meshStandardMaterial color="#4a90c2" transparent opacity={0.85} />
          </mesh>
        ))}
      </group>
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
    c.target.lerp(new THREE.Vector3(followRef.current.x, 1, followRef.current.z), 0.08);
    c.update();
    void camera;
  });
  return null;
}

export const POND_POSITION = { x: -11, z: -6 };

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
  const living = trees.filter((t) => t.isAlive).length;
  const stage = settlementStage(living);
  const sky = night ? "#16263f" : rainy ? "#7d94a6" : "#bfe6ff";
  const haze = night ? "#16263f" : "#f2d8a0";
  const lightIntensity = night ? 0.35 : rainy ? 0.7 : 1.6;

  // Deterministic desert cracks, grass tufts and flowers.
  const cracks = useMemo(() => {
    const rnd = mulberry32(42);
    return Array.from({ length: 16 }, () => ({
      x: (rnd() - 0.5) * 26,
      z: (rnd() - 0.5) * 22,
      rot: rnd() * Math.PI,
      len: 0.8 + rnd() * 1.6,
    }));
  }, []);
  const tufts = useMemo(() => {
    const rnd = mulberry32(7);
    return Array.from({ length: 26 }, () => ({
      x: (rnd() - 0.5) * 24,
      z: (rnd() - 0.5) * 20,
      s: 0.5 + rnd() * 0.7,
    }));
  }, []);
  const flowers = useMemo(() => {
    const rnd = mulberry32(99);
    return Array.from({ length: 10 }, (_, i) => ({
      x: (rnd() - 0.5) * 22,
      z: (rnd() - 0.5) * 18,
      color: i % 2 === 0 ? "#ff9ecf" : "#f5d020",
    }));
  }, []);
  const visibleTufts = Math.min(living * 3, tufts.length);
  const visibleFlowers = Math.min(living, flowers.length);
  const greenOpacity = Math.min(0.85, living / 12);

  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      camera={{ position: [10, 10, 14], fov: 50 }}
      onPointerMissed={onGroundClick}
      style={{ touchAction: "none" }}
    >
      <color attach="background" args={[sky]} />
      <fog attach="fog" args={[haze, 28, 58]} />
      <ambientLight intensity={night ? 0.35 : 0.55} />
      <directionalLight
        position={night ? [-6, 8, -4] : [9, 14, 6]}
        intensity={lightIntensity}
        color={night ? "#cdd8ff" : "#fff2cc"}
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      {/* Hot sun disc */}
      {!night && !rainy && (
        <mesh position={[18, 16, -22]}>
          <sphereGeometry args={[1.6, 16, 16]} />
          <meshBasicMaterial color="#ffdf6b" fog={false} />
        </mesh>
      )}
      <Suspense fallback={null}>
        {/* Desert ground — dry cracked sand */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[60, 60]} />
          <meshStandardMaterial color={night ? "#5a4a33" : "#c19a5b"} roughness={1} />
        </mesh>
        {/* Desert cracks */}
        {cracks.map((c, i) => (
          <mesh key={i} rotation={[-Math.PI / 2, 0, c.rot]} position={[c.x, 0.015, c.z]}>
            <boxGeometry args={[c.len, 0.01, 0.07]} />
            <meshStandardMaterial color="#8a6a3f" roughness={1} />
          </mesh>
        ))}
        {/* Greening overlay — the desert turns green as living trees grow */}
        {living > 0 && (
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} receiveShadow>
            <planeGeometry args={[22, 15]} />
            <meshStandardMaterial color="#7fae62" transparent opacity={greenOpacity} roughness={1} />
          </mesh>
        )}
        {/* Grass tufts and flowers appear with the greening */}
        {tufts.slice(0, visibleTufts).map((t, i) => (
          <mesh key={i} position={[t.x, 0.25 * t.s, t.z]} scale={t.s} castShadow>
            <coneGeometry args={[0.28, 0.55, 5]} />
            <meshStandardMaterial color="#5d8a44" roughness={1} />
          </mesh>
        ))}
        {flowers.slice(0, visibleFlowers).map((f, i) => (
          <group key={i} position={[f.x, 0, f.z]}>
            <mesh position={[0, 0.2, 0]}>
              <cylinderGeometry args={[0.02, 0.03, 0.4, 5]} />
              <meshStandardMaterial color="#4f9b61" roughness={1} />
            </mesh>
            <mesh position={[0, 0.45, 0]}>
              <sphereGeometry args={[0.14, 8, 8]} />
              <meshStandardMaterial color={f.color} roughness={0.8} />
            </mesh>
          </group>
        ))}

        {/* Water source — pond with a stone rim, and a wooden well */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[POND_POSITION.x, 0.02, POND_POSITION.z]}>
          <circleGeometry args={[3, 28]} />
          <meshStandardMaterial color="#4a90c2" roughness={0.15} metalness={0.1} />
        </mesh>
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i / 12) * Math.PI * 2;
          return (
            <mesh
              key={i}
              position={[POND_POSITION.x + Math.cos(a) * 3.1, 0.12, POND_POSITION.z + Math.sin(a) * 3.1]}
            >
              <boxGeometry args={[0.5, 0.25, 0.4]} />
              <meshStandardMaterial color="#9a9a92" roughness={1} />
            </mesh>
          );
        })}
        <group position={[-7.5, 0, -3.5]}>
          <mesh position={[0, 0.5, 0]} castShadow>
            <cylinderGeometry args={[0.7, 0.8, 1, 10]} />
            <meshStandardMaterial color="#9a9a92" roughness={1} />
          </mesh>
          <mesh position={[0, 1.5, 0]} rotation={[0, Math.PI / 4, 0]}>
            <coneGeometry args={[1.1, 0.8, 4]} />
            <meshStandardMaterial color="#a9743f" roughness={1} />
          </mesh>
        </group>
        {/* Stone path from the pond to the plots */}
        {[
          [-8.5, -4.5],
          [-6.5, -3],
          [-4.5, -2],
          [-3, -1],
        ].map(([x, z], i) => (
          <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.025, z]}>
            <circleGeometry args={[0.55, 8]} />
            <meshStandardMaterial color="#cfc4a8" roughness={1} />
          </mesh>
        ))}

        {/* Settlement — houses, fruit stall and villagers arrive as it greens */}
        {stage.houses >= 1 && <House position={[-10, 0, 5]} roofColor="#a9743f" />}
        {stage.houses >= 2 && <House position={[10, 0, -7]} roofColor="#a9743f" />}
        {stage.houses >= 3 && <House position={[11, 0, 6]} roofColor="#b5542e" />}
        {stage.hasStall && <FruitStall position={[8, 0, 2]} />}
        {stage.villagers >= 1 && <Villager home={[-8, 4]} color="#b5542e" seed={11} />}
        {stage.villagers >= 2 && <Villager home={[8, -5]} color="#3a7bd5" seed={23} />}
        {stage.villagers >= 3 && <Villager home={[9, 4]} color="#7a4a8a" seed={37} />}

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

        {/* Plantable plots — dry soil */}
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
              <meshStandardMaterial color={isSel ? "#4f9b61" : "#7a5230"} roughness={1} />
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
