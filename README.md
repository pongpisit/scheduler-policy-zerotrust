# Zero Trust Policy Scheduler

A Cloudflare Worker that schedules when Cloudflare Gateway rules are enabled and, optionally, when Access applications are closed to new authorization decisions. The dashboard lets an operator search policies, configure weekly schedules, and see the latest cron result. The Worker checks schedules once per minute. **Preview mode is the default:** it reports proposed changes without writing to Gateway or Access.

## Deploy to your Cloudflare account

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https%3A%2F%2Fgithub.com%2Fpongpisit%2Fscheduler-policy-zerotrust)

1. Create a read-only runtime API token using the permissions below. Find your Cloudflare account ID and generate a separate dashboard password with `openssl rand -hex 32`.
2. Click **Deploy to Cloudflare**, connect GitHub, and select your Cloudflare account. Let setup create the `SCHEDULE_KV` namespace. Enter `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`, and `OPERATOR_TOKEN` when prompted.
3. Set `CUSTOMER_NAME` to your organization name (optional), and leave `APPLY_CHANGES` set to `false`. The customer name appears in the dashboard title after sign-in. If a value was skipped, set it under **Workers & Pages → your Worker → Settings → Variables and Secrets**. Keep plain-text variables in your fork's `wrangler.jsonc` as well so future builds preserve them. Never commit secret values.
4. Open the Worker URL and sign in with `OPERATOR_TOKEN`. Schedule a test rule and check the latest cron result before enabling live policy changes. Optional Access scheduling is configured separately with `ACCESS_DENY_POLICY_ID`.

Cloudflare's [deploy button](https://developers.cloudflare.com/workers/platform/deploy-buttons/) creates the project and provisions KV; it does not create your Zero Trust token, rules, or optional Access policy.

## Cloudflare services required

