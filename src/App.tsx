import { lazy, Suspense, useEffect, useState } from 'react';
import { CITIES, CityData, getCityById } from './data/cities';
import {
  CURRENCIES,
  DEFAULT_FX_RATES,
  HouseholdType,
  LifestyleTier,
  TempUnit,
} from './utils/economics';
import { ActiveView, Header } from './components/Header';
import { CompareView, SavedComparison } from './components/CompareView';
import { CityDossierDrawer } from './components/CityDossierDrawer';
import { ShareModal } from './components/ShareModal';
import { MethodologyModal } from './components/MethodologyModal';
import { PrintReport } from './components/PrintReport';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';

// Lazy-load secondary views so World Map JSON & D3 stay out of the initial load bundle
const WorldMapView = lazy(() =>
  import('./components/WorldMapView').then((m) => ({ default: m.WorldMapView })),
);
const RunwayView = lazy(() =>
  import('./components/RunwayView').then((m) => ({ default: m.RunwayView })),
);
const DailyQuizView = lazy(() =>
  import('./components/DailyQuizView').then((m) => ({ default: m.DailyQuizView })),
);
const RankingsView = lazy(() =>
  import('./components/RankingsView').then((m) => ({ default: m.RankingsView })),
);

const STORAGE_KEY = 'worldpulse_saved_comparisons_v1';
const FAVORITES_STORAGE_KEY = 'worldpulse_favorite_cities_v1';
const THEME_STORAGE_KEY = 'worldpulse_theme_v1';
const TEMP_UNIT_STORAGE_KEY = 'worldpulse_temp_unit_v1';

const VALID_VIEWS = new Set<ActiveView>(['compare', 'map', 'runway', 'quiz', 'rankings']);

function readInitialParams() {
  const params = new URLSearchParams(window.location.search);
  const viewParam = params.get('view') as ActiveView | null;
  const fromParam = params.get('from');
  const toParam = params.get('to');
  const incomeParam = Number(params.get('income'));
  const curParam = params.get('cur');
  const tierParam = params.get('tier');
  const hhParam = params.get('hh');
  const outsideParam = params.get('outside');
  const matrixParam = params.get('matrix');

  const validCityIds = new Set(CITIES.map((c) => c.id));
  const validCurrencies = new Set(CURRENCIES.map((c) => c.code));

  const parsedMatrix = matrixParam
    ? matrixParam
        .split(',')
        .map((id) => id.trim())
        .filter((id) => validCityIds.has(id))
        .slice(0, 4)
    : [];

  return {
    activeView: viewParam && VALID_VIEWS.has(viewParam) ? viewParam : 'compare',
    fromId: fromParam && validCityIds.has(fromParam) ? fromParam : 'new-york',
    toId: toParam && validCityIds.has(toParam) ? toParam : 'lisbon',
    incomeUSD:
      !Number.isNaN(incomeParam) && incomeParam >= 1000 && incomeParam <= 2_000_000
        ? incomeParam
        : 120000,
    currency: curParam && validCurrencies.has(curParam) ? curParam : 'USD',
    tier:
      tierParam === 'lean' || tierParam === 'standard' || tierParam === 'comfortable'
        ? (tierParam as LifestyleTier)
        : 'standard',
    household:
      hhParam === 'solo' || hhParam === 'couple' || hhParam === 'family'
        ? (hhParam as HouseholdType)
        : 'solo',
    outsideCenter: outsideParam === '1' || outsideParam === 'true',
    matrixCityIds:
      parsedMatrix.length >= 2 ? parsedMatrix : ['new-york', 'london', 'dubai', 'tokyo'],
  };
}

function ViewFallback() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-6 animate-pulse">
      <div className="h-4 w-40 rounded bg-slate-200 dark:bg-slate-800" />
      <div className="h-10 w-2/3 max-w-xl rounded bg-slate-200 dark:bg-slate-800" />
      <div className="h-64 w-full rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800" />
    </div>
  );
}

