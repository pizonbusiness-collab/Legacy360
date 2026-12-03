import type { ReactElement } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { PageHeading } from "./shell";
import { panelTools } from "./tools";

export function PanelPage(): ReactElement {
  return (
    <main className="page-content dock-clearance" data-lina-tip="panel">
      <PageHeading
        eyebrow="PAINEL DO CARTÓRIO"
        title="Painel do Cartório"
        description="Auditoria, regras e as outras ferramentas técnicas em um só lugar. Escolha uma aba ou um cartão."
      />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {panelTools.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            data-lina-tip={item.tip}
            data-testid={`panel-${item.to.slice(1)}`}
            className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 border border-border bg-card p-5 transition-colors hover:border-primary hover:bg-primary/5"
          >
            <item.icon size={24} strokeWidth={1.6} className="text-primary" />
            <span className="min-w-0">
              <span className="block text-base font-medium">{item.label}</span>
              <span className="mt-1 block text-sm leading-6 text-muted-foreground">
                {item.text}
              </span>
            </span>
            <ArrowRight size={18} className="text-primary" />
          </Link>
        ))}
      </div>
    </main>
  );
}
