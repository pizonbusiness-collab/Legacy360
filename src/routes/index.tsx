import { createFileRoute } from "@tanstack/react-router";
import { RadarPage } from "@/components/pizon/radar";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "PizoN T-Scan — Radar Genealógico & Patrimonial" },
      {
        name: "description",
        content:
          "Rastreie três gerações em casos fictícios e sinalize ativos internacionais no simulador PizoN T-Scan.",
      },
      { property: "og:title", content: "PizoN T-Scan — Radar Genealógico & Patrimonial" },
      {
        property: "og:description",
        content: "Cartório digital sucessório de demonstração para o Hacklab Glina 2026.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: RadarPage,
});
