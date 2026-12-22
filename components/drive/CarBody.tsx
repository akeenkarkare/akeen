"use client";

import * as THREE from "three";

/**
 * The low-poly car visual, shared by the local player (which passes refs so
 * the controller can lean the body and steer/spin the front wheels) and by
 * remote players (no refs — their pose comes from the network).
 */
export default function CarBody({
  color,
  rtx = false,
  bodyRef,
  wheelFLRef,
  wheelFRRef,
}: {
  color: string;
  rtx?: boolean;
  bodyRef?: React.RefObject<THREE.Group | null>;
  wheelFLRef?: React.RefObject<THREE.Group | null>;
  wheelFRRef?: React.RefObject<THREE.Group | null>;
}) {
  const bodyMat = (
    <meshStandardMaterial
      color={color}
      metalness={rtx ? 0.65 : 0.3}
      roughness={rtx ? 0.25 : 0.5}
    />
  );

  return (
    <>
      <group ref={bodyRef}>
        {/* chassis */}
        <mesh castShadow position={[0, 0.35, 0]}>
          <boxGeometry args={[1.1, 0.4, 2.2]} />
          {bodyMat}
        </mesh>
        {/* cabin */}
        <mesh castShadow position={[0, 0.68, -0.1]}>
          <boxGeometry args={[0.9, 0.42, 1.1]} />
          <meshStandardMaterial
            color="#1f2937"
            metalness={rtx ? 0.6 : 0.2}
            roughness={rtx ? 0.2 : 0.6}
          />
        </mesh>
        {/* windshield glint */}
        <mesh position={[0, 0.7, 0.46]} rotation={[0.5, 0, 0]}>
          <planeGeometry args={[0.72, 0.34]} />
          <meshStandardMaterial
            color="#a5f3fc"
            metalness={0.9}
            roughness={0.05}
            emissive="#0891b2"
            emissiveIntensity={rtx ? 0.4 : 0.15}
          />
        </mesh>
        {/* spoiler */}
        <mesh castShadow position={[0, 0.66, -1.06]}>
          <boxGeometry args={[1.0, 0.06, 0.28]} />
          {bodyMat}
        </mesh>
        {/* headlights */}
        {[0.34, -0.34].map((x) => (
          <mesh key={`h${x}`} position={[x, 0.36, 1.11]}>
            <boxGeometry args={[0.18, 0.12, 0.05]} />
            <meshStandardMaterial color="#fff7d6" emissive="#fde68a" emissiveIntensity={rtx ? 2 : 0.8} />
          </mesh>
        ))}
        {/* tail lights */}
        {[0.34, -0.34].map((x) => (
          <mesh key={`t${x}`} position={[x, 0.4, -1.11]}>
            <boxGeometry args={[0.16, 0.1, 0.05]} />
            <meshStandardMaterial color="#7f1d1d" emissive="#ef4444" emissiveIntensity={rtx ? 2.5 : 1} />
          </mesh>
        ))}
      </group>

      {/* wheels — front two accept refs so the local controller can animate them */}
      <Wheel ref={wheelFLRef} position={[0.62, 0.28, 0.75]} rtx={rtx} />
      <Wheel ref={wheelFRRef} position={[-0.62, 0.28, 0.75]} rtx={rtx} />
      <Wheel position={[0.62, 0.28, -0.75]} rtx={rtx} />
      <Wheel position={[-0.62, 0.28, -0.75]} rtx={rtx} />
    </>
  );
}

const Wheel = ({
  ref,
  position,
  rtx,
}: {
  ref?: React.RefObject<THREE.Group | null>;
  position: [number, number, number];
  rtx?: boolean;
}) => (
  <group ref={ref} position={position}>
    <mesh castShadow rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[0.28, 0.28, 0.24, 16]} />
      <meshStandardMaterial color="#0b0b0d" roughness={rtx ? 0.4 : 0.8} metalness={0.1} />
    </mesh>
  </group>
);
