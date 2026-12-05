import type { ReactElement } from "react";

import logoBrand from "@/assets/logo-legacy360-transparent.png.asset.json";
import { cn } from "@/lib/utils";

// Discreet copy of the official logo, used as a seal beside the brand name.
export function BrandMark({ className }: { className?: string }): ReactElement {
  return (
    <img
      src={logoBrand.url}
      alt=""
      loading="lazy"
      decoding="async"
      className={cn("brand-dimmed h-9 w-auto shrink-0 object-contain", className)}
    />
  );
}
