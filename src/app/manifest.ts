import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "USA Pharma — Innovative Medicinal Preparations",
    short_name: "USA Pharma",
    description:
      "Verified pharmaceutical and nutraceutical preparations from Dehradun, Uttarakhand and Head Office Bangalore.",
    start_url: "/",
    display: "standalone",
    background_color: "#FAFBFD",
    theme_color: "#0A1628",
    icons: [
      {
        src: "/icon.png",
        sizes: "64x64",
        type: "image/png",
      },
    ],
  };
}
