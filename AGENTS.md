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

## BuildBid architecture

- All app data lives in React context (src/lib/store.tsx); no backend until the user asks — user constraint.
- Access rules (ID/code generation, activation, client login) are pure functions in src/lib/clients.ts with tests in src/test/clients.test.ts — keeps rules testable and portable to a backend later.
- Construction rules (progress, projected handover = plan + latest finished phase slip + approved change-order days, budget = base + finish add-ons + approved COs, release-for-bid gate) live in src/lib/construction.ts, tested in src/test/construction.test.ts.
- Builder and Client share the same construction components (src/components/construction) switched by a `mode` prop — one source of truth for both portals.
- Auction business rules live in src/lib/auction.ts with unit tests; React context keeps auctions local to a demo session, never suitable for real-money multi-user bidding.
- Sealed tender amounts remain hidden until closure, reserve gates acceptance, and accepting a bid reserves the matching project; this keeps bidder privacy and project status aligned.
- App property media uses asset JSON pointers, avoiding large media binaries in source control.
