import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import {
  computeKineticBaseline,
  FOOD_CATEGORY_LABELS,
  PACKAGING_LABELS,
} from './src/lib/foodKinetics.ts';
import type { AIPredictionResponse, PredictionInput, SafetyStatus } from './src/types/prediction.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function validateInput(body: unknown): PredictionInput {
  if (!body || typeof body !== 'object') {
    throw new Error('Invalid request payload.');
  }
  const raw = body as Record<string, unknown>;
  const foodName = typeof raw.foodName === 'string' ? raw.foodName.trim() : '';
  if (!foodName) {
    throw new Error('Food name is required.');
  }
  const category = typeof raw.category === 'string' ? raw.category : 'produce';
  const validCategories = Object.keys(FOOD_CATEGORY_LABELS);
  if (!validCategories.includes(category)) {
    throw new Error('Invalid food category.');
  }

  const temperatureC = Number(raw.temperatureC);
  const humidityPct = Number(raw.humidityPct);
  const durationHours = Number(raw.durationHours);

  if (!Number.isFinite(temperatureC) || temperatureC < -30 || temperatureC > 65) {
    throw new Error('Temperature must be between -30°C and 65°C.');
  }
  if (!Number.isFinite(humidityPct) || humidityPct < 5 || humidityPct > 100) {
    throw new Error('Relative humidity must be between 5% and 100%.');
  }
  if (!Number.isFinite(durationHours) || durationHours < 0 || durationHours > 8760) {
    throw new Error('Storage duration must be between 0 and 8,760 hours.');
  }

  const packaging = typeof raw.packaging === 'string' ? raw.packaging : 'sealed_original';
  const validPackaging = Object.keys(PACKAGING_LABELS);
  if (!validPackaging.includes(packaging)) {
    throw new Error('Invalid packaging condition.');
  }

  const printedLabelDays =
    raw.printedLabelDays === null || raw.printedLabelDays === undefined || raw.printedLabelDays === ''
      ? null
      : Number(raw.printedLabelDays);

  if (printedLabelDays !== null && (!Number.isFinite(printedLabelDays) || printedLabelDays <= 0 || printedLabelDays > 1825)) {
    throw new Error('Printed expiry window must be between 1 and 1,825 days.');
  }

  return {
    foodId: typeof raw.foodId === 'string' ? raw.foodId : 'custom-food',
    foodName,
    category: category as PredictionInput['category'],
    temperatureC,
    humidityPct,
    durationHours,
    packaging: packaging as PredictionInput['packaging'],
    printedLabelDays,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'shelflab-api' });
  });

  app.post('/api/predict', async (req, res) => {
    let input: PredictionInput;
    try {
      input = validateInput(req.body);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Invalid input parameters.';
      res.status(400).json({ error: message });
      return;
    }

    const kineticBaseline = computeKineticBaseline(input);

    let ai: GoogleGenAI;
    try {
      ai = getGeminiClient();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gemini API key unavailable.';
      res.status(500).json({ error: message });
      return;
    }

    const prompt = `
Analyze the food quality and remaining shelf life for the following consumer storage scenario.

INPUT PARAMETERS:
- Food Item: ${input.foodName}
- Category: ${FOOD_CATEGORY_LABELS[input.category]}
- Storage Temperature: ${input.temperatureC}°C (${((input.temperatureC * 9) / 5 + 32).toFixed(1)}°F)
- Relative Humidity: ${input.humidityPct}% RH
- Elapsed Storage Duration: ${input.durationHours} hours (${(input.durationHours / 24).toFixed(2)} days)
- Packaging / Exposure State: ${PACKAGING_LABELS[input.packaging]}
- Consumer Printed Label Window: ${input.printedLabelDays ? `${input.printedLabelDays} days` : 'Not specified (use food science baseline)'}

KINETIC SPOILAGE BASELINE (Q10 & Aw Physics Reference):
- Reference Optimal Storage: ${kineticBaseline.profile.optimalTempC}°C at ${kineticBaseline.profile.optimalHumidityPct}% RH
- Modeled Quality Score: ${kineticBaseline.currentQualityPct} / 100
- Modeled Remaining Shelf Life: ${kineticBaseline.remainingHours} hours
- Modeled Total Shelf Life under these conditions: ${kineticBaseline.estimatedTotalHours} hours
- Decay Acceleration vs Optimal: ${kineticBaseline.accelerationFactor}x
- USDA Danger Zone (4.5°C–60°C for TCS foods): ${kineticBaseline.inDangerZone ? 'YES - active pathogen hazard' : 'No'}
- Primary Reference Pathway: ${kineticBaseline.profile.primaryPathway}

INSTRUCTIONS:
1. Evaluate this exact food item under these exact storage conditions. If the user entered a custom food name (e.g., "Leftover Sushi", "Oat Milk", "Strawberries"), apply accurate food-microbiology knowledge specific to that exact food rather than generic category averages.
2. Keep qualityScore (0-100), estimatedRemainingHours, and estimatedTotalShelfLifeHours scientifically consistent with food safety standards (for example, cooked rice, raw poultry, seafood, or milk left >4 hours in warm room temperature >20°C must have safetyStatus "discard" and very low/zero safe remaining hours due to toxin/pathogen risk, even if it might not look visibly spoiled yet).
3. Explain clearly in expiryVsRealityAnalysis why a printed expiry date on packaging would differ from reality given the actual temperature (${input.temperatureC}°C), humidity (${input.humidityPct}%), and packaging state.
4. Provide practical, specific sensoryCheckpoints (visual, odor, texture) tailored to this exact food.
5. Provide a concrete storageRecommendation with targetTempC, targetHumidityPct, and realistic potentialGainHours if moved to optimal storage now (0 if already unsafe/expired).
`.trim();

    const executeWithRetry = async () => {
      const delays = [800, 1600];
      let lastError: unknown;
      for (let attempt = 0; attempt <= delays.length; attempt++) {
        try {
          return await ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: prompt,
            config: {
              systemInstruction:
                'You are a senior food microbiologist and cold-chain shelf-life engineer. Return precise, evidence-based food safety and quality assessments in the requested JSON schema. Never encourage eating temperature-abused TCS foods.',
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  qualityScore: {
                    type: Type.NUMBER,
                    description: 'Estimated current food quality index from 0 (completely spoiled) to 100 (peak fresh).',
                  },
                  qualityGrade: {
                    type: Type.STRING,
                    description: 'Short 2-3 word quality grade, e.g. Peak Freshness, Good Condition, Declining Quality, Spoiled / Unsafe.',
                  },
                  safetyStatus: {
                    type: Type.STRING,
                    description: 'Must be strictly one of: safe, caution, discard.',
                  },
                  safetyLabel: {
                    type: Type.STRING,
                    description: 'Plain human safety verdict, e.g. Safe to Consume, Inspect Before Eating, Discard — Safety Risk.',
                  },
                  estimatedRemainingHours: {
                    type: Type.NUMBER,
                    description: 'Estimated remaining usable/safe shelf life in hours from right now under current conditions.',
                  },
                  estimatedTotalShelfLifeHours: {
                    type: Type.NUMBER,
                    description: 'Estimated total shelf life in hours from t=0 under current conditions.',
                  },
                  confidenceLevel: {
                    type: Type.STRING,
                    description: 'Must be one of: High, Moderate, Low.',
                  },
                  dominantSpoilageMechanism: {
                    type: Type.STRING,
                    description: 'Primary biological, chemical, or physical spoilage driver for this food and environment.',
                  },
                  expiryVsRealityAnalysis: {
                    type: Type.STRING,
                    description: '2-3 concise sentences explaining how actual temperature, humidity, and packaging compare against printed expiry assumptions.',
                  },
                  temperatureImpactSummary: {
                    type: Type.STRING,
                    description: '1-2 sentences detailing how the current temperature affects microbial growth or enzymatic decay.',
                  },
                  humidityImpactSummary: {
                    type: Type.STRING,
                    description: '1-2 sentences detailing how the current relative humidity affects moisture loss, condensation, or mold risk.',
                  },
                  sensoryCheckpoints: {
                    type: Type.OBJECT,
                    properties: {
                      visual: { type: Type.STRING, description: 'Specific visual signs to check for this food.' },
                      odor: { type: Type.STRING, description: 'Specific smell indicators to check for this food.' },
                      texture: { type: Type.STRING, description: 'Specific texture or surface indicators to check.' },
                    },
                    required: ['visual', 'odor', 'texture'],
                  },
                  storageRecommendation: {
                    type: Type.OBJECT,
                    properties: {
                      actionSummary: {
                        type: Type.STRING,
                        description: 'Clear 1-2 sentence action plan to preserve remaining quality or safely dispose.',
                      },
                      targetTempC: { type: Type.NUMBER, description: 'Recommended storage temperature in Celsius.' },
                      targetHumidityPct: { type: Type.NUMBER, description: 'Recommended relative humidity percentage.' },
                      potentialGainHours: {
                        type: Type.NUMBER,
                        description: 'Estimated additional shelf-life hours gained if moved to optimal storage immediately (0 if unsafe).',
                      },
                    },
                    required: ['actionSummary', 'targetTempC', 'targetHumidityPct', 'potentialGainHours'],
                  },
                },
                required: [
                  'qualityScore',
                  'qualityGrade',
                  'safetyStatus',
                  'safetyLabel',
                  'estimatedRemainingHours',
                  'estimatedTotalShelfLifeHours',
                  'confidenceLevel',
                  'dominantSpoilageMechanism',
                  'expiryVsRealityAnalysis',
                  'temperatureImpactSummary',
                  'humidityImpactSummary',
                  'sensoryCheckpoints',
                  'storageRecommendation',
                ],
              },
            },
          });
        } catch (err) {
          lastError = err;
          const rawMsg = err instanceof Error ? err.message : String(err);
          const isTransient =
            rawMsg.includes('503') ||
            rawMsg.includes('UNAVAILABLE') ||
            rawMsg.includes('429') ||
            rawMsg.includes('RESOURCE_EXHAUSTED');
          if (isTransient && attempt < delays.length) {
            await new Promise((resolve) => setTimeout(resolve, delays[attempt]));
            continue;
          }
          throw err;
        }
      }
      throw lastError;
    };

    try {
      const response = await executeWithRetry();

      const rawText = response.text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'The AI model returned an empty response. Please retry.' });
        return;
      }

      const parsed = JSON.parse(rawText) as Omit<AIPredictionResponse, 'kineticBaseline'>;

      const normalizedSafety: SafetyStatus =
        parsed.safetyStatus === 'safe' || parsed.safetyStatus === 'caution' || parsed.safetyStatus === 'discard'
          ? parsed.safetyStatus
          : parsed.qualityScore >= 65
            ? 'safe'
            : parsed.qualityScore >= 40
              ? 'caution'
              : 'discard';

      const result: AIPredictionResponse = {
        ...parsed,
        qualityScore: Math.max(0, Math.min(100, Math.round(Number(parsed.qualityScore) || 0))),
        estimatedRemainingHours: Math.max(0, Number(Number(parsed.estimatedRemainingHours).toFixed(1)) || 0),
        estimatedTotalShelfLifeHours: Math.max(0, Number(Number(parsed.estimatedTotalShelfLifeHours).toFixed(1)) || 0),
        safetyStatus: normalizedSafety,
        kineticBaseline,
      };

      res.json(result);
    } catch (err) {
      console.error('Gemini prediction error:', err);
      const rawMsg = err instanceof Error ? err.message : 'Failed to generate AI food quality prediction.';
      let friendlyMessage = rawMsg;
      try {
        const parsedErr = JSON.parse(rawMsg);
        if (parsedErr?.error?.message) {
          friendlyMessage = parsedErr.error.message;
        }
      } catch {
        // Keep rawMsg if not JSON
      }
      res.status(500).json({ error: friendlyMessage });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ShelfLab server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start ShelfLab server:', err);
  process.exit(1);
});
