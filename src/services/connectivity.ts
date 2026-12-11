/**
 * Is the phone online? Uses expo-network and treats "connected but no internet" as offline.
 * Screens use `useOnline()`; services use `isOnline()` and `onReconnect()`.
 */
import * as Network from 'expo-network';
import { useEffect, useSyncExternalStore } from 'react';

let online = true; // optimistic until the first check
let started = false;
const listeners = new Set<() => void>();
const reconnectListeners = new Set<() => void>();

function update(state: Network.NetworkState) {
  const next = state.isConnected !== false && state.isInternetReachable !== false;
  if (next === online) return;
  online = next;
  listeners.forEach((l) => l());
  if (next) reconnectListeners.forEach((l) => l());
}

export function startConnectivity(): void {
  if (started) return;
  started = true;
  Network.getNetworkStateAsync().then(update).catch(() => undefined);
  try {
    Network.addNetworkStateListener(update);
  } catch {
    // listener not available on this platform: keep the first reading
  }
}

export const isOnline = () => online;

/** Called when the phone comes back online. Returns an unsubscribe function. */
export function onReconnect(listener: () => void): () => void {
  startConnectivity();
  reconnectListeners.add(listener);
  return () => {
    reconnectListeners.delete(listener);
  };
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useOnline(): boolean {
  useEffect(startConnectivity, []);
  return useSyncExternalStore(subscribe, isOnline, isOnline);
}
