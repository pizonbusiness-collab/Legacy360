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
- Cases, billing, seals and audit are session-only (Web Crypto, chained hashes); never claim persistence, legal authentication or financial execution.
- Generate Lina's answers only in `src/lib/lina.server.ts` through the Lovable AI Gateway SDK, sending the screen summary built in `lina.tsx`; `finishLinaAnswer` in `src/lib/lina.ts` appends the fixed AI reminder in code unless the model marks the reply as casual, so the reminder never depends on the model writing it.
- Generate AI Gateway model types with `bunx ai-gateway generate --model <slugs> --output src/integrations/lovable/ai-gateway`: that folder is lint-exempt.
- Installable by manifest only; no service worker unless asked (cached shells break previews).
- App icons are CDN asset pointers; the favicon stays in public.
- Derive lineage profiles from the active case; mark ancestors beyond the known chain as unavailable, never inventing relationships or shares.
- Profiles and access control are a session-only simulation: every permission check goes through the pure helpers in `src/lib/access.ts` (role → permission grants), never inline role comparisons in components, so a new role or permission is one data change. Never present it as real authentication or real Gov.br.
- Ledger entries use the active profile (`actorLabel`) as actor and mask third-party documents, because non-notary profiles see only their own audit rows.
- Living-holder planning rules: `src/lib/estate.ts`; plans are per profile in the provider.
- Lina's typing timer lives in the dock, so closing the dialog keeps the reply.
- Balcão Express services, document templates and their legal force (Gov.br signature vs notarial) are data in `src/lib/express.ts`; issued seals live in the root provider and every issue goes through `issueExpress`, so each one gets an audit entry and a new service is one data change.
- The simulated gov.br login is per-profile state in the root provider (`startGov`), opened only by the shared `GovButton`, so badge and audit entry never diverge.
- Lina keeps her existing Gateway model and gets real-time data from the Responses `web_search` tool plus a server-side exchange-rate lookup gated by `needsLiveRates` in `src/lib/lina.ts`; a failed lookup yields an "unavailable" note, never a thrown error or an estimated rate.
- Google sign-in (Lovable Cloud, `lovable.auth.signInWithOAuth`) is the only real account: the single `onAuthStateChange` listener in the root provider maps it to a simulated profile via `googleProfile` (`src/lib/access.ts`).
- Only Google accounts persist data (Lina chat, Portal searches, uploads): `src/lib/history.ts`.
- Lina hover tips: `src/lib/lina-tips.ts` + `data-lina-tip`.

- Custom-profile rules: `draftReady`/`customProfile` (`src/lib/access.ts`); photos stay in session state.
- Portal search shows only live web-search results (`src/lib/portal.server.ts`). The Boletim is the one exception: hourly RSS via the managed schedule → `/api/public/jobs/boletim` → one row with no public table access, read only through the `getEdition` server function; feeds, relevance and the source-verified curated reserve are data in `src/lib/boletim.ts`. Never add an unverified reserve item.
- Simulated fees and waiver rules live in `src/lib/billing.ts`; state goes through the root provider and the shared `Checkout`, so every charge or waiver is audited. Never add a real payment provider.
- Receipts share `ReceiptDocument`/`receiptHtml`; freeze data at issue; provider `downloadReceipt` audits once.
- Demo case cards call `openDemoCase` (switches to `demoHeir` when blocked, audited); typed searches keep the LGPD block.
- Dossier lifecycle (states, transitions, guards, 2-of-3 trusted rule, event channels, jury scenarios) is data in `src/lib/lifecycle.ts`; Validation derives eligibility from `dossierState`/`canTransition`, and the Estados page runs the same `scenarios` the vitest suite asserts, so the on-screen PASS is never hardcoded.
- Holder plan versions come from `versionKind`/`amendPlan` (`src/lib/estate.ts`) and are recorded only in provider `savePlan`, so every timeline entry carries a real audit hash; a case shows a holder only via `caseHolder`.
- The Gazeta cards (`BoletimSection`) and the slow headline ticker render once in the shell, above the legal footer, so every page ends with them; never mount the section inside a page.
- Document types, historic cross-keys and the `CHAVE:` tag/audit wording are data in `src/lib/documents.ts`; `runScan` resolves every search through `findKey`/`canTrackKey`, so a new document type or key is one data change and LGPD still applies.
