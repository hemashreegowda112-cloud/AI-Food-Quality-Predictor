import { useCallback, useEffect, useState } from 'react';
import { FoodReferenceLibrary } from './components/FoodReferenceLibrary.tsx';
import { PredictorConsole } from './components/PredictorConsole.tsx';
import { SavedLogsView } from './components/SavedLogsView.tsx';
import { SensitivityLab } from './components/SensitivityLab.tsx';
import { TopBar, type ActiveTab } from './components/TopBar.tsx';
import { FOOD_PROFILES } from './lib/foodKinetics.ts';
import type {
  AIPredictionResponse,
  FoodProfile,
  PredictionInput,
  SavedPredictionLog,
} from './types/prediction.ts';

const STORAGE_KEY = 'shelflab_saved_logs_v1';

const DEFAULT_INPUT: PredictionInput = {
  foodId: FOOD_PROFILES[0].id,
  foodName: FOOD_PROFILES[0].name,
  category: FOOD_PROFILES[0].category,
  temperatureC: 4,
  humidityPct: 50,
  durationHours: 48,
  packaging: 'opened_container',
  printedLabelDays: FOOD_PROFILES[0].typicalLabelDays,
};

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('predictor');
  const [input, setInput] = useState<PredictionInput>(DEFAULT_INPUT);
  const [prediction, setPrediction] = useState<AIPredictionResponse | null>(null);
  const [predictionInputSnapshot, setPredictionInputSnapshot] = useState<PredictionInput | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedLogs, setSavedLogs] = useState<SavedPredictionLog[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(savedLogs));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [savedLogs]);

  const handleRunPrediction = useCallback(
    async (overrideInput?: PredictionInput) => {
      const targetInput = overrideInput ?? input;
      if (!targetInput.foodName.trim()) {
        setError('Please enter a food item name before running the prediction.');
        return;
      }

      setIsLoading(true);
      setError(null);

      try {
        const res = await fetch('/api/predict', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(targetInput),
        });

        const payload = await res.json();
        if (!res.ok) {
          throw new Error(payload?.error || `Prediction request failed (${res.status})`);
        }

        const result = payload as AIPredictionResponse;
        setPrediction(result);
        setPredictionInputSnapshot({ ...targetInput });

        const logEntry: SavedPredictionLog = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          createdAt: new Date().toISOString(),
          input: { ...targetInput },
          result,
        };
        setSavedLogs((prev) => [logEntry, ...prev].slice(0, 50));
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to complete AI assessment.';
        setError(msg);
      } finally {
        setIsLoading(false);
      }
    },
    [input]
  );

  const handleResetAssessment = () => {
    setInput(DEFAULT_INPUT);
    setPrediction(null);
    setPredictionInputSnapshot(null);
    setError(null);
    setActiveTab('predictor');
  };

  const handleLoadReferenceFood = (profile: FoodProfile) => {
    const next: PredictionInput = {
      foodId: profile.id,
      foodName: profile.name,
      category: profile.category,
      temperatureC: profile.optimalTempC,
      humidityPct: profile.optimalHumidityPct,
      durationHours: 24,
      packaging: 'sealed_original',
      printedLabelDays: profile.typicalLabelDays,
    };
    setInput(next);
    setPrediction(null);
    setPredictionInputSnapshot(null);
    setError(null);
    setActiveTab('predictor');
  };

  const handleReloadLog = (log: SavedPredictionLog) => {
    setInput(log.input);
    setPrediction(log.result);
    setPredictionInputSnapshot(log.input);
    setError(null);
    setActiveTab('predictor');
  };

  const handleDeleteLog = (id: string) => {
    setSavedLogs((prev) => prev.filter((item) => item.id !== id));
  };

  const handleClearAllLogs = () => {
    setSavedLogs([]);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onResetAssessment={handleResetAssessment}
        savedCount={savedLogs.length}
      />

      <main className="flex-1">
        {activeTab === 'predictor' && (
          <PredictorConsole
            input={input}
            onChangeInput={setInput}
            prediction={prediction}
            predictionInputSnapshot={predictionInputSnapshot}
            isLoading={isLoading}
            error={error}
            onRunPrediction={handleRunPrediction}
          />
        )}

        {activeTab === 'curves' && (
          <SensitivityLab
            input={input}
            onChangeInput={setInput}
            onRunInPredictor={() => {
              setActiveTab('predictor');
              void handleRunPrediction();
            }}
          />
        )}

        {activeTab === 'reference' && (
          <FoodReferenceLibrary onLoadFood={handleLoadReferenceFood} />
        )}

        {activeTab === 'logs' && (
          <SavedLogsView
            logs={savedLogs}
            onReloadLog={handleReloadLog}
            onDeleteLog={handleDeleteLog}
            onClearAll={handleClearAllLogs}
            onGoToPredictor={() => setActiveTab('predictor')}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-2 px-4 py-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <span>ShelfLab · AI Food Quality &amp; Shelf-Life Estimator</span>
          <span>
            Estimates combine Arrhenius Q10 kinetic modeling with AI microbiological reasoning. Always discard food showing spoilage signs or prolonged danger-zone exposure.
          </span>
        </div>
      </footer>
    </div>
  );
}
