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
    long: "Quero escolher quem vai receber o que é meu.",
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
    long: "Quero saber quem me deixou herança e o que fazer.",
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
    <section className="mb-6" aria-labelledby="goal-title">
      <h2 id="goal-title" className="mb-3 text-base font-medium">
        O que você quer fazer?
      </h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {goals.map((item) => (
          <button
            key={item.id}
            type="button"
            data-lina-tip={item.tip}
            data-testid={`goal-${item.id}`}
            className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 border border-primary/50 bg-primary/5 p-5 text-left transition-colors hover:border-primary hover:bg-primary/10"
            onClick={() => {
              go(item.id);
            }}
          >
            <item.icon size={28} className="text-primary" />
            <span className="min-w-0">
              <span className="block text-lg font-medium">{item.title}</span>
              <span className="mt-1 block text-sm leading-6 text-muted-foreground">
                {item.long}
              </span>
            </span>
            <ArrowRight size={20} className="text-primary" />
          </button>
        ))}
      </div>
    </section>
  );
}
