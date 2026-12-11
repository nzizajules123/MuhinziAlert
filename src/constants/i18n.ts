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
  greetingMorning: string;
  greetingAfternoon: string;
  greetingEvening: string;
  farmInsights: string;
  soilMoisture: string;
  diseaseRisk: string;
  season: string;
  climateZone: string;
  plantingScore: string;
  quickActions: string;
  actionAskAi: string;
  actionCropGuide: string;
  actionAlerts: string;
  actionOffline: string;
  rainfall: string;
  rainyDays: string;
  highLow: string;
  activeAlerts: string;
  severityDanger: string;
  severityWarning: string;
  severityInfo: string;
  offlineTitle: string;
  offlineSub: string;
  yourFarm: string;
  seeAll: string;
  stepsDone: string;
  aiPowered: string;
  tipsCount: string;
  tabCalendar: string;
  tabSettings: string;
  quickPlanWeek: string;
  quickRemind: string;
  quickWhatToday: string;
  actionAdded: string;
  actionDone: string;
  actionRemoved: string;
  actionPlanned: string;
  openCalendar: string;
  aiCanAct: string;
  farmCalendar: string;
  planMyWeek: string;
  planMyWeekSub: string;
  planning: string;
  planAdded: string;
  planNothing: string;
  addTask: string;
  editTask: string;
  noTasksDay: string;
  noTasksHint: string;
  upcoming: string;
  overdue: string;
  taskTitle: string;
  taskTitlePlaceholder: string;
  categoryLabel: string;
  dateLabel: string;
  timeLabel: string;
  notesLabel: string;
  notesPlaceholder: string;
  save: string;
  deleteLabel: string;
  anyTime: string;
  reminderOn: string;
  tasksCount: string;
  settings: string;
  profileSection: string;
  languageLabel: string;
  notificationsSection: string;
  weatherAlertsLabel: string;
  weatherAlertsDesc: string;
  taskRemindersLabel: string;
  taskRemindersDesc: string;
  dailyBriefingLabel: string;
  dailyBriefingDesc: string;
  backgroundLabel: string;
  backgroundDesc: string;
  permissionLabel: string;
  permissionGranted: string;
  permissionDenied: string;
  permissionAsk: string;
  enable: string;
  testNotification: string;
  testSent: string;
  notSupportedWeb: string;
  badgeLabel: string;
  badgeDesc: string;
  aiSection: string;
  aiDetailLabel: string;
  aiShort: string;
  aiDetailed: string;
  aiAutoSpeakLabel: string;
  clearChat: string;
  chatCleared: string;
  dataSection: string;
  clearCompleted: string;
  clearedN: string;
  resetApp: string;
  resetConfirm: string;
  cancel: string;
  aboutSection: string;
  version: string;
  aiEngine: string;
  cloudSync: string;
  connected: string;
  offlineMode: string;
  smsShort: string;
  voiceHandsFree: string;
  voiceHandsFreeOn: string;
  voiceAutoStopHint: string;
  voiceNotHeard: string;
  voiceTranscribing: string;
  voiceAnswering: string;
  voiceElevenLabs: string;
  voiceDevice: string;
  voiceYou: string;
  voiceConnecting: string;
  voiceJustTalk: string;
  voiceTapInterrupt: string;
  voiceLive: string;
  voiceLiveFailed: string;
  voiceEnded: string;
  voiceRestart: string;
  appearance: string;
  themeSystem: string;
  themeLight: string;
  themeDark: string;
  themeDesc: string;
  aiMemoryClear: string;
  aiMemoryDesc: string;
  aiMemoryCleared: string;
  serverLabel: string;
  voiceUnavailable: string;
  voiceListeningTitle: string;
  voiceSpeakingTitle: string;
  voiceThinkingTitle: string;
  voiceReady: string;
  voiceMuted: string;
  voiceMute: string;
  voiceUnmute: string;
  voiceTranscript: string;
  voiceTryAsking: string;
  voiceRainTomorrow: string;
  voiceEnd: string;
  newChat: string;
  chatHistory: string;
  noChats: string;
  deleteChat: string;
  currentChat: string;
  messagesCount: string;
  plantDoctor: string;
  plantDoctorDesc: string;
  plantDoctorTitle: string;
  takePhoto: string;
  chooseGallery: string;
  photoTip: string;
  plantPhotoSent: string;
  plantChecking: string;
  plantDiagFailed: string;
  cameraDenied: string;
  dxHealthy: string;
  dxUnclear: string;
  dxConfidence: string;
  dxSeverity: string;
  dxSymptoms: string;
  dxCauses: string;
  dxDoToday: string;
  dxOrganic: string;
  dxChemical: string;
  dxChemicalSafety: string;
  dxPrevention: string;
  dxSeekHelp: string;
  dxDisclaimer: string;
  levelLow: string;
  levelMedium: string;
  levelHigh: string;
  photoSaved: string;
  photoError: string;
  photoNoPreview: string;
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
    greetingMorning: "Good morning",
    greetingAfternoon: "Good afternoon",
    greetingEvening: "Good evening",
    farmInsights: "Farm Insights",
    soilMoisture: "Soil moisture",
    diseaseRisk: "Disease risk",
    season: "Season",
    climateZone: "Climate zone",
    plantingScore: "Planting readiness",
    quickActions: "Quick Actions",
    actionAskAi: "Ask AI",
    actionCropGuide: "Crop guide",
    actionAlerts: "Alerts",
    actionOffline: "USSD",
    rainfall: "Rainfall",
    rainyDays: "Rainy days",
    highLow: "H {max}° · L {min}°",
    activeAlerts: "{n} active",
    severityDanger: "Urgent",
    severityWarning: "Caution",
    severityInfo: "Update",
    offlineTitle: "No internet?",
    offlineSub: "Dial *384*7507# on any phone",
    yourFarm: "Your farm",
    seeAll: "See all",
    stepsDone: "{done} of {total} stages",
    aiPowered: "AI powered",
    tipsCount: "{n} tips",
    tabCalendar: "Calendar",
    tabSettings: "Settings",
    quickPlanWeek: "Plan my farm week",
    quickRemind: "Remind me to apply fertilizer on Friday",
    quickWhatToday: "What should I do on my farm today?",
    actionAdded: "Added to calendar",
    actionDone: "Marked done",
    actionRemoved: "Removed",
    actionPlanned: "{n} tasks added to your calendar",
    openCalendar: "Open calendar",
    aiCanAct: "I can answer questions and manage your farm calendar.",
    farmCalendar: "Farm Calendar",
    planMyWeek: "AI: Plan my week",
    planMyWeekSub: "Weather-smart tasks for the next 7 days",
    planning: "Planning your week…",
    planAdded: "{n} tasks added to your calendar",
    planNothing: "Your week is already planned",
    addTask: "Add task",
    editTask: "Edit task",
    noTasksDay: "No tasks for this day",
    noTasksHint: "Tap + to add one, or let AI plan your week.",
    upcoming: "Upcoming",
    overdue: "Overdue",
    taskTitle: "Task",
    taskTitlePlaceholder: "e.g. Weed the bean field",
    categoryLabel: "Type",
    dateLabel: "Day",
    timeLabel: "Time",
    notesLabel: "Notes",
    notesPlaceholder: "Optional details",
    save: "Save",
    deleteLabel: "Delete",
    anyTime: "Any time",
    reminderOn: "Reminder set",
    tasksCount: "{n} tasks",
    settings: "Settings",
    profileSection: "Farm profile",
    languageLabel: "Language",
    notificationsSection: "Notifications",
    weatherAlertsLabel: "Weather alerts",
    weatherAlertsDesc: "Heavy rain, dry spells and disease risk",
    taskRemindersLabel: "Task reminders",
    taskRemindersDesc: "A phone reminder for each calendar task",
    dailyBriefingLabel: "Morning briefing",
    dailyBriefingDesc: "Daily reminder to check weather and tasks",
    backgroundLabel: "Background updates",
    backgroundDesc: "Check the forecast while the app is closed",
    permissionLabel: "Phone permission",
    permissionGranted: "Allowed",
    permissionDenied: "Blocked — enable in phone settings",
    permissionAsk: "Not allowed yet",
    enable: "Allow",
    testNotification: "Send a test notification",
    testSent: "Test sent — check your notifications",
    notSupportedWeb: "Phone notifications and the app badge work in the Android/iOS app.",
    badgeLabel: "App icon badge",
    badgeDesc: "{alerts} unread alerts + {tasks} tasks due",
    aiSection: "AI assistant",
    aiDetailLabel: "Answer style",
    aiShort: "Short",
    aiDetailed: "Detailed",
    aiAutoSpeakLabel: "Read answers aloud",
    clearChat: "Clear AI chat history",
    chatCleared: "Chat history cleared",
    dataSection: "Data",
    clearCompleted: "Remove completed tasks",
    clearedN: "{n} removed",
    resetApp: "Reset app",
    resetConfirm: "Delete your profile, tasks and settings on this phone?",
    cancel: "Cancel",
    aboutSection: "About",
    version: "Version",
    aiEngine: "AI engine",
    cloudSync: "Cloud sync",
    connected: "Connected",
    offlineMode: "Offline mode",
    smsShort: "SMS alerts",
    voiceHandsFree: "Hands-free",
    voiceHandsFreeOn: "Listens again after each answer",
    voiceAutoStopHint: "Speak, then pause — I will answer.",
    voiceNotHeard: "I didn't catch that. Please try again.",
    voiceTranscribing: "Understanding what you said…",
    voiceAnswering: "Preparing your answer…",
    voiceElevenLabs: "ElevenLabs voice",
    voiceDevice: "Phone voice",
    voiceYou: "You",
    voiceConnecting: "Connecting…",
    voiceJustTalk: "Listening — just talk",
    voiceTapInterrupt: "Speaking — tap to interrupt",
    voiceLive: "Gemini Live",
    voiceLiveFailed: "Live voice couldn't connect, so I switched to standard voice.",
    voiceEnded: "Call ended. Tap the mic to talk again.",
    voiceRestart: "Talk again",
    appearance: "Appearance",
    themeSystem: "System",
    themeLight: "Light",
    themeDark: "Dark",
    themeDesc: "Dark mode is easier on the eyes at night",
    aiMemoryClear: "Clear what Muhinzi remembers",
    aiMemoryDesc: "Notes about your farm, problems and plans",
    aiMemoryCleared: "Memory cleared",
    serverLabel: "MuhinziAlert server",
    voiceUnavailable: "Voice is unavailable right now, so here is the answer as text.",
    voiceListeningTitle: "Listening…",
    voiceSpeakingTitle: "Muhinzi is speaking",
    voiceThinkingTitle: "Thinking…",
    voiceReady: "Ready when you are",
    voiceMuted: "Microphone is off",
    voiceMute: "Mute",
    voiceUnmute: "Unmute",
    voiceTranscript: "Transcript",
    voiceTryAsking: "Try asking",
    voiceRainTomorrow: "Will it rain tomorrow?",
    voiceEnd: "End",
    newChat: "New chat",
    chatHistory: "Your chats",
    noChats: "No saved chats yet. Ask something to start one.",
    deleteChat: "Delete chat",
    currentChat: "Current",
    messagesCount: "{n} messages",
    plantDoctor: "Plant doctor",
    plantDoctorDesc: "Photo of a sick plant → diagnosis & cure",
    plantDoctorTitle: "Check a sick plant",
    takePhoto: "Take a photo",
    chooseGallery: "Choose from gallery",
    photoTip: "Take a close, sharp photo of the affected leaves or stem in daylight. You can type a short note first (e.g. \"beans, spots for 3 days\").",
    plantPhotoSent: "Please check this plant.",
    plantChecking: "Checking your plant…",
    plantDiagFailed: "I couldn't analyse that photo right now. Please check your internet and try again, ideally with a closer, sharper photo.",
    cameraDenied: "Camera permission is needed to take a plant photo. You can also choose one from your gallery.",
    dxHealthy: "Looks healthy",
    dxUnclear: "Photo unclear",
    dxConfidence: "Confidence",
    dxSeverity: "Severity",
    dxSymptoms: "What I see",
    dxCauses: "Likely causes",
    dxDoToday: "Do this today",
    dxOrganic: "Natural / organic treatment",
    dxChemical: "Chemical treatment",
    dxChemicalSafety: "Wear gloves and a mask, follow the label, and respect the waiting time before harvest.",
    dxPrevention: "Prevent it next time",
    dxSeekHelp: "When to get expert help",
    dxDisclaimer: "AI estimate from a photo — confirm with your local agronomist before spraying.",
    levelLow: "Low",
    levelMedium: "Medium",
    levelHigh: "High",
    photoSaved: "Photo saved to your farm records",
    photoError: "I couldn’t open that photo. Please try another one (JPG or PNG), or take a new photo.",
    photoNoPreview: "Photo sent (this browser can’t preview this photo type)",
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
    greetingMorning: "Mwaramutse",
    greetingAfternoon: "Mwiriwe",
    greetingEvening: "Mwiriwe",
    farmInsights: "Amakuru y'Umurima",
    soilMoisture: "Ubuhehere bw'ubutaka",
    diseaseRisk: "Ibyago by'indwara",
    season: "Igihembwe",
    climateZone: "Akarere k'ikirere",
    plantingScore: "Igipimo cyo gutera",
    quickActions: "Ibikorwa Byihuse",
    actionAskAi: "Baza AI",
    actionCropGuide: "Ibihingwa",
    actionAlerts: "Imiburo",
    actionOffline: "USSD",
    rainfall: "Imvura",
    rainyDays: "Iminsi y'imvura",
    highLow: "Hejuru {max}° · Hasi {min}°",
    activeAlerts: "{n} irimo",
    severityDanger: "Byihutirwa",
    severityWarning: "Witonde",
    severityInfo: "Amakuru",
    offlineTitle: "Nta interineti?",
    offlineSub: "Kanda *384*7507# kuri telefoni iyo ari yo yose",
    yourFarm: "Umurima wawe",
    seeAll: "Byose",
    stepsDone: "Ibyiciro {done} kuri {total}",
    aiPowered: "Bikoreshwa na AI",
    tipsCount: "Inama {n}",
    tabCalendar: "Kalendari",
    tabSettings: "Igenamiterere",
    quickPlanWeek: "Tegura gahunda y'icyumweru",
    quickRemind: "Unyibutse gushyira ifumbire ku wa Gatanu",
    quickWhatToday: "Nakora iki mu murima uyu munsi?",
    actionAdded: "Byongewe kuri kalendari",
    actionDone: "Byarangiye",
    actionRemoved: "Byakuweho",
    actionPlanned: "Imirimo {n} yongewe kuri kalendari",
    openCalendar: "Fungura kalendari",
    aiCanAct: "Nsubiza ibibazo kandi ngacunga kalendari y’umurima wawe.",
    farmCalendar: "Kalendari y'Umurima",
    planMyWeek: "AI: Tegura icyumweru",
    planMyWeekSub: "Imirimo ijyanye n'iteganyagihe ry'iminsi 7",
    planning: "Ndategura icyumweru…",
    planAdded: "Imirimo {n} yongewe kuri kalendari",
    planNothing: "Icyumweru cyawe gisanzwe giteguwe",
    addTask: "Ongeraho umurimo",
    editTask: "Hindura umurimo",
    noTasksDay: "Nta mirimo kuri uyu munsi",
    noTasksHint: "Kanda + wongereho, cyangwa ureke AI igutegurire icyumweru.",
    upcoming: "Imirimo iri imbere",
    overdue: "Byarenze igihe",
    taskTitle: "Umurimo",
    taskTitlePlaceholder: "urugero: Bagara umurima w'ibishyimbo",
    categoryLabel: "Ubwoko",
    dateLabel: "Umunsi",
    timeLabel: "Isaha",
    notesLabel: "Ibisobanuro",
    notesPlaceholder: "Ibisobanuro (si ngombwa)",
    save: "Bika",
    deleteLabel: "Siba",
    anyTime: "Igihe icyo ari cyo cyose",
    reminderOn: "Kwibutswa birateganyijwe",
    tasksCount: "Imirimo {n}",
    settings: "Igenamiterere",
    profileSection: "Umwirondoro w’umurima",
    languageLabel: "Ururimi",
    notificationsSection: "Ubutumwa",
    weatherAlertsLabel: "Imiburo y'ikirere",
    weatherAlertsDesc: "Imvura nyinshi, izuba ryinshi n'indwara",
    taskRemindersLabel: "Kwibutswa imirimo",
    taskRemindersDesc: "Kwibutswa kuri buri murimo uri kuri kalendari",
    dailyBriefingLabel: "Amakuru ya mu gitondo",
    dailyBriefingDesc: "Kwibutswa buri munsi kureba ikirere n'imirimo",
    backgroundLabel: "Kuvugurura mu ibanga",
    backgroundDesc: "Kureba iteganyagihe porogaramu ifunze",
    permissionLabel: "Uburenganzira bwa telefoni",
    permissionGranted: "Byemewe",
    permissionDenied: "Byahagaritswe — bifungure muri telefoni",
    permissionAsk: "Ntibiremerwa",
    enable: "Emera",
    testNotification: "Ohereza ubutumwa bwo kugerageza",
    testSent: "Byoherejwe — reba ubutumwa",
    notSupportedWeb: "Ubutumwa n'umubare ku kirango bikora muri telefoni (Android/iOS).",
    badgeLabel: "Umubare ku kirango cy'porogaramu",
    badgeDesc: "Imiburo {alerts} itarasomwa + imirimo {tasks} igeze",
    aiSection: "Umufasha wa AI",
    aiDetailLabel: "Uburyo bwo gusubiza",
    aiShort: "Bigufi",
    aiDetailed: "Birambuye",
    aiAutoSpeakLabel: "Soma ibisubizo mu ijwi",
    clearChat: "Siba ibiganiro na AI",
    chatCleared: "Ibiganiro byasibwe",
    dataSection: "Amakuru",
    clearCompleted: "Kuraho imirimo yarangiye",
    clearedN: "{n} byakuweho",
    resetApp: "Subiza porogaramu uko yari imeze",
    resetConfirm: "Gusiba umwirondoro, imirimo n’igenamiterere kuri iyi telefoni?",
    cancel: "Reka",
    aboutSection: "Ibyerekeye",
    version: "Verisiyo",
    aiEngine: "Moteri ya AI",
    cloudSync: "Guhuza na cloud",
    connected: "Bihujwe",
    offlineMode: "Nta murandasi",
    smsShort: "Ubutumwa bwa SMS",
    voiceHandsFree: "Nta gukanda",
    voiceHandsFreeOn: "Yongera kumva nyuma ya buri gisubizo",
    voiceAutoStopHint: "Vuga, hanyuma uceceke gato — ndagusubiza.",
    voiceNotHeard: "Sinumvise neza. Ongera ugerageze.",
    voiceTranscribing: "Ndumva ibyo wavuze…",
    voiceAnswering: "Ndategura igisubizo…",
    voiceElevenLabs: "Ijwi rya ElevenLabs",
    voiceDevice: "Ijwi rya telefoni",
    voiceYou: "Wowe",
    voiceConnecting: "Turimo guhuza…",
    voiceJustTalk: "Ndakumva — vuga gusa",
    voiceTapInterrupt: "Ndavuga — kanda umpagarike",
    voiceLive: "Gemini Live",
    voiceLiveFailed: "Ijwi rya Live ntiryakunze, nakoresheje ijwi risanzwe.",
    voiceEnded: "Ikiganiro cyarangiye. Kanda mikoro wongere uvuge.",
    voiceRestart: "Ongera uvuge",
    appearance: "Imigaragarire",
    themeSystem: "Nk'iya telefoni",
    themeLight: "Umucyo",
    themeDark: "Umwijima",
    themeDesc: "Umwijima uruhura amaso nijoro",
    aiMemoryClear: "Siba ibyo Muhinzi yibuka",
    aiMemoryDesc: "Ibyo yanditse ku murima wawe n'imigambi",
    aiMemoryCleared: "Byasibwe",
    serverLabel: "Seriveri ya MuhinziAlert",
    voiceUnavailable: "Ijwi ntiriboneka ubu, dore igisubizo mu nyandiko.",
    voiceListeningTitle: "Ndakumva…",
    voiceSpeakingTitle: "Muhinzi aravuga",
    voiceThinkingTitle: "Ndatekereza…",
    voiceReady: "Niteguye kukumva",
    voiceMuted: "Mikoro irafunze",
    voiceMute: "Funga",
    voiceUnmute: "Fungura",
    voiceTranscript: "Ibyavuzwe",
    voiceTryAsking: "Gerageza kubaza",
    voiceRainTomorrow: "Ejo hazagwa imvura?",
    voiceEnd: "Soza",
    newChat: "Ikiganiro gishya",
    chatHistory: "Ibiganiro byawe",
    noChats: "Nta biganiro birabikwa. Baza ikintu utangire.",
    deleteChat: "Siba ikiganiro",
    currentChat: "Kiriho",
    messagesCount: "Ubutumwa {n}",
    plantDoctor: "Muganga w'ibihingwa",
    plantDoctorDesc: "Ifoto y'igihingwa kirwaye → indwara n'umuti",
    plantDoctorTitle: "Suzuma igihingwa kirwaye",
    takePhoto: "Fata ifoto",
    chooseGallery: "Hitamo mu mafoto",
    photoTip: "Fata ifoto ya hafi kandi igaragara neza y'amababi cyangwa uruti birwaye ku manywa. Ushobora kubanza kwandika ijambo rito.",
    plantPhotoSent: "Nyamuneka suzuma iki gihingwa.",
    plantChecking: "Ndasuzuma igihingwa cyawe…",
    plantDiagFailed: "Sinashoboye gusuzuma iyo foto ubu. Reba interineti wongere ugerageze, ufate ifoto ya hafi igaragara neza.",
    cameraDenied: "Uruhushya rwa kamera rurakenewe. Ushobora no guhitamo ifoto mu mafoto yawe.",
    dxHealthy: "Kirasa n'igifite ubuzima bwiza",
    dxUnclear: "Ifoto ntigaragara neza",
    dxConfidence: "Icyizere",
    dxSeverity: "Uburemere",
    dxSymptoms: "Ibyo mbona",
    dxCauses: "Impamvu zishoboka",
    dxDoToday: "Kora ibi uyu munsi",
    dxOrganic: "Umuti kamere",
    dxChemical: "Imiti",
    dxChemicalSafety: "Ambara uturindantoki n'agapfukamunwa, ukurikize amabwiriza kandi wubahirize igihe cyo gutegereza mbere yo gusarura.",
    dxPrevention: "Uko wabyirinda",
    dxSeekHelp: "Igihe cyo gushaka impuguke",
    dxDisclaimer: "Ni igereranya rya AI rishingiye ku ifoto — banza ubaze umujyanama w'ubuhinzi mbere yo gutera umuti.",
    levelLow: "Bike",
    levelMedium: "Biringaniye",
    levelHigh: "Byinshi",
    photoSaved: "Ifoto yabitswe mu makuru y'umurima wawe",
    photoError: "Sinashoboye gufungura iyo foto. Gerageza indi (JPG cyangwa PNG) cyangwa ufate ifoto nshya.",
    photoNoPreview: "Ifoto yoherejwe (iyi mashakisha ntishobora kuyigaragaza)",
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
    greetingMorning: "Bonjour",
    greetingAfternoon: "Bon après-midi",
    greetingEvening: "Bonsoir",
    farmInsights: "Aperçu de la Ferme",
    soilMoisture: "Humidité du sol",
    diseaseRisk: "Risque de maladie",
    season: "Saison",
    climateZone: "Zone climatique",
    plantingScore: "Aptitude à planter",
    quickActions: "Actions Rapides",
    actionAskAi: "Demander à l'IA",
    actionCropGuide: "Guide cultures",
    actionAlerts: "Alertes",
    actionOffline: "USSD",
    rainfall: "Pluie",
    rainyDays: "Jours de pluie",
    highLow: "Max {max}° · Min {min}°",
    activeAlerts: "{n} actives",
    severityDanger: "Urgent",
    severityWarning: "Prudence",
    severityInfo: "Info",
    offlineTitle: "Pas d'internet ?",
    offlineSub: "Composez *384*7507# sur tout téléphone",
    yourFarm: "Votre ferme",
    seeAll: "Tout voir",
    stepsDone: "{done} sur {total} étapes",
    aiPowered: "Propulsé par l'IA",
    tipsCount: "{n} conseils",
    tabCalendar: "Calendrier",
    tabSettings: "Paramètres",
    quickPlanWeek: "Planifie ma semaine",
    quickRemind: "Rappelle-moi de mettre l'engrais vendredi",
    quickWhatToday: "Que dois-je faire aujourd'hui ?",
    actionAdded: "Ajouté au calendrier",
    actionDone: "Terminé",
    actionRemoved: "Supprimé",
    actionPlanned: "{n} tâches ajoutées au calendrier",
    openCalendar: "Ouvrir le calendrier",
    aiCanAct: "Je réponds à vos questions et gère votre calendrier.",
    farmCalendar: "Calendrier Agricole",
    planMyWeek: "IA : Planifier la semaine",
    planMyWeekSub: "Tâches adaptées à la météo sur 7 jours",
    planning: "Planification…",
    planAdded: "{n} tâches ajoutées",
    planNothing: "Votre semaine est déjà planifiée",
    addTask: "Ajouter une tâche",
    editTask: "Modifier la tâche",
    noTasksDay: "Aucune tâche ce jour",
    noTasksHint: "Touchez + pour en ajouter, ou laissez l'IA planifier.",
    upcoming: "À venir",
    overdue: "En retard",
    taskTitle: "Tâche",
    taskTitlePlaceholder: "ex. Désherber le champ de haricots",
    categoryLabel: "Type",
    dateLabel: "Jour",
    timeLabel: "Heure",
    notesLabel: "Notes",
    notesPlaceholder: "Détails (facultatif)",
    save: "Enregistrer",
    deleteLabel: "Supprimer",
    anyTime: "N'importe quand",
    reminderOn: "Rappel programmé",
    tasksCount: "{n} tâches",
    settings: "Paramètres",
    profileSection: "Profil de la ferme",
    languageLabel: "Langue",
    notificationsSection: "Notifications",
    weatherAlertsLabel: "Alertes météo",
    weatherAlertsDesc: "Fortes pluies, sécheresse, maladies",
    taskRemindersLabel: "Rappels de tâches",
    taskRemindersDesc: "Un rappel pour chaque tâche",
    dailyBriefingLabel: "Point du matin",
    dailyBriefingDesc: "Rappel quotidien météo et tâches",
    backgroundLabel: "Mises à jour en arrière-plan",
    backgroundDesc: "Vérifier la météo quand l'app est fermée",
    permissionLabel: "Autorisation du téléphone",
    permissionGranted: "Autorisé",
    permissionDenied: "Bloqué — activez dans les réglages",
    permissionAsk: "Pas encore autorisé",
    enable: "Autoriser",
    testNotification: "Envoyer une notification test",
    testSent: "Envoyé — vérifiez vos notifications",
    notSupportedWeb: "Notifications et badge disponibles sur l'app Android/iOS.",
    badgeLabel: "Badge de l'icône",
    badgeDesc: "{alerts} alertes non lues + {tasks} tâches dues",
    aiSection: "Assistant IA",
    aiDetailLabel: "Style de réponse",
    aiShort: "Court",
    aiDetailed: "Détaillé",
    aiAutoSpeakLabel: "Lire les réponses à voix haute",
    clearChat: "Effacer l'historique IA",
    chatCleared: "Historique effacé",
    dataSection: "Données",
    clearCompleted: "Supprimer les tâches terminées",
    clearedN: "{n} supprimées",
    resetApp: "Réinitialiser l'app",
    resetConfirm: "Supprimer profil, tâches et réglages sur ce téléphone ?",
    cancel: "Annuler",
    aboutSection: "À propos",
    version: "Version",
    aiEngine: "Moteur IA",
    cloudSync: "Synchronisation cloud",
    connected: "Connecté",
    offlineMode: "Mode hors ligne",
    smsShort: "Alertes SMS",
    voiceHandsFree: "Mains libres",
    voiceHandsFreeOn: "Réécoute après chaque réponse",
    voiceAutoStopHint: "Parlez, puis faites une pause — je réponds.",
    voiceNotHeard: "Je n'ai pas bien entendu. Réessayez.",
    voiceTranscribing: "Je comprends ce que vous avez dit…",
    voiceAnswering: "Je prépare la réponse…",
    voiceElevenLabs: "Voix ElevenLabs",
    voiceDevice: "Voix du téléphone",
    voiceYou: "Vous",
    voiceConnecting: "Connexion…",
    voiceJustTalk: "Je vous écoute — parlez",
    voiceTapInterrupt: "Je parle — touchez pour interrompre",
    voiceLive: "Gemini Live",
    voiceLiveFailed: "La voix Live n'a pas pu se connecter, voix standard activée.",
    voiceEnded: "Appel terminé. Touchez le micro pour reparler.",
    voiceRestart: "Reparler",
    appearance: "Apparence",
    themeSystem: "Système",
    themeLight: "Clair",
    themeDark: "Sombre",
    themeDesc: "Le mode sombre repose les yeux la nuit",
    aiMemoryClear: "Effacer la mémoire de Muhinzi",
    aiMemoryDesc: "Notes sur votre ferme et vos projets",
    aiMemoryCleared: "Mémoire effacée",
    serverLabel: "Serveur MuhinziAlert",
    voiceUnavailable: "La voix est indisponible, voici la réponse en texte.",
    voiceListeningTitle: "Je vous écoute…",
    voiceSpeakingTitle: "Muhinzi parle",
    voiceThinkingTitle: "Je réfléchis…",
    voiceReady: "Prêt quand vous l'êtes",
    voiceMuted: "Micro coupé",
    voiceMute: "Couper",
    voiceUnmute: "Activer",
    voiceTranscript: "Transcription",
    voiceTryAsking: "Essayez de demander",
    voiceRainTomorrow: "Va-t-il pleuvoir demain ?",
    voiceEnd: "Fin",
    newChat: "Nouvelle discussion",
    chatHistory: "Vos discussions",
    noChats: "Aucune discussion enregistrée. Posez une question pour commencer.",
    deleteChat: "Supprimer",
    currentChat: "En cours",
    messagesCount: "{n} messages",
    plantDoctor: "Docteur des plantes",
    plantDoctorDesc: "Photo d'une plante malade → diagnostic et traitement",
    plantDoctorTitle: "Examiner une plante malade",
    takePhoto: "Prendre une photo",
    chooseGallery: "Choisir dans la galerie",
    photoTip: "Prenez une photo nette et rapprochée des feuilles atteintes, à la lumière du jour. Vous pouvez d'abord écrire une courte note.",
    plantPhotoSent: "Pouvez-vous examiner cette plante ?",
    plantChecking: "J'examine votre plante…",
    plantDiagFailed: "Je n'ai pas pu analyser cette photo. Vérifiez la connexion et réessayez avec une photo plus nette.",
    cameraDenied: "L'accès à la caméra est nécessaire. Vous pouvez aussi choisir une photo dans la galerie.",
    dxHealthy: "Semble en bonne santé",
    dxUnclear: "Photo peu claire",
    dxConfidence: "Confiance",
    dxSeverity: "Gravité",
    dxSymptoms: "Ce que je vois",
    dxCauses: "Causes probables",
    dxDoToday: "À faire aujourd'hui",
    dxOrganic: "Traitement naturel / bio",
    dxChemical: "Traitement chimique",
    dxChemicalSafety: "Portez gants et masque, suivez l'étiquette et respectez le délai avant récolte.",
    dxPrevention: "Prévenir à l'avenir",
    dxSeekHelp: "Quand consulter un expert",
    dxDisclaimer: "Estimation de l'IA à partir d'une photo — confirmez avec un agronome avant de traiter.",
    levelLow: "Faible",
    levelMedium: "Moyenne",
    levelHigh: "Élevée",
    photoSaved: "Photo enregistrée dans vos dossiers",
    photoError: "Impossible d’ouvrir cette photo. Essayez-en une autre (JPG ou PNG) ou prenez une nouvelle photo.",
    photoNoPreview: "Photo envoyée (aperçu non pris en charge par ce navigateur)",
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

/** Crops used by the market prices and input calculator besides the four preset ones. */
const EXTRA_CROP_NAMES: Record<string, Record<LanguageCode, string>> = {
  sorghum: { en: 'Sorghum', rw: 'Amasaka', fr: 'Sorgho' },
  rice: { en: 'Rice', rw: 'Umuceri', fr: 'Riz' },
  soybean: { en: 'Soybean', rw: 'Soya', fr: 'Soja' },
  wheat: { en: 'Wheat', rw: 'Ingano', fr: 'Blé' },
  bananas: { en: 'Bananas', rw: 'Ibitoki', fr: 'Bananes' },
  cabbage: { en: 'Cabbage', rw: 'Amashu', fr: 'Chou' },
};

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
  const extra = EXTRA_CROP_NAMES[cropId.toLowerCase()];
  if (extra) return extra[lang] ?? extra.en;
  return cropId
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

