"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { works } from "@/data/works";

export default function WorksList() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentWorkId = searchParams.get("work");

  const selectWork = (id: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (currentWorkId === id) {
      params.delete("work");
    } else {
      params.set("work", id);
      params.set("section", "gallery");
    }
    router.push(`/?${params.toString()}`);
  };

  return (
    <div className="pointer-events-auto flex flex-col gap-2">
      <h3 className="text-xs font-medium uppercase tracking-[0.2em] text-zinc-500">
        Selected works
      </h3>
      <ul className="mt-1 space-y-1 text-sm">
        {works.map((work) => (
          <li key={work.id}>
            <button
              onClick={() => selectWork(work.id)}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left transition-colors ${
                currentWorkId === work.id
                  ? "bg-zinc-900/80 text-zinc-50 shadow-lg shadow-sky-500/40"
                  : "bg-zinc-900/30 text-zinc-300 hover:bg-zinc-800/70"
              }`}
            >
              <span className="truncate">{work.title}</span>
              <span className="ml-3 text-xs text-zinc-500">{work.year}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

