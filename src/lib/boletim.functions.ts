import { createServerFn } from "@tanstack/react-start";
import { readEdition } from "./boletim.server";

// Public by design: returns only the news edition, never anything about the caller.
export const getEdition = createServerFn({ method: "GET" }).handler(() => readEdition());
