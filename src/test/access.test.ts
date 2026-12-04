import { describe, expect, it } from "vitest";
import {
  LGPD_DENIED,
  actorLabel,
  can,
  canTrackDocument,
  canViewCase,
  customProfile,
  demoHeir,
  goalProfile,
  googleProfile,
  draftReady,
  isPhotoLink,
  demoProfiles,
  quickAccess,
  quickProfiles,
  visibleEvents,
  grantedRole,
  isPrivileged,
  mayActivate,
  mayEditPlan,
  openRoles,
  visitorProfile,
} from "@/lib/access";
import type { Profile, ProfileDraft } from "@/lib/access";
import {
  allocatedShare,
  canAddBeneficiary,
  canRegister,
  registerPlan,
  revokePlan,
} from "@/lib/estate";
import type { EstatePlan } from "@/lib/estate";
import { familyCases } from "@/lib/pizon";
import type { FamilyCase, LedgerEvent } from "@/lib/pizon";

function profile(id: string): Profile {
  const found = demoProfiles.find((item) => item.id === id);
  if (found === undefined) {
    throw new Error(`Perfil ausente: ${id}`);
  }
  return found;
}

function familyCase(id: string): FamilyCase {
  const found = familyCases.find((item) => item.id === id);
  if (found === undefined) {
    throw new Error(`Caso ausente: ${id}`);
  }
  return found;
}

function eventBy(actor: string, id: string): LedgerEvent {
  return {
    payload: { id, timestamp: "", actor, action: "", rule: "", previousHash: "" },
    hash: id,
  };
}

describe("Perfis de acesso (RBAC + LGPD)", () => {
  it("herdeiro rastreia apenas o próprio documento, com ou sem pontuação", () => {
    const lucas = profile("lucas");
    expect(canTrackDocument(lucas, "348.912.400-11")).toBe(true);
    expect(canTrackDocument(lucas, "34891240011")).toBe(true);
    expect(canTrackDocument(lucas, "519.204.880-05")).toBe(false);
    expect(canTrackDocument(profile("sofia"), "348.912.400-11")).toBe(false);
  });
  it("mensagem de bloqueio LGPD é exatamente a definida", () => {
    expect(LGPD_DENIED).toBe(
      "ACESSO NEGADO (LGPD) — Você só tem permissão para rastrear a sua própria linhagem documental.",
    );
  });
  it("herdeiro vê somente o próprio caso; titular não vê casos de herdeiros", () => {
    expect(canViewCase(profile("lucas"), familyCase("lucas"))).toBe(true);
    expect(canViewCase(profile("lucas"), familyCase("sofia"))).toBe(false);
    expect(canViewCase(profile("antonio"), familyCase("lucas"))).toBe(false);
  });
  it("tabelião tem acesso completo a rastreio, mediação, testemunhas e auditoria global", () => {
    const notary = profile("tabeliao");
    expect(canTrackDocument(notary, "JP-8849201")).toBe(true);
    expect(canViewCase(notary, familyCase("kenji"))).toBe(true);
    expect(can(notary, "mediateConflicts")).toBe(true);
    expect(can(notary, "validateWitnesses")).toBe(true);
    expect(can(notary, "globalAudit")).toBe(true);
  });
  it("herdeiro e titular não mediam conflitos, não validam testemunhas nem auditam tudo", () => {
    for (const id of ["lucas", "sofia", "antonio"]) {
      expect(can(profile(id), "mediateConflicts")).toBe(false);
      expect(can(profile(id), "validateWitnesses")).toBe(false);
      expect(can(profile(id), "globalAudit")).toBe(false);
    }
  });
  it("somente o titular em vida planeja a sucessão", () => {
    expect(can(profile("antonio"), "planEstate")).toBe(true);
    expect(can(profile("lucas"), "planEstate")).toBe(false);
    expect(can(profile("tabeliao"), "planEstate")).toBe(false);
  });
  it("auditoria mostra tudo ao tabelião e só os próprios registros aos demais", () => {
    const lucas = profile("lucas");
    const ledger = [
      eventBy(actorLabel(lucas), "EVT-1"),
      eventBy(actorLabel(profile("sofia")), "EVT-2"),
    ];
    expect(visibleEvents(profile("tabeliao"), ledger)).toHaveLength(2);
    expect(visibleEvents(lucas, ledger).map((event) => event.payload.id)).toEqual(["EVT-1"]);
  });
});

