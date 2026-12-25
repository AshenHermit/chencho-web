import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { works } from "@/data/works";

export function useCurrentWorkId() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  let workId = params.get("work");

  if (!workId) {
    workId = works[works.length - 1].id;
  } else {
    if (!works.find((work) => work.id === workId)) {
      workId = works[works.length - 1].id;
    }
  }

  const setWorkId = (id: string) => {
    const newparams = new URLSearchParams(params.toString());
    newparams.set("work", id);
    router.push(`${pathname}?${newparams.toString()}`);
  };

  return {
    workId,
    setWorkId,
  };
}
