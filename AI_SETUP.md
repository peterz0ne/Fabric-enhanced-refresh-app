# Setup and deployment: instructions for AI agents

For people, see [README.md](README.md). Code conventions are in [AGENTS.md](AGENTS.md).

## Rules

- Ask which workspace to use. Never pick or create one yourself.
- Tell the user before the first deploy: deployed functions call Power BI as the app owner, so anyone who can open the app can refresh any model the owner can.
- Deploy only when asked. Do not add `--yes` or `--force` without approval.
- Never start a refresh to test the app unless the user names the model and asks.
- Never commit `rayfin/.env`, `rayfin/.deployments.json`, `.env.local`, IDs or app addresses.

## Ask the user

| Value | Required | Used as |
| --- | --- | --- |
| Workspace name | Yes | `--workspace` |
| App item name | No, default `enhanced-refresh` | `--item-name` |
| Tenant ID | Only with several tenants | `--tenant` |

No source file needs editing.

## Prerequisites

1. Node.js 22.13 or later (`node --version`).
2. Fabric Apps (preview) enabled in the tenant settings (a Fabric admin does this).
3. A workspace on a capacity where the user can create items.
4. Azure Functions Core Tools, for local development only.

## Steps

1. `npm ci`
2. `npm run typecheck && npm run build && npm run lint && npm test`
3. `npx rayfin login` (the user completes this in the browser)
4. Preview: `npx rayfin up --workspace "<name>" --dry-run`
5. Deploy: `npx rayfin up --workspace "<name>" --item-name "<item>" --json`
6. Check that `status`, `components.functions` and `components.staticHosting` are `success` (`skipped` means unchanged).
7. Give the user `deployment.hostingUrl`. Ask them to sign in and confirm the workspace list loads.
8. `git diff rayfin/rayfin.yml`: the deploy adds the app address. Do not commit it.

Local development: `npm run dev -- --workspace "<name>"`. It creates a backend in that workspace, so ask first.

## Code map

| File | Purpose |
| --- | --- |
| `packages/functions/src/function_app.ts` | Server-side functions and request validation |
| `packages/functions/src/powerbi.ts` | Power BI REST helper |
| `packages/frontend/src/refresh/` | Pickers, settings form, run history |
| `packages/frontend/src/lib/colorTheme.ts` | Colour themes |
| `rayfin/rayfin.yml` | Fabric service settings |

## Known limits

- The functions use the Fabric token (`AudienceType.Fabric`) to call Power BI. A Power BI audience fails when deployed with `GenericConnectionCustomAudienceRequiresItemIdentity`.
- `packages/functions/src/types.ts` is generated. Do not edit it.
