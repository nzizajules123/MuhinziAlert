/**
 * MuhinziAlert USSD Webhook Handler (*384*7507#)
 * Compatible with Africa's Talking / MTN / Airtel USSD Gateways + Firebase Admin SDK.
 *
 * Uses the `rwanda` npm package so USSD farmers have access to ALL 5 Provinces,
 * ALL 30 Districts, ALL 416 Sectors, ALL Cells, and ALL Villages — identical to the mobile app!
 * Registers/updates farmers directly into Firestore `farmers/{phoneNumber}`.
 */

const { Provinces, Districts, Sectors, Cells, Villages } = require('rwanda');

const PAGE_SIZE = 5;

const PROVINCE_LABELS = {
  North: 'North (Amajyaruguru)',
  South: 'South (Amajyepfo)',
  East: 'East (Iburasirazuba)',
  West: 'West (Iburengerazuba)',
  Kigali: 'Kigali City',
};

const PRESET_CROPS = ['beans', 'maize', 'irish_potatoes', 'cassava'];

function getProvincesList() {
  return Provinces();
}

function getDistrictsList(province) {
  const list = Districts({ provinces: province });
  return Array.isArray(list) ? [...list].sort() : [];
}

function getSectorsList(province, district) {
  const raw = Sectors({ province, district });
  if (!Array.isArray(raw)) return [];
  const unique = Array.from(new Set(raw));
  const exact = unique.filter((sector) => {
    try {
      const cells = Cells({ province, district, sector });
      return Array.isArray(cells) && cells.length > 0;
    } catch {
      return false;
    }
  });
  return (exact.length > 0 ? exact : unique).sort();
}

function getCellsList(province, district, sector) {
  const list = Cells({ province, district, sector });
  return Array.isArray(list) ? [...list].sort() : [];
}

function getVillagesList(province, district, sector, cell) {
  const list = Villages({ province, district, sector, cell });
  return Array.isArray(list) ? [...list].sort() : [];
}

/**
 * Parses a sequence of user tokens where "98" advances page and "99" goes back a page.
 * Returns { selectedIndex, page, consumed } — if selectedIndex is null, user is still paging.
 */
function resolvePaginatedStep(tokens, startIdx, totalItems) {
  let page = 0;
  const maxPage = Math.max(0, Math.ceil(totalItems / PAGE_SIZE) - 1);

  for (let i = startIdx; i < tokens.length; i++) {
    const val = tokens[i];
    if (val === '98') {
      page = Math.min(maxPage, page + 1);
      continue;
    }
    if (val === '99') {
      page = Math.max(0, page - 1);
      continue;
    }
    const num = Number(val);
    if (Number.isInteger(num) && num >= 1) {
      const globalIdx = page * PAGE_SIZE + (num - 1);
      if (globalIdx >= 0 && globalIdx < totalItems) {
        return { selectedIndex: globalIdx, page, nextIdx: i + 1 };
      }
    }
    return { selectedIndex: null, page, nextIdx: i + 1, invalid: true };
  }

  return { selectedIndex: null, page, nextIdx: tokens.length };
}

function formatPaginatedMenu(header, items, page, labelFn = (x) => x) {
  const start = page * PAGE_SIZE;
  const slice = items.slice(start, start + PAGE_SIZE);
  const lines = slice.map((item, idx) => `${idx + 1}. ${labelFn(item)}`);
  if (start + PAGE_SIZE < items.length) {
    lines.push('98. Next / Komeza');
  }
  if (page > 0) {
    lines.push('99. Prev / Subira');
  }
  return `CON ${header}\n${lines.join('\n')}`;
}

/**
 * Call this from a Firebase Cloud Function (exports.ussd = onRequest(...)) or Express/HTTP route.
 * @param {import('firebase-admin/firestore').Firestore} db
 * @param {{ sessionId: string, phoneNumber: string, text: string }} body
 * @param {{ onRegistered?: (farmer: Record<string, any>) => Promise<void> }} [options]
 * @returns {Promise<string>} USSD response string starting with CON or END
 */
