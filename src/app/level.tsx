import { router } from 'expo-router';
import { useState } from 'react';

import { Screen } from '@/components/screen';
import { LevelInput } from '@/components/tank';
import { Btn, Txt } from '@/components/ui';
import { forecast, recordLevel } from '@/lib/plan';
import { useStore } from '@/lib/store';

export default function Level() {
  const { state, t, update } = useStore();
  const [share, setShare] = useState(() => {
    const f = forecast(state, Date.now());
    return f ? Math.round((f.level / f.capacity) * 20) / 20 : 1;
  });
  const capacity = state.home?.capacityL ?? 0;
  const save = () => {
    const now = Date.now();
    update((s) => recordLevel(s, share * capacity, now));
    router.back();
  };
  return (
    <Screen footer={<Btn kind="main" label={t.save} onPress={save} />}>
      <Txt color="muted">{t.correctHint}</Txt>
      <LevelInput capacity={capacity} share={share} onChange={setShare} />
    </Screen>
  );
}
