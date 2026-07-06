"use client";

import * as THREE from "three";
import { shaderMaterial } from "@react-three/drei";
import { extend, type ThreeElement } from "@react-three/fiber";
import { fragmentShader, vertexShader } from "./shaders";

export const BlackHoleMaterialImpl = shaderMaterial(
  {
    uTime: 0,
    uAspect: 1,
    uCenter: new THREE.Vector2(0.45, 0.3),
    uHorizon: 0.14,
    uGlowWidth: 0.34,
    uSpiralTwist: 0.9,
    uFiberCount: 32,
    uRotationSpeed: 0.15,
    uFalloffRadius: 1.05,
    uLensStrength: 0.01,
    uWarpStrength: 0.55,
    uIntensity: 1,
  },
  vertexShader,
  fragmentShader,
);

extend({ BlackHoleMaterial: BlackHoleMaterialImpl });

export type BlackHoleMaterialInstance = InstanceType<typeof BlackHoleMaterialImpl>;

declare module "@react-three/fiber" {
  interface ThreeElements {
    blackHoleMaterial: ThreeElement<typeof BlackHoleMaterialImpl>;
  }
}
