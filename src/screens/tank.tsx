import { router } from 'expo-router';
import { View } from 'react-native';

import { AnswerButtons, useAnswer } from '@/components/answer-buttons';
import { Screen } from '@/components/screen';
import { TankGauge } from '@/components/tank';
import { Btn, Card, Icon, Txt } from '@/components/ui';
import { fmt, formatDate, formatDays, formatLitres, formatTime } from '@/lib/i18n';
import { forecast } from '@/lib/plan';
import { useNow, useStore } from '@/lib/store';

export function TankScreen() {
  const now = useNow();
  const { state, t, saveFailed } = useStore();
  const answer = useAnswer();
  const f = forecast(state, now);
  if (!f) return null;

  const low = f.daysLeft !== null && f.daysLeft <= state.alerts.lowDays;
  const pending = f.unanswered[f.unanswered.length - 1];
  const when = (slot: { date: string; startAt: number; endAt: number }) =>
    `${formatDate(state.lang, slot.date)}, ${formatTime(slot.startAt)}\u2013${formatTime(slot.endAt)}`;

  return (
    <Screen title="Mo Tank">
      {saveFailed && (
        <Card tone="warnSoft">
          <Txt color="warn">{t.saveFailed}</Txt>
        </Card>
      )}

      {pending && (
        <Card tone="waterSoft">
          <View style={{ gap: 2 }}>
            <Txt kind="heading">{t.didItCome}</Txt>
            <Txt color="muted">{when(pending)}</Txt>
          </View>
          <AnswerButtons
            onPick={(status) =>
              status === 'partly'
                ? router.push({ pathname: '/answer', params: { slot: pending.key } })
                : answer(pending, status)
            }
          />
          {f.unanswered.length > 1 && (
            <Txt kind="small" color="muted">
              {fmt(t.moreUnanswered, { n: f.unanswered.length - 1 })}
            </Txt>
          )}
        </Card>
      )}

      <Card>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 20, alignItems: 'center' }}>
          <TankGauge share={f.level / f.capacity} low={low} />
          <View style={{ flex: 1, minWidth: 150, gap: 6 }}>
            {f.level <= 0 ? (
              <Txt kind="title" color="warn">{t.empty}</Txt>
            ) : (
              <>
                <Txt color={low ? 'warn' : 'ink'} style={{ fontSize: 34, fontWeight: '800', fontVariant: ['tabular-nums'] }}>
                  {formatDays(t, f.daysLeft)}
                </Txt>
                <Txt color="muted">{t.daysLeft}</Txt>
              </>
            )}
            <Txt style={{ fontWeight: '600', marginTop: 6 }}>
              {fmt(t.ofCapacity, { a: formatLitres(f.level), b: formatLitres(f.capacity) })}
            </Txt>
            <Txt kind="small" color="muted">
              {fmt(t.usingADay, { n: formatLitres(f.daily) })}
              {state.learnedDailyUse !== null && ` (${t.learned})`}
            </Txt>
          </View>
        </View>
        {low && <Txt color="warn" style={{ fontWeight: '600' }}>{t.lowWarning}</Txt>}
        <Btn label={t.correct} icon="tune" onPress={() => router.push('/level')} />
      </Card>

      {f.next ? (
        <Card>
          <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
            <Icon name="water_drop" color="water" />
            <Txt kind="heading" style={{ flex: 1 }}>{f.next.running ? t.supplyNow : t.nextSupply}</Txt>
          </View>
          <Txt style={{ fontSize: 18 }}>{when(f.next.slot)}</Txt>
          {state.fillRate === null ? (
            <>
              <Txt color="muted">{t.measureCard}</Txt>
              <Btn label={t.measure} icon="timer" onPress={() => router.push('/fill-speed')} />
            </>
          ) : (
            <View style={{ gap: 4 }}>
              <Txt color={f.next.shortBy > 0.5 ? 'warn' : 'ok'} style={{ fontWeight: '600' }}>
                {f.next.shortBy > 0.5 ? fmt(t.willNotFill, { n: formatLitres(f.next.shortBy) }) : t.willFill}
              </Txt>
              <Txt kind="small" color="muted">{fmt(t.adds, { n: formatLitres(f.next.adds) })}</Txt>
              <Txt kind="small" color="muted">
                {fmt(t.ifNextFails, { n: formatDays(t, f.daysLeftIfNextFails) })}
              </Txt>
            </View>
          )}
        </Card>
      ) : (
        <Card>
          <Txt>{t.noSchedule}</Txt>
          <Btn kind="main" label={t.addTimes} icon="add" onPress={() => router.push('/supply')} />
        </Card>
      )}
    </Screen>
  );
}
