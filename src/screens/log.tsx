import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, FlatList, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { webTabBar } from '@/components/screen';
import { Btn, Card, Icon, Txt } from '@/components/ui';
import { shareLogPdf, statusLabel } from '@/lib/files';
import { formatDate, formatTime } from '@/lib/i18n';
import { countAnswers, DAY, slotHistory } from '@/lib/plan';
import { useNow, useStore } from '@/lib/store';
import { useTheme } from '@/theme';

const look = {
  yes: { icon: 'check_circle', color: 'ok' },
  partly: { icon: 'timelapse', color: 'water' },
  no: { icon: 'cancel', color: 'warn' },
  unanswered: { icon: 'help', color: 'muted' },
} as const;

export function LogScreen() {
  const now = useNow();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { state, t } = useStore();
  const [busy, setBusy] = useState(false);
  const slots = slotHistory(state, now);
  const n = countAnswers(state, slots.filter((x) => x.endAt > now - 30 * DAY));

  const share = async () => {
    setBusy(true);
    try {
      await shareLogPdf(t, state, slots);
    } catch {
      Alert.alert(t.failed);
    } finally {
      setBusy(false);
    }
  };

  const total = (value: number, label: string) => (
    <View style={{ flexGrow: 1, minWidth: 80 }}>
      <Txt style={{ fontSize: 28, fontWeight: '800', fontVariant: ['tabular-nums'] }}>{value}</Txt>
      <Txt kind="small" color="muted">{label}</Txt>
    </View>
  );

  return (
    <FlatList
      style={{ backgroundColor: theme.bg }}
      contentContainerStyle={{ padding: 16, paddingTop: insets.top + webTabBar + 16, paddingBottom: 32, width: '100%', maxWidth: 640, alignSelf: 'center' }}
      data={slots}
      extraData={state}
      keyExtractor={(x) => x.key}
      ListHeaderComponent={
        <View style={{ gap: 16, paddingBottom: 12 }}>
          <Txt kind="title" accessibilityRole="header">{t.tabLog}</Txt>
          {slots.length > 0 && (
            <Card>
              <Txt style={{ fontWeight: '600' }}>{t.last30}</Txt>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
                {total(n.yes, t.came)}
                {total(n.partly, t.partly)}
                {total(n.no, t.missed)}
              </View>
              <Btn label={t.exportPdf} icon="picture_as_pdf" disabled={busy} onPress={share} />
            </Card>
          )}
        </View>
      }
      ListEmptyComponent={
        <Card>
          <Txt kind="heading">{t.logEmpty}</Txt>
          <Txt color="muted">{t.logEmptyText}</Txt>
        </Card>
      }
      renderItem={({ item }) => {
        const a = state.answers[item.key];
        const { icon, color } = look[a?.status ?? 'unanswered'];
        return (
          <Pressable
            accessibilityRole="button"
            accessibilityHint={t.edit}
            onPress={() => router.push({ pathname: '/answer', params: { slot: item.key } })}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 64, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: theme.line }}>
            <Icon name={icon} color={color} />
            <View style={{ flex: 1, gap: 2 }}>
              <Txt style={{ fontWeight: '600' }}>{formatDate(state.lang, item.date)}</Txt>
              <Txt kind="small" color="muted">
                {`${formatTime(item.startAt)}\u2013${formatTime(item.endAt)}`}
                {a?.note ? ` · ${a.note}` : ''}
              </Txt>
            </View>
            <Txt kind="small" color={color} style={{ fontWeight: '600' }}>{statusLabel(t, state, item)}</Txt>
          </Pressable>
        );
      }}
    />
  );
}
