import { useEffect, useRef, useState } from "react";
import type { ReactElement } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { KeyRound, SendHorizontal, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { z } from "zod";
import { LINA_EMPTY, LINA_FAILED, LINA_SIGN_IN } from "@/lib/lina";
import { mayUseAi } from "@/lib/session";
import { supabase } from "@/integrations/supabase/client";
import type { LinaQuestion } from "@/lib/lina";
import { visibleRecords } from "@/lib/express";
import { useLocation } from "@tanstack/react-router";
import { canViewCase, roleLabels } from "@/lib/access";
import { getOpinion } from "@/lib/pizon";
import { clearLinaMessages, listLinaMessages, saveLinaExchange } from "@/lib/history";
import { usePizon } from "./store";

const linaImage = "/lina-ola.png";
interface ChatMessage {
  id: number;
  from: "lina" | "user";
  text: string;
}

const refusalSchema = z.object({ error: z.string() });
// Four letters every 12 ms: fast enough to keep up with the answer as it arrives.
const TICK_MS = 12;
const LETTERS_PER_TICK = 4;

interface LinaReply {
  answer: string | null;
  error: string | null;
}

async function readPieces(
  reader: ReadableStreamDefaultReader<Uint8Array>,
  decoder: TextDecoder,
  onPiece: (piece: string) => void,
  read: string,
): Promise<string> {
  const chunk = await reader.read();
  if (chunk.done) {
    return read;
  }
  const piece = decoder.decode(chunk.value, { stream: true });
  onPiece(piece);
  return readPieces(reader, decoder, onPiece, read + piece);
}

// Reads the answer as it arrives, handing each piece to `onPiece` so the chat can show it.
async function streamLina(
  payload: LinaQuestion,
  onPiece: (piece: string) => void,
): Promise<LinaReply> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (token === undefined) {
    return { answer: null, error: LINA_SIGN_IN };
  }
  const response = await fetch("/api/lina", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  });
  if (!response.ok || response.body === null) {
    const refusal = refusalSchema.safeParse(await response.json().catch(() => null));
    return { answer: null, error: refusal.success ? refusal.data.error : LINA_FAILED };
  }
  const answer = await readPieces(response.body.getReader(), new TextDecoder(), onPiece, "");
  return answer.trim() === "" ? { answer: null, error: LINA_EMPTY } : { answer, error: null };
}

