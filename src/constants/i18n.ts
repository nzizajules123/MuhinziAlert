import { LanguageCode, PresetCropId } from '@/types/app';

export interface TranslationDict {
  appName: string;
  tagline: string;
  chooseLanguage: string;
  continueBtn: string;
  stepOf: string;
  whereDoYouFarm: string;
  selectSectorSubtitle: string;
  province: string;
  district: string;
  sector: string;
  cell: string;
  village: string;
  whatDoYouGrow: string;
  saveAndViewForecast: string;
  selectOption: string;
  searchPlace: string;
  rainChance: string;
  rainShowers: string;
  lightRain: string;
  partlyCloudy: string;
  sunny: string;
  thunderstorm: string;
  plantingStatus: string;
  goodToPlant: string;
  waitToPlant: string;
  steadyRainfallExpected: string;
  heavyRainCaution: string;
  drySpellCaution: string;
  sevenDayForecast: string;
  rainPercent: string;
  today: string;
  noInternetDial: string;
  onAnyPhone: string;
  tabHome: string;
  tabCrops: string;
  tabAlerts: string;
  cropPlantingGuide: string;
  seasonTimeline: string;
  nowActive: string;
  prepareSoil: string;
  bestPlantingWindow: string;
  firstWeeding: string;
  done: string;
  now: string;
  inThreeWeeks: string;
  thisWeeksActionTips: string;
  listenUmva: string;
  stopListening: string;
  alertsAndSmsSync: string;
  lastUpdated: string;
  receiveWeeklySms: string;
  getFreeRainTexts: string;
  phoneNumberLabel: string;
  saveSmsSettings: string;
  smsSaved: string;
  recentAlerts: string;
  aiFarmAdvisor: string;
  meteoRwanda: string;
  todaysMeteoExplained: string;
  tapAQuestion: string;
  askPlaceholder: string;
  quickQ1: string;
  quickQ2: string;
  quickQ3: string;
  liveAdvice: string;
  askAi: string;
  plantPrefix: string;
  weatherAlert: string;
  justNow: string;
  viewForecast: string;
  dismiss: string;
  changeLocation: string;
  editFarmSetup: string;
  ussdSimulatorTitle: string;
  ussdSimulatorDesc: string;
  dialNow: string;
  registerViaUssd: string;
  addOtherCrop: string;
  otherCropPlaceholder: string;
  addCropBtn: string;
  analyzingCropAi: string;
  aiMeteoAnalysis: string;
  liveVoiceChat: string;
  tapToSpeak: string;
  listening: string;
  thinking: string;
  speaking: string;
  tapToStop: string;
  micPermissionDenied: string;
  voiceChatHint: string;
  endVoiceChat: string;
  crops: Record<PresetCropId, string>;
  cropsShort: Record<PresetCropId, string>;
}

