import { useEffect, useRef, useState } from "react";
import type { ReactElement } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { SendHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { askLina } from "@/lib/lina.functions";
import { canViewCase } from "@/lib/access";
import { getOpinion } from "@/lib/pizon";
import { usePizon } from "./store";

const linaImage = "/lina-ola.png";
const disclaimer =
  "Lembre: eu explico como o processo funciona. Não substituo um advogado nem um cartório oficial.";

const quickReplies = [
  {
    id: "lucas",
    label: "Caso Lucas Almeida",
    question: "O que acontece no caso do Lucas Almeida?",
    answer:
      "O Lucas mora no Brasil e o scanner encontrou uma conta parada do bisavô dele em um banco da Suíça. Só que outra pessoa da família também reclama esse patrimônio. Por isso o status fica em bloqueio cautelar: nada é liberado até existir um acordo de partilha ou uma decisão arbitral.",
  },
  {
    id: "sofia",
    label: "Caso Sofia Mendes",
    question: "O que acontece no caso da Sofia Mendes?",
    answer:
      "A Sofia tem 14 anos e herdou cotas digitais guardadas nos Estados Unidos. Como ela é menor de idade, o resgate em dinheiro fica bloqueado. O caminho permitido é assumir a posição sob a custódia de um tutor legal, até ela completar a idade mínima da regra do país.",
  },
  {
    id: "kenji",
    label: "Caso Kenji Takahashi",
    question: "O que acontece no caso do Kenji Takahashi?",
    answer:
      "O Kenji tem um fundo imobiliário da família no Japão. Nesta simulação, a regra japonesa exige pagar o imposto sobre a herança antes de qualquer transferência. Enquanto o imposto não for quitado, o status mostra pendência e a liberação não avança.",
  },
  {
    id: "status",
    label: "Status do scanner",
    question: "O que significam os status do scanner?",
    answer:
      '"SCANNING LINEAGE" quer dizer que a árvore da família está sendo percorrida. "TARGET LOCKED · ASSET FLAGGED" quer dizer que um patrimônio foi localizado e sinalizado. Encontrar não é liberar: o bem só segue adiante depois da validação legal.',
  },
  {
    id: "sha",
    label: "Código SHA-256",
    question: "O que é o código SHA-256?",
    answer:
      "É como uma impressão digital de cada registro. Se alguém mudar uma vírgula, o código muda inteiro, e a Trilha de Auditoria mostra que houve alteração. Assim dá para conferir se nada foi adulterado.",
  },
];

interface ChatMessage {
  id: number;
  from: "lina" | "user";
  text: string;
}

export function LinaDock(): ReactElement {
  const state = usePizon();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Array<ChatMessage>>([]);
  const [draft, setDraft] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const ask = useServerFn(askLina);
  const generated = useMutation({
    mutationFn: (payload: { question: string; history: Array<Omit<ChatMessage, "id">> }) =>
      ask({ data: payload }),
    onSuccess: (reply, variables) => {
      const text = reply.answer ?? reply.error ?? "Não consegui responder agora.";
      setMessages((current) => [...current, { id: current.length + 1, from: "lina", text }]);
      if (reply.answer === null) {
        setDraft(variables.question);
      }
    },
    onError: (_error, variables) => {
      setMessages((current) => [
        ...current,
        {
          id: current.length + 1,
          from: "lina",
          text: "Não consegui responder agora. Tente de novo em instantes ou use as respostas rápidas.",
        },
      ]);
      setDraft(variables.question);
    },
  });
  const sendQuestion = (): void => {
    const question = draft.trim();
    if (question.length < 2 || generated.isPending) {
      return;
    }
    const history = messages.slice(-8).map((message) => ({
      from: message.from,
      text: message.text,
    }));
    setMessages((current) => [
      ...current,
      { id: current.length + 1, from: "user", text: question },
    ]);
    setDraft("");
    generated.mutate({ question, history });
  };
  const opinion = getOpinion(state.selected, state.rule, state);
  const context =
    state.certificate === null
      ? state.scanned && canViewCase(state.profile, state.selected)
        ? `Sobre o caso aberto agora (${state.selected.name}): ${opinion.explanation}`
        : "Os três exemplos mostram como uma família pode encontrar um patrimônio de seus bisavós. Tudo aqui é fictício: encontrar um ativo não significa que ele já pode ser transferido."
      : "Seu certificado de demonstração está pronto. O código e o hash permitem conferir se o documento mudou. Ele não realiza uma transferência real.";

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ block: "nearest" });
    }
  }, [open, messages.length, generated.isPending]);

  return (
    <div className="lina-dock">
      {open ? (
        <div className="lina-dialog panel" role="dialog" aria-label="Conversa com a Lina">
          <div className="flex items-center gap-3 border-b border-border p-4">
            <img src={linaImage} alt="" width={36} height={36} className="lina-avatar" />
            <div>
              <p className="text-sm font-medium">Lina</p>
              <p className="text-[10px] text-primary">Guia educativa · PizoN T-Scan</p>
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
          <div className="lina-messages" aria-live="polite">
            <p className="lina-message">
              Olá, eu sou a Lina! 👋 Escreva sua dúvida ou escolha uma das perguntas abaixo e eu
              explico em linguagem simples.
            </p>
            <p className="lina-message">{context}</p>
            {messages.map((message) => (
              <p
                key={message.id}
                className={`lina-message ${message.from === "user" ? "from-user" : ""}`}
              >
                {message.text}
              </p>
            ))}
            {generated.isPending ? (
              <p className="lina-message lina-typing">Lina está escrevendo…</p>
            ) : null}
            <div ref={endRef} />
          </div>
          <div className="border-t border-border p-3">
            <p className="eyebrow mb-2">RESPOSTAS RÁPIDAS</p>
            <div className="flex flex-wrap gap-1.5">
              {quickReplies.map((reply) => (
                <Button
                  key={reply.id}
                  variant="outline"
                  size="sm"
                  className="h-7 px-2.5 text-[10px]"
                  onClick={() => {
                    setMessages((current) => [
                      ...current,
                      { id: current.length + 1, from: "user", text: reply.question },
                      {
                        id: current.length + 2,
                        from: "lina",
                        text: `${reply.answer} ${disclaimer}`,
                      },
                    ]);
                  }}
                >
                  {reply.label}
                </Button>
              ))}
            </div>
            <form
              className="mt-3 flex gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                sendQuestion();
              }}
            >
              <Input
                value={draft}
                maxLength={400}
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
                disabled={generated.isPending || draft.trim().length < 2}
              >
                <SendHorizontal />
              </Button>
            </form>
            <p className="mt-3 text-[10px] leading-4 text-muted-foreground">
              Demonstração sem validade cartorial. As respostas digitadas são geradas por IA e podem
              conter erros. Não é aconselhamento jurídico e não substitui advogado ou cartório
              oficial.
            </p>
          </div>
        </div>
      ) : (
        <div className="lina-greeting" aria-hidden="true">
          <div className="lina-balloon">
            <p className="text-sm font-semibold text-foreground">Olá, eu sou a Lina! 👋</p>
            <p className="mt-2 text-[11px] leading-5 text-muted-foreground">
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
