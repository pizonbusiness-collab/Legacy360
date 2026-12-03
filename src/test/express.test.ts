import { describe, expect, it } from "vitest";
import { demoProfiles } from "@/lib/access";
import type { Profile } from "@/lib/access";
import {
  apostilleCases,
  documentTemplates,
  fillTemplate,
  findSeal,
  sealCode,
  visibleRecords,
} from "@/lib/express";
import type { ExpressRecord } from "@/lib/express";
import { familyCases, jurisdictions } from "@/lib/pizon";

function profileOf(id: string): Profile {
  const found = demoProfiles.find((item) => item.id === id);
  if (found === undefined) {
    throw new Error(`Perfil ${id} ausente`);
  }
  return found;
}

const record: ExpressRecord = {
  id: "EVT-00002",
  service: "copy",
  title: "Cópia fiel · teste.pdf",
  hash: "ab12cd34ef56".padEnd(64, "0"),
  rule: "Balcão Express",
  caseId: "",
  seal: "PZN-AUT-AB12CD34EF56",
  issuedAt: "2026-12-01T00:00:00.000Z",
  actor: "Lucas Almeida · Herdeiro / Requerente",
  charge: "R$ 14,90",
  receipt: [],
  requester: "Lucas Almeida",
  requesterDocument: "•••11",
  auditHash: "b".repeat(64),
  price: 14.9,
  settled: "paid",
  proof: "",
};

describe("Balcão Express", () => {
  it("emite a Apostila de Haia para os casos das Jurisdições Fictícias A e B quando o Tabelião atende", () => {
    const names = apostilleCases(profileOf("tabeliao"), familyCases, jurisdictions).map(
      (person) => person.country,
    );
    expect(names).toEqual(["a", "a", "b"]);
  });

  it("limita a Apostila do herdeiro ao próprio dossiê", () => {
    const own = apostilleCases(profileOf("lucas"), familyCases, jurisdictions);
    expect(own.map((person) => person.id)).toEqual(["lucas"]);
  });

  it("não oferece Apostila quando a regra da jurisdição não a exige", () => {
    const noApostille = jurisdictions.filter((rule) => !rule.apostille);
    expect(apostilleCases(profileOf("tabeliao"), familyCases, noApostille)).toEqual([]);
  });

  it("gera o selo a partir do serviço e do hash do documento", () => {
    expect(sealCode("copy", record.hash)).toBe("PZN-AUT-AB12CD34EF56");
    expect(sealCode("apostille", record.hash)).toBe("PZN-APO-AB12CD34EF56");
  });

  it("confere o selo apenas quando o hash do arquivo é idêntico", () => {
    expect(findSeal([record], record.hash)).toBe(record);
    expect(findSeal([record], "f".repeat(64))).toBeNull();
  });

  it("preenche o modelo com a identidade de quem assina", () => {
    const template = documentTemplates[0];
    if (template === undefined) {
      throw new Error("Modelo ausente");
    }
    const text = fillTemplate(template, "Lucas Almeida", "348.912.400-11");
    expect(text).toContain("Lucas Almeida");
    expect(text).toContain("348.912.400-11");
    expect(text).not.toContain("{");
  });

  it("mostra ao herdeiro só os próprios documentos e ao Tabelião todos", () => {
    expect(visibleRecords(profileOf("lucas"), [record])).toEqual([record]);
    expect(visibleRecords(profileOf("sofia"), [record])).toEqual([]);
    expect(visibleRecords(profileOf("tabeliao"), [record])).toEqual([record]);
  });
});
