import { Host, Slider } from '@expo/ui';
import { View } from 'react-native';

import { formatLitres } from '@/lib/i18n';
import { useStore } from '@/lib/store';
import { useTheme } from '@/theme';
import { Btn, Txt } from './ui';

/** A cut-away tank. The water turns to the warning colour when `low`. */
export function TankGauge({ share, low, height = 200 }: { share: number; low?: boolean; height?: number }) {
  const theme = useTheme();
  const pct = Math.round(Math.min(1, Math.max(0, share)) * 100);
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`${pct}%`} style={{ alignItems: 'center' }}>
      <View style={{ width: 44, height: 10, borderTopLeftRadius: 5, borderTopRightRadius: 5, backgroundColor: theme.muted }} />
      <View
        style={{
          width: height * 0.62,
          height,
          borderRadius: 18,
          borderWidth: 3,
          borderColor: theme.muted,
          backgroundColor: theme.bg,
          overflow: 'hidden',
        }}>
        <View
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            height: `${pct}%`,
            backgroundColor: low ? theme.warn : theme.water,
          }}
        />
        {[25, 50, 75].map((m) => (
          <View
            key={m}
            style={{
              position: 'absolute',
              left: 0,
              bottom: `${m}%`,
              width: m === 50 ? 26 : 16,
              height: 2,
              backgroundColor: pct > m ? theme.onWater : theme.muted,
              opacity: 0.7,
            }}
          />
        ))}
      </View>
    </View>
  );
}

/** Gauge plus slider, for telling the app what the tank really looks like. */
export function LevelInput({ capacity, share, onChange }: { capacity: number; share: number; onChange: (share: number) => void }) {
  const { t } = useStore();
  const theme = useTheme();
  const step = (by: number) => onChange(Math.min(1, Math.max(0, Math.round((share + by) * 20) / 20)));
  return (
    <View style={{ gap: 14, alignItems: 'stretch' }}>
      <TankGauge share={share} height={170} />
      <Txt kind="heading" style={{ textAlign: 'center', fontVariant: ['tabular-nums'] }} accessibilityLiveRegion="polite">
        {`${Math.round(share * 100)}%  ·  ${formatLitres(share * capacity)} L`}
      </Txt>
      <Host seedColor={theme.water} matchContents={{ vertical: true }} style={{ width: '100%' }}>
        <Slider value={share} min={0} max={1} step={0.05} onValueChange={onChange} />
      </Host>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Btn grow label={t.less} icon="remove" disabled={share <= 0} onPress={() => step(-0.05)} />
        <Btn grow label={t.more} icon="add" disabled={share >= 1} onPress={() => step(0.05)} />
      </View>
    </View>
  );
}
