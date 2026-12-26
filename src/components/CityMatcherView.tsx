import { useMemo, useState } from 'react';
import { ArrowUpRight, Bookmark, RotateCcw } from 'lucide-react';
import { CITIES, CityData, REGIONS, Region } from '../data/cities';
import { getCityClimate, getCityVisaProfile } from '../data/enrichment';
import {
  HouseholdType,
  LifestyleTier,
  TempUnit,
  computeMonthlyBasketUSD,
  formatMoney,
  formatTemp,
} from '../utils/economics';

type ClimatePref = 'any' | 'warm' | 'mild' | 'cool';
type VisaPref = 'any' | 'nomad' | 'low-tax';

interface CityMatcherViewProps {
  currency: string;
  fxRates: Record<string, number>;
  tier: LifestyleTier;
  household: HouseholdType;
  outsideCenter: boolean;
  tempUnit?: TempUnit;
  favoriteCityIds: string[];
  onToggleFavoriteCity: (id: string) => void;
  onInspectCity: (city: CityData) => void;
  onCompareCity?: (id: string) => void;
}

export function CityMatcherView({
  currency,
  fxRates,
  tier,
  household,
  outsideCenter,
  tempUnit = 'C',
  favoriteCityIds,
  onToggleFavoriteCity,
  onInspectCity,
  onCompareCity,
}: CityMatcherViewProps) {
  const [monthlyBudgetUSD, setMonthlyBudgetUSD] = useState(2500);
  const [climatePref, setClimatePref] = useState<ClimatePref>('any');
  const [minFiber, setMinFiber] = useState(100);
  const [minSafety, setMinSafety] = useState(60);
  const [visaPref, setVisaPref] = useState<VisaPref>('any');
  const [regionFilter, setRegionFilter] = useState<Region | 'All'>('All');
  const [showCount, setShowCount] = useState(18);

  const fxRate = fxRates[currency] ?? 1;
  const favSet = useMemo(() => new Set(favoriteCityIds), [favoriteCityIds]);

  const matches = useMemo(() => {
    return CITIES.filter((city) => {
      if (regionFilter !== 'All' && city.region !== regionFilter) return false;
      const visa = getCityVisaProfile(city);
      if (visaPref === 'nomad' && !visa.remoteFriendly) return false;
      if (visaPref === 'low-tax' && city.effectiveTaxRate > 0.15) return false;
      if (city.broadbandMbps < minFiber) return false;
      if (city.safetyIndex < minSafety) return false;
      if (climatePref === 'warm' && city.avgTempC < 22) return false;
      if (climatePref === 'mild' && (city.avgTempC < 13 || city.avgTempC > 22)) return false;
      if (climatePref === 'cool' && city.avgTempC > 13) return false;
      const basket = computeMonthlyBasketUSD(city, tier, household, outsideCenter);
      return basket.total <= monthlyBudgetUSD;
    })
      .map((city) => {
        const basket = computeMonthlyBasketUSD(city, tier, household, outsideCenter);
        const visa = getCityVisaProfile(city);
        const climate = getCityClimate(city);
        const bufferUSD = monthlyBudgetUSD - basket.total;
        // Balanced ranking: reward budget headroom, safety, broadband, and lower tax
        const fitScore =
          Math.min(40, (bufferUSD / Math.max(monthlyBudgetUSD, 1)) * 60) +
          city.safetyIndex * 0.25 +
          Math.min(20, city.broadbandMbps * 0.08) +
          (1 - city.effectiveTaxRate) * 15;
        return { city, basket, visa, climate, bufferUSD, fitScore };
      })
      .sort((a, b) => b.fitScore - a.fitScore);
  }, [
    monthlyBudgetUSD,
    climatePref,
    minFiber,
    minSafety,
    visaPref,
    regionFilter,
    tier,
    household,
    outsideCenter,
  ]);

  const handleBudgetInput = (raw: string) => {
    const cleaned = Number(raw.replace(/[^0-9]/g, ''));
    if (!Number.isNaN(cleaned)) {
      setMonthlyBudgetUSD(Math.min(25000, Math.max(300, cleaned / fxRate)));
    }
  };

  const resetFilters = () => {
    setMonthlyBudgetUSD(2500);
    setClimatePref('any');
    setMinFiber(100);
    setMinSafety(60);
    setVisaPref('any');
    setRegionFilter('All');
    setShowCount(18);
  };

  const climateLabels = {
    any: 'Any Climate',
    warm: `Warm (${formatTemp(22, tempUnit)}+)`,
    mild: `Mild (${formatTemp(13, tempUnit, false)}–${formatTemp(22, tempUnit)})`,
    cool: `Cool (<${formatTemp(13, tempUnit)})`,
  };

  return (
    <div className="space-y-8">
      {/* Controls Panel */}
      <section className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-serif text-2xl font-semibold text-slate-900 dark:text-slate-100">
              Find My Best City
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              Set your monthly budget, climate, fiber speed, and tax/visa preferences to filter all{' '}
              {CITIES.length} cities ({tier} · {household}).
            </p>
          </div>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-md hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Filters</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Monthly Budget */}
          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <label htmlFor="matcher-budget" className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Max Monthly Budget ({currency})
              </label>
              <span className="font-mono tabular-nums text-sm font-semibold text-blue-800 dark:text-blue-400">
                {formatMoney(monthlyBudgetUSD, currency, fxRates)}
              </span>
            </div>
            <input
              id="matcher-budget"
              type="range"
              min={700}
              max={7500}
              step={100}
              value={Math.min(7500, Math.max(700, monthlyBudgetUSD))}
              onChange={(e) => setMonthlyBudgetUSD(Number(e.target.value))}
              className="w-full accent-blue-700 cursor-pointer"
            />
            <div className="flex items-center gap-2 pt-0.5">
              <span className="text-[11px] text-slate-500 dark:text-slate-400">Exact:</span>
              <input
                type="text"
                inputMode="numeric"
                aria-label="Exact monthly budget"
                value={Math.round(monthlyBudgetUSD * fxRate).toLocaleString('en-US')}
                onChange={(e) => handleBudgetInput(e.target.value)}
                className="w-28 h-7 px-2 font-mono tabular-nums text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>
          </div>

          {/* Climate Preference */}
          <div className="space-y-2">
            <span className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Preferred Climate
            </span>
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              {(['any', 'warm', 'mild', 'cool'] as const).map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setClimatePref(id)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    climatePref === id
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {climateLabels[id]}
                </button>
              ))}
            </div>
          </div>

          {/* Visa / Tax Track */}
          <div className="space-y-2">
            <span className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Visa &amp; Tax Preference
            </span>
            <div className="flex flex-wrap gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              {(
                [
                  { id: 'any', label: 'Any' },
                  { id: 'nomad', label: 'Nomad Visa' },
                  { id: 'low-tax', label: 'Low Tax ≤15%' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setVisaPref(opt.id)}
                  className={`flex-1 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    visaPref === opt.id
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Min Fiber Broadband */}
          <div className="space-y-2">
            <span className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Minimum Fiber Broadband
            </span>
            <div className="flex gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              {[0, 100, 150, 200].map((mbps) => (
                <button
                  key={mbps}
                  type="button"
                  onClick={() => setMinFiber(mbps)}
                  className={`flex-1 px-2 py-1.5 text-xs font-mono tabular-nums font-medium rounded-md transition-colors cursor-pointer ${
                    minFiber === mbps
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {mbps === 0 ? 'Any' : `${mbps}+`}
                </button>
              ))}
            </div>
          </div>

          {/* Minimum Safety */}
          <div className="space-y-2">
            <span className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Minimum Safety Index
            </span>
            <div className="flex gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              {[0, 60, 70, 75].map((score) => (
                <button
                  key={score}
                  type="button"
                  onClick={() => setMinSafety(score)}
                  className={`flex-1 px-2 py-1.5 text-xs font-mono tabular-nums font-medium rounded-md transition-colors cursor-pointer ${
                    minSafety === score
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {score === 0 ? 'Any' : `${score}+`}
                </button>
              ))}
            </div>
          </div>

          {/* Region */}
          <div className="space-y-2">
            <label htmlFor="matcher-region" className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              World Region
            </label>
            <select
              id="matcher-region"
              value={regionFilter}
              onChange={(e) => setRegionFilter(e.target.value as Region | 'All')}
              className="w-full h-10 px-3 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-700"
            >
              <option value="All">All Regions</option>
              {REGIONS.map((reg) => (
                <option key={reg} value={reg}>
                  {reg}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Results Header */}
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-serif text-2xl font-semibold text-slate-900 dark:text-slate-100">
          {matches.length} Matching {matches.length === 1 ? 'City' : 'Cities'}
        </h3>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          Ranked by budget headroom, safety, broadband speed, and effective tax rate
        </span>
      </div>

      {/* Results Grid */}
      {matches.length === 0 ? (
        <div className="border border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-12 text-center space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
            No cities match all selected thresholds right now. Raise your monthly budget or relax
            one of the filters to explore top alternatives.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center justify-center px-4 py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-blue-600 hover:bg-blue-800 dark:hover:bg-blue-500 rounded-md cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {matches.slice(0, showCount).map((item, idx) => {
              const isFav = favSet.has(item.city.id);
              return (
                <article
                  key={item.city.id}
                  className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4 hover:border-slate-400 dark:hover:border-slate-600 transition-colors"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          #{idx + 1} · {item.city.country} · {item.city.region}
                        </div>
                        <button
                          type="button"
                          onClick={() => onInspectCity(item.city)}
                          className="text-left font-serif text-xl font-semibold text-slate-900 dark:text-slate-100 hover:text-blue-800 dark:hover:text-blue-400 transition-colors mt-0.5 cursor-pointer"
                        >
                          {item.city.name}
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => onToggleFavoriteCity(item.city.id)}
                        aria-label={isFav ? `Remove ${item.city.name} from favorites` : `Save ${item.city.name} to favorites`}
                        className={`p-1.5 rounded-md transition-colors cursor-pointer shrink-0 ${
                          isFav
                            ? 'text-blue-800 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60'
                            : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        <Bookmark className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                      </button>
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      {item.visa.pathway}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">Est. Monthly Cost</div>
                      <div className="font-mono tabular-nums text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {formatMoney(item.basket.total, currency, fxRates)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">Budget Headroom</div>
                      <div className="font-mono tabular-nums text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                        +{formatMoney(item.bufferUSD, currency, fxRates)}/mo
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    <span>{item.city.broadbandMbps} Mbps</span>
                    <span aria-hidden="true">·</span>
                    <span>Safety {item.city.safetyIndex}</span>
                    <span aria-hidden="true">·</span>
                    <span>Tax {Math.round(item.city.effectiveTaxRate * 100)}%</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatTemp(item.city.avgTempC, tempUnit)} avg ({item.climate.bestMonths})</span>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onInspectCity(item.city)}
                      className="flex-1 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                    >
                      Inspect Dossier
                    </button>
                    {onCompareCity && (
                      <button
                        type="button"
                        onClick={() => onCompareCity(item.city.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 dark:bg-blue-600 hover:bg-blue-800 dark:hover:bg-blue-500 rounded-md cursor-pointer"
                      >
                        <span>Compare</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          {matches.length > showCount && (
            <div className="text-center pt-2">
              <button
                type="button"
                onClick={() => setShowCount(matches.length)}
                className="px-5 py-2.5 text-xs font-semibold text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                Show all {matches.length} matching cities
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
