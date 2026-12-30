import AsyncStorage from '@react-native-async-storage/async-storage';
import { isFirebaseConfigured, saveFarmerToFirebase } from './firebase';
import { FarmProfile } from '../types/app';

const KEY = 'muhinzi_pending_profile_v1';
let writes: Promise<unknown> = Promise.resolve();
let syncing = false;
function serialize<T>(operation: () => Promise<T>): Promise<T> {
  const result = writes.then(operation, operation);
  writes = result.catch(() => undefined);
  return result;
}
export function queueProfile(profile: FarmProfile) {
  return serialize(() => AsyncStorage.setItem(KEY, JSON.stringify(profile)));
}
export async function flushProfile(): Promise<boolean> {
  if (syncing || !isFirebaseConfigured()) return false;
  syncing = true;
  try {
    const raw = await serialize(() => AsyncStorage.getItem(KEY));
    if (!raw) return true;
    const profile = JSON.parse(raw) as FarmProfile;
    const result = await Promise.race([
      saveFarmerToFirebase(profile),
      new Promise<null>(resolve => setTimeout(() => resolve(null), 12000)),
    ]);
    if (!result?.synced) return false;
    await serialize(async () => {
      if (await AsyncStorage.getItem(KEY) === raw) await AsyncStorage.removeItem(KEY);
    });
    return true;
  } catch { return false; }
  finally { syncing = false; }
}
