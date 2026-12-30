// Pure calculations and data shapes. No React or native imports, so Node can test it directly.

export const DAY = 86_400_000;
export const HORIZON_DAYS = 30;
const MINUTE = 60_000;

export type Lang = 'mfe' | 'fr' | 'en';

export type Home = {
  /** All tanks together. */
  capacityL: number;
  tankCount: number;
  people: number;
  litresPerPerson: number;
};

export type SlotRule = {
  id: string;
  kind: 'weekly' | 'interval';
  /** 0 = Sunday. Used by weekly rules. */
  weekdays: number[];
  /** Used by interval rules, counted from startDate. */
  everyDays: number;
  startDate: string;
  start: string;
  end: string;
  /** Editing a rule closes the old one, so past slots keep the times they had. */
  activeFrom: number;
  activeTo: number | null;
};

export type Status = 'yes' | 'partly' | 'no';
export type Answer = { status: Status; fraction: number; note: string };
/** `estimated` marks a level the app worked out itself, not one the user saw. */
export type LevelCheck = { at: number; litres: number; estimated?: boolean };

export type Alerts = { on: boolean; leadMinutes: number; lowDays: number };

export type State = {
  version: 1;
  lang: Lang;
  home: Home | null;
  fillRate: number | null;
  learnedDailyUse: number | null;
  rules: SlotRule[];
  answers: Record<string, Answer>;
  checks: LevelCheck[];
  alerts: Alerts;
};

export type Slot = { key: string; ruleId: string; date: string; startAt: number; endAt: number };

export const emptyState = (lang: Lang): State => ({
  version: 1,
  lang,
  home: null,
  fillRate: null,
  learnedDailyUse: null,
  rules: [],
  answers: {},
  checks: [],
  alerts: { on: false, leadMinutes: 30, lowDays: 1 },
});

const pad = (n: number) => String(n).padStart(2, '0');
export const toDateKey = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const toTimeKey = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
export function fromKeys(date: string, time = '00:00') {
  const [y, m, d] = date.split('-').map(Number);
  const [h, min] = time.split(':').map(Number);
  return new Date(y, m - 1, d, h, min);
}

/** Accepts "7,5" as well as "7.5". Returns null for anything that is not a plain number. */
export function parseNumber(text: string): number | null {
  const clean = text.trim().replace(',', '.');
  return /^\d+(\.\d+)?$/.test(clean) ? Number(clean) : null;
}

export const dailyUse = (s: State) =>
  s.learnedDailyUse ?? (s.home ? s.home.people * s.home.litresPerPerson : 0);

// ---- Slots ----

function ruleRunsOn(rule: SlotRule, day: Date) {
  if (rule.kind === 'weekly') return rule.weekdays.includes(day.getDay());
  const diff = Math.round((day.getTime() - fromKeys(rule.startDate).getTime()) / DAY);
  return diff >= 0 && diff % rule.everyDays === 0;
}

/** Slots that end after `from` and start before `to`, oldest end first. */
export function slotsBetween(rules: SlotRule[], from: number, to: number): Slot[] {
  const out: Slot[] = [];
  for (const rule of rules) {
    const lo = Math.max(from, rule.activeFrom);
    const hi = Math.min(to, rule.activeTo ?? Infinity);
    if (hi <= lo) continue;
    const first = new Date(lo);
    // Start a day early: a slot that crosses midnight began yesterday.
    for (let i = -1; ; i++) {
      const day = new Date(first.getFullYear(), first.getMonth(), first.getDate() + i);
      if (day.getTime() >= hi) break;
      if (!ruleRunsOn(rule, day)) continue;
      const date = toDateKey(day);
      const startAt = fromKeys(date, rule.start).getTime();
      let endAt = fromKeys(date, rule.end).getTime();
      if (endAt <= startAt) endAt += DAY;
      if (endAt > lo && startAt < hi) {
        out.push({ key: `${rule.id}|${date}`, ruleId: rule.id, date, startAt, endAt });
      }
    }
  }
  return out.sort((a, b) => a.endAt - b.endAt || a.startAt - b.startAt);
}

export const finishedSlots = (s: State, from: number, now: number) =>
  slotsBetween(s.rules, from, now).filter((x) => x.endAt <= now);

/** Every finished slot in the last year, newest first. */
export const slotHistory = (s: State, now: number) =>
  finishedSlots(s, now - 365 * DAY, now).reverse();

