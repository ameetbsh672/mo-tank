import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, use, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import { deviceLang, strings, type Strings } from './i18n';
import { checkState, emptyState, type State } from './plan';

const KEY = 'mo-tank/state';

type Store = {
  state: State;
  t: Strings;
  saveFailed: boolean;
  update: (change: (s: State) => State) => void;
};
type Load = { status: 'loading' } | { status: 'failed' } | { status: 'ready' };

const StoreContext = createContext<Store | null>(null);

export function useStore() {
  const store = use(StoreContext);
  if (!store) throw new Error('useStore needs StoreProvider');
  return store;
}

export function StoreProvider({
  children,
  renderFailed,
}: {
  children: ReactNode;
  renderFailed: (actions: { t: Strings; retry: () => void; startOver: () => void }) => ReactNode;
}) {
  const [load, setLoad] = useState<Load>({ status: 'loading' });
  const [state, setState] = useState<State>(() => emptyState(deviceLang()));
  const [saveFailed, setSaveFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const queue = useRef(Promise.resolve());

  useEffect(() => {
    let live = true;
    AsyncStorage.getItem(KEY)
      .then((text) => (text === null ? null : checkState(JSON.parse(text))))
      .then(
        (saved) => {
          if (!live) return;
          if (saved) setState(saved);
          setLoad({ status: 'ready' });
        },
        () => live && setLoad({ status: 'failed' }),
      );
    return () => {
      live = false;
    };
  }, [attempt]);

  // Never save before a load has worked: a failed read must not overwrite good data.
  // Writes run one after another so an older one cannot land last.
  useEffect(() => {
    if (load.status !== 'ready') return;
    queue.current = queue.current
      .then(() => AsyncStorage.setItem(KEY, JSON.stringify(state)))
      .then(
        () => setSaveFailed(false),
        () => setSaveFailed(true),
      );
  }, [state, load.status]);

  if (load.status === 'loading') return null;
  if (load.status === 'failed') {
    return renderFailed({
      t: strings[state.lang],
      retry: () => {
        setLoad({ status: 'loading' });
        setAttempt((n) => n + 1);
      },
      startOver: () => setLoad({ status: 'ready' }),
    });
  }
  return (
    <StoreContext value={{ state, t: strings[state.lang], saveFailed, update: setState }}>
      {children}
    </StoreContext>
  );
}

/** The current time, refreshed every half minute and whenever the app comes back. */
export function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const timer = setInterval(tick, 30_000);
    const sub = AppState.addEventListener('change', (s) => s === 'active' && tick());
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, []);
  return now;
}
