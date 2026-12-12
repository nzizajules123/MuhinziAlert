/**
 * Admin dashboard language switcher & translations (English, Kinyarwanda, Français).
 * Stored in localStorage and synced across components via a window event.
 */
import { useEffect, useState } from 'react'

import type { Lang } from './api'

const LANG_KEY = 'muhinzi_admin_lang'
const LANG_EVENT = 'muhinzi-admin-lang-change'

export function getAdminLang(): Lang {
  try {
    const v = localStorage.getItem(LANG_KEY)
    return v === 'rw' || v === 'fr' || v === 'en' ? v : 'en'
  } catch {
    return 'en'
  }
}

export function setAdminLang(lang: Lang) {
  try {
    localStorage.setItem(LANG_KEY, lang)
  } catch {
    // ignore
  }
  window.dispatchEvent(new CustomEvent(LANG_EVENT, { detail: lang }))
}

export function useAdminLang(): [Lang, (lang: Lang) => void] {
  const [lang, setLang] = useState<Lang>(getAdminLang)
  useEffect(() => {
    const onChange = (e: Event) => {
      const next = (e as CustomEvent<Lang>).detail
      if (next === 'en' || next === 'rw' || next === 'fr') setLang(next)
    }
    window.addEventListener(LANG_EVENT, onChange)
    return () => window.removeEventListener(LANG_EVENT, onChange)
  }, [])
  return [lang, setAdminLang]
}

export const CROP_NAMES: Record<string, Record<Lang, string>> = {
  maize: { en: 'Maize', rw: 'Ibigori', fr: 'Maïs' },
  beans: { en: 'Beans', rw: 'Ibishyimbo', fr: 'Haricots' },
  irish_potatoes: { en: 'Irish Potatoes', rw: 'Ibirayi', fr: 'Pommes de terre' },
  cassava: { en: 'Cassava', rw: 'Imyumbati', fr: 'Manioc' },
  sorghum: { en: 'Sorghum', rw: 'Amasaka', fr: 'Sorgho' },
  rice: { en: 'Rice', rw: 'Umuceri', fr: 'Riz' },
  soybean: { en: 'Soybean', rw: 'Soya', fr: 'Soja' },
  wheat: { en: 'Wheat', rw: 'Ingano', fr: 'Blé' },
  bananas: { en: 'Bananas', rw: 'Ibitoki', fr: 'Bananes' },
  cabbage: { en: 'Cabbage', rw: 'Amashu', fr: 'Chou' },
}

