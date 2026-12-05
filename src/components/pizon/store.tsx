import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { ReactNode, ReactElement } from "react";
import { familyCases, jurisdictions } from "@/lib/pizon";
import type { FamilyCase, Jurisdiction, LedgerEvent } from "@/lib/pizon";
import {
  ACCESS_RULE,
  LGPD_DENIED,
  STAFF_ONLY,
  grantedRole,
  isPrivileged,
  mayActivate,
  mayEditPlan,
  PLAN_ACCOUNT_ONLY,
  visitorProfile,
  LGPD_RULE,
  actorLabel,
  can,
  canTrackDocument,
  caseHolder,
  customProfile,
  demoHeir,
  googleProfile,
  isGoogleProfile,
  isPhotoLink,
  maskDocument,
  maskEmail,
  normalizeDocument,
  parseRole,
  roleLabels,
} from "@/lib/access";
import type { GoogleAccount, Profile, ProfileDraft, Role } from "@/lib/access";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { getAccountAccess, getStaffAccess } from "@/lib/staff.functions";
import { EXPRESS_RULE, GOV_RULE, expressServices, sealCode } from "@/lib/express";
import {
  BILLING_RULE,
  EXPRESS_SCOPE,
  WAIVER_RULE,
  chargeLabel,
  scopeKey,
  findReceipt,
  receiptLines,
  settlementOf,
} from "@/lib/billing";
import type { Receipt, Settlement } from "@/lib/billing";
import { downloadText } from "@/lib/download";
import { firstDownload, receiptEvent, receiptFileName, receiptHtml } from "@/lib/receipt";
import type { ReceiptDocument } from "@/lib/receipt";
import type { ExpressDraft, ExpressRecord } from "@/lib/express";
import {
  LATE_CHANGE_ALERT,
  emptyPlan,
  isLateChange,
  replacedNomination,
  sharesSummary,
  versionKind,
} from "@/lib/estate";
import { demoFamilies, familyOfHolder } from "@/lib/families";
import type { DemoFamily } from "@/lib/families";
import type { EstatePlan, PlanVersion, VersionKind } from "@/lib/estate";
import { EVENT_RULE, TRUSTED_TOTAL, eventChannels } from "@/lib/lifecycle";
import type { Destination } from "@/lib/lifecycle";
import { canTrackKey, findKey, keyAudit, primaryKey } from "@/lib/documents";
import type { DocumentKey } from "@/lib/documents";
import { initialLedger, nextLedgerEvent } from "@/lib/ledger";
import {
  JOURNEY_RULE,
  canChoose,
  choiceLabel,
  currentStep,
  emptyJourney,
  proofReady,
  proofSeal,
} from "@/lib/journey";
import type { Journey, JourneyOption } from "@/lib/journey";

