import { Cloudflare, type Policy } from './cloudflare';
import { DEFAULT_OFFSET, desiredState, isId, isOffset, isRecord, parseSchedule } from './schedule';
import { dashboardCss, dashboardHtml, dashboardJs } from './dashboard';

type RuntimeEnv = Omit<Env, 'APPLY_CHANGES' | 'CUSTOMER_NAME'> & {
  APPLY_CHANGES?: string;
  CUSTOMER_NAME?: string;
  CLOUDFLARE_ACCOUNT_ID?: string;
  CLOUDFLARE_API_TOKEN?: string;
  ACCESS_DENY_POLICY_ID?: string;
  OPERATOR_TOKEN?: string;
};

const headers = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
const json = (data: unknown, status = 200, extra: Record<string, string> = {}) =>
  Response.json(data, { status, headers: { ...headers, ...extra } });
const fail = (error: string, status: number) => json({ error }, status);

function client(env: RuntimeEnv, deadline?: number) {
  const { CLOUDFLARE_ACCOUNT_ID: account, CLOUDFLARE_API_TOKEN: token, ACCESS_DENY_POLICY_ID: deny } = env;
  if (!account || !/^[a-f0-9]{32}$/i.test(account) || !token || deny && !isId(deny)) return null;
  return new Cloudflare(account, token, deny, deadline);
}

async function authorized(request: Request, expected: string) {
  const token = /^Bearer (\S+)$/i.exec(request.headers.get('Authorization') ?? '')?.[1];
  if (!token) return false;
  const encoder = new TextEncoder();
  const digest = (value: string) => crypto.subtle.digest('SHA-256', encoder.encode(value));
  const [actual, secret] = await Promise.all([digest(token), digest(expected)]);
  return crypto.subtle.timingSafeEqual(actual, secret);
}

const schedulePrefix = (account: string) => `schedule:v2:${account}:`;
const configKey = (account: string) => `config:v2:${account}`;
const runKey = (account: string) => `last_run:v2:${account}`;

async function getOffset(kv: KVNamespace, account: string) {
  const config = await kv.get(configKey(account), 'json') ?? await kv.get('scheduler_config', 'json');
  if (config === null) return DEFAULT_OFFSET;
  if (!isRecord(config) || !isOffset(config.timezoneOffset)) throw new Error('Stored timezone offset is invalid');
  return config.timezoneOffset;
}

