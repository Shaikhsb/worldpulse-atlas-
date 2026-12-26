import { useMemo, useState } from 'react';
import { CITIES, CityData, REGIONS, Region } from '../data/cities';
import {
  HouseholdType,
  LifestyleTier,
  computeNetMonthlySavingsUSD,
  formatMoney,
} from '../utils/economics';

interface PurchasingPowerViewProps {
  grossAnnualIncomeUSD: number;
  currency: string;
  fxRates: Record<string, number>;
  tier: LifestyleTier;
  household: HouseholdType;
  outsideCenter: boolean;
  onChangeIncomeUSD: (val: number) => void;
  onInspectCity: (city: CityData) => void;
}

export function PurchasingPowerView({
  grossAnnualIncomeUSD,
  currency,
  fxRates,
  tier,
  household,
  outsideCenter,
  onChangeIncomeUSD,
  onInspectCity,
}: PurchasingPowerViewProps) {
  const [regionFilter, setRegionFilter] = useState<Region | 'All'>('All');
  const [showCount, setShowCount] = useState<number>(20);

  const fxRate = fxRates[currency] ?? 1;

  const ranked = useMemo(() => {
    return CITIES.filter((c) => regionFilter === 'All' || c.region === regionFilter)
      .map((city) => {
        const fin = computeNetMonthlySavingsUSD(
          city,
          grossAnnualIncomeUSD,
          tier,
          household,
          outsideCenter,
        );
        return { city, ...fin };
      })
      .sort((a, b) => b.monthlySavingsUSD - a.monthlySavingsUSD);
  }, [regionFilter, grossAnnualIncomeUSD, tier, household, outsideCenter]);

  const maxAbsSavings = useMemo(() => {
    return Math.max(
      ...ranked.map((r) => Math.abs(r.monthlySavingsUSD)),
      1,
    );
  }, [ranked]);

  const topCity = ranked[0];
  const medianSavings =
    ranked.length > 0 ? ranked[Math.floor(ranked.length / 2)].monthlySavingsUSD : 0;
  const positiveCount = ranked.filter((r) => r.monthlySavingsUSD > 0).length;

  const handleSliderIncome = (val: string) => {
    const num = Number(val);
    if (!Number.isNaN(num)) onChangeIncomeUSD(num);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14 space-y-10">
      <section className="max-w-3xl space-y-3">
        <div className="text-xs text-slate-500 dark:text-slate-400">Global Take-Home Simulator · Taxes &amp; Living Costs</div>
        <h1 className="font-serif text-3xl sm:text-5xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
          Where Your Income Saves the Most
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
          Slide any gross annual salary to rank all {CITIES.length} cities by estimated monthly savings after
          approximate local income tax and a {tier} {household} expense basket.
        </p>
      </section>

      {/* Controls & KPI Summary */}
      <section className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-3">
            <div className="flex items-baseline justify-between gap-4">
              <label htmlFor="pp-income-slider" className="text-sm font-medium text-slate-700 dark:text-slate-200">
                Gross Annual Income ({currency})
              </label>
              <span className="font-mono tabular-nums text-2xl font-semibold text-blue-800 dark:text-blue-400">
                {formatMoney(grossAnnualIncomeUSD, currency, fxRates)}
              </span>
            </div>
            <input
              id="pp-income-slider"
              type="range"
              min={24000}
              max={350000}
              step={2000}
              value={Math.min(350000, Math.max(24000, grossAnnualIncomeUSD))}
              onChange={(e) => handleSliderIncome(e.target.value)}
              className="w-full accent-blue-700 dark:accent-blue-500 cursor-pointer"
            />
            <div className="flex justify-between text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
              <span>{formatMoney(24000, currency, fxRates, { compact: true })}</span>
              <span>{formatMoney(120000, currency, fxRates, { compact: true })}</span>
              <span>{formatMoney(240000, currency, fxRates, { compact: true })}</span>
              <span>{formatMoney(350000, currency, fxRates, { compact: true })}</span>
            </div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-3 gap-4 lg:border-l lg:border-slate-200 dark:lg:border-slate-800 lg:pl-8">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Top Surplus Hub</div>
              <div className="font-serif text-lg font-semibold text-slate-900 dark:text-slate-50 mt-1 truncate">
                {topCity?.city.name ?? '—'}
              </div>
              <div className="font-mono tabular-nums text-xs text-emerald-700 dark:text-emerald-400 mt-0.5">
                {topCity ? `${formatMoney(topCity.monthlySavingsUSD, currency, fxRates, { signed: true })}/mo` : '—'}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Median Surplus</div>
              <div className="font-mono tabular-nums text-lg font-semibold text-slate-900 dark:text-slate-50 mt-1">
                {formatMoney(medianSavings, currency, fxRates, { signed: true })}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">per month</div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Surplus Cities</div>
              <div className="font-mono tabular-nums text-lg font-semibold text-slate-900 dark:text-slate-50 mt-1">
                {positiveCount} / {ranked.length}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">positive cash flow</div>
            </div>
          </div>
        </div>

        {/* Region Filters */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg" role="group" aria-label="Filter by region">
            {(['All', ...REGIONS] as const).map((reg) => (
              <button
                key={reg}
                type="button"
                onClick={() => setRegionFilter(reg)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  regionFilter === reg
                    ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-50 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {reg}
              </button>
            ))}
          </div>

          <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            FX multiplier: 1 USD = {fxRate.toFixed(fxRate >= 10 ? 1 : 2)} {currency}
          </div>
        </div>
      </section>

      {/* Ranked Horizontal Bars */}
      <section className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-6 py-4 bg-slate-50/70 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 hidden md:grid md:grid-cols-[44px_190px_1fr_115px_115px_125px] gap-4 text-xs font-medium text-slate-500 dark:text-slate-400">
          <span>Rank</span>
          <span>City</span>
          <span>Estimated Monthly Net Savings</span>
          <span className="text-right">Net Income</span>
          <span className="text-right">Living Cost</span>
          <span className="text-right">Savings Rate</span>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {ranked.slice(0, showCount).map((row, idx) => {
            const isPositive = row.monthlySavingsUSD >= 0;
            const barWidth = Math.max(2, (Math.abs(row.monthlySavingsUSD) / maxAbsSavings) * 100);
            return (
              <button
                key={row.city.id}
                type="button"
                onClick={() => onInspectCity(row.city)}
                className="w-full text-left px-6 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors grid grid-cols-1 md:grid-cols-[44px_190px_1fr_115px_115px_125px] gap-2 md:gap-4 items-center cursor-pointer"
              >
                <span className="font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400 hidden md:inline">
                  {String(idx + 1).padStart(2, '0')}
                </span>

                <div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                    <span className="md:hidden font-mono text-slate-400 dark:text-slate-500 mr-2">{idx + 1}.</span>
                    {row.city.name}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {row.city.country} · {Math.round(row.city.effectiveTaxRate * 100)}% tax
                  </div>
                </div>

                {/* Bar + Value */}
                <div className="flex items-center gap-3">
                  <div className="flex-1 h-2.5 bg-slate-100 dark:bg-slate-800 rounded-sm overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        isPositive ? 'bg-blue-700 dark:bg-blue-500' : 'bg-red-700 dark:bg-red-500'
                      }`}
                      style={{ width: `${barWidth}%` }}
                    />
                  </div>
                  <span
                    className={`font-mono tabular-nums text-xs font-semibold min-w-[82px] text-right ${
                      isPositive ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400'
                    }`}
                  >
                    {formatMoney(row.monthlySavingsUSD, currency, fxRates, { signed: true })}
                  </span>
                </div>

                <div className="hidden md:block text-right font-mono tabular-nums text-xs text-slate-700 dark:text-slate-200">
                  {formatMoney(row.netMonthlyIncomeUSD, currency, fxRates)}
                </div>

                <div className="hidden md:block text-right font-mono tabular-nums text-xs text-slate-700 dark:text-slate-200">
                  {formatMoney(row.monthlyCostUSD, currency, fxRates)}
                </div>

                <div
                  className={`hidden md:block text-right font-mono tabular-nums text-xs font-medium ${
                    isPositive ? 'text-slate-900 dark:text-slate-50' : 'text-red-700 dark:text-red-400'
                  }`}
                >
                  {Math.round(row.savingsRatePct)}%
                </div>
              </button>
            );
          })}
        </div>

        {ranked.length > showCount && (
          <div className="p-4 border-t border-slate-200 dark:border-slate-800 text-center bg-slate-50/50 dark:bg-slate-950/50">
            <button
              type="button"
              onClick={() => setShowCount(ranked.length)}
              className="px-4 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              Show all {ranked.length} cities
            </button>
          </div>
        )}
      </section>

      <p className="text-xs text-slate-500 dark:text-slate-400 max-w-3xl leading-relaxed">
        Methodology note: Effective tax estimates reflect approximate national/municipal mid-to-high
        earner benchmarks and exclude individual deductions, visas, social security caps, or
        capital gains rules. Treat projections as strategic planning baselines.
      </p>
    </div>
  );
}
