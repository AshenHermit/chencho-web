"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion, useInView } from "framer-motion";
import React from "react";
import Link from "next/link";

function AnimatedText({
  text,
  className,
  delay = 0,
}: {
  text: string;
  delay?: number;
  className?: string;
}) {
  const ref = React.useRef(null);
  const isInView = useInView(ref, { once: true });

  return (
    <div className="flex justify-center">
      <AnimatePresence>
        {text.split("").map((char, i) => (
          <motion.p
            ref={ref}
            key={i}
            initial={{
              opacity: 0,
              x: Math.random() * 100 - 50,
              y: Math.random() * 100 - 50,
            }}
            animate={isInView ? { opacity: 1, x: 0, y: 0 } : {}}
            exit="hidden"
            transition={{ duration: 0.5, delay: delay + i * 0.1 }}
            className={className}
          >
            {char === " " ? <span>&nbsp;</span> : char}
          </motion.p>
        ))}
      </AnimatePresence>
    </div>
  );
}

function ChaosLink({
  parts,
  href,
}: {
  href: string;
  parts: { text: string; className: string }[];
}) {
  const [hover, setHover] = React.useState(false);

  return (
    <Link href={href}>
      <motion.h1
        className="flex gap-2 font-semibold tracking-[0.1em] text-zinc-300 items-center cursor-pointer select-none"
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
      >
        {parts.map((part, partIndex) => (
          <span key={partIndex} className={part.className}>
            {part.text.split("").map((char, i) => (
              <motion.span
                key={i}
                className="inline-block"
                animate={{
                  x: hover ? Math.sin((partIndex * 10 + i) * 1.3) * 14 : 0,
                  y: hover ? Math.cos((partIndex * 10 + i) * 0.9) * 14 : 0,
                }}
                transition={{ type: "spring", stiffness: 300, damping: 20 }}
              >
                {char === " " ? "\u00A0" : char}
              </motion.span>
            ))}
          </span>
        ))}
      </motion.h1>
    </Link>
  );
}

export default function Header() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [showIntroOverlay, setShowIntroOverlay] = React.useState(true);

  React.useEffect(() => {
    const timer = setTimeout(() => setShowIntroOverlay(false), 2000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <header className="pointer-events-auto flex items-center justify-between px-8 py-6 z-20">
      <AnimatePresence>
        {showIntroOverlay && (
          <motion.div
            className="fixed w-full h-full top-0 left-0 bg-black z-10 flex items-center justify-center flex-col gap-4 text-white"
            initial={{ opacity: 1 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
          >
            <AnimatedText
              text="Архив"
              className="text-3xl font-semibold"
              delay={0}
            />
            <AnimatedText
              text="Ченчо"
              className="text-7xl font-bold"
              delay={0.5}
            />
          </motion.div>
        )}
      </AnimatePresence>
      <div className="space-y-1">
        <ChaosLink
          href="/"
          parts={[
            { text: "Архив", className: "text-zinc-500 text-2xl" },
            {
              text: "Ченчо",
              className: "text-zinc-300 text-4xl font-semibold",
            },
          ]}
        />
      </div>
      <nav className="hidden gap-6 text-sm text-zinc-400 md:flex"></nav>
    </header>
  );
}
