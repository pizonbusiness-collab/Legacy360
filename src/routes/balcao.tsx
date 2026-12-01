import { createFileRoute } from "@tanstack/react-router";
import { ExpressPage } from "@/components/pizon/express";

export const Route = createFileRoute("/balcao")({
  head: () => ({
    meta: [
      { title: "Balcão Express — PizoN T-Scan" },
      {
        name: "description",
        content:
          "Serviços cartoriais simples em simulação: assinatura Gov.br, cópia fiel com selo e QR Code, reconhecimento de firma e Apostila de Haia.",
      },
      { property: "og:title", content: "Balcão Express — PizoN T-Scan" },
      {
        property: "og:description",
        content:
          "Quatro serviços rápidos e a diferença entre assinatura Gov.br e fé pública cartorial.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ExpressPage,
});
