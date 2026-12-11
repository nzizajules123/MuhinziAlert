/**
 * Contact an expert: the farmer saves their local agronomist or extension officer once,
 * then can call, text or WhatsApp them with the AI result and photo link already written.
 */
import { createPersistedStore } from '@/services/persistedStore';
import { normalizeRwandaPhone } from '@/services/firebase';
import { FarmProfile, LanguageCode, PlantDiagnosis } from '@/types/app';

export interface ExpertContact {
  name: string;
  phone: string;
  role: 'agronomist' | 'extension' | 'promoter' | 'vet' | 'other';
}

export const expertStore = createPersistedStore<ExpertContact | null>('muhinzi_expert_contact_v1', null);
export const useExpert = expertStore.useStore;

/** What the farmer wants help with (set just before opening the expert screen). */
export interface ExpertCase {
  diagnosis: PlantDiagnosis;
  imageUrl?: string;
}

let currentCase: ExpertCase | null = null;
export const setExpertCase = (c: ExpertCase | null) => {
  currentCase = c;
};
export const getExpertCase = () => currentCase;

const L = (lang: LanguageCode, en: string, rw: string, fr: string) => (lang === 'rw' ? rw : lang === 'fr' ? fr : en);

export function expertMessage(profile: FarmProfile, contact: ExpertContact | null, c: ExpertCase | null): string {
  const lang = profile.language;
  const hello = contact?.name ? L(lang, `Hello ${contact.name}`, `Muraho ${contact.name}`, `Bonjour ${contact.name}`) : L(lang, 'Hello', 'Muraho', 'Bonjour');
  const place = `${profile.sector}, ${profile.district}`;
  if (!c) {
    return L(
      lang,
      `${hello}, I'm a farmer in ${place}. I need advice about my crops. When can we talk?`,
      `${hello}, ndi umuhinzi muri ${place}. Nkeneye inama ku bihingwa byanjye. Twavugana ryari?`,
      `${hello}, je suis agriculteur à ${place}. J'ai besoin de conseils pour mes cultures. Quand pouvons-nous parler ?`
    );
  }
  const d = c.diagnosis;
  const conf = L(lang, d.confidence, d.confidence === 'high' ? 'byizewe cyane' : d.confidence === 'medium' ? 'biringaniye' : 'bidakomeye', d.confidence === 'high' ? 'élevée' : d.confidence === 'medium' ? 'moyenne' : 'faible');
  const lines = [
    L(
      lang,
      `${hello}, I'm a farmer in ${place}. My ${d.plant} has a problem.`,
      `${hello}, ndi umuhinzi muri ${place}. ${d.plant} yanjye ifite ikibazo.`,
      `${hello}, je suis agriculteur à ${place}. Mes ${d.plant} ont un problème.`
    ),
    L(
      lang,
      `The MuhinziAlert AI check says: ${d.problem} (confidence ${conf}).`,
      `Isuzuma rya AI ya MuhinziAlert rivuga: ${d.problem} (${conf}).`,
      `Le diagnostic IA de MuhinziAlert indique : ${d.problem} (confiance ${conf}).`
    ),
    d.symptoms.length ? `${L(lang, 'Signs', 'Ibimenyetso', 'Signes')}: ${d.symptoms.slice(0, 3).join('; ')}.` : '',
    c.imageUrl ? `${L(lang, 'Photo', 'Ifoto', 'Photo')}: ${c.imageUrl}` : '',
    L(lang, 'Can you confirm and advise me what to do?', 'Mwanyemeza ikibazo mukangira inama y\'icyo nakora?', 'Pouvez-vous confirmer et me conseiller ?'),
  ];
  return lines.filter(Boolean).join('\n');
}

/** tel:, sms: and WhatsApp links for a Rwandan number. */
export function contactLinks(phone: string, message: string) {
  const normalized = normalizeRwandaPhone(phone);
  const digits = normalized.replace(/[^\d]/g, '');
  const body = encodeURIComponent(message);
  return {
    call: `tel:${normalized}`,
    sms: `sms:${normalized}?body=${body}`,
    whatsapp: `https://wa.me/${digits}?text=${body}`,
  };
}

export function isValidPhone(phone: string): boolean {
  const n = normalizeRwandaPhone(phone).replace(/[^\d]/g, '');
  return n.length >= 9;
}
