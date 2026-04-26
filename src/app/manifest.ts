import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "next-app-photohub",
    short_name: "photohub",
    description: "next-app-photohub application",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#c7226f",
    icons: [
      {
        src: "/brand/photohub-icon.png",
        sizes: "1254x1254",
        type: "image/png",
      },
    ],
  };
}