async function handleUssdRequest(db, body, options = {}) {
  const phoneNumber = (body.phoneNumber || '').trim();
  const text = (body.text || '').trim();
  const parts = text === '' ? [] : text.split('*');

  const farmerRef = db.collection('farmers').doc(phoneNumber);
  const farmerSnap = await farmerRef.get();

  // Returning farmer flow (unless they selected "3" to update their location)
  let tokens = parts;
  let isUpdatingLocation = false;

  if (farmerSnap.exists) {
    const farmer = farmerSnap.data();

    if (parts.length === 0) {
      return (
        // Keep under the ~182-character USSD screen limit (longer replies fail the session)
        `CON MuhinziAlert - ${farmer.district}\n` +
        `1. Iteganyagihe/Weather\n` +
        `2. Inama/Planting tips\n` +
        `3. SMS (${farmer.smsEnabled ? 'ON' : 'OFF'})\n` +
        `4. Umwirondoro/Profile\n` +
        `5. Hindura/Update farm`
      );
    }

    if (parts[0] === '1') {
      return (
        `END ${farmer.district} (${farmer.sector}) Meteo:\n` +
        `22C | 75% Rain (18mm)\n` +
        `Steady rainfall expected next 4 days. Good window for ${(farmer.crops || ['beans']).join(', ')}.`
      );
    }

    if (parts[0] === '2') {
      const modes = Array.isArray(farmer.modes) && farmer.modes.length ? farmer.modes : ['crops'];
      if (modes.includes('livestock') && !modes.includes('crops')) {
        return (
          `END Livestock Tips (${farmer.mainLivestock || 'herd'}):\n` +
          `- Keep shelter dry & clean water daily\n` +
          `- Protect young from cold/rain\n` +
          `- Follow vet vaccine schedule`
        );
      }
      if (modes.includes('trees') && !modes.includes('crops')) {
        return (
          `END Tree Tips (${farmer.mainTree || 'orchard'}):\n` +
          `- Mulch 10cm away from trunk\n` +
          `- Stake young trees before wind\n` +
          `- Clear slope erosion trenches`
        );
      }
      return (
        `END Planting Tips (${(farmer.crops || ['beans']).join(', ')}):\n` +
        `- Plant in moist soil (3-5cm deep)\n` +
        `- Clear field drainage channels\n` +
        `- Apply organic compost before rain`
      );
    }

    if (parts[0] === '3') {
      const nextSms = !farmer.smsEnabled;
      await farmerRef.set(
        { smsEnabled: nextSms, updatedAt: new Date().toISOString() },
        { merge: true }
      );
      return (
        `END Weekly SMS Alerts: ${nextSms ? 'ON (Active)' : 'OFF'}\n` +
        `Phone: ${phoneNumber}\n` +
        `District: ${farmer.district}`
      );
    }

    if (parts[0] === '4') {
      const modes = Array.isArray(farmer.modes) && farmer.modes.length ? farmer.modes : ['crops'];
      return (
        `END My Farm Profile:\n` +
        `${farmer.district} > ${farmer.sector}\n` +
        `Modes: ${modes.join(', ')}\n` +
        `Main: ${(farmer.crops || []).join(', ') || farmer.mainLivestock || farmer.mainTree || '-'}`
      );
    }

    if (parts[0] === '5') {
      isUpdatingLocation = true;
      tokens = parts.slice(1);
    }
  }

  // Step 1: Language selection
  if (tokens.length === 0) {
    return (
      `CON ${isUpdatingLocation ? 'Update Farm Location' : 'Welcome to MuhinziAlert!'}\n` +
      `Hitamo ururimi / Language:\n` +
      `1. Kinyarwanda\n` +
      `2. English\n` +
      `3. Francais`
    );
  }

  const langMap = { '1': 'rw', '2': 'en', '3': 'fr' };
  const language = langMap[tokens[0]] || 'rw';

  // Step 2: Province (all 5 from `rwanda`)
  const provinces = getProvincesList();
  const provStep = resolvePaginatedStep(tokens, 1, provinces.length);
  if (provStep.selectedIndex === null) {
    const header =
      language === 'rw'
        ? 'Hitamo Intara:'
        : language === 'fr'
          ? 'Choisissez la Province :'
          : 'Select Province:';
    return formatPaginatedMenu(
      header,
      provinces,
      provStep.page,
      (p) => PROVINCE_LABELS[p] || p
    );
  }
  const province = provinces[provStep.selectedIndex];

  // Step 3: District (all districts in selected province from `rwanda`)
  const districts = getDistrictsList(province);
  const distStep = resolvePaginatedStep(tokens, provStep.nextIdx, districts.length);
  if (distStep.selectedIndex === null) {
    const header =
      language === 'rw'
        ? `Akarere (${province}):`
        : language === 'fr'
          ? `District (${province}) :`
          : `Select District (${province}):`;
    return formatPaginatedMenu(header, districts, distStep.page);
  }
  const district = districts[distStep.selectedIndex];

  // Step 4: Sector (all sectors in selected district from `rwanda`)
  const sectors = getSectorsList(province, district);
  const secStep = resolvePaginatedStep(tokens, distStep.nextIdx, sectors.length);
  if (secStep.selectedIndex === null) {
    const header =
      language === 'rw'
        ? `Umurenge (${district}):`
        : language === 'fr'
          ? `Secteur (${district}) :`
          : `Select Sector (${district}):`;
    return formatPaginatedMenu(header, sectors, secStep.page);
  }
  const sector = sectors[secStep.selectedIndex];

  // Step 5: Cell (all cells in selected sector from `rwanda`)
  const cells = getCellsList(province, district, sector);
  const cellStep = resolvePaginatedStep(tokens, secStep.nextIdx, cells.length);
  if (cellStep.selectedIndex === null) {
    const header =
      language === 'rw'
        ? `Akagari (${sector}):`
        : language === 'fr'
          ? `Cellule (${sector}) :`
          : `Select Cell (${sector}):`;
    return formatPaginatedMenu(header, cells, cellStep.page);
  }
  const cell = cells[cellStep.selectedIndex];

  // Step 6: Village (all villages in selected cell from `rwanda`)
  const villages = getVillagesList(province, district, sector, cell);
  const vilStep = resolvePaginatedStep(tokens, cellStep.nextIdx, villages.length);
  if (vilStep.selectedIndex === null) {
    const header =
      language === 'rw'
        ? `Umudugudu (${cell}):`
        : language === 'fr'
          ? `Village (${cell}) :`
          : `Select Village (${cell}):`;
    return formatPaginatedMenu(header, villages, vilStep.page);
  }
  const village = villages[vilStep.selectedIndex];

  // Step 7: Crop / Livestock / Trees selection (backward-compatible 1-4 crops + 5 other + 6 livestock + 7 trees)
  const cropToken = tokens[vilStep.nextIdx];
  if (!cropToken) {
    return (
      `CON Ubuhinzi / Farm type:\n` +
      `1. Beans 2. Maize\n` +
      `3. Potatoes 4. Cassava\n` +
      `5. Other crop\n` +
      `6. Livestock/Aborozi\n` +
      `7. Trees/Ibiti`
    );
  }

  let modes = ['crops'];
  let mainLivestock = null;
  let mainTree = null;
  if (cropToken === '6') {
    const animalToken = tokens[vilStep.nextIdx + 1];
    if (!animalToken) {
      return (
        `CON Hitamo itungo / Animal:\n` +
        `1. Cattle/Inka\n` +
        `2. Goats/Ihene\n` +
        `3. Poultry/Inkoko\n` +
        `4. Pigs/Ingurube\n` +
        `5. Sheep 6. Rabbits`
      );
    }
    const animals = ['cattle', 'goats', 'poultry', 'pigs', 'sheep', 'rabbits'];
    mainLivestock = animals[Number(animalToken) - 1] || 'cattle';
    modes = ['livestock'];
    const farmerDoc = {
      id: phoneNumber,
      phoneNumber,
      language,
      province,
      district,
      sector,
      cell,
      village,
      crops: [],
      modes,
      mainLivestock,
      livestockProfiles: [{ species: mainLivestock }],
      smsEnabled: true,
      source: 'ussd',
      onboardingCompleted: true,
      updatedAt: new Date().toISOString(),
    };
    await farmerRef.set(farmerDoc, { merge: true });
    if (typeof options.onRegistered === 'function') {
      try {
        await options.onRegistered(farmerDoc);
      } catch {
        // ignore SMS failure during USSD END
      }
    }
    return `END Murakoze! Registered ${district} > ${sector}\nMode: Livestock (${mainLivestock})\nSMS alerts & care tips: ON.`;
  }
  if (cropToken === '7') {
    const treeToken = tokens[vilStep.nextIdx + 1];
    if (!treeToken) {
      return (
        `CON Hitamo ibiti / Trees:\n` +
        `1. Avocado 2. Mango\n` +
        `3. Citrus 4. Coffee\n` +
        `5. Banana 6. Timber`
      );
    }
    const trees = ['avocado', 'mango', 'citrus', 'coffee', 'banana', 'grevillea'];
    mainTree = trees[Number(treeToken) - 1] || 'avocado';
    modes = ['trees'];
    const farmerDoc = {
      id: phoneNumber,
      phoneNumber,
      language,
      province,
      district,
      sector,
      cell,
      village,
      crops: [],
      modes,
      mainTree,
      treePlots: [{ species: mainTree }],
      smsEnabled: true,
      source: 'ussd',
      onboardingCompleted: true,
      updatedAt: new Date().toISOString(),
    };
    await farmerRef.set(farmerDoc, { merge: true });
    if (typeof options.onRegistered === 'function') {
      try {
        await options.onRegistered(farmerDoc);
      } catch {
        // ignore SMS failure during USSD END
      }
    }
    return `END Murakoze! Registered ${district} > ${sector}\nMode: Trees (${mainTree})\nMulching & rain alerts: ON.`;
  }

  let crop = PRESET_CROPS[Number(cropToken) - 1];
  if (cropToken === '5') {
    const customCrop = tokens[vilStep.nextIdx + 1];
    if (!customCrop) {
      return `CON Andika igihingwa cyawe / Type your crop name (e.g. Coffee, Tomatoes):`;
    }
    crop = customCrop.trim().toLowerCase().replace(/\s+/g, '_');
  }
  if (!crop) {
    crop = 'beans';
  }

  // Save complete 5-level Rwanda location + crop to shared Firebase Firestore `farmers` collection
  const farmerDoc = {
    id: phoneNumber,
    phoneNumber,
    language,
    province,
    district,
    sector,
    cell,
    village,
    crops: [crop],
    smsEnabled: true,
    source: 'ussd',
    onboardingCompleted: true,
    updatedAt: new Date().toISOString(),
  };

  await farmerRef.set(farmerDoc, { merge: true });

  if (typeof options.onRegistered === 'function') {
    try {
      await options.onRegistered(farmerDoc);
    } catch {
      // Do not fail USSD END response if SMS gateway is temporarily unreachable
    }
  }

  return (
    `END Murakoze! Mwiyandikishije kuri MuhinziAlert.\n` +
    `${province} > ${district} > ${sector} > ${cell} > ${village}\n` +
    `Igihingwa: ${crop}\n` +
    `Muzajya mubona ubutumwa bw'iteganyagihe kuri SMS.`
  );
}

module.exports = {
  handleUssdRequest,
  getProvincesList,
  getDistrictsList,
  getSectorsList,
  getCellsList,
  getVillagesList,
};
