import { useFrame, useLoader, useThree } from "@react-three/fiber";
import { useEnabler } from "./Enabler";
import {
  DoubleSide,
  EquirectangularReflectionMapping,
  InstancedMesh,
  Mesh,
  Object3D,
  PointLight,
  Texture,
  TextureLoader,
  Vector3,
} from "three";
import React, { useMemo } from "react";
import { OrbitControls, Plane, useTexture } from "@react-three/drei";
import { TWEEN, useTween } from "./Tween";
import { useHomeSceneStore } from "./HomeScene";
import {
  OBJLoader,
  type OrbitControls as OrbitControlsImpl,
} from "three-stdlib";
import { Work, works } from "@/data/works";
import { useExperienceContext } from "./Experience";

function CameraRig({ enabled }: { enabled?: boolean }) {
  const controlsRef = React.useRef<OrbitControlsImpl | null>(null);

  const focusing = React.useRef(false);
  const { isDraggingCritter } = useHomeSceneStore();

  const { gl, camera } = useThree();
  const zPositionTarget = React.useRef(-1);
  const { setDepthOfFieldEnabled } = useExperienceContext();

  React.useEffect(() => {
    if (!enabled) return;
    setDepthOfFieldEnabled(false);
    return () => {
      setDepthOfFieldEnabled(true);
    };
  }, [enabled]);

  React.useEffect(() => {
    if (!enabled) return;

    const el = gl.domElement;
    const onWheel = (e: WheelEvent) => {
      zPositionTarget.current += e.deltaY / 100;
    };

    el.addEventListener("wheel", onWheel, { passive: true });
    return () => el.removeEventListener("wheel", onWheel);
  }, [enabled, gl]);

  useFrame((state, delta) => {
    if (!controlsRef.current) return;

    const target = controlsRef.current.target;
    const desired = [0, 0, -1];

    // target.x += (desired[0] - target.x) * Math.min(1, delta * 2.5);
    // target.y += (desired[1] - target.y) * Math.min(1, delta * 2.5);
    desired[2] = zPositionTarget.current;

    target.z += (desired[2] - target.z) * Math.min(1, delta * 2.5);

    if (
      target.distanceTo(new Vector3(desired[0], desired[1], desired[2])) < 0.1
    ) {
      focusing.current = true;
    } else {
      focusing.current = false;
    }

    controlsRef.current.update();

    // camera.rotation.x = camera.rotation.x / 1.2;
    // camera.rotation.y = camera.rotation.y / 1.2;
    // camera.rotation.z = camera.rotation.z / 1.2;
  });

  const { tweenGroup } = useTween();

  React.useEffect(() => {
    if (enabled) {
      tweenGroup.add(
        new TWEEN.Tween(camera.position)
          .to({ x: 0, y: 0, z: zPositionTarget.current + 1 }, 1000)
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
          maxDistance={1}
          minDistance={4}
          enableZoom={false}
          enableRotate={false}
        />
      )}
    </>
  );
}

export function PaintingSwarm({ painting }: { painting: Texture }) {
  const mesh = React.useRef<InstancedMesh | null>(null);
  const { size, viewport, pointer } = useThree();
  const aspect = painting.width / painting.height;

  const count = 100;

  const dummy = useMemo(() => new Object3D(), []);
  // Generate some random positions, speed factors and timings
  const particles = useMemo(() => {
    const temp = [];
    for (let i = 0; i < count; i++) {
      const t = Math.random() * 100;
      const factor = 20 + Math.random() * 10;
      const speed = 0.001 + Math.random() / 100;
      const xPos = (-0.5 + 1 / 10 / 2 + (i % 10) / 10) * aspect;
      const yPos = -0.5 + 1 / 10 / 2 + Math.floor(i / 10) / 10;
      const zPos = 0;
      temp.push({ t, factor, speed, xPos, yPos, zPos, mx: 0, my: 0 });
    }
    return temp;
  }, [count]);

  // The innards of this hook will run every frame
  useFrame((state) => {
    // Makes the light follow the mouse
    if (!mesh.current) return;
    // Run through the randomized data to calculate some movement
    particles.forEach((particle, i) => {
      if (!mesh.current) return;
      let { t, factor, speed, xPos, yPos, zPos } = particle;

      dummy.position.set(xPos, yPos, zPos);
      dummy.scale.set(1, 1, 1);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      // And apply the matrix to the instanced item
      mesh.current.setMatrixAt(i, dummy.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <>
      <instancedMesh ref={mesh} args={[undefined, undefined, count]}>
        <planeGeometry args={[(1 / 10) * aspect, 1 / 10]} />
        <meshPhongMaterial attach="material" map={painting} />
      </instancedMesh>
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

  const plane = React.useRef<Mesh | null>(null);

  let aspect = 1;
  if (painting) {
    aspect = painting.width / painting.height;
  }
  console.log(painting);

  const [isPointerOver, setIsPointerOver] = React.useState(false);

  return (
    <group position={position}>
      <Plane
        ref={plane}
        args={[1 * aspect, 1]}
        onPointerEnter={() => setIsPointerOver(true)}
        onPointerLeave={() => setIsPointerOver(false)}
      >
        <meshStandardMaterial
          key={painting?.uuid}
          map={painting}
          side={DoubleSide}
          shadowSide={DoubleSide}
        />
      </Plane>
    </group>
  );
}

export function PaintingsCollection() {
  const paintings = useMemo(() => {
    return works.map((work, idx) => {
      return (
        <Painting
          key={work.id}
          position={[
            (Math.random() * 1 - 0.5) * 6,
            (Math.random() * 1 - 0.5) * 6,
            -idx * 2,
          ]}
          work={work}
        />
      );
    });
  }, []);
  return <group>{paintings}</group>;
}

export function SpaceScene() {
  const three = useThree();
  const { enabled, fadingIn } = useEnabler();

  const texture = useLoader(TextureLoader, "/textures/bg/magic_pattern.png");
  React.useEffect(() => {
    if (texture && fadingIn && enabled) {
      texture.mapping = EquirectangularReflectionMapping;
      three.scene.background = texture;
      three.scene.environment = texture;
    }
  }, [texture, enabled, fadingIn]);

  return (
    <>
      {enabled && (
        <directionalLight position={[5, 8, 5]} intensity={2.4} castShadow />
      )}
      {enabled && <PaintingsCollection />}
      <CameraRig enabled={enabled} />
    </>
  );
}
