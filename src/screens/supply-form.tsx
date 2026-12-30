import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { Alert, View } from 'react-native';

import { Screen } from '@/components/screen';
import { TimeField } from '@/components/time-field';
import { Btn, Chip, Choices, Txt } from '@/components/ui';
import { fmt, formatDuration, weekdayShort } from '@/lib/i18n';
import { closeRule, DAY, fromKeys, slotsBetween, toDateKey, type SlotRule } from '@/lib/plan';
import { useStore } from '@/lib/store';
import { WEEK } from './schedule';

const validTime = (v: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(v);

export function SupplyForm({ id }: { id?: string }) {
  const { state, t, update } = useStore();
  const old = state.rules.find((r) => r.id === id);
  const [kind, setKind] = useState<SlotRule['kind']>(old?.kind ?? 'weekly');
  const [weekdays, setWeekdays] = useState<number[]>(old?.weekdays ?? []);
  const [everyDays, setEveryDays] = useState(old?.everyDays ?? 2);
  const [startDate, setStartDate] = useState(() => {
    const now = Date.now();
    const next = old && slotsBetween([old], now, now + 31 * DAY)[0];
    return next?.date ?? toDateKey(new Date(now));
  });
  const [start, setStart] = useState(old?.start ?? '04:00');
  const [end, setEnd] = useState(old?.end ?? '06:00');
  const [tried, setTried] = useState(false);

  const timesOk = validTime(start) && validTime(end);
  const overnight = timesOk && end < start;
  const length = timesOk
    ? fromKeys('2027-01-01', end).getTime() - fromKeys('2027-01-01', start).getTime() + (overnight ? DAY : 0)
    : 0;
  const noDay = kind === 'weekly' && weekdays.length === 0;
  const badDate = Number.isNaN(fromKeys(startDate).getTime());

  const save = () => {
    setTried(true);
    if (noDay || length === 0 || badDate) return;
    const now = Date.now();
    update((s) => {
      const closed = id ? closeRule(s.rules, id, now) : { rules: s.rules, closedAt: now };
      const rule: SlotRule = {
        id: `${now.toString(36)}${Math.random().toString(36).slice(2, 6)}`,
        kind,
        weekdays: kind === 'weekly' ? weekdays : [],
        everyDays,
        startDate,
        start,
        end,
        activeFrom: closed.closedAt,
        activeTo: null,
      };
      return { ...s, rules: [...closed.rules, rule] };
    });
    router.back();
  };

  const remove = () => {
    const go = () => {
      const now = Date.now();
      update((s) => ({ ...s, rules: closeRule(s.rules, id!, now).rules }));
      router.back();
    };
    if (process.env.EXPO_OS === 'web') return go(); // Alert has no web version.
    Alert.alert(t.deleteTimes, t.deleteTimesText, [
      { text: t.cancel, style: 'cancel' },
      { text: t.delete, style: 'destructive', onPress: go },
    ]);
  };

  return (
    <>
      <Stack.Screen options={{ title: old ? t.editTimes : t.newTimes }} />
      <Screen
        footer={
          <>
            <Btn kind="main" label={t.save} onPress={save} />
            {old && <Btn kind="danger" label={t.delete} onPress={remove} />}
          </>
        }>
        <Choices
          value={kind}
          onChange={setKind}
          options={[
            { value: 'weekly', label: t.onDays },
            { value: 'interval', label: t.everyN },
          ]}
        />
        {kind === 'weekly' ? (
          <View style={{ gap: 8 }}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {WEEK.map((d) => (
                <Chip
                  key={d}
                  label={weekdayShort(state.lang, d)}
                  on={weekdays.includes(d)}
                  onPress={() => setWeekdays((w) => (w.includes(d) ? w.filter((x) => x !== d) : [...w, d]))}
                />
              ))}
            </View>
            {tried && noDay && <Txt kind="small" color="warn">{t.pickDay}</Txt>}
          </View>
        ) : (
          <>
            <Choices
              value={everyDays}
              onChange={setEveryDays}
              options={[2, 3, 4, 5].map((n) => ({ value: n, label: fmt(t.every, { n }) }))}
            />
            <TimeField mode="date" label={t.firstDay} value={startDate} onChange={setStartDate} />
          </>
        )}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
          <TimeField mode="time" label={t.from} value={start} onChange={setStart} />
          <TimeField mode="time" label={t.to} value={end} onChange={setEnd} />
        </View>
        {length === 0 ? (
          <Txt kind="small" color="warn">{t.sameTime}</Txt>
        ) : (
          <Txt kind="small" color="muted">
            {fmt(t.duration, { n: formatDuration(length) })}
            {overnight && `. ${t.nextDay}.`}
          </Txt>
        )}
      </Screen>
    </>
  );
}
