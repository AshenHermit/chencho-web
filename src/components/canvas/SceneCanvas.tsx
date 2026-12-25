"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { Suspense } from "react";
import Experience from "./Experience";
import { TweenProvider } from "./Tween";

export default function SceneCanvas() {
  return (
    <Canvas className="w-full h-full" camera={{ position: [0, 2, 8], fov: 45 }}>
      <Suspense fallback={null}>
        <TweenProvider>
          <Experience /* scene route is read inside for now */ />
        </TweenProvider>
      </Suspense>
    </Canvas>
  );
}
