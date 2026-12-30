import * as Notifications from 'expo-notifications';

import { fmt, formatDays, formatTime, strings } from './i18n';
import { DAY, forecast, slotsBetween, type State } from './plan';

const CHANNEL = 'supply';
const MAX_SLOTS = 60;
const supported = process.env.EXPO_OS !== 'web';

if (supported) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

async function ensureChannel(name: string) {
  await Notifications.setNotificationChannelAsync(CHANNEL, {
    name,
    // eslint-disable-next-line import/namespace -- it exists; the rule misses compiled enums
    importance: Notifications.AndroidImportance.HIGH,
  });
}

export async function askPermission(channelName: string) {
  if (!supported) return true;
  await ensureChannel(channelName); // Android 13 shows no prompt until a channel exists.
  return (await Notifications.requestPermissionsAsync()).granted;
}

export type AlertAccess = { granted: boolean; exact: boolean; canAskExact: boolean };
export async function getAlertAccess(): Promise<AlertAccess> {
  if (!supported) return { granted: true, exact: true, canAskExact: false };
  const [base, exact] = await Promise.all([
    Notifications.getPermissionsAsync(),
    Notifications.getExactAlarmPermissionsAsync(),
  ]);
  return { granted: base.granted, exact: exact.granted, canAskExact: exact.canAskAgain };
}
export const askExact = () => Notifications.requestExactAlarmPermissionsAsync();

type Planned = { at: number; title: string; body: string };

/** What to schedule for the next 30 days, from the state alone. */
function planReminders(s: State, now: number): Planned[] {
  if (!s.alerts.on || !s.home) return [];
  const t = strings[s.lang];
  const out: Planned[] = [];
  const lead = s.alerts.leadMinutes;
  for (const slot of slotsBetween(s.rules, now, now + 30 * DAY).slice(0, MAX_SLOTS)) {
    const time = formatTime(slot.startAt);
    out.push({
      at: slot.startAt - lead * 60_000,
      title: fmt(t.noteSoonTitle, { t: time }),
      body: fmt(t.noteSoonText, { n: lead }),
    });
    out.push({
      at: slot.endAt,
      title: t.noteAfterTitle,
      body: fmt(t.noteAfterText, { t: `${time}\u2013${formatTime(slot.endAt)}` }),
    });
  }
  const f = forecast(s, now);
  if (f?.dryAt) {
    out.push({
      at: f.dryAt - s.alerts.lowDays * DAY,
      title: t.noteLowTitle,
      body: fmt(t.noteLowText, { n: formatDays(t, s.alerts.lowDays) }),
    });
  }
  return out.filter((x) => x.at > now + 5_000);
}

let queue = Promise.resolve();
let latest = 0;

/** Replaces every scheduled reminder. Calls queue up, and outdated ones are skipped. */
export function syncReminders(s: State) {
  if (!supported) return;
  const turn = ++latest;
  queue = queue
    .then(async () => {
      if (turn !== latest) return;
      await ensureChannel(strings[s.lang].alerts);
      await Notifications.cancelAllScheduledNotificationsAsync();
      for (const { at, title, body } of planReminders(s, Date.now())) {
        if (turn !== latest) return;
        await Notifications.scheduleNotificationAsync({
          content: { title, body },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: at,
            channelId: CHANNEL,
          },
        });
      }
    })
    .catch((e) => console.warn('Could not set reminders', e));
}
