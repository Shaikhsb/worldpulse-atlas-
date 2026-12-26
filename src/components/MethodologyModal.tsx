import { useEffect } from 'react';
import { X } from 'lucide-react';
import { CITIES, REGIONS } from '../data/cities';
import { CURRENCIES } from '../utils/economics';

interface MethodologyModalProps {
  open: boolean;
  fxLive: boolean;
  onClose: () => void;
}

export function MethodologyModal({ open, fxLive, onClose }: MethodologyModalProps) {
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (open) window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const regionCounts = REGIONS.map((region) => ({
    region,
    count: CITIES.filter((c) => c.region === region).length,
  }));

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 dark:bg-black/65 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Data sources and methodology"
    >
      <div
        className="w-full max-w-xl max-h-[85vh] overflow-y-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 sm:p-6 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-4">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-slate-900 dark:text-slate-100">
              Data Sources &amp; Methodology
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Dataset snapshot updated December 2026 · {CITIES.length} cities · {CURRENCIES.length} currencies
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close methodology dialog"
            className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-6 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          <section className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Regional Coverage ({CITIES.length} Global Hubs)
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
              {regionCounts.map((item) => (
                <div
                  key={item.region}
                  className="px-3 py-2 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 flex items-center justify-between gap-2"
                >
                  <span className="text-slate-700 dark:text-slate-300 truncate">{item.region}</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                    {item.count}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Live Data Feeds
            </h3>
            <ul className="space-y-1.5 text-xs">
              <li>
                <strong className="text-slate-900 dark:text-slate-100">Exchange Rates:</strong>{' '}
                Live mid-market rates from ExchangeRate-API ({fxLive ? 'active live feed' : 'using curated offline reference rates'}).
              </li>
              <li>
                <strong className="text-slate-900 dark:text-slate-100">Current Weather:</strong>{' '}
                Real-time conditions fetched via Open-Meteo when inspecting any city dossier, cached locally for offline viewing.
              </li>
              <li>
                <strong className="text-slate-900 dark:text-slate-100">Daylight &amp; Timezones:</strong>{' '}
                Computed directly from browser IANA timezone rules and astronomical solar declination.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Cost &amp; Tax Modeling Disclaimer
            </h3>
            <p className="text-xs">
              Living cost baselines (indexed to New York City = 100) represent curated mid-range urban
              baskets for rent, groceries, dining, transit, utilities/fiber, healthcare, and optional
              childcare. Tax rates reflect approximate effective rates for mid-to-high salaried
              earners; real take-home pay varies by deductions, filing status, treaty exemptions, and
              visa rules. Use the custom tax override in the Offer Evaluator to test exact package
              numbers.
            </p>
          </section>

          <section className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
            <p>
              All saved comparisons, favorites, quiz streaks, offer drafts, theme, and unit
              preferences stay privately inside your browser&apos;s local storage.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
