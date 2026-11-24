import { FirebaseApp, getApps, initializeApp } from 'firebase/app';
import {
  collection,
  doc,
  Firestore,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';

import { AlertItem, CropId, FarmProfile, LanguageCode } from '@/types/app';

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

export function isFirebaseConfigured(): boolean {
  return Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);
}

let appInstance: FirebaseApp | null = null;
let dbInstance: Firestore | null = null;

export function getDb(): Firestore | null {
  if (!isFirebaseConfigured()) {
    return null;
  }
  if (!appInstance) {
    appInstance = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
  }
  if (!dbInstance) {
    dbInstance = getFirestore(appInstance);
  }
  return dbInstance;
}

export function normalizeRwandaPhone(phone: string): string {
  const digits = phone.replace(/[^\d]/g, '');
  if (digits.startsWith('250')) {
    return `+${digits}`;
  }
  if (digits.startsWith('07') && digits.length === 10) {
    return `+250${digits.slice(1)}`;
  }
  if (digits.startsWith('7') && digits.length === 9) {
    return `+250${digits}`;
  }
  return phone.trim();
}

/**
 * Saves or updates a farmer profile in Firestore `farmers` collection.
 * Uses normalized phone number as doc ID when available so Mobile App + USSD share the exact same farmer record!
 */
export async function saveFarmerToFirebase(
  profile: FarmProfile
): Promise<{ synced: boolean; docId: string; error?: string }> {
  const db = getDb();
  const normalizedPhone = normalizeRwandaPhone(profile.phoneNumber || '');
  const docId = normalizedPhone && normalizedPhone.length >= 12 ? normalizedPhone : profile.id;

  if (!db) {
    return { synced: false, docId, error: 'Firebase not configured yet (saved locally)' };
  }

  try {
    await setDoc(
      doc(db, 'farmers', docId),
      {
        ...profile,
        id: docId,
        phoneNumber: normalizedPhone || profile.phoneNumber,
        syncedAt: serverTimestamp(),
      },
      { merge: true }
    );
    return { synced: true, docId };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Firebase sync error';
    return { synced: false, docId, error: message };
  }
}

/**
 * Registers a farmer coming from USSD (*384*25#) directly into the shared `farmers` Firestore collection.
 */
export async function registerUssdFarmerInFirebase(params: {
  phoneNumber: string;
  province: string;
  district: string;
  sector: string;
  cell: string;
  village: string;
  crops: CropId[];
  language: LanguageCode;
}): Promise<{ synced: boolean; docId: string; error?: string }> {
  const normalizedPhone = normalizeRwandaPhone(params.phoneNumber);
  const profile: FarmProfile = {
    id: normalizedPhone,
    language: params.language,
    province: params.province,
    district: params.district,
    sector: params.sector,
    cell: params.cell,
    village: params.village,
    crops: params.crops,
    phoneNumber: normalizedPhone,
    smsEnabled: true,
    source: 'ussd',
    onboardingCompleted: true,
    updatedAt: new Date().toISOString(),
  };

  return saveFarmerToFirebase(profile);
}

/**
 * Fetches recent district alerts from Firestore `alerts` collection if configured.
 */
export async function fetchFirebaseAlerts(district: string): Promise<AlertItem[]> {
  const db = getDb();
  if (!db) {
    return [];
  }

  try {
    const q = query(
      collection(db, 'alerts'),
      where('district', '==', district),
      orderBy('createdAt', 'desc'),
      limit(10)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        title: String(data.title ?? 'Weather Update'),
        message: String(data.message ?? ''),
        timeLabel: String(data.timeLabel ?? 'Recent'),
        severity: (data.severity as AlertItem['severity']) ?? 'info',
        district: String(data.district ?? district),
        rainMm: typeof data.rainMm === 'number' ? data.rainMm : undefined,
        createdAt: String(data.createdAt ?? new Date().toISOString()),
      };
    });
  } catch {
    return [];
  }
}
