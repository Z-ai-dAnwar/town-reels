// The composition: one three.js world posed per frame by the Director (story.ts), plus comic stickers as a 2D overlay placed
// inside the Shorts safe box. The composition id, length and size come from reel.json (frames.mjs and stills.mjs read it too).
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { World, SKY_HOR } from "./world";
import { Director, STICKERS } from "./story";
import reel from "../../reel.json";

const Inner: React.FC = () => {
  const f = useCurrentFrame();
  const { camera, scene, gl } = useThree();
  const dir = useMemo(() => {
    gl.toneMapping = THREE.NeutralToneMapping;
    gl.shadowMap.type = THREE.PCFSoftShadowMap;
    scene.fog = new THREE.Fog(SKY_HOR, 70, 320);
    return new Director(new World());
  }, [gl, scene]);
  dir.update(f, camera as THREE.PerspectiveCamera);
  return <primitive object={dir.w.root} dispose={null} />;
};

const font = '"DejaVu Sans", "Arial Black", Arial, sans-serif';
const Stickers: React.FC<{ f: number }> = ({ f }) => (
  <>
    {STICKERS.map((s, i) => {
      const t = f - s.at;
      if (t < 0 || t >= s.dur) return null;
      const pop = t < 3 ? 0.6 + (0.55 * t) / 3 : t < 6 ? 1.15 - (0.15 * (t - 3)) / 3 : 1;
      const out = s.dur - t < 4 ? (s.dur - t) / 4 : 1;
      const wob = Math.sin(t * 0.25) * 4;
      const common: React.CSSProperties = {
        position: "absolute", left: `${s.x}%`, top: `${s.y}%`, transform: `translate(-50%, -50%) translateY(${wob}px) scale(${pop * out}) rotate(${i % 2 ? -4 : 4}deg)`,
        fontFamily: font, fontWeight: 900, textAlign: "center", whiteSpace: s.bubble ? "normal" : "nowrap",
      };
      if (s.bubble)
        return (
          <div key={i} style={{ ...common, width: 760, padding: "26px 34px", background: "#ffffff", color: "#141418", fontSize: 54, lineHeight: 1.15,
            border: "8px solid #0b0a0c", borderRadius: 48, boxShadow: "10px 12px 0 #0b0a0c" }}>
            {s.t}
            <div style={{ position: "absolute", left: 120, bottom: -46, width: 0, height: 0, borderLeft: "26px solid transparent", borderRight: "26px solid transparent", borderTop: "46px solid #0b0a0c" }} />
          </div>
        );
      return (
        <div key={i} style={{ ...common, fontSize: s.size ?? 130, color: s.c ?? "#ffd21f", WebkitTextStroke: "10px #0b0a0c", paintOrder: "stroke fill", textShadow: "10px 12px 0 #0b0a0c", letterSpacing: 2 }}>
          {s.t}
        </div>
      );
    })}
  </>
);

export const HatTown: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: SKY_HOR }}>
      <ThreeCanvas width={reel.width} height={reel.height} shadows gl={{ antialias: true, preserveDrawingBuffer: true }} camera={{ fov: 50, near: 0.15, far: 1500 }}>
        <Inner />
      </ThreeCanvas>
      <Stickers f={f} />
    </AbsoluteFill>
  );
};
