import { useState } from 'react';
import { ArrowLeftRight, Bookmark, BookmarkCheck, ArrowRight, Globe2, X, FileDown } from 'lucide-react';
import { CITIES, CityData, FEATURED_CORRIDORS, getCityById } from '../data/cities';
import { MultiCityMatrix } from './MultiCityMatrix';
import { OfferEvaluator } from './OfferEvaluator';
import {
  CURRENCIES,
  HouseholdType,
  LifestyleTier,
  computeMonthlyBasketUSD,
  computeNetMonthlySavingsUSD,
  formatMoney,
  formatPctDelta,
  getCostIndexNYC100,
  getLocalTimeFormatted,
} from '../utils/economics';

export interface SavedComparison {
  id: string;
  fromId: string;
  toId: string;
  grossAnnualIncomeUSD: number;
  tier: LifestyleTier;
  household: HouseholdType;
}

interface CompareViewProps {
  baseCity: CityData;
  targetCity: CityData;
  grossAnnualIncomeUSD: number;
  currency: string;
  fxRates: Record<string, number>;
  fxLive: boolean;
  tier: LifestyleTier;
  household: HouseholdType;
  outsideCenter: boolean;
  savedComparisons: SavedComparison[];
  onChangeBaseCity: (id: string) => void;
  onChangeTargetCity: (id: string) => void;
  onSwapCities: () => void;
  onChangeIncomeUSD: (val: number) => void;
  onChangeCurrency: (code: string) => void;
  onChangeTier: (tier: LifestyleTier) => void;
  onChangeHousehold: (h: HouseholdType) => void;
  onChangeOutsideCenter: (val: boolean) => void;
  onToggleSave: () => void;
  onLoadSaved: (item: SavedComparison) => void;
  onRemoveSaved: (id: string) => void;
  onInspectCity: (city: CityData) => void;
  onOpenMap: () => void;
  matrixCityIds: string[];
  onChangeMatrixCityIds: (ids: string[]) => void;
  onPrintPdf: () => void;
}

const TIER_OPTIONS: { id: LifestyleTier; label: string }[] = [
  { id: 'lean', label: 'Lean' },
  { id: 'standard', label: 'Standard' },
  { id: 'comfortable', label: 'Comfortable' },
];

const HOUSEHOLD_OPTIONS: { id: HouseholdType; label: string }[] = [
  { id: 'solo', label: 'Solo' },
  { id: 'couple', label: 'Couple' },
  { id: 'family', label: 'Family (4)' },
];

