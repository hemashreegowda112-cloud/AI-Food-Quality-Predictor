import type {
  DecayCurvePoint,
  FoodCategory,
  FoodProfile,
  KineticBaseline,
  PackagingType,
  PredictionInput,
  ScenarioProjection,
} from '../types/prediction.ts';

export const FOOD_CATEGORY_LABELS: Record<FoodCategory, string> = {
  dairy: 'Dairy & Plant Milks',
  meat_poultry: 'Meat & Poultry',
  seafood: 'Seafood & Fish',
  produce: 'Fresh Produce',
  bakery: 'Bakery & Breads',
  cooked_leftovers: 'Cooked Leftovers',
  eggs_fermented: 'Eggs & Cultured',
  dry_pantry: 'Dry & Pantry',
};

export const PACKAGING_LABELS: Record<PackagingType, string> = {
  sealed_original: 'Original Sealed Pack',
  opened_container: 'Opened / Resealed',
  vacuum_sealed: 'Vacuum Sealed',
  unwrapped_exposed: 'Unwrapped / Exposed',
};

export const FOOD_PROFILES: FoodProfile[] = [
  {
    id: 'whole-milk',
    name: 'Fresh Whole Milk (Pasteurized)',
    category: 'dairy',
    categoryLabel: 'Dairy & Plant Milks',
    optimalTempC: 3,
    optimalHumidityPct: 50,
    baselineShelfLifeHours: 240, // 10 days unopened at 3C
    q10Factor: 2.7,
    humiditySensitivity: 'moderate',
    isTcsFood: true,
    freezeTolerance: 'texture_degrades',
    primaryPathway: 'Psychrotrophic lactic acid bacteria & proteolysis',
    typicalLabelDays: 10,
    notes: 'Every +3°C above 4°C cuts pasteurized milk shelf life roughly in half.',
  },
  {
    id: 'chicken-breast',
    name: 'Raw Chicken Breast',
    category: 'meat_poultry',
    categoryLabel: 'Meat & Poultry',
    optimalTempC: 1.5,
    optimalHumidityPct: 80,
    baselineShelfLifeHours: 60, // 2.5 days at 1.5C
    q10Factor: 3.0,
    humiditySensitivity: 'high_moisture_spoilage',
    isTcsFood: true,
    freezeTolerance: 'freezes_well',
    primaryPathway: 'Pseudomonas spp. surface proliferation & amine formation',
    typicalLabelDays: 3,
    notes: 'Highly perishable TCS protein; rapid pathogen growth above 4.4°C.',
  },
  {
    id: 'atlantic-salmon',
    name: 'Fresh Atlantic Salmon Fillet',
    category: 'seafood',
    categoryLabel: 'Seafood & Fish',
    optimalTempC: 0.5,
    optimalHumidityPct: 85,
    baselineShelfLifeHours: 48, // 2 days at ~0.5C
    q10Factor: 3.2,
    humiditySensitivity: 'high_moisture_spoilage',
    isTcsFood: true,
    freezeTolerance: 'freezes_well',
    primaryPathway: 'Shewanella/Photobacterium spoilage & polyunsaturated lipid oxidation',
    typicalLabelDays: 2,
    notes: 'Requires near-freezing ice-bed temperatures; oxidizes quickly when exposed to air.',
  },
  {
    id: 'baby-spinach',
    name: 'Pre-Washed Baby Spinach',
    category: 'produce',
    categoryLabel: 'Fresh Produce',
    optimalTempC: 2,
    optimalHumidityPct: 95,
    baselineShelfLifeHours: 144, // 6 days
    q10Factor: 2.4,
    humiditySensitivity: 'desiccation_sensitive',
    isTcsFood: false,
    freezeTolerance: 'texture_degrades',
    primaryPathway: 'Enzymatic leaf senescence & Pectobacterium soft rot in excess condensation',
    typicalLabelDays: 6,
    notes: 'Wilts rapidly below 75% RH; trapped surface water above 95% RH accelerates sliming.',
  },
  {
    id: 'strawberries',
    name: 'Fresh Strawberries',
    category: 'produce',
    categoryLabel: 'Fresh Produce',
    optimalTempC: 1,
    optimalHumidityPct: 90,
    baselineShelfLifeHours: 120, // 5 days
    q10Factor: 2.6,
    humiditySensitivity: 'mold_accelerated',
    isTcsFood: false,
    freezeTolerance: 'texture_degrades',
    primaryPathway: 'Botrytis cinerea (gray mold) & high respiration rate',
    typicalLabelDays: 5,
    notes: 'Warm humid environments trigger visible fungal mycelium within 18–36 hours.',
  },
  {
    id: 'sourdough-bread',
    name: 'Artisan Sourdough Bread',
    category: 'bakery',
    categoryLabel: 'Bakery & Breads',
    optimalTempC: 20,
    optimalHumidityPct: 55,
    baselineShelfLifeHours: 108, // 4.5 days at room temp
    q10Factor: 1.8,
    humiditySensitivity: 'mold_accelerated',
    isTcsFood: false,
    freezeTolerance: 'freezes_well',
    primaryPathway: 'Starch retrogradation (staling) & Penicillium/Aspergillus mold above 70% RH',
    typicalLabelDays: 5,
    notes: 'Refrigeration (2–6°C) actually accelerates starch crystallization and staling.',
  },
  {
    id: 'cheddar-cheese',
    name: 'Aged Sharp Cheddar Block',
    category: 'dairy',
    categoryLabel: 'Dairy & Plant Milks',
    optimalTempC: 4,
    optimalHumidityPct: 75,
    baselineShelfLifeHours: 720, // 30 days
    q10Factor: 2.1,
    humiditySensitivity: 'mold_accelerated',
    isTcsFood: false,
    freezeTolerance: 'texture_degrades',
    primaryPathway: 'Surface xerophilic mold growth & moisture migration',
    typicalLabelDays: 30,
    notes: 'Low water activity and salt preserve core; opened surfaces risk mold in high humidity.',
  },
  {
    id: 'shell-eggs',
    name: 'Fresh Chicken Shell Eggs',
    category: 'eggs_fermented',
    categoryLabel: 'Eggs & Cultured',
    optimalTempC: 4,
    optimalHumidityPct: 75,
    baselineShelfLifeHours: 672, // 28 days
    q10Factor: 2.2,
    humiditySensitivity: 'desiccation_sensitive',
    isTcsFood: true,
    freezeTolerance: 'do_not_freeze',
    primaryPathway: 'Albumen thinning, CO2 loss through pores & Salmonella risk if unrefrigerated',
    typicalLabelDays: 28,
    notes: 'Washed US-style eggs lose protective cuticle and must remain steadily chilled.',
  },
  {
    id: 'cooked-rice',
    name: 'Cooked White / Jasmine Rice',
    category: 'cooked_leftovers',
    categoryLabel: 'Cooked Leftovers',
    optimalTempC: 3,
    optimalHumidityPct: 60,
    baselineShelfLifeHours: 84, // 3.5 days chilled
    q10Factor: 3.1,
    humiditySensitivity: 'high_moisture_spoilage',
    isTcsFood: true,
    freezeTolerance: 'freezes_well',
    primaryPathway: 'Bacillus cereus spore germination & enterotoxin accumulation',
    typicalLabelDays: 3,
    notes: 'Extreme risk above 10°C: B. cereus heat-stable toxins can form in under 4 hours at room temp.',
  },
  {
    id: 'greek-yogurt',
    name: 'Plain Greek Yogurt',
    category: 'eggs_fermented',
    categoryLabel: 'Eggs & Cultured',
    optimalTempC: 4,
    optimalHumidityPct: 50,
    baselineShelfLifeHours: 360, // 15 days
    q10Factor: 2.3,
    humiditySensitivity: 'moderate',
    isTcsFood: true,
    freezeTolerance: 'texture_degrades',
    primaryPathway: 'Post-acidification (syneresis) & yeast/mold spoilage once opened',
    typicalLabelDays: 14,
    notes: 'Low pH (~4.2) inhibits most pathogens, extending usable window beyond best-by dates when cold.',
  },
  {
    id: 'ripe-avocado',
    name: 'Ripe Hass Avocado',
    category: 'produce',
    categoryLabel: 'Fresh Produce',
    optimalTempC: 5,
    optimalHumidityPct: 88,
    baselineShelfLifeHours: 96, // 4 days once ripe
    q10Factor: 2.5,
    humiditySensitivity: 'desiccation_sensitive',
    isTcsFood: false,
    freezeTolerance: 'texture_degrades',
    primaryPathway: 'Polyphenol oxidase browning & ethylene-driven cell wall softening',
    typicalLabelDays: 4,
    notes: 'Chilling once ripe slows softening dramatically; cut halves oxidize rapidly unless sealed.',
  },
  {
    id: 'vine-tomatoes',
    name: 'Vine-Ripened Tomatoes',
    category: 'produce',
    categoryLabel: 'Fresh Produce',
    optimalTempC: 13,
    optimalHumidityPct: 85,
    baselineShelfLifeHours: 168, // 7 days
    q10Factor: 2.0,
    humiditySensitivity: 'mold_accelerated',
    isTcsFood: false,
    freezeTolerance: 'do_not_freeze',
    primaryPathway: 'Cell membrane chilling injury (<10°C) or stem-scar fungal decay',
    typicalLabelDays: 7,
    notes: 'Best stored cool-ambient (~13°C); fridge temperatures below 7°C degrade flavor volatiles.',
  },
  {
    id: 'ground-beef',
    name: 'Fresh Ground Beef (85/15)',
    category: 'meat_poultry',
    categoryLabel: 'Meat & Poultry',
    optimalTempC: 1.5,
    optimalHumidityPct: 80,
    baselineShelfLifeHours: 48, // 2 days
    q10Factor: 3.1,
    humiditySensitivity: 'high_moisture_spoilage',
    isTcsFood: true,
    freezeTolerance: 'freezes_well',
    primaryPathway: 'High surface-area bacterial proliferation & metmyoglobin browning',
    typicalLabelDays: 2,
    notes: 'Grinding distributes surface microbes throughout; never hold above 4°C.',
  },
  {
    id: 'cooked-pasta',
    name: 'Cooked Pasta Leftovers',
    category: 'cooked_leftovers',
    categoryLabel: 'Cooked Leftovers',
    optimalTempC: 3.5,
    optimalHumidityPct: 60,
    baselineShelfLifeHours: 96, // 4 days
    q10Factor: 2.9,
    humiditySensitivity: 'high_moisture_spoilage',
    isTcsFood: true,
    freezeTolerance: 'freezes_well',
    primaryPathway: 'Mesophilic bacterial growth & surface starch dehydration',
    typicalLabelDays: 4,
    notes: 'High water activity supports rapid bacterial doubling in warm ambient conditions.',
  },
];

