"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { Sky, AdaptiveDpr } from "@react-three/drei";
import { EffectComposer, Bloom, Vignette, SMAA } from "@react-three/postprocessing";
import Car from "./Car";
import Ground from "./Ground";
import Track from "./Track";
import BowlingAlley from "./BowlingAlley";
import Dust from "./Dust";
import FollowCam from "./FollowCam";
import ProjectMarker, { type DriveProject } from "./ProjectMarker";
import { useControls } from "./useControls";
import { makeTrackCurve, pointAndAngle } from "./trackData";

const SUN: [number, number, number] = [-60, 12, -80];

/**
 * RTX mode raises material metalness, but metals with no environment map
 * reflect pure black (the dark sea / maroon car bug). This generates a cheap
 * local PMREM environment so reflective surfaces have something to reflect.
 */
function EnvReflections({ enabled }: { enabled: boolean }) {
  const { gl, scene } = useThree();
  useEffect(() => {
    if (!enabled) return;
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.35; // subtle — the sun stays the key light
    return () => {
      scene.environment = null;
      env.dispose();
      pmrem.dispose();
    };
  }, [enabled, gl, scene]);
  return null;
}

// Projects live as checkpoint gates spaced around the track loop (t in [0,1)).
const PROJECTS: { project: DriveProject; t: number }[] = [
  { project: { id: "yeetcode", title: "YeetCode", tag: "Startup", color: "#fde68a" }, t: 0.07 },
  { project: { id: "gamma", title: "g4-gamma-finder", tag: "Nuclear research", color: "#7dd3fc" }, t: 0.4 },
  { project: { id: "asteroid", title: "Asteroid", tag: "70k-user bot", color: "#fca5a5" }, t: 0.72 },
];

export default function DriveScene() {
  const controls = useControls();
  const [rtx, setRtx] = useState(false);
  const [active, setActive] = useState<DriveProject | null>(null);

  // Resolve each project's gate to a point + facing on the track spline.
  const gates = useMemo(() => {
    const curve = makeTrackCurve();
    return PROJECTS.map(({ project, t }) => {
      const { p, angle } = pointAndAngle(curve, t);
      return { project, position: [p.x, 0, p.z] as [number, number, number], angle };
    });
  }, []);

  // r3f measures its container on mount; if that first measure comes back 0
  // (can happen when this is a dynamically-imported, fixed-position canvas),
  // the canvas sticks at the 300x150 default. A resize tick after paint fixes it.
  useEffect(() => {
    const id = requestAnimationFrame(() => window.dispatchEvent(new Event("resize")));
    return () => cancelAnimationFrame(id);
  }, []);

  return (
    <div style={{ position: "fixed", inset: 0, width: "100vw", height: "100vh", background: "#e8a06a", overflow: "hidden" }}>
      <Canvas
        shadows
        dpr={rtx ? [1, 2] : [1, 1.5]}
        gl={{ antialias: true }}
        camera={{ fov: 55, near: 0.5, far: 400, position: [0, 6, 18] }}
      >
        <Suspense fallback={null}>
          <fog attach="fog" args={["#f0b072", 55, 190]} />
          {/* low mieCoefficient keeps the sun a small disc instead of a
              sky-filling glare bomb — the halo comes from this shader, not bloom */}
          <Sky
            distance={450000}
            sunPosition={SUN}
            turbidity={7}
            rayleigh={2.4}
            mieCoefficient={0.005}
            mieDirectionalG={0.95}
          />

          <hemisphereLight args={["#ffe0b0", "#4a6b3a", 0.65]} />
          <ambientLight intensity={0.18} />
          <directionalLight
            position={SUN}
            intensity={rtx ? 1.9 : 1.7}
            color="#ffd39a"
            castShadow
            shadow-mapSize-width={rtx ? 2048 : 1024}
            shadow-mapSize-height={rtx ? 2048 : 1024}
            shadow-camera-left={-45}
            shadow-camera-right={45}
            shadow-camera-top={45}
            shadow-camera-bottom={-45}
            shadow-camera-near={1}
            shadow-camera-far={220}
            shadow-bias={-0.0004}
          />

          <EnvReflections enabled={rtx} />
          <Ground rtx={rtx} />
          <Track rtx={rtx} />
          <BowlingAlley rtx={rtx} />
          <Car controls={controls} color="#ef4444" rtx={rtx} />
          <Dust />
          {gates.map((g) => (
            <ProjectMarker
              key={g.project.id}
              project={g.project}
              position={g.position}
              angle={g.angle}
              onEnter={setActive}
              onExit={(proj) => setActive((cur) => (cur?.id === proj.id ? null : cur))}
            />
          ))}

          <FollowCam />
          <AdaptiveDpr pixelated />

          {rtx && (
            <EffectComposer multisampling={0}>
              {/* threshold high enough that the sunset sky never blooms —
                  only true emissives (banners, lights, dashes) glow */}
              <Bloom intensity={0.3} luminanceThreshold={0.92} luminanceSmoothing={0.12} mipmapBlur />
              <Vignette eskil={false} offset={0.15} darkness={0.55} />
              <SMAA />
            </EffectComposer>
          )}
        </Suspense>
      </Canvas>

      <Hud rtx={rtx} setRtx={setRtx} active={active} />
    </div>
  );
}

