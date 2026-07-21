"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { makeTrackCurve, TRACK_WIDTH } from "./trackData";

/**
 * The drift track: a flat asphalt ribbon on the grass following the shared
 * loop spline, plus flat red/white kerbs hugging both edges wherever the
 * curvature is high (detected numerically from the spline — no hand-placing).
 */
export default function Track({ rtx = false }: { rtx?: boolean }) {
  const { road, curbs } = useMemo(() => {
    const curve = makeTrackCurve();
    const N = 400;
    const hw = TRACK_WIDTH / 2;
    const spaced = curve.getSpacedPoints(N); // N+1 pts, last === first
    const pts = spaced.slice(0, N); // distinct points, index mod N
    const up = new THREE.Vector3(0, 1, 0);

    // per-point tangent + left normal
    const tans: THREE.Vector3[] = [];
    const lefts: THREE.Vector3[] = [];
    for (let i = 0; i < N; i++) {
      const t = new THREE.Vector3().subVectors(pts[(i + 1) % N], pts[i]).setY(0).normalize();
      tans.push(t);
      lefts.push(new THREE.Vector3().crossVectors(up, t).normalize());
    }

    // --- road ribbon ---
    const pos: number[] = [];
    const idx: number[] = [];
    for (let i = 0; i <= N; i++) {
      const m = i % N;
      const p = pts[m];
      const l = lefts[m];
      pos.push(p.x + l.x * hw, 0.02, p.z + l.z * hw);
      pos.push(p.x - l.x * hw, 0.02, p.z - l.z * hw);
    }
    for (let i = 0; i < N; i++) {
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    const road = new THREE.BufferGeometry();
    road.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    road.setIndex(idx);
    road.computeVertexNormals();

    // --- curvature (smoothed tangent-angle change per step) ---
    const angleOf = (v: THREE.Vector3) => Math.atan2(v.x, v.z);
    const wrap = (a: number) => {
      while (a > Math.PI) a -= Math.PI * 2;
      while (a < -Math.PI) a += Math.PI * 2;
      return a;
    };
    const raw: number[] = [];
    for (let i = 0; i < N; i++) {
      raw.push(Math.abs(wrap(angleOf(tans[(i + 1) % N]) - angleOf(tans[i]))));
    }
    const curv: number[] = [];
    const W = 6; // smoothing window so kerbs don't flicker on/off
    for (let i = 0; i < N; i++) {
      let s = 0;
      for (let k = -W; k <= W; k++) s += raw[(i + k + N) % N];
      curv.push(s / (2 * W + 1));
    }

    // --- kerbs: alternating red/white quads at the edges of real corners ---
    // A closed loop is always curving, so the threshold is relative to the
    // lap's mean curvature — only genuinely-tighter-than-average corners kerb.
    const mean = curv.reduce((a, b) => a + b, 0) / N;
    const CURVY = mean * 1.35;
    const SEG = 3; // samples per kerb quad (~1.6 m each)
    // Dilate the corner mask so kerb runs extend past each apex instead of
    // reading as a lone pad — especially on the inside edge where tight-apex
    // quads get dropped or narrowed.
    const D = 12; // samples (~6.5 m) of extension on each end of a corner
    const mask = new Array<boolean>(N).fill(false);
    for (let i = 0; i < N; i++) {
      if (curv[i] < CURVY) continue;
      for (let k = -D; k <= D; k++) mask[(i + k + N) % N] = true;
    }
    const cpos: number[] = [];
    const ccol: number[] = [];
    const cidx: number[] = [];
    const RED = [0.82, 0.11, 0.11];
    const WHITE = [0.95, 0.93, 0.9];
    const v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    const e1 = new THREE.Vector3();
    const e2 = new THREE.Vector3();
    let quad = 0;
    for (let i = 0; i < N; i += SEG) {
      if (!mask[i]) continue;
      const j = (i + SEG) % N;
      const col = quad % 2 === 0 ? RED : WHITE;
      for (const side of [1, -1]) {
        const inner = hw - 0.15;
        // Inside a tight apex a wide kerb folds over itself (bowtie quad →
        // downward normal). Try full width first, then a slimmer strip that
        // hugs the apex, before giving up on this quad.
        for (const width of [1.0, 0.5, 0.25]) {
          const outer = hw + width;
          const corners: [number, number][] = [
            [i, inner], [i, outer], [j, inner], [j, outer],
          ];
          corners.forEach(([m, off], k) => {
            const p = pts[m];
            const l = lefts[m];
            v[k].set(p.x + l.x * off * side, 0.035, p.z + l.z * off * side);
          });
          const order = side === 1 ? [0, 2, 1, 1, 2, 3] : [0, 1, 2, 1, 3, 2];
          e1.subVectors(v[order[1]], v[order[0]]);
          e2.subVectors(v[order[2]], v[order[0]]);
          const ny1 = e1.cross(e2).y;
          e1.subVectors(v[order[4]], v[order[3]]);
          e2.subVectors(v[order[5]], v[order[3]]);
          const ny2 = e1.cross(e2).y;
          if (ny1 <= 0 || ny2 <= 0) continue; // folded — retry narrower
          const base = cpos.length / 3;
          for (const vert of v) {
            cpos.push(vert.x, vert.y, vert.z);
            ccol.push(...col);
          }
          for (const o of order) cidx.push(base + o);
          break;
        }
      }
      quad++;
    }
    const curbs = new THREE.BufferGeometry();
    curbs.setAttribute("position", new THREE.Float32BufferAttribute(cpos, 3));
    curbs.setAttribute("color", new THREE.Float32BufferAttribute(ccol, 3));
    curbs.setIndex(cidx);
    curbs.computeVertexNormals();

    return { road, curbs };
  }, []);

  return (
    <group>
      <mesh geometry={road} receiveShadow>
        <meshStandardMaterial color="#2b2b31" roughness={rtx ? 0.6 : 0.95} metalness={0.05} />
      </mesh>
      <mesh geometry={curbs} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.8} metalness={0.05} />
      </mesh>
    </group>
  );
}