describe("Disposição em vida", () => {
  const draft: EstatePlan = {
    assets: [{ id: 1, name: "Cotas fictícias", value: 1000 }],
    beneficiaries: [{ id: 1, name: "José", share: 60 }],
    version: 0,
    status: "draft",
  };
  it("percentuais dos beneficiários nunca passam de 100%", () => {
    expect(canAddBeneficiary(draft, "Nova Pessoa", 40)).toBe(true);
    expect(canAddBeneficiary(draft, "Nova Pessoa", 41)).toBe(false);
    expect(canAddBeneficiary(draft, "Nova Pessoa", 0)).toBe(false);
  });
  it("registro exige ao menos um ativo e exatamente 100% distribuído", () => {
    expect(canRegister(draft)).toBe(false);
    const full = {
      ...draft,
      beneficiaries: [...draft.beneficiaries, { id: 2, name: "Ana", share: 40 }],
    };
    expect(allocatedShare(full)).toBe(100);
    expect(canRegister(full)).toBe(true);
    expect(canRegister({ ...full, assets: [] })).toBe(false);
  });
  it("disposição vigente fica travada até ser revogada, e a nova versão sobe o número", () => {
    const full = {
      ...draft,
      beneficiaries: [...draft.beneficiaries, { id: 2, name: "Ana", share: 40 }],
    };
    const active = registerPlan(full);
    expect(active.status).toBe("active");
    expect(active.version).toBe(1);
    expect(canAddBeneficiary({ ...active, beneficiaries: [] }, "Nova Pessoa", 10)).toBe(false);
    const revoked = revokePlan(active);
    expect(revoked.status).toBe("revoked");
    expect(registerPlan(revoked).version).toBe(2);
  });
});

describe("criação de conta com e-mail, nome completo e foto", () => {
  const draft: ProfileDraft = {
    name: "Marina Costa",
    email: "Marina@Exemplo.com",
    document: "123.456.789-00",
    role: "heir",
    photo: "",
  };

  it("exige nome completo e e-mail válido", () => {
    expect(draftReady(draft)).toBe(true);
    expect(draftReady({ ...draft, name: "Marina" })).toBe(false);
    expect(draftReady({ ...draft, email: "marina@exemplo" })).toBe(false);
  });

  it("guarda o e-mail e trata a foto como opcional", () => {
    expect(customProfile(draft, "custom-1")).not.toHaveProperty("photo");
    const withPhoto = customProfile(
      { ...draft, photo: "https://exemplo.com/foto.jpg" },
      "custom-2",
    );
    expect(withPhoto.email).toBe("marina@exemplo.com");
    expect(withPhoto.photo).toBe("https://exemplo.com/foto.jpg");
  });

  it("aceita como link da foto apenas endereços http(s)", () => {
    expect(isPhotoLink("https://exemplo.com/foto.jpg")).toBe(true);
    expect(isPhotoLink("javascript:alert(1)")).toBe(false);
    expect(isPhotoLink("foto.jpg")).toBe(false);
  });
});

describe("cadastro automático com Google", () => {
  it("preenche nome, e-mail e foto sem exigir um novo formulário", () => {
    const created = googleProfile(
      {
        id: "12345678-abcd",
        name: "Adenilson de Jesus Sousa",
        email: "adenilson@exemplo.com",
        photo: "https://lh3.googleusercontent.com/foto.jpg",
      },
      "heir",
    );
    expect(created.name).toBe("Adenilson de Jesus Sousa");
    expect(created.email).toBe("adenilson@exemplo.com");
    expect(created.photo).toBe("https://lh3.googleusercontent.com/foto.jpg");
    expect(created.role).toBe("heir");
  });

  it("mantém nome e e-mail quando a conta Google não fornece foto", () => {
    const created = googleProfile(
      { id: "87654321", name: "Maria Silva", email: "maria@exemplo.com" },
      "holder",
    );
    expect(created.email).toBe("maria@exemplo.com");
    expect(created).not.toHaveProperty("photo");
  });
});

