import { languageNames } from '@/lib/i18n';
import type { Lang } from '@/lib/plan';
import { useStore } from '@/lib/store';
import { Choices } from './ui';

export function LanguageChoice() {
  const { state, t, update } = useStore();
  return (
    <Choices
      label={t.language}
      value={state.lang}
      onChange={(lang) => update((s) => ({ ...s, lang }))}
      options={(Object.keys(languageNames) as Lang[]).map((l) => ({ value: l, label: languageNames[l] }))}
    />
  );
}
