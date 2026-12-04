import { describe, expect, it } from "vitest";
import { bearerToken, mayUseAi } from "@/lib/session";

describe("chat da Lina e busca do Portal só com conta Google", () => {
  it("visitante sem conta não pode pedir respostas pagas", () => {
    expect(mayUseAi(null)).toBe(false);
    expect(mayUseAi("")).toBe(false);
  });

  it("conta Google conectada pode perguntar e pesquisar", () => {
    expect(mayUseAi("0b6f2c1e-1111-4222-8333-444455556666")).toBe(true);
  });

  it("pedido sem token de sessão válido não é aceito", () => {
    expect(bearerToken(null)).toBeNull();
    expect(bearerToken("")).toBeNull();
    expect(bearerToken("Basic abc.def.ghi")).toBeNull();
    expect(bearerToken("Bearer sb_publishable_chave")).toBeNull();
    expect(bearerToken("Bearer aaa.bbb.ccc")).toBe("aaa.bbb.ccc");
  });
});
