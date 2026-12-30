import { useLocalSearchParams } from 'expo-router';

import { SupplyForm } from '@/screens/supply-form';

export default function Supply() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return <SupplyForm id={id} />;
}
