"use client";

import {
  Float,
  OrbitControls,
  Plane,
  useTexture,
  useSpriteLoader,
} from "@react-three/drei";
import {
  Color,
  DoubleSide,
  EquirectangularReflectionMapping,
  Object3D,
  Raycaster,
  TextureLoader,
  Vector3,
} from "three";
import type { Fog, InstancedMesh, Mesh, PointLight } from "three";
import React, { useMemo, useRef } from "react";
import { extend, useFrame, useLoader, useThree } from "@react-three/fiber";
import { BlendFunction, DepthOfFieldEffect } from "postprocessing";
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
  N8AO,
  Vignette,
} from "@react-three/postprocessing";
import { Swarm } from "./Swarm";
import { HomeScene } from "./HomeScene";
import { usePathname } from "next/navigation";
import { GalleryScene } from "./GalleryScene";
import { EnablerProvider, useCreateEnabler } from "./Enabler";
import { TWEEN, useTween } from "./Tween";
import { SpaceScene } from "./SpaceScene";

const pages = {
  home: {
    pathname: "/",
    component: <HomeScene />,
  },
  gallery: {
    pathname: "/gallery",
    component: <GalleryScene />,
  },
  space: {
    pathname: "/space",
    component: <SpaceScene />,
  },
};

export type ExperienceContextType = {
  depthOfFieldEnabled: boolean;
  setDepthOfFieldEnabled: (enabled: boolean) => void;
};
export const ExperienceContext = React.createContext<ExperienceContextType>({
  depthOfFieldEnabled: true,
  setDepthOfFieldEnabled: () => {},
});

export function useExperienceContext() {
  return React.useContext(ExperienceContext);
}

export default function Experience() {
  const three = useThree();
  const pathname = usePathname();

  const enablers = Object.fromEntries(
    Object.entries(pages).map(([key, value]) => [key, useCreateEnabler()]),
  );
  const fogRef = React.useRef<Fog | null>(null);
  const { tweenGroup } = useTween();

  React.useEffect(() => {
    if (fogRef.current) {
      const fadeOutTween = new TWEEN.Tween(fogRef.current)
        .to({ far: 1000 }, 1000)
        .delay(500)
        .easing(TWEEN.Easing.Quadratic.InOut);

      tweenGroup.add(
        new TWEEN.Tween(fogRef.current)
          .to({ far: 10 }, 500)
          .easing(TWEEN.Easing.Quadratic.InOut)
          .chain(fadeOutTween)
          .start(),
      );
      tweenGroup.add(fadeOutTween);
    }

    for (const [key, page] of Object.entries(pages)) {
      if (pathname === page.pathname) {
        const enabler = enablers[key];
        setTimeout(() => {
          enabler.fadeIn(1000);
        }, 500);
      } else {
        enablers[key].fadeOut(1000);
      }
    }
  }, [pathname, tweenGroup]);

  const [depthOfFieldEnabled, setDepthOfFieldEnabled] = React.useState(true);

  const ctx: ExperienceContextType = {
    depthOfFieldEnabled,
    setDepthOfFieldEnabled,
  };

  return (
    <>
      <color attach="background" args={["#0d0d0d"]} />
      <fog
        ref={fogRef}
        attach="fog"
        color="#000"
        near={1}
        far={50}
        args={["#000", 1, 50]}
      />
      <ExperienceContext.Provider value={ctx}>
        {Object.entries(pages).map(([key, page]) => (
          <EnablerProvider ctx={enablers[key].ctx} key={key}>
            {page.component}
          </EnablerProvider>
        ))}
      </ExperienceContext.Provider>

      <EffectComposer enableNormalPass={true}>
        {depthOfFieldEnabled ? (
          <DepthOfField
            focusRange={3}
            focusDistance={0.1}
            target={new Vector3(0, 0, 0)}
            focalLength={0.2}
            bokehScale={2}
            height={480}
          />
        ) : (
          <></>
        )}
        <Vignette eskil={false} offset={0.1} darkness={1.1} />
        <Noise opacity={0.05} />
        <N8AO aoRadius={4} aoSamples={32} intensity={5} />
      </EffectComposer>
    </>
  );
}