async function getSchedules(kv: KVNamespace, account: string) {
  const legacy = await kv.get(`schedules:${account}`, 'json');
  if (legacy !== null && !isRecord(legacy)) throw new Error('Invalid legacy schedules');
  const schedules: Record<string, unknown> = Object.create(null);
  for (const [id, schedule] of Object.entries(legacy ?? {})) if (isId(id)) schedules[id] = schedule;
  const prefix = schedulePrefix(account);
  let cursor: string | undefined;
  do {
    const page: KVNamespaceListResult<unknown> = await kv.list({ prefix, cursor });
    for (const { name, metadata } of page.keys) {
      const id = name.slice(prefix.length);
      if (isId(id)) schedules[id] = metadata;
    }
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  for (const [id, schedule] of Object.entries(schedules)) if (isRecord(schedule) && schedule.type === 'none') delete schedules[id];
  return schedules;
}

async function inventory(api: Cloudflare) {
  const [gateway, access] = await Promise.allSettled([api.gatewayPolicies(), api.denyId ? api.accessPolicies() : Promise.resolve([])]);
  const warnings: string[] = [];
  if (gateway.status === 'rejected') warnings.push('Could not load Gateway rules. Check the Cloudflare token and try again.');
  if (access.status === 'rejected') warnings.push('Could not load Access apps. Check the Cloudflare token and try again.');
  if (!api.denyId) warnings.push('Access scheduling is disabled. Configure a dedicated reusable Block policy to enable it.');
  const policies = [...gateway.status === 'fulfilled' ? gateway.value : [], ...access.status === 'fulfilled' ? access.value : []];
  return { policies, warnings, unavailable: gateway.status === 'rejected' && (!api.denyId || access.status === 'rejected') };
}

export async function runScheduler(env: RuntimeEnv) {
  const start = Date.now();
  const apply = env.APPLY_CHANGES === 'true';
  const run = { at: new Date(start).toISOString(), status: 'ok', checked: 0, changed: 0, planned: 0, failed: 0 };
  const deadline = start + 45_000;
  const api = client(env, deadline);
  if (!api || !env.SCHEDULE_KV) throw new Error('Scheduler bindings or credentials are missing or invalid');
  const kv = env.SCHEDULE_KV;
  try {
    const [offset, schedules] = await Promise.all([getOffset(kv, api.account), getSchedules(kv, api.account)]);
    const entries = Object.entries(schedules);
    if (entries.length) {
      const { policies } = await inventory(api);
      const byId = new Map<string, Policy>();
      const duplicates = new Set<string>();
      for (const policy of policies) {
        if (byId.has(policy.id)) duplicates.add(policy.id);
        byId.set(policy.id, policy);
      }
      let denyVerified: Promise<void> | undefined;
      for (const [id, raw] of entries) {
        if (Date.now() >= deadline) {
          const remaining = entries.length - run.checked;
          run.failed += remaining;
          console.warn(JSON.stringify({ event: 'scheduler_deadline', remaining }));
          break;
        }
        run.checked++;
        try {
          const enabled = desiredState(parseSchedule(raw), offset, start);
          const policy = byId.get(id);
          if (enabled === null) continue;
          if (!policy || !policy.manageable || duplicates.has(id)) throw new Error('Scheduled resource is missing or ineligible');
          if (policy.type === 'access') await (denyVerified ??= api.verifyDenyPolicy());
          if (await api.reconcile(policy, enabled, apply)) {
            if (apply) run.changed++;
            else run.planned++;
          }
        } catch (error) {
          run.failed++;
          console.warn(JSON.stringify({ event: 'policy_reconcile_failed', policyId: id,
            reason: error instanceof Error ? error.message : 'Unknown error' }));
        }
      }
    }
  } catch (error) {
    run.failed++;
    console.error(JSON.stringify({ event: 'scheduler_failed', reason: error instanceof Error ? error.message : 'Unknown error' }));
  }
  if (run.failed) run.status = 'error';
  console.log(JSON.stringify({ event: 'scheduler_run', mode: apply ? 'apply' : 'preview', ...run }));
  await kv.put(runKey(api.account), JSON.stringify(run));
  return run;
}

const assets = new Map([
  ['/', ['text/html', dashboardHtml]], ['/dashboard.js', ['text/javascript', dashboardJs]], ['/dashboard.css', ['text/css', dashboardCss]],
]);
const csp = "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'";

async function readJson(request: Request) {
  if (request.headers.get('Content-Type')?.split(';')[0]?.trim().toLowerCase() !== 'application/json') {
    return { error: fail('Content-Type must be application/json.', 415) };
  }
  const reader = request.body?.getReader();
  if (!reader) return { error: fail('A JSON body is required.', 400) };
  let size = 0;
  let text = '';
  const decoder = new TextDecoder();
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 4096) {
        await reader.cancel();
        return { error: fail('Request body exceeds 4 KiB.', 413) };
      }
      text += decoder.decode(value, { stream: true });
    }
    return { body: JSON.parse(text + decoder.decode()) as unknown };
  } catch {
    return { error: fail('Invalid JSON body.', 400) };
  } finally {
    reader.releaseLock();
  }
}

