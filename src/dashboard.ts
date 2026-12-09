export const dashboardHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Zero Trust Policy Scheduler</title>
  <link rel="stylesheet" href="/dashboard.css">
  <script src="/dashboard.js" defer></script>
</head>
<body>
  <section id="auth-view" class="auth-shell" aria-labelledby="auth-heading">
    <div class="auth-card">
      <div class="auth-brand">
        <svg class="brand-mark" viewBox="0 0 36 36" width="36" height="36" aria-hidden="true">
          <rect x="2" y="2" width="32" height="32" rx="8" class="mark-frame"></rect>
          <circle cx="18" cy="18" r="9.5" class="mark-dial"></circle>
          <line x1="18" y1="18" x2="18" y2="11.5" class="mark-hand"></line>
          <line x1="18" y1="18" x2="23.5" y2="18" class="mark-hand-accent"></line>
          <circle cx="18" cy="18" r="1.6" class="mark-pin"></circle>
        </svg>
        <div>
          <p class="eyebrow">Cloudflare Zero Trust</p>
          <h1 id="auth-heading" class="auth-title">Policy Scheduler</h1>
        </div>
      </div>

      <p class="auth-copy">
        Sign in with the operator Bearer token to inspect live Zero Trust policies and configure recurring schedule windows.
      </p>

      <div class="memory-notice" role="note">
        <svg class="icon-sm" viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
          <path d="M10 2.5L4 5v4.5c0 4 2.6 7.3 6 8.5 3.4-1.2 6-4.5 6-8.5V5l-6-2.5z" class="icon-stroke"></path>
          <path d="M10 7.2v3.6M10 13.4h.01" class="icon-stroke"></path>
        </svg>
        <span>Token is held in memory only and cleared when you reload or lock the session.</span>
      </div>

      <form id="auth-form" class="stack-md" novalidate>
        <div class="field">
          <label for="token-input" class="field-label">Operator Bearer token</label>
          <div class="input-with-action">
            <input
              id="token-input"
              name="token"
              type="password"
              class="input mono"
              autocomplete="off"
              autocapitalize="off"
              spellcheck="false"
              placeholder="Paste operator token"
              required
            >
            <button
              id="token-toggle-btn"
              type="button"
              class="btn btn-ghost btn-compact"
              aria-pressed="false"
              aria-controls="token-input"
            >Show</button>
          </div>
        </div>

        <div id="auth-error" class="alert alert-danger" role="alert" hidden></div>

        <button id="auth-submit" type="submit" class="btn btn-primary btn-full">Unlock console</button>
      </form>
    </div>
  </section>

  <div id="app-view" class="app-shell" hidden>
    <a class="skip-link" href="#main-content">Skip to policy list</a>
    <header class="topbar">
      <div class="topbar-inner">
        <div class="topbar-brand">
          <svg class="brand-mark brand-mark-sm" viewBox="0 0 36 36" width="30" height="30" aria-hidden="true">
            <rect x="2" y="2" width="32" height="32" rx="8" class="mark-frame-dark"></rect>
            <circle cx="18" cy="18" r="9.5" class="mark-dial-dark"></circle>
            <line x1="18" y1="18" x2="18" y2="11.5" class="mark-hand-dark"></line>
            <line x1="18" y1="18" x2="23.5" y2="18" class="mark-hand-accent"></line>
            <circle cx="18" cy="18" r="1.6" class="mark-pin-dark"></circle>
          </svg>
          <div class="brand-text">
            <h1 id="dashboard-title" class="topbar-title">Zero Trust Policy Scheduler</h1>
            <p class="topbar-sub">
              <span>Account</span>
              <code id="account-id" class="account-code">—</code>
            </p>
          </div>
        </div>

        <div class="topbar-actions">
          <span id="mode-badge" class="mode-pill mode-preview">Preview · Dry Run</span>
          <button id="refresh-btn" type="button" class="btn btn-topbar">
            <svg class="icon-sm" viewBox="0 0 20 20" width="15" height="15" aria-hidden="true">
              <path d="M16.5 10a6.5 6.5 0 1 1-1.9-4.6L16.5 7M16.5 3.5V7H13" class="icon-stroke"></path>
            </svg>
            <span>Refresh state</span>
          </button>
          <button id="logout-btn" type="button" class="btn btn-topbar btn-topbar-muted">Lock session</button>
        </div>
      </div>
    </header>

    <section class="chronometer-band" aria-label="Schedule chronometer and worker telemetry">
      <div class="chronometer-inner">
        <div class="clock-cluster">
          <div class="clock-readout" aria-live="off">
            <div class="clock-eyebrow">
              <span>Scheduler local time</span>
              <span id="live-offset-chip" class="offset-chip mono">UTC+07:00</span>
            </div>
            <div class="clock-main">
              <span id="live-time" class="clock-digits mono">--:--:--</span>
              <span id="live-date" class="clock-date">—</span>
            </div>
          </div>

          <form id="config-form" class="tz-form" novalidate>
            <label for="tz-select" class="tz-label">Fixed UTC offset (no DST)</label>
            <div class="tz-controls">
              <select id="tz-select" class="select mono" aria-label="Schedule timezone fixed UTC offset"></select>
              <button id="tz-save-btn" type="submit" class="btn btn-secondary">Save offset</button>
            </div>
            <p id="config-status" class="tz-status" role="status" aria-live="polite" hidden></p>
          </form>
        </div>

        <div class="telemetry-cluster">
          <div class="telemetry-header">
            <div class="telemetry-badges">
              <span id="access-badge" class="pill pill-neutral">Access status</span>
              <span id="sync-age" class="sync-meta mono">Synced just now</span>
            </div>
            <span id="lastrun-status" class="pill pill-neutral">No cron run</span>
          </div>

          <div class="lastrun-grid" aria-label="Last scheduled run metrics">
            <div class="metric-cell metric-time">
              <span class="metric-label">Last cron run</span>
              <span id="lastrun-at" class="metric-value mono">Not recorded yet</span>
            </div>
            <div class="metric-cell">
              <span class="metric-label">Checked</span>
              <span id="lastrun-checked" class="metric-value mono">0</span>
            </div>
            <div class="metric-cell">
              <span class="metric-label">Changed</span>
              <span id="lastrun-changed" class="metric-value mono">0</span>
            </div>
            <div class="metric-cell">
              <span class="metric-label">Planned</span>
              <span id="lastrun-planned" class="metric-value mono">0</span>
            </div>
            <div class="metric-cell">
              <span class="metric-label">Failed</span>
              <span id="lastrun-failed" class="metric-value mono">0</span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <main id="main-content" class="workspace" tabindex="-1">
      <div id="toast-region" class="toast-region" role="status" aria-live="polite" hidden>
        <p id="toast-text" class="toast-text"></p>
        <button id="toast-dismiss" type="button" class="btn btn-ghost btn-compact" aria-label="Dismiss notification">Dismiss</button>
      </div>

      <section id="warnings-panel" class="warnings-panel" aria-label="System warnings" hidden>
        <div class="warnings-head">
          <svg class="icon-sm" viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
            <path d="M10 3l8 14H2L10 3z" class="icon-stroke"></path>
            <path d="M10 8v4M10 14.5h.01" class="icon-stroke"></path>
          </svg>
          <h2 class="warnings-title">Attention required</h2>
        </div>
        <ul id="warnings-list" class="warnings-list"></ul>
      </section>

      <section class="safety-grid" aria-label="How policy windows behave">
        <div class="safety-card safety-card-caution">
          <h2 class="safety-heading">Gateway rules (HTTP, DNS, L4)</h2>
          <p class="safety-body">
            Active windows <strong>enable</strong> the Gateway rule; outside the window the scheduler <strong>disables</strong> it.
            Disabling Gateway rules outside their window can weaken security protections if those rules block threats or enforce inspection.
          </p>
        </div>
        <div class="safety-card safety-card-info">
          <h2 class="safety-heading">Access applications</h2>
          <p class="safety-body">
            Active windows remove <strong>only the scheduler&rsquo;s dedicated Access deny binding</strong> so your existing policies apply.
            Outside the window, that deny binding is attached without modifying other Access policies.
          </p>
        </div>
      </section>

      <section class="toolbar" aria-label="Filter and search policies">
        <div class="toolbar-top">
          <div class="search-box">
            <label for="search-input" class="sr-only">Search policies by name, description, or ID</label>
            <svg class="search-icon" viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
              <circle cx="9" cy="9" r="5.5" class="icon-stroke"></circle>
              <line x1="13.2" y1="13.2" x2="17" y2="17" class="icon-stroke"></line>
            </svg>
            <input
              id="search-input"
              type="search"
              class="input input-search"
              placeholder="Filter by policy name, domain, description, or ID"
              autocomplete="off"
            >
          </div>

          <div class="toolbar-select-group">
            <label for="schedule-filter" class="sr-only">Filter by schedule state</label>
            <select id="schedule-filter" class="select">
              <option value="all">All schedule states</option>
              <option value="scheduled">Scheduled only</option>
              <option value="unscheduled">Unscheduled only</option>
              <option value="in-window">In window right now</option>
              <option value="manageable">Eligible only</option>
            </select>
          </div>
        </div>

        <div class="toolbar-bottom">
          <div id="type-filters" class="type-pills" role="group" aria-label="Filter by policy type">
            <button type="button" class="filter-chip is-active" data-type="all" aria-pressed="true">All types</button>
            <button type="button" class="filter-chip" data-type="access" aria-pressed="false">Access</button>
            <button type="button" class="filter-chip" data-type="http" aria-pressed="false">HTTP</button>
            <button type="button" class="filter-chip" data-type="dns" aria-pressed="false">DNS</button>
            <button type="button" class="filter-chip" data-type="l4" aria-pressed="false">L4</button>
            <button type="button" class="filter-chip" data-type="gateway" aria-pressed="false">Gateway</button>
          </div>
          <p id="policy-summary" class="policy-summary mono">0 policies</p>
        </div>
      </section>

      <section aria-label="Zero Trust policies">
        <div id="policy-list" class="policy-list" role="list"></div>
        <div id="policy-empty" class="empty-state" hidden>
          <h2 id="empty-title" class="empty-title">No matching policies</h2>
          <p id="empty-copy" class="empty-copy">Adjust your search or filters to see other Gateway rules or Access applications.</p>
          <button id="clear-filters-btn" type="button" class="btn btn-secondary">Clear filters</button>
        </div>
      </section>

      <section id="orphaned-section" class="orphaned-section" aria-labelledby="orphaned-heading" hidden>
        <div class="orphaned-head">
          <h2 id="orphaned-heading" class="section-heading">Unmatched stored schedules</h2>
          <p class="section-sub">
            These schedule entries exist in KV for policy IDs not present in the current Cloudflare inventory. You can remove stale schedules below.
          </p>
        </div>
        <div id="orphaned-list" class="orphaned-list"></div>
      </section>
    </main>

    <footer class="app-footer">
      <div class="footer-inner">
        <span>Fixed UTC offset schedules (no DST). Overnight windows belong to the local date on which they start.</span>
        <span>KV saves apply immediately in this view; Cloudflare KV propagation may briefly lag on manual refresh.</span>
      </div>
    </footer>
  </div>

  <dialog id="schedule-dialog" class="dialog" aria-labelledby="dialog-title">
    <div class="dialog-shell">
      <header class="dialog-header">
        <div class="dialog-title-group">
          <div class="dialog-badges">
            <span id="dialog-type-badge" class="type-badge">Gateway</span>
            <span id="dialog-live-badge" class="pill pill-neutral">Enabled</span>
          </div>
          <h2 id="dialog-title" class="dialog-title">Edit schedule window</h2>
          <p id="dialog-policy-meta" class="dialog-sub mono"></p>
        </div>
        <button id="dialog-close-btn" type="button" class="btn btn-ghost btn-icon" aria-label="Close schedule editor">
          <svg class="icon-sm" viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
            <path d="M5 5l10 10M15 5L5 15" class="icon-stroke"></path>
          </svg>
        </button>
      </header>

      <div id="editor-safety-note" class="editor-note" role="note"></div>

      <form id="schedule-form" class="dialog-body" novalidate>
        <fieldset class="fieldset">
          <legend class="fieldset-legend">Schedule pattern</legend>
          <div class="preset-grid">
            <label class="preset-option">
              <input type="radio" name="scheduleType" value="none" class="preset-radio">
              <span class="preset-card">
                <span class="preset-title">No schedule</span>
                <span class="preset-desc">Leave policy untouched</span>
              </span>
            </label>
            <label class="preset-option">
              <input type="radio" name="scheduleType" value="work-hours" class="preset-radio">
              <span class="preset-card">
                <span class="preset-title">Work hours</span>
                <span class="preset-desc">Mon&ndash;Fri, 09:00&ndash;17:00</span>
              </span>
            </label>
            <label class="preset-option">
              <input type="radio" name="scheduleType" value="weekend" class="preset-radio">
              <span class="preset-card">
                <span class="preset-title">Weekend</span>
                <span class="preset-desc">Sat&ndash;Sun, all day</span>
              </span>
            </label>
            <label class="preset-option">
              <input type="radio" name="scheduleType" value="custom" class="preset-radio">
              <span class="preset-card">
                <span class="preset-title">Custom window</span>
                <span class="preset-desc">Days, hours, optional dates</span>
              </span>
            </label>
          </div>
        </fieldset>

        <div id="custom-fields" class="custom-panel" hidden>
          <div class="custom-section">
            <div class="custom-row-head">
              <span class="field-label">Active days (local start day)</span>
              <div class="quick-days" role="group" aria-label="Quick day presets">
                <button type="button" class="link-btn" data-day-preset="weekdays">Weekdays</button>
                <button type="button" class="link-btn" data-day-preset="weekend">Weekend</button>
                <button type="button" class="link-btn" data-day-preset="all">Every day</button>
              </div>
            </div>
            <div id="day-checkboxes" class="day-grid" role="group" aria-label="Days of week">
              <label class="day-pill"><input type="checkbox" name="days" value="0"><span>Sun</span></label>
              <label class="day-pill"><input type="checkbox" name="days" value="1"><span>Mon</span></label>
              <label class="day-pill"><input type="checkbox" name="days" value="2"><span>Tue</span></label>
              <label class="day-pill"><input type="checkbox" name="days" value="3"><span>Wed</span></label>
              <label class="day-pill"><input type="checkbox" name="days" value="4"><span>Thu</span></label>
              <label class="day-pill"><input type="checkbox" name="days" value="5"><span>Fri</span></label>
              <label class="day-pill"><input type="checkbox" name="days" value="6"><span>Sat</span></label>
            </div>
          </div>

          <div class="two-col">
            <div class="field">
              <label for="custom-start" class="field-label">Start time (24h)</label>
              <input id="custom-start" name="start" type="time" class="input mono" required>
            </div>
            <div class="field">
              <label for="custom-end" class="field-label">End time (24h)</label>
              <input id="custom-end" name="end" type="time" class="input mono" required>
            </div>
          </div>

          <div id="overnight-note" class="overnight-note" hidden>
            <strong>Overnight window:</strong> starts on the selected day(s) and continues past midnight until the end time the next morning. Date bounds apply to the local date the window starts on.
          </div>

          <div class="two-col">
            <div class="field">
              <label for="custom-start-date" class="field-label">Start date (optional)</label>
              <input id="custom-start-date" name="startDate" type="date" class="input mono">
            </div>
            <div class="field">
              <label for="custom-end-date" class="field-label">End date (optional)</label>
              <input id="custom-end-date" name="endDate" type="date" class="input mono">
            </div>
          </div>
          <div class="date-actions">
            <button id="clear-dates-btn" type="button" class="link-btn">Clear date bounds</button>
          </div>
        </div>

        <section class="preview-card" aria-label="Live schedule preview">
          <div class="preview-top">
            <div>
              <span class="preview-label">Weekly window preview</span>
              <p id="preview-summary" class="preview-summary">—</p>
            </div>
            <span id="preview-now-badge" class="pill pill-neutral">Unscheduled</span>
          </div>
          <div id="preview-strip-host" class="strip-host strip-host-lg"></div>
        </section>

        <div id="editor-error" class="alert alert-danger" role="alert" hidden></div>

        <footer class="dialog-footer">
          <button id="dialog-cancel-btn" type="button" class="btn btn-secondary">Cancel</button>
          <button id="dialog-save-btn" type="submit" class="btn btn-primary">Save schedule</button>
        </footer>
      </form>
    </div>
  </dialog>
