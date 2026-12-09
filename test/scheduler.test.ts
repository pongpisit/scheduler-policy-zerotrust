import { env } from 'cloudflare:workers';
import { afterEach, describe, expect, it, vi } from 'vitest';
import worker, { runScheduler } from '../src/index';
import { desiredState, parseSchedule } from '../src/schedule';

const id = '11111111-1111-1111-1111-111111111111';
const appId = '22222222-2222-2222-2222-222222222222';
const denyId = '33333333-3333-3333-3333-333333333333';
const allowId = '44444444-4444-4444-4444-444444444444';
const account = '0123456789abcdef0123456789abcdef';
const rule = { id, name: 'Example', action: 'allow', enabled: false, precedence: 2,
  filters: ['http'], traffic: 'example', read_only: false };
const result = (data: unknown) => Response.json({ success: true, result: data });

function fixture(override: Partial<Parameters<typeof worker.fetch>[1]> = {}) {
  const db = new Map<string, { value: string; metadata?: unknown }>();
  const kv = {
    async get(key: string) { return db.has(key) ? JSON.parse(db.get(key)!.value) : null; },
    async put(key: string, value: string, options?: {metadata?: unknown}) { db.set(key, { value, metadata: options?.metadata }); },
    async list({ prefix }: { prefix: string }) {
      return { keys: [...db].filter(([key]) => key.startsWith(prefix)).map(([name, entry]) => ({ name, metadata: entry.metadata })), list_complete: true };
    },
  } as unknown as KVNamespace;
  return { ...env, SCHEDULE_KV: kv, CLOUDFLARE_ACCOUNT_ID: account, CLOUDFLARE_API_TOKEN: 'test-api',
    OPERATOR_TOKEN: 'test-operator', ...override };
}

const req = (path: string, method = 'GET', body?: unknown, token = 'Bearer test-operator') => new Request('https://scheduler.example' + path, {
  method, headers: { Authorization: token, 'Content-Type': 'application/json' }, ...(body !== undefined && { body: JSON.stringify(body) }),
});

afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

describe('schedule evaluation', () => {
  it('uses the fixed local offset and excludes the end minute', () => {
    const schedule = parseSchedule({ type: 'work-hours' });
    expect(desiredState(schedule, 5.5, Date.parse('2026-12-07T03:30:00Z'))).toBe(true);
    expect(desiredState(schedule, 5.5, Date.parse('2026-12-07T11:30:00Z'))).toBe(false);
    expect(desiredState(schedule, 5.5, Date.parse('2026-12-06T03:30:00Z'))).toBe(false);
  });
  it('uses the start date for overnight windows, including the final day', () => {
    const schedule = parseSchedule({ type: 'custom', days: [5], start: '22:00', end: '2:00', endDate: '2026-12-11' });
    expect(desiredState(schedule, 0, Date.parse('2026-12-12T01:59:00Z'))).toBe(true);
    expect(desiredState(schedule, 0, Date.parse('2026-12-12T02:00:00Z'))).toBe(false);
    expect(desiredState(schedule, 0, Date.parse('2026-12-19T01:59:00Z'))).toBe(false);
  });
  it('rejects impossible dates and empty windows', () => {
    const base = { type: 'custom', days: [1], start: '09:00', end: '17:00' };
    expect(() => parseSchedule({ ...base, startDate: '2026-02-29' })).toThrow();
    expect(() => parseSchedule({ ...base, end: '09:00' })).toThrow();
  });
});

