import { router } from 'expo-router';
import { useEffect, useState } from 'react';

import { Screen } from '@/components/screen';
import { Btn, Card, Field, Txt } from '@/components/ui';
import { fmt } from '@/lib/i18n';
import { parseNumber, rebase } from '@/lib/plan';
import { useStore } from '@/lib/store';

export function FillSpeedScreen() {
  const { t, update } = useStore();
  const [bucket, setBucket] = useState('10');
  const [seconds, setSeconds] = useState('');
  const [startedAt, setStartedAt] = useState<number | null>(null);

  useEffect(() => {
    if (startedAt === null) return;
    const show = () => setSeconds(((Date.now() - startedAt) / 1000).toFixed(1));
    const timer = setInterval(show, 100);
    return () => clearInterval(timer);
  }, [startedAt]);

  const size = parseNumber(bucket);
  const time = parseNumber(seconds);
  const rate = size && time && startedAt === null ? (size / time) * 60 : null;
  // Slower than a drip or faster than a fire hose means a typing mistake.
  const sane = rate !== null && rate >= 0.1 && rate <= 500;

  const save = () => {
    if (!sane) return;
    const now = Date.now();
    update((s) => ({ ...rebase(s, now), fillRate: rate }));
    router.back();
  };
  return (
    <Screen footer={<Btn kind="main" label={t.save} disabled={!sane} onPress={save} />}>
      <Txt>{t.bucketText}</Txt>
      <Field label={t.bucketSize} value={bucket} onChange={setBucket} />
      <Card>
        <Txt style={{ fontWeight: '600' }}>{t.seconds}</Txt>
        <Txt style={{ fontSize: 34, fontWeight: '800', fontVariant: ['tabular-nums'] }}>
          {fmt(t.secondsUnit, { n: seconds || 0 })}
        </Txt>
        {startedAt === null ? (
          <Btn kind="main" label={t.startTimer} icon="timer" onPress={() => { setSeconds('0'); setStartedAt(Date.now()); }} />
        ) : (
          <Btn kind="danger" label={t.stopTimer} icon="stop" onPress={() => setStartedAt(null)} />
        )}
      </Card>
      {startedAt === null && <Field label={t.orType} value={seconds} onChange={setSeconds} />}
      {rate !== null && (
        <Txt kind="heading" color={sane ? 'ok' : 'warn'}>
          {fmt(t.perMinute, { n: Math.round(rate * 10) / 10 })}
        </Txt>
      )}
    </Screen>
  );
}
