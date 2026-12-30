import { NativeTabs } from 'expo-router/native-tabs';

import { useStore } from '@/lib/store';
import { useTheme } from '@/theme';

export default function TabsLayout() {
  const theme = useTheme();
  const { t } = useStore();
  return (
    <NativeTabs
      backgroundColor={theme.card}
      indicatorColor={theme.waterSoft}
      iconColor={{ default: theme.muted, selected: theme.water }}
      labelStyle={{ default: { color: theme.muted }, selected: { color: theme.ink } }}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>{t.tabTank}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon md="water_drop" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="schedule">
        <NativeTabs.Trigger.Label>{t.tabSchedule}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon md="schedule" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="log">
        <NativeTabs.Trigger.Label>{t.tabLog}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon md="checklist" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="settings">
        <NativeTabs.Trigger.Label>{t.tabSettings}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon md="settings" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
