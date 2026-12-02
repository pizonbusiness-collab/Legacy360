import { editionFrom } from "./boletim";
import type { Edition } from "./boletim";
import { getEdition } from "./boletim.functions";

// The latest stored edition, read on the server; any failure falls back to the curated reserve.
export async function loadEdition(): Promise<Edition> {
  try {
    return await getEdition();
  } catch {
    return editionFrom(null);
  }
}
