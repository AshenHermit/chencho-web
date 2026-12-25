"use client";

import { useEffect, useRef, useState } from "react";

const SPRITE_WIDTH = 128; // px, ширина одного кадра спрайта
const SPRITE_HEIGHT = 128; // px, высота одного кадра спрайта

export default function CustomCursor() {
  const cursorRef = useRef<HTMLDivElement | null>(null);

  const targetX = useRef(0);
  const targetY = useRef(0);
  const posX = useRef(0);
  const posY = useRef(0);
  const scale = useRef(0);
  const angle = useRef(0);

  const [isActive, setIsActive] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleMouseMove = (event: MouseEvent) => {
      targetX.current = event.clientX;
      targetY.current = event.clientY;
    };

    const handleMouseDown = () => setIsActive(true);
    const handleMouseUp = () => setIsActive(false);

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mousedown", handleMouseDown);
    window.addEventListener("mouseup", handleMouseUp);

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mousedown", handleMouseDown);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, []);

  useEffect(() => {
    let animationFrameId: number;
    const tick = () => {
      const followSpeed = 0.18;
      const rotationLerp = 0.15;
      const tiltStrength = 0.01; // насколько сильно наклоняемся от расстояния
      const maxTilt = 0.4; // максимальный угол наклона (радианы)

      const dx = targetX.current - posX.current;
      const dy = targetY.current - posY.current;

      posX.current += dx * followSpeed;
      posY.current += dy * followSpeed;

      // лёгкий наклон в сторону "отстающей" части курсора,
      // не разворачиваемся по направлению движения
      const rawTilt = dx * tiltStrength - (dy * tiltStrength) / 2;
      const targetAngle = Math.max(-maxTilt, Math.min(maxTilt, rawTilt));
      angle.current += (targetAngle - angle.current) * rotationLerp;

      let scaleTarget = 1;
      if (isActive) {
        scaleTarget = 0.7;
      }
      scale.current += (scaleTarget - scale.current) * 0.4;

      if (!cursorRef.current) return;
      const el = cursorRef.current;
      if (el) {
        el.style.transform = `translate(${posX.current - SPRITE_WIDTH / 2}px, ${posY.current - SPRITE_HEIGHT / 2}px) rotate(${angle.current}rad) scale(${scale.current})`;
        el.style.transformOrigin = "center center";
      }

      animationFrameId = window.requestAnimationFrame(tick);
    };

    animationFrameId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(animationFrameId);
    };
  }, [isActive]);

  if (!isMounted) return null;

  let texture = "url(/textures/cursor/default.png)";
  if (isActive) texture = "url(/textures/cursor/active.png)";

  return (
    <div
      ref={cursorRef}
      className="pointer-events-none fixed left-0 top-0 z-[9999]"
      style={{
        width: SPRITE_WIDTH,
        height: SPRITE_HEIGHT,
        backgroundImage: texture,
        backgroundRepeat: "no-repeat",
        backgroundSize: `${SPRITE_WIDTH}px ${SPRITE_HEIGHT}px`,
        transition: "background-position 80ms ease-out",
      }}
    />
  );
}
