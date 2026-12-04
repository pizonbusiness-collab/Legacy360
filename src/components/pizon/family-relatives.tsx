import type { ReactElement } from "react";
import { Button } from "@/components/ui/button";
import { relativesForPlan } from "@/lib/families";

interface FamilyRelativesProps {
  holderId: string;
  caseId: string;
  editable: boolean;
  onSelect: (name: string) => void;
}

export function FamilyRelatives(props: FamilyRelativesProps): ReactElement | null {
  const relatives = relativesForPlan(props.holderId, props.caseId);
  if (relatives === null) {
    return null;
  }
  return (
    <div className="mt-4 border-b border-border pb-4">
      <p className="mb-3 text-sm font-medium text-primary">{relatives.label}</p>
      <ul className="grid gap-2 sm:grid-cols-3" aria-label={relatives.label}>
        {relatives.names.map((name) => (
          <li key={name} className="min-w-0">
            {props.editable ? (
              <Button
                type="button"
                variant="outline"
                className="h-auto min-h-10 w-full whitespace-normal px-3 py-2 text-sm"
                onClick={() => {
                  props.onSelect(name);
                }}
              >
                {name}
              </Button>
            ) : (
              <span className="block break-words text-sm leading-6 text-muted-foreground">
                {name}
              </span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}