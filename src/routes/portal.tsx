import { createFileRoute } from "@tanstack/react-router";
import { PortalPage } from "@/components/pizon/portal";

export const Route = createFileRoute("/portal")({
  head: () => ({
    meta: [
      { title: "Portal do Cartório — PizoN T-Scan" },
      {
        name: "description",
        content:
          "Busque tudo sobre cartórios e tabelionatos: últimas notícias, mudanças na lei, serviços digitais e o que faz cada tipo de cartório.",
      },
      { property: "og:title", content: "Portal do Cartório — PizoN T-Scan" },
      {
        property: "og:description",
        content: "Notícias, mudanças na lei e guia dos serviços de cartório em linguagem simples.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PortalPage,
});
