import { createFileRoute } from "@tanstack/react-router";
import { RadarPage } from "@/components/pizon/radar";

export const Route = createFileRoute("/radar")({
  head: () => ({
    meta: [
      { title: "Radar 3 Gerações — PizoN T-Scan" },
      {
        name: "description",
        content:
          "Rastreie três gerações em casos fictícios e sinalize ativos no simulador PizoN T-Scan.",
      },
      { property: "og:title", content: "Radar 3 Gerações — PizoN T-Scan" },
      {
        property: "og:description",
        content: "Busca por documento e árvore da família até os bisavós, com dados fictícios.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: RadarPage,
});