export default {
  async scheduled(_controller, env) {
    const run = await runScheduler(env);
    if (run.failed) throw new Error('Some scheduler checks failed. See Workers Logs for details.');
  },
  async fetch(request: Request, env: RuntimeEnv) {
    const { pathname } = new URL(request.url);
    const method = request.method;
    const asset = assets.get(pathname);
    if (asset) {
      if (method !== 'GET' && method !== 'HEAD') return json({ error: 'Method not allowed.' }, 405, { Allow: 'GET, HEAD' });
      return new Response(method === 'HEAD' ? null : asset[1], { headers: {
        ...headers, 'Content-Type': `${asset[0]}; charset=utf-8`, 'Content-Security-Policy': csp,
        'Referrer-Policy': 'no-referrer',
      } });
    }
    if (pathname === '/healthz') return method === 'GET' ? json({ status: 'ok' }) : json({ error: 'Method not allowed.' }, 405, { Allow: 'GET' });
    try {
      if (!pathname.startsWith('/api/')) return fail('Not found.', 404);
      if (!env.OPERATOR_TOKEN) return fail('Operator authentication is not configured.', 503);
      if (!await authorized(request, env.OPERATOR_TOKEN)) return json({ error: 'Invalid or missing operator token.' }, 401, { 'WWW-Authenticate': 'Bearer' });
      const id = /^\/api\/schedules\/([^/]+)$/.exec(pathname)?.[1];
      const expected = pathname === '/api/state' ? 'GET' : pathname === '/api/config' || id ? 'PUT' : '';
      if (!expected) return fail('Not found.', 404);
      if (method !== expected) return json({ error: 'Method not allowed.' }, 405, { Allow: expected });
      const api = client(env);
      const kv = env.SCHEDULE_KV;
      if (!kv || !api) return fail('Worker credentials or bindings are missing or invalid.', 503);
      if (pathname === '/api/state') {
        const [data, timezoneOffset, raw, lastRun] = await Promise.all([
          inventory(api), getOffset(kv, api.account), getSchedules(kv, api.account), kv.get(runKey(api.account), 'json'),
        ]);
        if (data.unavailable) return fail(data.warnings[0], 502);
        const schedules: Record<string, unknown> = {};
        for (const [id, value] of Object.entries(raw)) {
          try { schedules[id] = parseSchedule(value); }
          catch { data.warnings.push(`Invalid stored schedule for ${id}; replace or remove it.`); }
        }
        const customerName = env.CUSTOMER_NAME?.trim().slice(0, 100) || null;
        return json({ accountId: api.account, customerName, timezoneOffset, mode: env.APPLY_CHANGES === 'true' ? 'apply' : 'preview',
          accessEnabled: Boolean(api.denyId), lastRun, policies: data.policies, schedules, warnings: data.warnings });
      }
      if (id && !isId(id)) return fail('Invalid policy ID.', 400);
      const input = await readJson(request);
      if (input.error) return input.error;
      if (!id) {
        if (!isRecord(input.body) || !isOffset(input.body.timezoneOffset)) return fail('Use a 15-minute UTC offset between -12 and +14.', 400);
        await kv.put(configKey(api.account), JSON.stringify({ timezoneOffset: input.body.timezoneOffset }));
      } else {
        let schedule;
        try { schedule = parseSchedule(input.body); }
        catch (error) { return fail(error instanceof Error ? error.message : 'Invalid schedule.', 400); }
        if (schedule.type !== 'none') {
          const { policies } = await inventory(api);
          const matches = policies.filter(policy => policy.id === id);
          if (matches.length !== 1 || !matches[0].manageable) return fail('Policy is unavailable or not eligible for scheduling.', 422);
          if (matches[0].type === 'access') await api.verifyDenyPolicy();
        }
        // Per-policy keys prevent one save from replacing another policy's schedule.
        // Keep a tombstone so removal does not resurrect a legacy schedule.
        await kv.put(`${schedulePrefix(api.account)}${id}`, '', { metadata: schedule });
      }
      return json({ success: true });
    } catch (error) {
      console.error(JSON.stringify({ event: 'api_error', reason: error instanceof Error ? error.message : 'Unknown error' }));
      return fail('Request could not be completed. Check Workers Logs.', 500);
    }
  },
} satisfies ExportedHandler<RuntimeEnv>;
