import AsyncStorage from '@react-native-async-storage/async-storage';

import { expertStore } from '@/services/expert';
import { diaryStore } from '@/services/farmDiary';
import { followUpStore } from '@/services/followUps';
import { priceStore } from '@/services/inputCalculator';
import { queueStore } from '@/services/offlineQueue';

/** "Reset app" also clears the diary, follow-ups, waiting messages, saved prices and expert contact. */
export async function resetToolData(): Promise<void> {
  await Promise.all([
    diaryStore.reset(),
    followUpStore.reset(),
    queueStore.reset(),
    priceStore.reset(),
    expertStore.reset(),
    AsyncStorage.multiRemove(['muhinzi_outbreaks_v1', 'muhinzi_market_prices_v1']).catch(() => undefined),
  ]);
}
