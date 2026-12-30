import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { useAnswer } from '@/components/answer-buttons';
import { Screen } from '@/components/screen';
import { Btn, Choices, Field, Txt } from '@/components/ui';
import { formatDate, formatTime } from '@/lib/i18n';
import { slotHistory, type Status } from '@/lib/plan';
import { useStore } from '@/lib/store';

export function AnswerScreen({ slotKey }: { slotKey: string }) {
  const { state, t } = useStore();
  const answer = useAnswer();
  const [slot] = useState(() => slotHistory(state, Date.now()).find((x) => x.key === slotKey));
  const old = state.answers[slotKey];
  // Reached from "Partly" on the first screen, or from the log to change an answer.
  const [status, setStatus] = useState<Status>(old?.status ?? 'partly');
  const [fraction, setFraction] = useState(old?.status === 'partly' ? old.fraction : 0.5);
  const [note, setNote] = useState(old?.note ?? '');
  if (!slot) return null;

  const save = () => {
    answer(slot, status, fraction, note.trim());
    router.back();
  };
  return (
    <Screen footer={<Btn kind="main" label={t.save} onPress={save} />}>
      <Txt kind="heading">
        {`${formatDate(state.lang, slot.date)}, ${formatTime(slot.startAt)}\u2013${formatTime(slot.endAt)}`}
      </Txt>
      <Choices
        label={t.didItCome}
        value={status}
        onChange={setStatus}
        options={[
          { value: 'yes', label: t.yes },
          { value: 'partly', label: t.partly },
          { value: 'no', label: t.no },
        ]}
      />
      {status === 'partly' && (
        <View style={{ gap: 8 }}>
          <Txt style={{ fontWeight: '600' }}>{t.howMuch}</Txt>
          <Choices
            label={t.howMuch}
            value={fraction}
            onChange={setFraction}
            options={[0.25, 0.5, 0.75].map((n) => ({ value: n, label: `${n * 100}%` }))}
          />
        </View>
      )}
      <Field label={t.note} value={note} onChange={setNote} numeric={false} />
    </Screen>
  );
}
