import { useLocalSearchParams } from 'expo-router';

import { AnswerScreen } from '@/screens/answer';

export default function Answer() {
  const { slot } = useLocalSearchParams<{ slot: string }>();
  return <AnswerScreen slotKey={slot} />;
}
