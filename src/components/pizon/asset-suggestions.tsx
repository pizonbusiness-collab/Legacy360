import type { ReactElement } from "react";
import { Building2, Car, ChartNoAxesCombined, Gem, House, Lightbulb, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";

const suggestions = [
  { name: "Imóvel / Matrícula", icon: House },
  { name: "Cotas de Empresa / Participação", icon: Building2 },
  { name: "Investimentos / Fundos Financeiros", icon: ChartNoAxesCombined },
  { name: "Bens Digitais / Criptoativos", icon: Wallet },
  { name: "Veículo / Outro Bem", icon: Car },
  { name: "Propriedade Intelectual / Marcas", icon: Lightbulb },
  { name: "Obras de Arte / Joias", icon: Gem },
];

export function AssetSuggestions({ onSelect }: { onSelect: (name: string) => void }): ReactElement {
  return (
    <div
      className="grid min-w-0 grid-cols-6 items-stretch gap-2.5 sm:col-span-3"
      role="group"
      aria-label="Sugestões de ativos fictícios"
    >
      {suggestions.map(({ name, icon: Icon }, index) => (
        <Button
          key={name}
          type="button"
          variant="outline"
          size="sm"
          className={`h-full min-h-20 min-w-0 flex-col gap-2 whitespace-normal rounded-md border-border bg-secondary/30 px-2 py-3 text-center text-xs leading-relaxed hover:border-primary/60 hover:bg-primary/10 sm:min-h-16 sm:flex-row sm:px-3 sm:text-left sm:text-sm ${index < 3 ? "col-span-2" : "col-span-3"}`}
          onClick={() => {
            onSelect(name);
          }}
        >
          <Icon className="shrink-0 text-primary" />
          <span className="min-w-0 break-words">{name}</span>
        </Button>
      ))}
    </div>
  );
}