import { router } from 'expo-router';

import { HomeForm } from '@/components/home-form';

export default function EditHome() {
  return <HomeForm first={false} onSaved={() => router.back()} />;
}