interface Certificate {
  id: string;
  hash: string;
  text: string;
  choice: Destination;
  receipt: ReceiptDocument | null;
}
interface Distribution {
  holder: Profile;
  plan: EstatePlan;
  history: Array<PlanVersion>;
  family: DemoFamily | null;
  analysis: boolean;
  own: boolean;
}
interface EventNotice {
  eventId: string;
  at: string;
}
interface PizonState {
  selected: FamilyCase;
  rules: Array<Jurisdiction>;
  rule: Jurisdiction;
  ledger: Array<LedgerEvent>;
  scanning: boolean;
  scanned: boolean;
  scanKey: DocumentKey;
  conflict: boolean;
  taxPaid: boolean;
  reviewed: boolean;
  revoked: boolean;
  living: boolean;
  identity: boolean;
  biometric: boolean;
  witnesses: Array<boolean>;
  windowClosed: boolean;
  dossier: boolean;
  certificate: Certificate | null;
  error: string;
  accessDenied: boolean;
  profile: Profile;
  customProfiles: Array<Profile>;
  identityOpen: boolean;
  plan: EstatePlan;
  distribution: Distribution | null;
  notice: EventNotice | null;
  notified: boolean;
  notifyEvent: () => Promise<void>;
  journey: Journey;
  openJourneyNotice: () => Promise<void>;
  identifyJourneyAsset: () => void;
  submitJourneyProof: (text: string) => Promise<void>;
  chooseJourney: (option: JourneyOption) => void;
  deathCertified: boolean;
  setDeathCertified: (value: boolean) => void;
  govOpen: boolean;
  govPhase: GovPhase;
  govVerified: boolean;
  expressRecords: Array<ExpressRecord>;
  feeWaived: boolean;
  settlement: (scope: string) => Settlement;
  receipt: (scope: string) => Receipt | null;
  payScope: (scope: string, summary: string) => Promise<void>;
  grantWaiver: (proof: string, hash: string) => Promise<void>;
  setGovOpen: (value: boolean) => void;
  startGov: () => void;
  issueExpress: (draft: ExpressDraft) => Promise<ExpressRecord>;
  downloadReceipt: (record: ReceiptDocument) => void;
  setIdentityOpen: (value: boolean) => void;
  askLinaAbout: (question: string) => void;
  registerLina: (handler: ((question: string) => void) | null) => void;
  switchProfile: (next: Profile) => void;
  leaveProfile: () => void;
  openDemoCase: (person: FamilyCase) => Promise<void>;
  createProfile: (draft: ProfileDraft) => void;
  googleAccount: GoogleAccount | null;
  staff: boolean;
  setGoogleRole: (role: Role) => void;
  signOutGoogle: () => void;
  savePlan: (next: EstatePlan, action: string) => void;
  planEditable: boolean;
  planWithAccount: () => void;
  scan: (document: string) => Promise<void>;
  log: (action: string, ruleText?: string) => Promise<LedgerEvent>;
  setCountry: (id: string) => void;
  addRule: (rule: Jurisdiction) => void;
  setConflict: (value: boolean) => void;
  setTaxPaid: (value: boolean) => void;
  setReviewed: (value: boolean) => void;
  setRevoked: (value: boolean) => void;
  setLiving: (value: boolean) => void;
  setIdentity: (value: boolean) => void;
  setBiometric: (value: boolean) => void;
  setWitnesses: (value: Array<boolean>) => void;
  setWindowClosed: (value: boolean) => void;
  setDossier: (value: boolean) => void;
  setCertificate: (value: Certificate | null) => void;
}

export type GovPhase = "verifying" | "done";

interface OwnedPlan {
  owner: string;
  plan: EstatePlan;
}
interface OwnedJourney {
  caseId: string;
  journey: Journey;
}
interface OwnedVersion {
  owner: string;
  entry: PlanVersion;
}
const noWitnesses = Array.from({ length: TRUSTED_TOTAL }, () => false);

const PizonContext = createContext<PizonState | null>(null);
const firstCase = familyCases[0];
const firstRule = jurisdictions[1];
const firstProfile = visitorProfile;
const PLAN_RULE = "Planejamento sucessório · disposição em vida";
const starterPlans: Array<OwnedPlan> = demoFamilies.map((family) => ({
  owner: family.holderId,
  plan: family.plan,
}));
const starterVersions: Array<OwnedVersion> = demoFamilies.flatMap((family) =>
  family.history.map((entry) => ({ owner: family.holderId, entry })),
);

const GOOGLE_ROLE_KEY = "pizon-google-role";
const googleMeta = z.object({
  full_name: z.string().optional(),
  name: z.string().optional(),
  avatar_url: z.string().optional(),
  picture: z.string().optional(),
});

function signOutGoogle(): void {
  void supabase.auth.signOut();
}

// Any refusal (no session, 403, network) means no privileged role.
async function confirmStaff(): Promise<boolean> {
  try {
    return (await getStaffAccess()).notary;
  } catch {
    return false;
  }
}

// Any refusal (no session, network) means no confirmed account.
async function confirmAccount(): Promise<boolean> {
  try {
    return (await getAccountAccess()).account;
  } catch {
    return false;
  }
}

