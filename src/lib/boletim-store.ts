import { supabase } from "@/integrations/supabase/client";
import { editionFrom } from "./boletim";
import type { Edition } from "./boletim";

// Public read of the latest stored edition; any failure falls back to the curated reserve.
export async function loadEdition(): Promise<Edition> {
  const { data, error } = await supabase
    .from("boletim_edicoes")
    .select("synced_at, items, feeds_ok, feeds_total")
    .maybeSingle();
  return editionFrom(error === null ? data : null);
}
