"use client";

import { useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { GameTree } from "./types";
import { leafColorForHealth } from "./types";

function Foliage({ color, position, scale = 1 }: { color: string; position: [number, number, number]; scale?: number }) {
  return (
    <mesh position={position} scale={scale} castShadow>
      <sphereGeometry args={[0.7, 12, 10]} />
      <meshStandardMaterial color={color} roughness={0.9} />
    </mesh>
  );
}

function Trunk({ height }: { height: number }) {
  return (
    <mesh position={[0, height / 2, 0]} castShadow>
      <cylinderGeometry args={[0.14, 0.22, height, 8]} />
      <meshStandardMaterial color="#7a5230" roughness={1} />
    </mesh>
  );
}

/** Procedural tree — all 7 growth stages, leaf colour by health, no external assets. */
export function TreeModel({
  tree,
  selected,
  onSelect,
}: {
  tree: GameTree;
  selected: boolean;
  onSelect: (tree: GameTree) => void;
}) {
  const group = useRef<THREE.Group>(null);
  const leaf = leafColorForHealth(tree.health, tree.isAlive);
  const stage = Math.min(7, Math.max(1, Math.floor(tree.growthStage)));
  const dead = !tree.isAlive || tree.health <= 0;
  const fruiting = stage >= 7 && tree.species?.fruitType;
  const flowering = stage >= 7 && !tree.species?.fruitType;
  const sick = !dead && tree.diseaseStatus !== "none";

  // Gentle sway in the wind.
  useFrame((state) => {
    if (!group.current) return;
    const t = state.clock.elapsedTime;
    group.current.rotation.z = Math.sin(t * 0.8 + tree.plantingPosition.x) * 0.02;
  });

  return (
    <group
      ref={group}
      position={[tree.plantingPosition.x, 0, tree.plantingPosition.z]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(tree);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        document.body.style.cursor = "auto";
      }}
    >
      {/* Selection ring */}
      {selected && (
        <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.9, 1.15, 32]} />
          <meshBasicMaterial color="#4f9b61" transparent opacity={0.9} side={THREE.DoubleSide} />
        </mesh>
      )}
      {/* Sick warning marker */}
      {sick && (
        <mesh position={[0, stage >= 5 ? 3.4 : 1.6, 0]}>
          <sphereGeometry args={[0.22, 10, 8]} />
          <meshStandardMaterial color="#e0a800" emissive="#e0a800" emissiveIntensity={0.5} />
        </mesh>
      )}

      {stage === 1 && (
        <>
          <mesh position={[0, 0.12, 0]} scale={[1, 0.45, 1]} castShadow>
            <sphereGeometry args={[0.5, 12, 8]} />
            <meshStandardMaterial color="#6b4a2f" roughness={1} />
          </mesh>
          <mesh position={[0, 0.3, 0]}>
            <sphereGeometry args={[0.12, 8, 8]} />
            <meshStandardMaterial color="#d9c08a" roughness={0.8} />
          </mesh>
        </>
      )}

      {stage === 2 && (
        <>
          <mesh position={[0, 0.1, 0]} scale={[1, 0.4, 1]}>
            <sphereGeometry args={[0.45, 12, 8]} />
            <meshStandardMaterial color="#6b4a2f" roughness={1} />
          </mesh>
          <mesh position={[0, 0.35, 0]}>
            <cylinderGeometry args={[0.03, 0.05, 0.4, 6]} />
            <meshStandardMaterial color="#4f9b61" roughness={0.9} />
          </mesh>
          <mesh position={[0.18, 0.5, 0]} rotation={[0, 0, -0.6]} scale={[1, 1, 0.25]}>
            <sphereGeometry args={[0.16, 8, 6]} />
            <meshStandardMaterial color={leaf} roughness={0.9} />
          </mesh>
          <mesh position={[-0.18, 0.5, 0]} rotation={[0, 0, 0.6]} scale={[1, 1, 0.25]}>
            <sphereGeometry args={[0.16, 8, 6]} />
            <meshStandardMaterial color={leaf} roughness={0.9} />
          </mesh>
        </>
      )}

      {stage === 3 && (
        <>
          <mesh position={[0, 0.4, 0]}>
            <cylinderGeometry args={[0.05, 0.08, 0.8, 6]} />
            <meshStandardMaterial color="#5d7a3a" roughness={0.9} />
          </mesh>
          <Foliage color={leaf} position={[0, 0.95, 0]} scale={0.55} />
          <Foliage color={leaf} position={[0.3, 0.75, 0.15]} scale={0.4} />
          <Foliage color={leaf} position={[-0.3, 0.75, -0.1]} scale={0.4} />
        </>
      )}

      {stage === 4 && (
        <>
          <Trunk height={1} />
          <Foliage color={leaf} position={[0, 1.5, 0]} scale={0.9} />
          <Foliage color={leaf} position={[0.5, 1.2, 0.2]} scale={0.6} />
          <Foliage color={leaf} position={[-0.5, 1.2, -0.2]} scale={0.6} />
        </>
      )}

      {stage === 5 && (
        <>
          <Trunk height={1.7} />
          <Foliage color={leaf} position={[0, 2.3, 0]} scale={1.15} />
          <Foliage color={leaf} position={[0.7, 1.9, 0.3]} scale={0.75} />
          <Foliage color={leaf} position={[-0.7, 1.9, -0.3]} scale={0.75} />
          <Foliage color={leaf} position={[0, 2.9, 0]} scale={0.7} />
        </>
      )}

      {(stage === 6 || stage === 7) && !dead && (
        <>
          <Trunk height={2.4} />
          <Foliage color={leaf} position={[0, 3.1, 0]} scale={1.4} />
          <Foliage color={leaf} position={[1, 2.6, 0.4]} scale={0.9} />
          <Foliage color={leaf} position={[-1, 2.6, -0.4]} scale={0.9} />
          <Foliage color={leaf} position={[0.3, 3.9, -0.2]} scale={0.85} />
          <Foliage color={leaf} position={[-0.4, 3.5, 0.5]} scale={0.7} />
          {fruiting &&
            [
              [0.8, 2.7, 0.9],
              [-0.9, 2.9, 0.4],
              [0.2, 3.4, 1],
              [-0.3, 2.5, -0.9],
            ].map((p, i) => (
              <mesh key={i} position={p as [number, number, number]}>
                <sphereGeometry args={[0.16, 8, 8]} />
                <meshStandardMaterial color="#f08a1d" roughness={0.6} />
              </mesh>
            ))}
          {flowering &&
            [
              [0.9, 3.2, 0.6],
              [-0.9, 3.4, 0.3],
              [0.1, 4.1, 0.2],
              [-0.4, 3.0, -0.8],
            ].map((p, i) => (
              <mesh key={i} position={p as [number, number, number]}>
                <sphereGeometry args={[0.13, 8, 8]} />
                <meshStandardMaterial
                  color={tree.species?.flowerColor?.toLowerCase().includes("orange") ? "#ff6b35" : "#ff9ecf"}
                  emissive="#ff9ecf"
                  emissiveIntensity={0.25}
                />
              </mesh>
            ))}
        </>
      )}

      {dead && (
        <>
          <mesh position={[0, 1, 0]}>
            <cylinderGeometry args={[0.12, 0.2, 2, 6]} />
            <meshStandardMaterial color="#5a4a38" roughness={1} />
          </mesh>
          <mesh position={[0.5, 1.9, 0]} rotation={[0, 0, -0.7]}>
            <cylinderGeometry args={[0.04, 0.07, 1, 5]} />
            <meshStandardMaterial color="#5a4a38" roughness={1} />
          </mesh>
          <mesh position={[-0.5, 1.8, 0]} rotation={[0, 0, 0.7]}>
            <cylinderGeometry args={[0.04, 0.07, 0.9, 5]} />
            <meshStandardMaterial color="#5a4a38" roughness={1} />
          </mesh>
        </>
      )}
    </group>
  );
}
