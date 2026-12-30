import { HomeForm } from '@/components/home-form';

// Saving sets `home`, which swaps this route for the tabs (see the guards in _layout).
export default function Welcome() {
  return <HomeForm first />;
}