export function CompareView({
  baseCity,
  targetCity,
  grossAnnualIncomeUSD,
  currency,
  fxRates,
  fxLive,
  tier,
  household,
  outsideCenter,
  savedComparisons,
  onChangeBaseCity,
  onChangeTargetCity,
  onSwapCities,
  onChangeIncomeUSD,
  onChangeCurrency,
  onChangeTier,
  onChangeHousehold,
  onChangeOutsideCenter,
  onToggleSave,
  onLoadSaved,
  onRemoveSaved,
  onInspectCity,
  onOpenMap,
  matrixCityIds,
  onChangeMatrixCityIds,
  onPrintPdf,
}: CompareViewProps) {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [compareMode, setCompareMode] = useState<'pair' | 'matrix' | 'offer'>('pair');

  const baseBasket = computeMonthlyBasketUSD(baseCity, tier, household, outsideCenter);
  const targetBasket = computeMonthlyBasketUSD(targetCity, tier, household, outsideCenter);

  const baseFin = computeNetMonthlySavingsUSD(baseCity, grossAnnualIncomeUSD, tier, household, outsideCenter);
  const targetFin = computeNetMonthlySavingsUSD(targetCity, grossAnnualIncomeUSD, tier, household, outsideCenter);

  const costRatio = baseBasket.total > 0 ? targetBasket.total / baseBasket.total : 1;
  const equivalentNetAnnualUSD = baseFin.netMonthlyIncomeUSD * 12 * costRatio;
  const equivalentGrossAnnualUSD = equivalentNetAnnualUSD / Math.max(0.4, 1 - targetCity.effectiveTaxRate);
  const overallPctDiff = Math.round(((targetBasket.total - baseBasket.total) / baseBasket.total) * 100);

  const pairSavedId = `${baseCity.id}-${targetCity.id}-${tier}-${household}`;
  const isSaved = savedComparisons.some((s) => s.id === pairSavedId);

  const fxRate = fxRates[currency] ?? 1;
  const displayIncomeValue = Math.round(grossAnnualIncomeUSD * fxRate);

  const handleIncomeInput = (raw: string) => {
    const cleaned = Number(raw.replace(/[^0-9]/g, ''));
    if (!Number.isNaN(cleaned)) {
      const clampedUSD = Math.min(2_000_000, Math.max(0, cleaned / fxRate));
      onChangeIncomeUSD(clampedUSD);
    }
  };

  const categories = [
    { label: outsideCenter ? 'Rent (1BR Outside Center)' : 'Rent (1BR City Center)', base: baseBasket.housing, target: targetBasket.housing },
    { label: 'Groceries & Market Basket', base: baseBasket.groceries, target: targetBasket.groceries },
    { label: 'Dining & Coffee Out', base: baseBasket.dining, target: targetBasket.dining },
    { label: 'Utilities & Fiber Internet', base: baseBasket.utilitiesInternet, target: targetBasket.utilitiesInternet },
    { label: 'Local Transit Pass', base: baseBasket.transit, target: targetBasket.transit },
    { label: 'Healthcare & Fitness', base: baseBasket.healthFitness, target: targetBasket.healthFitness },
    ...(household === 'family'
      ? [{ label: 'Childcare & Schooling', base: baseBasket.childcare, target: targetBasket.childcare }]
      : []),
  ];

  const maxCategoryValue = Math.max(
    ...categories.flatMap((c) => [c.base, c.target]),
    1,
  );

  const sortedCities = [...CITIES].sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14 space-y-14">
      {/* Hero Section */}
      <section className="max-w-4xl space-y-4">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>Global Benchmark Index</span>
          <span aria-hidden="true">·</span>
          <span>{CITIES.length} Cities Worldwide</span>
          <span aria-hidden="true">·</span>
          <span>{fxLive ? 'Live FX Rates' : 'Reference FX Rates'}</span>
        </div>

        <h1 className="font-serif text-4xl sm:text-5xl lg:text-[3.4rem] font-semibold tracking-tight leading-[1.08] text-slate-900 dark:text-slate-100">
          See what your income is truly worth anywhere on earth.
        </h1>

        <p className="text-base sm:text-lg text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed">
          Compare real-world housing, taxes, living costs, and monthly savings across major global
          hubs with transparent purchasing power math.
        </p>

        {/* Auto-rotating Daily Spotlight Pair */}
        {(() => {
          const spotlightPairs: [string, string][] = [
            ['karachi', 'dubai'],
            ['london', 'dubai'],
            ['new-york', 'lisbon'],
            ['lahore', 'london'],
            ['san-francisco', 'tokyo'],
            ['riyadh', 'london'],
            ['dubai', 'singapore'],
            ['toronto', 'lisbon'],
          ];
          const dayIdx = Math.floor(Date.now() / 86400000) % spotlightPairs.length;
          const [sFromId, sToId] = spotlightPairs[dayIdx];
          const sFrom = getCityById(sFromId);
          const sTo = getCityById(sToId);
          return (
            <button
              type="button"
              onClick={() => {
                setCompareMode('pair');
                onChangeBaseCity(sFrom.id);
                onChangeTargetCity(sTo.id);
              }}
              className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 hover:text-blue-800 dark:hover:text-blue-400 transition-colors cursor-pointer"
            >
              <span className="font-semibold text-blue-800 dark:text-blue-400">Today’s Spotlight:</span>
              <span>
                {sFrom.name} vs {sTo.name}
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          );
        })()}

        {/* Clean 2-City vs Multi-City vs Offer Evaluator Switch */}
        <div className="pt-2 flex flex-wrap items-center gap-3">
          <div className="inline-flex flex-wrap items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-lg" role="group" aria-label="Comparison view mode">
            <button
              type="button"
              onClick={() => setCompareMode('pair')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                compareMode === 'pair'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              2-City Deep Dive
            </button>
            <button
              type="button"
              onClick={() => setCompareMode('matrix')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                compareMode === 'matrix'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Multi-City Matrix (Up to 4)
            </button>
            <button
              type="button"
              onClick={() => setCompareMode('offer')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                compareMode === 'offer'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Offer Evaluator
            </button>
          </div>

          <button
            type="button"
            onClick={onPrintPdf}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileDown className="w-3.5 h-3.5" />
            <span>Download PDF</span>
          </button>
        </div>
      </section>

      {compareMode === 'offer' ? (
        <OfferEvaluator
          defaultCityAId={baseCity.id}
          defaultCityBId={targetCity.id}
          defaultGrossAnnualUSD={grossAnnualIncomeUSD}
          displayCurrency={currency}
          fxRates={fxRates}
          fxLive={fxLive}
          tier={tier}
          household={household}
          outsideCenter={outsideCenter}
          onInspectCity={onInspectCity}
        />
      ) : compareMode === 'matrix' ? (
        <MultiCityMatrix
          cityIds={matrixCityIds}
          onChangeCityIds={onChangeMatrixCityIds}
          grossAnnualIncomeUSD={grossAnnualIncomeUSD}
          currency={currency}
          fxRates={fxRates}
          tier={tier}
          household={household}
          outsideCenter={outsideCenter}
          onInspectCity={onInspectCity}
        />
      ) : (
      /* Main Interactive Comparator Controls */
      <section className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 overflow-hidden">
        {/* Top Selection Bar */}
        <div className="p-5 sm:p-7 bg-slate-50/70 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr_220px_140px] gap-3 items-end">
            {/* Base City */}
            <div className="space-y-1.5">
              <label htmlFor="base-city" className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Base City (Current)
              </label>
              <select
                id="base-city"
                value={baseCity.id}
                onChange={(e) => onChangeBaseCity(e.target.value)}
                className="w-full h-11 px-3 text-sm font-medium bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-700"
              >
                {sortedCities.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}, {c.country}
                  </option>
                ))}
              </select>
            </div>

            {/* Swap Button */}
            <div className="flex justify-center lg:pb-0.5">
              <button
                type="button"
                onClick={onSwapCities}
                aria-label="Swap base and target cities"
                className="h-10 w-10 inline-flex items-center justify-center rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
              >
                <ArrowLeftRight className="w-4 h-4" />
              </button>
            </div>

            {/* Target City */}
            <div className="space-y-1.5">
              <label htmlFor="target-city" className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Target City (Compare)
              </label>
              <select
                id="target-city"
                value={targetCity.id}
                onChange={(e) => onChangeTargetCity(e.target.value)}
                className="w-full h-11 px-3 text-sm font-medium bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-700"
              >
                {sortedCities.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}, {c.country}
                  </option>
                ))}
              </select>
            </div>

            {/* Annual Gross Income */}
            <div className="space-y-1.5">
              <label htmlFor="annual-income" className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Gross Annual Income ({currency})
              </label>
              <input
                id="annual-income"
                type="text"
                inputMode="numeric"
                value={displayIncomeValue.toLocaleString('en-US')}
                onChange={(e) => handleIncomeInput(e.target.value)}
                className="w-full h-11 px-3 font-mono tabular-nums text-sm font-medium bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>

            {/* Currency Switch */}
            <div className="space-y-1.5">
              <label htmlFor="currency-select" className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Display Currency
              </label>
              <select
                id="currency-select"
                value={currency}
                onChange={(e) => onChangeCurrency(e.target.value)}
                className="w-full h-11 px-3 font-mono text-sm font-medium bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-700"
              >
                {CURRENCIES.map((cur) => (
                  <option key={cur.code} value={cur.code}>
                    {cur.code} ({cur.symbol.trim()})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Segmented Filters Row */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <div className="flex flex-wrap items-center gap-3">
              {/* Lifestyle Tier */}
              <div className="inline-flex items-center p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg" role="group" aria-label="Lifestyle tier">
                {TIER_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeTier(opt.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      tier === opt.id
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {/* Household */}
              <div className="inline-flex items-center p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg" role="group" aria-label="Household size">
                {HOUSEHOLD_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeHousehold(opt.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      household === opt.id
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {/* Area Toggle */}
              <button
                type="button"
                onClick={() => onChangeOutsideCenter(!outsideCenter)}
                className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  outsideCenter
                    ? 'bg-blue-50 border-blue-200 text-blue-800 dark:bg-blue-950/60 dark:border-blue-800 dark:text-blue-300'
                    : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {outsideCenter ? 'Area: Outside Center' : 'Area: City Center'}
              </button>
            </div>

            <button
              type="button"
              onClick={onToggleSave}
              className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isSaved ? <BookmarkCheck className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" /> : <Bookmark className="w-3.5 h-3.5" />}
              <span>{isSaved ? 'Saved' : 'Save Pair'}</span>
            </button>
          </div>
        </div>

        {/* Verdict Summary Strip */}
        <div className="p-6 sm:p-8 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-3">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Equivalent Standard of Living Verdict
              </div>
              <p className="font-serif text-2xl sm:text-3xl font-medium text-slate-900 dark:text-slate-100 leading-snug">
                To maintain your{' '}
                <span className="underline decoration-slate-300 dark:decoration-slate-600 underline-offset-4">
                  {baseCity.name}
                </span>{' '}
                lifestyle on{' '}
                <span className="font-mono font-semibold tabular-nums text-[0.92em]">
                  {formatMoney(grossAnnualIncomeUSD, currency, fxRates)}
                </span>
                /yr, you need roughly{' '}
                <span className="font-mono font-semibold tabular-nums text-blue-800 dark:text-blue-400 text-[0.92em]">
                  {formatMoney(equivalentGrossAnnualUSD, currency, fxRates)}
                </span>
                /yr in {targetCity.name}.
              </p>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Overall monthly expenses in {targetCity.name} are{' '}
                <span
                  className={`font-semibold ${
                    overallPctDiff < 0
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : overallPctDiff > 0
                        ? 'text-red-700 dark:text-red-400'
                        : 'text-slate-800 dark:text-slate-200'
                  }`}
                >
                  {overallPctDiff === 0
                    ? 'about equal to'
                    : `${Math.abs(overallPctDiff)}% ${overallPctDiff < 0 ? 'lower' : 'higher'} than`}
                </span>{' '}
                {baseCity.name}, accounting for approximate effective tax rates (
                {Math.round(baseCity.effectiveTaxRate * 100)}% vs{' '}
                {Math.round(targetCity.effectiveTaxRate * 100)}%).
              </p>
            </div>

            {/* 4 Key Metrics Grid */}
            <div className="lg:col-span-5 grid grid-cols-2 gap-x-6 gap-y-5 pt-4 lg:pt-0 lg:border-l lg:border-slate-200 dark:lg:border-slate-800 lg:pl-8">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Monthly Basket ({baseCity.name})</div>
                <div className="mt-1 font-mono tabular-nums text-xl font-semibold text-slate-900 dark:text-slate-100">
                  {formatMoney(baseBasket.total, currency, fxRates)}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                  Index {getCostIndexNYC100(baseCity)}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Monthly Basket ({targetCity.name})</div>
                <div className="mt-1 font-mono tabular-nums text-xl font-semibold text-blue-800 dark:text-blue-400">
                  {formatMoney(targetBasket.total, currency, fxRates)}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                  Index {getCostIndexNYC100(targetCity)}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Est. Savings ({baseCity.name})</div>
                <div
                  className={`mt-1 font-mono tabular-nums text-xl font-semibold ${
                    baseFin.monthlySavingsUSD >= 0
                      ? 'text-slate-900 dark:text-slate-100'
                      : 'text-red-700 dark:text-red-400'
                  }`}
                >
                  {formatMoney(baseFin.monthlySavingsUSD, currency, fxRates, { signed: true })}
                  <span className="text-xs font-sans font-normal text-slate-500 dark:text-slate-400">/mo</span>
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {Math.round(baseFin.savingsRatePct)}% of take-home
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Est. Savings ({targetCity.name})</div>
                <div
                  className={`mt-1 font-mono tabular-nums text-xl font-semibold ${
                    targetFin.monthlySavingsUSD >= 0
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-red-700 dark:text-red-400'
                  }`}
                >
                  {formatMoney(targetFin.monthlySavingsUSD, currency, fxRates, { signed: true })}
                  <span className="text-xs font-sans font-normal text-slate-500 dark:text-slate-400">/mo</span>
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {Math.round(targetFin.savingsRatePct)}% of take-home
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Category Breakdown Matrix + Paired Bars */}
        <div className="p-6 sm:p-8">
          <div className="flex flex-wrap items-baseline justify-between gap-4 mb-6">
            <h2 className="font-serif text-xl sm:text-2xl font-semibold text-slate-900 dark:text-slate-100">
              Monthly Expense Breakdown
            </h2>
            <div className="flex items-center gap-5 text-xs text-slate-600 dark:text-slate-400">
              <span className="inline-flex items-center gap-2">
                <span className="inline-block w-3 h-2 bg-slate-800 dark:bg-slate-400 rounded-[1px]" />
                {baseCity.name}
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="inline-block w-3 h-2 bg-blue-700 dark:bg-blue-400 rounded-[1px]" />
                {targetCity.name}
              </span>
            </div>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {categories.map((cat) => {
              const basePct = (cat.base / maxCategoryValue) * 100;
              const targetPct = (cat.target / maxCategoryValue) * 100;
              const diff = cat.target - cat.base;
              const isCheaper = diff < 0;
              return (
                <div
                  key={cat.label}
                  className="py-4 grid grid-cols-1 md:grid-cols-[210px_1fr_110px_110px_130px] gap-3 md:gap-6 items-center"
                >
                  <div className="text-sm font-medium text-slate-800 dark:text-slate-200">{cat.label}</div>

                  {/* Paired Bars */}
                  <div className="space-y-1.5">
                    <div className="h-2.5 bg-slate-100 dark:bg-slate-800 rounded-sm overflow-hidden">
                      <div
                        className="h-full bg-slate-800 dark:bg-slate-400 transition-all duration-300"
                        style={{ width: `${Math.max(2, basePct)}%` }}
                      />
                    </div>
                    <div className="h-2.5 bg-slate-100 dark:bg-slate-800 rounded-sm overflow-hidden">
                      <div
                        className="h-full bg-blue-700 dark:bg-blue-400 transition-all duration-300"
                        style={{ width: `${Math.max(2, targetPct)}%` }}
                      />
                    </div>
                  </div>

                  {/* Base Number */}
                  <div className="flex justify-between md:block md:text-right">
                    <span className="md:hidden text-xs text-slate-500 dark:text-slate-400">{baseCity.name}</span>
                    <span className="font-mono tabular-nums text-sm text-slate-700 dark:text-slate-300">
                      {formatMoney(cat.base, currency, fxRates)}
                    </span>
                  </div>

                  {/* Target Number */}
                  <div className="flex justify-between md:block md:text-right">
                    <span className="md:hidden text-xs text-slate-500 dark:text-slate-400">{targetCity.name}</span>
                    <span className="font-mono tabular-nums text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {formatMoney(cat.target, currency, fxRates)}
                    </span>
                  </div>

                  {/* Difference Text */}
                  <div
                    className={`flex justify-between md:block md:text-right text-xs font-medium ${
                      diff === 0
                        ? 'text-slate-500 dark:text-slate-400'
                        : isCheaper
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-red-700 dark:text-red-400'
                    }`}
                  >
                    <span className="md:hidden text-slate-500 dark:text-slate-400">Difference</span>
                    <span className="tabular-nums">{formatPctDelta(cat.target, cat.base)}</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Side-by-Side City Quick Specs */}
          <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-6">
            {[baseCity, targetCity].map((city, idx) => (
              <div
                key={`${city.id}-${idx}`}
                className="flex items-start justify-between gap-4 p-4 rounded-lg bg-slate-50/80 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800"
              >
                <div className="space-y-1">
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {idx === 0 ? 'Base City' : 'Target City'} · {city.region}
                  </div>
                  <div className="font-serif text-lg font-semibold text-slate-900 dark:text-slate-100">
                    {city.name}, {city.country}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 dark:text-slate-400 tabular-nums pt-0.5">
                    <span>Local {getLocalTimeFormatted(city.timezone)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{city.broadbandMbps} Mbps fiber</span>
                    <span aria-hidden="true">·</span>
                    <span>Tax {Math.round(city.effectiveTaxRate * 100)}%</span>
                    <span aria-hidden="true">·</span>
                    <span>Safety {city.safetyIndex}/100</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onInspectCity(city)}
                  className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:text-blue-900 dark:hover:text-blue-300 whitespace-nowrap shrink-0 cursor-pointer py-1"
                >
                  Dossier
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>
      )}

      {/* Saved Comparisons Strip (localStorage) */}
      {savedComparisons.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-serif text-2xl font-semibold text-slate-900 dark:text-slate-100">
            Saved Comparisons
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {savedComparisons.map((item) => {
              const from = getCityById(item.fromId);
              const to = getCityById(item.toId);
              return (
                <div
                  key={item.id}
                  className="group border border-slate-200 dark:border-slate-800 rounded-lg p-4 bg-white dark:bg-slate-900 hover:border-slate-400 dark:hover:border-slate-600 transition-colors flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onLoadSaved(item)}
                      className="text-left cursor-pointer focus-visible:outline-none"
                    >
                      <div className="font-semibold text-sm text-slate-900 dark:text-slate-100 group-hover:text-blue-800 dark:group-hover:text-blue-400 transition-colors">
                        {from.name} → {to.name}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                        {formatMoney(item.grossAnnualIncomeUSD, currency, fxRates, { compact: true })}/yr ·{' '}
                        {item.tier} · {item.household}
                      </div>
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove saved comparison ${from.name} to ${to.name}`}
                      onClick={() => onRemoveSaved(item.id)}
                      className="p-1 text-slate-400 hover:text-slate-800 dark:hover:text-white rounded cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Trending Global Relocation Corridors (Editorial Image Grid) */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div className="space-y-1">
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-slate-100">
              Global Relocation Corridors
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Load widely searched international pairings in one click.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenMap}
            className="inline-flex items-center gap-2 text-sm font-medium text-blue-700 dark:text-blue-400 hover:text-blue-900 dark:hover:text-blue-300 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Globe2 className="w-4 h-4" />
            <span>Open live world map</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {FEATURED_CORRIDORS.map((corridor) => {
            const fromCity = getCityById(corridor.fromId);
            const toCity = getCityById(corridor.toId);
            const fromCost = computeMonthlyBasketUSD(fromCity, 'standard', 'solo').total;
            const toCost = computeMonthlyBasketUSD(toCity, 'standard', 'solo').total;
            const imgFailed = failedImages[corridor.id];

            return (
              <button
                key={corridor.id}
                type="button"
                onClick={() => {
                  onChangeBaseCity(corridor.fromId);
                  onChangeTargetCity(corridor.toId);
                  setCompareMode('pair');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="group text-left flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden hover:border-slate-400 dark:hover:border-slate-600 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
              >
                <div className="aspect-[4/3] w-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  {imgFailed ? (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-900 text-slate-500 dark:text-slate-400 p-4 text-center">
                      <Globe2 className="w-6 h-6 mb-2" />
                      <span className="text-xs font-medium">{corridor.title}</span>
                    </div>
                  ) : (
                    <img
                      src={corridor.image}
                      alt={corridor.alt}
                      referrerPolicy="no-referrer"
                      onError={() => setFailedImages((prev) => ({ ...prev, [corridor.id]: true }))}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  )}
                </div>
                <div className="p-4 flex flex-col flex-1 justify-between gap-3">
                  <div>
                    <div className="font-serif text-lg font-semibold text-slate-900 dark:text-slate-100 group-hover:text-blue-800 dark:group-hover:text-blue-400 transition-colors">
                      {corridor.title}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">
                      {corridor.summary}
                    </p>
                  </div>
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800 tabular-nums">
                    {formatPctDelta(toCost, fromCost)} overall cost
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
