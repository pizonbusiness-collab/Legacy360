import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { ReactNode, ReactElement } from "react";
import { familyCases, jurisdictions, hashPayload } from "@/lib/pizon";
import type { FamilyCase, Jurisdiction, LedgerEvent } from "@/lib/pizon";

interface Certificate {
  id: string;
  hash: string;
  text: string;
}
interface PizonState {
  selected: FamilyCase;
  rules: Array<Jurisdiction>;
  rule: Jurisdiction;
  ledger: Array<LedgerEvent>;
  scanning: boolean;
  scanned: boolean;
  conflict: boolean;
  taxPaid: boolean;
  revoked: boolean;
  living: boolean;
  identity: boolean;
  biometric: boolean;
  witnesses: Array<boolean>;
  windowClosed: boolean;
  dossier: boolean;
  certificate: Certificate | null;
  error: string;
  scan: (document: string) => Promise<void>;
  log: (action: string, ruleText?: string) => Promise<LedgerEvent>;
  setCountry: (id: string) => void;
  addRule: (rule: Jurisdiction) => void;
  setConflict: (value: boolean) => void;
  setTaxPaid: (value: boolean) => void;
  setRevoked: (value: boolean) => void;
  setLiving: (value: boolean) => void;
  setIdentity: (value: boolean) => void;
  setBiometric: (value: boolean) => void;
  setWitnesses: (value: Array<boolean>) => void;
  setWindowClosed: (value: boolean) => void;
  setDossier: (value: boolean) => void;
  setCertificate: (value: Certificate | null) => void;
}

const PizonContext = createContext<PizonState | null>(null);
const firstCase = familyCases[0];
const firstRule = jurisdictions[1];

export function PizonProvider({ children }: { children: ReactNode }): ReactElement {
  if (firstCase === undefined || firstRule === undefined) {
    throw new Error("Casos de demonstração indisponíveis");
  }
  const [selected, setSelected] = useState(firstCase);
  const [rules, setRules] = useState(jurisdictions);
  const [country, setCountryValue] = useState(firstCase.country);
  const [ledger, setLedger] = useState<Array<LedgerEvent>>([]);
  const ledgerRef = useRef<Array<LedgerEvent>>([]);
  const queue = useRef<Promise<LedgerEvent | null>>(Promise.resolve(null));
  const scanBusy = useRef(false);
  const [scanning, setScanning] = useState(false);
  const [scanned, setScanned] = useState(false);
  const [conflict, setConflict] = useState(firstCase.conflict);
  const [taxPaid, setTaxPaid] = useState(false);
  const [revoked, setRevoked] = useState(false);
  const [living, setLiving] = useState(false);
  const [identity, setIdentity] = useState(false);
  const [biometric, setBiometric] = useState(false);
  const [witnesses, setWitnesses] = useState([false, false]);
  const [windowClosed, setWindowClosed] = useState(false);
  const [dossier, setDossier] = useState(false);
  const [certificate, setCertificate] = useState<Certificate | null>(null);
  const [error, setError] = useState("");
  const rule = rules.find((item) => item.id === country) ?? firstRule;

  const append = useCallback(
    (action: string, ruleText: string, actor: string): Promise<LedgerEvent> => {
      const task = queue.current.then(async () => {
        const payload = {
          id: `EVT-${String(ledgerRef.current.length + 1).padStart(5, "0")}`,
          timestamp: new Date().toISOString(),
          actor,
          action,
          rule: ruleText,
          previousHash: ledgerRef.current.at(-1)?.hash ?? "0".repeat(64),
        };
        const hash = await hashPayload(payload);
        const event = { payload, hash };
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
    actor = selected.name,
  ): Promise<LedgerEvent> {
    return append(action, ruleText, actor);
  }

  const initialLogged = useRef(false);
  useEffect(() => {
    if (initialLogged.current) {
      return;
    }
    initialLogged.current = true;
    void append(
      "Caso inicial carregado · varredura de abertura",
      firstCase.country,
      firstCase.name,
    );
  }, [append]);

  async function scan(document: string): Promise<void> {
    if (scanBusy.current) {
      return;
    }
    const normalized = document.replaceAll(/[.\s-]/gu, "").toUpperCase();
    const person = familyCases.find(
      (item) => item.document.replaceAll(/[.\s-]/gu, "").toUpperCase() === normalized,
    );
    setError("");
    if (person === undefined) {
      setError("Documento não encontrado. Use um dos três casos fictícios disponíveis.");
      return;
    }
    scanBusy.current = true;
    setScanning(true);
    setScanned(false);
    setSelected(person);
    setCountryValue(person.country);
    setConflict(person.conflict);
    setTaxPaid(false);
    setRevoked(false);
    setLiving(false);
    setIdentity(false);
    setBiometric(false);
    setWitnesses([false, false]);
    setWindowClosed(false);
    setDossier(false);
    setCertificate(null);
    try {
      await Promise.all([
        log("Varredura genealógica iniciada", person.country, person.name),
        new Promise<void>((resolve) => {
          setTimeout(resolve, 1800);
        }),
      ]);
      await log("TARGET LOCKED · ASSET FLAGGED · 3ª geração", person.country, person.name);
      setScanned(true);
    } catch {
      setError("A varredura não foi concluída. Tente novamente.");
    } finally {
      setScanning(false);
      scanBusy.current = false;
    }
  }

  function setCountry(id: string): void {
    setCountryValue(id);
    setTaxPaid(false);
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
        conflict,
        taxPaid,
        revoked,
        living,
        identity,
        biometric,
        witnesses,
        windowClosed,
        dossier,
        certificate,
        error,
        scan,
        log,
        setCountry,
        addRule,
        setConflict,
        setTaxPaid,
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
    throw new Error("PizoN precisa de seu estado compartilhado");
  }
  return context;
}
