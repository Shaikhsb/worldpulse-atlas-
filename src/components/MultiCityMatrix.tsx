import { Plus, X } from 'lucide-react';
import { CITIES, CityData, getCityById } from '../data/cities';
import { getCityClimate, getCityVisaProfile } from '../data/enrichment';
import {
  HouseholdType,
  LifestyleTier,
  computeMonthlyBasketUSD,
  computeNetMonthlySavingsUSD,
  formatMoney,
  getCostIndexNYC100,
} from '../utils/economics';

interface MultiCityMatrixProps {
  cityIds: string[];
  onChangeCityIds: (ids: string[]) => void;
  grossAnnualIncomeUSD: number;
  currency: string;
  fxRates: Record<string, number>;
  tier: LifestyleTier;
  household: HouseholdType;
  outsideCenter: boolean;
  onInspectCity: (city: CityData) => void;
}

export function MultiCityMatrix({
  cityIds,
  onChangeCityIds,
  grossAnnualIncomeUSD,
  currency,
  fxRates,
  tier,
  household,
  outsideCenter,
  onInspectCity,
}: MultiCityMatrixProps) {
  const sortedCities = [...CITIES].sort((a, b) => a.name.localeCompare(b.name));
  const cities = cityIds.map((id) => getCityById(id));

  const handleReplace = (idx: number, newId: string) => {
    const next = [...cityIds];
    next[idx] = newId;
    onChangeCityIds(next);
  };

  const handleRemove = (idx: number) => {
    if (cityIds.length <= 2) return;
    onChangeCityIds(cityIds.filter((_, i) => i !== idx));
  };

  const handleAdd = () => {
    if (cityIds.length >= 4) return;
    const candidate = CITIES.find((c) => !cityIds.includes(c.id)) ?? CITIES[0];
    onChangeCityIds([...cityIds, candidate.id]);
  };

  const baskets = cities.map((c) => computeMonthlyBasketUSD(c, tier, household, outsideCenter));
  const fins = cities.map((c) =>
    computeNetMonthlySavingsUSD(c, grossAnnualIncomeUSD, tier, household, outsideCenter),
  );
  const climates = cities.map((c) => getCityClimate(c));
  const visas = cities.map((c) => getCityVisaProfile(c));

  const numericRows: {
    label: string;
    values: number[];
    format: (v: number) => string;
    preferLower: boolean;
  }[] = [
    {
      label: 'Cost Index (NYC = 100)',
      values: cities.map((c) => getCostIndexNYC100(c)),
      format: (v) => v.toFixed(1),
      preferLower: true,
    },
    {
      label: 'Monthly Total Basket',
      values: baskets.map((b) => b.total),
      format: (v) => formatMoney(v, currency, fxRates),
      preferLower: true,
    },
    {
      label: outsideCenter ? 'Rent (1BR Outside)' : 'Rent (1BR Center)',
      values: baskets.map((b) => b.housing),
      format: (v) => formatMoney(v, currency, fxRates),
      preferLower: true,
    },
    {
      label: 'Groceries & Market',
      values: baskets.map((b) => b.groceries),
      format: (v) => formatMoney(v, currency, fxRates),
      preferLower: true,
    },
    {
      label: 'Dining & Coffee Out',
      values: baskets.map((b) => b.dining),
      format: (v) => formatMoney(v, currency, fxRates),
      preferLower: true,
    },
    {
      label: 'Utilities & Fiber',
      values: baskets.map((b) => b.utilitiesInternet),
      format: (v) => formatMoney(v, currency, fxRates),
      preferLower: true,
    },
    {
      label: 'Effective Tax Rate',
      values: cities.map((c) => c.effectiveTaxRate * 100),
      format: (v) => `${Math.round(v)}%`,
      preferLower: true,
    },
    {
      label: 'Est. Monthly Savings',
      values: fins.map((f) => f.monthlySavingsUSD),
      format: (v) => formatMoney(v, currency, fxRates, { signed: true }),
      preferLower: false,
    },
    {
      label: 'Broadband Speed',
      values: cities.map((c) => c.broadbandMbps),
      format: (v) => `${v} Mbps`,
      preferLower: false,
    },
    {
      label: 'Safety Benchmark',
      values: cities.map((c) => c.safetyIndex),
      format: (v) => `${v} / 100`,
      preferLower: false,
    },
  ];

  return (
    <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 overflow-hidden">
      <div className="p-5 sm:p-6 bg-slate-50/70 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-xl sm:text-2xl font-semibold text-slate-900 dark:text-slate-100">
            Side-by-Side City Matrix
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
            Compare up to 4 global cities simultaneously across cost, tax, savings, and infrastructure.
          </p>
        </div>
        {cityIds.length < 4 && (
          <button
            type="button"
            onClick={handleAdd}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-blue-600 hover:bg-blue-800 dark:hover:bg-blue-500 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add City ({cityIds.length}/4)</span>
          </button>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[720px]">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <th className="py-4 px-5 text-xs font-medium text-slate-500 dark:text-slate-400 w-52 align-bottom">
                Metric ({tier} · {household})
              </th>
              {cities.map((city, idx) => (
                <th key={`${city.id}-${idx}`} className="py-4 px-4 align-top min-w-[165px]">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        City {idx + 1} · {city.region}
                      </span>
                      {cityIds.length > 2 && (
                        <button
                          type="button"
                          onClick={() => handleRemove(idx)}
                          aria-label={`Remove ${city.name}`}
                          className="p-0.5 text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <select
                      aria-label={`Select comparison city ${idx + 1}`}
                      value={city.id}
                      onChange={(e) => handleReplace(idx, e.target.value)}
                      className="w-full h-9 px-2.5 text-sm font-semibold bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-700"
                    >
                      {sortedCities.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.name}, {opt.country}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => onInspectCity(city)}
                      className="text-[11px] font-medium text-blue-700 dark:text-blue-400 hover:text-blue-900 dark:hover:text-blue-300 cursor-pointer"
                    >
                      Open full dossier
                    </button>
                  </div>
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
            {numericRows.map((row) => {
              const bestVal = row.preferLower
                ? Math.min(...row.values)
                : Math.max(...row.values);

              return (
                <tr key={row.label} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="py-3.5 px-5 text-xs font-medium text-slate-700 dark:text-slate-300">{row.label}</td>
                  {row.values.map((val, idx) => {
                    const isBest = val === bestVal && row.values.some((v) => v !== bestVal);
                    return (
                      <td key={idx} className="py-3.5 px-4 font-mono tabular-nums text-sm">
                        <span className={isBest ? 'font-semibold text-emerald-700 dark:text-emerald-400' : 'text-slate-800 dark:text-slate-200'}>
                          {row.format(val)}
                        </span>
                        {isBest && (
                          <span className="ml-2 font-sans text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                            Best
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}

            {/* Qualitative Climate & Visa Rows */}
            <tr className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
              <td className="py-3.5 px-5 text-xs font-medium text-slate-700 dark:text-slate-300">Best Climate Months</td>
              {climates.map((cl, idx) => (
                <td key={idx} className="py-3.5 px-4 text-xs text-slate-700 dark:text-slate-300">
                  <div className="font-medium text-slate-900 dark:text-slate-100">{cl.bestMonths}</div>
                  <div className="text-slate-500 dark:text-slate-400 mt-0.5">{cl.climateTag}</div>
                </td>
              ))}
            </tr>

            <tr className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
              <td className="py-3.5 px-5 text-xs font-medium text-slate-700 dark:text-slate-300">Primary Visa Track</td>
              {visas.map((v, idx) => (
                <td key={idx} className="py-3.5 px-4 text-xs text-slate-700 dark:text-slate-300">
                  <div className="font-medium text-slate-900 dark:text-slate-100">{v.pathway}</div>
                  <div className="text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                    Deposit ~{v.typicalDepositMonths} mo rent
                  </div>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
