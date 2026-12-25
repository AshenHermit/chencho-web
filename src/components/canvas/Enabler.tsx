"use client";

import { Tween } from "@tweenjs/tween.js";
import React from "react";
import { useTween } from "./Tween";

type EnablerContextType = {
  enabled: boolean;
  fadingOut: boolean;
  fadingIn: boolean;
  duration: number;
};

const EnablerContext = React.createContext<EnablerContextType>({
  enabled: false,
  fadingOut: false,
  fadingIn: false,
  duration: 1000,
});

export function useCreateEnabler() {
  const [enabled, setEnabled] = React.useState(false);
  const [fadingOut, setFadingOut] = React.useState(false);
  const [fadingIn, setFadingIn] = React.useState(false);
  const [duration, setDuration] = React.useState(1000);

  const fadeOutTimeout = React.useRef<NodeJS.Timeout | null>(null);
  const fadeInTimeout = React.useRef<NodeJS.Timeout | null>(null);

  const fadeOut = (duration: number) => {
    setFadingOut(true);
    setDuration(duration);
    if (fadeOutTimeout.current) {
      clearTimeout(fadeOutTimeout.current);
    }
    if (fadeInTimeout.current) {
      clearTimeout(fadeInTimeout.current);
    }
    fadeOutTimeout.current = setTimeout(() => {
      setFadingOut(false);
      setEnabled(false);
    }, duration);
  };
  const fadeIn = (duration: number) => {
    setFadingIn(true);
    setEnabled(true);
    if (fadeOutTimeout.current) {
      clearTimeout(fadeOutTimeout.current);
    }
    if (fadeInTimeout.current) {
      clearTimeout(fadeInTimeout.current);
    }
    setDuration(duration);
    fadeInTimeout.current = setTimeout(() => {
      setFadingIn(false);
    }, duration);
  };

  const ctx: EnablerContextType = { enabled, fadingOut, fadingIn, duration };
  return {
    enabled,
    duration,
    fadingIn,
    fadingOut,
    setEnabled,
    setFadingOut,
    setFadingIn,
    fadeOut,
    fadeIn,
    ctx,
  };
}

export function EnablerProvider({
  children,
  ctx,
}: {
  children: React.ReactNode;
  ctx: EnablerContextType;
}) {
  return (
    <EnablerContext.Provider value={ctx}>{children}</EnablerContext.Provider>
  );
}

export type TweenFactory = (duration: number) => {
  tween: Tween | null;
  dontStopOnExit?: boolean;
};
export function useFadeOutTween(
  factory: TweenFactory,
  deps: React.DependencyList,
) {
  const { tweenGroup } = useTween();
  const { duration, fadingOut } = useEnabler();
  React.useEffect(() => {
    if (fadingOut) {
      const { tween, dontStopOnExit } = factory(duration);
      if (tween) {
        tweenGroup.add(tween);
        tween.start();
        return () => {
          if (!dontStopOnExit) tween.stop();
        };
      }
    }
  }, [fadingOut, factory, ...deps]);
}
export function useFadeInTween(
  factory: TweenFactory,
  deps: React.DependencyList,
) {
  const { tweenGroup } = useTween();
  const { duration, fadingIn } = useEnabler();
  React.useEffect(() => {
    if (fadingIn) {
      const { tween, dontStopOnExit } = factory(duration);
      if (tween) {
        tweenGroup.add(tween);
        tween.start();
        return () => {
          if (!dontStopOnExit) tween.stop();
        };
      }
    }
  }, [fadingIn, factory, ...deps]);
}

export function useEnabler() {
  return React.useContext(EnablerContext);
}
