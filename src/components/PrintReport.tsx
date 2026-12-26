import { CityData } from '../data/cities';
import { getCityClimate, getCityVisaProfile, RELOCATION_ESSENTIALS } from '../data/enrichment';
import {
  HouseholdType,
  LifestyleTier,
  computeMonthlyBasketUSD,
  computeNetMonthlySavingsUSD,
  formatMoney,
  formatPctDelta,
  getCostIndexNYC100,
} from '../utils/economics';

interface PrintReportProps {
  baseCity: CityData;
  targetCity: CityData;
  grossAnnualIncomeUSD: number;
  currency: string;
  fxRates: Record<string, number>;
  tier: LifestyleTier;
  household: HouseholdType;
  outsideCenter: boolean;
}

export function PrintReport({
  baseCity,
  targetCity,
  grossAnnualIncomeUSD,
  currency,
  fxRates,
  tier,
  household,
  outsideCenter,
}: PrintReportProps) {
  const baseBasket = computeMonthlyBasketUSD(baseCity, tier, household, outsideCenter);
  const targetBasket = computeMonthlyBasketUSD(targetCity, tier, household, outsideCenter);
  const baseFin = computeNetMonthlySavingsUSD(baseCity, grossAnnualIncomeUSD, tier, household, outsideCenter);
  const targetFin = computeNetMonthlySavingsUSD(targetCity, grossAnnualIncomeUSD, tier, household, outsideCenter);
  const baseClimate = getCityClimate(baseCity);
  const targetClimate = getCityClimate(targetCity);
  const targetVisa = getCityVisaProfile(targetCity);

  const costRatio = baseBasket.total > 0 ? targetBasket.total / baseBasket.total : 1;
  const equivNetAnnualUSD = baseFin.netMonthlyIncomeUSD * 12 * costRatio;
  const equivGrossAnnualUSD = equivNetAnnualUSD / Math.max(0.4, 1 - targetCity.effectiveTaxRate);

  const rows = [
    { label: outsideCenter ? 'Rent (1BR Outside Center)' : 'Rent (1BR City Center)', a: baseBasket.housing, b: targetBasket.housing },
    { label: 'Groceries & Market Basket', a: baseBasket.groceries, b: targetBasket.groceries },
    { label: 'Dining & Coffee Out', a: baseBasket.dining, b: targetBasket.dining },
    { label: 'Utilities & Fiber Internet', a: baseBasket.utilitiesInternet, b: targetBasket.utilitiesInternet },
    { label: 'Local Transit Pass', a: baseBasket.transit, b: targetBasket.transit },
    { label: 'Healthcare & Fitness', a: baseBasket.healthFitness, b: targetBasket.healthFitness },
    ...(household === 'family' ? [{ label: 'Childcare & Schooling', a: baseBasket.childcare, b: targetBasket.childcare }] : []),
    { label: 'Total Monthly Basket', a: baseBasket.total, b: targetBasket.total },
  ];

  const today = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="hidden print-only text-slate-900 bg-white space-y-6">
      <div className="border-b-2 border-slate-900 pb-4 flex items-end justify-between">
        <div>
          <div className="font-serif text-3xl font-semibold">WorldPulse Atlas</div>
          <div className="text-xs text-slate-500 mt-1">
            Executive Relocation &amp; Purchasing Power Brief
          </div>
        </div>
        <div className="text-right text-xs text-slate-500">
          <div>Generated {today}</div>
          <div>
            Profile: {tier} · {household} · {currency}
          </div>
        </div>
      </div>

      <div>
        <h1 className="font-serif text-2xl font-semibold">
          {baseCity.name}, {baseCity.country} vs {targetCity.name}, {targetCity.country}
        </h1>
        <p className="text-sm text-slate-700 mt-2 leading-relaxed">
          To maintain a {baseCity.name} lifestyle on{' '}
          <strong>{formatMoney(grossAnnualIncomeUSD, currency, fxRates)}/yr</strong> gross, the
          estimated equivalent gross salary in {targetCity.name} is{' '}
          <strong>{formatMoney(equivGrossAnnualUSD, currency, fxRates)}/yr</strong> (accounting for
          approximate effective tax rates of {Math.round(baseCity.effectiveTaxRate * 100)}% vs{' '}
          {Math.round(targetCity.effectiveTaxRate * 100)}%).
        </p>
      </div>

      <div className="grid grid-cols-4 gap-3 border border-slate-300 rounded-md p-4 text-xs">
        <div>
          <div className="text-slate-500">{baseCity.name} Cost Index</div>
          <div className="font-mono font-semibold text-base mt-0.5">{getCostIndexNYC100(baseCity)}</div>
        </div>
        <div>
          <div className="text-slate-500">{targetCity.name} Cost Index</div>
          <div className="font-mono font-semibold text-base mt-0.5">{getCostIndexNYC100(targetCity)}</div>
        </div>
        <div>
          <div className="text-slate-500">Monthly Savings ({baseCity.name})</div>
          <div className="font-mono font-semibold text-base mt-0.5">
            {formatMoney(baseFin.monthlySavingsUSD, currency, fxRates, { signed: true })}
          </div>
        </div>
        <div>
          <div className="text-slate-500">Monthly Savings ({targetCity.name})</div>
          <div className="font-mono font-semibold text-base mt-0.5">
            {formatMoney(targetFin.monthlySavingsUSD, currency, fxRates, { signed: true })}
          </div>
        </div>
      </div>

      <div>
        <h2 className="font-serif text-lg font-semibold mb-2">Monthly Expense Comparison</h2>
        <table className="w-full text-xs border-collapse border border-slate-200">
          <thead>
            <tr className="bg-slate-100 border-b border-slate-300">
              <th className="py-2 px-3 text-left">Category</th>
              <th className="py-2 px-3 text-right">{baseCity.name}</th>
              <th className="py-2 px-3 text-right">{targetCity.name}</th>
              <th className="py-2 px-3 text-right">Difference</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr
                key={r.label}
                className={`border-b border-slate-200 ${i === rows.length - 1 ? 'font-semibold bg-slate-50' : ''}`}
              >
                <td className="py-2 px-3">{r.label}</td>
                <td className="py-2 px-3 text-right font-mono">{formatMoney(r.a, currency, fxRates)}</td>
                <td className="py-2 px-3 text-right font-mono">{formatMoney(r.b, currency, fxRates)}</td>
                <td className="py-2 px-3 text-right font-mono">{formatPctDelta(r.b, r.a)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid grid-cols-2 gap-4 text-xs">
        <div className="border border-slate-200 rounded-md p-3 space-y-1">
          <div className="font-semibold text-slate-900">Target Residency &amp; Move-In ({targetCity.name})</div>
          <div>Primary Visa: {targetVisa.pathway}</div>
          <div>Typical Deposit: ~{targetVisa.typicalDepositMonths} months rent</div>
          <div>Climate Window: {targetClimate.bestMonths} ({targetClimate.climateTag})</div>
          <div>Fiber Broadband: {targetCity.broadbandMbps} Mbps · Safety: {targetCity.safetyIndex}/100</div>
        </div>
        <div className="border border-slate-200 rounded-md p-3 space-y-1">
          <div className="font-semibold text-slate-900">Base Comparison ({baseCity.name})</div>
          <div>Climate Window: {baseClimate.bestMonths} ({baseClimate.climateTag})</div>
          <div>Fiber Broadband: {baseCity.broadbandMbps} Mbps · Safety: {baseCity.safetyIndex}/100</div>
          <div>Est. Tax Benchmark: {Math.round(baseCity.effectiveTaxRate * 100)}%</div>
        </div>
      </div>

      <div className="border-t border-slate-200 pt-3 text-[11px] text-slate-500 space-y-1">
        <div className="font-semibold text-slate-700">Pre-Move Checklist</div>
        <div className="grid grid-cols-2 gap-x-6 gap-y-1">
          {RELOCATION_ESSENTIALS.map((item) => (
            <div key={item.title}>
              • <strong>{item.title}:</strong> {item.actionTip}
            </div>
          ))}
        </div>
        <p className="pt-2">
          WorldPulse Atlas estimates represent comparative planning baselines and exclude personal
          tax deductions or bespoke legal/visa fees.
        </p>
      </div>
    </div>
  );
}
