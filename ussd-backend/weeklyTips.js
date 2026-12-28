/**
 * Weekly SMS tips for farmers with basic phones.
 *
 * Every Monday morning (Kigali time) each farmer with SMS on (and weeklyTips not turned off)
 * gets one short SMS: the week's rain forecast for their district, one tip for one of their
 * crops at this time of the season, and any disease reported by neighbours.
 * Each farmer gets at most one per week (`lastTipsWeek` on their Firestore record).
 */
const { sendAfricasTalkingSms } = require('./africasTalking');
const { getDistrictCoordinates } = require('./districts');
const { getOutbreaks } = require('./outbreaks');
const { normalizeRwandaPhone } = require('./smsAlerts');
const { kigaliNow, weekId } = require('./weeks');

const t = (lang, en, rw, fr) => (lang === 'rw' ? rw : lang === 'fr' ? fr : en);

/** Season phase by month in Rwanda: Season A Sep–Jan, B Feb–Jun, dry season Jul–Aug. */
function phaseOf(month) {
  if ([9, 10, 2, 3].includes(month)) return 'plant';
  if ([11, 12, 4, 5].includes(month)) return 'grow';
  if ([1, 6, 7].includes(month)) return 'harvest';
  return 'prep';
}

// [en, rw, fr]
const TIPS = {
  maize: {
    plant: [
      'Plant maize at 75x25cm with compost and a capful of DAP per hole once the soil is moist.',
      "Tera ibigori ku ntera ya 75x25cm, ushyire ifumbire y'imborera n'agacupa ka DAP mu mwobo, ubutaka butose.",
      'Semez le maïs à 75x25 cm avec du compost et une capsule de DAP par trou, sol humide.',
    ],
    grow: [
      'Check maize for fall armyworm (holes, sawdust in the funnel). Weed and add urea on a dry day.',
      "Suzuma ibigori urebe nkongwa (imyobo, ivu mu mutwe wabyo). Bagara kandi ushyire ure ku munsi w'izuba.",
      'Surveillez la chenille légionnaire (trous, sciure dans le cornet). Désherbez et mettez l’urée par temps sec.',
    ],
    harvest: [
      'Harvest maize when husks are dry. Dry cobs well before storing in hermetic bags.',
      'Sarura ibigori iyo ibishishwa byumye. Bumutse neza mbere yo kubibika mu mifuka ifunze neza.',
      'Récoltez quand les spathes sont sèches. Séchez bien avant de stocker en sacs hermétiques.',
    ],
    prep: [
      'Prepare maize fields: clear residues, dig in manure and get certified seed before the rains.',
      "Tegura imirima y'ibigori: kuraho ibisigazwa, shyiramo ifumbire y'imborera, ushake imbuto nziza mbere y'imvura.",
      'Préparez les champs: retirez les résidus, enfouissez le fumier, prévoyez des semences certifiées.',
    ],
  },
  beans: {
    plant: [
      'Plant beans in rows 40x10cm after good rain. Add compost; beans need little nitrogen.',
      "Tera ibishyimbo ku murongo wa 40x10cm nyuma y'imvura nziza. Shyiramo ifumbire y'imborera.",
      'Semez les haricots en lignes 40x10 cm après une bonne pluie. Ajoutez du compost.',
    ],
    grow: [
      'Weed beans twice before flowering. Watch for spots on leaves and pods in wet weather.',
      "Bagara ibishyimbo kabiri mbere yo kurabya. Witondere amabara ku mababi no ku miteja mu gihe cy'imvura.",
      'Désherbez deux fois avant la floraison. Surveillez les taches sur feuilles et gousses par temps humide.',
    ],
    harvest: [
      'Harvest beans when most pods are dry. Dry them on a tarpaulin, not on bare ground.',
      'Sarura ibishyimbo iyo imiteja myinshi yumye. Bianike ku ihema, atari hasi ku butaka.',
      'Récoltez quand la plupart des gousses sont sèches. Séchez sur une bâche, pas sur le sol.',
    ],
    prep: [
      'Keep clean, healthy bean seed for next season and store it dry in hermetic bags.',
      "Bika imbuto nziza z'ibishyimbo z'igihembwe gitaha ahantu humutse cyangwa mu mifuka ifunze neza.",
      'Gardez des semences saines pour la prochaine saison, au sec en sacs hermétiques.',
    ],
  },
  irish_potatoes: {
    plant: [
      'Plant clean seed potatoes at 70x30cm with NPK 17-17-17 and manure.',
      "Tera imbuto z'ibirayi zizewe ku ntera ya 70x30cm, ushyiremo NPK 17-17-17 n'ifumbire y'imborera.",
      'Plantez des semences saines à 70x30 cm avec du NPK 17-17-17 et du fumier.',
    ],
    grow: [
      'Earth up potatoes and check for late blight (dark wet patches on leaves) after rain.',
      "Rundanya ibirayi kandi urebe mildiyu (amabara yirabura ku mababi) nyuma y'imvura.",
      'Buttez les pommes de terre et surveillez le mildiou (taches sombres) après la pluie.',
    ],
    harvest: [
      'Cut potato stems 2 weeks before harvest. Store potatoes in a dark, cool, airy place.',
      "Kata ibiti by'ibirayi ibyumweru 2 mbere yo gusarura. Bibike ahantu h'umwijima, hakonje, hinjira umwuka.",
      'Coupez les fanes 2 semaines avant la récolte. Stockez au frais, au noir et aéré.',
    ],
    prep: [
      "Rotate: don't plant potatoes where potatoes or tomatoes grew last season.",
      'Simburanya: ntutere ibirayi aho byari biri cyangwa aho inyanya zari ziri igihembwe gishize.',
      'Rotation: ne replantez pas là où il y avait pommes de terre ou tomates la saison passée.',
    ],
  },
  cassava: {
    plant: [
      'Plant 25cm cassava cuttings from healthy plants at 1x1m. Avoid stems with spotted, twisted leaves.',
      "Tera ingeri z'imyumbati za 25cm zivuye ku biti bizima, ku ntera ya 1x1m. Irinde ibiti bifite amababi arwaye.",
      'Plantez des boutures saines de 25 cm à 1x1 m. Évitez les tiges aux feuilles tachées ou déformées.',
    ],
    grow: [
      'Weed cassava in the first 3 months. Pull out and burn plants with mosaic or brown streak signs.',
      'Bagara imyumbati mu mezi 3 ya mbere. Randura kandi utwike ibiti birwaye.',
      'Désherbez les 3 premiers mois. Arrachez et brûlez les plants malades (mosaïque, striure brune).',
    ],
    harvest: [
      'Harvest cassava from 9-12 months as needed. Process roots within 2 days; dry chips store better.',
      'Sarura imyumbati kuva ku mezi 9-12 ukurikije ibyo ukeneye. Yitunganye mu minsi 2; iyumye ibikwa neza.',
      'Récoltez entre 9 et 12 mois selon vos besoins. Transformez sous 2 jours; les cossettes sèches se gardent mieux.',
    ],
    prep: [
      'Select healthy cassava stems for planting and keep them in the shade until planting.',
      "Toranya ibiti by'imyumbati bizima byo gutera, ubibike mu gicucu kugeza igihe cyo gutera.",
      "Choisissez des tiges saines pour les boutures et gardez-les à l'ombre jusqu'à la plantation.",
    ],
  },
  _general: {
    plant: [
      "Plant when the soil is moist to a hand's depth. Use compost and certified seed.",
      "Tera iyo ubutaka butose kugeza ku bujyakuzimu bw'ikiganza. Koresha ifumbire y'imborera n'imbuto zemewe.",
      "Semez quand le sol est humide sur une main de profondeur. Utilisez compost et semences certifiées.",
    ],
    grow: [
      'Weed on dry days and walk your field twice a week to spot pests early.',
      "Bagara ku minsi y'izuba, usure umurima kabiri mu cyumweru urebe ibyonnyi hakiri kare.",
      'Désherbez par temps sec et visitez le champ deux fois par semaine pour repérer les ravageurs.',
    ],
    harvest: [
      'Dry your harvest well and store it off the floor in clean bags.',
      'Umutsa neza umusaruro wawe, uwubike mu mifuka isukuye kandi itari hasi.',
      'Séchez bien la récolte et stockez-la en sacs propres, surélevés.',
    ],
    prep: [
      'Use the dry weeks to make compost and dig drainage channels before the rains.',
      "Koresha ibyumweru by'izuba ukora ifumbire y'imborera n'imiringoti mbere y'imvura.",
      'Profitez des semaines sèches pour faire du compost et creuser des rigoles.',
    ],
  },
};

