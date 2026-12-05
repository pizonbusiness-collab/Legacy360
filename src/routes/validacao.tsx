import { createFileRoute } from "@tanstack/react-router";
import { ValidationPage } from "@/components/pizon/validation";

export const Route = createFileRoute("/validacao")({
  head: () => ({
    meta: [
      { title: "Validação & Reivindicação — Legacy360" },
      {
        name: "description",
        content:
          "Validação de identidade, testemunhas, conflitos e certificados sucessórios simulados no Legacy360.",
      },
      { property: "og:title", content: "Validação & Reivindicação — Legacy360" },
      {
        property: "og:description",
        content: "Acompanhe o fluxo notarial de demonstração com regras internacionais.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ValidationPage,
});
