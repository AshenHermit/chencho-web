"use client";

import {
  Float,
  OrbitControls,
  Plane,
  useTexture,
  useSpriteLoader,
  useMatcapTexture,
  Text3D,
  Center,
} from "@react-three/drei";
import {
  Color,
  DoubleSide,
  EquirectangularReflectionMapping,
  Fog,
  Group,
  Object3D,
  ObjectLoader,
  Raycaster,
  TextureLoader,
  Vector3,
} from "three";
import { InstancedMesh, Layers, Mesh, PointLight } from "three";
import React, { useMemo, useRef } from "react";
import { extend, useFrame, useLoader, useThree } from "@react-three/fiber";
import {
  OBJLoader,
  type OrbitControls as OrbitControlsImpl,
} from "three-stdlib";
import Butterfly from "./Butterfly";
import {
  Bloom,
  DepthOfField,
  EffectComposer,
  Noise,
  Vignette,
} from "@react-three/postprocessing";
import { Swarm } from "./Swarm";
import { useOBJGeometry } from "@/hooks/useOBJGeometry";
import { createNoise2D } from "simplex-noise";

import { create } from "zustand";
import { useRouter } from "next/navigation";
import { useTween } from "./Tween";
import TWEEN from "@tweenjs/tween.js";
import { useEnabler, useFadeInTween, useFadeOutTween } from "./Enabler";

type HomeSceneState = {
  isDraggingCritter: boolean;
  setIsDraggingCritter: (dragging: boolean) => void;
};

export const useHomeSceneStore = create<HomeSceneState>((set) => ({
  isDraggingCritter: false,
  setIsDraggingCritter: (dragging: boolean) =>
    set({ isDraggingCritter: dragging }),
}));

function seededRandom(seed: number) {
  return () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
}

function CameraRig({ enabled }: { enabled?: boolean }) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);

  const focusing = React.useRef(false);
  const { isDraggingCritter } = useHomeSceneStore();

  useFrame((state, delta) => {
    if (!controlsRef.current) return;

    const target = controlsRef.current.target;
    const desired = [0, 0, 0];

    target.x += (desired[0] - target.x) * Math.min(1, delta * 2.5);
    target.y += (desired[1] - target.y) * Math.min(1, delta * 2.5);
    target.z += (desired[2] - target.z) * Math.min(1, delta * 2.5);
    if (
      target.distanceTo(new Vector3(desired[0], desired[1], desired[2])) < 0.1
    ) {
      focusing.current = true;
    } else {
      focusing.current = false;
    }

    controlsRef.current.update();
  });

  const { tweenGroup } = useTween();
  const { camera } = useThree();

  React.useEffect(() => {
    if (enabled) {
      tweenGroup.add(
        new TWEEN.Tween(camera.position)
          .to({ x: 10, y: 10, z: 10 }, 1000)
          .easing(TWEEN.Easing.Quadratic.InOut)
          .onUpdate((pos) => {
            camera.position.copy(pos);
          })
          .start(),
      );
    }
  }, [enabled]);

  return (
    <>
      {enabled && (
        <OrbitControls
          ref={controlsRef}
          enableDamping
          makeDefault
          enabled={!isDraggingCritter}
          enablePan={true}
          maxDistance={16}
          minDistance={4}
        />
      )}
    </>
  );
}