function Hud({
  rtx,
  setRtx,
  active,
}: {
  rtx: boolean;
  setRtx: (v: boolean) => void;
  active: DriveProject | null;
}) {
  const mono = "var(--font-mono), ui-monospace, monospace";
  return (
    <>
      {/* top bar */}
      <div
        style={{
          position: "absolute",
          top: 16,
          left: 18,
          right: 18,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          pointerEvents: "none",
          fontFamily: mono,
        }}
      >
        <a
          href="/"
          style={{
            pointerEvents: "auto",
            textDecoration: "none",
            color: "#1f2937",
            background: "rgba(255,255,255,0.7)",
            backdropFilter: "blur(6px)",
            padding: "7px 12px",
            borderRadius: 8,
            fontSize: 12,
            border: "1px solid rgba(0,0,0,0.08)",
          }}
        >
          ← back to site
        </a>
        <button
          onClick={() => setRtx(!rtx)}
          style={{
            pointerEvents: "auto",
            cursor: "pointer",
            fontFamily: mono,
            fontSize: 12,
            fontWeight: 500,
            padding: "7px 13px",
            borderRadius: 8,
            border: "1px solid rgba(0,0,0,0.12)",
            color: rtx ? "#0a0c12" : "#374151",
            background: rtx ? "#86efac" : "rgba(255,255,255,0.7)",
            backdropFilter: "blur(6px)",
          }}
        >
          RTX {rtx ? "ON" : "OFF"}
        </button>
      </div>

      {/* controls hint */}
      <div
        style={{
          position: "absolute",
          bottom: 18,
          left: "50%",
          transform: "translateX(-50%)",
          fontFamily: mono,
          fontSize: 11.5,
          color: "#1f2937",
          background: "rgba(255,255,255,0.62)",
          backdropFilter: "blur(6px)",
          padding: "8px 14px",
          borderRadius: 10,
          border: "1px solid rgba(0,0,0,0.08)",
          textAlign: "center",
          lineHeight: 1.6,
          pointerEvents: "none",
          whiteSpace: "nowrap",
        }}
      >
        <b>WASD / arrows</b> drive&nbsp;·&nbsp;<b>space</b> handbrake (drift)&nbsp;·&nbsp;<b>R</b> reset
      </div>

      {/* active project card */}
      {active && (
        <div
          style={{
            position: "absolute",
            bottom: 70,
            left: "50%",
            transform: "translateX(-50%)",
            fontFamily: mono,
            background: "rgba(10,12,18,0.86)",
            color: "#fafafa",
            padding: "14px 20px",
            borderRadius: 12,
            border: `1px solid ${active.color}`,
            textAlign: "center",
            minWidth: 220,
          }}
        >
          <div style={{ fontSize: 10, letterSpacing: 1.5, color: active.color, textTransform: "uppercase" }}>
            {active.tag}
          </div>
          <div style={{ fontSize: 18, fontWeight: 600, marginTop: 3 }}>{active.title}</div>
          <div style={{ fontSize: 11, color: "#9ca3af", marginTop: 6 }}>press E to open (coming soon)</div>
        </div>
      )}
    </>
  );
}
