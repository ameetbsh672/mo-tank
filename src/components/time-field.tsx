import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { formatDate } from '@/lib/i18n';
import { fromKeys, toDateKey, toTimeKey } from '@/lib/plan';
import { useStore } from '@/lib/store';
import { useTheme } from '@/theme';
import { Field, Icon, Txt } from './ui';

const TODAY = () => toDateKey(new Date());

/** Shows a time or date and opens the phone's own picker. Value is "HH:MM" or "YYYY-MM-DD". */
export function TimeField({
  mode,
  label,
  value,
  onChange,
}: {
  mode: 'time' | 'date';
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  const theme = useTheme();
  const { state, t } = useStore();
  const [open, setOpen] = useState(false);
  // The native picker does not exist on web, which is only used for previews.
  if (process.env.EXPO_OS === 'web') {
    return <Field label={label} value={value} onChange={onChange} numeric={false} />;
  }
  const date = mode === 'time' ? fromKeys(TODAY(), value) : fromKeys(value);
  return (
    <View style={{ gap: 6, flexGrow: 1 }}>
      <Txt style={{ fontWeight: '600' }}>{label}</Txt>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value}`}
        onPress={() => setOpen(true)}
        style={{
          minHeight: 50,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          backgroundColor: theme.card,
          borderWidth: 1,
          borderColor: theme.line,
          borderRadius: 12,
          paddingHorizontal: 14,
        }}>
        <Txt style={{ fontSize: 18 }}>{mode === 'time' ? value : formatDate(state.lang, value)}</Txt>
        <Icon name={mode === 'time' ? 'schedule' : 'calendar_today'} color="water" size={20} />
      </Pressable>
      {open && (
        <DateTimePicker
          value={date}
          mode={mode}
          is24Hour
          presentation="dialog"
          accentColor={theme.water}
          positiveButton={{ label: 'OK' }}
          negativeButton={{ label: t.cancel }}
          onValueChange={(_, picked) => {
            setOpen(false);
            onChange(mode === 'time' ? toTimeKey(picked) : toDateKey(picked));
          }}
          onDismiss={() => setOpen(false)}
        />
      )}
    </View>
  );
}