const LIVESTOCK_TIPS = {
  cattle: [
    'Keep cattle shed dry, clean drinking troughs daily, and check for ticks after heavy rain.',
    'Rinda ikiraro cy’inka cyumye, sukura amazi yo kunywa buri munsi, ugenzure ibirozi nyuma y’imvura.',
    'Gardez l’étable sèche, nettoyez les abreuvoirs chaque jour et vérifiez les tiques après la pluie.',
  ],
  goats: [
    'Keep goats dry off wet ground, trim hooves, and watch for coughing during cold rains.',
    'Rinda ihene ubutaka butose, sukura ikiraro kandi ugenzure inkorora mu gihe cy’imvura.',
    'Gardez les chèvres au sec et surveillez la toux pendant les pluies fraîches.',
  ],
  poultry: [
    'Keep poultry litter dry, protect chicks from cold drafts, and disinfect feeders weekly.',
    'Rinda inyoni n’imishwi ubukonje n’ubushuhe mu kiraro, sukura ibikoresho buri cyumweru.',
    'Gardez la litière sèche, protégez les poussins du froid et désinfectez les mangeoires.',
  ],
  pigs: [
    'Separate sick pigs early, wash pens daily, and provide clean cool water during warm spells.',
    'Tanya ingurube irwaye hakiri kare, sukura ikiraro buri munsi, uhe amazi meza yo kunywa.',
    'Isolez vite les porcs malades, lavez l’enclos et donnez de l’eau propre et fraîche.',
  ],
  sheep: [
    'Rotate grazing or keep bedding dry to prevent foot rot and internal worms in sheep.',
    'Simburanya urwuri cyangwa urinde intama ubushuhe wirinde indwara z’amajanja n’inzoka.',
    'Faites tourner les pâturages et gardez la litière sèche contre les vers et le piétin.',
  ],
  rabbits: [
    'Feed wilted clean fodder (never wet grass), keep hutches shaded, and give fresh water daily.',
    'Gaburira inkwavu ibyatsi byumye neza (ntibibe bitose), zirinde izuba kandi uzihe amazi meza.',
    'Donnez du fourrage fané et sec, gardez les clapiers ombragés avec eau propre chaque jour.',
  ],
  _general: [
    'Provide clean water, dry shelter and follow your sector vet schedule for vaccines and deworming.',
    'Tanga amazi meza, ikiraro cyumye kandi ukurikize gahunda y’inkingo na veterineri w’umurenge.',
    'Assurez eau propre, abri sec et suivez le calendrier de vaccination du vétérinaire de secteur.',
  ],
};

