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
        <svg
          viewBox="0 0 360 360"
          className="h-[78%] w-[78%] opacity-75"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <circle cx="180" cy="180" r="142" stroke="#1E3A8A" strokeOpacity="0.14" strokeWidth="1.5" />
          <circle cx="180" cy="180" r="108" stroke="#15803D" strokeOpacity="0.16" strokeWidth="1.2" strokeDasharray="6 6" />
          <polygon
            points="180,104 246,142 246,218 180,256 114,218 114,142"
            stroke="#94A3B8"
            strokeWidth="2.5"
          />
          <circle cx="180" cy="104" r="12" fill="#0B1F3A" />
          <circle cx="246" cy="142" r="11" fill="#1D4ED8" />
          <circle cx="246" cy="218" r="12" fill="#15803D" />
          <circle cx="180" cy="256" r="11" fill="#1D4ED8" />
          <circle cx="114" cy="218" r="10" fill="#0284C7" />
          <circle cx="114" cy="142" r="12" fill="#0B1F3A" />
        </svg>
      </div>
    ),
  }
);

export function HomeMolecularStage() {
  return <LazyMolecularStructure />;
}
