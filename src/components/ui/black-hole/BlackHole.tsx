"use client";

import { useEffect, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { BlackHoleScene } from "./BlackHoleScene";

interface BlackHoleProps {
  /** Normalized [x, y] position of the black hole center, aspect-corrected clip space. */
  center?: [number, number];
  className?: string;
}

function useReducedMotionOrMobile() {
  const [reduce, setReduce] = useState(false);

  useEffect(() => {
    const mobileQuery = window.matchMedia("(max-width: 768px)");
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    const update = () => setReduce(mobileQuery.matches || motionQuery.matches);
    update();

    mobileQuery.addEventListener("change", update);
    motionQuery.addEventListener("change", update);
    return () => {
      mobileQuery.removeEventListener("change", update);
      motionQuery.removeEventListener("change", update);
    };
  }, []);

  return reduce;
}

/** Static CSS approximation used on mobile / reduced-motion, no WebGL cost. */
function BlackHoleFallback() {
  return (
    <div
      className="absolute inset-0"
      style={{
        background:
          "radial-gradient(circle at 68% 32%, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 9%, rgba(120,175,255,0.55) 14%, rgba(70,110,190,0.22) 26%, rgba(10,15,30,0.08) 42%, rgba(0,0,0,0) 62%)",
      }}
    />
  );
}

export function BlackHole({ center = [0.45, 0.3], className }: BlackHoleProps) {
  const reduceEffort = useReducedMotionOrMobile();

  if (reduceEffort) {
    return (
      <div className={className}>
        <BlackHoleFallback />
      </div>
    );
  }

  return (
    <div className={className}>
      <Canvas
        dpr={[1, 1.75]}
        gl={{ antialias: false, alpha: true }}
        camera={{ position: [0, 0, 5], fov: 45 }}
      >
        <BlackHoleScene center={center} />
      </Canvas>
    </div>
  );
}