const CATEGORY_DEFAULTS: Record<FoodCategory, Omit<FoodProfile, 'id' | 'name' | 'category' | 'categoryLabel'>> = {
  dairy: {
    optimalTempC: 3.5,
    optimalHumidityPct: 55,
    baselineShelfLifeHours: 216,
    q10Factor: 2.6,
    humiditySensitivity: 'moderate',
    isTcsFood: true,
    freezeTolerance: 'texture_degrades',
    primaryPathway: 'Lactic souring & psychrotrophic enzymatic breakdown',
    typicalLabelDays: 9,
    notes: 'Temperature-sensitive dairy matrix.',
  },
  meat_poultry: {
    optimalTempC: 1.5,
    optimalHumidityPct: 80,
    baselineShelfLifeHours: 54,
    q10Factor: 3.0,
    humiditySensitivity: 'high_moisture_spoilage',
    isTcsFood: true,
    freezeTolerance: 'freezes_well',
    primaryPathway: 'Aerobic bacterial spoilage & protein putrefaction',
    typicalLabelDays: 2,
    notes: 'Strict cold-chain TCS item.',
  },
  seafood: {
    optimalTempC: 0.5,
    optimalHumidityPct: 85,
    baselineShelfLifeHours: 42,
    q10Factor: 3.2,
    humiditySensitivity: 'high_moisture_spoilage',
    isTcsFood: true,
    freezeTolerance: 'freezes_well',
    primaryPathway: 'Marine bacterial spoilage & trimethylamine formation',
    typicalLabelDays: 2,
    notes: 'Ultra-perishable seafood.',
  },
  produce: {
    optimalTempC: 4,
    optimalHumidityPct: 90,
    baselineShelfLifeHours: 144,
    q10Factor: 2.4,
    humiditySensitivity: 'mold_accelerated',
    isTcsFood: false,
    freezeTolerance: 'texture_degrades',
    primaryPathway: 'Respiration, moisture loss & fungal decay',
    typicalLabelDays: 6,
    notes: 'Fresh respiring plant tissue.',
  },
  bakery: {
    optimalTempC: 20,
    optimalHumidityPct: 55,
    baselineShelfLifeHours: 108,
    q10Factor: 1.8,
    humiditySensitivity: 'mold_accelerated',
    isTcsFood: false,
    freezeTolerance: 'freezes_well',
    primaryPathway: 'Starch retrogradation & surface mold growth',
    typicalLabelDays: 5,
    notes: 'Low-to-intermediate moisture baked product.',
  },
  cooked_leftovers: {
    optimalTempC: 3,
    optimalHumidityPct: 60,
    baselineShelfLifeHours: 84,
    q10Factor: 3.0,
    humiditySensitivity: 'high_moisture_spoilage',
    isTcsFood: true,
    freezeTolerance: 'freezes_well',
    primaryPathway: 'Post-cook microbial proliferation',
    typicalLabelDays: 3,
    notes: 'Prepared high-moisture food.',
  },
  eggs_fermented: {
    optimalTempC: 4,
    optimalHumidityPct: 65,
    baselineShelfLifeHours: 480,
    q10Factor: 2.2,
    humiditySensitivity: 'moderate',
    isTcsFood: true,
    freezeTolerance: 'do_not_freeze',
    primaryPathway: 'Slow acidification / membrane weakening',
    typicalLabelDays: 20,
    notes: 'Cultured or shell-protected food.',
  },
  dry_pantry: {
    optimalTempC: 18,
    optimalHumidityPct: 45,
    baselineShelfLifeHours: 4320, // 180 days
    q10Factor: 1.5,
    humiditySensitivity: 'mold_accelerated',
    isTcsFood: false,
    freezeTolerance: 'freezes_well',
    primaryPathway: 'Moisture absorption, caking & lipid rancidity',
    typicalLabelDays: 180,
    notes: 'Shelf-stable when kept dry and cool.',
  },
};

