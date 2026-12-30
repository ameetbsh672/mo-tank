import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { AppState, Linking, Pressable, View } from 'react-native';

import { Screen } from '@/components/screen';
import { Btn, Card, Choices, Icon, Toggle, Txt } from '@/components/ui';
import { fmt, formatDays, weekdayShort, type Strings } from '@/lib/i18n';
import type { Lang, SlotRule } from '@/lib/plan';
import { askExact, askPermission, getAlertAccess, type AlertAccess } from '@/lib/reminders';
import { useStore } from '@/lib/store';

export const WEEK = [1, 2, 3, 4, 5, 6, 0];

const describe = (t: Strings, lang: Lang, r: SlotRule) => {
  if (r.kind === 'interval') return r.everyDays === 1 ? t.everyDay : fmt(t.every, { n: r.everyDays });
  if (r.weekdays.length === 7) return t.everyDay;
  return WEEK.filter((d) => r.weekdays.includes(d)).map((d) => weekdayShort(lang, d)).join(', ');
};

export function ScheduleScreen() {
  const { state, t } = useStore();
  const active = state.rules.filter((r) => r.activeTo === null);
  return (
    <Screen title={t.tabSchedule}>
      {active.length === 0 ? (
        <Card>
          <Txt kind="heading">{t.scheduleEmpty}</Txt>
          <Txt color="muted">{t.scheduleEmptyText}</Txt>
        </Card>
      ) : (
        active.map((r) => (
          <Pressable
            key={r.id}
            accessibilityRole="button"
            accessibilityHint={t.edit}
            onPress={() => router.push({ pathname: '/supply', params: { id: r.id } })}>
            <Card>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Txt kind="heading">{`${r.start}\u2013${r.end}`}</Txt>
                  <Txt color="muted">{describe(t, state.lang, r)}</Txt>
                </View>
                <Icon name="edit" color="water" size={20} />
              </View>
            </Card>
          </Pressable>
        ))
      )}
      <Btn kind="main" label={t.addTimes} icon="add" onPress={() => router.push('/supply')} />
      <Txt kind="small" color="muted">{t.scheduleNote}</Txt>
      <AlertSettings />
    </Screen>
  );
}

function AlertSettings() {
  const { state, t, update } = useStore();
  const { alerts } = state;
  const [access, setAccess] = useState<AlertAccess | null>(null);
  const [asked, setAsked] = useState(0);

  useEffect(() => {
    let live = true;
    const read = () => {
      getAlertAccess().then((a) => live && setAccess(a), () => {});
    };
    read();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && read());
    return () => {
      live = false;
      sub.remove();
    };
  }, [asked]);

  const set = (change: Partial<typeof alerts>) =>
    update((s) => ({ ...s, alerts: { ...s.alerts, ...change } }));
  const toggle = async (on: boolean) => {
    set({ on });
    if (on) await askPermission(t.alerts).catch(() => false);
    setAsked((n) => n + 1);
  };

  return (
    <Card>
      <Toggle label={t.alertsOn} hint={t.alertsHint} value={alerts.on} onChange={toggle} />
      {alerts.on && access && !access.granted && (
        <>
          <Txt color="warn">{t.blocked}</Txt>
          <Btn label={t.openSettings} onPress={() => Linking.openSettings()} />
        </>
      )}
      {alerts.on && access?.granted && !access.exact && (
        <View style={{ gap: 8 }}>
          <Txt color="warn" style={{ fontWeight: '600' }}>{t.exactTitle}</Txt>
          {access.canAskExact && (
            <>
              <Txt kind="small" color="muted">{t.exactText}</Txt>
              <Btn
                label={t.allow}
                onPress={() => {
                  // Resaving the alerts makes the reminders get set again, now as exact ones.
                  askExact().then(() => set({}), () => {}).finally(() => setAsked((n) => n + 1));
                }}
              />
            </>
          )}
        </View>
      )}
      {alerts.on && (
        <>
          <Txt style={{ fontWeight: '600' }}>{t.before}</Txt>
          <Choices
            label={t.before}
            value={alerts.leadMinutes}
            onChange={(leadMinutes) => set({ leadMinutes })}
            options={[10, 30, 60].map((n) => ({ value: n, label: fmt(t.minutes, { n }) }))}
          />
          <Txt style={{ fontWeight: '600' }}>{t.lowLimit}</Txt>
          <Choices
            label={t.lowLimit}
            value={alerts.lowDays}
            onChange={(lowDays) => set({ lowDays })}
            options={[0.5, 1, 2].map((n) => ({ value: n, label: formatDays(t, n) }))}
          />
        </>
      )}
    </Card>
  );
}
