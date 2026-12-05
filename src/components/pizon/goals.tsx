import type { ReactElement } from "react";
import { useLocation, useNavigate } from "@tanstack/react-router";
import { ArrowRight, HandCoins, UserRound } from "lucide-react";
import { goalProfile } from "@/lib/access";
import type { Goal } from "@/lib/access";
import { usePizon } from "./store";

export const goals = [
  {
    id: "investor",
    to: "/planejamento",
    icon: HandCoins,
    title: "Sou Investidor",
    text: "Escolher quem vai receber",
    long: "Quero definir para quem deixar meus investimentos",
    view: "VISÃO DO INVESTIDOR",
    viewText: "Quem cadastra e altera os herdeiros.",
    tip: "planning",
  },
  {
    id: "heir",
    to: "/jornada",
    icon: UserRound,
    title: "Sou Herdeiro",
    text: "Ver quem me deixou herança",
    long: "Recebi um aviso ou quero saber quem deixou herança para mim",
    view: "VISÃO DO HERDEIRO / BENEFICIÁRIO",
    viewText: "Quem recebe a notícia e resgata.",
    tip: "journey",
  },
] as const;

// One click: switches to the right demo profile when needed, then opens that side's page.
export function useGoal(): (goal: Goal) => void {
  const { profile, selected, switchProfile } = usePizon();
  const navigate = useNavigate();
  return (goal: Goal): void => {
    const next = goalProfile(goal, profile, selected);
    if (next !== null) {
      switchProfile(next);
    }
    const target = goals.find((item) => item.id === goal);
    if (target !== undefined) {
      void navigate({ to: target.to });
    }
  };
}

export function GoalNav(): ReactElement {
  const location = useLocation();
  const go = useGoal();
  return (
    <>
      {goals.map((item) => (
        <button
          key={item.id}
          type="button"
          data-lina-tip={item.tip}
          aria-current={location.pathname === item.to ? "page" : undefined}
          className={`nav-item goal w-full text-left ${location.pathname === item.to ? "active" : ""}`}
          onClick={() => {
            go(item.id);
          }}
        >
          <item.icon size={19} strokeWidth={1.6} />
          <span className="min-w-0">
            <span className="block font-medium">{item.title}</span>
            <span className="goal-hint">{item.text}</span>
          </span>
        </button>
      ))}
    </>
  );
}

export function GoalCards(): ReactElement {
  const go = useGoal();
  return (
    <section className="mb-4 sm:mb-6" aria-label="Escolha: investidor ou herdeiro">
      <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
        {goals.map((item) => (
          <button
            key={item.id}
            type="button"
            data-lina-tip={item.tip}
            data-testid={`goal-${item.id}`}
            className="goal-choice grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 border border-primary/50 bg-primary/5 p-4 text-left transition-colors hover:border-primary hover:bg-primary/10 sm:flex sm:min-h-56 sm:flex-col sm:items-start sm:p-6 md:p-8"
            onClick={() => {
              go(item.id);
            }}
          >
            <item.icon strokeWidth={1.4} className="size-8 shrink-0 text-primary sm:size-10" />
            <span className="min-w-0">
              <span className="block text-lg font-semibold uppercase tracking-wide sm:text-2xl">
                {item.title}
              </span>
              <span className="mt-1 block text-sm leading-5 text-muted-foreground sm:mt-2 sm:text-base sm:leading-7">
                {item.long}
              </span>
            </span>
            <span className="inline-flex shrink-0 items-center gap-2 text-sm text-primary sm:mt-auto">
              <span className="sr-only sm:not-sr-only">Abrir</span> <ArrowRight size={18} />
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
