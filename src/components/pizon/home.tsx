import type { ReactElement } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, LayoutGrid } from "lucide-react";
import { GoalCards } from "./goals";
import { PANEL } from "./tools";

export function HomePage(): ReactElement {
  return (
    <main className="page-content dock-clearance home-page">
      <h1 className="text-[31.2px] leading-tight font-semibold text-gold md:text-[36.4px]">O que você quer fazer?</h1>
      <p className="mb-4 mt-1 text-sm sm:mb-6 sm:mt-2 leading-6 text-muted-foreground">
        Escolha uma opção. Em 1 clique você chega lá.
      </p>
      <GoalCards />
      <Link
        to={PANEL.to}
        data-lina-tip={PANEL.tip}
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary"
      >
        <LayoutGrid size={16} />
        Sou do cartório: abrir o {PANEL.label}
        <ArrowRight size={14} />
      </Link>
    </main>
  );
}
