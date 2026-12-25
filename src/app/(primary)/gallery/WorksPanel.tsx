"use client";

import { AnimatePresence, motion } from "framer-motion";
import { usePathname } from "next/navigation";
import { Work, works } from "@/data/works";
import Image from "next/image";
import React from "react";
import { useCurrentWorkId } from "@/hooks/useCurrentWorkId";

function WorkContents({ work }: { work: Work }) {
  return (
    <>
      {work.images.map((image, i) => (
        <div className="w-[64px] h-[64px] flex items-center justify-center">
          <Image
            key={image}
            src={image}
            alt={work.title + i.toString()}
            width={64}
            height={64}
            className="object-contain pointer-events-none max-h-[64px] rounded-md"
          />
        </div>
      ))}
    </>
  );
}

export function WorkItem({
  work,
  active,
  onClick,
}: {
  work: Work;
  active: boolean;
  onClick: () => void;
}) {
  const [isHovered, setIsHovered] = React.useState(false);
  const [isPressed, setIsPressed] = React.useState(false);

  React.useEffect(() => {
    const handlerPointerUp = () => {
      setIsPressed(false);
    };
    window.addEventListener("pointerup", handlerPointerUp);
    return () => {
      window.removeEventListener("pointerup", handlerPointerUp);
    };
  });
  return (
    <motion.div
      onHoverStart={() => setIsHovered(true)}
      onHoverEnd={() => setIsHovered(false)}
      onPointerDown={() => setIsPressed(true)}
      onClick={onClick}
      className="pointer-events-auto relative cursor-pointer"
      style={{
        perspective: "400px",
      }}
    >
      <div className="flex items-center min-h-[100px] gap-2 select-none pointer-events-none bg-neutral-900 p-4 opacity-0">
        <WorkContents work={work} />
      </div>
      <motion.div
        className="pointer-events-none absolute top-0 left-0 w-full h-full "
        style={{
          transformStyle: "preserve-3d",
        }}
      >
        <motion.div
          className="pointer-events-none absolute top-0 left-0 w-full h-full "
          style={{
            transformStyle: "preserve-3d",
          }}
          animate={
            isPressed || active
              ? { rotateX: 270 }
              : isHovered
                ? { rotateX: 90 }
                : { rotateX: 0 }
          }
        >
          <motion.div
            className="min-h-[100px] flex items-center gap-2 select-none pointer-events-none bg-neutral-900 p-4 absolute top-0 left-0 w-full h-full"
            style={{
              transform: "rotate3d(1, 0, 0, 0deg) translate3d(0, 0, 50px)",
            }}
          >
            <WorkContents work={work} />
          </motion.div>
          <motion.div
            className="min-h-[100px] flex items-center gap-2 select-none pointer-events-none bg-neutral-900 p-4 absolute top-0 left-0 w-full h-full"
            style={{
              transform: "rotate3d(1, 0, 0, 180deg) translate3d(0, 0, 50px)",
            }}
          >
            <WorkContents work={work} />
          </motion.div>
          <motion.div
            className="min-h-[100px] flex items-center gap-2 select-none pointer-events-none bg-neutral-300 text-black p-4 absolute top-0 left-0 w-full h-full"
            style={{
              transform: "rotate3d(1, 0, 0, 90deg) translate3d(0, 0, 50px)",
            }}
          >
            <WorkContents work={work} />
          </motion.div>
          <motion.div
            className="min-h-[100px] flex items-center gap-2 select-none pointer-events-none bg-neutral-700 text-white p-4 absolute top-0 left-0 w-full h-full"
            style={{
              transform: "rotate3d(1, 0, 0, -90deg) translate3d(0, 0, 50px)",
            }}
          >
            <WorkContents work={work} />
          </motion.div>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}

export function WorksPanel() {
  const pathname = usePathname();
  const show = pathname === "/gallery";

  const worksList = React.useMemo(() => works.toReversed(), []);

  React.useEffect(() => {}, [pathname]);
  const [smoothScrollY, setSmoothScrollY] = React.useState(0);
  const scrollY = Math.round(smoothScrollY);
  const onScroll = (e: React.WheelEvent<HTMLDivElement>) => {
    setSmoothScrollY(
      Math.max(
        0,
        Math.min(worksList.length - 1, smoothScrollY + e.deltaY / 100),
      ),
    );
  };

  const worksToRender = React.useMemo(() => {
    return worksList
      .map((x, i) => ({
        work: x,
        index: i,
      }))
      .slice(Math.max(0, scrollY - 2), Math.min(worksList.length, scrollY + 3));
  }, [scrollY]);
  console.log(worksToRender);

  const workHeight = 100 + 16;

  const { setWorkId, workId } = useCurrentWorkId();
  const scrollToWorkId = (workId: string) => {
    const idx = worksList.findIndex((item) => item.id === workId);
    if (idx !== -1) {
      setSmoothScrollY(idx);
    }
  };
  const handleWorkClick = (workId: string) => {
    setWorkId(workId);
  };
  React.useEffect(() => {
    if (workId) scrollToWorkId(workId);
  }, [workId]);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ filter: "blur(20px)", opacity: 0 }}
          animate={{
            filter: "blur(0px)",
            opacity: 1,
            top: `calc(50% - ${scrollY * workHeight + workHeight / 2}px)`,
          }}
          style={{ height: `${worksList.length * workHeight}px` }}
          exit={{ filter: "blur(20px)", opacity: 0 }}
          transition={{ duration: 0.5 }}
          className="fixed left-[25px] top-[50%] pointer-events-auto w-[256px]"
          onWheel={onScroll}
        >
          <div className="pointer-events-auto flex w-full flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="flex flex-col relative">
              <AnimatePresence>
                {worksToRender.map((item) => (
                  <motion.div
                    key={item.work.id}
                    className="absolute"
                    style={{
                      top: `${item.index * workHeight}px`,
                    }}
                    initial={{ opacity: 0 }}
                    exit={{ opacity: 0 }}
                    animate={{
                      opacity: 1,
                    }}
                    transition={{ duration: 0.5 }}
                  >
                    <WorkItem
                      key={item.work.id}
                      work={item.work}
                      active={workId === item.work.id}
                      onClick={() => handleWorkClick(item.work.id)}
                    />
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