</body>
</html>
`;

export const dashboardCss = `:root {
  --bg-canvas: #f3f5f8;
  --bg-surface: #ffffff;
  --bg-subtle: #edf1f6;
  --bg-topbar: #131a24;
  --bg-topbar-elev: #1e2938;
  --border-subtle: #d7dfe9;
  --border-strong: #b6c3d4;
  --border-topbar: #2b394d;

  --ink-primary: #141c26;
  --ink-secondary: #435266;
  --ink-muted: #5d6e84;
  --ink-inverse: #f8fafc;
  --ink-inverse-muted: #a6b7ce;

  --signal-amber: #c2410c;
  --signal-amber-hover: #9a3412;
  --signal-amber-soft: #fff4ec;
  --signal-amber-border: #f3c6a7;
  --signal-needle: #e05614;

  --open-fg: #0d6e4e;
  --open-bg: #e8f7f1;
  --open-border: #b0e2cd;

  --sched-fg: #254896;
  --sched-bg: #edf2fc;
  --sched-border: #c1d3f6;
  --sched-bar: #2d55b3;

  --danger-fg: #b42318;
  --danger-bg: #fef2f2;
  --danger-border: #f6c4c0;

  --neutral-fg: #455468;
  --neutral-bg: #eff3f8;
  --neutral-border: #cbd5e1;

  --radius-sm: 6px;
  --radius-md: 10px;
  --radius-lg: 14px;
  --shadow-card: 0 1px 2px rgba(19, 26, 36, 0.05), 0 4px 12px rgba(19, 26, 36, 0.04);
  --shadow-dialog: 0 20px 50px rgba(19, 26, 36, 0.28);

  --font-sans: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
  --font-mono: 'SFMono-Regular', ui-monospace, 'Cascadia Mono', 'Menlo', 'Consolas', monospace;
}

*,
*::before,
*::after {
  box-sizing: border-box;
}

[hidden] {
  display: none !important;
}

html,
body {
  margin: 0;
  padding: 0;
  min-height: 100%;
  background: var(--bg-canvas);
  color: var(--ink-primary);
  font-family: var(--font-sans);
  font-size: 15px;
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
}

h1,
h2,
h3,
p,
ul {
  margin: 0;
}

.mono {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

.skip-link {
  position: absolute;
  left: 12px;
  top: -60px;
  z-index: 100;
  background: var(--bg-topbar);
  color: var(--ink-inverse);
  padding: 10px 14px;
  border-radius: var(--radius-sm);
  font-weight: 600;
  text-decoration: none;
}

.skip-link:focus {
  top: 12px;
}

:focus-visible {
  outline: 2px solid var(--sched-fg);
  outline-offset: 2px;
}

.topbar :focus-visible {
  outline-color: #fbbf24;
}

/* Icons & Brand Mark */
.brand-mark {
  display: block;
  flex-shrink: 0;
}

.mark-frame {
  fill: var(--bg-topbar);
}

.mark-frame-dark {
  fill: var(--bg-topbar-elev);
  stroke: var(--border-topbar);
  stroke-width: 1.5;
}

.mark-dial,
.mark-dial-dark {
  fill: none;
  stroke: #94a7c2;
  stroke-width: 1.8;
}

.mark-hand,
.mark-hand-dark {
  stroke: #f8fafc;
  stroke-width: 2;
  stroke-linecap: round;
}

.mark-hand-accent {
  stroke: #f97316;
  stroke-width: 2.2;
  stroke-linecap: round;
}

.mark-pin,
.mark-pin-dark {
  fill: #f8fafc;
}

.icon-sm {
  display: block;
  flex-shrink: 0;
}

.icon-stroke {
  fill: none;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
}

/* Buttons */
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  min-height: 38px;
  padding: 0 14px;
  border-radius: var(--radius-sm);
  border: 1px solid transparent;
  font-family: inherit;
  font-size: 14px;
  font-weight: 600;
  line-height: 1;
  cursor: pointer;
  transition: background-color 140ms ease, border-color 140ms ease, color 140ms ease;
}

.btn:disabled {
  opacity: 0.52;
  cursor: not-allowed;
}

.btn-primary {
  background: var(--signal-amber);
  color: #ffffff;
}

.btn-primary:hover:not(:disabled) {
  background: var(--signal-amber-hover);
}

.btn-secondary {
  background: var(--bg-surface);
  color: var(--ink-primary);
  border-color: var(--border-strong);
}

.btn-secondary:hover:not(:disabled) {
  background: var(--bg-subtle);
}

.btn-danger-outline {
  background: var(--bg-surface);
  color: var(--danger-fg);
  border-color: var(--danger-border);
}

.btn-danger-outline:hover:not(:disabled) {
  background: var(--danger-bg);
}

.btn-ghost {
  background: transparent;
  color: var(--ink-secondary);
}

.btn-ghost:hover:not(:disabled) {
  background: var(--bg-subtle);
  color: var(--ink-primary);
}

.btn-topbar {
  background: var(--bg-topbar-elev);
  color: var(--ink-inverse);
  border-color: var(--border-topbar);
  min-height: 34px;
  padding: 0 12px;
  font-size: 13px;
}

.btn-topbar:hover:not(:disabled) {
  background: #273549;
}

.btn-topbar-muted {
  background: transparent;
  color: var(--ink-inverse-muted);
}

.btn-topbar-muted:hover:not(:disabled) {
  color: var(--ink-inverse);
  background: var(--bg-topbar-elev);
}

.btn-compact {
  min-height: 32px;
  padding: 0 10px;
  font-size: 13px;
}