export default function App() {
  const initial = readInitialParams();

  const [activeView, setActiveView] = useState<ActiveView>(initial.activeView);
  const [baseCityId, setBaseCityId] = useState(initial.fromId);
  const [targetCityId, setTargetCityId] = useState(initial.toId);
  const [grossAnnualIncomeUSD, setGrossAnnualIncomeUSD] = useState(initial.incomeUSD);
  const [currency, setCurrency] = useState(initial.currency);
  const [tier, setTier] = useState<LifestyleTier>(initial.tier);
  const [household, setHousehold] = useState<HouseholdType>(initial.household);
  const [outsideCenter, setOutsideCenter] = useState(initial.outsideCenter);

  const [fxRates, setFxRates] = useState<Record<string, number>>(DEFAULT_FX_RATES);
  const [fxLive, setFxLive] = useState(false);

  const [inspectedCity, setInspectedCity] = useState<CityData | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [methodologyOpen, setMethodologyOpen] = useState(false);
  const [matrixCityIds, setMatrixCityIds] = useState<string[]>(initial.matrixCityIds);

  const [savedComparisons, setSavedComparisons] = useState<SavedComparison[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw) as SavedComparison[];
    } catch {
      // Ignore storage access errors
    }
    return [];
  });

  const [favoriteCityIds, setFavoriteCityIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(FAVORITES_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as string[];
        if (Array.isArray(parsed)) {
          const valid = new Set(CITIES.map((c) => c.id));
          return parsed.filter((id) => typeof id === 'string' && valid.has(id));
        }
      }
    } catch {
      // Ignore storage access errors
    }
    return [];
  });

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof document !== 'undefined' && document.documentElement.classList.contains('dark')) {
      return 'dark';
    }
    try {
      const stored = localStorage.getItem(THEME_STORAGE_KEY);
      if (stored === 'dark' || stored === 'light') return stored;
    } catch {
      // Ignore storage access errors
    }
    return 'light';
  });

  const [tempUnit, setTempUnit] = useState<TempUnit>(() => {
    try {
      const stored = localStorage.getItem(TEMP_UNIT_STORAGE_KEY);
      if (stored === 'F' || stored === 'C') return stored;
    } catch {
      // Ignore storage access errors
    }
    return 'C';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', theme === 'dark' ? '#020617' : '#0f172a');
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage quota errors
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(TEMP_UNIT_STORAGE_KEY, tempUnit);
    } catch {
      // Ignore storage quota errors
    }
  }, [tempUnit]);

  // Persist bookmarks to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(savedComparisons));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedComparisons]);

  // Persist favorite cities watchlist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favoriteCityIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [favoriteCityIds]);

  // Optional non-blocking fetch of live FX rates with seamless fallback to defaults
  useEffect(() => {
    const controller = new AbortController();
    fetch('https://open.er-api.com/v6/latest/USD', { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && data.result === 'success' && data.rates) {
          const nextRates: Record<string, number> = { ...DEFAULT_FX_RATES };
          CURRENCIES.forEach((cur) => {
            const val = Number(data.rates[cur.code]);
            if (val > 0) nextRates[cur.code] = val;
          });
          setFxRates(nextRates);
          setFxLive(true);
        }
      })
      .catch(() => {
        // Silent fallback to curated reference rates
      });
    return () => controller.abort();
  }, []);

  // Full URL query synchronization for exact deep-linking & sharing
  useEffect(() => {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('view', activeView);
      url.searchParams.set('from', baseCityId);
      url.searchParams.set('to', targetCityId);
      url.searchParams.set('income', String(Math.round(grossAnnualIncomeUSD)));
      url.searchParams.set('cur', currency);
      url.searchParams.set('tier', tier);
      url.searchParams.set('hh', household);
      url.searchParams.set('outside', outsideCenter ? '1' : '0');
      url.searchParams.set('matrix', matrixCityIds.join(','));
      window.history.replaceState({}, '', url.toString());
    } catch {
      // Ignore sandboxed history restrictions
    }
  }, [
    activeView,
    baseCityId,
    targetCityId,
    grossAnnualIncomeUSD,
    currency,
    tier,
    household,
    outsideCenter,
    matrixCityIds,
  ]);

  const baseCity = getCityById(baseCityId);
  const targetCity = getCityById(targetCityId);

  // Dynamic SEO title & description matching active route / city corridor
  useEffect(() => {
    const titleMap: Record<ActiveView, string> = {
      compare: `${baseCity.name} vs ${targetCity.name} Cost of Living – WorldPulse Atlas`,
      map: 'World Pulse Live Daylight & Cost Map – WorldPulse Atlas',
      runway: 'Relocation Runway & Purchasing Power – WorldPulse Atlas',
      quiz: 'Guess the Cost Daily Global Quiz – WorldPulse Atlas',
      rankings: 'Global Cost of Living Rankings – WorldPulse Atlas',
    };
    const descMap: Record<ActiveView, string> = {
      compare: `Compare rent, groceries, taxes, broadband, and salary purchasing power between ${baseCity.name} and ${targetCity.name}.`,
      map: `Explore global living costs, broadband speeds, safety scores, and live day/night timezones across ${CITIES.length} cities.`,
      runway: `Calculate how many months your savings last across ${CITIES.length} cities including flights, deposits, and visa tracks.`,
      quiz: 'Test your knowledge of real global rents, salaries, groceries, and broadband speeds in the daily 5-round quiz.',
      rankings: `Sort, search, and export cost-of-living, wage, tax, and safety rankings for ${CITIES.length} major world cities.`,
    };
    document.title = titleMap[activeView];
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute('content', descMap[activeView]);
  }, [activeView, baseCity.name, targetCity.name]);

  const handleSwapCities = () => {
    setBaseCityId(targetCityId);
    setTargetCityId(baseCityId);
  };

  const handleToggleSave = () => {
    const id = `${baseCityId}-${targetCityId}-${tier}-${household}`;
    setSavedComparisons((prev) => {
      if (prev.some((s) => s.id === id)) {
        return prev.filter((s) => s.id !== id);
      }
      return [
        {
          id,
          fromId: baseCityId,
          toId: targetCityId,
          grossAnnualIncomeUSD: Math.round(grossAnnualIncomeUSD),
          tier,
          household,
        },
        ...prev,
      ].slice(0, 8);
    });
  };

  const handleLoadSaved = (item: SavedComparison) => {
    setBaseCityId(item.fromId);
    setTargetCityId(item.toId);
    setGrossAnnualIncomeUSD(item.grossAnnualIncomeUSD);
    setTier(item.tier);
    setHousehold(item.household);
    setActiveView('compare');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRemoveSaved = (id: string) => {
    setSavedComparisons((prev) => prev.filter((s) => s.id !== id));
  };

  const handleToggleFavoriteCity = (id: string) => {
    setFavoriteCityIds((prev) =>
      prev.includes(id) ? prev.filter((cid) => cid !== id) : [id, ...prev],
    );
  };

  const handleToggleMatrixCity = (id: string) => {
    setMatrixCityIds((prev) => {
      if (prev.includes(id)) {
        if (prev.length <= 2) return prev;
        return prev.filter((cid) => cid !== id);
      }
      if (prev.length >= 4) {
        return [...prev.slice(1), id];
      }
      return [...prev, id];
    });
  };

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleToggleTempUnit = () => {
    setTempUnit((prev) => (prev === 'C' ? 'F' : 'C'));
  };

  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      <div className="no-print min-h-screen flex flex-col">
        <Header
          activeView={activeView}
          onSelectView={setActiveView}
          onOpenShare={() => setShareOpen(true)}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          tempUnit={tempUnit}
          onToggleTempUnit={handleToggleTempUnit}
        />

        <main className="flex-1">
          {activeView === 'compare' && (
            <CompareView
              baseCity={baseCity}
              targetCity={targetCity}
              grossAnnualIncomeUSD={grossAnnualIncomeUSD}
              currency={currency}
              fxRates={fxRates}
              fxLive={fxLive}
              tier={tier}
              household={household}
              outsideCenter={outsideCenter}
              savedComparisons={savedComparisons}
              onChangeBaseCity={setBaseCityId}
              onChangeTargetCity={setTargetCityId}
              onSwapCities={handleSwapCities}
              onChangeIncomeUSD={setGrossAnnualIncomeUSD}
              onChangeCurrency={setCurrency}
              onChangeTier={setTier}
              onChangeHousehold={setHousehold}
              onChangeOutsideCenter={setOutsideCenter}
              onToggleSave={handleToggleSave}
              onLoadSaved={handleLoadSaved}
              onRemoveSaved={handleRemoveSaved}
              onInspectCity={setInspectedCity}
              onOpenMap={() => {
                setActiveView('map');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              matrixCityIds={matrixCityIds}
              onChangeMatrixCityIds={setMatrixCityIds}
              onPrintPdf={() => window.print()}
            />
          )}

          <Suspense fallback={<ViewFallback />}>
            {activeView === 'map' && (
              <WorldMapView
                grossAnnualIncomeUSD={grossAnnualIncomeUSD}
                currency={currency}
                fxRates={fxRates}
                tier={tier}
                household={household}
                outsideCenter={outsideCenter}
                onInspectCity={setInspectedCity}
              />
            )}

            {activeView === 'runway' && (
              <RunwayView
                grossAnnualIncomeUSD={grossAnnualIncomeUSD}
                currency={currency}
                fxRates={fxRates}
                tier={tier}
                household={household}
                outsideCenter={outsideCenter}
                onChangeIncomeUSD={setGrossAnnualIncomeUSD}
                onInspectCity={setInspectedCity}
              />
            )}

            {activeView === 'quiz' && <DailyQuizView />}

            {activeView === 'rankings' && (
              <RankingsView
                currency={currency}
                fxRates={fxRates}
                tier={tier}
                household={household}
                outsideCenter={outsideCenter}
                tempUnit={tempUnit}
                favoriteCityIds={favoriteCityIds}
                onToggleFavoriteCity={handleToggleFavoriteCity}
                onInspectCity={setInspectedCity}
                onCompareCity={(id) => {
                  setTargetCityId(id);
                  setActiveView('compare');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            )}
          </Suspense>
        </main>

        {/* Clean Editorial Footer */}
        <footer className="border-t border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/60 mt-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div className="space-y-1.5">
              <div className="font-serif text-lg font-semibold text-slate-900 dark:text-slate-100">
                WorldPulse Atlas
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md leading-relaxed">
                Global cost-of-living benchmarks, effective tax estimates, and real-time solar
                timezones across {CITIES.length} metropolitan centers. Values serve as comparative planning guides.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-slate-600 dark:text-slate-400">
              <button
                type="button"
                onClick={() => {
                  setActiveView('compare');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
              >
                Compare
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveView('map');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
              >
                World Map
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveView('runway');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
              >
                Runway
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveView('quiz');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
              >
                Daily Quiz
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveView('rankings');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
              >
                Rankings
              </button>
              <button
                type="button"
                onClick={() => setMethodologyOpen(true)}
                className="hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
              >
                Data Sources
              </button>
              <PWAInstallButton compact />
              <span className="text-slate-400 dark:text-slate-500">© {new Date().getFullYear()} WorldPulse Atlas</span>
            </div>
          </div>
        </footer>
      </div>

      {/* Branded Print-Only Executive PDF Report */}
      <PrintReport
        baseCity={baseCity}
        targetCity={targetCity}
        grossAnnualIncomeUSD={grossAnnualIncomeUSD}
        currency={currency}
        fxRates={fxRates}
        tier={tier}
        household={household}
        outsideCenter={outsideCenter}
      />

      <CityDossierDrawer
        city={inspectedCity}
        currency={currency}
        fxRates={fxRates}
        tempUnit={tempUnit}
        isFavorite={inspectedCity ? favoriteCityIds.includes(inspectedCity.id) : false}
        inMatrix={inspectedCity ? matrixCityIds.includes(inspectedCity.id) : false}
        onToggleFavorite={handleToggleFavoriteCity}
        onToggleMatrix={handleToggleMatrixCity}
        onClose={() => setInspectedCity(null)}
        onSetAsBase={(id) => {
          setBaseCityId(id);
          setActiveView('compare');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onSetAsTarget={(id) => {
          setTargetCityId(id);
          setActiveView('compare');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      <ShareModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        activeView={activeView}
        baseCity={baseCity}
        targetCity={targetCity}
        grossAnnualIncomeUSD={grossAnnualIncomeUSD}
        currency={currency}
        fxRates={fxRates}
        tier={tier}
        household={household}
        outsideCenter={outsideCenter}
      />

      <MethodologyModal
        open={methodologyOpen}
        fxLive={fxLive}
        onClose={() => setMethodologyOpen(false)}
      />

      <OfflineIndicator />
    </div>
  );
}
