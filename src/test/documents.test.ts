import { describe, expect, it } from "vitest";
import { demoProfiles } from "@/lib/access";
import type { Profile } from "@/lib/access";
import {
  canTrackKey,
  detectKind,
  documentTypes,
  findKey,
  keyAudit,
  keyTag,
} from "@/lib/documents";

function profileOf(id: string): Profile {
  const profile = demoProfiles.find((item) => item.id === id);
  if (profile === undefined) {
    throw new Error("Perfil ausente");
  }
  return profile;
}

describe("Chave de cruzamento por tipo de documento", () => {
  it("oferece os quatro tipos pedidos, nesta ordem", () => {
    expect(documentTypes.map((item) => item.label)).toEqual([
      "CPF / CIN",
      "Passaporte",
      "RG Histórico",
      "Certidão CNJ",
    ]);
  });
  it("cards de demonstração escolhem CPF / CIN ou Passaporte", () => {
    expect(detectKind("348.912.400-11")).toBe("cpf");
    expect(detectKind("519.204.880-05")).toBe("cpf");
    expect(detectKind("JP-8849201")).toBe("passport");
  });
  it("mostra a chave usada no formato pedido", () => {
    const kenji = findKey("jp 8849201");
    expect(kenji?.person.id).toBe("kenji");
    expect(kenji === null ? "" : keyTag(kenji.key)).toBe(
      "CHAVE: PASSAPORTE INTERNACIONAL [JP-8849201]",
    );
    const historic = findKey("12.489.302-X");
    expect(historic?.person.id).toBe("lucas");
    expect(historic === null ? "" : keyTag(historic.key)).toBe(
      "CHAVE: RG HISTÓRICO 3ª GERAÇÃO [12.489.302-X]",
    );
  });
  it("matrícula CNJ de 32 dígitos leva ao caso", () => {
    const match = findKey("114280 01 55 1984 4 00012 045 0003921 77");
    expect(match?.key.kind).toBe("cnj");
    expect(match?.key.value.replaceAll(" ", "")).toHaveLength(32);
  });
  it("registro na auditoria mascara o documento", () => {
    const match = findKey("JP-8849201");
    const text = match === null ? "" : keyAudit(match.key);
    expect(text).toContain("PASSAPORTE INTERNACIONAL");
    expect(text).not.toContain("8849201");
  });
  it("herdeiro só usa registro histórico da própria linhagem (LGPD)", () => {
    expect(canTrackKey(profileOf("lucas"), "12.489.302-X")).toBe(true);
    expect(canTrackKey(profileOf("sofia"), "12.489.302-X")).toBe(false);
    expect(canTrackKey(profileOf("tabeliao"), "12.489.302-X")).toBe(true);
    expect(findKey("00.000.000-0")).toBeNull();
  });
});