export function LinaDock(): ReactElement {
  const state = usePizon();
  const [open, setOpen] = useState(false);
  const [fresh, setMessages] = useState<Array<ChatMessage>>([]);
  const client = useQueryClient();
  const userId = state.googleAccount?.id ?? null;
  const canAsk = mayUseAi(userId);
  const historyKey = ["lina-history", userId];
  // Loaded once per account: messages of this visit stay in `fresh`, so nothing shows twice.
  const past = useQuery({
    queryKey: historyKey,
    queryFn: listLinaMessages,
    enabled: userId !== null,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  const [saveProblem, setSaveProblem] = useState("");
  const stored: Array<ChatMessage> =
    userId === null
      ? []
      : (past.data ?? []).map((row, index) => ({
          id: -(index + 1),
          from: row.sender === "user" ? "user" : "lina",
          text: row.body,
        }));
  const messages = [...stored, ...fresh];
  const [draft, setDraft] = useState("");
  const [writing, setWriting] = useState<string | null>(null);
  const [visibleLetters, setVisibleLetters] = useState(0);
  const endRef = useRef<HTMLDivElement>(null);
  // What has arrived so far and whether it is complete; read by the writing timer.
  const incoming = useRef({ text: "", done: false });
  function stopWriting(): void {
    incoming.current = { text: "", done: false };
    setWriting(null);
    setVisibleLetters(0);
  }
  const generated = useMutation({
    mutationFn: (payload: LinaQuestion) =>
      streamLina(payload, (piece) => {
        incoming.current.text += piece;
        setWriting(incoming.current.text);
      }),
    onSuccess: (reply, variables) => {
      if (reply.answer === null) {
        const text = reply.error ?? LINA_FAILED;
        stopWriting();
        setMessages((current) => [...current, { id: current.length + 1, from: "lina", text }]);
        setDraft(variables.question);
      } else {
        incoming.current.done = true;
        if (userId !== null) {
          saveLinaExchange(variables.question, reply.answer).catch(() => {
            setSaveProblem("Não consegui guardar esta resposta na sua conta.");
          });
        }
      }
    },
    onError: (_error, variables) => {
      stopWriting();
      setMessages((current) => [
        ...current,
        { id: current.length + 1, from: "lina", text: LINA_FAILED },
      ]);
      setDraft(variables.question);
    },
  });
  const location = useLocation();
  const opinion = getOpinion(state.selected, state.rule, state);
  const issued = visibleRecords(state.profile, state.expressRecords);
  const viewable = canViewCase(state.profile, state.selected);
  const screen = [
    `Página aberta: ${location.pathname}.`,
    `Perfil ativo: ${state.profile.name} (${roleLabels[state.profile.role]}). Login gov.br Nível Ouro simulado: ${state.govVerified ? "feito" : "não feito"}.`,
    `Documentos emitidos no Balcão Express por este perfil: ${
      issued.length === 0
        ? "nenhum"
        : issued
            .slice(0, 6)
            .map((record) => record.title)
            .join("; ")
    }.`,
    viewable
      ? `Caso selecionado: ${state.selected.name}, ${String(state.selected.age)} anos. Ativo: ${state.selected.asset}, em ${state.selected.institution}. Titular de origem: ${state.selected.ancestor} (${state.selected.death}). Jurisdição fictícia em análise: ${state.rule.country}. Varredura ${state.scanned ? "concluída" : "ainda não concluída"}. Conflito sucessório ${state.conflict ? "ATIVO" : "inexistente"}. Situação atual: ${opinion.title} (${opinion.blocked ? "há bloqueio ativo" : "sem bloqueio"}). ${opinion.explanation}`
      : "Nenhum caso visível para este perfil (restrição LGPD): ele só acompanha a própria linhagem documental.",
    `Jurisdições fictícias cadastradas no Motor de Jurisdições (regras de laboratório, não são leis de países reais): ${state.rules
      .map(
        (item) =>
          `${item.country} (penalidade fictícia no resgate ${String(item.tax)}%, taxa fictícia na portabilidade ${String(item.portabilityFee)}%, documentos fictícios exigidos: ${item.documents.join(", ")}, maioridade ${String(item.minimumAge)} anos, apostila de Haia ${item.apostille ? "exigida" : "não exigida"}, quitação antes da transferência ${item.prepayment ? "sim" : "não"}, prazo de contestação ${String(item.contestDays)} dias, revisão humana de analista ${item.humanReview ? "exigida" : "não exigida"}, resgate em dinheiro ${item.cash ? "permitido" : "não permitido"})`,
      )
      .join("; ")}.`,
  ].join("\n");
  const suggestions = [
    location.pathname === "/balcao"
      ? "Meu documento precisa só de assinatura Gov.br ou de selo cartorial?"
      : viewable
        ? `O que está acontecendo no caso de ${state.selected.name}?`
        : "Como funciona o rastreamento de três gerações?",
    `Quais são as regras da ${state.rule.country}?`,
    "O que é o código SHA-256 da auditoria?",
  ];
  async function forget(owner: string): Promise<void> {
    try {
      await clearLinaMessages(owner);
      client.setQueryData(historyKey, []);
      setMessages([]);
      setSaveProblem("");
    } catch {
      setSaveProblem("Não consegui apagar a conversa guardada.");
    }
  }
  const sendQuestion = (typed: string): void => {
    const question = typed.trim();
    if (question.length < 2 || generated.isPending || writing !== null) {
      return;
    }
    if (!canAsk) {
      setDraft(question);
      return;
    }
    const history = messages
      .filter((message) => message.from === "user")
      .slice(-20)
      .map((message) => message.text);
    setMessages((current) => [
      ...current,
      { id: current.length + 1, from: "user", text: question },
    ]);
    setDraft("");
    generated.mutate({ question, history, screen });
  };
  const context =
    state.certificate === null
      ? state.scanned && viewable
        ? `Sobre o caso aberto agora (${state.selected.name}): ${opinion.explanation}`
        : "Os três exemplos mostram como uma família pode encontrar um patrimônio de seus bisavós. Tudo aqui é fictício: encontrar um ativo não significa que ele já pode ser transferido."
      : "Seu certificado de demonstração está pronto. O código e o hash permitem conferir se o documento mudou. Ele não realiza uma transferência real.";

  const { registerLina } = state;
  useEffect(() => {
    registerLina((question) => {
      setOpen(true);
      if (generated.isPending || writing !== null) {
        setDraft(question);
      } else {
        sendQuestion(question);
      }
    });
    return () => {
      registerLina(null);
    };
  });

  useEffect(() => {
    if (open && generated.isPending) {
      endRef.current?.scrollIntoView({ block: "nearest" });
    }
  }, [open, generated.isPending]);

  const isWriting = writing !== null;
  useEffect(() => {
    let count = 0;
    const timer = window.setInterval(() => {
      if (!isWriting) {
        return;
      }
      const { text, done } = incoming.current;
      const total = Array.from(text).length;
      count = Math.min(total, count + LETTERS_PER_TICK);
      setVisibleLetters(count);
      if (done && count >= total) {
        window.clearInterval(timer);
        incoming.current = { text: "", done: false };
        setMessages((current) => [...current, { id: current.length + 1, from: "lina", text }]);
        setWriting(null);
        setVisibleLetters(0);
      }
    }, TICK_MS);
    return (): void => {
      window.clearInterval(timer);
    };
  }, [isWriting]);

  return (
    <div className="lina-dock">
      {open ? (
        <div
          className={`lina-dialog panel ${messages.length > 0 ? "lina-dialog-expanded" : ""}`}
          role="dialog"
          aria-label="Conversa com a Lina"
        >
          <div className="flex items-center gap-3 border-b border-border p-4">
            <img src={linaImage} alt="" width={36} height={36} className="lina-avatar" />
            <div>
              <p className="text-sm font-medium">Lina</p>
              <p className="text-xs text-primary">Guia educativa · PizoN T-Scan</p>
            </div>
            <Button
              className="ml-auto"
              variant="ghost"
              size="icon"
              aria-label="Fechar Lina"
              onClick={() => {
                setOpen(false);
              }}
            >
              <X />
            </Button>
          </div>
          <p className="lina-ai-badge">
            <Sparkles size={11} />
            IA Generativa Educativa · Pode conter imprecisões
          </p>
          <div className="lina-messages" aria-live="polite">
            {messages.length === 0 ? (
              <>
                <p className="lina-message">
                  {canAsk
                    ? "Olá, eu sou a Lina! 👋 Escreva sua dúvida ou escolha uma das perguntas abaixo e eu explico em linguagem simples."
                    : "Olá, eu sou a Lina! 👋 Entre com sua conta Google e eu explico o que você quiser em linguagem simples."}
                </p>
                <p className="lina-message">{context}</p>
              </>
            ) : null}
            {messages.length > (writing !== null || generated.isPending ? 1 : 2) ? (
              <details className="text-xs text-muted-foreground">
                <summary className="cursor-pointer py-2">Conversa anterior</summary>
                {messages
                  .slice(0, writing !== null || generated.isPending ? -1 : -2)
                  .map((message) => (
                    <p key={message.id} className="lina-message my-2">
                      {message.text}
                    </p>
                  ))}
              </details>
            ) : null}
            {messages.slice(writing !== null || generated.isPending ? -1 : -2).map((message) => (
              <p
                key={message.id}
                className={`lina-message ${message.from === "user" ? "from-user" : ""}`}
              >
                {message.text}
              </p>
            ))}
            {generated.isPending && writing === null ? (
              <p className="lina-message lina-typing">Lina está escrevendo…</p>
            ) : null}
            {writing === null ? null : (
              <p className="lina-message" aria-label="Lina está escrevendo" aria-live="off">
                <span aria-hidden="true">
                  {Array.from(writing).slice(0, visibleLetters).join("") || "…"}
                </span>
              </p>
            )}
            <div ref={endRef} />
          </div>
          <div className="border-t border-border p-3">
            {canAsk ? (
              <>
                <p className="mb-2 flex flex-wrap items-center gap-x-2 text-xs leading-5 text-muted-foreground">
                  {saveProblem === "" ? "Conversa guardada na sua conta Google." : saveProblem}
                  {userId !== null && messages.length > 0 ? (
                    <button
                      type="button"
                      className="underline underline-offset-2 hover:text-foreground"
                      disabled={generated.isPending || writing !== null}
                      onClick={() => {
                        void forget(userId);
                      }}
                    >
                      Apagar conversa
                    </button>
                  ) : null}
                </p>
                <details
                  key={messages.length === 0 ? "initial" : "conversation"}
                  open={messages.length === 0}
                >
                  <summary className="eyebrow mb-2 cursor-pointer">SUGESTÕES DE PERGUNTAS</summary>
                  <div className="flex flex-wrap gap-1.5">
                    {suggestions.map((suggestion) => (
                      <Button
                        key={suggestion}
                        variant="outline"
                        size="sm"
                        disabled={generated.isPending || writing !== null}
                        className="h-auto min-h-7 whitespace-normal px-2.5 py-1 text-left text-xs"
                        onClick={() => {
                          sendQuestion(suggestion);
                        }}
                      >
                        {suggestion}
                      </Button>
                    ))}
                  </div>
                </details>
                <form
                  className="mt-3 flex gap-2"
                  onSubmit={(event) => {
                    event.preventDefault();
                    sendQuestion(draft);
                  }}
                >
                  <Input
                    value={draft}
                    maxLength={600}
                    aria-label="Sua pergunta para a Lina"
                    placeholder="Pergunte o que quiser"
                    className="h-9 text-xs"
                    onChange={(event) => {
                      setDraft(event.target.value);
                    }}
                  />
                  <Button
                    type="submit"
                    size="icon"
                    className="size-9 shrink-0"
                    aria-label="Enviar pergunta"
                    disabled={generated.isPending || writing !== null || draft.trim().length < 2}
                  >
                    <SendHorizontal />
                  </Button>
                </form>
              </>
            ) : (
              <div data-testid="lina-sign-in">
                <p className="text-sm leading-6">{LINA_SIGN_IN}</p>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                  É rápido e gratuito. Assim a conversa também fica guardada para você.
                </p>
                <Button
                  className="mt-3 h-10 w-full"
                  onClick={() => {
                    setOpen(false);
                    state.setIdentityOpen(true);
                  }}
                >
                  <KeyRound />
                  Entrar com Google
                </Button>
              </div>
            )}
            <p className="mt-3 text-xs leading-4 text-muted-foreground">
              Demonstração sem validade cartorial.
            </p>
          </div>
        </div>
      ) : (
        <div className="lina-greeting" aria-hidden="true">
          <div className="lina-balloon">
            <p className="text-sm font-semibold text-foreground">Olá, eu sou a Lina! 👋</p>
            <p className="mt-2 text-xs leading-5 text-muted-foreground">
              Sou a guia educativa da PizoN T-Scan. Posso explicar em linguagem simples o que
              significam os status do scanner, as regras de cada país ou o código SHA-256. Como
              posso ajudar? Pergunte o que quiser.
            </p>
          </div>
          <div className="lina-mascot">
            <img src="/lina-corpo.png" alt="" width={105} height={180} />
            <img src="/lina-mao.png" alt="" width={105} height={180} className="lina-hand" />
            <img src="/lina-piscar.png" alt="" width={105} height={180} className="lina-blink" />
          </div>
        </div>
      )}
      <Button
        variant="outline"
        aria-expanded={open}
        onClick={() => {
          setOpen(!open);
        }}
        className="lina-trigger h-12 gap-3 bg-card px-3 shadow-sm"
      >
        <img src={linaImage} alt="" width={32} height={32} className="lina-avatar" />
        <span className="lina-label">Fale Com PizoN T-Scan</span>
        <span className="status-dot" />
      </Button>
    </div>
  );
}