function Hadgehog({
  seed,
  text,
  href,
  color,
}: {
  seed: number;
  text?: string;
  href?: string;
  color?: string;
}) {
  const router = useRouter();
  const hadgehog = useLoader(OBJLoader, "/models/home/hadgehog.obj");
  const hadgehog_texture = useTexture("/models/home/hadgehog.png");
  const geometry = useOBJGeometry(hadgehog);
  const mesh = React.useRef<Mesh | null>(null);
  const group = React.useRef<Group | null>(null);
  const linkLight = React.useRef<PointLight | null>(null);
  const speedSmoothRef = React.useRef<number>(0);
  const raycaster = useMemo(() => new Raycaster(), []);
  const scene = useThree((state) => state.scene);
  const speed = 0.8;
  const noiseDensity = 0.1;
  const isDraggingCritter = useHomeSceneStore(
    (state) => state.isDraggingCritter,
  );
  const setIsDraggingCritter = useHomeSceneStore(
    (state) => state.setIsDraggingCritter,
  );

  const noise2DRef = useRef<((x: number, y: number) => number) | null>(null);
  if (!noise2DRef.current) {
    noise2DRef.current = createNoise2D(seededRandom(seed));
  }

  const motionX = React.useRef(0);
  const motionZ = React.useRef(0);

  const isPointingOn = React.useRef(false);
  const isDragging = React.useRef(false);
  const onPointerDown = () => {
    isDragging.current = true;
    setIsDraggingCritter(true);
  };
  const onPointerEnter = () => {
    isPointingOn.current = true;
  };
  const onPointerLeave = () => {
    isPointingOn.current = false;
  };
  React.useEffect(() => {
    const handleMouseUp = () => {
      isDragging.current = false;
      setIsDraggingCritter(false);
    };
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [setIsDraggingCritter]);

  const isLinkHovered = React.useRef(false);

  const onLinkPointerEnter = () => {
    isLinkHovered.current = true;
  };
  const onLinkPointerLeave = () => {
    isLinkHovered.current = false;
  };
  const onLinkClick = () => {
    if (href) {
      router.push(href);
    }
  };

  const timeRef = React.useRef(seed);
  const timeTargetRef = React.useRef(seed);

  const { fadingIn, fadingOut, enabled } = useEnabler();

  useFrame((state, delta) => {
    if (!mesh.current) return;
    if (!group.current) return;
    if (fadingIn || fadingOut || !enabled) return;
    delta = Math.min(delta, 1 / 60);

    const noise2D = noise2DRef.current!;
    if (!isPointingOn.current) {
      timeTargetRef.current += delta;
      speedSmoothRef.current += (speed - speedSmoothRef.current) * 0.9 * delta;
    } else {
      speedSmoothRef.current += (0 - speedSmoothRef.current) * 0.9 * delta;
    }
    timeRef.current += (timeTargetRef.current - timeRef.current) * 0.9 * delta;
    const time = timeRef.current;
    const noiseX = noise2D(time * noiseDensity, seed);
    const noiseZ = noise2D(time * noiseDensity, seed + 100);
    let mx = Math.sin(group.current.rotation.y - Math.PI / 2) + noiseX;
    let mz = Math.cos(group.current.rotation.y - Math.PI / 2) + noiseZ;

    const dx = 0 - group.current.position.x;
    const dz = 0 - group.current.position.z;
    const dist = Math.sqrt(dx * dx + dz * dz) || 1e-6;
    const pull = Math.min(2, Math.max(0, (dist * dist) / 20));
    const dirX = (dx / dist) * pull;
    const dirZ = (dz / dist) * pull;

    mx += dirX;
    mz += dirZ;
    const len = Math.sqrt(mx * mx + mz * mz) || 1e-6;
    mx /= len;
    mz /= len;

    group.current.position.x =
      group.current.position.x + mx * delta * speedSmoothRef.current;
    group.current.position.z =
      group.current.position.z + mz * delta * speedSmoothRef.current;
    mesh.current.rotation.x = Math.sin(time * 10.0 * speed) * 0.2;
    mesh.current.position.y = Math.cos(time * 20.0 * speed) * 0.1;
    if (isDragging.current) {
      mesh.current.position.y += 0.2;
    }

    if (isDragging.current) {
      raycaster.setFromCamera(state.pointer, state.camera);
      raycaster.layers.set(1);
      const hits = raycaster.intersectObjects(scene.children, true);
      const target = new Vector3(0, 0, 0);
      if (hits.length > 0) {
        target.copy(hits[0].point);
      } else {
        raycaster.ray.at(8, target);
      }
      group.current.position.x = target.x;
      group.current.position.y = target.y;
      group.current.position.z = target.z;
    } else {
      raycaster.set(
        group.current.position.clone().add(new Vector3(0, 1, 0)),
        new Vector3(0, -1, 0),
      );
      raycaster.layers.set(1);
      const hits = raycaster.intersectObjects(scene.children, true);
      if (hits.length > 0) {
        group.current.position.y = hits[0].point.y + hits[0].normal!.y * 0.01;
      }
    }

    let rotY = Math.atan2(mx, mz) + Math.PI / 2;
    group.current.rotation.y = rotY;

    if (linkLight.current) {
      if (href && isLinkHovered.current) {
        linkLight.current.intensity = 100;
      } else {
        linkLight.current.intensity = 10;
      }
    }
  });

  React.useEffect(() => {
    if (group.current && fadingIn && enabled) {
      group.current.position.set(
        (Math.random() - 0.5) * 5,
        -1.3,
        (Math.random() - 0.5) * 5,
      );
    }
  }, [fadingIn, enabled]);

  return (
    <>
      <group ref={group} position={[0, -1.3, 0]}>
        <group ref={mesh} position={[0, 0, 0]}>
          <mesh
            geometry={geometry}
            position={[0, 0, 0]}
            scale={1}
            onPointerEnter={onPointerEnter}
            onPointerDown={onPointerDown}
            onPointerLeave={onPointerLeave}
          >
            <meshStandardMaterial
              roughness={1}
              metalness={0}
              map={hadgehog_texture}
            />
          </mesh>
          {text && (
            <>
              <pointLight
                position={[0, 1.5, 0]}
                intensity={10}
                distance={6}
                ref={linkLight}
                color={color}
              ></pointLight>
              <Center position={[0, 1.3, 0]}>
                <Text3D
                  scale={[1, 1, 1]}
                  size={1}
                  font={"/fonts/Caveat_Regular.json"}
                  curveSegments={1}
                  height={0.2}
                  bevelEnabled={true}
                  bevelThickness={0.02}
                  bevelSize={0.02}
                  bevelOffset={0}
                  bevelSegments={1}
                  lineHeight={0.9}
                  letterSpacing={0.01}
                  onPointerEnter={onLinkPointerEnter}
                  onPointerLeave={onLinkPointerLeave}
                  onClick={onLinkClick}
                >
                  {text}
                  <meshStandardMaterial
                    roughness={1}
                    metalness={0}
                    emissive={color}
                  />
                </Text3D>
              </Center>
            </>
          )}
        </group>
      </group>
    </>
  );
}

function Land() {
  const land = useLoader(OBJLoader, "/models/home/land.obj");
  const land_texture = useTexture("/models/home/grass.png");
  const geometry = useOBJGeometry(land);
  const layers = new Layers();
  layers.enable(0);
  layers.enable(1);

  const group = useRef<Group | null>(null);

  useFadeOutTween((duration) => {
    return {
      tween: new TWEEN.Tween(group.current!.position)
        .to({ y: -60 }, duration)
        .easing(TWEEN.Easing.Quadratic.InOut),
    };
  }, []);
  useFadeInTween((duration) => {
    return {
      tween: new TWEEN.Tween(group.current!.position)
        .to({ y: 0 }, duration)
        .easing(TWEEN.Easing.Quadratic.InOut),
    };
  }, []);

  return (
    <group ref={group} position={[0, -60, 0]}>
      <Hadgehog seed={0} text="гэлери" href="/gallery" color="#9dfff5" />
      <Hadgehog seed={100} text="space" href="/space" color="#9db2ff" />
      <mesh geometry={geometry} position={[0, -5, 0]} scale={5} layers={layers}>
        <meshStandardMaterial map={land_texture} />
      </mesh>
    </group>
  );
}

export function HomeScene() {
  const three = useThree();
  const { enabled, fadingIn } = useEnabler();

  const texture = useLoader(TextureLoader, "/textures/bg/park.jpg");
  React.useEffect(() => {
    if (texture && fadingIn && enabled) {
      texture.mapping = EquirectangularReflectionMapping;
      three.scene.background = texture;
      three.scene.environment = texture;
    }
  }, [texture, enabled, fadingIn]);

  return (
    <>
      {/* <directionalLight position={[5, 8, 5]} intensity={2.4} castShadow /> */}
      <CameraRig enabled={enabled} />
      {enabled && <Land />}
    </>
  );
}