/** Closes a rule now, or after a slot that is already running. Drops it if it never ran. */
export function closeRule(rules: SlotRule[], id: string, now: number) {
  const rule = rules.find((r) => r.id === id);
  if (!rule) return { rules, closedAt: now };
  const running = slotsBetween([rule], now, now + 1)[0];
  const closedAt = running ? running.endAt : now;
  const everRan = slotsBetween([{ ...rule, activeTo: closedAt }], rule.activeFrom, closedAt).length;
  return {
    closedAt,
    rules: everRan
      ? rules.map((r) => (r.id === id ? { ...r, activeTo: closedAt } : r))
      : rules.filter((r) => r.id !== id),
  };
}

// ---- Tank level ----

type Refill = { at: number; litres: number };

function simulate(
  capacity: number,
  daily: number,
  startAt: number,
  startLitres: number,
  refills: Refill[],
  until: number,
) {
  let level = Math.min(startLitres, capacity);
  let t = startAt;
  let dryAt: number | null = level <= 0 ? startAt : null;
  let hitFull = false;
  let added = 0;
  const drawTo = (next: number) => {
    const used = (daily * (next - t)) / DAY;
    // Reaching zero exactly as a refill lands is not running dry, so allow for rounding.
    if (used > level + 1e-6) {
      dryAt ??= t + (level / daily) * DAY;
      level = 0;
    } else {
      level = Math.max(0, level - used);
    }
    t = next;
  };
  for (const r of refills) {
    if (r.at > until) break;
    drawTo(r.at);
    added += r.litres;
    if (level + r.litres >= capacity) hitFull = true;
    level = Math.min(capacity, level + r.litres);
  }
  drawTo(until);
  return { level, dryAt, hitFull, added };
}

/** Litres a slot adds. Minutes before `from` were already in the tank when it was checked. */
const refillOf = (slot: Slot, from: number, fillRate: number, fraction: number): Refill => ({
  at: slot.endAt,
  litres: (fillRate * Math.max(0, slot.endAt - Math.max(slot.startAt, from)) * fraction) / MINUTE,
});

const lastCheck = (s: State): LevelCheck | undefined => s.checks[s.checks.length - 1];

/** Refills the user has confirmed between two moments. Unanswered slots add nothing. */
const confirmedRefills = (s: State, from: number, to: number) =>
  finishedSlots(s, from, to).flatMap((slot) => {
    const a = s.answers[slot.key];
    return a && a.fraction > 0 ? [refillOf(slot, from, s.fillRate ?? 0, a.fraction)] : [];
  });

export type Forecast = {
  level: number;
  capacity: number;
  daily: number;
  /** null means more than HORIZON_DAYS. */
  daysLeft: number | null;
  daysLeftIfNextFails: number | null;
  dryAt: number | null;
  next: { slot: Slot; running: boolean; shortBy: number; adds: number } | null;
  /** Finished slots since the last level check that nobody has answered. */
  unanswered: Slot[];
};

export function forecast(s: State, now: number): Forecast | null {
  const check = lastCheck(s);
  if (!s.home || !check) return null;
  const capacity = s.home.capacityL;
  const daily = dailyUse(s);
  const rate = s.fillRate ?? 0;
  const run = (from: number, litres: number, refills: Refill[], until: number) =>
    simulate(capacity, daily, from, litres, refills, until);

  const start = Math.min(check.at, now);
  const level = run(start, check.litres, confirmedRefills(s, start, now), now).level;
  const horizon = now + HORIZON_DAYS * DAY;
  const upcoming = slotsBetween(s.rules, now, horizon);
  const refills = upcoming.map((slot) => refillOf(slot, start, rate, 1));
  const dryAt = run(now, level, refills, horizon).dryAt;
  const dryIfFails = run(now, level, refills.slice(1), horizon).dryAt;
  const days = (at: number | null) => (at === null ? null : (at - now) / DAY);

  let next: Forecast['next'] = null;
  if (upcoming[0]) {
    const before = run(now, level, [], upcoming[0].endAt).level;
    next = {
      slot: upcoming[0],
      running: upcoming[0].startAt <= now,
      adds: refills[0].litres,
      shortBy: Math.max(0, capacity - before - refills[0].litres),
    };
  }
  return {
    level,
    capacity,
    daily,
    daysLeft: days(dryAt),
    daysLeftIfNextFails: days(dryIfFails),
    dryAt,
    next,
    unanswered: finishedSlots(s, start, now).filter((x) => !s.answers[x.key]),
  };
}

