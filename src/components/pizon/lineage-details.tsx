import type { ReactElement } from "react";
import { UserRound } from "lucide-react";
import type { FamilyCase } from "@/lib/pizon";
import { money } from "@/lib/pizon";

interface LineageDetailsProps {
  person: FamilyCase;
  generation: number;
}

export function LineageDetails({ person, generation }: LineageDetailsProps): ReactElement {
  const names = [person.name, person.parent, person.grandparent, person.ancestor];
  const roles = [
    "Requerente",
    "Ascendente · 1ª geração",
    "Ascendente · 2ª geração",
    "Titular de origem · 3ª geração",
  ];
  const relationships = ["Filho(a) de", "Neto(a) de", "Bisneto(a) de"];

  return (
    <div
      id="lineage-person-details"
      role="region"
      aria-label="Informações da pessoa selecionada"
      className="mb-5 border-b border-border pb-5"
      aria-live="polite"
    >
      <div className="mb-4 flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded border border-border bg-accent text-primary">
          <UserRound size={18} />
        </span>
        <div className="min-w-0">
          <p className="mb-1 text-[10px] text-primary">{roles[generation]}</p>
          <h3 className="break-words text-base font-medium">{names[generation]}</h3>
        </div>
      </div>
      <dl className="space-y-3 text-xs">
        {relationships.map((relationship, index) => (
          <div key={relationship} className="flex flex-wrap justify-between gap-x-3 gap-y-1">
            <dt className="text-muted-foreground">{relationship}</dt>
            <dd className="break-words">
              {names[generation + index + 1] ?? "Não informado no caso"}
            </dd>
          </div>
        ))}
        {generation === 0 && (
          <>
            <div className="flex flex-wrap justify-between gap-2">
              <dt className="text-muted-foreground">Documento fictício</dt>
              <dd className="font-mono">{person.document}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-muted-foreground">Idade</dt>
              <dd>{person.age} anos</dd>
            </div>
          </>
        )}
        {generation === 3 && (
          <div className="flex flex-wrap justify-between gap-2">
            <dt className="text-muted-foreground">Falecimento</dt>
            <dd>{person.death}</dd>
          </div>
        )}
        <div className="flex flex-wrap justify-between gap-2">
          <dt className="text-muted-foreground">Herdeiro(a) do caso</dt>
          <dd>{person.name}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Herança identificada no caso</dt>
          <dd className="mt-1 break-words">{person.asset}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Valor estimado da herança · simulado</dt>
          <dd className="mt-1 font-mono text-lg text-primary">
            {money(person.value, person.currency)}
          </dd>
        </div>
      </dl>
      <p className="mt-3 text-[10px] leading-5 text-muted-foreground">
        Dados fictícios, sem validade cartorial. O valor é do patrimônio do caso, não uma cota
        individual garantida.
      </p>
    </div>
  );
}
