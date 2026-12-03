import type { ReactElement } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, LayoutGrid } from "lucide-react";
import { GoalCards } from "./goals";
import { PANEL } from "./tools";

export function HomePage(): ReactElement {
  return (
    <main className="page-content dock-clearance">
      <h1 className="text-2xl font-semibold md:text-[28px]">PizoN T-Scan</h1>
      <p className="mb-6 mt-2 text-sm leading-6 text-muted-foreground">
        O que você quer fazer? Escolha uma opção e chegue lá em 1 clique.
      </p>
      <GoalCards />
      <Link
        to={PANEL.to}
        data-lina-tip={PANEL.tip}
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary"
      >
        <LayoutGrid size={16} />
        Sou do cartório: abrir o Painel do Cartório
        <ArrowRight size={14} />
      </Link>
    </main>
  );
}
