import { useState } from 'react';
import { View } from 'react-native';

import { fmt, formatLitres } from '@/lib/i18n';
import { parseNumber, rebase } from '@/lib/plan';
import { useStore } from '@/lib/store';
import { Screen } from './screen';
import { LanguageChoice } from './language-choice';
import { LevelInput } from './tank';
import { Btn, Choices, Field, Txt } from './ui';

type Shape = 'litres' | 'round' | 'box';

/** First-run setup, and later editing of the same numbers. */
export function HomeForm({ first, onSaved }: { first: boolean; onSaved?: () => void }) {
  const { state, t, update } = useStore();
  const home = state.home;
  const [shape, setShape] = useState<Shape>('litres');
  const [litres, setLitres] = useState(home ? String(Math.round(home.capacityL / home.tankCount)) : '1000');
  const [dims, setDims] = useState({ diameter: '', height: '', length: '', width: '' });
  const [count, setCount] = useState(String(home?.tankCount ?? 1));
  const [people, setPeople] = useState(String(home?.people ?? 4));
  const [perPerson, setPerPerson] = useState(String(home?.litresPerPerson ?? 100));
  const [share, setShare] = useState(1);
  const [tried, setTried] = useState(false);

  const d = (k: keyof typeof dims) => parseNumber(dims[k]) ?? 0;
  const one =
    shape === 'litres'
      ? parseNumber(litres)
      : shape === 'round'
        ? (Math.PI * (d('diameter') / 2) ** 2 * d('height')) / 1000
        : (d('length') * d('width') * d('height')) / 1000;

  const check = (n: number | null, a: number, b: number, whole = false) =>
    n !== null && n >= a && n <= b && (!whole || Number.isInteger(n))
      ? null
      : fmt(t.badNumber, { a: formatLitres(a), b: formatLitres(b) });
  const errors = {
    size: check(one, 20, 50_000),
    count: check(parseNumber(count), 1, 20, true),
    people: check(parseNumber(people), 1, 50, true),
    perPerson: check(parseNumber(perPerson), 5, 1000),
  };
  const valid = Object.values(errors).every((e) => !e);
  const show = (e: string | null) => (tried ? e : null);
  const capacity = (one ?? 0) * (parseNumber(count) ?? 0);

  const save = () => {
    setTried(true);
    if (!valid) return;
    const now = Date.now();
    const next = {
      capacityL: capacity,
      tankCount: Number(count),
      people: Number(people),
      litresPerPerson: parseNumber(perPerson)!,
    };
    update((s) => {
      const useChanged = s.home?.people !== next.people || s.home?.litresPerPerson !== next.litresPerPerson;
      const base = first ? s : rebase(s, now);
      return {
        ...base,
        home: next,
        learnedDailyUse: useChanged ? null : s.learnedDailyUse,
        checks: first ? [{ at: now, litres: share * capacity }] : base.checks,
      };
    });
    onSaved?.();
  };

  const dim = (k: keyof typeof dims) => (
    <View style={{ flexGrow: 1, flexBasis: 130 }}>
      <Field label={t[k]} value={dims[k]} onChange={(v) => setDims((x) => ({ ...x, [k]: v }))} />
    </View>
  );

  return (
    <Screen footer={<Btn kind="main" label={first ? t.start : t.save} onPress={save} />}>
      {first && (
        <>
          <LanguageChoice />
          <Txt color="muted">{t.welcomeText}</Txt>
        </>
      )}
      <Txt kind="heading">{t.tankSize}</Txt>
      <Choices
        label={t.tankSize}
        value={shape}
        onChange={setShape}
        options={[
          { value: 'litres', label: t.inLitres },
          { value: 'round', label: t.round },
          { value: 'box', label: t.box },
        ]}
      />
      {shape === 'litres' ? (
        <Field label={t.sizeOfOne} value={litres} onChange={setLitres} error={show(errors.size)} />
      ) : (
        <View style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
            {shape === 'round' ? dim('diameter') : [dim('length'), dim('width')].map((x, i) => <View key={i} style={{ flexGrow: 1, flexBasis: 130 }}>{x}</View>)}
            {dim('height')}
          </View>
          {show(errors.size) ? (
            <Txt kind="small" color="warn">{errors.size}</Txt>
          ) : (
            <Txt kind="small" color="muted">{fmt(t.sizeResult, { n: formatLitres(one ?? 0) })}</Txt>
          )}
        </View>
      )}
      <Field label={t.tankCount} value={count} onChange={setCount} error={show(errors.count)} />
      <Field label={t.people} value={people} onChange={setPeople} error={show(errors.people)} />
      <Field label={t.perPerson} value={perPerson} onChange={setPerPerson} error={show(errors.perPerson)} hint={t.perPersonHint} />
      {first && (
        <>
          <Txt kind="heading">{t.howFull}</Txt>
          <LevelInput capacity={capacity} share={share} onChange={setShare} />
        </>
      )}
    </Screen>
  );
}
