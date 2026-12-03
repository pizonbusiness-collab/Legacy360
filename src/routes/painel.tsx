import { createFileRoute } from "@tanstack/react-router";
import { PanelPage } from "@/components/pizon/panel";

export const Route = createFileRoute("/painel")({
  head: () => ({
    meta: [
      { title: "Painel do Cartório — PizoN T-Scan" },
      {
        name: "description",
        content:
          "Ferramentas técnicas do simulador: radar em 3 gerações, regras A/B, revisão do analista, auditoria e Gazeta Cartorial.",
      },
      { property: "og:title", content: "Painel do Cartório — PizoN T-Scan" },
      {
        property: "og:description",
        content: "Todas as ferramentas técnicas do cartório digital de demonstração em um só lugar.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PanelPage,
});