describe("cards de demonstração trocam o perfil ativo", () => {
  it("cada um dos 3 casos tem um herdeiro de demonstração que rastreia só o próprio documento", () => {
    expect(familyCases).toHaveLength(3);
    for (const person of familyCases) {
      const heir = demoHeir(person);
      expect(heir.role).toBe("heir");
      expect(heir.name).toBe(person.name);
      expect(canViewCase(heir, person)).toBe(true);
      for (const other of familyCases.filter((item) => item.id !== person.id)) {
        expect(canTrackDocument(heir, other.document)).toBe(false);
      }
    }
  });
});

describe("atalhos de um clique · Investidor e Herdeiro", () => {
  const lucas = familyCases.find((item) => item.id === "lucas");
  const sofia = familyCases.find((item) => item.holderId === null);

  it("leva o Investidor ao titular ligado ao caso", () => {
    if (lucas === undefined) {
      throw new Error("Caso ausente");
    }
    expect(goalProfile("investor", profile("tabeliao"), lucas)?.id).toBe("antonio");
    expect(goalProfile("investor", profile("lucas"), lucas)?.id).toBe("antonio");
    expect(goalProfile("investor", profile("antonio"), lucas)).toBeNull();
  });

  it("usa um titular de demonstração quando o caso não tem titular ligado", () => {
    if (sofia === undefined) {
      throw new Error("Caso ausente");
    }
    expect(goalProfile("investor", profile("tabeliao"), sofia)?.role).toBe("holder");
  });

  it("leva o Herdeiro ao beneficiário do caso aberto", () => {
    if (lucas === undefined) {
      throw new Error("Caso ausente");
    }
    expect(goalProfile("heir", profile("tabeliao"), lucas)?.id).toBe("lucas");
    expect(goalProfile("heir", profile("antonio"), lucas)?.id).toBe("lucas");
    expect(goalProfile("heir", profile("sofia"), lucas)?.id).toBe("lucas");
    expect(goalProfile("heir", profile("lucas"), lucas)).toBeNull();
  });
});

describe("quick access cards", () => {
  it("opens an existing demo profile for every person a card names", () => {
    for (const card of quickAccess) {
      expect(quickProfiles(card.profiles)).toHaveLength(card.profiles.length);
    }
  });
});

describe("perfil privilegiado só com permissão verificada no servidor", () => {
  it("visitante começa sem nenhuma permissão e não vê nenhum caso", () => {
    expect(isPrivileged(visitorProfile.role)).toBe(false);
    expect(can(visitorProfile, "globalAudit")).toBe(false);
    expect(familyCases.some((item) => canViewCase(visitorProfile, item))).toBe(false);
    expect(visibleEvents(visitorProfile, [])).toEqual([]);
  });
  it("Tabelião de demonstração ou digitado nunca é ativado, mesmo com conta autorizada", () => {
    const demo = demoProfiles.find((item) => item.role === "notary");
    expect(demo !== undefined && mayActivate(demo, false)).toBe(false);
    expect(demo !== undefined && mayActivate(demo, true)).toBe(false);
  });
  it("conta Google só vira Analista / Tabelião quando o servidor confirma", () => {
    const account = { id: "a1b2c3d4-0000", name: "Conta Teste", email: "teste@example.com" };
    const notary = googleProfile(account, "notary");
    expect(mayActivate(notary, false)).toBe(false);
    expect(mayActivate(notary, true)).toBe(true);
    expect(grantedRole("notary", false)).toBe("heir");
    expect(grantedRole("notary", true)).toBe("notary");
    expect(openRoles(false)).toEqual(["holder", "heir"]);
    expect(openRoles(true)).toEqual(["holder", "heir", "notary"]);
  });
  it("plano só é alterado por conta Google confirmada no servidor; exemplos ficam só para leitura", () => {
    const account = { id: "a1b2c3d4-0000", name: "Conta Teste", email: "teste@example.com" };
    const demo = demoProfiles.find((item) => item.role === "holder");
    expect(demo !== undefined && mayEditPlan(demo, false)).toBe(false);
    expect(demo !== undefined && mayEditPlan(demo, true)).toBe(false);
    expect(mayEditPlan(googleProfile(account, "holder"), false)).toBe(false);
    expect(mayEditPlan(googleProfile(account, "holder"), true)).toBe(true);
    expect(mayEditPlan(googleProfile(account, "heir"), true)).toBe(false);
  });
  it("Investidor e Herdeiro de demonstração continuam livres", () => {
    const open = demoProfiles.filter((item) => item.role !== "notary");
    expect(open.every((item) => mayActivate(item, false))).toBe(true);
  });
});
