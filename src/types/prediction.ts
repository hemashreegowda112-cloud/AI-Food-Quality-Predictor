export type FoodCategory =
  | 'dairy'
  | 'meat_poultry'
  | 'seafood'
  | 'produce'
  | 'bakery'
  | 'cooked_leftovers'
  | 'eggs_fermented'
  | 'dry_pantry';

export type PackagingType =
  | 'sealed_original'
  | 'opened_container'
  | 'vacuum_sealed'
  | 'unwrapped_exposed';

export type SafetyStatus = 'safe' | 'caution' | 'discard';

export type HumiditySensitivity =
  | 'high_moisture_spoilage'
  | 'desiccation_sensitive'
  | 'mold_accelerated'
  | 'moderate';

export interface FoodProfile {
  id: string;
  name: string;
  category: FoodCategory;
  categoryLabel: string;
  optimalTempC: number;
  optimalHumidityPct: number;
  baselineShelfLifeHours: number;
  q10Factor: number;
  humiditySensitivity: HumiditySensitivity;
  isTcsFood: boolean;
  freezeTolerance: 'freezes_well' | 'texture_degrades' | 'do_not_freeze';
  primaryPathway: string;
  typicalLabelDays: number;
  notes: string;
}

export interface PredictionInput {
  foodId: string;
  foodName: string;
  category: FoodCategory;
  temperatureC: number;
  humidityPct: number;
  durationHours: number;
  packaging: PackagingType;
  printedLabelDays?: number | null;
}

export interface DecayCurvePoint {
  hour: number;
  currentQuality: number;
  optimalQuality: number;
}

export interface ScenarioProjection {
  label: string;
  temperatureC: number;
  humidityPct: number;
  remainingHours: number;
  totalShelfLifeHours: number;
  deltaVsCurrentHours: number;
}

export interface KineticBaseline {
  profile: FoodProfile;
  currentQualityPct: number;
  estimatedTotalHours: number;
  remainingHours: number;
  optimalTotalHours: number;
  optimalRemainingHours: number;
  accelerationFactor: number;
  inDangerZone: boolean;
  curveHorizonHours: number;
  curvePoints: DecayCurvePoint[];
  scenarios: ScenarioProjection[];
}

export interface AIPredictionResponse {
  qualityScore: number;
  qualityGrade: string;
  safetyStatus: SafetyStatus;
  safetyLabel: string;
  estimatedRemainingHours: number;
  estimatedTotalShelfLifeHours: number;
  confidenceLevel: 'High' | 'Moderate' | 'Low';
  dominantSpoilageMechanism: string;
  expiryVsRealityAnalysis: string;
  temperatureImpactSummary: string;
  humidityImpactSummary: string;
  sensoryCheckpoints: {
    visual: string;
    odor: string;
    texture: string;
  };
  storageRecommendation: {
    actionSummary: string;
    targetTempC: number;
    targetHumidityPct: number;
    potentialGainHours: number;
  };
  kineticBaseline: KineticBaseline;
}

export interface SavedPredictionLog {
  id: string;
  createdAt: string;
  input: PredictionInput;
  result: AIPredictionResponse;
}
