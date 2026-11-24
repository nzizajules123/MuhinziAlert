import { getCropDisplayName, t } from '@/constants/i18n';
import { CropGuide, CropId, LanguageCode, PresetCropId } from '@/types/app';

const PRESET_CROP_TIPS: Record<LanguageCode, Record<PresetCropId, string[]>> = {
  en: {
    beans: [
      'Plant seeds 3 cm deep while soil is moist from morning showers.',
      'Keep 40 cm spacing between rows so rainwater drains cleanly.',
      "Apply organic compost before Tuesday's heavy rain arrives.",
    ],
    maize: [
      'Plant 2 seeds per hole at 5 cm depth with 75 cm between rows.',
      'Wait 24 hours on steep slopes after heavy rain before sowing.',
      'Apply basal organic manure or DAP mixed lightly with topsoil.',
    ],
    irish_potatoes: [
      'Use sprouted disease-free seed tubers planted 10 cm deep in ridges.',
      'Build 30 cm drainage ridges so excess rain does not rot tubers.',
      'Inspect leaves early for late blight after humid mornings.',
    ],
    cassava: [
      'Plant 25 cm healthy stem cuttings at a 45° angle in loose soil.',
      'Space cuttings 1 meter apart to ensure strong root development.',
      'Keep field weed-free during the first 6 weeks after planting.',
    ],
  },
  rw: {
    beans: [
      'Tera imbuto mu bujyakuzimu bwa cm 3 ubutaka bukiri buhehereye.',
      'Siga cm 40 hagati y’imirongo kugira ngo amazi y’imvura atareka.',
      'Shyiramo ifumbire y’imborera mbere y’imvura nyinshi yo ku wa Kabiri.',
    ],
    maize: [
      'Tera impeke 2 mu mwobo wa cm 5, usige cm 75 hagati y’imirongo.',
      'Tegereza amasaha 24 ahantu hahanamye nyuma y’imvura nyinshi.',
      'Vanga ifumbire y’imborera n’ubutaka mbere yo gutera.',
    ],
    irish_potatoes: [
      'Koresha imbuto z’ibirayi zimeze neza utere mu bujyakuzimu bwa cm 10.',
      'Kora amayogi ya cm 30 kugira ngo amazi y’imvura ataboza imbuto.',
      'Genzura amababi buri gitondo wirinde indwara ya mubabaro.',
    ],
    cassava: [
      'Tera ingeri z’imyumbati za cm 25 zikomeye kandi zitagira indwara.',
      'Siga metero 1 hagati y’ingeri kugira ngo imizi ikure neza.',
      'Bagara umurima neza mu byumweru 6 bya mbere nyuma yo gutera.',
    ],
  },
  fr: {
    beans: [
      'Plantez les graines à 3 cm de profondeur tant que le sol est humide.',
      'Gardez 40 cm entre les rangs pour un bon drainage de la pluie.',
      'Appliquez du compost organique avant les fortes pluies de mardi.',
    ],
    maize: [
      'Semez 2 graines par poquet à 5 cm avec 75 cm entre les rangs.',
      'Attendez 24h sur les pentes raides après de fortes pluies.',
      'Incorporez du fumier organique dans le sol avant le semis.',
    ],
    irish_potatoes: [
      'Plantez des tubercules germés sains à 10 cm dans des buttes.',
      'Formez des billons de 30 cm pour éviter la pourriture due à la pluie.',
      'Surveillez les feuilles contre le mildiou après les matins humides.',
    ],
    cassava: [
      'Plantez des boutures saines de 25 cm inclinées à 45°.',
      'Espacez les boutures de 1 mètre pour favoriser les racines.',
      'Désherbez régulièrement durant les 6 premières semaines.',
    ],
  },
};

function getCustomCropDefaultTips(cropName: string, lang: LanguageCode): string[] {
  if (lang === 'rw') {
    return [
      `Tegura ubutaka buhehereye neza mbere yo gutera ${cropName}.`,
      `Siba imiringoti ikikije umurima kugira ngo imvura itareka ku ${cropName}.`,
      `Shyiramo ifumbire y'imborera kandi ugenzure ibyonnyi buri cyumweru.`,
    ];
  }
  if (lang === 'fr') {
    return [
      `Préparez un sol meuble et bien drainé pour planter ${cropName}.`,
      `Dégagez les canaux d'évacuation avant les fortes averses.`,
      `Ajoutez du compost organique et surveillez les ravageurs chaque semaine.`,
    ];
  }
  return [
    `Prepare loose, moist, well-drained soil before planting ${cropName}.`,
    `Keep drainage channels clear so heavy showers do not waterlog roots.`,
    `Apply organic compost and inspect leaves early for pests or blight.`,
  ];
}

export function getCropGuide(cropId: CropId, lang: LanguageCode): CropGuide {
  const dict = t(lang);
  const name = getCropDisplayName(cropId, lang, false);
  const shortName = getCropDisplayName(cropId, lang, true);
  const presetMap = PRESET_CROP_TIPS[lang] ?? PRESET_CROP_TIPS.en;
  const tips =
    cropId in presetMap
      ? presetMap[cropId as PresetCropId]
      : getCustomCropDefaultTips(name, lang);

  const timeline = [
    {
      id: 'prepare',
      title: dict.prepareSoil,
      statusLabel: dict.done,
      state: 'done' as const,
    },
    {
      id: 'plant',
      title: dict.bestPlantingWindow,
      statusLabel: dict.now,
      state: 'active' as const,
    },
    {
      id: 'weed',
      title: dict.firstWeeding,
      statusLabel: dict.inThreeWeeks,
      state: 'upcoming' as const,
    },
  ];

  const narration = `${name}. ${dict.bestPlantingWindow}: ${dict.now}. ${tips.join(' ')}`;

  return {
    cropId,
    name,
    shortName,
    timeline,
    tips,
    narration,
  };
}