export const translations: Record<LanguageCode, TranslationDict> = {
  en: {
    appName: 'MuhinziAlert',
    tagline: 'Weather & planting advice for Rwandan farmers',
    chooseLanguage: 'Hitamo ururimi / Choose language',
    continueBtn: 'Continue / Komeza',
    stepOf: 'Step 1 of 2',
    whereDoYouFarm: 'Where do you farm?',
    selectSectorSubtitle: 'Select your sector for accurate rain and soil alerts.',
    province: 'Province',
    district: 'District',
    sector: 'Sector',
    cell: 'Cell',
    village: 'Village',
    whatDoYouGrow: 'What do you grow?',
    saveAndViewForecast: 'Save & View Forecast',
    selectOption: 'Select',
    searchPlace: 'Search...',
    rainChance: 'Rain Chance',
    rainShowers: 'Rain Showers',
    lightRain: 'Light Rain',
    partlyCloudy: 'Partly Cloudy',
    sunny: 'Mostly Sunny',
    thunderstorm: 'Thunderstorm',
    plantingStatus: 'PLANTING STATUS',
    goodToPlant: 'Good to Plant',
    waitToPlant: 'Wait to Plant',
    steadyRainfallExpected: 'Steady rainfall expected next {days} days',
    heavyRainCaution: 'Heavy storms expected — secure seedlings first',
    drySpellCaution: 'Low rain expected — water soil before planting',
    sevenDayForecast: '7-Day Forecast',
    rainPercent: 'Rain %',
    today: 'Today',
    noInternetDial: 'No internet? Dial',
    onAnyPhone: 'on any phone.',
    tabHome: 'Home',
    tabCrops: 'Crops',
    tabAlerts: 'Alerts',
    cropPlantingGuide: 'Crop Planting Guide',
    seasonTimeline: 'Season Timeline',
    nowActive: 'Now Active',
    prepareSoil: 'Prepare Soil',
    bestPlantingWindow: 'Best Planting Window',
    firstWeeding: 'First Weeding',
    done: 'Done',
    now: 'Now',
    inThreeWeeks: 'In 3 wks',
    thisWeeksActionTips: "This Week's Action Tips",
    listenUmva: 'Listen / Umva',
    stopListening: 'Stop / Hagarika',
    alertsAndSmsSync: 'Alerts & SMS Sync',
    lastUpdated: 'Last updated:',
    receiveWeeklySms: 'Receive Weekly SMS Alerts',
    getFreeRainTexts: 'Get free rain & planting texts offline',
    phoneNumberLabel: 'Phone Number (MTN / Airtel)',
    saveSmsSettings: 'Sync to Firebase',
    smsSaved: 'Saved & synced',
    recentAlerts: 'Recent Alerts',
    aiFarmAdvisor: 'AI Farm Advisor',
    meteoRwanda: 'Meteo Rwanda',
    todaysMeteoExplained: "Today's Meteo Explained",
    tapAQuestion: 'Tap a question:',
    askPlaceholder: 'Ask about rain or crops...',
    quickQ1: 'Explain {mm}mm rainfall',
    quickQ2: 'When to apply fertilizer?',
    quickQ3: 'Storm protection tips',
    liveAdvice: 'Live Advice',
    askAi: 'Ask AI',
    plantPrefix: 'Plant',
    weatherAlert: 'WEATHER ALERT',
    justNow: 'Just now',
    viewForecast: 'View Forecast',
    dismiss: 'Dismiss',
    changeLocation: 'Change Farm Location',
    editFarmSetup: 'Edit Farm Setup',
    ussdSimulatorTitle: 'Offline USSD (*384*7507#)',
    ussdSimulatorDesc: 'Dial on any basic phone or test USSD registration synced to Firebase.',
    dialNow: 'Dial *384*7507#',
    registerViaUssd: 'Sync USSD Registration',
    addOtherCrop: 'Grow something else? Add your crop',
    otherCropPlaceholder: 'e.g. Coffee, Tomatoes, Bananas, Sorghum...',
    addCropBtn: 'Add',
    analyzingCropAi: 'AI analyzing crop with live Meteo data...',
    aiMeteoAnalysis: 'AI + Meteo Analysis',
    liveVoiceChat: 'Live Voice AI',
    tapToSpeak: 'Tap mic & speak',
    listening: 'Listening... Tap to send',
    thinking: 'AI analyzing your voice & Meteo...',
    speaking: 'Speaking... Tap to interrupt',
    tapToStop: 'Tap to stop',
    micPermissionDenied: 'Microphone permission is required for voice chat.',
    voiceChatHint: 'Speak in Kinyarwanda, English, or French about your crops or rain.',
    endVoiceChat: 'End Voice Chat',
    crops: {
      maize: 'Maize',
      beans: 'Beans',
      irish_potatoes: 'Irish Potatoes',
      cassava: 'Cassava',
    },
    cropsShort: {
      maize: 'Maize',
      beans: 'Beans',
      irish_potatoes: 'Potatoes',
      cassava: 'Cassava',
    },
  },
  rw: {
    appName: 'MuhinziAlert',
    tagline: 'Iteganyagihe n’inama z’ubuhinzi ku bahinzi b’u Rwanda',
    chooseLanguage: 'Hitamo ururimi / Choose language',
    continueBtn: 'Komeza / Continue',
    stepOf: 'Intambwe 1 kuri 2',
    whereDoYouFarm: 'Uhingira he?',
    selectSectorSubtitle: 'Hitamo umurenge wawe kugira ngo ubone amakuru y’imvura n’ubutaka.',
    province: 'Intara',
    district: 'Akarere',
    sector: 'Umurenge',
    cell: 'Akagari',
    village: 'Umudugudu',
    whatDoYouGrow: 'Uhinga iki?',
    saveAndViewForecast: 'Bika & Reba Iteganyagihe',
    selectOption: 'Hitamo',
    searchPlace: 'Shakisha...',
    rainChance: 'Amahirwe y’imvura',
    rainShowers: 'Imvura yoroheje',
    lightRain: 'Imvura nke',
    partlyCloudy: 'Ibicu bike',
    sunny: 'Izuba ryinshi',
    thunderstorm: 'Imvura y’inkuba',
    plantingStatus: 'IGIHE CYO GUTERA',
    goodToPlant: 'Igihe cyiza cyo gutera',
    waitToPlant: 'Tegereza mbere yo gutera',
    steadyRainfallExpected: 'Imvura iringaniye iteganyijwe mu minsi {days} iri imbere',
    heavyRainCaution: 'Imvura nyinshi iteganyijwe — rinda ingemwe mbere',
    drySpellCaution: 'Imvura ni nke — vomerera ubutaka mbere yo gutera',
    sevenDayForecast: 'Iteganyagihe ry’Iminsi 7',
    rainPercent: 'Imvura %',
    today: 'Uyu munsi',
    noInternetDial: 'Nta interineti? Kanda',
    onAnyPhone: 'kuri telefoni iyo ari yo yose.',
    tabHome: 'Ahabanza',
    tabCrops: 'Ibihingwa',
    tabAlerts: 'Amakuru',
    cropPlantingGuide: 'Inama zo Gutera Ibihingwa',
    seasonTimeline: 'Ingengabihe y’Igihembwe',
    nowActive: 'Ubu Birakora',
    prepareSoil: 'Gutegura Ubutaka',
    bestPlantingWindow: 'Igihe Cyiza cyo Gutera',
    firstWeeding: 'Kubagara bwa Mbere',
    done: 'Byakozwe',
    now: 'Ubu',
    inThreeWeeks: 'Mu byumweru 3',
    thisWeeksActionTips: 'Inama z’Iki Cyumweru',
    listenUmva: 'Umva / Listen',
    stopListening: 'Hagarika / Stop',
    alertsAndSmsSync: 'Amakuru & SMS',
    lastUpdated: 'Biheruka kuvugururwa:',
    receiveWeeklySms: 'Bona SMS buri Cyumweru',
    getFreeRainTexts: 'Bona ubutumwa bw’imvura n’ubuhinzi nta interineti',
    phoneNumberLabel: 'Nimero ya Telefoni (MTN / Airtel)',
    saveSmsSettings: 'Bika muri Firebase',
    smsSaved: 'Byabitswe neza',
    recentAlerts: 'Amakuru Aheruka',
    aiFarmAdvisor: 'Umujyanama AI w’Ubuhinzi',
    meteoRwanda: 'Meteo Rwanda',
    todaysMeteoExplained: 'Iteganyagihe ry’Uyu Munsi',
    tapAQuestion: 'Kanda ku kibazo:',
    askPlaceholder: 'Baza iby’imvura cyangwa ibihingwa...',
    quickQ1: 'Sobanura imvura ya {mm}mm',
    quickQ2: 'Ifumbire ishyirwamo ryari?',
    quickQ3: 'Uko barinda imvura nyinshi',
    liveAdvice: 'Inama z’Ako Kanya',
    askAi: 'Baza AI',
    plantPrefix: 'Tera',
    weatherAlert: 'UMUBURO W’ITEGANYAGIHE',
    justNow: 'Ubu nonaha',
    viewForecast: 'Reba Iteganyagihe',
    dismiss: 'Funga',
    changeLocation: 'Hindura Aho Uhingira',
    editFarmSetup: 'Hindura Umwirondoro w’Umurima',
    ussdSimulatorTitle: 'USSD Nta Interineti (*384*7507#)',
    ussdSimulatorDesc: 'Kanda kuri telefoni isanzwe cyangwa wiyandikishe kuri Firebase binyuze muri USSD.',
    dialNow: 'Kanda *384*7507#',
    registerViaUssd: 'Iyandikishe kuri USSD',
    addOtherCrop: 'Uhinga ikindi gihingwa? Cyandike hano',
    otherCropPlaceholder: 'Urugero: Ikawa, Inyanya, Ibitoki, Amasaka...',
    addCropBtn: 'Ongeraho',
    analyzingCropAi: 'AI irimo gusesengura igihingwa n’iteganyagihe...',
    aiMeteoAnalysis: 'Isesengura rya AI + Meteo',
    liveVoiceChat: 'Ikiganiro mu Majwi',
    tapToSpeak: 'Kanda mikoro uvuge',
    listening: 'Ndateze amatwi... Kanda wohereze',
    thinking: 'AI irimo kumva no gusesengura...',
    speaking: 'AI iravuga... Kanda uhagarike',
    tapToStop: 'Kanda uhagarike',
    micPermissionDenied: 'Uruhushya rwa mikoro rurakenewe kugira ngo uvugane na AI.',
    voiceChatHint: 'Vuga mu Kinyarwanda, Icyongereza cyangwa Igifaransa ku bihingwa cyangwa imvura.',
    endVoiceChat: 'Soza Ikiganiro',
    crops: {
      maize: 'Ibigori',
      beans: 'Ibishyimbo',
      irish_potatoes: 'Ibirayi',
      cassava: 'Imyumbati',
    },
    cropsShort: {
      maize: 'Ibigori',
      beans: 'Ibishyimbo',
      irish_potatoes: 'Ibirayi',
      cassava: 'Imyumbati',
    },
  },
  fr: {
    appName: 'MuhinziAlert',
    tagline: 'Météo et conseils agricoles pour les agriculteurs rwandais',
    chooseLanguage: 'Hitamo ururimi / Choisir la langue',
    continueBtn: 'Continuer / Komeza',
    stepOf: 'Étape 1 sur 2',
    whereDoYouFarm: 'Où cultivez-vous ?',
    selectSectorSubtitle: 'Sélectionnez votre secteur pour des alertes pluie et sol précises.',
    province: 'Province',
    district: 'District',
    sector: 'Secteur',
    cell: 'Cellule',
    village: 'Village',
    whatDoYouGrow: 'Que cultivez-vous ?',
    saveAndViewForecast: 'Enregistrer & Voir la Météo',
    selectOption: 'Choisir',
    searchPlace: 'Rechercher...',
    rainChance: 'Risque de pluie',
    rainShowers: 'Averses de pluie',
    lightRain: 'Pluie légère',
    partlyCloudy: 'Partiellement nuageux',
    sunny: 'Ensoleillé',
    thunderstorm: 'Orage',
    plantingStatus: 'STATUT DE SEMIS',
    goodToPlant: 'Bon moment pour planter',
    waitToPlant: 'Attendre avant de planter',
    steadyRainfallExpected: 'Pluies régulières prévues les {days} prochains jours',
    heavyRainCaution: 'Fortes pluies prévues — protégez les jeunes pousses',
    drySpellCaution: 'Peu de pluie prévue — arrosez avant le semis',
    sevenDayForecast: 'Prévisions sur 7 jours',
    rainPercent: 'Pluie %',
    today: "Aujourd'hui",
    noInternetDial: 'Pas d’internet ? Composez',
    onAnyPhone: 'sur tout téléphone.',
    tabHome: 'Accueil',
    tabCrops: 'Cultures',
    tabAlerts: 'Alertes',
    cropPlantingGuide: 'Guide de Plantation',
    seasonTimeline: 'Calendrier de Saison',
    nowActive: 'Actif',
    prepareSoil: 'Préparer le Sol',
    bestPlantingWindow: 'Meilleure Période de Semis',
    firstWeeding: 'Premier Sarclage',
    done: 'Fait',
    now: 'Maintenant',
    inThreeWeeks: 'Dans 3 sem.',
    thisWeeksActionTips: 'Conseils de la Semaine',
    listenUmva: 'Écouter / Umva',
    stopListening: 'Arrêter / Hagarika',
    alertsAndSmsSync: 'Alertes & Synchro SMS',
    lastUpdated: 'Mis à jour :',
    receiveWeeklySms: 'Recevoir les Alertes SMS',
    getFreeRainTexts: 'Recevez gratuitement les alertes pluie hors ligne',
    phoneNumberLabel: 'Téléphone (MTN / Airtel)',
    saveSmsSettings: 'Synchroniser Firebase',
    smsSaved: 'Enregistré',
    recentAlerts: 'Alertes Récentes',
    aiFarmAdvisor: 'Conseiller Agricole IA',
    meteoRwanda: 'Meteo Rwanda',
    todaysMeteoExplained: 'Météo du Jour Expliquée',
    tapAQuestion: 'Choisissez une question :',
    askPlaceholder: 'Posez une question sur la pluie ou les cultures...',
    quickQ1: 'Expliquer {mm}mm de pluie',
    quickQ2: 'Quand appliquer l’engrais ?',
    quickQ3: 'Conseils contre les orages',
    liveAdvice: 'Conseil en Direct',
    askAi: 'Demander IA',
    plantPrefix: 'Planter',
    weatherAlert: 'ALERTE MÉTÉO',
    justNow: 'À l’instant',
    viewForecast: 'Voir Prévisions',
    dismiss: 'Fermer',
    changeLocation: 'Changer de Localisation',
    editFarmSetup: 'Modifier Ma Ferme',
    ussdSimulatorTitle: 'USSD Hors Ligne (*384*7507#)',
    ussdSimulatorDesc: 'Composez sur tout téléphone ou synchronisez votre inscription USSD sur Firebase.',
    dialNow: 'Composer *384*7507#',
    registerViaUssd: 'Synchroniser USSD',
    addOtherCrop: 'Autre culture ? Ajoutez la vôtre',
    otherCropPlaceholder: 'Ex: Café, Tomates, Bananes, Sorgho...',
    addCropBtn: 'Ajouter',
    analyzingCropAi: 'IA analyse votre culture avec la météo...',
    aiMeteoAnalysis: 'Analyse IA + Météo',
    liveVoiceChat: 'Chat Vocal IA',
    tapToSpeak: 'Appuyez et parlez',
    listening: 'Écoute... Appuyez pour envoyer',
    thinking: 'IA analyse votre voix et la météo...',
    speaking: 'Parle... Appuyez pour arrêter',
    tapToStop: 'Appuyez pour arrêter',
    micPermissionDenied: 'L’autorisation du microphone est requise pour le chat vocal.',
    voiceChatHint: 'Parlez en kinyarwanda, anglais ou français de vos cultures ou de la pluie.',
    endVoiceChat: 'Terminer',
    crops: {
      maize: 'Maïs',
      beans: 'Haricots',
      irish_potatoes: 'Pommes de terre',
      cassava: 'Manioc',
    },
    cropsShort: {
      maize: 'Maïs',
      beans: 'Haricots',
      irish_potatoes: 'Pommes de terre',
      cassava: 'Manioc',
    },
  },
};

export function t(lang: LanguageCode): TranslationDict {
  return translations[lang] ?? translations.en;
}

export function getCropDisplayName(
  cropId: string,
  lang: LanguageCode,
  short = false
): string {
  const dict = t(lang);
  const map = short ? dict.cropsShort : dict.crops;
  if (cropId in map) {
    return map[cropId as PresetCropId];
  }
  return cropId
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