| Service | What it does |
| --- | --- |
| [Cloudflare Workers](https://developers.cloudflare.com/workers/) | Hosts the dashboard and API. A [Cron Trigger](https://developers.cloudflare.com/workers/configuration/cron-triggers/) runs the scheduler. |
| [Workers KV](https://developers.cloudflare.com/kv/) | One namespace, bound as `SCHEDULE_KV`, stores schedules, the UTC offset, and the latest run summary. The Worker accesses KV through its binding, not through a REST API token. |
| [Cloudflare Zero Trust Gateway](https://developers.cloudflare.com/cloudflare-one/traffic-policies/) | Provides the rules being scheduled. Configure Gateway and create the rules before adding schedules. Rules with a native schedule or expiration and read-only rules are not managed by this Worker. |
| [Cloudflare Access](https://developers.cloudflare.com/cloudflare-one/access-controls/) (optional) | Schedules eligible self-hosted or SaaS applications using a dedicated reusable **Block** policy. Access can also independently protect the scheduler's dashboard hostname. |
| Workers Logs (recommended) | Shows cron outcomes and per-policy failures. Enabled in the example configuration; traces are sampled. |

No D1, R2, or Durable Objects are required. A custom domain is optional.

## Credentials and API token permissions

Create a **custom API token scoped to the target account only**. Do not use a Global API Key. Deployment and runtime credentials are separate:

| Credential | Permission | When needed |
| --- | --- | --- |
| Worker secret `CLOUDFLARE_API_TOKEN` | Account → **Zero Trust → Read** | Enough for Gateway inventory and preview runs. |
| Worker secret `CLOUDFLARE_API_TOKEN` | Account → **Zero Trust → Edit** (called `Zero Trust Write` in the API reference) | Required to enable or disable Gateway rules in apply mode. Use in place of Read. |
| Worker secret `CLOUDFLARE_API_TOKEN` | Account → **Access: Apps and Policies → Read** for preview, or **Edit** (`Access: Apps and Policies Write`) for apply | Add when scheduling Access. The Worker reads the reusable policy and app bindings and updates the app in apply mode. No permission to create reusable policies is needed by the Worker itself. |
| Wrangler login or separate CI deploy token | Account → **Workers Scripts → Edit** and **Workers KV Storage → Edit** for namespace provisioning | Deploys the Worker, sets secrets, and provisions KV. Cloudflare's **Edit Cloudflare Workers** token template is a starting point. For a custom domain/route, also grant the relevant zone-scoped Workers Routes permission as needed. Never store the deploy token as a Worker secret. |
| Worker secret `OPERATOR_TOKEN` | Not a Cloudflare API token | Generate a separate strong random secret (for example `openssl rand -hex 32`). The browser keeps it in memory only. All `/api/*` requests require `Authorization: Bearer <operator-token>`. |

Also set `CLOUDFLARE_ACCOUNT_ID` to the Zero Trust account's 32-character ID. For Access scheduling, set `ACCESS_DENY_POLICY_ID` to the UUID of a dedicated reusable **Block** policy containing only **Include → Everyone** and no Require or Exclude rules. Leave that secret unset for Gateway-only use. Create the Access policy separately in the Zero Trust dashboard, and do not attach or reuse it manually on apps outside this scheduler.

References: [Gateway list](https://developers.cloudflare.com/api/resources/zero_trust/subresources/gateway/subresources/rules/methods/list/), [Gateway update](https://developers.cloudflare.com/api/resources/zero_trust/subresources/gateway/subresources/rules/methods/update/), [Access policies](https://developers.cloudflare.com/api/resources/zero_trust/subresources/access/subresources/policies/methods/get/), [Access application update](https://developers.cloudflare.com/api/resources/zero_trust/subresources/access/subresources/applications/methods/update/), [API token templates](https://developers.cloudflare.com/fundamentals/api/reference/template/).

## Run locally

Use Node.js 24 or later. Wrangler simulates the `SCHEDULE_KV` binding locally. A real token in `.dev.vars` will read the real Zero Trust account even when KV is local, so use a test account and a read-only token.

```sh
npm ci
cp .dev.vars.example .dev.vars
# Fill in .dev.vars with your test-account credentials.
npm run dev -- --test-scheduled
# Optional: trigger a local cron evaluation while Wrangler is running.
curl -fsS http://localhost:8787/__scheduled
```

Open the URL printed by Wrangler and enter `OPERATOR_TOKEN`. `GET /healthz` is public and reports only Worker reachability, not KV or policy health.

## Manual deployment (alternative to the button)

```sh
npx wrangler login
npx wrangler kv namespace create scheduler-policy-schedules
cp wrangler.jsonc wrangler.local.jsonc
# Add the printed namespace ID as `id` on the SCHEDULE_KV entry.
# Set CUSTOMER_NAME if desired and keep APPLY_CHANGES set to "false".
bash deploy.sh wrangler.local.jsonc
npx wrangler secret put CLOUDFLARE_ACCOUNT_ID --config wrangler.local.jsonc
npx wrangler secret put CLOUDFLARE_API_TOKEN --config wrangler.local.jsonc
npx wrangler secret put OPERATOR_TOKEN --config wrangler.local.jsonc
# Only for Access scheduling:
npx wrangler secret put ACCESS_DENY_POLICY_ID --config wrangler.local.jsonc
```

Open the deployed dashboard, add a schedule for a test rule, and verify the proposed change in the latest cron result and Workers Logs. After approving the result, grant the runtime token Edit permissions for the features you use, set `APPLY_CHANGES` to `"true"` in the local deployment config, and redeploy. Keep **Workers and the dashboard hostname behind Access** where possible; protect all reachable hostnames, including any `workers.dev` and preview URLs. The operator token is still required.

## Schedule behavior and operational limits

- **Working hours:** Monday–Friday, 09:00 inclusive to 17:00 exclusive. **Weekends:** Saturday and Sunday. **Custom:** choose weekdays and optionally set inclusive start/end dates. Overnight windows count toward the date and weekday on which they start.
- Times use one fixed UTC offset (default `UTC+07:00`); daylight saving does not shift schedules automatically. Outside the window, the Worker disables the Gateway rule or attaches the Access Block policy. Inside the window, it enables the rule or detaches only that dedicated Access policy. It does not grant Access independently of existing policies or revoke active sessions.
- **Removing a schedule or returning to preview mode does not restore a policy's original state.** Check the current rule state or Access Block attachment in the dashboard and restore it manually if needed. Disabling a Gateway security rule can remove a protection; never schedule critical baseline controls without reviewing the effect.
- For Access, use apps with existing reusable Allow/Block policies; inline, Bypass, Service Auth, or unsupported app configurations are not eligible. Test enforcement on a noncritical app before relying on it. The dashboard reports whether the dedicated scheduler policy is attached, not whether every user can reach the app.
- KV is eventually consistent: saves and run summaries can take time to propagate. Cron is not a hard real-time or fail-closed enforcement boundary. The scheduler uses read-before-update but Cloudflare API updates can still race with dashboard/Terraform changes. Do not manage the same settings with competing automation. Use native Gateway scheduling where it fits.
- Upgrading from the bundled version: reuse your existing namespace and account ID to read legacy schedules and the timezone. Back up KV first, carry over the old reusable Block policy ID as a secret if Access was in use, and review existing bindings. Removed schedules leave per-policy tombstones so legacy values do not reappear.

## Checks

```sh
npm run types
npm run typecheck
npm test
npm run deploy -- --dry-run --outdir dist
```

The tests use the Workers runtime and synthetic Cloudflare API responses. They do not modify a Cloudflare account. GitHub Actions runs the same checks without deployment credentials.
