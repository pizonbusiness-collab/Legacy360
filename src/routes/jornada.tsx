import { createFileRoute } from "@tanstack/react-router";
import { JourneyPage } from "@/components/pizon/journey";

export const Route = createFileRoute("/jornada")({
  head: () => ({
    meta: [
      { title: "Jornada do Beneficiário — PizoN T-Scan" },
      {
        name: "description",
        content:
          "Simulação da descoberta de ativo: o beneficiário recebe o aviso, reconhece o investimento, comprova o vínculo e escolhe entre portabilidade e resgate.",
      },
      { property: "og:title", content: "Jornada do Beneficiário — PizoN T-Scan" },
      {
        property: "og:description",
        content:
          "Do aviso à escolha entre portabilidade e resgate, com regras fictícias de laboratório.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: JourneyPage,
});
