import { createClient } from "@supabase/supabase-js";
import { bearerToken } from "./session";

// Who is calling a raw server route: the user id of a valid session token, or null.
// Server functions use `requireSupabaseAuth` instead; this is the same check for `/api` routes.
export async function sessionUser(request: Request): Promise<string | null> {
  const token = bearerToken(request.headers.get("authorization"));
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (token === null || url === undefined || key === undefined) {
    return null;
  }
  const client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      // Publishable keys are opaque, not JWTs: send them as `apikey` only.
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (headers.get("Authorization") === `Bearer ${key}`) {
          headers.delete("Authorization");
        }
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
  // A forged or expired token can make the check throw: that is a refusal, not a failure.
  try {
    const { data, error } = await client.auth.getClaims(token);
    if (error !== null || data === null) {
      return null;
    }
    const { sub } = data.claims;
    return sub === "" ? null : sub;
  } catch {
    return null;
  }
}
