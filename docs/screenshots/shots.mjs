// Sample data for the expo-screenshots skill. All of it is made up.
const DAY = 86_400_000;
const now = Date.now();
const pad = (n) => String(n).padStart(2, '0');
const daysAgo = (n) => {
  const d = new Date(now - n * DAY);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const slot = (n) => `rule|${daysAgo(n)}`;

const state = {
  version: 1,
  lang: 'en',
  home: { capacityL: 1000, tankCount: 1, people: 4, litresPerPerson: 80 },
  fillRate: 3,
  learnedDailyUse: null,
  // Every second day, last yesterday. That one is still unanswered.
  rules: [{
    id: 'rule', kind: 'interval', weekdays: [], everyDays: 2, startDate: daysAgo(15),
    start: '04:00', end: '07:00', activeFrom: now - 16 * DAY, activeTo: null,
  }],
  answers: {
    [slot(3)]: { status: 'yes', fraction: 1, note: '' },
    [slot(5)]: { status: 'partly', fraction: 0.5, note: 'Low pressure' },
    [slot(7)]: { status: 'yes', fraction: 1, note: '' },
    [slot(9)]: { status: 'no', fraction: 0, note: '' },
    [slot(11)]: { status: 'yes', fraction: 1, note: '' },
    [slot(13)]: { status: 'yes', fraction: 1, note: '' },
    [slot(15)]: { status: 'yes', fraction: 1, note: '' },
  },
  checks: [{ at: now - DAY / 4, litres: 800 }],
  alerts: { on: false, leadMinutes: 30, lowDays: 1 },
};

export default {
  storage: { 'mo-tank/state': state },
  shots: [
    { name: 'tank', path: '/', readme: 'How long the water will last' },
    { name: 'schedule', path: '/schedule', readme: 'When the supply comes' },
    { name: 'log', path: '/log', readme: 'What really came' },
    { name: 'settings', path: '/settings', height: 960 },
    { name: 'welcome', path: '/welcome', storage: {}, height: 1240 },
    { name: 'home', path: '/home' },
    { name: 'level', path: '/level' },
    { name: 'fill-speed', path: '/fill-speed' },
    { name: 'answer', path: `/answer?slot=${encodeURIComponent(slot(5))}` },
    { name: 'supply', path: '/schedule', steps: [{ tap: 'Add supply times' }], endsAt: '/supply' },
  ],
};