export function PizonProvider({ children }: { children: ReactNode }): ReactElement {
  if (firstCase === undefined || firstRule === undefined) {
    throw new Error("Casos de demonstração indisponíveis");
  }
  const [selected, setSelected] = useState(firstCase);
  const [scanKey, setScanKey] = useState(() => primaryKey(firstCase));
  const [rules, setRules] = useState(jurisdictions);
  const [country, setCountryValue] = useState(firstCase.country);
  const [ledger, setLedger] = useState<Array<LedgerEvent>>(() => [...initialLedger]);
  const ledgerRef = useRef<Array<LedgerEvent>>(ledger);
  const queue = useRef<Promise<LedgerEvent | null>>(Promise.resolve(null));
  const scanBusy = useRef(false);
  const [scanning, setScanning] = useState(false);
  const [scanned, setScanned] = useState(true);
  const [conflict, setConflict] = useState(firstCase.conflict);
  const [taxPaid, setTaxPaid] = useState(false);
  const [reviewed, setReviewed] = useState(false);
  const [revoked, setRevoked] = useState(false);
  const [living, setLiving] = useState(false);
  const [identity, setIdentity] = useState(false);
  const [biometric, setBiometric] = useState(false);
  const [witnesses, setWitnesses] = useState(noWitnesses);
  const [deathCertified, setDeathCertified] = useState(false);
  const [notice, setNotice] = useState<EventNotice | null>(null);
  const [versions, setVersions] = useState(starterVersions);
  const [journeys, setJourneys] = useState<Array<OwnedJourney>>([]);
  const journeyBusy = useRef(false);
  const [windowClosed, setWindowClosed] = useState(false);
  const [dossier, setDossier] = useState(false);
  const [certificate, setCertificate] = useState<Certificate | null>(null);
  const [error, setError] = useState("");
  const [accessDenied, setAccessDenied] = useState(false);
  const [profile, setProfile] = useState(firstProfile);
  const [customProfiles, setCustomProfiles] = useState<Array<Profile>>([]);
  const [identityOpen, setIdentityOpen] = useState(false);
  // The dock registers how to open the chat with a question, so any page can ask Lina.
  const linaHandler = useRef<((question: string) => void) | null>(null);
  const registerLina = useCallback((handler: ((question: string) => void) | null): void => {
    linaHandler.current = handler;
  }, []);
  const askLinaAbout = useCallback((question: string): void => {
    linaHandler.current?.(question);
  }, []);
  const [plans, setPlans] = useState(starterPlans);
  const [govOpen, setGovOpen] = useState(false);
  const [govBusy, setGovBusy] = useState(false);
  const [verifiedIds, setVerifiedIds] = useState<Array<string>>([]);
  const [expressRecords, setExpressRecords] = useState<Array<ExpressRecord>>([]);
  const [paidScopes, setPaidScopes] = useState<Array<string>>([]);
  const [receipts, setReceipts] = useState<Array<Receipt>>([]);
  const receiptDownloads = useRef<Array<string>>([]);
  const [exemptIds, setExemptIds] = useState<Array<string>>([]);
  const feeWaived = exemptIds.includes(profile.id);
  const govVerified = verifiedIds.includes(profile.id);
  const govPhase: GovPhase = govBusy ? "verifying" : "done";
  const plan = plans.find((item) => item.owner === profile.id)?.plan ?? emptyPlan;
  const rule = rules.find((item) => item.id === country) ?? firstRule;

  const append = useCallback(
    (action: string, ruleText: string, actor: string): Promise<LedgerEvent> => {
      const task = queue.current.then(async () => {
        const event = await nextLedgerEvent(ledgerRef.current, action, ruleText, actor);
        ledgerRef.current = [...ledgerRef.current, event];
        setLedger(ledgerRef.current);
        return event;
      });
      queue.current = task.catch(() => {
        setError("Não foi possível registrar a auditoria. Tente novamente.");
        return null;
      });
      return task;
    },
    [],
  );

  function log(
    action: string,
    ruleText = rule.country,
    actor = actorLabel(profile),
  ): Promise<LedgerEvent> {
    return append(action, ruleText, actor);
  }

  const [googleAccount, setGoogleAccount] = useState<GoogleAccount | null>(null);
  const googleRef = useRef<Profile | null>(null);
  // True only after the server confirmed the signed-in Google account holds the privileged role.
  const [staff, setStaff] = useState(false);
  // True only after the server confirmed a signed-in session: the gate for changing a plan.
  const [signedIn, setSignedIn] = useState(false);
  const planEditable = mayEditPlan(profile, signedIn);
  useEffect(() => {
    async function verifyStaff(account: GoogleAccount): Promise<void> {
      const [confirmed, known] = await Promise.all([confirmStaff(), confirmAccount()]);
      const wanted = parseRole(window.localStorage.getItem(GOOGLE_ROLE_KEY));
      const next = googleProfile(account, wanted);
      if (googleRef.current?.id !== next.id) {
        return;
      }
      setStaff(confirmed);
      setSignedIn(known);
      if (!confirmed || !isPrivileged(wanted)) {
        return;
      }
      googleRef.current = next;
      setCustomProfiles((current) => current.map((item) => (item.id === next.id ? next : item)));
      setProfile((current) => (current.id === next.id ? next : current));
      void append(
        `Permissão de ${roleLabels[wanted]} confirmada no servidor`,
        ACCESS_RULE,
        actorLabel(next),
      );
    }

    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event !== "INITIAL_SESSION" && event !== "SIGNED_IN" && event !== "SIGNED_OUT") {
        return;
      }
      const previous = googleRef.current;
      const user = session?.user;
      if (user === undefined) {
        if (previous === null) {
          return;
        }
        googleRef.current = null;
        setStaff(false);
        setSignedIn(false);
        setGoogleAccount(null);
        setCustomProfiles((current) => current.filter((item) => item.id !== previous.id));
        setProfile((current) => (current.id === previous.id ? firstProfile : current));
        void append("Saída da conta Google", ACCESS_RULE, actorLabel(previous));
        return;
      }
      const meta = googleMeta.safeParse(user.user_metadata);
      const email = user.email ?? "";
      const named = meta.success ? (meta.data.full_name ?? meta.data.name) : undefined;
      const photo = meta.success ? (meta.data.avatar_url ?? meta.data.picture) : undefined;
      const account: GoogleAccount = { id: user.id, name: named ?? email, email };
      if (photo !== undefined && isPhotoLink(photo)) {
        account.photo = photo;
      }
      const entered = googleProfile(
        account,
        grantedRole(parseRole(window.localStorage.getItem(GOOGLE_ROLE_KEY)), false),
      );
      if (previous?.id === entered.id) {
        return;
      }
      googleRef.current = entered;
      setSignedIn(false);
      setGoogleAccount(account);
      setCustomProfiles((current) => [
        ...current.filter((item) => !isGoogleProfile(item)),
        entered,
      ]);
      setProfile(entered);
      setError("");
      setAccessDenied(false);
      setIdentityOpen(false);
      void append(
        `Entrada com conta Google: ${entered.name} · ${roleLabels[entered.role]}`,
        ACCESS_RULE,
        actorLabel(entered),
      );
      // Deferred: the auth client must leave this callback before the token is read again.
      setTimeout(() => {
        void verifyStaff(account);
      }, 0);
    });
    return (): void => {
      data.subscription.unsubscribe();
    };
  }, [append]);

  function setGoogleRole(role: Role): void {
    const previous = googleRef.current;
    if (googleAccount === null || previous === null || previous.role === role) {
      return;
    }
    const next = googleProfile(googleAccount, role);
    if (!mayActivate(next, staff)) {
      refuse(next);
      return;
    }
    googleRef.current = next;
    window.localStorage.setItem(GOOGLE_ROLE_KEY, role);
    setCustomProfiles((current) => current.map((item) => (item.id === next.id ? next : item)));
    setProfile((current) => (current.id === next.id ? next : current));
    setError("");
    setAccessDenied(false);
    void append(
      `Perfil da conta Google alterado: ${roleLabels[previous.role]} → ${roleLabels[role]}`,
      ACCESS_RULE,
      actorLabel(next),
    );
  }

  async function runScan(document: string, acting: Profile): Promise<void> {
    if (scanBusy.current) {
      return;
    }
    const actor = actorLabel(acting);
    setError("");
    setAccessDenied(false);
    if (!canTrackKey(acting, document)) {
      setAccessDenied(true);
      setError(LGPD_DENIED);
      void append(
        `ACESSO NEGADO (LGPD) · tentativa de rastrear documento de terceiro ${maskDocument(document)}`,
        LGPD_RULE,
        actor,
      );
      return;
    }
    const match = findKey(document);
    if (match === null) {
      setError("Documento não encontrado. Use um dos três casos fictícios disponíveis.");
      return;
    }
    const person = match.person;
    scanBusy.current = true;
    setScanning(true);
    setScanned(false);
    setSelected(person);
    setScanKey(match.key);
    setCountryValue(person.country);
    setConflict(person.conflict);
    setTaxPaid(false);
    setReviewed(false);
    setRevoked(false);
    setLiving(false);
    setIdentity(false);
    setBiometric(false);
    setWitnesses(noWitnesses);
    setDeathCertified(false);
    setNotice(null);
    setWindowClosed(false);
    setDossier(false);
    setCertificate(null);
    try {
      await Promise.all([
        append(`Varredura genealógica iniciada · ${keyAudit(match.key)}`, person.country, actor),
        new Promise<void>((resolve) => {
          setTimeout(resolve, 1800);
        }),
      ]);
      await append("TARGET LOCKED · ASSET FLAGGED · 3ª geração", person.country, actor);
      setScanned(true);
    } catch {
      setError("A varredura não foi concluída. Tente novamente.");
    } finally {
      setScanning(false);
      scanBusy.current = false;
    }
  }

  function scan(document: string): Promise<void> {
    return runScan(document, profile);
  }

  function refuse(next: Profile): void {
    setError(STAFF_ONLY);
    void append(
      `ACESSO NEGADO · perfil ${roleLabels[next.role]} sem autorização verificada no servidor`,
      ACCESS_RULE,
      actorLabel(profile),
    );
  }

  function activate(next: Profile): boolean {
    if (!mayActivate(next, staff)) {
      refuse(next);
      return false;
    }
    setProfile(next);
    setError("");
    setAccessDenied(false);
    void append(
      `Troca de perfil: ${actorLabel(profile)} → ${actorLabel(next)}`,
      ACCESS_RULE,
      actorLabel(next),
    );
    return true;
  }

  function openDemoCase(person: FamilyCase): Promise<void> {
    if (canTrackDocument(profile, person.document)) {
      return runScan(person.document, profile);
    }
    const next = demoHeir(person);
    if (!activate(next)) {
      return Promise.resolve();
    }
    return runScan(person.document, next);
  }

  function switchProfile(next: Profile): void {
    if (next.id === profile.id || !activate(next)) {
      return;
    }
    const own = familyCases.find(
      (item) => normalizeDocument(item.document) === normalizeDocument(next.document),
    );
    if (next.role === "heir" && own !== undefined && own.id !== selected.id) {
      void runScan(next.document, next);
    }
  }

  // "Sair": back to the opening demo profile; a Google account also signs out for real.
  function leaveProfile(): void {
    setIdentityOpen(false);
    if (googleRef.current !== null) {
      signOutGoogle();
    }
    if (profile.id === firstProfile.id || isGoogleProfile(profile)) {
      return;
    }
    setProfile(firstProfile);
    setError("");
    setAccessDenied(false);
    void append(`Saída do perfil: ${actorLabel(profile)}`, ACCESS_RULE, actorLabel(profile));
  }

  function createProfile(draft: ProfileDraft): void {
    const created = customProfile(draft, `custom-${String(customProfiles.length + 1)}`);
    if (!mayActivate(created, staff)) {
      refuse(created);
      return;
    }
    setCustomProfiles((current) => [...current, created]);
    setVerifiedIds((current) => [...current, created.id]);
    void append(
      `Novo usuário criado: ${created.name} · ${roleLabels[created.role]} · e-mail ${maskEmail(draft.email)} · documento ${maskDocument(created.document)} · Gov.br simulado (nível Ouro)`,
      ACCESS_RULE,
      actorLabel(created),
    );
    switchProfile(created);
  }

  async function openOwnCase(acting: Profile): Promise<void> {
    const own = familyCases.find(
      (item) => normalizeDocument(item.document) === normalizeDocument(acting.document),
    );
    if (own === undefined) {
      return;
    }
    if (own.id !== selected.id || !scanned) {
      await runScan(own.document, acting);
    }
    setIdentity(true);
    setBiometric(true);
  }

  function startGov(): void {
    setGovOpen(true);
    if (govVerified || govBusy) {
      return;
    }
    const acting = profile;
    setGovBusy(true);
    setTimeout(() => {
      setGovBusy(false);
      setVerifiedIds((current) => [...current, acting.id]);
      void append(
        `Login gov.br concluído · Nível Ouro (simulado) · biometria facial simulada · documento ${maskDocument(acting.document)}`,
        GOV_RULE,
        actorLabel(acting),
      );
      void openOwnCase(acting);
    }, 2000);
  }

  function settlement(scope: string): Settlement {
    return settlementOf(feeWaived, paidScopes.includes(scopeKey(profile.id, scope)));
  }

  function receipt(scope: string): Receipt | null {
    return findReceipt(receipts, profile.id, scope);
  }

  async function payScope(scope: string, summary: string): Promise<void> {
    const owner = profile.id;
    const key = scopeKey(owner, scope);
    const event = await log(
      `Pagamento simulado aprovado via PIX / Cartão · ${summary}`,
      BILLING_RULE,
    );
    setReceipts((current) => [
      ...current,
      {
        owner,
        scope,
        kind: "paid",
        eventId: event.payload.id,
        issuedAt: event.payload.timestamp,
        proof: "",
      },
    ]);
    setPaidScopes((current) => (current.includes(key) ? current : [...current, key]));
  }

  async function grantWaiver(proof: string, hash: string): Promise<void> {
    const acting = profile;
    const event = await log(
      `ISENÇÃO INTEGRAL CONCEDIDA · declaração de hipossuficiência (art. 98 do CPC) · comprovante ${proof} · SHA-256 ${hash} · total R$ 0,00`,
      WAIVER_RULE,
    );
    setReceipts((current) => [
      ...current,
      {
        owner: acting.id,
        scope: "",
        kind: "exempt",
        eventId: event.payload.id,
        issuedAt: event.payload.timestamp,
        proof,
      },
    ]);
    setExemptIds((current) => (current.includes(acting.id) ? current : [...current, acting.id]));
  }

  async function issueExpress(draft: ExpressDraft): Promise<ExpressRecord> {
    if (settlement(EXPRESS_SCOPE) === "pending") {
      throw new Error("Emolumento simulado pendente");
    }
    const seal = sealCode(draft.service, draft.hash);
    const price = expressServices.find((item) => item.id === draft.service)?.price ?? 0;
    const charge = chargeLabel(price, feeWaived);
    const event = await log(
      `Balcão Express · ${draft.title} · selo ${seal} · emolumento simulado ${charge} · SHA-256 ${draft.hash}`,
      draft.rule === "" ? EXPRESS_RULE : draft.rule,
    );
    const paper = findReceipt(receipts, profile.id, EXPRESS_SCOPE);
    const record: ExpressRecord = {
      ...draft,
      id: event.payload.id,
      seal,
      issuedAt: event.payload.timestamp,
      actor: event.payload.actor,
      charge,
      receipt: receiptLines(paper, price),
      requester: profile.name,
      requesterDocument: maskDocument(profile.document),
      auditHash: event.hash,
      price,
      settled: feeWaived ? "exempt" : "paid",
      proof: paper?.proof ?? "",
    };
    setExpressRecords((current) => [record, ...current]);
    return record;
  }

  function downloadReceipt(record: ReceiptDocument): void {
    downloadText(receiptHtml(record), receiptFileName(record), "text/html;charset=utf-8");
    if (!firstDownload(receiptDownloads.current, record.id)) {
      return;
    }
    receiptDownloads.current = [...receiptDownloads.current, record.id];
    void log(receiptEvent(record), record.service === "dossier" ? BILLING_RULE : EXPRESS_RULE);
  }

  // Read-only examples offer this: plan with the visitor's own confirmed account instead.
  function planWithAccount(): void {
    if (googleAccount === null) {
      setIdentityOpen(true);
      return;
    }
    const next = googleProfile(googleAccount, "holder");
    googleRef.current = next;
    window.localStorage.setItem(GOOGLE_ROLE_KEY, "holder");
    setCustomProfiles((current) => current.map((item) => (item.id === next.id ? next : item)));
    setProfile(next);
    setError("");
    setAccessDenied(false);
    void append(
      `Troca de perfil: ${actorLabel(profile)} → ${actorLabel(next)}`,
      ACCESS_RULE,
      actorLabel(next),
    );
  }

  function savePlan(next: EstatePlan, action: string): void {
    if (!planEditable) {
      setError(PLAN_ACCOUNT_ONLY);
      void append(
        "ACESSO NEGADO · alteração de plano sem conta Google confirmada no servidor",
        ACCESS_RULE,
        actorLabel(profile),
      );
      return;
    }
    const owner = profile.id;
    const kind = versionKind(plan, next);
    const replaces = replacedNomination(plan, kind);
    const late = isLateChange(kind, analysisOf(owner));
    setPlans((current) => [
      ...current.filter((item) => item.owner !== owner),
      { owner, plan: next },
    ]);
    const detail = [
      action,
      ...(replaces === "" ? [] : [`revoga a indicação anterior ${replaces}`]),
      ...(late ? [LATE_CHANGE_ALERT] : []),
    ].join(" · ");
    void recordVersion(owner, next, kind, detail, { replaces, late });
  }

  // Analysis has started once the event was communicated or the dossier opened for that holder's case.
  function analysisOf(owner: string): boolean {
    return (notice !== null || dossier) && caseHolder(selected)?.id === owner;
  }

  async function recordVersion(
    owner: string,
    next: EstatePlan,
    kind: VersionKind | null,
    action: string,
    flags: { replaces: string; late: boolean },
  ): Promise<void> {
    try {
      const event = await log(action, PLAN_RULE);
      if (kind === null) {
        return;
      }
      const entry: PlanVersion = {
        version: next.version,
        kind,
        at: event.payload.timestamp,
        eventId: event.payload.id,
        hash: event.hash,
        shares: sharesSummary(next),
        replaces: flags.replaces,
        late: flags.late,
        preloaded: false,
      };
      setVersions((current) => [...current, { owner, entry }]);
    } catch {
      setError("Não foi possível registrar a auditoria. Tente novamente.");
    }
  }

  function historyOf(owner: string): Array<PlanVersion> {
    return versions.filter((item) => item.owner === owner).map((item) => item.entry);
  }

  const holder = can(profile, "planEstate") ? profile : caseHolder(selected);
  const distribution: Distribution | null =
    holder === undefined
      ? null
      : {
          holder,
          plan: plans.find((item) => item.owner === holder.id)?.plan ?? emptyPlan,
          history: historyOf(holder.id),
          family: familyOfHolder(holder.id) ?? null,
          analysis: analysisOf(holder.id),
          own: holder.id === profile.id,
        };

  async function notifyEvent(): Promise<void> {
    if (notice !== null) {
      return;
    }
    const event = await log(
      `Evento sucessório comunicado (simulação) · ${eventChannels.map((item) => item.label).join(" · ")}`,
      EVENT_RULE,
    );
    setNotice({ eventId: event.payload.id, at: event.payload.timestamp });
  }

  const journey = journeys.find((item) => item.caseId === selected.id)?.journey ?? emptyJourney;

  function saveJourney(caseId: string, next: Journey): void {
    setJourneys((current) => [
      ...current.filter((item) => item.caseId !== caseId),
      { caseId, journey: next },
    ]);
  }

  async function openJourneyNotice(): Promise<void> {
    if (currentStep(journey) !== 0 || journeyBusy.current) {
      return;
    }
    journeyBusy.current = true;
    try {
      await notifyEvent();
      saveJourney(selected.id, { ...journey, opened: true });
      await log(`Beneficiário abriu o aviso do evento · caso ${selected.id}`, JOURNEY_RULE);
    } finally {
      journeyBusy.current = false;
    }
  }

  function identifyJourneyAsset(): void {
    if (currentStep(journey) !== 1) {
      return;
    }
    saveJourney(selected.id, { ...journey, identified: true });
    void log(`Beneficiário reconheceu o investimento · ${selected.asset}`, JOURNEY_RULE);
  }

  async function submitJourneyProof(text: string): Promise<void> {
    if (currentStep(journey) !== 2 || !proofReady(text) || journeyBusy.current) {
      return;
    }
    journeyBusy.current = true;
    try {
      const proofHash = await proofSeal(selected.id, text);
      saveJourney(selected.id, { ...journey, proofHash });
      await log(
        `Comprovação textual fictícia de vínculo enviada · SHA-256 ${proofHash}`,
        JOURNEY_RULE,
      );
    } finally {
      journeyBusy.current = false;
    }
  }

  function chooseJourney(option: JourneyOption): void {
    if (!canChoose(journey, option)) {
      return;
    }
    saveJourney(selected.id, { ...journey, choice: option.id });
    void log(
      `Beneficiário escolheu ${choiceLabel(option.id)} · custo fictício de ${String(option.rate)}% · nada foi transferido`,
      `${JOURNEY_RULE} · ${rule.country}`,
    );
  }

  function setCountry(id: string): void {
    setCountryValue(id);
    setTaxPaid(false);
    setReviewed(false);
    setCertificate(null);
    void log("Jurisdição de simulação alterada", id);
  }
  function addRule(newRule: Jurisdiction): void {
    setRules((current) => [...current, newRule]);
    void log("Nova jurisdição criada", JSON.stringify(newRule));
  }

  return (
    <PizonContext
      value={{
        selected,
        rules,
        rule,
        ledger,
        scanning,
        scanned,
        scanKey,
        conflict,
        taxPaid,
        reviewed,
        revoked,
        living,
        identity,
        biometric,
        witnesses,
        windowClosed,
        dossier,
        certificate,
        error,
        accessDenied,
        profile,
        customProfiles,
        identityOpen,
        plan,
        distribution,
        notice,
        notified: notice !== null,
        notifyEvent,
        journey,
        openJourneyNotice,
        identifyJourneyAsset,
        submitJourneyProof,
        chooseJourney,
        deathCertified,
        setDeathCertified,
        govOpen,
        govPhase,
        govVerified,
        expressRecords,
        feeWaived,
        settlement,
        receipt,
        payScope,
        grantWaiver,
        setGovOpen,
        startGov,
        issueExpress,
        downloadReceipt,
        setIdentityOpen,
        askLinaAbout,
        registerLina,
        switchProfile,
        leaveProfile,
        openDemoCase,
        createProfile,
        googleAccount,
        staff,
        setGoogleRole,
        signOutGoogle,
        savePlan,
        planEditable,
        planWithAccount,
        scan,
        log,
        setCountry,
        addRule,
        setConflict,
        setTaxPaid,
        setReviewed,
        setRevoked,
        setLiving,
        setIdentity,
        setBiometric,
        setWitnesses,
        setWindowClosed,
        setDossier,
        setCertificate,
      }}
    >
      {children}
    </PizonContext>
  );
}

export function usePizon(): PizonState {
  const context = useContext(PizonContext);
  if (context === null) {
    throw new Error("Legacy360 precisa de seu estado compartilhado");
  }
  return context;
}
