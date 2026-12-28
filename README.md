# Enhanced refresh

A Microsoft Fabric App that runs [enhanced refreshes](https://learn.microsoft.com/en-us/power-bi/connect-data/asynchronous-refresh) of Power BI semantic models, with autofilling the parameters.

> **Be aware** that the deployed app calls Power BI as **the app's owner**, not as the person using it. Anyone who can open the app can refresh any model the owner can.

## Configure

No file needs editing before you deploy. You need:

- [Node.js](https://nodejs.org) 22.13 or later.
- A Fabric workspace on a capacity, where you can create items.
- **Fabric Apps (preview)** enabled.
- Semantic models on Premium, Premium Per User or Embedded capacity, with permission to refresh them.

Then install and sign in:

```sh
npm ci
npx rayfin login
```

## Deploy

```sh
npx rayfin up --workspace "<workspace name>" --item-name "Enhanced refresh"
```

The command prints the app's address when it finishes. To update the app later, run `npx rayfin up`.

To let others use it, share the app item in Fabric. Read the warning at the top first.

Deploying adds your app's address to `rayfin/rayfin.yml`. Run `git restore rayfin/rayfin.yml` before committing to keep it private.

## Use

1. Open the app and sign in.
2. Pick a **workspace**, then a **semantic model**.
3. Choose the settings. The defaults are a safe starting point.
4. To refresh only part of the model, add tables, and optionally partitions. Leave the list empty to refresh everything.
5. Press **Review refresh**, check the request, then press **Start refresh**.
6. Follow it under **Run history**, where you can see details or cancel it.

| Setting | Meaning |
| --- | --- |
| Type | What processing runs, for example `full` or `calculate`. |
| Commit mode | `transactional` keeps the old data on failure. `partialBatch` can leave the model partly loaded. |
| Max parallelism | How many objects are processed at once. |
| Retry count | Attempts after a failure. |
| Timeout per attempt | `hh:mm:ss`, at most 24 hours including retries. |
| Apply refresh policy | Whether incremental refresh rules apply. Off for `partialBatch`. |
| Effective date | The date the refresh policy treats as today. |

The gear icon changes the colour theme.

## Run locally

Install [Azure Functions Core Tools](https://learn.microsoft.com/en-us/azure/azure-functions/functions-run-local), then:

```sh
npm run dev -- --workspace "<workspace name>"
```

The first run asks before creating the app's backend in that workspace. Open the address it prints.

## Troubleshooting

| Problem | Fix |
| --- | --- |
| Sign-in has expired | Run `npx rayfin login` again. |
| 401 or 403 when listing workspaces | Check that the app owner has access to Power BI and the workspace. |
| "Another refresh" or 400 on start | A model runs one refresh at a time. Wait, or cancel the running one. |
| Table list unavailable | Type the table names by hand. |

## How it works

```
Browser (React)  →  server-side functions  →  Power BI REST API
```

- The page in `packages/frontend` signs you in and collects the settings.
- The functions in `packages/functions` check the input and call Power BI.
- The token stays on the server. The browser never sees it.
- Refreshes run in Power BI, so closing the page does not stop them.
- The app has no database. Run history comes from Power BI.

![alt text](image.png)

## License

MIT, see [LICENSE](LICENSE). Built from a Microsoft Rayfin template.
