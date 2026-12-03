import { describe, expect, it } from "vitest";
import { heritageTopic, portalBlocks } from "@/lib/portal";

describe("resultados do Portal do Cartório", () => {
  it("separa cada notícia em título e texto com a fonte", () => {
    const blocks = portalBlocks(
      "01/12/2026 — Nova regra\nMuda o prazo.\nFonte: CNJ\n\n\nSegundo título\nTexto.",
    );
    expect(blocks).toEqual([
      { heading: "01/12/2026 — Nova regra", body: "Muda o prazo.\nFonte: CNJ" },
      { heading: "Segundo título", body: "Texto." },
    ]);
  });

  it("a busca de heranças e editais cabe no limite de 300 letras da pesquisa", () => {
    expect(heritageTopic.query.trim().length).toBeGreaterThanOrEqual(3);
    expect(heritageTopic.query.length).toBeLessThanOrEqual(300);
  });
});
