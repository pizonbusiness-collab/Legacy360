import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { searchPortal } from "./portal.server";

const portalSearchSchema = z.object({ query: z.string().trim().min(3).max(300) });

export const askPortal = createServerFn({ method: "POST" })
  .validator((input) => portalSearchSchema.parse(input))
  .handler(({ data }) => searchPortal(data.query));
