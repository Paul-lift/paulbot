"use client";

import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import "./BlackHoleMaterial";
import type { BlackHoleMaterialInstance } from "./BlackHoleMaterial";
import { StarField } from "./StarField";

interface BlackHoleSceneProps {
  center?: [number, number];
  starCount?: number;
}

export function BlackHoleScene({ center = [0.45, 0.3], starCount = 1200 }: BlackHoleSceneProps) {
  const materialRef = useRef<BlackHoleMaterialInstance>(null);
  const { size } = useThree();

  useFrame((_, delta) => {
    const material = materialRef.current;
    if (!material) return;
    material.uTime += delta;
    material.uAspect = size.width / size.height;
  });

  return (
    <>
      <StarField count={starCount} />
      <mesh renderOrder={1}>
        <planeGeometry args={[2, 2]} />
        <blackHoleMaterial
          ref={materialRef}
          uCenter={new THREE.Vector2(...center)}
          transparent
          depthTest={false}
          depthWrite={false}
        />
      </mesh>
    </>
  );
}
