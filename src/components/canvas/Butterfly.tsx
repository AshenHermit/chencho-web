"use client";

import { SpriteAnimator, useSpriteLoader } from "@react-three/drei";
import type { Group, Intersection, Mesh } from "three";
import { createNoise2D } from "simplex-noise";
import React, { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Raycaster, Vector3 } from "three";
import type { MutableRefObject } from "react";

function seededRandom(seed: number) {
  return () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
}

type ButterflyProps = {
  target: MutableRefObject<Vector3 | null>;
  spriteDataset: React.ComponentProps<typeof SpriteAnimator>["spriteDataset"];
  speed?: number;
  noiseDensity?: number;
  startPosition?: [number, number, number];
};

export default function Butterfly({
  target,
  spriteDataset,
  speed = 0.03,
  noiseDensity = 10,
  startPosition = [0, 0, 0],
}: ButterflyProps) {
  const groupRef = useRef<Group | null>(null);
  const timeRef = useRef(0);
  const rotZRef = useRef(0);

  const seedRef = useRef(Math.random() * 1000);
  const noise2DRef = useRef<((x: number, y: number) => number) | null>(null);
  if (!noise2DRef.current) {
    noise2DRef.current = createNoise2D(seededRandom(seedRef.current));
  }

  const startPosRef = useRef({
    x: startPosition[0],
    y: startPosition[1],
    z: startPosition[2],
  });

  useFrame((_, delta) => {
    const group = groupRef.current;
    if (!group) return;

    timeRef.current += delta;
    const time = timeRef.current;
    const seed = seedRef.current;
    const noise2D = noise2DRef.current!;

    const pos = group.position;
    let rotZ = rotZRef.current;

    if (target.current) {
      startPosRef.current.x = target.current.x;
      startPosRef.current.y = target.current.y;
      startPosRef.current.z = target.current.z;
    }
    const start = startPosRef.current;

    const noiseScale = 1.0 / 5.0;

    const motionX =
      Math.cos(rotZ + Math.PI / 2) +
      noise2D(time * noiseDensity, seed + 0) * noiseScale;
    const motionY =
      Math.sin(rotZ + Math.PI / 2) +
      noise2D(time * noiseDensity, seed + 100) * noiseScale;
    const motionZ = noise2D(time * noiseDensity, seed + 200) * noiseScale * 2.0;

    const dx = start.x - pos.x;
    const dy = start.y - pos.y;
    const dz = start.z - pos.z;
    const dist = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
    const pull = Math.min(2, Math.max(0, (dist * dist) / 10));
    const dirX = (dx / dist) * pull;
    const dirY = (dy / dist) * pull;
    const dirZ = (dz / dist) * pull;

    let mx = motionX + dirX;
    let my = motionY + dirY;
    let mz = motionZ + dirZ;
    const len = Math.sqrt(mx * mx + my * my + mz * mz) || 1e-6;
    mx /= len;
    my /= len;
    mz /= len;

    pos.x += mx * speed;
    pos.y += my * speed;
    pos.z += mz * speed;

    rotZ = Math.atan2(my, mx) - Math.PI / 2;
    rotZRef.current = rotZ;
    group.rotation.z = rotZ;
  });

  return (
    <SpriteAnimator
      ref={groupRef}
      position={startPosition}
      fps={15 + Math.floor(Math.random() * 3)}
      meshProps={{
        frustumCulled: false,
        scale: 1,
        raycast: (
          _object: Mesh,
          _raycaster: Raycaster,
          _intersects: Intersection[],
        ) => true,
      }}
      autoPlay
      loop
      flipX={false}
      numberOfFrames={4}
      startFrame={0}
      castShadow={true}
      frameName="butterfly0000.png"
      spriteDataset={spriteDataset}
      asSprite={false}
      alphaTest={0.01}
    >
      <pointLight
        position={[0, 0, 0]}
        intensity={2}
        distance={50}
        color="white"
      />
    </SpriteAnimator>
  );
}

export function CursorTargetAndButterflies({ count }: { count: number }) {
  const { camera, scene, pointer } = useThree();
  const raycasterRef = useRef<Raycaster | null>(null);
  const targetRef = useRef(new Vector3(0, 0.5, 0));
  const cursorPosRef = useRef(new Vector3(0, 1, 0));

  const butterflyStarts = React.useMemo(
    () =>
      Array.from(
        { length: count },
        () =>
          [
            (Math.random() - 0.5) * 4,
            (Math.random() - 0.5) * 4,
            (Math.random() - 0.5) * 4,
          ] as [number, number, number],
      ),
    [count],
  );

  const { spriteObj: spriteDataset } = useSpriteLoader(
    "/textures/effects/butterfly/spritesheet.png",
    "/textures/effects/butterfly/spritesheet.json",
    null,
  );

  useFrame(() => {
    if (!raycasterRef.current) raycasterRef.current = new Raycaster();
    const raycaster = raycasterRef.current;
    raycaster.setFromCamera(pointer, camera);

    const hits = raycaster.intersectObjects(scene.children, true);
    if (hits.length > 0) {
      targetRef.current.copy(hits[0].point);
    } else {
      raycaster.ray.at(8, targetRef.current);
    }
    targetRef.current.add(
      camera.position
        .clone()
        .sub(targetRef.current)
        .normalize()
        .multiplyScalar(0.4),
    );
    cursorPosRef.current.lerp(targetRef.current, 0.2);
  });

  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <Butterfly
          key={i}
          target={cursorPosRef}
          spriteDataset={spriteDataset}
          speed={0.1}
          noiseDensity={20}
          startPosition={butterflyStarts[i]}
        />
      ))}
    </>
  );
}
