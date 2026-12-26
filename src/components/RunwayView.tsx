import { useMemo, useState } from 'react';
import { CITIES, CityData, REGIONS, Region } from '../data/cities';
import { RELOCATION_ESSENTIALS, getCityVisaProfile } from '../data/enrichment';
import {
  HouseholdType,
  LifestyleTier,
  computeMonthlyBasketUSD,
  formatMoney,
} from '../utils/economics';
import { PurchasingPowerView } from './PurchasingPowerView';

interface RunwayViewProps {
  grossAnnualIncomeUSD: number;
  currency: string;
  fxRates: Record<string, number>;
  tier: LifestyleTier;
  household: HouseholdType;
  outsideCenter: boolean;
  onChangeIncomeUSD: (val: number) => void;
  onInspectCity: (city: CityData) => void;
}

export function RunwayView({
  grossAnnualIncomeUSD,
  currency,
  fxRates,
  tier,
  household,
  outsideCenter,
  onChangeIncomeUSD,
  onInspectCity,
}: RunwayViewProps) {
  const [subMode, setSubMode] = useState<'runway' | 'power'>('runway');
  const [savingsUSD, setSavingsUSD] = useState(25000);
  const [includeSetupCosts, setIncludeSetupCosts] = useState(true);
  const [regionFilter, setRegionFilter] = useState<Region | 'All'>('All');
  const [showCount, setShowCount] = useState(24);

  const fxRate = fxRates[currency] ?? 1;

  const runwayRows = useMemo(() => {
    return CITIES.filter((c) => regionFilter === 'All' || c.region === regionFilter)
      .map((city) => {
        const basket = computeMonthlyBasketUSD(city, tier, household, outsideCenter);
        const visa = getCityVisaProfile(city);
        const setupCostUSD = includeSetupCosts
          ? visa.estSetupFlightUSD + basket.housing * visa.typicalDepositMonths
          : 0;
        const availableAfterSetup = Math.max(0, savingsUSD - setupCostUSD);
        const runwayMonths = basket.total > 0 ? availableAfterSetup / basket.total : 0;
        return {
          city,
          visa,
          monthlyCostUSD: basket.total,
          setupCostUSD,
          runwayMonths,
        };
      })
      .sort((a, b) => b.runwayMonths - a.runwayMonths);
  }, [regionFilter, tier, household, outsideCenter, includeSetupCosts, savingsUSD]);

  const maxMonths = Math.max(...runwayRows.map((r) => r.runwayMonths), 1);

  const handleSavingsInput = (raw: string) => {
    const cleaned = Number(raw.replace(/[^0-9]/g, ''));
    if (!Number.isNaN(cleaned)) {
      setSavingsUSD(Math.min(1_000_000, Math.max(0, cleaned / fxRate)));
    }
  };

  return (
    <div className="space-y-8">
      {/* Sub-mode Segmented Switch */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 flex flex-wrap items-center justify-between gap-4">
        <div
          className="inline-flex items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-lg"
          role="group"
          aria-label="Runway and purchasing power mode"
        >
          <button
            type="button"
            onClick={() => setSubMode('runway')}
            className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subMode === 'runway'
                ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-50 shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Savings Runway &amp; Visas
          </button>
          <button
            type="button"
            onClick={() => setSubMode('power')}
            className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subMode === 'power'
                ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-50 shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Salary Purchasing Power
          </button>
        </div>

        <span className="text-xs text-slate-500 dark:text-slate-400">
          Active profile: {tier} · {household} · {outsideCenter ? 'Outside Center' : 'City Center'}
        </span>
      </div>

      {subMode === 'power' ? (
        <PurchasingPowerView
          grossAnnualIncomeUSD={grossAnnualIncomeUSD}
          currency={currency}
          fxRates={fxRates}
          tier={tier}
          household={household}
          outsideCenter={outsideCenter}
          onChangeIncomeUSD={onChangeIncomeUSD}
          onInspectCity={onInspectCity}
        />
      ) : (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-10 space-y-12">
          <section className="max-w-3xl space-y-3">
            <div className="text-xs text-slate-500 dark:text-slate-400">Relocation Budget Planner · {CITIES.length} Cities</div>
            <h1 className="font-serif text-3xl sm:text-5xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
              How Long Will Your Savings Last?
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              Model your move runway by factoring in upfront flights, apartment security deposits,
              monthly living burn rate, and typical long-stay visa tracks.
            </p>
          </section>

          {/* Runway Controls */}
          <section className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
              <div className="lg:col-span-4 space-y-1.5">
                <label htmlFor="savings-input" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Available Relocation Savings ({currency})
                </label>
                <input
                  id="savings-input"
                  type="text"
                  inputMode="numeric"
                  value={Math.round(savingsUSD * fxRate).toLocaleString('en-US')}
                  onChange={(e) => handleSavingsInput(e.target.value)}
                  className="w-full h-11 px-3 font-mono tabular-nums text-base font-semibold bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-700 dark:focus:ring-blue-500"
                />
              </div>

              <div className="lg:col-span-4 space-y-2">
                <span className="block text-xs font-medium text-slate-600 dark:text-slate-300">Quick Presets</span>
                <div className="flex flex-wrap gap-2">
                  {[10000, 25000, 50000, 100000].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setSavingsUSD(amt)}
                      className={`px-3 py-2 text-xs font-mono tabular-nums font-medium rounded-md border transition-colors cursor-pointer ${
                        Math.round(savingsUSD) === amt
                          ? 'bg-slate-900 dark:bg-blue-700 text-white border-slate-900 dark:border-blue-600'
                          : 'bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      {formatMoney(amt, currency, fxRates, { compact: true })}
                    </button>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-4 flex lg:justify-end">
                <button
                  type="button"
                  onClick={() => setIncludeSetupCosts((prev) => !prev)}
                  className={`px-4 py-2.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                    includeSetupCosts
                      ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-200 dark:border-blue-800 text-blue-800 dark:text-blue-300'
                      : 'bg-white dark:bg-slate-950 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {includeSetupCosts
                    ? 'Includes Flight + Lease Deposit'
                    : 'Pure Monthly Burn Only'}
                </button>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg w-fit">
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
          </section>

          {/* Runway Ranking Table */}
          <section className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 overflow-hidden">
            <div className="px-6 py-4 bg-slate-50/70 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 hidden md:grid md:grid-cols-[200px_1fr_115px_125px_240px] gap-4 text-xs font-medium text-slate-500 dark:text-slate-400">
              <span>City</span>
              <span>Estimated Runway (Months)</span>
              <span className="text-right">Monthly Burn</span>
              <span className="text-right">Move-In Est.</span>
              <span>Primary Visa Pathway</span>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {runwayRows.slice(0, showCount).map((row) => {
                const barPct = Math.max(2, (row.runwayMonths / maxMonths) * 100);
                const isLow = row.runwayMonths < 4;
                return (
                  <button
                    key={row.city.id}
                    type="button"
                    onClick={() => onInspectCity(row.city)}
                    className="w-full text-left px-6 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors grid grid-cols-1 md:grid-cols-[200px_1fr_115px_125px_240px] gap-2 md:gap-4 items-center cursor-pointer"
                  >
                    <div>
                      <div className="text-sm font-semibold text-slate-900 dark:text-slate-50">{row.city.name}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">{row.city.country}</div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="flex-1 h-2.5 bg-slate-100 dark:bg-slate-800 rounded-sm overflow-hidden">
                        <div
                          className={`h-full transition-all duration-300 ${
                            isLow ? 'bg-red-700 dark:bg-red-500' : 'bg-blue-700 dark:bg-blue-500'
                          }`}
                          style={{ width: `${barPct}%` }}
                        />
                      </div>
                      <span
                        className={`font-mono tabular-nums text-xs font-semibold min-w-[68px] text-right ${
                          isLow ? 'text-red-700 dark:text-red-400' : 'text-slate-900 dark:text-slate-50'
                        }`}
                      >
                        {row.runwayMonths.toFixed(1)} mo
                      </span>
                    </div>

                    <div className="hidden md:block text-right font-mono tabular-nums text-xs text-slate-700 dark:text-slate-200">
                      {formatMoney(row.monthlyCostUSD, currency, fxRates)}
                    </div>

                    <div className="hidden md:block text-right font-mono tabular-nums text-xs text-slate-600 dark:text-slate-300">
                      {includeSetupCosts ? formatMoney(row.setupCostUSD, currency, fxRates) : '—'}
                    </div>

                    <div className="text-xs text-slate-700 dark:text-slate-300 truncate" title={row.visa.pathway}>
                      {row.visa.pathway}
                    </div>
                  </button>
                );
              })}
            </div>

            {runwayRows.length > showCount && (
              <div className="p-4 border-t border-slate-200 dark:border-slate-800 text-center bg-slate-50/50 dark:bg-slate-950/50">
                <button
                  type="button"
                  onClick={() => setShowCount(runwayRows.length)}
                  className="px-4 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Show all {runwayRows.length} cities
                </button>
              </div>
            )}
          </section>

          {/* Editorial Relocation Readiness & Essentials Section */}
          <section className="space-y-6 pt-4 border-t border-slate-200 dark:border-slate-800">
            <div className="space-y-1 max-w-2xl">
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-slate-50">
                Global Relocation Checklist
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Core logistics to compare before transferring deposits or signing an international lease.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {RELOCATION_ESSENTIALS.map((item) => (
                <div
                  key={item.title}
                  className="p-5 border border-slate-200 dark:border-slate-800 rounded-lg bg-slate-50/50 dark:bg-slate-900 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="text-xs font-medium text-blue-800 dark:text-blue-400">{item.category}</div>
                    <h3 className="font-serif text-lg font-semibold text-slate-900 dark:text-slate-50">{item.title}</h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{item.description}</p>
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 pt-3 border-t border-slate-200/80 dark:border-slate-800">
                    {item.actionTip}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
