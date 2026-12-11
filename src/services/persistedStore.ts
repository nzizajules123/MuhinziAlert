import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useSyncExternalStore } from 'react';

/**
 * A tiny saved-on-the-phone store: the value lives in memory, is written to AsyncStorage on
 * every change, and any screen using `useStore()` re-renders when it changes.
 */
export function createPersistedStore<T>(key: string, initial: T) {
  let state = initial;
  let loaded = false;
  let loading: Promise<T> | null = null;
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((l) => l());

  function load(): Promise<T> {
    if (loaded) return Promise.resolve(state);
    if (!loading) {
      loading = AsyncStorage.getItem(key)
        .then((raw) => {
          if (raw) {
            const parsed = JSON.parse(raw) as T;
            state =
              initial && typeof initial === 'object' && !Array.isArray(initial)
                ? ({ ...initial, ...parsed } as T)
                : parsed;
          }
        })
        .catch(() => undefined)
        .then(() => {
          loaded = true;
          emit();
          return state;
        });
    }
    return loading;
  }

  const get = () => state;

  async function set(next: T | ((prev: T) => T)): Promise<T> {
    await load();
    state = typeof next === 'function' ? (next as (prev: T) => T)(state) : next;
    emit();
    try {
      await AsyncStorage.setItem(key, JSON.stringify(state));
    } catch {
      // storage full or unavailable: keep it in memory
    }
    return state;
  }

  function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }

  function useStore(): T {
    const value = useSyncExternalStore(subscribe, get, get);
    useEffect(() => {
      load();
    }, []);
    return value;
  }

  const reset = () => set(initial);

  return { key, load, get, set, subscribe, useStore, reset, isLoaded: () => loaded };
}
