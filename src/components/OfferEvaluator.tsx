import { useEffect, useState } from 'react';
import { ArrowLeftRight, Check, Copy } from 'lucide-react';
import { CITIES, CityData, getCityById } from '../data/cities';
import {
  CURRENCIES,
  HouseholdType,
  LifestyleTier,
  computeNetMonthlySavingsUSD,
  formatMoney,
} from '../utils/economics';

const OFFER_STORAGE_KEY = 'worldpulse_offer_eval_v1';

interface SavedOffersState {
  cityAId: string;
  cityBId: string;
  offerAAmount: number;
  offerACurrency: string;
  offerATaxOverride: string;
  offerBAmount: number;
  offerBCurrency: string;
  offerBTaxOverride: string;
}

interface OfferEvaluatorProps {
  defaultCityAId: string;
  defaultCityBId: string;
  defaultGrossAnnualUSD: number;
  displayCurrency: string;
  fxRates: Record<string, number>;
  fxLive?: boolean;
  tier: LifestyleTier;
  household: HouseholdType;
  outsideCenter: boolean;
  onInspectCity: (city: CityData) => void;
}

export function OfferEvaluator({
  defaultCityAId,
  defaultCityBId,
  defaultGrossAnnualUSD,
  displayCurrency,
  fxRates,
  fxLive = false,
  tier,
  household,
  outsideCenter,
  onInspectCity,
}: OfferEvaluatorProps) {
  const loadInitial = (): SavedOffersState => {
    const validCityIds = new Set(CITIES.map((c) => c.id));
    const validCurrencies = new Set(CURRENCIES.map((c) => c.code));
    try {
      const raw = localStorage.getItem(OFFER_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<SavedOffersState>;
        return {
          cityAId: parsed.cityAId && validCityIds.has(parsed.cityAId) ? parsed.cityAId : defaultCityAId,
          cityBId: parsed.cityBId && validCityIds.has(parsed.cityBId) ? parsed.cityBId : defaultCityBId,
          offerAAmount: typeof parsed.offerAAmount === 'number' ? parsed.offerAAmount : Math.round(defaultGrossAnnualUSD),
          offerACurrency: parsed.offerACurrency && validCurrencies.has(parsed.offerACurrency) ? parsed.offerACurrency : 'USD',
          offerATaxOverride: typeof parsed.offerATaxOverride === 'string' ? parsed.offerATaxOverride : '',
          offerBAmount: typeof parsed.offerBAmount === 'number' ? parsed.offerBAmount : Math.round(defaultGrossAnnualUSD * 0.72),
          offerBCurrency: parsed.offerBCurrency && validCurrencies.has(parsed.offerBCurrency) ? parsed.offerBCurrency : 'EUR',
          offerBTaxOverride: typeof parsed.offerBTaxOverride === 'string' ? parsed.offerBTaxOverride : '',
        };
      }
    } catch {
      // Ignore storage access errors
    }
    return {
      cityAId: defaultCityAId,
      cityBId: defaultCityBId,
      offerAAmount: Math.round(defaultGrossAnnualUSD),
      offerACurrency: 'USD',
      offerATaxOverride: '',
      offerBAmount: Math.round(defaultGrossAnnualUSD * 0.72),
      offerBCurrency: 'EUR',
      offerBTaxOverride: '',
    };
  };

  const initial = loadInitial();
  const [cityAId, setCityAId] = useState(initial.cityAId);
  const [cityBId, setCityBId] = useState(initial.cityBId);
  const [offerAAmount, setOfferAAmount] = useState(initial.offerAAmount);
  const [offerACurrency, setOfferACurrency] = useState(initial.offerACurrency);
  const [offerATaxOverride, setOfferATaxOverride] = useState(initial.offerATaxOverride);
  const [offerBAmount, setOfferBAmount] = useState(initial.offerBAmount);
  const [offerBCurrency, setOfferBCurrency] = useState(initial.offerBCurrency);
  const [offerBTaxOverride, setOfferBTaxOverride] = useState(initial.offerBTaxOverride);
  const [copiedSummary, setCopiedSummary] = useState(false);

  useEffect(() => {
    try {
      const payload: SavedOffersState = {
        cityAId,
        cityBId,
        offerAAmount,
        offerACurrency,
        offerATaxOverride,
        offerBAmount,
        offerBCurrency,
        offerBTaxOverride,
      };
      localStorage.setItem(OFFER_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [
    cityAId,
    cityBId,
    offerAAmount,
    offerACurrency,
    offerATaxOverride,
    offerBAmount,
    offerBCurrency,
    offerBTaxOverride,
  ]);

  const sortedCities = [...CITIES].sort((a, b) => a.name.localeCompare(b.name));
  const cityA = getCityById(cityAId);
  const cityB = getCityById(cityBId);

  const parseTaxOverride = (raw: string): number | undefined => {
    const trimmed = raw.trim();
    if (!trimmed) return undefined;
    const num = Number(trimmed);
    if (Number.isNaN(num)) return undefined;
    return Math.min(65, Math.max(0, num)) / 100;
  };

  const grossAUSD = offerAAmount / (fxRates[offerACurrency] ?? 1);
  const grossBUSD = offerBAmount / (fxRates[offerBCurrency] ?? 1);

  const taxOverrideA = parseTaxOverride(offerATaxOverride);
  const taxOverrideB = parseTaxOverride(offerBTaxOverride);

  const finA = computeNetMonthlySavingsUSD(cityA, grossAUSD, tier, household, outsideCenter, taxOverrideA);
  const finB = computeNetMonthlySavingsUSD(cityB, grossBUSD, tier, household, outsideCenter, taxOverrideB);

  const annualSavingsAUSD = finA.monthlySavingsUSD * 12;
  const annualSavingsBUSD = finB.monthlySavingsUSD * 12;
  const diffAnnualUSD = annualSavingsBUSD - annualSavingsAUSD;
  const winner = diffAnnualUSD > 0 ? cityB : diffAnnualUSD < 0 ? cityA : null;

  const parseNumeric = (raw: string) => {
    const num = Number(raw.replace(/[^0-9]/g, ''));
    return Number.isNaN(num) ? 0 : Math.min(5_000_000, num);
  };

  const handleSwap = () => {
    setCityAId(cityBId);
    setCityBId(cityAId);
    setOfferAAmount(offerBAmount);
    setOfferBAmount(offerAAmount);
    setOfferACurrency(offerBCurrency);
    setOfferBCurrency(offerACurrency);
    setOfferATaxOverride(offerBTaxOverride);
    setOfferBTaxOverride(offerATaxOverride);
  };

  const handleCopySummary = async () => {
    const lines = [
      `WorldPulse Job Offer Comparison (${tier} · ${household})`,
      `Offer A: ${cityA.name} — ${offerACurrency} ${offerAAmount.toLocaleString('en-US')}/yr (${Math.round(finA.effectiveTaxRateUsed * 100)}% tax) → ${formatMoney(annualSavingsAUSD, displayCurrency, fxRates, { signed: true })}/yr saved (Rent: ${Math.round(finA.rentShareOfNetPct)}% of net)`,
      `Offer B: ${cityB.name} — ${offerBCurrency} ${offerBAmount.toLocaleString('en-US')}/yr (${Math.round(finB.effectiveTaxRateUsed * 100)}% tax) → ${formatMoney(annualSavingsBUSD, displayCurrency, fxRates, { signed: true })}/yr saved (Rent: ${Math.round(finB.rentShareOfNetPct)}% of net)`,
      winner
        ? `Verdict: ${winner.name} adds +${formatMoney(Math.abs(diffAnnualUSD), displayCurrency, fxRates)}/yr (+${formatMoney(Math.abs(diffAnnualUSD) * 5, displayCurrency, fxRates)} over 5 yrs)`
        : 'Verdict: Both offers save roughly the same per year.',
    ].join('\n');
    try {
      await navigator.clipboard.writeText(lines);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = lines;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedSummary(true);
    setTimeout(() => setCopiedSummary(false), 1800);
  };

  return (
    <section className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 overflow-hidden">
      {/* Header */}
      <div className="p-6 sm:p-8 bg-slate-50/70 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-slate-100">
              Job Offer Evaluator
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              Compare two compensation packages across currencies with optional custom tax rates,
              rent burden, and multi-year savings projections ({tier} · {household} ·{' '}
              {outsideCenter ? 'Outside Center' : 'City Center'} · {fxLive ? 'Live FX' : 'Reference FX'}).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopySummary}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
            >
              {copiedSummary ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedSummary ? 'Copied' : 'Copy Summary'}</span>
            </button>
            <button
              type="button"
              onClick={handleSwap}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span>Swap Offers</span>
            </button>
          </div>
        </div>

        {/* Side-by-side Inputs */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Offer A */}
          <div className="p-5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">Offer A</div>
            <div className="space-y-1.5">
              <label htmlFor="offer-a-city" className="block text-xs text-slate-500 dark:text-slate-400">
                City
              </label>
              <select
                id="offer-a-city"
                value={cityAId}
                onChange={(e) => setCityAId(e.target.value)}
                className="w-full h-10 px-3 text-sm font-medium bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-700"
              >
                {sortedCities.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}, {c.country}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-[1fr_104px] gap-3">
              <div className="space-y-1.5">
                <label htmlFor="offer-a-salary" className="block text-xs text-slate-500 dark:text-slate-400">
                  Gross Annual Salary
                </label>
                <input
                  id="offer-a-salary"
                  type="text"
                  inputMode="numeric"
                  value={offerAAmount.toLocaleString('en-US')}
                  onChange={(e) => setOfferAAmount(parseNumeric(e.target.value))}
                  className="w-full h-10 px-3 font-mono tabular-nums text-sm font-medium bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="offer-a-cur" className="block text-xs text-slate-500 dark:text-slate-400">
                  Currency
                </label>
                <select
                  id="offer-a-cur"
                  value={offerACurrency}
                  onChange={(e) => setOfferACurrency(e.target.value)}
                  className="w-full h-10 px-2.5 font-mono text-sm font-medium bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-700"
                >
                  {CURRENCIES.map((cur) => (
                    <option key={cur.code} value={cur.code}>
                      {cur.code}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex items-center justify-between gap-3 pt-1">
              <label htmlFor="offer-a-tax" className="text-xs text-slate-500 dark:text-slate-400">
                Custom Effective Tax % (optional)
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  id="offer-a-tax"
                  type="number"
                  min={0}
                  max={65}
                  step={1}
                  placeholder={`${Math.round(cityA.effectiveTaxRate * 100)}`}
                  value={offerATaxOverride}
                  onChange={(e) => setOfferATaxOverride(e.target.value)}
                  className="w-20 h-8 px-2.5 font-mono tabular-nums text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 text-right focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
                {offerATaxOverride !== '' && (
                  <button
                    type="button"
                    onClick={() => setOfferATaxOverride('')}
                    className="text-[11px] font-medium text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Offer B */}
          <div className="p-5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="text-xs font-semibold text-blue-800 dark:text-blue-400">Offer B</div>
            <div className="space-y-1.5">
              <label htmlFor="offer-b-city" className="block text-xs text-slate-500 dark:text-slate-400">
                City
              </label>
              <select
                id="offer-b-city"
                value={cityBId}
                onChange={(e) => setCityBId(e.target.value)}
                className="w-full h-10 px-3 text-sm font-medium bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-700"
              >
                {sortedCities.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}, {c.country}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-[1fr_104px] gap-3">
              <div className="space-y-1.5">
                <label htmlFor="offer-b-salary" className="block text-xs text-slate-500 dark:text-slate-400">
                  Gross Annual Salary
                </label>
                <input
                  id="offer-b-salary"
                  type="text"
                  inputMode="numeric"
                  value={offerBAmount.toLocaleString('en-US')}
                  onChange={(e) => setOfferBAmount(parseNumeric(e.target.value))}
                  className="w-full h-10 px-3 font-mono tabular-nums text-sm font-medium bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="offer-b-cur" className="block text-xs text-slate-500 dark:text-slate-400">
                  Currency
                </label>
                <select
                  id="offer-b-cur"
                  value={offerBCurrency}
                  onChange={(e) => setOfferBCurrency(e.target.value)}
                  className="w-full h-10 px-2.5 font-mono text-sm font-medium bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-700"
                >
                  {CURRENCIES.map((cur) => (
                    <option key={cur.code} value={cur.code}>
                      {cur.code}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex items-center justify-between gap-3 pt-1">
              <label htmlFor="offer-b-tax" className="text-xs text-slate-500 dark:text-slate-400">
                Custom Effective Tax % (optional)
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  id="offer-b-tax"
                  type="number"
                  min={0}
                  max={65}
                  step={1}
                  placeholder={`${Math.round(cityB.effectiveTaxRate * 100)}`}
                  value={offerBTaxOverride}
                  onChange={(e) => setOfferBTaxOverride(e.target.value)}
                  className="w-20 h-8 px-2.5 font-mono tabular-nums text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 text-right focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
                {offerBTaxOverride !== '' && (
                  <button
                    type="button"
                    onClick={() => setOfferBTaxOverride('')}
                    className="text-[11px] font-medium text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Verdict Strip */}
      <div className="p-6 sm:p-8 border-b border-slate-200 dark:border-slate-800 space-y-2">
        <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Net Wealth Accumulation Verdict ({displayCurrency})
        </div>
        {winner ? (
          <p className="font-serif text-2xl sm:text-3xl font-medium text-slate-900 dark:text-slate-100 leading-snug">
            The <span className="text-blue-800 dark:text-blue-400">{winner.name}</span> offer leaves
            you with roughly{' '}
            <span className="font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-400 text-[0.92em]">
              +{formatMoney(Math.abs(diffAnnualUSD), displayCurrency, fxRates)}
            </span>{' '}
            more saved per year (+{formatMoney(Math.abs(diffAnnualUSD) * 5, displayCurrency, fxRates)}{' '}
            over 5 years).
          </p>
        ) : (
          <p className="font-serif text-2xl sm:text-3xl font-medium text-slate-900 dark:text-slate-100">
            Both offers yield roughly equal annual savings after local taxes and living costs.
          </p>
        )}
      </div>

      {/* Breakdown Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[600px]">
          <thead>
            <tr className="bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-600 dark:text-slate-400">
              <th className="py-3.5 px-6">Metric</th>
              <th className="py-3.5 px-6 text-right">
                <button
                  type="button"
                  onClick={() => onInspectCity(cityA)}
                  className="hover:text-blue-800 dark:hover:text-blue-400 cursor-pointer font-semibold text-slate-900 dark:text-slate-100"
                >
                  Offer A · {cityA.name}
                </button>
              </th>
              <th className="py-3.5 px-6 text-right">
                <button
                  type="button"
                  onClick={() => onInspectCity(cityB)}
                  className="hover:text-blue-800 dark:hover:text-blue-400 cursor-pointer font-semibold text-blue-800 dark:text-blue-400"
                >
                  Offer B · {cityB.name}
                </button>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
            {[
              {
                label: `Gross Annual Pay (${displayCurrency} eq.)`,
                a: formatMoney(grossAUSD, displayCurrency, fxRates),
                b: formatMoney(grossBUSD, displayCurrency, fxRates),
              },
              {
                label: 'Effective Tax Rate Used',
                a: `${Math.round(finA.effectiveTaxRateUsed * 100)}%${taxOverrideA !== undefined ? ' (custom)' : ''}`,
                b: `${Math.round(finB.effectiveTaxRateUsed * 100)}%${taxOverrideB !== undefined ? ' (custom)' : ''}`,
              },
              {
                label: 'Monthly Net Take-Home',
                a: formatMoney(finA.netMonthlyIncomeUSD, displayCurrency, fxRates),
                b: formatMoney(finB.netMonthlyIncomeUSD, displayCurrency, fxRates),
              },
              {
                label: 'Estimated Monthly Living Basket',
                a: formatMoney(finA.monthlyCostUSD, displayCurrency, fxRates),
                b: formatMoney(finB.monthlyCostUSD, displayCurrency, fxRates),
              },
              {
                label: 'Rent Burden (% of Take-Home)',
                a: `${Math.round(finA.rentShareOfNetPct)}% (${formatMoney(finA.rentUSD, displayCurrency, fxRates)})`,
                b: `${Math.round(finB.rentShareOfNetPct)}% (${formatMoney(finB.rentUSD, displayCurrency, fxRates)})`,
              },
              {
                label: 'Monthly Net Savings',
                a: formatMoney(finA.monthlySavingsUSD, displayCurrency, fxRates, { signed: true }),
                b: formatMoney(finB.monthlySavingsUSD, displayCurrency, fxRates, { signed: true }),
                bold: true,
              },
              {
                label: 'Annual Net Wealth Added',
                a: formatMoney(annualSavingsAUSD, displayCurrency, fxRates, { signed: true }),
                b: formatMoney(annualSavingsBUSD, displayCurrency, fxRates, { signed: true }),
                bold: true,
              },
              {
                label: '3-Year / 5-Year Savings Projection',
                a: `${formatMoney(annualSavingsAUSD * 3, displayCurrency, fxRates, { compact: true, signed: true })} / ${formatMoney(annualSavingsAUSD * 5, displayCurrency, fxRates, { compact: true, signed: true })}`,
                b: `${formatMoney(annualSavingsBUSD * 3, displayCurrency, fxRates, { compact: true, signed: true })} / ${formatMoney(annualSavingsBUSD * 5, displayCurrency, fxRates, { compact: true, signed: true })}`,
              },
              {
                label: 'Savings Rate (% of Take-Home)',
                a: `${Math.round(finA.savingsRatePct)}%`,
                b: `${Math.round(finB.savingsRatePct)}%`,
              },
            ].map((row) => (
              <tr key={row.label} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                <td className="py-3.5 px-6 text-slate-700 dark:text-slate-300">{row.label}</td>
                <td
                  className={`py-3.5 px-6 text-right font-mono tabular-nums ${
                    row.bold
                      ? 'font-semibold text-slate-900 dark:text-slate-100'
                      : 'text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {row.a}
                </td>
                <td
                  className={`py-3.5 px-6 text-right font-mono tabular-nums ${
                    row.bold
                      ? 'font-semibold text-blue-800 dark:text-blue-400'
                      : 'text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {row.b}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
