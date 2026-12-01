import { createFileRoute } from "@tanstack/react-router";
import { PlanningPage } from "@/components/pizon/planning";

export const Route = createFileRoute("/planejamento")({
  head: () => ({
    meta: [
      { title: "Planejamento em Vida — PizoN T-Scan" },
      {
        name: "description",
        content:
          "Simulação de planejamento sucessório: ativos fictícios, beneficiários com percentuais e revogação da disposição em vida.",
      },
      { property: "og:title", content: "Planejamento em Vida — PizoN T-Scan" },
      {
        property: "og:description",
        content: "O titular define em vida a destinação dos seus ativos, com trilha de auditoria.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PlanningPage,
});