const TREE_TIPS = [
  'Mulch around young fruit trees to hold soil moisture, keeping mulch 10cm away from the trunk.',
  'Shyira isaso irinda ubuhehere ku biti bito by’imbuto, uyishyire kuri cm 10 uvuye ku giti.',
  'Paillez autour des jeunes arbres fruitiers à 10 cm du tronc pour garder l’humidité du sol.',
  'Stake young trees before storms and clear slope drainage trenches to stop soil erosion.',
  'Fata ibiti bito n’ibiti byo kubishyigikira mbere y’imiyaga, usibe imiringoti irwanya isuri.',
  'Tuteurez les jeunes arbres avant les orages et dégagez les rigoles contre l’érosion.',
  'Prune dead or crossing branches after harvest to let sunlight reach developing fruit.',
  'Kata amashami yumye cyangwa abangamiranaga nyuma yo gusarura kugira ngo urumuri rwinjire.',
  'Taillez les branches mortes ou croisées après la récolte pour laisser passer la lumière.',
];

const LANG_INDEX = { en: 0, rw: 1, fr: 2 };

function tipFor(farmer, week, month) {
  const langIdx = LANG_INDEX[farmer.language] ?? 0;
  const modes = Array.isArray(farmer.modes) && farmer.modes.length ? farmer.modes : ['crops'];
  const activeMode = modes[week % modes.length];

  if (activeMode === 'livestock') {
    const speciesList = (farmer.livestockProfiles || []).map((p) => p.species).filter((s) => LIVESTOCK_TIPS[s]);
    const main = speciesList.length ? speciesList[week % speciesList.length] : farmer.mainLivestock || '_general';
    return (LIVESTOCK_TIPS[main] || LIVESTOCK_TIPS._general)[langIdx];
  }
  if (activeMode === 'trees') {
    return TREE_TIPS[week % TREE_TIPS.length][langIdx];
  }
  const crops = (farmer.crops || []).filter((c) => TIPS[c]);
  const crop = crops.length ? crops[week % crops.length] : '_general';
  return TIPS[crop][phaseOf(month)][langIdx];
}

