import type { ReactElement } from "react";
import { Link, useLocation } from "@tanstack/react-router";
import { panelTools } from "./tools";

// The same strip on every tool page, so moving between tools never needs the side menu.
export function PanelTabs(): ReactElement {
  const location = useLocation();
  return (
    <nav aria-label="Ferramentas do Painel do Cartório" className="panel-tabs">
      {panelTools.map((item) => (
        <Link
          key={item.to}
          to={item.to}
          data-lina-tip={item.tip}
          aria-current={location.pathname === item.to ? "page" : undefined}
          className={`panel-tab ${location.pathname === item.to ? "active" : ""}`}
        >
          <item.icon size={15} strokeWidth={1.6} className="shrink-0" />
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
