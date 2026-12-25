"use client";

import { OrbitControls, Plane, useTexture } from "@react-three/drei";
import { useFrame, useLoader, useThree } from "@react-three/fiber";
import React, { useMemo, useRef } from "react";
import {
  DoubleSide,
  EquirectangularReflectionMapping,
  Fog,
  Group,
  Mesh,
  MeshStandardMaterial,
  Texture,
  TextureLoader,
  Vector3,
} from "three";
import {
  OBJLoader,
  type OrbitControls as OrbitControlsImpl,
} from "three-stdlib";
import { Swarm } from "./Swarm";
import { CursorTargetAndButterflies } from "./Butterfly";
import { useOBJGeometry } from "@/hooks/useOBJGeometry";
import TWEEN from "@tweenjs/tween.js";
import { useTween } from "./Tween";
import { useEnabler, useFadeInTween, useFadeOutTween } from "./Enabler";
import { useCurrentWorkId } from "@/hooks/useCurrentWorkId";
import { Work, works } from "@/data/works";
import CustomShaderMaterial from "three-custom-shader-material";
import { paintingFaderFrag, paintingFaderVert } from "../shaders/paintingFader";

function CameraRig({ enabled }: { enabled?: boolean }) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);

  const focusing = React.useRef(false);
  const { camera } = useThree();

  useFrame((state, delta) => {
    if (!controlsRef.current) return;

    const target = controlsRef.current.target;
    const desired = [0, 0, 0];

    // target.x += (desired[0] - target.x) * Math.min(1, delta * 2.5);
    // target.y += (desired[1] - target.y) * Math.min(1, delta * 2.5);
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

  React.useEffect(() => {
    if (enabled) {
      tweenGroup.add(
        new TWEEN.Tween(camera.position)
          .to({ x: 0, y: 0, z: 16 }, 1000)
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
          enablePan={true}
          maxDistance={16}
          minDistance={4}
        />
      )}
    </>
  );
}

function Painting({
  position,
  work,
  active = false,
}: {
  position: [number, number, number];
  work: Work | null;
  active?: boolean;
}) {
  const [painting, setPainting] = React.useState<Texture | null>(null);
  const defaultTexturePath =
    "/textures/works/pics/photo_183@20-01-2026_02-36-03.jpg";

  const dissolveMap = useTexture("/textures/effects/painting_dissolve_map.png");
  const uniforms = useMemo(
    () => ({
      uDissolveTexture: { value: dissolveMap },
      uValue: { value: 0.5 },
    }),
    [dissolveMap],
  );

  React.useEffect(() => {
    let cancelled = false;

    // Drei's useTexture does not handle errors, so fall back to three.js TextureLoader for error handling
    const loader = new TextureLoader();
    const imgSrc = work?.images[0] ?? defaultTexturePath;

    loader.load(
      imgSrc,
      (tex) => {
        if (!cancelled) setPainting(tex);
      },
      undefined,
      () => {
        if (!cancelled && imgSrc !== defaultTexturePath) {
          // Try loading a fallback texture if failed to load the main one
          loader.load(defaultTexturePath, (fallbackTex) => {
            if (!cancelled) setPainting(fallbackTex);
          });
        }
      },
    );

    return () => {
      cancelled = true;
    };
  }, [work]);

  const frameMesh = React.useRef<Mesh | null>(null);
  const plane = React.useRef<Mesh | null>(null);

  let aspect = 1;
  if (painting) {
    aspect = painting.width / painting.height;
  }

  useFrame(() => {
    if (active) {
      uniforms.uValue.value += (1 - uniforms.uValue.value) * 0.05;
    } else {
      uniforms.uValue.value += (0 - uniforms.uValue.value) * 0.1;
    }
    if (painting) {
      frameMesh.current!.scale.add(
        new Vector3(5, 5 / aspect, 5)
          .sub(frameMesh.current!.scale)
          .multiplyScalar(0.05),
      );
      plane.current!.scale.add(
        new Vector3(10, 10 / aspect, 10)
          .sub(plane.current!.scale)
          .multiplyScalar(0.05),
      );
    }
  });

  const frame = useLoader(OBJLoader, "/models/frames/chain_frame.obj");
  const frame_texture = useTexture("/models/frames/chain_frame_texture.png");
  const geometry = useOBJGeometry(frame);

  return (
    <group position={position}>
      <Plane ref={plane} args={[1, 1]}>
        <CustomShaderMaterial
          baseMaterial={MeshStandardMaterial}
          fragmentShader={paintingFaderFrag}
          vertexShader={paintingFaderVert}
          uniforms={uniforms}
          side={DoubleSide}
          shadowSide={DoubleSide}
          map={painting}
        />
        {/* <meshStandardMaterial
          map={painting}
          side={DoubleSide}
          shadowSide={DoubleSide}
          roughness={1}
        /> */}
      </Plane>
      <mesh
        ref={frameMesh}
        geometry={geometry}
        scale={[5, 5, 5]}
        rotation={[0, Math.PI, 0]}
      >
        <meshStandardMaterial map={frame_texture} roughness={1} />
      </mesh>
    </group>
  );
}

function PaintingsWheel() {
  const distance = 10;

  const group = useRef<Group | null>(null);

  const { setWorkId, workId } = useCurrentWorkId();
  const { tweenGroup } = useTween();
  const [currentWork, setCurrentWork] = React.useState<Work | null>(null);
  const [active, setActive] = React.useState<boolean>(false);

  React.useEffect(() => {
    let timeout: NodeJS.Timeout | null = null;
    if (workId) {
      const workIndex = works.findIndex((work) => work.id === workId);
      if (workIndex !== -1) {
        tweenGroup.add(
          new TWEEN.Tween(group.current!.rotation)
            .to({ x: workIndex * (Math.PI / 2) }, 5000)
            .easing(TWEEN.Easing.Elastic.Out)
            .start(),
        );
        setActive(false);
        timeout = setTimeout(() => {
          setCurrentWork(works[workIndex]);
          setActive(true);
        }, 1000);
      }
    }
    return () => {
      if (timeout) clearTimeout(timeout);
    };
  }, [workId]);

  useFadeOutTween((duration) => {
    return {
      tween: new TWEEN.Tween(group.current!.position)
        .to({ y: 60 }, duration)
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
    <group ref={group} position={[0, 60, distance]}>
      <group position={[0, 0, 0]} rotation={[0, 0, 0]}>
        <Painting
          position={[0, 0, -distance]}
          work={currentWork}
          active={active}
        />
      </group>
      <group position={[0, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <Painting
          position={[0, 0, -distance]}
          work={currentWork}
          active={active}
        />
      </group>
      <group position={[0, 0, 0]} rotation={[Math.PI, 0, 0]}>
        <Painting
          position={[0, 0, -distance]}
          work={currentWork}
          active={active}
        />
      </group>
      <group position={[0, 0, 0]} rotation={[Math.PI + Math.PI / 2, 0, 0]}>
        <Painting
          position={[0, 0, -distance]}
          work={currentWork}
          active={active}
        />
      </group>
    </group>
  );
}

export function GalleryScene() {
  const three = useThree();
  const mouse = useRef(three.pointer);
  const { enabled, fadingIn } = useEnabler();

  const texture = useLoader(TextureLoader, "/textures/bg/doodle_pattern.png");
  React.useEffect(() => {
    if (texture && fadingIn && enabled) {
      texture.mapping = EquirectangularReflectionMapping;
      three.scene.background = texture;
      three.scene.environment = texture;
    }
  }, [texture, enabled, fadingIn]);

  return (
    <>
      <color attach="background" args={["#0d0d0d"]} />
      {enabled && (
        <directionalLight position={[5, 8, 5]} intensity={2.4} castShadow />
      )}

      {enabled && <PaintingsWheel />}
      {enabled && <CursorTargetAndButterflies count={5} />}
      {enabled && <Swarm count={100} />}

      <CameraRig enabled={enabled} />
    </>
  );
}