export function resolveFoodProfile(input: PredictionInput): FoodProfile {
  const matched = FOOD_PROFILES.find((item) => item.id === input.foodId);
  if (matched) {
    return matched;
  }
  const fallback = CATEGORY_DEFAULTS[input.category];
  return {
    id: input.foodId || 'custom-food',
    name: input.foodName.trim() || 'Custom Food Item',
    category: input.category,
    categoryLabel: FOOD_CATEGORY_LABELS[input.category],
    ...fallback,
  };
}

function getPackagingMultiplier(packaging: PackagingType): number {
  switch (packaging) {
    case 'vacuum_sealed':
      return 0.62;
    case 'sealed_original':
      return 1.0;
    case 'opened_container':
      return 1.38;
    case 'unwrapped_exposed':
      return 1.85;
  }
}

function computeConditionMultiplier(
  profile: FoodProfile,
  temperatureC: number,
  humidityPct: number,
  packaging: PackagingType
): number {
  const packMult = getPackagingMultiplier(packaging);

  // Temperature Q10 kinetics relative to optimal temperature
  let tempMult = 1;
  if (temperatureC <= -12) {
    // Deep freeze slows enzymatic & microbial spoilage dramatically
    tempMult = profile.freezeTolerance === 'do_not_freeze' ? 0.35 : 0.08;
  } else if (temperatureC < 0) {
    tempMult = 0.25 + (temperatureC + 12) * 0.03;
  } else {
    const deltaT = temperatureC - profile.optimalTempC;
    tempMult = Math.pow(profile.q10Factor, deltaT / 10);

    // Special bakery staling anomaly in refrigerator range (1C - 7C)
    if (profile.category === 'bakery' && temperatureC >= 0 && temperatureC <= 7) {
      tempMult = Math.max(tempMult, 1.45);
    }

    // Special chilling injury for tropical/subtropical produce like tomatoes
    if (profile.id === 'vine-tomatoes' && temperatureC < 8) {
      tempMult = Math.max(tempMult, 1.25);
    }

    // USDA Danger Zone (5C to 60C) penalty for TCS foods
    if (profile.isTcsFood && temperatureC > 5) {
      const dangerExcess = Math.min(temperatureC - 5, 35);
      tempMult *= 1 + dangerExcess * 0.095;
    }
  }

  // Relative humidity deviation penalty
  let humidityMult = 1.0;
  const rhDiff = humidityPct - profile.optimalHumidityPct;

  if (profile.humiditySensitivity === 'mold_accelerated') {
    if (humidityPct > 68) {
      humidityMult += Math.pow((humidityPct - 68) / 15, 1.45) * 0.55;
    } else if (humidityPct < 30 && packaging === 'unwrapped_exposed') {
      humidityMult += 0.25;
    }
  } else if (profile.humiditySensitivity === 'desiccation_sensitive') {
    if (rhDiff < -15) {
      const exposureFactor = packaging === 'unwrapped_exposed' ? 1.5 : 0.7;
      humidityMult += (Math.abs(rhDiff + 15) / 30) * 0.65 * exposureFactor;
    }
    if (humidityPct > 94) {
      humidityMult += 0.25; // surface condensation rot
    }
  } else if (profile.humiditySensitivity === 'high_moisture_spoilage') {
    if (humidityPct > 85 && temperatureC > 4) {
      humidityMult += ((humidityPct - 85) / 15) * 0.35;
    } else if (humidityPct < 35 && packaging === 'unwrapped_exposed') {
      humidityMult += 0.3;
    }
  } else {
    if (humidityPct > 82 && packaging !== 'sealed_original' && packaging !== 'vacuum_sealed') {
      humidityMult += 0.2;
    }
  }

  return Math.max(0.05, tempMult * humidityMult * packMult);
}

