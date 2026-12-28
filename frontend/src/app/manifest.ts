import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Aura Scholar",
    short_name: "Aura",
    start_url: "/",
    display: "standalone",
    background_color: "#101322",
    theme_color: "#101322",
    icons: [{ src: "/aura.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
