import { createFileRoute } from "@tanstack/react-router";
import { LifecyclePage } from "@/components/pizon/lifecycle";

export const Route = createFileRoute("/estados")({
  head: () => ({
    meta: [
      { title: "Estados & Limites Legais — PizoN T-Scan" },
      {
        name: "description",
        content:
          "Máquina de estados do dossiê sucessório, testes das transições em 1 clique e o que continua dependendo da lei.",
      },
      { property: "og:title", content: "Estados & Limites Legais — PizoN T-Scan" },
      {
        property: "og:description",
        content:
          "Veja o ciclo de vida do dossiê, rode os testes das transições e entenda os limites legais da simulação.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LifecyclePage,
});