export const MONTHS_SHORT: Record<Lang, string[]> = {
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  rw: ['Mut', 'Gas', 'Wer', 'Mat', 'Gic', 'Kam', 'Nya', 'Kan', 'Nze', 'Ukw', 'Ugu', 'Uku'],
  fr: ['Janv', 'Févr', 'Mars', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sept', 'Oct', 'Nov', 'Déc'],
}

export const LOCALE_TAG: Record<Lang, string> = {
  en: 'en-GB',
  rw: 'rw-RW',
  fr: 'fr-FR',
}

export interface AdminText {
  consoleLabel: string
  dashboard: string
  newAnnouncement: string
  website: string
  signOut: string
  serverOnline: string
  serverOffline: string
  checkingServer: string
  themeLight: string
  themeDark: string
  themeSystem: string
  languageLabel: string
  groups: { insights: string; listen: string; reachOut: string }
  pages: {
    overview: { label: string; subtitle: string }
    prices: { label: string; subtitle: string }
    feedback: { label: string; subtitle: string }
    ideas: { label: string; subtitle: string }
    announcements: { label: string; subtitle: string }
  }
  login: {
    welcome: string
    subtitle: string
    password: string
    signIn: string
    signingIn: string
    backToSite: string
    heroTitle: string
  }
  common: {
    refresh: string
    allRwanda: string
    searchCropOrMarket: string
    noData: string
    votes: (n: number) => string
  }
  prices: {
    announceUpdate: string
    announceOne: string
    productsTracked: string
    retailUnit: string
    latestReport: string
    highestPrice: string
    trendingHigh: string
    nearestTo: (d: string) => string
    acrossRwanda: string
    aboveAvg: string
    normal: string
    belowAvg: string
    noRecentReport: string
    kmAway: (km: number) => string
    nationalMedian: string
    range12m: string
    bestSellMonth: string
    steady: string
    reportingMarkets: string
    emptyTitle: string
    emptySearch: (q: string) => string
    emptyNone: string
    draftLoaded: string
  }
  ai: {
    askOverview: string
    askFeedback: string
    analyzing: string
  }
}

const EN: AdminText = {
  consoleLabel: 'Admin console',
  dashboard: 'Dashboard',
  newAnnouncement: 'New announcement',
  website: 'Website',
  signOut: 'Sign out',
  serverOnline: 'Server online',
  serverOffline: 'Server unreachable',
  checkingServer: 'Checking server…',
  themeLight: 'Light',
  themeDark: 'Dark',
  themeSystem: 'System',
  languageLabel: 'Language',
  groups: { insights: 'Insights', listen: 'Listen', reachOut: 'Reach out' },
  pages: {
    overview: { label: 'Overview', subtitle: 'How farmers are using MuhinziAlert right now' },
    prices: { label: 'Product prices', subtitle: 'Retail RWF/kg crop prices across Rwandan markets' },
    feedback: { label: 'Feedback', subtitle: 'What farmers tell you from the app' },
    ideas: { label: 'Feature ideas', subtitle: 'Let farmers vote for what to build next' },
    announcements: { label: 'Announcements', subtitle: 'Send news and notifications to farmers' },
  },
  login: {
    welcome: 'Welcome back',
    subtitle: 'Sign in to the MuhinziAlert admin console.',
    password: 'Admin password',
    signIn: 'Sign in',
    signingIn: 'Signing in…',
    backToSite: 'Back to MuhinziAlert website',
    heroTitle: 'Run MuhinziAlert for every farmer in Rwanda.',
  },
  common: {
    refresh: 'Refresh',
    allRwanda: 'All Rwanda (national)',
    searchCropOrMarket: 'Search crop or market…',
    noData: 'No data',
    votes: (n) => `${n} vote${n === 1 ? '' : 's'}`,
  },
  prices: {
    announceUpdate: 'Announce price update',
    announceOne: 'Announce',
    productsTracked: 'Products tracked',
    retailUnit: 'Retail RWF / kg',
    latestReport: 'Latest market report',
    highestPrice: 'Highest price right now',
    trendingHigh: 'Trending above 12-mo avg',
    nearestTo: (d) => `Nearest markets to ${d}`,
    acrossRwanda: 'Across Rwandan markets',
    aboveAvg: 'Above average',
    normal: 'Normal',
    belowAvg: 'Below average',
    noRecentReport: 'No recent market report',
    kmAway: (km) => `${km} km away`,
    nationalMedian: 'National median',
    range12m: '12-mo range',
    bestSellMonth: 'Best sell month',
    steady: 'Steady',
    reportingMarkets: 'Reporting markets',
    emptyTitle: 'No matching crop prices',
    emptySearch: (q) => `Nothing matched "${q}". Try another crop or market name.`,
    emptyNone: 'Market price data is not available yet.',
    draftLoaded: 'Price update message pre-filled. Click AI translate on Title and Message to fill the other languages, then send.',
  },
  ai: {
    askOverview: 'AI summary',
    askFeedback: 'AI analysis',
    analyzing: 'Analyzing…',
  },
}

const RW: AdminText = {
  consoleLabel: 'Ubuyobozi',
  dashboard: 'Ikibaho',
  newAnnouncement: 'Itangazo rishya',
  website: 'Urubuga',
  signOut: 'Sohoka',
  serverOnline: 'Seriveri irakora',
  serverOffline: 'Seriveri ntikora',
  checkingServer: 'Iri kugenzura…',
  themeLight: 'Urumuri',
  themeDark: 'Umwijima',
  themeSystem: 'Sisitemu',
  languageLabel: 'Ururimi',
  groups: { insights: 'Imibare', listen: 'Kumva abahinzi', reachOut: 'Kumenyesha' },
  pages: {
    overview: { label: 'Incamake', subtitle: 'Uko abahinzi bakoresha MuhinziAlert ubu' },
    prices: { label: 'Ibiciro by’ibihingwa', subtitle: 'Ibiciro bya RWF/kg ku masoko yo mu Rwanda' },
    feedback: { label: 'Ibitekerezo', subtitle: 'Ibyo abahinzi bakubwira bavuye muri porogaramu' },
    ideas: { label: 'Ibitekerezo bishya', subtitle: 'Abahinzi batora ibyashyirwamo ubutaha' },
    announcements: { label: 'Amatangazo', subtitle: 'Ohereza amakuru n’integuza ku bahinzi' },
  },
  login: {
    welcome: 'Murakaza neza',
    subtitle: 'Injira mu buyobozi bwa MuhinziAlert.',
    password: 'Ijambobanga ry’ubuyobozi',
    signIn: 'Injira',
    signingIn: 'Kwinjira…',
    backToSite: 'Subira ku rubuga rwa MuhinziAlert',
    heroTitle: 'Yobora MuhinziAlert ku muhinzi wese mu Rwanda.',
  },
  common: {
    refresh: 'Vugurura',
    allRwanda: 'U Rwanda rwose',
    searchCropOrMarket: 'Shakisha igihingwa cyangwa isoko…',
    noData: 'Nta makuru',
    votes: (n) => `Amajwi ${n}`,
  },
  prices: {
    announceUpdate: 'Tangaza ibiciro',
    announceOne: 'Tangaza',
    productsTracked: 'Ibihingwa bikurikiranwa',
    retailUnit: 'Igiciro cya RWF / kg',
    latestReport: 'Raporo iheruka y’isoko',
    highestPrice: 'Igiciro kiri hejuru ubu',
    trendingHigh: 'Biri hejuru y’impuzandengo',
    nearestTo: (d) => `Amasoko ari hafi ya ${d}`,
    acrossRwanda: 'Ku masoko yo mu Rwanda',
    aboveAvg: 'Biri hejuru',
    normal: 'Bisanzwe',
    belowAvg: 'Biri hasi',
    noRecentReport: 'Nta raporo y’isoko iheruka',
    kmAway: (km) => `km ${km}`,
    nationalMedian: 'Igiciro cy’igihugu',
    range12m: 'Amezi 12 (hasi–hejuru)',
    bestSellMonth: 'Ukwezi kwiza kugurisha',
    steady: 'Bihagaze neza',
    reportingMarkets: 'Amasoko yatanze ibiciro',
    emptyTitle: 'Nta biciro byabonetse',
    emptySearch: (q) => `Nta cyahuye na "${q}". Gerageza irindi zina.`,
    emptyNone: 'Amakuru y’ibiciro ntaraboneka.',
    draftLoaded: 'Ubutumwa bw’ibiciro bwateguwe. Kanda AI translate ku Mutwe n’Ubutumwa kugira ngo buhindurwe mu zindi ndimi, hanyuma wohereze.',
  },
  ai: {
    askOverview: 'Incamake ya AI',
    askFeedback: 'Isesengura rya AI',
    analyzing: 'Iri gusesengura…',
  },
}

const FR: AdminText = {
  consoleLabel: 'Console admin',
  dashboard: 'Tableau de bord',
  newAnnouncement: 'Nouvelle annonce',
  website: 'Site web',
  signOut: 'Déconnexion',
  serverOnline: 'Serveur en ligne',
  serverOffline: 'Serveur hors ligne',
  checkingServer: 'Vérification…',
  themeLight: 'Clair',
  themeDark: 'Sombre',
  themeSystem: 'Système',
  languageLabel: 'Langue',
  groups: { insights: 'Aperçu', listen: 'Écoute', reachOut: 'Communication' },
  pages: {
    overview: { label: 'Vue d’ensemble', subtitle: 'Utilisation actuelle de MuhinziAlert par les agriculteurs' },
    prices: { label: 'Prix des produits', subtitle: 'Prix de détail en RWF/kg sur les marchés rwandais' },
    feedback: { label: 'Avis', subtitle: 'Retours envoyés par les agriculteurs depuis l’app' },
    ideas: { label: 'Idées', subtitle: 'Laissez les agriculteurs voter pour les prochaines fonctions' },
    announcements: { label: 'Annonces', subtitle: 'Envoyer des nouvelles et alertes aux agriculteurs' },
  },
  login: {
    welcome: 'Bon retour',
    subtitle: 'Connectez-vous à la console admin MuhinziAlert.',
    password: 'Mot de passe admin',
    signIn: 'Se connecter',
    signingIn: 'Connexion…',
    backToSite: 'Retour au site MuhinziAlert',
    heroTitle: 'Pilotez MuhinziAlert pour chaque agriculteur du Rwanda.',
  },
  common: {
    refresh: 'Actualiser',
    allRwanda: 'Tout le Rwanda (national)',
    searchCropOrMarket: 'Chercher une culture ou un marché…',
    noData: 'Aucune donnée',
    votes: (n) => `${n} vote${n === 1 ? '' : 's'}`,
  },
  prices: {
    announceUpdate: 'Annoncer les prix',
    announceOne: 'Annoncer',
    productsTracked: 'Produits suivis',
    retailUnit: 'Détail RWF / kg',
    latestReport: 'Dernier relevé',
    highestPrice: 'Prix le plus élevé',
    trendingHigh: 'Au-dessus de la moyenne',
    nearestTo: (d) => `Marchés proches de ${d}`,
    acrossRwanda: 'Sur les marchés du Rwanda',
    aboveAvg: 'Au-dessus',
    normal: 'Normal',
    belowAvg: 'En dessous',
    noRecentReport: 'Aucun relevé récent',
    kmAway: (km) => `à ${km} km`,
    nationalMedian: 'Médiane nationale',
    range12m: 'Plage 12 mois',
    bestSellMonth: 'Meilleur mois',
    steady: 'Stable',
    reportingMarkets: 'Marchés publiés',
    emptyTitle: 'Aucun prix trouvé',
    emptySearch: (q) => `Aucun résultat pour "${q}". Essayez un autre nom.`,
    emptyNone: 'Les prix du marché ne sont pas encore disponibles.',
    draftLoaded: 'Brouillon de prix prêt. Cliquez sur AI translate pour remplir les autres langues, puis envoyez.',
  },
  ai: {
    askOverview: 'Résumé IA',
    askFeedback: 'Analyse IA',
    analyzing: 'Analyse…',
  },
}

const DICT: Record<Lang, AdminText> = { en: EN, rw: RW, fr: FR }

export const at = (lang: Lang): AdminText => DICT[lang] || EN
