import { isId } from './schedule';

type Obj = Record<string, any>;
export type Policy = {
  id: string; name: string; type: 'access' | 'http' | 'dns' | 'l4' | 'gateway';
  enabled: boolean | null; manageable: boolean; description?: string;
};

const gatewayFields = ['action', 'name', 'description', 'device_posture', 'filters', 'identity',
  'precedence', 'rule_settings', 'traffic', 'schedule', 'expiration'];
const canManageRule = (rule: Obj) => !rule.read_only && !rule.deleted_at &&
  !rule.schedule && !rule.expiration && typeof rule.enabled === 'boolean' &&
  typeof rule.action === 'string' && typeof rule.name === 'string';

const accessTypes = ['self_hosted', 'saas'];
const accessFields = ['type', 'name', 'domain', 'allowed_idps', 'app_launcher_visible',
  'auto_redirect_to_identity', 'custom_pages', 'logo_url', 'saas_app', 'session_duration',
  'allow_authenticate_via_warp', 'allow_iframe', 'cors_headers', 'custom_deny_message',
  'custom_deny_url', 'custom_non_identity_deny_url', 'destinations', 'self_hosted_domains',
  'eager_redirect_cookie_setting', 'enable_binding_cookie', 'http_only_cookie_attribute',
  'mfa_config', 'options_preflight_bypass', 'path_cookie_attribute', 'read_service_tokens_from_header',
  'same_site_cookie_attribute', 'service_auth_401_redirect', 'skip_interstitial', 'tags',
  'use_clientless_isolation_app_launcher_url'];
const pick = (obj: Obj, fields: string[]) => Object.fromEntries(fields.filter(key => Object.hasOwn(obj, key)).map(key => [key, obj[key]]));

export class Cloudflare {
  constructor(readonly account: string, private token: string, readonly denyId?: string,
    private deadline = Date.now() + 45_000) {}

  private async request(path: string, body?: Obj) {
    const budget = Math.min(8_000, this.deadline - Date.now());
    if (budget <= 0) throw new Error('Cloudflare API request budget exhausted');
    const response = await fetch(`https://api.cloudflare.com/client/v4/accounts/${this.account}${path}`, {
      method: body ? 'PUT' : 'GET', redirect: 'error', signal: AbortSignal.timeout(budget),
      headers: { Authorization: `Bearer ${this.token}`, ...(body && { 'Content-Type': 'application/json' }) },
      ...(body && { body: JSON.stringify(body) }),
    });
    if (!response.ok) {
      await response.body?.cancel();
      throw new Error(`Cloudflare API returned HTTP ${response.status}`);
    }
    const data = await response.json<{success: boolean; result: any; result_info?: { total_pages?: number }}>();
    if (data.success !== true || data.result == null) throw new Error('Cloudflare API did not return a successful result');
    return data;
  }

  async gatewayPolicies(): Promise<Policy[]> {
    const { result } = await this.request('/gateway/rules');
    if (!Array.isArray(result)) throw new Error('Invalid Gateway rule list');
    return result.filter(rule => isId(rule.id) && typeof rule.name === 'string').map(rule => ({
      id: rule.id, name: rule.name, description: rule.description,
      type: (['http', 'dns', 'l4'].includes(rule.filters?.[0]) ? rule.filters[0] : 'gateway'),
      enabled: typeof rule.enabled === 'boolean' ? rule.enabled : null, manageable: canManageRule(rule),
    }));
  }

  async accessPolicies(): Promise<Policy[]> {
    const apps: Policy[] = [];
    for (let page = 1; page <= 10; page++) {
      const { result, result_info } = await this.request(`/access/apps?page=${page}&per_page=100`);
      if (!Array.isArray(result)) throw new Error('Invalid Access application list');
      for (const app of result) {
        if (!accessTypes.includes(app.type) || !isId(app.id) || typeof app.name !== 'string') continue;
        const policies = Array.isArray(app.policies) ? app.policies : null;
        apps.push({ id: app.id, name: app.name, description: app.domain, type: 'access',
          enabled: policies ? !policies.some((p: Obj | string) => (typeof p === 'string' ? p : p?.id) === this.denyId) : null,
          manageable: this.canManageApp(app),
        });
      }
      if (typeof result_info?.total_pages === 'number' ? page >= result_info.total_pages : result.length < 100) return apps;
    }
    throw new Error('Access inventory exceeded the supported page limit');
  }

  private canManageApp(app: Obj): boolean {
    return Boolean(this.denyId && accessTypes.includes(app.type) && !app.scim_config && !app.oauth_configuration &&
      !app.destinations?.some((destination: Obj) => destination.overrides?.length) &&
      Array.isArray(app.policies) && app.policies.some((p: Obj) => p?.id !== this.denyId) &&
      app.policies.every((p: Obj) => p && p.reusable !== false && isId(p.id) &&
        ['allow', 'deny'].includes(p.decision) && Number.isInteger(p.precedence)));
  }

  private reusablePolicies?: Promise<Set<string>>;

  private async listReusablePolicies() {
    const ids = new Set<string>();
    for (let page = 1; page <= 10; page++) {
      const { result, result_info } = await this.request(`/access/policies?page=${page}&per_page=100`);
      if (!Array.isArray(result)) throw new Error('Invalid reusable Access policy list');
      for (const policy of result) if (isId(policy.id)) ids.add(policy.id);
      if (typeof result_info?.total_pages === 'number' ? page >= result_info.total_pages : result.length < 100) return ids;
    }
    throw new Error('Reusable policy inventory exceeded the supported page limit');
  }

  async verifyDenyPolicy() {
    if (!this.denyId) throw new Error('Access scheduling is not configured');
    const { result: policy } = await this.request(`/access/policies/${this.denyId}`);
    if (policy.id !== this.denyId || policy.decision !== 'deny' || policy.reusable !== true ||
        policy.include?.length !== 1 || !policy.include[0]?.everyone || policy.exclude?.length || policy.require?.length) {
      throw new Error('Configure a dedicated reusable Access Block policy with only Include Everyone');
    }
  }

  async reconcile(policy: Policy, enabled: boolean, apply: boolean): Promise<boolean> {
    if (policy.type !== 'access') {
      if (!policy.manageable) throw new Error('Gateway rule is not eligible');
      if (policy.enabled === enabled) return false;
      const path = `/gateway/rules/${policy.id}`;
      const { result: current } = await this.request(path);
      if (current.id !== policy.id || !canManageRule(current)) throw new Error('Gateway rule is not eligible');
      if (current.enabled === enabled) return false;
      if (apply) {
        const { result } = await this.request(path, { ...pick(current, gatewayFields), enabled });
        if (result.id !== policy.id || result.enabled !== enabled) throw new Error('Gateway update was not confirmed');
      }
      return true;
    }
    const path = `/access/apps/${policy.id}`;
    const { result: app } = await this.request(path);
    if (app.id !== policy.id || !this.canManageApp(app)) throw new Error('Access application is not eligible');
    const current = [...app.policies].sort((a, b) => a.precedence - b.precedence);
    const others = current.filter(p => p.id !== this.denyId);
    const reusable = await (this.reusablePolicies ??= this.listReusablePolicies());
    if (current.some(p => !reusable.has(p.id))) throw new Error('Access app contains non-reusable policies');
    if (enabled ? others.length === current.length : current[0]?.id === this.denyId) return false;
    const ids = others.map(p => p.id);
    if (!enabled) ids.unshift(this.denyId);
    if (apply) await this.request(path, { ...pick(app, accessFields), policies: ids });
    return true;
  }
}
