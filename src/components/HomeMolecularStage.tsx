"use client";

import dynamic from "next/dynamic";
import React from "react";

const LazyMolecularStructure = dynamic(
  () => import("@/components/MolecularStructure").then((mod) => mod.MolecularStructure),
  {
    ssr: false,
    loading: () => (
      <div
        aria-hidden="true"
        className="relative flex h-[380px] w-full items-center justify-center sm:h-[460px] lg:h-[540px]"
      >
        <div className="h-[72%] w-[72%] animate-pulse rounded-full border border-slate-200/80 bg-[radial-gradient(circle,rgba(29,78,216,0.06),transparent_70%)]" />
      </div>
    ),
  }
);

export function HomeMolecularStage() {
  return <LazyMolecularStructure />;
}