.btn-icon {
  min-height: 34px;
  width: 34px;
  padding: 0;
}

.btn-full {
  width: 100%;
}

.link-btn {
  background: none;
  border: none;
  padding: 2px 4px;
  font-family: inherit;
  font-size: 13px;
  font-weight: 600;
  color: var(--sched-fg);
  cursor: pointer;
  border-radius: 4px;
}

.link-btn:hover {
  text-decoration: underline;
}

/* Inputs & Selects */
.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.field-label {
  font-size: 13px;
  font-weight: 600;
  color: var(--ink-primary);
}

.input,
.select {
  width: 100%;
  min-height: 38px;
  padding: 7px 11px;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  background: var(--bg-surface);
  color: var(--ink-primary);
  font-family: inherit;
  font-size: 14px;
}

.input.mono,
.select.mono {
  font-family: var(--font-mono);
}

.input:focus,
.select:focus {
  border-color: var(--sched-fg);
}

.input-with-action {
  display: flex;
  align-items: center;
  gap: 8px;
}

.stack-md {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

/* Alerts & Badges */
.alert {
  padding: 10px 12px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-subtle);
  font-size: 13.5px;
  line-height: 1.45;
}

.alert-danger {
  background: var(--danger-bg);
  border-color: var(--danger-border);
  color: var(--danger-fg);
}

.pill,
.type-badge,
.mode-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 9px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  line-height: 1.35;
  white-space: nowrap;
  border: 1px solid transparent;
}

.pill-open {
  background: var(--open-bg);
  color: var(--open-fg);
  border-color: var(--open-border);
}

.pill-scheduled {
  background: var(--sched-bg);
  color: var(--sched-fg);
  border-color: var(--sched-border);
}

.pill-caution {
  background: var(--signal-amber-soft);
  color: var(--signal-amber);
  border-color: var(--signal-amber-border);
}

.pill-danger {
  background: var(--danger-bg);
  color: var(--danger-fg);
  border-color: var(--danger-border);
}

.pill-neutral {
  background: var(--neutral-bg);
  color: var(--neutral-fg);
  border-color: var(--neutral-border);
}

.type-badge {
  border-radius: 5px;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  font-size: 11px;
  padding: 2px 7px;
}

.type-access {
  background: var(--sched-bg);
  color: var(--sched-fg);
  border-color: var(--sched-border);
}

.type-http,
.type-dns,
.type-l4,
.type-gateway {
  background: var(--signal-amber-soft);
  color: var(--signal-amber);
  border-color: var(--signal-amber-border);
}

/* Auth Gate */
.auth-shell {
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 24px 16px;
  background:
    radial-gradient(circle at 18% 12%, rgba(45, 85, 179, 0.08), transparent 44%),
    radial-gradient(circle at 86% 84%, rgba(194, 65, 12, 0.08), transparent 44%),
    var(--bg-canvas);
}

.auth-card {
  width: 100%;
  max-width: 450px;
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-card);
  padding: 28px;
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.auth-brand {
  display: flex;
  align-items: center;
  gap: 14px;
}

.eyebrow {
  font-size: 11.5px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--signal-amber);
}

.auth-title {
  font-size: 22px;
  font-weight: 700;
  letter-spacing: -0.025em;
  color: var(--ink-primary);
}

.auth-copy {
  font-size: 14px;
  color: var(--ink-secondary);
}

.memory-notice {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 10px 12px;
  border-radius: var(--radius-sm);
  background: var(--bg-subtle);
  color: var(--ink-secondary);
  font-size: 13px;
}

