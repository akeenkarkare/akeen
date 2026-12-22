"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { Sky, AdaptiveDpr } from "@react-three/drei";
import { EffectComposer, Bloom, Vignette, SMAA } from "@react-three/postprocessing";
import Car from "./Car";
import Ground from "./Ground";
import Track from "./Track";
import Dust from "./Dust";
import FollowCam from "./FollowCam";
import RemoteCars from "./RemoteCars";
import { driftScore } from "./driftScore";
import { getIdentity, type Identity } from "./identity";
import { connectRoom, disconnectRoom, net } from "./net";
import { useControls } from "./useControls";
import { useReducer } from "react";

const SUN: [number, number, number] = [-60, 12, -80];
const MONO = "var(--font-mono), ui-monospace, monospace";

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

export default function DriveScene() {
  const controls = useControls();
  const [rtx, setRtx] = useState(false);
  const [identity] = useState(getIdentity);

  // join the island room; leave on unmount (guarded against strict-mode remounts)
  useEffect(() => {
    connectRoom(identity);
    return () => disconnectRoom();
  }, [identity]);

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
          <Car controls={controls} color={identity.color} rtx={rtx} />
          <RemoteCars rtx={rtx} />
          <Dust />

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

      <Hud rtx={rtx} setRtx={setRtx} />
      <DriftHud />
      <OnlinePill identity={identity} />
    </div>
  );
}

/** Bottom-left: who you are + how many drivers share the island right now. */
function OnlinePill({ identity }: { identity: Identity }) {
  const [, force] = useReducer((x: number) => x + 1, 0);
  useEffect(() => {
    net.listeners.add(force);
    // connection state can change without a roster event — poll it lazily
    const iv = setInterval(force, 2000);
    return () => {
      net.listeners.delete(force);
      clearInterval(iv);
    };
  }, []);

  const online = net.connected ? net.players.size + 1 : 0;
  return (
    <div
      style={{
        position: "absolute",
        bottom: 18,
        left: 18,
        fontFamily: MONO,
        fontSize: 11.5,
        color: "#1f2937",
        background: "rgba(255,255,255,0.62)",
        backdropFilter: "blur(6px)",
        padding: "7px 12px",
        borderRadius: 10,
        border: "1px solid rgba(0,0,0,0.08)",
        pointerEvents: "none",
        display: "flex",
        alignItems: "center",
        gap: 7,
      }}
    >
      <span
        style={{
          width: 9,
          height: 9,
          borderRadius: 9,
          background: identity.color,
          display: "inline-block",
        }}
      />
      <span>{identity.name}</span>
      <span style={{ color: "#6b7280" }}>
        · {net.connected ? `${online} online` : "offline (solo)"}
      </span>
    </div>
  );
}

function Hud({ rtx, setRtx }: { rtx: boolean; setRtx: (v: boolean) => void }) {
  const mono = MONO;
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

    </>
  );
}

/**
 * Drift-score overlay. Reads the mutable driftScore module on its own rAF and
 * writes straight to the DOM — zero React re-renders at 60fps.
 */
function DriftHud() {
  const totalRef = useRef<HTMLDivElement>(null);
  const chainRef = useRef<HTMLDivElement>(null);
  const popRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const s = driftScore;
      if (totalRef.current) {
        totalRef.current.textContent = String(Math.round(s.total)).padStart(6, "0");
      }
      if (chainRef.current) {
        if (s.chain > 0) {
          chainRef.current.style.opacity = "1";
          chainRef.current.textContent = `+${Math.round(s.chain)}  ×${s.mult}`;
          chainRef.current.style.color =
            s.mult >= 4 ? "#f59e0b" : s.mult >= 2 ? "#eab308" : "#374151";
          chainRef.current.style.transform = `translateX(-50%) scale(${1 + Math.min(s.mult, 5) * 0.04})`;
        } else {
          chainRef.current.style.opacity = "0";
        }
      }
      if (popRef.current) {
        if (s.bankFlash > 0) {
          popRef.current.style.opacity = String(Math.min(1, s.bankFlash / 0.4));
          popRef.current.textContent = `+${s.lastBank} banked`;
          popRef.current.style.color = "#15803d";
        } else if (s.crashFlash > 0) {
          popRef.current.style.opacity = String(Math.min(1, s.crashFlash / 0.4));
          popRef.current.textContent = "chain lost!";
          popRef.current.style.color = "#b91c1c";
        } else {
          popRef.current.style.opacity = "0";
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div style={{ pointerEvents: "none", fontFamily: MONO }}>
      {/* banked total — top centre pill */}
      <div
        style={{
          position: "absolute",
          top: 16,
          left: "50%",
          transform: "translateX(-50%)",
          textAlign: "center",
          background: "rgba(255,255,255,0.62)",
          backdropFilter: "blur(6px)",
          border: "1px solid rgba(0,0,0,0.08)",
          borderRadius: 10,
          padding: "6px 18px 8px",
        }}
      >
        <div style={{ fontSize: 9.5, letterSpacing: 2, color: "#6b7280" }}>DRIFT SCORE</div>
        <div ref={totalRef} style={{ fontSize: 24, fontWeight: 600, color: "#0a0c12", lineHeight: 1.1 }}>
          000000
        </div>
      </div>
      {/* live chain — grows with multiplier */}
      <div
        ref={chainRef}
        style={{
          position: "absolute",
          top: 78,
          left: "50%",
          transform: "translateX(-50%)",
          fontSize: 17,
          fontWeight: 600,
          opacity: 0,
          transition: "opacity 120ms",
          textShadow: "0 1px 8px rgba(255,255,255,0.7)",
        }}
      />
      {/* bank / crash popup */}
      <div
        ref={popRef}
        style={{
          position: "absolute",
          top: 106,
          left: "50%",
          transform: "translateX(-50%)",
          fontSize: 14,
          fontWeight: 600,
          opacity: 0,
          textShadow: "0 1px 8px rgba(255,255,255,0.7)",
        }}
      />
    </div>
  );
}
