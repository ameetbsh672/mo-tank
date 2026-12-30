import { router } from 'expo-router';
import { Alert } from 'react-native';

import { LanguageChoice } from '@/components/language-choice';
import { Screen } from '@/components/screen';
import { Btn, Card, Txt } from '@/components/ui';
import { pickBackup, shareBackup } from '@/lib/files';
import { fmt, formatLitres } from '@/lib/i18n';
import { emptyState } from '@/lib/plan';
import { useStore } from '@/lib/store';

export function SettingsScreen() {
  const { state, t, update } = useStore();
  const { home } = state;

  const save = () => shareBackup(t, state).catch(() => Alert.alert(t.failed));
  const restore = async () => {
    try {
      const next = await pickBackup();
      if (!next) return;
      Alert.alert(t.restoreAsk, t.restoreAskText, [
        { text: t.cancel, style: 'cancel' },
        {
          text: t.replace,
          style: 'destructive',
          onPress: () => {
            update(() => next);
            Alert.alert(t.restored);
          },
        },
      ]);
    } catch {
      Alert.alert(t.badBackup);
    }
  };
  const erase = () =>
    Alert.alert(t.eraseAsk, t.eraseText, [
      { text: t.cancel, style: 'cancel' },
      { text: t.delete, style: 'destructive', onPress: () => update((s) => emptyState(s.lang)) },
    ]);

  return (
    <Screen title={t.tabSettings}>
      <Card>
        <Txt kind="heading">{t.homeTitle}</Txt>
        {home && (
          <Txt color="muted">
            {`${formatLitres(home.capacityL)} L · ${t.people}: ${home.people}`}
          </Txt>
        )}
        <Btn label={t.edit} icon="edit" onPress={() => router.push('/home')} />
      </Card>
      <Card>
        <Txt kind="heading">{t.fillSpeed}</Txt>
        <Txt color="muted">
          {state.fillRate === null ? t.notMeasured : fmt(t.perMinute, { n: Math.round(state.fillRate * 10) / 10 })}
        </Txt>
        <Btn label={t.measure} icon="timer" onPress={() => router.push('/fill-speed')} />
      </Card>
      <Card>
        <Txt kind="heading">{t.language}</Txt>
        <LanguageChoice />
      </Card>
      <Card>
        <Txt kind="heading">{t.backup}</Txt>
        <Txt color="muted">{t.backupHint}</Txt>
        <Btn label={t.saveBackup} icon="save" onPress={save} />
        <Btn label={t.restore} icon="upload_file" onPress={restore} />
      </Card>
      <Btn kind="danger" label={t.erase} onPress={erase} />
      <Txt kind="small" color="muted">{t.about}</Txt>
    </Screen>
  );
}