/* App Shell */
.app-shell {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

/* Topbar */
.topbar {
  background: var(--bg-topbar);
  color: var(--ink-inverse);
  border-bottom: 1px solid var(--border-topbar);
}

.topbar-inner {
  max-width: 1220px;
  margin: 0 auto;
  padding: 14px 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}

.topbar-brand {
  display: flex;
  align-items: center;
  gap: 12px;
}

.topbar-title {
  font-size: 16.5px;
  font-weight: 700;
  letter-spacing: -0.02em;
  line-height: 1.25;
}

.topbar-sub {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  color: var(--ink-inverse-muted);
}

.account-code {
  font-family: var(--font-mono);
  font-size: 12px;
  color: #dbe6f5;
  background: var(--bg-topbar-elev);
  padding: 1px 6px;
  border-radius: 4px;
}

.topbar-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.mode-preview {
  background: rgba(249, 115, 22, 0.16);
  color: #fdba74;
  border-color: rgba(249, 115, 22, 0.42);
}

.mode-apply {
  background: rgba(16, 185, 129, 0.16);
  color: #6ee7b7;
  border-color: rgba(16, 185, 129, 0.42);
}

/* Chronometer Band */
.chronometer-band {
  background: var(--bg-surface);
  border-bottom: 1px solid var(--border-subtle);
}

.chronometer-inner {
  max-width: 1220px;
  margin: 0 auto;
  padding: 18px 20px;
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
  gap: 20px;
  align-items: stretch;
}

.clock-cluster {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 18px;
  flex-wrap: wrap;
  padding-right: 20px;
  border-right: 1px solid var(--border-subtle);
}

.clock-readout {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.clock-eyebrow {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--ink-muted);
}

.offset-chip {
  font-size: 11.5px;
  padding: 1px 6px;
  border-radius: 4px;
  background: var(--bg-subtle);
  color: var(--ink-primary);
  text-transform: none;
  letter-spacing: 0;
}

.clock-main {
  display: flex;
  align-items: baseline;
  gap: 12px;
  flex-wrap: wrap;
}

.clock-digits {
  font-size: 29px;
  font-weight: 700;
  letter-spacing: -0.03em;
  line-height: 1.1;
  color: var(--ink-primary);
}

.clock-date {
  font-size: 13.5px;
  color: var(--ink-secondary);
  font-weight: 500;
}

.tz-form {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 250px;
  flex: 1 1 250px;
  max-width: 340px;
}

.tz-label {
  font-size: 12px;
  font-weight: 600;
  color: var(--ink-secondary);
}

.tz-controls {
  display: flex;
  gap: 8px;
}

.tz-controls .select {
  flex: 1;
}

.tz-status {
  font-size: 12.5px;
  color: var(--open-fg);
}

.tz-status-error {
  color: var(--danger-fg);
}

.telemetry-cluster {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 12px;
}

.telemetry-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.telemetry-badges {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.sync-meta {
  font-size: 12px;
  color: var(--ink-muted);
}

.lastrun-grid {
  display: grid;
  grid-template-columns: minmax(150px, 1.8fr) repeat(4, minmax(56px, 1fr));
  gap: 8px;
}

.metric-cell {
  background: var(--bg-canvas);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);
  padding: 7px 10px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.metric-label {
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--ink-muted);
}

.metric-value {
  font-size: 14px;
  font-weight: 700;
  color: var(--ink-primary);
}

.metric-time .metric-value {
  font-size: 12.5px;
  font-weight: 600;
}

.metric-value-danger {
  color: var(--danger-fg);
}

/* Workspace */
.workspace {
  flex: 1;
  width: 100%;
  max-width: 1220px;
  margin: 0 auto;
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.toast-region {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 11px 14px;
  border-radius: var(--radius-md);
  background: var(--open-bg);
  border: 1px solid var(--open-border);
  color: var(--open-fg);
  font-size: 13.5px;
  font-weight: 500;
}

.toast-region-error {
  background: var(--danger-bg);
  border-color: var(--danger-border);
  color: var(--danger-fg);
}

.warnings-panel {
  background: var(--signal-amber-soft);
  border: 1px solid var(--signal-amber-border);
  border-radius: var(--radius-md);
  padding: 13px 16px;
  color: var(--signal-amber);
}

.warnings-head {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 6px;
}

.warnings-title {
  font-size: 13.5px;
  font-weight: 700;
}

.warnings-list {
  padding-left: 20px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 13.5px;
  color: #7c2d12;
}

/* Safety Guidance Strip */
.safety-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.safety-card {
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-left: 3px solid var(--border-strong);
  border-radius: var(--radius-md);
  padding: 12px 15px;
}

.safety-card-caution {
  border-left-color: var(--signal-amber);
}

.safety-card-info {
  border-left-color: var(--sched-fg);
}

.safety-heading {
  font-size: 13px;
  font-weight: 700;
  color: var(--ink-primary);
  margin-bottom: 3px;
}

.safety-body {
  font-size: 13px;
  color: var(--ink-secondary);
  line-height: 1.45;
}

/* Toolbar */
.toolbar {
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.toolbar-top {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.search-box {
  position: relative;
  flex: 1 1 280px;
}

.search-icon {
  position: absolute;
  left: 11px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--ink-muted);
  pointer-events: none;
}

.input-search {
  padding-left: 34px;
}

.toolbar-select-group {
  flex: 0 1 220px;
  min-width: 190px;
}

.toolbar-bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.type-pills {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.filter-chip {
  min-height: 30px;
  padding: 0 11px;
  border-radius: 999px;
  border: 1px solid var(--border-subtle);
  background: var(--bg-canvas);
  color: var(--ink-secondary);
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 140ms ease, border-color 140ms ease, color 140ms ease;
}

.filter-chip:hover {
  border-color: var(--border-strong);
  color: var(--ink-primary);
}

.filter-chip.is-active {
  background: var(--bg-topbar);
  border-color: var(--bg-topbar);
  color: var(--ink-inverse);
}

.policy-summary {
  font-size: 12.5px;
  color: var(--ink-muted);
}

/* Policy List */
.policy-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.policy-row {
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  padding: 15px 16px;
  box-shadow: var(--shadow-card);
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) minmax(260px, 1.1fr) auto;
  gap: 16px;
  align-items: center;
}

.policy-row-scheduled {
  border-left: 3px solid var(--sched-bar);
}

.policy-row-readonly {
  background: #fafbfd;
}

.policy-identity {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.policy-title-line {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.policy-name {
  font-size: 15px;
  font-weight: 700;
  color: var(--ink-primary);
  overflow-wrap: anywhere;
}

.policy-desc {
  font-size: 13px;
  color: var(--ink-secondary);
  overflow-wrap: anywhere;
}

.policy-meta-line {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.policy-id {
  font-size: 11.5px;
  color: var(--ink-muted);
}

.policy-schedule-col {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.schedule-text-line {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.schedule-summary-text {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--ink-primary);
}

.schedule-summary-none {
  color: var(--ink-muted);
  font-weight: 500;
}

.schedule-date-range {
  font-size: 11.5px;
  color: var(--ink-muted);
}

.policy-actions-col {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 6px;
}

.readonly-hint {
  font-size: 11.5px;
  color: var(--ink-muted);
  text-align: right;
  max-width: 170px;
}

/* 7x24 Chronometer SVG Strip */
.strip-host {
  width: 100%;
}

.strip-svg {
  display: block;
  width: 100%;
  height: auto;
}

.strip-track {
  fill: #edf1f6;
  stroke: #d4dde8;
  stroke-width: 1;
}

.strip-divider {
  stroke: #d0dae6;
  stroke-width: 1;
}

.strip-active {
  fill: var(--sched-bar);
  opacity: 0.88;
}

.strip-active-weekend {
  fill: #3b63c4;
}

.strip-now {
  stroke: var(--signal-needle);
  stroke-width: 2;
}

.strip-now-dot {
  fill: var(--signal-needle);
}

.strip-day-label {
  fill: #5d6e84;
  font-family: var(--font-mono);
  font-size: 9.5px;
  font-weight: 600;
  text-anchor: middle;
}

.strip-day-label-today {
  fill: var(--signal-amber);
  font-weight: 700;
}

/* Empty & Orphaned Sections */
.empty-state {
  background: var(--bg-surface);
  border: 1px dashed var(--border-strong);
  border-radius: var(--radius-md);
  padding: 36px 20px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}

.empty-title {
  font-size: 16px;
  font-weight: 700;
}

.empty-copy {
  font-size: 13.5px;
  color: var(--ink-secondary);
  max-width: 440px;
}

.orphaned-section {
  background: var(--bg-surface);
  border: 1px solid var(--signal-amber-border);
  border-radius: var(--radius-md);
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.section-heading {
  font-size: 14.5px;
  font-weight: 700;
  color: var(--ink-primary);
}

.section-sub {
  font-size: 13px;
  color: var(--ink-secondary);
  margin-top: 2px;
}

.orphaned-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.orphaned-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  padding: 10px 12px;
  background: var(--bg-canvas);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);
}

.orphaned-meta {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

/* Footer */
.app-footer {
  border-top: 1px solid var(--border-subtle);
  background: var(--bg-surface);
  margin-top: 24px;
}

.footer-inner {
  max-width: 1220px;
  margin: 0 auto;
  padding: 14px 20px;
  display: flex;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  font-size: 12.5px;
  color: var(--ink-muted);
}

/* Dialog */
.dialog {
  width: min(640px, calc(100vw - 24px));
  max-height: calc(100vh - 32px);
  padding: 0;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-lg);
  background: var(--bg-surface);
  color: var(--ink-primary);
  box-shadow: var(--shadow-dialog);
}

.dialog::backdrop {
  background: rgba(19, 26, 36, 0.55);
}

.dialog-shell {
  display: flex;
  flex-direction: column;
  max-height: calc(100vh - 34px);
}

.dialog-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 18px 20px 14px;
  border-bottom: 1px solid var(--border-subtle);
}

.dialog-title-group {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}

.dialog-badges {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.dialog-title {
  font-size: 18px;
  font-weight: 700;
  letter-spacing: -0.02em;
  overflow-wrap: anywhere;
}

.dialog-sub {
  font-size: 12px;
  color: var(--ink-muted);
  overflow-wrap: anywhere;
}

.editor-note {
  margin: 14px 20px 0;
  padding: 10px 12px;
  border-radius: var(--radius-sm);
  font-size: 13px;
  line-height: 1.45;
  border: 1px solid var(--border-subtle);
  background: var(--bg-subtle);
  color: var(--ink-secondary);
}

.editor-note-caution {
  background: var(--signal-amber-soft);
  border-color: var(--signal-amber-border);
  color: #7c2d12;
}

.editor-note-info {
  background: var(--sched-bg);
  border-color: var(--sched-border);
  color: #1e3a8a;
}

.dialog-body {
  padding: 16px 20px 20px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.fieldset {
  border: none;
  padding: 0;
  margin: 0;
}

.fieldset-legend {
  font-size: 13px;
  font-weight: 700;
  color: var(--ink-primary);
  margin-bottom: 8px;
}

.preset-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.preset-option {
  position: relative;
  cursor: pointer;
}

.preset-radio {
  position: absolute;
  opacity: 0;
  width: 1px;
  height: 1px;
}

.preset-card {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 11px 12px;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  background: var(--bg-surface);
  transition: border-color 140ms ease, background-color 140ms ease;
}

.preset-radio:checked + .preset-card {
  border-color: var(--sched-fg);
  background: var(--sched-bg);
  box-shadow: inset 0 0 0 1px var(--sched-fg);
}

.preset-radio:focus-visible + .preset-card {
  outline: 2px solid var(--sched-fg);
  outline-offset: 2px;
}

.preset-title {
  font-size: 13.5px;
  font-weight: 700;
  color: var(--ink-primary);
}

.preset-desc {
  font-size: 12px;
  color: var(--ink-secondary);
}

.custom-panel {
  background: var(--bg-canvas);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.custom-section {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.custom-row-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.quick-days {
  display: flex;
  gap: 8px;
}

.day-grid {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 6px;
}

.day-pill {
  position: relative;
  cursor: pointer;
}

.day-pill input {
  position: absolute;
  opacity: 0;
  width: 1px;
  height: 1px;
}

.day-pill span {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 36px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-strong);
  background: var(--bg-surface);
  font-size: 13px;
  font-weight: 600;
  color: var(--ink-secondary);
  user-select: none;
  transition: background-color 120ms ease, border-color 120ms ease, color 120ms ease;
}

.day-pill input:checked + span {
  background: var(--sched-bar);
  border-color: var(--sched-bar);
  color: #ffffff;
}

.day-pill input:focus-visible + span {
  outline: 2px solid var(--sched-fg);
  outline-offset: 2px;
}

.two-col {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.overnight-note {
  padding: 9px 11px;
  border-radius: var(--radius-sm);
  background: var(--sched-bg);
  border: 1px solid var(--sched-border);
  color: #1e3a8a;
  font-size: 12.5px;
  line-height: 1.45;
}

.date-actions {
  display: flex;
  justify-content: flex-end;
  margin-top: -6px;
}

.preview-card {
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  padding: 12px 14px;
  background: var(--bg-surface);
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.preview-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.preview-label {
  display: block;
  font-size: 11.5px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--ink-muted);
}

.preview-summary {
  font-size: 13px;
  font-weight: 600;
  color: var(--ink-primary);
  margin-top: 2px;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding-top: 6px;
  border-top: 1px solid var(--border-subtle);
}

/* Responsive Breakpoints */
@media (max-width: 980px) {
  .chronometer-inner {
    grid-template-columns: 1fr;
  }

  .clock-cluster {
    padding-right: 0;
    padding-bottom: 16px;
    border-right: none;
    border-bottom: 1px solid var(--border-subtle);
  }

  .policy-row {
    grid-template-columns: minmax(0, 1fr) auto;
  }

  .policy-schedule-col {
    grid-column: 1 / -1;
    order: 3;
    padding-top: 10px;
    border-top: 1px solid var(--bg-subtle);
  }
}

@media (max-width: 680px) {
  .safety-grid,
  .preset-grid,
  .two-col {
    grid-template-columns: 1fr;
  }

  .lastrun-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .metric-time {
    grid-column: 1 / -1;
  }

  .policy-row {
    grid-template-columns: 1fr;
  }

  .policy-actions-col {
    align-items: stretch;
  }

  .readonly-hint {
    text-align: left;
    max-width: none;
  }

  .day-grid {
    gap: 4px;
  }

  .day-pill span {
    font-size: 12px;
  }
}

@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    transition: none !important;
    animation: none !important;
  }
}
`;

export const dashboardJs = `(() => {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const DEFAULT_OFFSET = 7;
  const DEFAULT_TITLE = document.title;
  const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const DAY_TINY = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
  const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  // In-memory only session state (never persisted to storage or cookies)
  let operatorToken = null;
  let request = null;
  let appState = null;
  let lastSyncedAt = null;
  let lastLocalSaveAt = null;
  let clockTimerId = null;
  let activeTypeFilter = 'all';
  let activeScheduleFilter = 'all';
  let searchQuery = '';
  let editingPolicyId = null;
  let returnFocusEl = null;

  const $ = (id) => document.getElementById(id);

  const els = {
    authView: $('auth-view'),
    authForm: $('auth-form'),
    tokenInput: $('token-input'),
    tokenToggleBtn: $('token-toggle-btn'),
    authError: $('auth-error'),
    authSubmit: $('auth-submit'),

    appView: $('app-view'),
    dashboardTitle: $('dashboard-title'),
    accountId: $('account-id'),
    modeBadge: $('mode-badge'),
    refreshBtn: $('refresh-btn'),
    logoutBtn: $('logout-btn'),

    liveOffsetChip: $('live-offset-chip'),
    liveTime: $('live-time'),
    liveDate: $('live-date'),
    configForm: $('config-form'),
    tzSelect: $('tz-select'),
    tzSaveBtn: $('tz-save-btn'),
    configStatus: $('config-status'),

    accessBadge: $('access-badge'),
    syncAge: $('sync-age'),
    lastRunStatus: $('lastrun-status'),
    lastRunAt: $('lastrun-at'),
    lastRunChecked: $('lastrun-checked'),
    lastRunChanged: $('lastrun-changed'),
    lastRunPlanned: $('lastrun-planned'),
    lastRunFailed: $('lastrun-failed'),

    toastRegion: $('toast-region'),
    toastText: $('toast-text'),
    toastDismiss: $('toast-dismiss'),

    warningsPanel: $('warnings-panel'),
    warningsList: $('warnings-list'),

    searchInput: $('search-input'),
    scheduleFilter: $('schedule-filter'),
    typeFilters: $('type-filters'),
    policySummary: $('policy-summary'),
    policyList: $('policy-list'),
    policyEmpty: $('policy-empty'),
    emptyTitle: $('empty-title'),
    emptyCopy: $('empty-copy'),
    clearFiltersBtn: $('clear-filters-btn'),

    orphanedSection: $('orphaned-section'),
    orphanedList: $('orphaned-list'),

    dialog: $('schedule-dialog'),
    dialogTypeBadge: $('dialog-type-badge'),
    dialogLiveBadge: $('dialog-live-badge'),
    dialogTitle: $('dialog-title'),
    dialogPolicyMeta: $('dialog-policy-meta'),
    dialogCloseBtn: $('dialog-close-btn'),
    editorSafetyNote: $('editor-safety-note'),
    scheduleForm: $('schedule-form'),
    customFields: $('custom-fields'),
    dayCheckboxes: $('day-checkboxes'),
    customStart: $('custom-start'),
    customEnd: $('custom-end'),
    overnightNote: $('overnight-note'),
    customStartDate: $('custom-start-date'),
    customEndDate: $('custom-end-date'),
    clearDatesBtn: $('clear-dates-btn'),
    previewSummary: $('preview-summary'),
    previewNowBadge: $('preview-now-badge'),
    previewStripHost: $('preview-strip-host'),
    editorError: $('editor-error'),
    dialogCancelBtn: $('dialog-cancel-btn'),
    dialogSaveBtn: $('dialog-save-btn'),
  };

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function isValidOffset(value) {
    return typeof value === 'number' && Number.isFinite(value) && value >= -12 && value <= 14 && Number.isInteger(value * 4);
  }

  function formatOffset(offset) {
    const safe = isValidOffset(offset) ? offset : DEFAULT_OFFSET;
    const sign = safe < 0 ? '-' : '+';
    const abs = Math.abs(safe);
    const hours = Math.floor(abs);
    const mins = Math.round((abs - hours) * 60);
    return 'UTC' + sign + pad2(hours) + ':' + pad2(mins);
  }

  function normalizeTime(value) {
    if (typeof value !== 'string') return null;
    const m = /^([01]?\\d|2[0-3]):([0-5]\\d)(?::[0-5]\\d)?$/.exec(value.trim());
    if (!m) return null;
    return pad2(Number(m[1])) + ':' + m[2];
  }

  function isValidDateStr(value) {
    if (typeof value !== 'string' || !/^\\d{4}-\\d{2}-\\d{2}$/.test(value)) return false;
    const d = new Date(value + 'T00:00:00Z');
    return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === value;
  }

  function timeToMinutes(hhmm) {
    const parts = hhmm.split(':');
    return Number(parts[0]) * 60 + Number(parts[1]);
  }

  function desiredState(schedule, offset, nowMs) {
    if (!schedule || schedule.type === 'none') return null;
    const safeOffset = isValidOffset(offset) ? offset : DEFAULT_OFFSET;
    const local = new Date(nowMs + safeOffset * 3600000);
    const day = local.getUTCDay();
    const hhmm = local.toISOString().slice(11, 16);
    if (schedule.type === 'weekend') return day === 0 || day === 6;
    if (schedule.type === 'work-hours') {
      return day >= 1 && day <= 5 && hhmm >= '09:00' && hhmm < '17:00';
    }
    if (schedule.type === 'custom') {
      if (!Array.isArray(schedule.days) || !schedule.start || !schedule.end) return null;
      const overnight = schedule.start > schedule.end;
      const afterMidnight = overnight && hhmm < schedule.end;
      if (!(hhmm >= schedule.start && (overnight || hhmm < schedule.end)) && !afterMidnight) {
        return false;
      }
      if (afterMidnight) local.setUTCDate(local.getUTCDate() - 1);
      const date = local.toISOString().slice(0, 10);
      return (
        schedule.days.includes(local.getUTCDay()) &&
        (!schedule.startDate || date >= schedule.startDate) &&
        (!schedule.endDate || date <= schedule.endDate)
      );
    }
    return null;
  }

  function formatDays(days) {
    if (!Array.isArray(days) || days.length === 0) return 'No days';
    const sorted = Array.from(new Set(days)).sort((a, b) => a - b);
    if (sorted.length === 7) return 'Every day';
    if (sorted.length === 5 && sorted[0] === 1 && sorted[4] === 5) return 'Mon-Fri';
    if (sorted.length === 2 && sorted[0] === 0 && sorted[1] === 6) return 'Sat-Sun';
    return sorted.map((d) => DAY_SHORT[d] || '').join(', ');
  }

  function describeSchedule(schedule, offset) {
    const tz = formatOffset(offset);
    if (!schedule || schedule.type === 'none') {
      return { primary: 'Unscheduled (untouched by cron)', dates: '', overnight: false };
    }
    if (schedule.type === 'work-hours') {
      return { primary: 'Work hours: Mon-Fri, 09:00-17:00 (' + tz + ')', dates: '', overnight: false };
    }
    if (schedule.type === 'weekend') {
      return { primary: 'Weekend: Sat-Sun, all day (' + tz + ')', dates: '', overnight: false };
    }
    if (schedule.type === 'custom') {
      const overnight = Boolean(schedule.start && schedule.end && schedule.start > schedule.end);
      const primary =
        formatDays(schedule.days) +
        ' · ' +
        schedule.start +
        '-' +
        schedule.end +
        (overnight ? ' (overnight)' : '') +
        ' · ' +
        tz;
      let dates = '';
      if (schedule.startDate && schedule.endDate) {
        dates = 'Dates: ' + schedule.startDate + ' to ' + schedule.endDate;
      } else if (schedule.startDate) {
        dates = 'From ' + schedule.startDate;
      } else if (schedule.endDate) {
        dates = 'Until ' + schedule.endDate;
      }
      return { primary, dates, overnight };
    }
    return { primary: 'Unscheduled', dates: '', overnight: false };
  }

  function typeLabel(type) {
    if (type === 'access') return 'Access';
    if (type === 'http') return 'Gateway HTTP';
    if (type === 'dns') return 'Gateway DNS';
    if (type === 'l4') return 'Gateway L4';
    return 'Gateway';
  }

  function liveStateDescriptor(policy) {
    if (policy.type === 'access') {
      if (policy.enabled === true) return { label: 'Open', cls: 'pill-open', title: 'No scheduler deny binding attached' };
      if (policy.enabled === false) return { label: 'Denied', cls: 'pill-danger', title: 'Dedicated scheduler deny binding attached' };
      return { label: 'Unknown', cls: 'pill-neutral', title: 'Access policy state unavailable' };
    }
    if (policy.enabled === true) return { label: 'Enabled', cls: 'pill-open', title: 'Gateway rule is currently enabled' };
    if (policy.enabled === false) return { label: 'Disabled', cls: 'pill-neutral', title: 'Gateway rule is currently disabled' };
    return { label: 'Unknown', cls: 'pill-neutral', title: 'Gateway rule state unavailable' };
  }

  function formatLocalTimestamp(isoString, offset) {
    const parsed = new Date(isoString);
    if (!Number.isFinite(parsed.getTime())) return isoString;
    const safeOffset = isValidOffset(offset) ? offset : DEFAULT_OFFSET;
    const shifted = new Date(parsed.getTime() + safeOffset * 3600000);
    const yyyy = shifted.getUTCFullYear();
    const mm = pad2(shifted.getUTCMonth() + 1);
    const dd = pad2(shifted.getUTCDate());
    const hh = pad2(shifted.getUTCHours());
    const mi = pad2(shifted.getUTCMinutes());
    return yyyy + '-' + mm + '-' + dd + ' ' + hh + ':' + mi;
  }

  function formatRelativeAge(timestampMs) {
    if (!timestampMs) return '';
    const diffSec = Math.max(0, Math.floor((Date.now() - timestampMs) / 1000));
    if (diffSec < 10) return 'just now';
    if (diffSec < 60) return diffSec + 's ago';
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return diffMin + 'm ago';
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return diffHr + 'h ago';
    return Math.floor(diffHr / 24) + 'd ago';
  }

  function svgEl(tag, attrs) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      node.setAttribute(k, String(v));
    }
    return node;
  }

  function buildWeeklyStrip(schedule, offset, nowMs) {
    const dayW = 48;
    const totalW = dayW * 7;
    const trackY = 3;
    const trackH = 14;
    const svg = svgEl('svg', {
      viewBox: '0 0 ' + totalW + ' 32',
      class: 'strip-svg',
      'aria-hidden': 'true',
      focusable: 'false',
    });

    svg.appendChild(svgEl('rect', {
      x: 0.5,
      y: trackY,
      width: totalW - 1,
      height: trackH,
      rx: 3,
      class: 'strip-track',
    }));

    const segments = [];
    if (schedule && schedule.type === 'weekend') {
      segments.push({ day: 0, start: 0, end: 1440, cls: 'strip-active strip-active-weekend' });
      segments.push({ day: 6, start: 0, end: 1440, cls: 'strip-active strip-active-weekend' });
    } else if (schedule && schedule.type === 'work-hours') {
      for (let d = 1; d <= 5; d++) {
        segments.push({ day: d, start: 540, end: 1020, cls: 'strip-active' });
      }
    } else if (schedule && schedule.type === 'custom' && Array.isArray(schedule.days) && schedule.start && schedule.end) {
      const startMin = timeToMinutes(schedule.start);
      const endMin = timeToMinutes(schedule.end);
      if (startMin !== endMin) {
        for (const d of schedule.days) {
          if (d < 0 || d > 6) continue;
          if (startMin < endMin) {
            segments.push({ day: d, start: startMin, end: endMin, cls: 'strip-active' });
          } else {
            segments.push({ day: d, start: startMin, end: 1440, cls: 'strip-active' });
            segments.push({ day: (d + 1) % 7, start: 0, end: endMin, cls: 'strip-active' });
          }
        }
      }
    }

    for (const seg of segments) {
      const x = seg.day * dayW + (seg.start / 1440) * dayW;
      const w = Math.max(1.5, ((seg.end - seg.start) / 1440) * dayW);
      svg.appendChild(svgEl('rect', {
        x: x.toFixed(2),
        y: trackY + 1,
        width: w.toFixed(2),
        height: trackH - 2,
        rx: 1.5,
        class: seg.cls,
      }));
    }

    for (let d = 1; d < 7; d++) {
      const dx = d * dayW;
      svg.appendChild(svgEl('line', {
        x1: dx,
        y1: trackY,
        x2: dx,
        y2: trackY + trackH,
        class: 'strip-divider',
      }));
    }

    const safeOffset = isValidOffset(offset) ? offset : DEFAULT_OFFSET;
    const local = new Date(nowMs + safeOffset * 3600000);
    const today = local.getUTCDay();
    const nowMin = local.getUTCHours() * 60 + local.getUTCMinutes();
    const nowX = today * dayW + (nowMin / 1440) * dayW;

    for (let d = 0; d < 7; d++) {
      const label = svgEl('text', {
        x: (d * dayW + dayW / 2).toFixed(1),
        y: 29,
        class: d === today ? 'strip-day-label strip-day-label-today' : 'strip-day-label',
      });
      label.textContent = DAY_TINY[d];
      svg.appendChild(label);
    }

    svg.appendChild(svgEl('line', {
      x1: nowX.toFixed(2),
      y1: 0.5,
      x2: nowX.toFixed(2),
      y2: trackY + trackH + 2.5,
      class: 'strip-now',
    }));
    svg.appendChild(svgEl('circle', {
      cx: nowX.toFixed(2),
      cy: 2.2,
      r: 2,
      class: 'strip-now-dot',
    }));

    return svg;
  }

  function populateTimezoneOptions() {
    els.tzSelect.replaceChildren();
    for (let quarters = -48; quarters <= 56; quarters++) {
      const offset = quarters / 4;
      const opt = document.createElement('option');
      opt.value = String(offset);
      opt.textContent = formatOffset(offset) + (offset === DEFAULT_OFFSET ? ' (Default)' : '');
      els.tzSelect.appendChild(opt);
    }
  }

  function showToast(message, isError) {
    els.toastText.textContent = message;
    els.toastRegion.classList.toggle('toast-region-error', Boolean(isError));
    els.toastRegion.hidden = false;
  }

  function hideToast() {
    els.toastRegion.hidden = true;
    els.toastText.textContent = '';
  }

  function showAuthError(message) {
    els.authError.textContent = message;
    els.authError.hidden = false;
  }

  function clearAuthError() {
    els.authError.textContent = '';
    els.authError.hidden = true;
  }

  function showConfigStatus(message, isError) {
    els.configStatus.textContent = message;
    els.configStatus.classList.toggle('tz-status-error', Boolean(isError));
    els.configStatus.hidden = false;
  }

  function showEditorError(message) {
    els.editorError.textContent = message;
    els.editorError.hidden = false;
  }

  function clearEditorError() {
    els.editorError.textContent = '';
    els.editorError.hidden = true;
  }

  async function apiRequest(path, options) {
    const current = new AbortController();
    request = current;
    try {
      const data = await fetchJson(path, options, current.signal);
      if (current.signal.aborted) throw new Error('Session locked.');
      return data;
    } catch (error) {
      if (current.signal.aborted) {
        const cancelled = new Error('Session locked.');
        cancelled.name = 'AbortError';
        throw cancelled;
      }
      throw error;
    } finally {
      if (request === current) request = null;
    }
  }

  async function fetchJson(path, options, signal) {
    if (!operatorToken) {
      const err = new Error('Session is locked. Enter your operator token.');
      err.status = 401;
      throw err;
    }
    const headers = { Authorization: 'Bearer ' + operatorToken };
    const fetchOpts = {
      method: options.method || 'GET', headers, cache: 'no-store', credentials: 'omit',
      mode: 'same-origin', redirect: 'error', signal,
    };
    if (options.body !== undefined) {
      headers['Content-Type'] = 'application/json';
      fetchOpts.body = JSON.stringify(options.body);
    }
    let response;
    try {
      response = await fetch(path, fetchOpts);
    } catch {
      const netErr = new Error('Network error reaching the scheduler Worker. Check your connection and try again.');
      netErr.status = 0;
      throw netErr;
    }
    let data = null;
    try {
      data = await response.json();
    } catch {
      data = null;
    }
    if (!response.ok) {
      const msg =
        data && typeof data.error === 'string' && data.error.trim()
          ? data.error
          : 'Request failed with HTTP ' + response.status + '.';
      const err = new Error(msg);
      err.status = response.status;
      throw err;
    }
    return data;
  }

  function lockSession(message) {
    request?.abort();
    request = null;
    operatorToken = null;
    appState = null;
    returnFocusEl = null;
    document.title = DEFAULT_TITLE;
    els.dashboardTitle.textContent = DEFAULT_TITLE;
    lastSyncedAt = null;
    lastLocalSaveAt = null;
    editingPolicyId = null;
    if (clockTimerId !== null) {
      clearInterval(clockTimerId);
      clockTimerId = null;
    }
    if (els.dialog.open) els.dialog.close();
    els.policyList.replaceChildren();
    els.orphanedList.replaceChildren();
    els.warningsList.replaceChildren();
    els.warningsPanel.hidden = true;
    els.orphanedSection.hidden = true;
    hideToast();
    els.configStatus.hidden = true;
    els.appView.hidden = true;
    els.authView.hidden = false;
    els.tokenInput.value = '';
    els.tokenInput.type = 'password';
    els.tokenToggleBtn.textContent = 'Show';
    els.tokenToggleBtn.setAttribute('aria-pressed', 'false');
    if (message) {
      showAuthError(message);
    } else {
      clearAuthError();
    }
    els.tokenInput.focus();
  }

  function updateClockReadout() {
    if (!appState) return;
    const offset = isValidOffset(appState.timezoneOffset) ? appState.timezoneOffset : DEFAULT_OFFSET;
    const now = Date.now();
    const local = new Date(now + offset * 3600000);
    els.liveOffsetChip.textContent = formatOffset(offset);
    els.liveTime.textContent =
      pad2(local.getUTCHours()) + ':' + pad2(local.getUTCMinutes()) + ':' + pad2(local.getUTCSeconds());
    els.liveDate.textContent =
      DAY_SHORT[local.getUTCDay()] +
      ', ' +
      pad2(local.getUTCDate()) +
      ' ' +
      MONTH_SHORT[local.getUTCMonth()] +
      ' ' +
      local.getUTCFullYear();

    if (lastLocalSaveAt && (!lastSyncedAt || lastLocalSaveAt > lastSyncedAt)) {
      els.syncAge.textContent = 'Local save ' + formatRelativeAge(lastLocalSaveAt) + ' (KV may lag)';
    } else if (lastSyncedAt) {
      els.syncAge.textContent = 'Synced ' + formatRelativeAge(lastSyncedAt);
    }
  }

  function startClock() {
    if (clockTimerId !== null) clearInterval(clockTimerId);
    let lastMinute = -1;
    const tick = () => {
      updateClockReadout();
      if (!appState) return;
      const currentMinute = Math.floor(Date.now() / 60000);
      const reviewingRow = els.policyList.contains(document.activeElement) || els.orphanedList.contains(document.activeElement);
      if (currentMinute !== lastMinute && !reviewingRow && !request && !els.dialog.open) {
        renderPolicies();
        if (els.dialog.open) updateEditorPreview();
      }
      lastMinute = currentMinute;
    };
    tick();
    clockTimerId = setInterval(tick, 1000);
  }

  function renderHeaderAndTelemetry() {
    if (!appState) return;
    els.accountId.textContent = appState.accountId || '—';
    const title = appState.customerName ? appState.customerName + ' — ' + DEFAULT_TITLE : DEFAULT_TITLE;
    els.dashboardTitle.textContent = title;
    document.title = title;

    const isApply = appState.mode === 'apply';
    els.modeBadge.textContent = isApply ? 'Apply · Enforcing' : 'Preview · Dry Run';
    els.modeBadge.className = 'mode-pill ' + (isApply ? 'mode-apply' : 'mode-preview');

    els.accessBadge.textContent = appState.accessEnabled ? 'Access scheduling enabled' : 'Access scheduling disabled';
    els.accessBadge.className = 'pill ' + (appState.accessEnabled ? 'pill-open' : 'pill-caution');

    const offset = isValidOffset(appState.timezoneOffset) ? appState.timezoneOffset : DEFAULT_OFFSET;
    els.tzSelect.value = String(offset);

    const run = appState.lastRun;
    if (!run) {
      els.lastRunStatus.textContent = 'No cron run yet';
      els.lastRunStatus.className = 'pill pill-neutral';
      els.lastRunAt.textContent = 'Not recorded yet';
      els.lastRunChecked.textContent = '0';
      els.lastRunChanged.textContent = '0';
      els.lastRunPlanned.textContent = '0';
      els.lastRunFailed.textContent = '0';
      els.lastRunFailed.className = 'metric-value mono';
    } else {
      const failedCount = typeof run.failed === 'number' ? run.failed : 0;
      const isErr = failedCount > 0 || String(run.status).toLowerCase() !== 'ok';
      els.lastRunStatus.textContent = isErr ? 'Last run: ' + String(run.status || 'error') : 'Last run: ok';
      els.lastRunStatus.className = 'pill ' + (isErr ? 'pill-danger' : 'pill-open');
      els.lastRunAt.textContent = formatLocalTimestamp(run.at, offset);
      els.lastRunChecked.textContent = String(run.checked ?? 0);
      els.lastRunChanged.textContent = String(run.changed ?? 0);
      els.lastRunPlanned.textContent = String(run.planned ?? 0);
      els.lastRunFailed.textContent = String(failedCount);
      els.lastRunFailed.className = 'metric-value mono' + (failedCount > 0 ? ' metric-value-danger' : '');
    }

    updateClockReadout();
  }

  function renderWarnings() {
    els.warningsList.replaceChildren();
    const warnings = appState && Array.isArray(appState.warnings) ? appState.warnings : [];
    if (!warnings.length) {
      els.warningsPanel.hidden = true;
      return;
    }
    for (const msg of warnings) {
      const li = document.createElement('li');
      li.textContent = String(msg);
      els.warningsList.appendChild(li);
    }
    els.warningsPanel.hidden = false;
  }

  function getPolicySchedule(policyId) {
    if (!appState || !appState.schedules) return { type: 'none' };
    return appState.schedules[policyId] || { type: 'none' };
  }

  function filterPolicies() {
    const all = appState && Array.isArray(appState.policies) ? appState.policies : [];
    const offset = appState ? appState.timezoneOffset : DEFAULT_OFFSET;
    const now = Date.now();
    const q = searchQuery.trim().toLowerCase();

    return all.filter((policy) => {
      if (activeTypeFilter !== 'all' && policy.type !== activeTypeFilter) return false;
      const schedule = getPolicySchedule(policy.id);
      const isScheduled = schedule && schedule.type !== 'none';
      if (activeScheduleFilter === 'scheduled' && !isScheduled) return false;
      if (activeScheduleFilter === 'unscheduled' && isScheduled) return false;
      if (activeScheduleFilter === 'manageable' && !policy.manageable) return false;
      if (activeScheduleFilter === 'in-window' && desiredState(schedule, offset, now) !== true) return false;

      if (q) {
        const hay =
          String(policy.name || '').toLowerCase() +
          ' ' +
          String(policy.description || '').toLowerCase() +
          ' ' +
          String(policy.id || '').toLowerCase() +
          ' ' +
          String(policy.type || '').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function renderPolicies() {
    if (!appState) return;
    const all = Array.isArray(appState.policies) ? appState.policies : [];
    const offset = appState.timezoneOffset;
    const now = Date.now();

    const scheduledTotal = all.filter((p) => {
      const s = getPolicySchedule(p.id);
      return s && s.type !== 'none';
    }).length;

    const filtered = filterPolicies();
    els.policySummary.textContent =
      'Showing ' + filtered.length + ' of ' + all.length + ' policies · ' + scheduledTotal + ' scheduled';

    els.policyList.replaceChildren();

    if (filtered.length === 0) {
      els.policyEmpty.hidden = false;
      if (all.length === 0) {
        els.emptyTitle.textContent = 'No Zero Trust policies returned';
        els.emptyCopy.textContent =
          'No Gateway rules or Access applications were found for this account, or inventory could not be loaded.';
        els.clearFiltersBtn.hidden = true;
      } else {
        els.emptyTitle.textContent = 'No matching policies';
        els.emptyCopy.textContent = 'Adjust your search term or filters to view other policies.';
        els.clearFiltersBtn.hidden = false;
      }
      renderOrphanedSchedules();
      return;
    }

    els.policyEmpty.hidden = true;

    const frag = document.createDocumentFragment();
    for (const policy of filtered) {
      const schedule = getPolicySchedule(policy.id);
      const isScheduled = schedule && schedule.type !== 'none';
      const desired = desiredState(schedule, offset, now);
      const descInfo = describeSchedule(schedule, offset);
      const live = liveStateDescriptor(policy);

      const row = document.createElement('article');
      row.setAttribute('role', 'listitem');
      row.className =
        'policy-row' +
        (isScheduled ? ' policy-row-scheduled' : '') +
        (!policy.manageable ? ' policy-row-readonly' : '');

      // Column 1: Identity & Live/Window Badges
      const idCol = document.createElement('div');
      idCol.className = 'policy-identity';

      const titleLine = document.createElement('div');
      titleLine.className = 'policy-title-line';

      const typeBadge = document.createElement('span');
      typeBadge.className = 'type-badge type-' + policy.type;
      typeBadge.textContent = typeLabel(policy.type);
      titleLine.appendChild(typeBadge);

      const nameEl = document.createElement('h3');
      nameEl.className = 'policy-name';
      nameEl.textContent = policy.name;
      titleLine.appendChild(nameEl);

      idCol.appendChild(titleLine);

      if (policy.description) {
        const descEl = document.createElement('p');
        descEl.className = 'policy-desc';
        descEl.textContent = policy.description;
        idCol.appendChild(descEl);
      }

      const metaLine = document.createElement('div');
      metaLine.className = 'policy-meta-line';

      const livePill = document.createElement('span');
      livePill.className = 'pill ' + live.cls;
      livePill.textContent = live.label;
      livePill.title = live.title;
      metaLine.appendChild(livePill);

      const windowPill = document.createElement('span');
      if (desired === true) {
        windowPill.className = 'pill pill-scheduled';
        windowPill.textContent = 'In window';
      } else if (desired === false) {
        windowPill.className = 'pill pill-neutral';
        windowPill.textContent = 'Outside window';
      } else {
        windowPill.className = 'pill pill-neutral';
        windowPill.textContent = 'Unscheduled';
      }
      metaLine.appendChild(windowPill);

      if (policy.manageable && desired !== null && policy.enabled !== null && policy.enabled !== desired) {
        const driftPill = document.createElement('span');
        driftPill.className = 'pill pill-caution';
        driftPill.textContent = appState.mode === 'apply' ? 'Pending next cron' : 'Planned (preview)';
        metaLine.appendChild(driftPill);
      }

      if (!policy.manageable) {
        const roPill = document.createElement('span');
        roPill.className = 'pill pill-caution';
        roPill.textContent = 'Not eligible';
        metaLine.appendChild(roPill);
      }

      const idCode = document.createElement('code');
      idCode.className = 'policy-id mono';
      idCode.textContent = policy.id;
      metaLine.appendChild(idCode);

      idCol.appendChild(metaLine);
      row.appendChild(idCol);

      // Column 2: Schedule summary + 7x24 Chronometer Strip
      const schedCol = document.createElement('div');
      schedCol.className = 'policy-schedule-col';

      const schedTextLine = document.createElement('div');
      schedTextLine.className = 'schedule-text-line';

      const schedSummary = document.createElement('span');
      schedSummary.className = 'schedule-summary-text' + (isScheduled ? '' : ' schedule-summary-none');
      schedSummary.textContent = descInfo.primary;
      schedTextLine.appendChild(schedSummary);

      if (descInfo.dates) {
        const dateSpan = document.createElement('span');
        dateSpan.className = 'schedule-date-range mono';
        dateSpan.textContent = descInfo.dates;
        schedTextLine.appendChild(dateSpan);
      }

      schedCol.appendChild(schedTextLine);

      const stripHost = document.createElement('div');
      stripHost.className = 'strip-host';
      stripHost.appendChild(buildWeeklyStrip(schedule, offset, now));
      schedCol.appendChild(stripHost);

      row.appendChild(schedCol);

      // Column 3: Actions
      const actionCol = document.createElement('div');
      actionCol.className = 'policy-actions-col';

      if (policy.manageable) {
        const editBtn = document.createElement('button');
        editBtn.type = 'button';
        editBtn.className = isScheduled ? 'btn btn-secondary' : 'btn btn-primary';
        editBtn.textContent = isScheduled ? 'Edit window' : 'Set window';
        editBtn.setAttribute('aria-label', (isScheduled ? 'Edit schedule for ' : 'Set schedule for ') + policy.name);
        editBtn.addEventListener('click', () => openScheduleEditor(policy, editBtn));
        actionCol.appendChild(editBtn);
      } else {
        if (isScheduled) {
          const removeBtn = document.createElement('button');
          removeBtn.type = 'button';
          removeBtn.className = 'btn btn-danger-outline btn-compact';
          removeBtn.textContent = 'Remove schedule';
          removeBtn.addEventListener('click', () => removeScheduleDirectly(policy.id, policy.name, removeBtn));
          actionCol.appendChild(removeBtn);
        }
        const hint = document.createElement('span');
        hint.className = 'readonly-hint';
        hint.textContent =
          policy.type === 'access'
            ? 'Requires reusable policies and no SCIM, OAuth, or destination overrides.'
            : 'Read-only, expiring, or already using a native Cloudflare schedule.';
        actionCol.appendChild(hint);
      }

      row.appendChild(actionCol);
      frag.appendChild(row);
    }

    els.policyList.appendChild(frag);
    renderOrphanedSchedules();
  }

  function renderOrphanedSchedules() {
    els.orphanedList.replaceChildren();
    if (!appState || !appState.schedules) {
      els.orphanedSection.hidden = true;
      return;
    }
    const knownIds = new Set((appState.policies || []).map((p) => p.id));
    const orphaned = Object.entries(appState.schedules).filter(
      ([id, sched]) => !knownIds.has(id) && sched && sched.type !== 'none'
    );
    if (!orphaned.length) {
      els.orphanedSection.hidden = true;
      return;
    }

    const frag = document.createDocumentFragment();
    for (const [id, sched] of orphaned) {
      const row = document.createElement('div');
      row.className = 'orphaned-row';

      const meta = document.createElement('div');
      meta.className = 'orphaned-meta';

      const idEl = document.createElement('code');
      idEl.className = 'mono';
      idEl.textContent = id;
      meta.appendChild(idEl);

      const descEl = document.createElement('span');
      descEl.className = 'policy-desc';
      descEl.textContent = describeSchedule(sched, appState.timezoneOffset).primary;
      meta.appendChild(descEl);

      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'btn btn-danger-outline btn-compact';
      removeBtn.textContent = 'Remove schedule';
      removeBtn.addEventListener('click', () => removeScheduleDirectly(id, id, removeBtn));

      row.appendChild(meta);
      row.appendChild(removeBtn);
      frag.appendChild(row);
    }
    els.orphanedList.appendChild(frag);
    els.orphanedSection.hidden = false;
  }

  async function removeScheduleDirectly(policyId, label, triggerBtn) {
    if (request) {
      showToast('Wait for the current request to finish, then try again.', true);
      return;
    }
    if (!window.confirm('Stop scheduling ' + label + '? This does not restore the current policy state.')) return;
    triggerBtn.disabled = true;
    try {
      const res = await apiRequest('/api/schedules/' + encodeURIComponent(policyId), {
        method: 'PUT',
        body: { type: 'none' },
      });
      if (!res || res.success !== true) {
        throw new Error('Unexpected response from server.');
      }
      if (appState && appState.schedules) {
        delete appState.schedules[policyId];
      }
      lastLocalSaveAt = Date.now();
      renderPolicies();
      updateClockReadout();
      showToast(
        'Removed schedule for ' + label + '. Applied immediately; KV propagation may lag briefly on refresh.',
        false
      );
    } catch (err) {
      if (err.name === 'AbortError') return;
      if (err.status === 401 || err.status === 403) {
        lockSession(err.message);
        return;
      }
      triggerBtn.disabled = false;
      showToast(err.message, true);
    }
  }

  function getSelectedScheduleType() {
    const checked = els.scheduleForm.querySelector('input[name="scheduleType"]:checked');
    return checked ? checked.value : 'none';
  }

  function setSelectedScheduleType(type) {
    const radios = els.scheduleForm.querySelectorAll('input[name="scheduleType"]');
    for (const r of radios) {
      r.checked = r.value === type;
    }
    els.customFields.hidden = type !== 'custom';
  }

  function getSelectedDays() {
    const boxes = els.dayCheckboxes.querySelectorAll('input[name="days"]:checked');
    const days = [];
    for (const b of boxes) {
      const n = Number(b.value);
      if (Number.isInteger(n) && n >= 0 && n <= 6) days.push(n);
    }
    return days.sort((a, b) => a - b);
  }

  function setSelectedDays(days) {
    const set = new Set(days);
    const boxes = els.dayCheckboxes.querySelectorAll('input[name="days"]');
    for (const b of boxes) {
      b.checked = set.has(Number(b.value));
    }
  }

  function buildDraftScheduleFromForm() {
    const type = getSelectedScheduleType();
    if (type === 'none' || type === 'work-hours' || type === 'weekend') {
      return { valid: true, schedule: { type } };
    }
    const days = getSelectedDays();
    if (!days.length) {
      return { valid: false, error: 'Select at least one active day (Sunday through Saturday).' };
    }
    const start = normalizeTime(els.customStart.value);
    const end = normalizeTime(els.customEnd.value);
    if (!start || !end) {
      return { valid: false, error: 'Enter both a start time and an end time in 24-hour HH:MM format.' };
    }
    if (start === end) {
      return { valid: false, error: 'Start time and end time must differ.' };
    }
    const startDateRaw = els.customStartDate.value.trim();
    const endDateRaw = els.customEndDate.value.trim();
    if (startDateRaw && !isValidDateStr(startDateRaw)) {
      return { valid: false, error: 'Start date must be a valid calendar date (YYYY-MM-DD).' };
    }
    if (endDateRaw && !isValidDateStr(endDateRaw)) {
      return { valid: false, error: 'End date must be a valid calendar date (YYYY-MM-DD).' };
    }
    if (startDateRaw && endDateRaw && startDateRaw > endDateRaw) {
      return { valid: false, error: 'End date must not precede start date.' };
    }
    const schedule = { type: 'custom', days, start, end };
    if (startDateRaw) schedule.startDate = startDateRaw;
    if (endDateRaw) schedule.endDate = endDateRaw;
    return { valid: true, schedule };
  }

  function updateEditorPreview() {
    if (!appState) return;
    const type = getSelectedScheduleType();
    els.customFields.hidden = type !== 'custom';

    const startNorm = normalizeTime(els.customStart.value);
    const endNorm = normalizeTime(els.customEnd.value);
    els.overnightNote.hidden = !(type === 'custom' && startNorm && endNorm && startNorm > endNorm);

    const draft = buildDraftScheduleFromForm();
    const offset = appState.timezoneOffset;
    const now = Date.now();

    if (!draft.valid) {
      els.previewSummary.textContent = draft.error;
      els.previewNowBadge.textContent = 'Incomplete';
      els.previewNowBadge.className = 'pill pill-caution';
      els.previewStripHost.replaceChildren(buildWeeklyStrip({ type: 'none' }, offset, now));
      return;
    }

    const desc = describeSchedule(draft.schedule, offset);
    els.previewSummary.textContent = desc.dates ? desc.primary + ' · ' + desc.dates : desc.primary;
    const desired = desiredState(draft.schedule, offset, now);
    if (desired === true) {
      els.previewNowBadge.textContent = 'In window right now';
      els.previewNowBadge.className = 'pill pill-open';
    } else if (desired === false) {
      els.previewNowBadge.textContent = 'Outside window right now';
      els.previewNowBadge.className = 'pill pill-neutral';
    } else {
      els.previewNowBadge.textContent = 'Unscheduled';
      els.previewNowBadge.className = 'pill pill-neutral';
    }
    els.previewStripHost.replaceChildren(buildWeeklyStrip(draft.schedule, offset, now));
  }

  function openScheduleEditor(policy, triggerBtn) {
    editingPolicyId = policy.id;
    returnFocusEl = triggerBtn || null;
    clearEditorError();

    const live = liveStateDescriptor(policy);
    els.dialogTypeBadge.textContent = typeLabel(policy.type);
    els.dialogTypeBadge.className = 'type-badge type-' + policy.type;
    els.dialogLiveBadge.textContent = live.label;
    els.dialogLiveBadge.className = 'pill ' + live.cls;
    els.dialogTitle.textContent = policy.name;
    els.dialogPolicyMeta.textContent = policy.description ? policy.description + ' · ' + policy.id : policy.id;

    if (policy.type === 'access') {
      els.editorSafetyNote.className = 'editor-note editor-note-info';
      els.editorSafetyNote.textContent =
        'Access application window: active hours remove only the dedicated scheduler deny binding; outside the window, that deny binding is attached while existing Access policies stay unchanged.';
    } else {
      els.editorSafetyNote.className = 'editor-note editor-note-caution';
      els.editorSafetyNote.textContent =
        'Gateway rule caution: this rule is enabled during its active window and disabled outside it. Disabling Gateway rules outside their window can weaken security protections.';
    }

    const current = getPolicySchedule(policy.id);
    if (current && current.type === 'custom') {
      setSelectedScheduleType('custom');
      setSelectedDays(Array.isArray(current.days) ? current.days : [1, 2, 3, 4, 5]);
      els.customStart.value = current.start || '09:00';
      els.customEnd.value = current.end || '17:00';
      els.customStartDate.value = current.startDate || '';
      els.customEndDate.value = current.endDate || '';
    } else {
      setSelectedScheduleType(current && current.type ? current.type : 'none');
      setSelectedDays([1, 2, 3, 4, 5]);
      els.customStart.value = '09:00';
      els.customEnd.value = '17:00';
      els.customStartDate.value = '';
      els.customEndDate.value = '';
    }

    els.dialogSaveBtn.disabled = false;
    els.dialogSaveBtn.textContent = 'Save schedule';
    updateEditorPreview();
    els.dialog.showModal();
  }

  function closeScheduleEditor() {
    editingPolicyId = null;
    if (els.dialog.open) els.dialog.close();
    if (returnFocusEl?.isConnected) returnFocusEl.focus();
    else els.searchInput.focus();
    returnFocusEl = null;
  }

  async function loadState(isInitial) {
    els.refreshBtn.disabled = true;
    try {
      const data = await apiRequest('/api/state', { method: 'GET' });
      appState = {
        accountId: typeof data.accountId === 'string' ? data.accountId : '',
        customerName: typeof data.customerName === 'string' ? data.customerName.trim() : '',
        timezoneOffset: isValidOffset(data.timezoneOffset) ? data.timezoneOffset : DEFAULT_OFFSET,
        mode: data.mode === 'apply' ? 'apply' : 'preview',
        accessEnabled: Boolean(data.accessEnabled),
        lastRun: data.lastRun && typeof data.lastRun === 'object' ? data.lastRun : null,
        policies: Array.isArray(data.policies) ? data.policies : [],
        schedules: data.schedules && typeof data.schedules === 'object' ? Object.assign({}, data.schedules) : {},
        warnings: Array.isArray(data.warnings) ? data.warnings : [],
      };
      lastSyncedAt = Date.now();
      renderHeaderAndTelemetry();
      renderWarnings();
      renderPolicies();
      if (isInitial) {
        els.authView.hidden = true;
        els.appView.hidden = false;
        els.tokenInput.value = '';
        startClock();
      } else {
        showToast('Refreshed state from Cloudflare.', false);
      }
    } finally {
      els.refreshBtn.disabled = false;
    }
  }

  // Event Listeners
  els.tokenToggleBtn.addEventListener('click', () => {
    const showing = els.tokenInput.type === 'text';
    els.tokenInput.type = showing ? 'password' : 'text';
    els.tokenToggleBtn.textContent = showing ? 'Show' : 'Hide';
    els.tokenToggleBtn.setAttribute('aria-pressed', showing ? 'false' : 'true');
  });

  els.authForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (request) return;
    clearAuthError();
    const candidate = els.tokenInput.value.trim();
    if (!candidate) {
      showAuthError('Enter your operator Bearer token.');
      els.tokenInput.focus();
      return;
    }
    if (/\\s/.test(candidate)) {
      showAuthError('Operator token cannot contain spaces.');
      els.tokenInput.focus();
      return;
    }
    els.authSubmit.disabled = true;
    els.authSubmit.textContent = 'Unlocking…';
    operatorToken = candidate;
    try {
      await loadState(true);
    } catch (err) {
      if (err.name === 'AbortError') return;
      operatorToken = null;
      showAuthError(err.message || 'Could not authenticate with the scheduler API.');
      els.tokenInput.focus();
    } finally {
      els.authSubmit.disabled = false;
      els.authSubmit.textContent = 'Unlock console';
    }
  });

  els.refreshBtn.addEventListener('click', async () => {
    if (request) {
      showToast('Wait for the current request to finish, then try again.', true);
      return;
    }
    try {
      await loadState(false);
    } catch (err) {
      if (err.name === 'AbortError') return;
      if (err.status === 401 || err.status === 403) {
        lockSession(err.message);
        return;
      }
      showToast(err.message || 'Could not refresh state.', true);
    }
  });

  els.logoutBtn.addEventListener('click', () => {
    lockSession('');
  });

  els.toastDismiss.addEventListener('click', hideToast);

  els.configForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!appState || request) {
      if (request) showConfigStatus('Wait for the current request to finish, then try again.', true);
      return;
    }
    const nextOffset = Number(els.tzSelect.value);
    if (!isValidOffset(nextOffset)) {
      showConfigStatus('Choose a 15-minute UTC offset between -12:00 and +14:00.', true);
      return;
    }
    els.tzSaveBtn.disabled = true;
    els.tzSaveBtn.textContent = 'Saving…';
    try {
      const res = await apiRequest('/api/config', {
        method: 'PUT',
        body: { timezoneOffset: nextOffset },
      });
      if (!res || res.success !== true) {
        throw new Error('Unexpected response saving timezone offset.');
      }
      // Apply immediately to local UI model (avoid stale immediate GET after KV write)
      appState.timezoneOffset = nextOffset;
      lastLocalSaveAt = Date.now();
      renderHeaderAndTelemetry();
      renderPolicies();
      if (els.dialog.open) updateEditorPreview();
      showConfigStatus('Saved ' + formatOffset(nextOffset) + ' locally (KV may lag briefly on refresh).', false);
      showToast('Timezone offset updated to ' + formatOffset(nextOffset) + '. Applied immediately in this view.', false);
    } catch (err) {
      if (err.name === 'AbortError') return;
      if (err.status === 401 || err.status === 403) {
        lockSession(err.message);
        return;
      }
      showConfigStatus(err.message || 'Could not save timezone offset.', true);
    } finally {
      els.tzSaveBtn.disabled = false;
      els.tzSaveBtn.textContent = 'Save offset';
    }
  });

  els.searchInput.addEventListener('input', () => {
    searchQuery = els.searchInput.value;
    renderPolicies();
  });

  els.scheduleFilter.addEventListener('change', () => {
    activeScheduleFilter = els.scheduleFilter.value;
    renderPolicies();
  });

  els.typeFilters.addEventListener('click', (event) => {
    const btn = event.target.closest('button[data-type]');
    if (!btn) return;
    activeTypeFilter = btn.dataset.type || 'all';
    const buttons = els.typeFilters.querySelectorAll('button[data-type]');
    for (const b of buttons) {
      const active = b === btn;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', active ? 'true' : 'false');
    }
    renderPolicies();
  });

  els.clearFiltersBtn.addEventListener('click', () => {
    searchQuery = '';
    els.searchInput.value = '';
    activeScheduleFilter = 'all';
    els.scheduleFilter.value = 'all';
    activeTypeFilter = 'all';
    const buttons = els.typeFilters.querySelectorAll('button[data-type]');
    for (const b of buttons) {
      const active = b.dataset.type === 'all';
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', active ? 'true' : 'false');
    }
    renderPolicies();
  });

  const cancelEditor = () => {
    if (!els.dialogSaveBtn.disabled) closeScheduleEditor();
  };
  els.dialogCloseBtn.addEventListener('click', cancelEditor);
  els.dialogCancelBtn.addEventListener('click', cancelEditor);
  els.dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    cancelEditor();
  });

  els.scheduleForm.addEventListener('change', () => {
    clearEditorError();
    updateEditorPreview();
  });

  els.scheduleForm.addEventListener('input', () => {
    clearEditorError();
    updateEditorPreview();
  });

  els.scheduleForm.addEventListener('click', (event) => {
    const presetBtn = event.target.closest('button[data-day-preset]');
    if (!presetBtn) return;
    const preset = presetBtn.dataset.dayPreset;
    if (preset === 'weekdays') setSelectedDays([1, 2, 3, 4, 5]);
    else if (preset === 'weekend') setSelectedDays([0, 6]);
    else if (preset === 'all') setSelectedDays([0, 1, 2, 3, 4, 5, 6]);
    clearEditorError();
    updateEditorPreview();
  });

  els.clearDatesBtn.addEventListener('click', () => {
    els.customStartDate.value = '';
    els.customEndDate.value = '';
    clearEditorError();
    updateEditorPreview();
  });

  els.scheduleForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!appState || !editingPolicyId) return;
    if (request) {
      showEditorError('Wait for the current request to finish, then try again.');
      return;
    }
    clearEditorError();

    const draft = buildDraftScheduleFromForm();
    if (!draft.valid) {
      showEditorError(draft.error);
      return;
    }

    const policyId = editingPolicyId;
    const policy = (appState.policies || []).find((p) => p.id === policyId);
    const label = policy ? policy.name : policyId;

    els.dialogSaveBtn.disabled = true;
    els.dialogSaveBtn.textContent = 'Saving…';

    try {
      const res = await apiRequest('/api/schedules/' + encodeURIComponent(policyId), {
        method: 'PUT',
        body: draft.schedule,
      });
      if (!res || res.success !== true) {
        throw new Error('Unexpected response saving schedule.');
      }
      // Apply immediately to local UI model (avoid stale immediate GET after KV write)
      if (draft.schedule.type === 'none') {
        delete appState.schedules[policyId];
      } else {
        appState.schedules[policyId] = draft.schedule;
      }
      lastLocalSaveAt = Date.now();
      closeScheduleEditor();
      renderPolicies();
      updateClockReadout();
      showToast(
        (draft.schedule.type === 'none' ? 'Removed schedule for ' : 'Saved schedule for ') +
          label +
          '. Updated immediately; Cloudflare KV may take a few seconds before Refresh reflects it.',
        false
      );
    } catch (err) {
      if (err.name === 'AbortError') return;
      if (err.status === 401 || err.status === 403) {
        lockSession(err.message);
        return;
      }
      showEditorError(err.message || 'Could not save schedule.');
    } finally {
      els.dialogSaveBtn.disabled = false;
      els.dialogSaveBtn.textContent = 'Save schedule';
    }
  });

  populateTimezoneOptions();
  els.tokenInput.focus();
})();
`;
