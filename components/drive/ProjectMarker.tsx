"use client";

import { useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Text } from "@react-three/drei";
import * as THREE from "three";
import { carState } from "./carState";
import { TRACK_WIDTH } from "./trackData";

export interface DriveProject {
  id: string;
  title: string;
  tag: string;
  color: string;
}

/**
 * A checkpoint gate straddling the track. Two posts + an overhead banner
 * carrying the project name; drive through it and it lights up + reveals the
 * project card. `angle` aligns the gate across the road (from the track spline).
 */
export default function ProjectMarker({
  project,
  position,
  angle = 0,
  radius = 6.5,
  onEnter,
  onExit,
}: {
  project: DriveProject;
  position: [number, number, number];
  angle?: number;
  radius?: number;
  onEnter: (p: DriveProject) => void;
  onExit: (p: DriveProject) => void;
}) {
  const banner = useRef<THREE.Mesh>(null);
  const [near, setNear] = useState(false);
  const pos = new THREE.Vector3(...position);
  const half = TRACK_WIDTH / 2 + 0.6;
  const litRef = useRef(0);

  useFrame((_, dt) => {
    const d = carState.pos.distanceTo(pos);
    const isNear = d < radius;
    if (isNear !== near) {
      setNear(isNear);
      if (isNear) onEnter(project);
      else onExit(project);
    }
    // ease the glow
    const target = isNear ? 1 : 0;
    litRef.current += (target - litRef.current) * Math.min(dt * 6, 1);
    if (banner.current) {
      const m = banner.current.material as THREE.MeshStandardMaterial;
      m.emissiveIntensity = 0.25 + litRef.current * 1.6;
    }
  });

  return (
    <group position={position} rotation={[0, angle, 0]}>
      {/* posts */}
      {[half, -half].map((x, i) => (
        <mesh key={i} position={[x, 2, 0]} castShadow>
          <boxGeometry args={[0.5, 4, 0.5]} />
          <meshStandardMaterial color="#1f2937" metalness={0.4} roughness={0.5} />
        </mesh>
      ))}

      {/* overhead banner */}
      <mesh ref={banner} position={[0, 4.15, 0]} castShadow>
        <boxGeometry args={[half * 2 + 0.5, 1.2, 0.35]} />
        <meshStandardMaterial
          color={project.color}
          emissive={project.color}
          emissiveIntensity={0.25}
          metalness={0.2}
          roughness={0.4}
        />
      </mesh>

      {/* banner text (both sides) */}
      {[0.2, Math.PI + 0.2].map((ry, i) => (
        <group key={i} rotation={[0, ry - 0.2, 0]}>
          <Text position={[0, 4.32, 0.19]} fontSize={0.62} color="#0a0c12" anchorX="center" anchorY="middle" maxWidth={half * 2}>
            {project.title}
          </Text>
          <Text position={[0, 3.72, 0.19]} fontSize={0.26} color="#0a0c12" anchorX="center" anchorY="middle">
            {project.tag.toLowerCase()}
          </Text>
        </group>
      ))}

      {/* glowing line on the tarmac you cross */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
        <planeGeometry args={[half * 2, 0.6]} />
        <meshStandardMaterial
          color={project.color}
          emissive={project.color}
          emissiveIntensity={near ? 1.8 : 0.6}
          transparent
          opacity={0.85}
        />
      </mesh>
    </group>
  );
}
