import type { MetadataRoute } from "next";

// Lets readers "Add to Home screen" and open the paper like an app.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "జనసైన్యం ఈ-పేపర్",
    short_name: "జనసైన్యం",
    description: "జనసైన్యం తెలుగు దినపత్రిక ఈ-పేపర్",
    start_url: "/",
    display: "standalone",
    background_color: "#f6f3ec",
    theme_color: "#0f2b5c",
    lang: "te",
    icons: [{ src: "/favicon.ico", sizes: "any", type: "image/x-icon" }],
  };
}
