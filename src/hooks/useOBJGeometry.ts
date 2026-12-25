"use client";

import React from "react";
import { Group, Mesh, Object3DEventMap } from "three";

export function useOBJGeometry(data: Group<Object3DEventMap>) {
  const geometry = React.useMemo(() => {
    let g;
    data.traverse((c) => {
      if (c.type === "Mesh") {
        const _c = c as Mesh;
        g = _c.geometry;
      }
    });
    return g;
  }, [data]);
  return geometry;
}
