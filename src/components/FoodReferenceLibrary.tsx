import React, { useMemo, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { FOOD_CATEGORY_LABELS, FOOD_PROFILES } from '../lib/foodKinetics.ts';
import type { FoodCategory, FoodProfile } from '../types/prediction.ts';

interface FoodReferenceLibraryProps {
  onLoadFood: (profile: FoodProfile) => void;
}

export const FoodReferenceLibrary: React.FC<FoodReferenceLibraryProps> = ({ onLoadFood }) => {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<FoodCategory | 'all'>('all');

  const categories = useMemo(() => {
    const present = Array.from(new Set(FOOD_PROFILES.map((p) => p.category)));
    return present;
  }, []);

  const filtered = useMemo(() => {
    return FOOD_PROFILES.filter((item) => {
      const matchesCat = selectedCategory === 'all' || item.category === selectedCategory;
      const q = search.trim().toLowerCase();
      const matchesQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.primaryPathway.toLowerCase().includes(q) ||
        item.categoryLabel.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [search, selectedCategory]);

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 pb-6">
        <div className="space-y-1.5 max-w-2xl">
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Food Spoilage Kinetics Reference
          </h1>
          <p className="text-sm text-slate-600">
            Baseline thermodynamic parameters, optimal temperature/humidity targets, and primary microbial or enzymatic spoilage pathways.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search food or spoilage pathway..."
            className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 rounded-lg bg-slate-100 p-1 w-fit">
        <button
          type="button"
          onClick={() => setSelectedCategory('all')}
          className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            selectedCategory === 'all'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          All Foods ({FOOD_PROFILES.length})
        </button>
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              selectedCategory === cat
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {FOOD_CATEGORY_LABELS[cat]}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
              <th className="px-4 py-3">Food Item</th>
              <th className="px-4 py-3 text-right">Optimal Temp</th>
              <th className="px-4 py-3 text-right">Optimal RH</th>
              <th className="px-4 py-3 text-right">Baseline Life</th>
              <th className="px-4 py-3 text-right">Q10 Rate</th>
              <th className="px-4 py-3">Primary Spoilage Pathway</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {filtered.map((item) => (
              <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                <td className="px-4 py-3.5 align-top">
                  <div className="font-medium text-slate-900">{item.name}</div>
                  <div className="mt-0.5 text-xs text-slate-500">
                    {item.categoryLabel} · {item.isTcsFood ? 'TCS Temperature-Sensitive' : 'Respiring / Low-TCS'}
                  </div>
                </td>
                <td className="px-4 py-3.5 text-right align-top font-mono tabular-nums text-slate-900 whitespace-nowrap">
                  {item.optimalTempC}°C
                </td>
                <td className="px-4 py-3.5 text-right align-top font-mono tabular-nums text-slate-700 whitespace-nowrap">
                  {item.optimalHumidityPct}%
                </td>
                <td className="px-4 py-3.5 text-right align-top font-mono tabular-nums text-slate-900 whitespace-nowrap">
                  {(item.baselineShelfLifeHours / 24).toFixed(1)} days
                </td>
                <td className="px-4 py-3.5 text-right align-top font-mono tabular-nums text-slate-700 whitespace-nowrap">
                  {item.q10Factor.toFixed(1)}×
                </td>
                <td className="px-4 py-3.5 align-top max-w-md">
                  <div className="text-slate-800">{item.primaryPathway}</div>
                  <div className="mt-0.5 text-xs text-slate-500">{item.notes}</div>
                </td>
                <td className="px-4 py-3.5 text-right align-top whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => onLoadFood(item)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-900 transition-colors hover:border-slate-300 hover:bg-slate-50 cursor-pointer"
                  >
                    <span>Load</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-sm text-slate-500">
                  No reference foods match your filter. You can enter any custom food directly in the Predictor.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
