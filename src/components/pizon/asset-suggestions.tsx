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
      className="flex min-w-0 flex-wrap gap-2 sm:col-span-3"
      role="group"
      aria-label="Sugestões de ativos fictícios"
    >
      {suggestions.map(({ name, icon: Icon }) => (
        <Button
          key={name}
          type="button"
          variant="outline"
          size="sm"
          className="h-auto min-h-9 max-w-full whitespace-normal py-2 text-left"
          onClick={() => {
            onSelect(name);
          }}
        >
          <Icon className="shrink-0 text-primary" />
          {name}
        </Button>
      ))}
    </div>
  );
}