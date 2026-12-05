import { createFileRoute } from "@tanstack/react-router";
import { HomePage } from "@/components/pizon/home";
import shareLogo from "@/assets/legacy360-link-logo.jpg.asset.json";

const shareImage = new URL(shareLogo.url, "https://pizon-t-scan-cartorio.lovable.app").href;
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Legacy360 — Herança simples para investidor e herdeiro" },
      {
        name: "description",
        content:
          "Defina para quem deixar seus investimentos ou descubra quem deixou herança para você, em um simulador com dados fictícios.",
      },
      { property: "og:title", content: "Legacy360 — Herança simples para investidor e herdeiro" },
      {
        property: "og:description",
        content: "Transmissão de legado e cartório digital de demonstração para o Hacklab Glina 2026.",
      },
      { property: "og:type", content: "website" },
      { property: "og:image", content: shareImage },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:type", content: "image/jpeg" },
      {
        property: "og:image:alt",
        content: "Logo Legacy360 — Three Generation Scan",
      },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: shareImage },
      {
        name: "twitter:image:alt",
        content: "Logo Legacy360 — Three Generation Scan",
      },
    ],
  }),
  component: HomePage,
});
