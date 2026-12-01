import { createFileRoute } from "@tanstack/react-router";
import { AuditPage } from "@/components/pizon/audit";

export const Route = createFileRoute("/auditoria")({
  head: () => ({
    meta: [
      { title: "Trilha de Auditoria SHA-256 — PizoN T-Scan" },
      {
        name: "description",
        content:
          "Verifique hashes SHA-256 reais e simule detecção de adulteração no ledger de demonstração PizoN T-Scan.",
      },
      { property: "og:title", content: "Trilha de Auditoria SHA-256 — PizoN T-Scan" },
      {
        property: "og:description",
        content: "Auditoria encadeada das ações com verificação criptográfica no navegador.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuditPage,
});