function qualityAtTime(elapsedHours: number, totalShelfLifeHours: number, isTcsWarm: boolean): number {
  if (totalShelfLifeHours <= 0) return 0;
  if (elapsedHours <= 0) return 100;
  // Spoilage threshold is defined at Quality = 40%
  // Q(t) = 100 * exp(-ln(2.5) * (t / T_total)^shape)
  // Using shape > 1 models realistic microbial lag phase before rapid exponential decline
  const shape = isTcsWarm ? 1.45 : 1.28;
  const k = Math.log(100 / 40); // ~0.9163
  const ratio = elapsedHours / totalShelfLifeHours;
  const raw = 100 * Math.exp(-k * Math.pow(ratio, shape));
  return Math.max(0, Math.min(100, Number(raw.toFixed(1))));
}

export function computeKineticBaseline(input: PredictionInput): KineticBaseline {
  const profile = resolveFoodProfile(input);

  const baselineHours =
    input.printedLabelDays && input.printedLabelDays > 0
      ? input.printedLabelDays * 24
      : profile.baselineShelfLifeHours;

  const optimalMult = computeConditionMultiplier(
    profile,
    profile.optimalTempC,
    profile.optimalHumidityPct,
    input.packaging
  );
  const currentMult = computeConditionMultiplier(
    profile,
    input.temperatureC,
    input.humidityPct,
    input.packaging
  );

  const optimalTotalHours = Number((baselineHours / optimalMult).toFixed(1));
  const estimatedTotalHours = Number((baselineHours / currentMult).toFixed(1));
  const remainingHours = Number(Math.max(0, estimatedTotalHours - input.durationHours).toFixed(1));
  const optimalRemainingHours = Number(Math.max(0, optimalTotalHours - input.durationHours).toFixed(1));

  const isTcsWarm = profile.isTcsFood && input.temperatureC > 5;
  const currentQualityPct = qualityAtTime(input.durationHours, estimatedTotalHours, isTcsWarm);

  const horizonRaw = Math.max(
    estimatedTotalHours * 1.25,
    input.durationHours * 1.35,
    Math.min(optimalTotalHours * 1.1, estimatedTotalHours * 2.5),
    24
  );
  const curveHorizonHours = Math.ceil(horizonRaw);

  const steps = 28;
  const curvePoints: DecayCurvePoint[] = [];
  for (let i = 0; i <= steps; i++) {
    const hour = Number(((curveHorizonHours * i) / steps).toFixed(1));
    curvePoints.push({
      hour,
      currentQuality: qualityAtTime(hour, estimatedTotalHours, isTcsWarm),
      optimalQuality: qualityAtTime(hour, optimalTotalHours, false),
    });
  }

  const scenarioSpecs: Array<{ label: string; temperatureC: number; humidityPct: number }> = [
    {
      label: 'Current Storage',
      temperatureC: input.temperatureC,
      humidityPct: input.humidityPct,
    },
    {
      label: 'Standard Fridge',
      temperatureC: 4,
      humidityPct: 50,
    },
    {
      label: 'Optimal Target',
      temperatureC: profile.optimalTempC,
      humidityPct: profile.optimalHumidityPct,
    },
    {
      label: 'Warm Ambient',
      temperatureC: 25,
      humidityPct: 65,
    },
  ];

  const scenarios: ScenarioProjection[] = scenarioSpecs.map((spec) => {
    const mult = computeConditionMultiplier(
      profile,
      spec.temperatureC,
      spec.humidityPct,
      input.packaging
    );
    const total = Number((baselineHours / mult).toFixed(1));
    const rem = Number(Math.max(0, total - input.durationHours).toFixed(1));
    return {
      label: spec.label,
      temperatureC: spec.temperatureC,
      humidityPct: spec.humidityPct,
      remainingHours: rem,
      totalShelfLifeHours: total,
      deltaVsCurrentHours: Number((rem - remainingHours).toFixed(1)),
    };
  });

  return {
    profile,
    currentQualityPct,
    estimatedTotalHours,
    remainingHours,
    optimalTotalHours,
    optimalRemainingHours,
    accelerationFactor: Number((currentMult / optimalMult).toFixed(2)),
    inDangerZone: profile.isTcsFood && input.temperatureC >= 4.5 && input.temperatureC <= 60,
    curveHorizonHours,
    curvePoints,
    scenarios,
  };
}

export function formatDuration(hours: number): string {
  if (hours <= 0) return '0 hrs (Expired)';
  if (hours < 1) return `${Math.round(hours * 60)} mins`;
  if (hours < 48) return `${hours.toFixed(1)} hrs`;
  const days = hours / 24;
  if (days < 14) return `${days.toFixed(1)} days (${Math.round(hours)} hrs)`;
  return `${Math.round(days)} days`;
}
