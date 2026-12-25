"use client";

import React from "react";
import * as TWEEN from "@tweenjs/tween.js";
import { useFrame } from "@react-three/fiber";
export * as TWEEN from "@tweenjs/tween.js";

type TweenContextType = {
  tweenGroup: TWEEN.Group;
};

const tweenMainGroup = new TWEEN.Group();

const TweenContext = React.createContext<TweenContextType>({
  tweenGroup: new TWEEN.Group(),
});

export function TweenProvider({ children }: { children: React.ReactNode }) {
  const tweenGroup = React.useMemo(() => tweenMainGroup, []);

  useFrame((state, delta) => {
    tweenGroup.update();
  });

  return (
    <TweenContext.Provider value={{ tweenGroup }}>
      {children}
    </TweenContext.Provider>
  );
}

export function useTween() {
  return React.useContext(TweenContext);
}
