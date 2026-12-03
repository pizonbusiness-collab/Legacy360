import { createFileRoute } from "@tanstack/react-router";
import { JurisdictionsPage } from "@/components/pizon/jurisdictions";

export const Route = createFileRoute("/jurisdicoes")({
  head: () => ({
    meta: [
      { title: "Motor de Jurisdições — PizoN T-Scan" },
      {
        name: "description",
        content:
          "Configure regras sucessórias de demonstração por jurisdição fictícia no motor de jurisdições PizoN T-Scan.",
      },
      { property: "og:title", content: "Motor de Jurisdições — PizoN T-Scan" },
      {
        property: "og:description",
        content:
          "Adicione países e aplique regras de maioridade, impostos e transferência simulada.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: JurisdictionsPage,
});