async function weekForecast(district) {
  const { lat, lon } = getDistrictCoordinates(district);
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    '&daily=precipitation_sum,precipitation_probability_max&timezone=Africa%2FKigali&forecast_days=7';
  const res = await fetch(url);
  if (!res.ok) return null;
  const d = (await res.json()).daily;
  const days = d.time.length;
  const rainDays = d.precipitation_probability_max.filter((p, i) => p >= 50 || (d.precipitation_sum[i] || 0) >= 2).length;
  const mm = Math.round(d.precipitation_sum.reduce((a, b) => a + (b || 0), 0));
  return { days, rainDays, mm };
}

/** Builds the SMS text for one farmer (also used by the admin preview route). */
async function composeTips(db, farmer, caches = {}) {
  const lang = farmer.language || 'en';
  const now = kigaliNow();
  const weekNum = Number(weekId().slice(-2));
  const district = farmer.district;

  caches.weather = caches.weather || new Map();
  if (!caches.weather.has(district)) caches.weather.set(district, await weekForecast(district).catch(() => null));
  const w = caches.weather.get(district);

  const outbreaks = await getOutbreaks(db, {
    district,
    sector: farmer.sector,
    farmerId: normalizeRwandaPhone(farmer.phoneNumber || farmer.id) || farmer.id,
  }).catch(() => ({ items: [] }));
  const top = outbreaks.items.find((o) => o.alert);

  const parts = [`MuhinziAlert (${district}):`];
  if (w) {
    parts.push(
      t(
        lang,
        `Rain on ${w.rainDays} of 7 days, about ${w.mm}mm.`,
        `Imvura iteganyijwe iminsi ${w.rainDays} kuri 7, hafi ${w.mm}mm.`,
        `Pluie ${w.rainDays} jours sur 7, environ ${w.mm} mm.`
      )
    );
  }
  parts.push(tipFor(farmer, weekNum, now.month));
  if (top) {
    const name = top.names[lang] || top.names.en || Object.values(top.names)[0] || top.key;
    const n = top.neighbours;
    parts.push(
      t(
        lang,
        `Alert: ${name} reported by ${n} farmer${n === 1 ? '' : 's'} near you. Check your crops.`,
        `Icyitonderwa: ${name} yabonywe n'abahinzi ${n} hafi yawe. Suzuma ibihingwa byawe.`,
        `Alerte : ${name} signalé par ${n} agriculteur${n === 1 ? '' : 's'} près de chez vous. Vérifiez vos cultures.`
      )
    );
  }
  return parts.join(' ').slice(0, 459); // at most 3 SMS parts
}

/** Sends this week's tips to every SMS farmer who hasn't had them yet. */
async function runWeeklyTips(db, { force = false } = {}) {
  if (typeof db.listSmsFarmers !== 'function') return { checked: 0, sent: 0, error: 'listing not supported' };
  const week = weekId();
  const farmers = await db.listSmsFarmers();
  const caches = {};
  let sent = 0;
  let skipped = 0;
  for (const farmer of farmers) {
    const phone = normalizeRwandaPhone(farmer.phoneNumber || farmer.id);
    if (!phone || !farmer.district || farmer.weeklyTips === false) {
      skipped += 1;
      continue;
    }
    if (!force && farmer.lastTipsWeek === week) continue;
    const message = await composeTips(db, farmer, caches);
    const result = await sendAfricasTalkingSms({ to: phone, message });
    if (result.sent) {
      sent += 1;
      await db.collection('farmers').doc(phone).set({ lastTipsWeek: week }, { merge: true });
    }
  }
  return { week, checked: farmers.length, skipped, sent };
}

/** Checks every hour; sends on Monday from 07:00 Kigali time. WEEKLY_TIPS=0 turns it off. */
function startWeeklyTipsSchedule(db) {
  if (process.env.WEEKLY_TIPS === '0') {
    console.log('[weekly tips] schedule disabled');
    return;
  }
  const tick = () => {
    const now = kigaliNow();
    if (now.weekday !== 1 || now.hour < 7) return;
    runWeeklyTips(db)
      .then((r) => r.sent && console.log('[weekly tips]', JSON.stringify(r)))
      .catch((err) => console.error('[weekly tips] failed', err));
  };
  setTimeout(tick, 3 * 60 * 1000);
  setInterval(tick, 60 * 60 * 1000);
  console.log('[weekly tips] Monday SMS tips enabled');
}

module.exports = { composeTips, runWeeklyTips, startWeeklyTipsSchedule, phaseOf };
