/**
 * Talks to the backend for admin announcements, feedback and feature votes.
 * No phone number or name is sent: votes use a random id made on this phone
 * (the server only keeps a hash of it).
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

import { backendJson } from '@/services/backend';
import { AlertItem, FarmProfile, LanguageCode } from '@/types/app';

type Localized = Record<LanguageCode, string>;

export interface Announcement {
  id: string;
  title: Localized;
  body: Localized;
  link: string | null;
  priority: 'normal' | 'important';
  createdAt: string;
}

export interface FeatureIdea {
  id: string;
  title: Localized;
  description: Localized;
  status: 'open' | 'planned' | 'building' | 'done';
  votes: number;
  voted: boolean;
}

export type FeedbackCategory = 'idea' | 'problem' | 'praise' | 'other';

const INSTALL_KEY = 'muhinzi_install_id_v1';
const ANNOUNCEMENTS_CACHE = 'muhinzi_announcements_v1';

let installId: string | null = null;

/** Random id for this app install (not linked to the farmer). */
export async function getInstallId(): Promise<string> {
  if (installId) return installId;
  let id = await AsyncStorage.getItem(INSTALL_KEY).catch(() => null);
  if (!id) {
    id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
    await AsyncStorage.setItem(INSTALL_KEY, id).catch(() => undefined);
  }
  installId = id;
  return id;
}

export const localizedText = (t: Localized | undefined, lang: LanguageCode) => (t ? t[lang] || t.en || t.rw || t.fr || '' : '');

/** Live announcements for this farmer's district and crops (saved copy when offline). */
export async function fetchAnnouncements(profile: FarmProfile): Promise<Announcement[]> {
  const q = new URLSearchParams({ district: profile.district, crops: profile.crops.join(',') }).toString();
  const res = await backendJson<{ items: Announcement[] }>(`/announcements?${q}`, undefined, 12000);
  if (res && Array.isArray(res.items)) {
    AsyncStorage.setItem(ANNOUNCEMENTS_CACHE, JSON.stringify(res.items)).catch(() => undefined);
    return res.items;
  }
  try {
    const raw = await AsyncStorage.getItem(ANNOUNCEMENTS_CACHE);
    return raw ? (JSON.parse(raw) as Announcement[]) : [];
  } catch {
    return [];
  }
}

/** Announcements shown in the Alerts tab and as phone notifications (once each). */
export function announcementAlerts(items: Announcement[], lang: LanguageCode, district: string): AlertItem[] {
  return items.map((a) => ({
    id: `ann-${a.id}`,
    title: localizedText(a.title, lang),
    message: localizedText(a.body, lang),
    timeLabel: lang === 'rw' ? 'Itangazo' : lang === 'fr' ? 'Annonce' : 'Announcement',
    severity: a.priority === 'important' ? 'warning' : 'info',
    district,
    createdAt: a.createdAt,
    link: a.link ?? undefined,
  }));
}

export async function fetchIdeas(): Promise<FeatureIdea[] | null> {
  const device = await getInstallId();
  const res = await backendJson<{ items: FeatureIdea[] }>(`/ideas?device=${encodeURIComponent(device)}`, undefined, 12000);
  return res && Array.isArray(res.items) ? res.items : null;
}

export async function toggleIdeaVote(id: string): Promise<{ voted: boolean; votes: number } | null> {
  return backendJson('/ideas/vote', { id, device: await getInstallId() }, 12000);
}

export async function sendFeedback(input: {
  category: FeedbackCategory;
  message: string;
  rating: number | null;
  profile: FarmProfile;
}): Promise<boolean> {
  const res = await backendJson<{ ok: boolean }>(
    '/feedback',
    {
      category: input.category,
      message: input.message,
      rating: input.rating,
      district: input.profile.district,
      language: input.profile.language,
      appVersion: Constants.expoConfig?.version ?? '',
      platform: Platform.OS,
      device: await getInstallId(),
    },
    15000
  );
  return Boolean(res?.ok);
}
