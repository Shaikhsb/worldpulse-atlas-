import { useEffect, useMemo, useState } from 'react';
import { X, Copy, Check, FileDown, ImageDown } from 'lucide-react';
import { CityData } from '../data/cities';
import { ActiveView } from './Header';
import {
  HouseholdType,
  LifestyleTier,
  computeMonthlyBasketUSD,
  computeNetMonthlySavingsUSD,
  formatMoney,
} from '../utils/economics';
import { renderComparisonCardDataUrl } from '../utils/shareCard';

interface ShareModalProps {
  open: boolean;
  onClose: () => void;
  activeView: ActiveView;
  baseCity: CityData;
  targetCity: CityData;
  grossAnnualIncomeUSD: number;
  currency: string;
  fxRates: Record<string, number>;
  tier: LifestyleTier;
  household: HouseholdType;
  outsideCenter: boolean;
}

export function ShareModal({
  open,
  onClose,
  activeView,
  baseCity,
  targetCity,
  grossAnnualIncomeUSD,
  currency,
  fxRates,
  tier,
  household,
  outsideCenter,
}: ShareModalProps) {
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedText, setCopiedText] = useState(false);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  const cardDataUrl = useMemo(() => {
    if (!open) return null;
    return renderComparisonCardDataUrl({
      baseCity,
      targetCity,
      grossAnnualIncomeUSD,
      currency,
      fxRates,
      tier,
      household,
      outsideCenter,
    });
  }, [open, baseCity, targetCity, grossAnnualIncomeUSD, currency, fxRates, tier, household, outsideCenter]);

  if (!open) return null;

  const baseBasket = computeMonthlyBasketUSD(baseCity, tier, household, outsideCenter);
  const targetBasket = computeMonthlyBasketUSD(targetCity, tier, household, outsideCenter);
  const baseFin = computeNetMonthlySavingsUSD(baseCity, grossAnnualIncomeUSD, tier, household, outsideCenter);
  const targetFin = computeNetMonthlySavingsUSD(targetCity, grossAnnualIncomeUSD, tier, household, outsideCenter);
  const pctDiff = Math.round(((targetBasket.total - baseBasket.total) / baseBasket.total) * 100);

  const shareUrl = `${window.location.origin}${window.location.pathname}?view=${activeView}&from=${baseCity.id}&to=${targetCity.id}&income=${Math.round(grossAnnualIncomeUSD)}&cur=${currency}&tier=${tier}&hh=${household}&outside=${outsideCenter ? '1' : '0'}`;

  const summaryText = [
    `WorldPulse Atlas Comparison: ${baseCity.name} vs ${targetCity.name}`,
    `Profile: ${tier} · ${household} · Gross Income ${formatMoney(grossAnnualIncomeUSD, currency, fxRates)}/yr`,
    `Monthly Living Cost: ${formatMoney(baseBasket.total, currency, fxRates)} (${baseCity.name}) vs ${formatMoney(targetBasket.total, currency, fxRates)} (${targetCity.name}) [${pctDiff > 0 ? '+' : ''}${pctDiff}%]`,
    `Est. Monthly Savings: ${formatMoney(baseFin.monthlySavingsUSD, currency, fxRates, { signed: true })} vs ${formatMoney(targetFin.monthlySavingsUSD, currency, fxRates, { signed: true })}`,
    shareUrl,
  ].join('\n');

  const copyString = async (text: string, which: 'url' | 'text') => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    if (which === 'url') {
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 1800);
    } else {
      setCopiedText(true);
      setTimeout(() => setCopiedText(false), 1800);
    }
  };

  const handleDownloadCard = () => {
    if (!cardDataUrl) return;
    const link = document.createElement('a');
    link.href = cardDataUrl;
    link.download = `worldpulse-${baseCity.id}-vs-${targetCity.id}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 dark:bg-black/65 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Share comparison report"
    >
      <div
        className="w-full max-w-xl max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 sm:p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-serif text-xl font-semibold text-slate-900 dark:text-slate-100">
              Share Comparison Report
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {baseCity.name} vs {targetCity.name} · Download image card, PDF, or copy link
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share dialog"
            className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          {/* Visual PNG Result Card Preview */}
          {cardDataUrl && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Shareable Image Card (1200×630)
                </span>
                <button
                  type="button"
                  onClick={handleDownloadCard}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-800 hover:bg-blue-900 dark:bg-blue-600 dark:hover:bg-blue-500 rounded-md cursor-pointer"
                >
                  <ImageDown className="w-3.5 h-3.5" />
                  <span>Download PNG Card</span>
                </button>
              </div>
              <div className="rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-950">
                <img
                  src={cardDataUrl}
                  alt={`Shareable comparison card for ${baseCity.name} vs ${targetCity.name}`}
                  className="w-full h-auto block"
                />
              </div>
            </div>
          )}

          <div className="space-y-2">
            <label htmlFor="share-url-input" className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Direct Comparison Link
            </label>
            <div className="flex items-center gap-2">
              <input
                id="share-url-input"
                type="text"
                readOnly
                value={shareUrl}
                className="flex-1 h-10 px-3 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-md text-slate-700 dark:text-slate-300"
              />
              <button
                type="button"
                onClick={() => copyString(shareUrl, 'url')}
                className="h-10 px-4 inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-slate-900 dark:bg-blue-600 hover:bg-blue-800 dark:hover:bg-blue-500 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copiedUrl ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedUrl ? 'Copied' : 'Copy Link'}</span>
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label htmlFor="share-summary-text" className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Plain-Text Summary
              </label>
              <button
                type="button"
                onClick={() => copyString(summaryText, 'text')}
                className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:text-blue-900 dark:hover:text-blue-300 cursor-pointer"
              >
                {copiedText ? 'Copied summary' : 'Copy summary'}
              </button>
            </div>
            <textarea
              id="share-summary-text"
              readOnly
              rows={4}
              value={summaryText}
              className="w-full p-3 text-xs font-mono leading-relaxed bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-md text-slate-700 dark:text-slate-300 resize-none"
            />
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Formatted A4 executive brief with tax, climate &amp; visa notes.
            </span>
            <button
              type="button"
              onClick={() => {
                onClose();
                setTimeout(() => window.print(), 120);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>Print / PDF Report</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
