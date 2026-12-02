<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Linting

The `lint` script runs ESLint, then Oxlint with the strict rule set in
`tools/oxlint/strict.ts`, which `oxlint.config.ts` loads. Run it after
changing code and fix each finding in the code: do not disable a rule, add an
ignore, or add a cast to make it pass. The set is stricter than a usual React
setup: no `as` casts, `any` or `console`; named imports, not `import * as`;
return types on exports; braces on every `if`; explicit conditions
(`value !== null`, not `value`). Some rules read types, so fix type errors
first. `oxlint.config.ts` turns off the rules the starter files and
`src/components/ui/` break as shipped: add nothing to those lists. Oxlint
skips the files Lovable Cloud and Lovable Auth generate under
`src/integrations/`. Both tools skip the Lovable Emails files
(`src/routes/lovable/email/`, `src/routes/email/unsubscribe.ts`,
`src/lib/email-templates/`), companion apps (`expo/`, `mobile/`, `desktop/`),
`.lovable/` and agent tooling folders. The script reports ESLint errors only;
formatting is a warning, which `bunx eslint .` shows and `bunx eslint --fix .`
applies. Oxlint runs only after ESLint passes. When Lovable reports a `lint`
build error, that is this script failing after your last edit. The rules
belong to this project, so change one only when the user asks for a different
standard. Only Oxlint loads `tools/oxlint/`, `@cloudflare/oxlint-config`,
`@oxlint/plugins` and `oxlint-tsgolint`, so keep them even when a tool reports
them unused.

## Application structure

- Keep the four simulator modules in leaf routes with a shared root provider, so case and audit state survive client navigation.
- Evaluate jurisdiction decisions with the pure data-driven legal engine, so newly added rules work without country-specific branches.
- The prototype is session-only and uses browser Web Crypto with chained audit hashes; never claim persistence, legal authentication, or actual financial execution.
- Generate Lina's answers only in `src/lib/lina.server.ts` through the Lovable AI Gateway SDK, sending the screen summary built in `lina.tsx`; `finishLinaAnswer` in `src/lib/lina.ts` appends the fixed AI reminder in code unless the model marks the reply as casual, so the reminder never depends on the model writing it.
- Generate AI Gateway model types with `bunx ai-gateway generate --model <slugs> --output src/integrations/lovable/ai-gateway`: that folder is lint-exempt.
- Installability is manifest-only; add no service worker unless the user asks for offline use, because cached shells break previews.
- Installation icons use immutable CDN asset pointers in the manifest and Apple head link; keep the favicon in public, so logo changes avoid stale installation-image URLs.
- Derive clickable lineage profiles from the active family case and generation; mark ancestors beyond the known chain as unavailable to avoid inventing relationships or personal inheritance shares.
- Profiles and access control are a session-only simulation: every permission check goes through the pure helpers in `src/lib/access.ts` (role → permission grants), never inline role comparisons in components, so a new role or permission is one data change. Never present it as real authentication or real Gov.br.
- Ledger entries use the active profile (`actorLabel`) as actor and mask third-party documents, because non-notary profiles see only their own audit rows.
- Living-holder planning rules live in `src/lib/estate.ts`; plans are kept per profile in the root provider.
- Lina's letter-by-letter timer lives in the dock, so closing the dialog does not restart a reply.
- Balcão Express services, document templates and their legal force (Gov.br signature vs notarial) are data in `src/lib/express.ts`; issued seals live in the root provider and every issue goes through `issueExpress`, so each one gets an audit entry and a new service is one data change.
- The simulated gov.br login is per-profile state in the root provider (`startGov`), opened only by the shared `GovButton`, so badge and audit entry never diverge.
- Lina keeps her existing Gateway model and gets real-time data from the Responses `web_search` tool plus a server-side exchange-rate lookup gated by `needsLiveRates` in `src/lib/lina.ts`; a failed lookup yields an "unavailable" note, never a thrown error or an estimated rate.
- Google sign-in (Lovable Cloud, via `lovable.auth.signInWithOAuth`) is the only real account: the single `onAuthStateChange` listener in the root provider maps it to a simulated profile built by `googleProfile` in `src/lib/access.ts`, so permissions still go through the same helpers; no app tables store user data, and cases, documents and gov.br stay simulated.

- Custom-profile rules live in `draftReady`/`customProfile` (`src/lib/access.ts`); photos stay in session state, no storage bucket.
- Portal do Cartório shows only live web-search results (`src/lib/portal.server.ts`); never hard-code news or law changes.
- Simulated fees and waiver rules live in `src/lib/billing.ts`; state goes through the root provider and the shared `Checkout`, so every charge or waiver is audited. Never add a real payment provider.
- Balcão Express receipts are built by the pure `receiptHtml` in `src/lib/receipt.ts` from data stored on the issued record, and downloaded only through the provider's `downloadReceipt`, so the first download per document is audited once and never charges again.
