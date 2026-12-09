export type Schedule =
  | { type: 'none' | 'work-hours' | 'weekend' }
  | { type: 'custom'; days: number[]; start: string; end: string; startDate?: string; endDate?: string };

export const DEFAULT_OFFSET = 7;
export const isOffset = (value: unknown): value is number =>
  typeof value === 'number' && value >= -12 && value <= 14 && Number.isInteger(value * 4);

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

export const isId = (value: unknown): value is string =>
  typeof value === 'string' && /^(?:[a-f0-9]{32}|[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})$/i.test(value);

const isDate = (value: unknown): value is string => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(+date) && date.toISOString().slice(0, 10) === value;
};

const time = (value: unknown) => {
  if (typeof value !== 'string') throw new Error('Enter a start and end time in HH:MM format.');
  const match = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(value);
  if (!match) throw new Error('Enter a start and end time in HH:MM format.');
  return `${match[1].padStart(2, '0')}:${match[2]}`;
};

export function parseSchedule(value: unknown): Schedule {
  if (!isRecord(value)) throw new Error('A schedule object is required.');
  const { type } = value;
  if (type === 'none' || type === 'weekend' || type === 'work-hours') return { type };
  if (type !== 'custom') throw new Error('Unknown schedule type.');
  const { days, startDate, endDate } = value;
  if (!Array.isArray(days) || !days.length || days.length > 7 ||
      !days.every(day => Number.isInteger(day) && day >= 0 && day <= 6)) {
    throw new Error('Select at least one valid day (Sunday=0 through Saturday=6).');
  }
  const start = time(value.start);
  const end = time(value.end);
  if (start === end) throw new Error('Start and end time must differ.');
  if (startDate !== undefined && !isDate(startDate) || endDate !== undefined && !isDate(endDate)) {
    throw new Error('Enter valid calendar dates in YYYY-MM-DD format.');
  }
  if (startDate && endDate && startDate > endDate) throw new Error('End date must not precede start date.');
  return { type, days: [...new Set<number>(days)].sort(), start, end,
    ...(startDate && { startDate }), ...(endDate && { endDate }) };
}

// An overnight window belongs to the local date on which it starts.
export function desiredState(schedule: Schedule, offset: number, now: number): boolean | null {
  const local = new Date(now + offset * 3_600_000);
  const day = local.getUTCDay();
  const hhmm = local.toISOString().slice(11, 16);
  switch (schedule.type) {
    case 'none': return null;
    case 'weekend': return day === 0 || day === 6;
    case 'work-hours': return day >= 1 && day <= 5 && hhmm >= '09:00' && hhmm < '17:00';
    case 'custom': {
      const overnight = schedule.start > schedule.end;
      const afterMidnight = overnight && hhmm < schedule.end;
      if (!(hhmm >= schedule.start && (overnight || hhmm < schedule.end)) && !afterMidnight) return false;
      if (afterMidnight) local.setUTCDate(local.getUTCDate() - 1);
      const date = local.toISOString().slice(0, 10);
      return schedule.days.includes(local.getUTCDay()) &&
        (!schedule.startDate || date >= schedule.startDate) && (!schedule.endDate || date <= schedule.endDate);
    }
  }
}