describe('Worker API', () => {
  it('protects state and mutations and returns a minimal public liveness response', async () => {
    const local = fixture();
    expect((await worker.fetch(req('/api/state', 'GET', undefined, 'test-operator'), local)).status).toBe(401);
    expect((await worker.fetch(req('/api/config', 'PUT', {}, 'Bearer wrong'), local)).status).toBe(401);
    expect((await worker.fetch(req('/api/state'), fixture({ OPERATOR_TOKEN: undefined }))).status).toBe(503);
    expect((await worker.fetch(req('/api/config'), local)).status).toBe(405);
    expect((await worker.fetch(req('/api/test-swg-policy'), local)).status).toBe(404);
    expect(await (await worker.fetch(req('/healthz'), local)).json()).toEqual({ status: 'ok' });
  });

  it('uses real Workers KV metadata and tombstones legacy schedules', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => result([rule])));
    const local = fixture({ SCHEDULE_KV: env.SCHEDULE_KV, CUSTOMER_NAME: '  Example Company  ' });
    await local.SCHEDULE_KV.put(`schedules:${account}`, JSON.stringify({ [id]: { type: 'weekend' } }));
    const first = await worker.fetch(req('/api/state'), local);
    expect(await first.json()).toMatchObject({ customerName: 'Example Company', timezoneOffset: 7, schedules: { [id]: { type: 'weekend' } } });
    expect((await worker.fetch(req(`/api/schedules/${id}`, 'PUT', { type: 'none' }), local)).status).toBe(200);
    expect(await (await worker.fetch(req('/api/state'), local)).json()).toMatchObject({ schedules: {} });
  });

  it('rejects invalid timezone offsets and large request bodies', async () => {
    const local = fixture();
    expect((await worker.fetch(req('/api/config', 'PUT', { timezoneOffset: 5.1 }), local)).status).toBe(400);
    expect((await worker.fetch(req('/api/config', 'PUT', { extra: 'x'.repeat(5000) }), local)).status).toBe(413);
  });
});

describe('reconciliation', () => {
  it('plans without writing by default and preserves Gateway fields on apply', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-07T02:30:00Z'));
    const local = fixture();
    const writes: unknown[] = [];
    vi.stubGlobal('fetch', vi.fn(async (url: string, options: RequestInit) => {
      if (options.method === 'PUT') {
        const payload = JSON.parse(String(options.body));
        writes.push(payload);
        return result({ ...rule, enabled: payload.enabled });
      }
      return result(url.endsWith('/rules') ? [rule] : rule);
    }));
    await local.SCHEDULE_KV.put(`schedules:${account}`, JSON.stringify({ [id]: { type: 'work-hours' } }));
    expect(await runScheduler(local)).toMatchObject({ status: 'ok', planned: 1, changed: 0 });
    expect(writes).toEqual([]);
    expect(await runScheduler({ ...local, APPLY_CHANGES: 'true' })).toMatchObject({ status: 'ok', changed: 1 });
    const { id: _id, read_only: _readOnly, ...expected } = rule;
    expect(writes).toEqual([{ ...expected, enabled: true }]);
  });

  it('reports update failures rather than recording a change', async () => {
    const local = fixture({ APPLY_CHANGES: 'true' });
    const nativeRule = { ...rule, schedule: { mon: '09:00-17:00' } };
    const fetchMock = vi.fn(async () => result([nativeRule]));
    vi.stubGlobal('fetch', fetchMock);
    await local.SCHEDULE_KV.put(`schedules:${account}`, JSON.stringify({ [id]: { type: 'work-hours' } }));
    expect(await runScheduler(local)).toMatchObject({ status: 'error', failed: 1, changed: 0 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('only adds the verified reusable Access block ahead of existing bindings', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-07T15:00:00Z'));
    const local = fixture({ APPLY_CHANGES: 'true', ACCESS_DENY_POLICY_ID: denyId });
    const app = { id: appId, name: 'Example app', type: 'self_hosted', domain: 'test.example',
      policies: [{ id: allowId, decision: 'allow', precedence: 1 }] };
    const writes: unknown[] = [];
    vi.stubGlobal('fetch', vi.fn(async (url: string, options: RequestInit) => {
      if (url.endsWith('/gateway/rules')) return result([]);
      if (url.includes('/access/apps?')) return result([app]);
      if (url.endsWith(`/access/policies/${denyId}`)) return result({ id: denyId, reusable: true, decision: 'deny', include: [{ everyone: {} }] });
      if (url.includes('/access/policies?')) return result([{ id: allowId }, { id: denyId }]);
      if (options.method === 'PUT') writes.push(JSON.parse(String(options.body)));
      return result(app);
    }));
    await local.SCHEDULE_KV.put(`schedules:${account}`, JSON.stringify({ [appId]: { type: 'work-hours' } }));
    expect(await runScheduler(local)).toMatchObject({ status: 'ok', changed: 1 });
    expect(writes).toEqual([{ type: app.type, name: app.name, domain: app.domain, policies: [denyId, allowId] }]);
  });
});
