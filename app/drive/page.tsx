"use client";

import dynamic from "next/dynamic";

// The whole thing is WebGL + client-only (no SSR). Loads only when someone
// actually opens /drive, so the main site never pays for three.js.
const DriveScene = dynamic(() => import("@/components/drive/DriveScene"), {
  ssr: false,
  loading: () => (
    <div
      style={{
        position: "fixed",
        inset: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#e8a06a",
        color: "#1f2937",
        fontFamily: "var(--font-mono), ui-monospace, monospace",
        fontSize: 13,
      }}
    >
      warming up the engine…
    </div>
  ),
});

export default function DrivePage() {
  return <DriveScene />;
}
