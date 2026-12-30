import { View } from 'react-native';

import type { Slot, Status } from '@/lib/plan';
import { useStore } from '@/lib/store';
import { Btn } from './ui';

export function useAnswer() {
  const { update } = useStore();
  return (slot: Slot, status: Status, fraction?: number, note?: string) =>
    update((s) => ({
      ...s,
      answers: {
        ...s.answers,
        [slot.key]: {
          status,
          fraction: status === 'yes' ? 1 : status === 'no' ? 0 : (fraction ?? 0.5),
          note: note ?? s.answers[slot.key]?.note ?? '',
        },
      },
    }));
}

export function AnswerButtons({ onPick }: { onPick: (status: Status) => void }) {
  const { t } = useStore();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      <Btn grow label={t.yes} onPress={() => onPick('yes')} />
      <Btn grow label={t.partly} onPress={() => onPick('partly')} />
      <Btn grow label={t.no} onPress={() => onPick('no')} />
    </View>
  );
}