/** Saves a level the user read off the tank, and learns from it when the gap is trustworthy. */
export function recordLevel(s: State, litres: number, now: number): State {
  if (!s.home) return s;
  const prev = lastCheck(s);
  const next: State = { ...s, checks: [...s.checks, { at: now, litres }].slice(-200) };
  if (!prev || prev.estimated || now - prev.at < DAY || litres <= 0) return next;

  const slots = slotsBetween(s.rules, prev.at, now);
  const unclear = slots.some((x) => x.endAt > now || !s.answers[x.key]);
  const refilledBlind = s.fillRate === null && slots.some((x) => s.answers[x.key]?.fraction);
  if (unclear || refilledBlind) return next;

  const refills = confirmedRefills(s, prev.at, now);
  const sim = simulate(s.home.capacityL, dailyUse(s), prev.at, prev.litres, refills, now);
  // Overflow is invisible, so a tank that filled up says nothing about use. A predicted dry
  // spell is fine: the user can see water, so the old estimate was simply too high.
  if (sim.hitFull) return next;
  const observed = (prev.litres + sim.added - litres) / ((now - prev.at) / DAY);
  if (observed <= 0) return next;
  return { ...next, learnedDailyUse: 0.7 * dailyUse(s) + 0.3 * observed };
}

/**
 * Call before changing tank, people or fill rate, so the new numbers only apply from now on.
 * Skipped while slots are unanswered: answering them later still has to add their water.
 */
export function rebase(s: State, now: number): State {
  const f = forecast(s, now);
  if (!f || f.unanswered.length || f.next?.running) return s;
  return {
    ...s,
    checks: [...s.checks, { at: now, litres: f.level, estimated: true }].slice(-200),
  };
}

export function countAnswers(s: State, slots: Slot[]) {
  const out = { yes: 0, partly: 0, no: 0, unanswered: 0 };
  for (const slot of slots) out[s.answers[slot.key]?.status ?? 'unanswered']++;
  return out;
}

// ---- Backup ----

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isPos = (v: unknown) => isNum(v) && v > 0;
const isStr = (v: unknown): v is string => typeof v === 'string';
const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const isTime = (v: unknown) => isStr(v) && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
const isDate = (v: unknown) => isStr(v) && /^\d{4}-\d{2}-\d{2}$/.test(v);

/** Throws unless the value has exactly the shape this version of the app writes. */
export function checkState(v: unknown): State {
  const must = (ok: boolean, what: string) => {
    if (!ok) throw new Error(`Bad data: ${what}`);
  };
  must(isObj(v), 'root');
  const s = v as Record<string, unknown>;
  must(s.version === 1, 'version');
  must(['mfe', 'fr', 'en'].includes(s.lang as string), 'lang');
  if (s.home !== null) {
    must(isObj(s.home), 'home');
    const h = s.home as Record<string, unknown>;
    must([h.capacityL, h.tankCount, h.people, h.litresPerPerson].every(isPos), 'home');
  }
  must(s.fillRate === null || isPos(s.fillRate), 'fillRate');
  must(s.learnedDailyUse === null || isPos(s.learnedDailyUse), 'learnedDailyUse');
  must(Array.isArray(s.rules), 'rules');
  for (const r of s.rules as unknown[]) {
    must(
      isObj(r) &&
        isStr(r.id) &&
        (r.kind === 'weekly' || r.kind === 'interval') &&
        Array.isArray(r.weekdays) &&
        r.weekdays.every((d) => Number.isInteger(d) && d >= 0 && d <= 6) &&
        Number.isInteger(r.everyDays) &&
        isPos(r.everyDays) &&
        isDate(r.startDate) &&
        isTime(r.start) &&
        isTime(r.end) &&
        isNum(r.activeFrom) &&
        (r.activeTo === null || isNum(r.activeTo)),
      'rule',
    );
  }
  must(isObj(s.answers), 'answers');
  for (const a of Object.values(s.answers as object)) {
    must(
      isObj(a) &&
        ['yes', 'partly', 'no'].includes(a.status as string) &&
        isNum(a.fraction) &&
        a.fraction >= 0 &&
        a.fraction <= 1 &&
        isStr(a.note),
      'answer',
    );
  }
  must(Array.isArray(s.checks), 'checks');
  for (const c of s.checks as unknown[]) {
    must(isObj(c) && isNum(c.at) && isNum(c.litres) && c.litres >= 0, 'check');
  }
  must(isObj(s.alerts), 'alerts');
  const al = s.alerts as Record<string, unknown>;
  must(typeof al.on === 'boolean' && isNum(al.leadMinutes) && isPos(al.lowDays), 'alerts');
  return v as State;
}

const BACKUP_APP = 'mo-tank';
export const makeBackup = (s: State) =>
  JSON.stringify({ app: BACKUP_APP, savedAt: new Date().toISOString(), state: s });

export function readBackup(text: string): State {
  const v: unknown = JSON.parse(text);
  if (!isObj(v) || v.app !== BACKUP_APP) throw new Error('Not a backup from this app');
  return checkState(v.state);
}
