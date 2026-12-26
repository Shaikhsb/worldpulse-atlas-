import { useMemo, useState } from 'react';
import { ArrowUpDown, Bookmark, Download, Search } from 'lucide-react';
import { CITIES, CityData, REGIONS, Region } from '../data/cities';
import { getCityVisaProfile } from '../data/enrichment';
import { CityMatcherView } from './CityMatcherView';
import {
  HouseholdType,
  LifestyleTier,
  TempUnit,
  computeMonthlyBasketUSD,
  exportCitiesToCSV,
  formatMoney,
  getCostIndexNYC100,
  getLocalPurchasingPowerRatio,
  getLocalTimeFormatted,
} from '../utils/economics';

type SortKey =
  | 'name'
  | 'costIndex'
  | 'rent'
  | 'basket'
  | 'salary'
  | 'tax'
  | 'ppr'
  | 'broadband'
  | 'safety';

type TrackFilter = 'all' | 'favorites' | 'nomad' | 'low-tax' | 'fast-fiber';

interface RankingsViewProps {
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

export function RankingsView({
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
}: RankingsViewProps) {
  const [subTab, setSubTab] = useState<'table' | 'matcher'>('table');
  const [query, setQuery] = useState('');
  const [regionFilter, setRegionFilter] = useState<Region | 'All'>('All');
  const [trackFilter, setTrackFilter] = useState<TrackFilter>('all');
  const [sortKey, setSortKey] = useState<SortKey>('costIndex');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const favSet = useMemo(() => new Set(favoriteCityIds), [favoriteCityIds]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'name' ? 'asc' : 'desc');
    }
  };

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const mapped = CITIES.map((city) => ({
      city,
      visa: getCityVisaProfile(city),
      costIndex: getCostIndexNYC100(city),
      rent: city.costs.rentCenter1BR,
      basket: computeMonthlyBasketUSD(city, 'standard', 'solo').total,
      salary: city.avgNetSalaryUSD,
      tax: city.effectiveTaxRate,
      ppr: getLocalPurchasingPowerRatio(city),
      broadband: city.broadbandMbps,
      safety: city.safetyIndex,
    })).filter(({ city, visa }) => {
      if (regionFilter !== 'All' && city.region !== regionFilter) return false;
      if (trackFilter === 'favorites' && !favSet.has(city.id)) return false;
      if (trackFilter === 'nomad' && !visa.remoteFriendly) return false;
      if (trackFilter === 'low-tax' && city.effectiveTaxRate > 0.15) return false;
      if (trackFilter === 'fast-fiber' && city.broadbandMbps < 150) return false;
      if (!q) return true;
      return (
        city.name.toLowerCase().includes(q) ||
        city.country.toLowerCase().includes(q) ||
        city.region.toLowerCase().includes(q) ||
        visa.pathway.toLowerCase().includes(q)
      );
    });

    mapped.sort((a, b) => {
      const mult = sortDir === 'asc' ? 1 : -1;
      if (sortKey === 'name') {
        return a.city.name.localeCompare(b.city.name) * mult;
      }
      return (a[sortKey] - b[sortKey]) * mult;
    });

    return mapped;
  }, [query, regionFilter, trackFilter, sortKey, sortDir, favSet]);

  const columns: { key: SortKey; label: string; align: 'left' | 'right' }[] = [
    { key: 'name', label: 'City', align: 'left' },
    { key: 'costIndex', label: 'Cost Index', align: 'right' },
    { key: 'rent', label: '1BR Center', align: 'right' },
    { key: 'basket', label: 'Solo Monthly', align: 'right' },
    { key: 'salary', label: 'Avg Net Pay', align: 'right' },
    { key: 'tax', label: 'Est. Tax', align: 'right' },
    { key: 'ppr', label: 'Power Ratio', align: 'right' },
    { key: 'broadband', label: 'Fiber Mbps', align: 'right' },
    { key: 'safety', label: 'Safety', align: 'right' },
  ];

  const trackOptions: { id: TrackFilter; label: string }[] = [
    { id: 'all', label: 'All Cities' },
    { id: 'favorites', label: `Favorites (${favoriteCityIds.length})` },
    { id: 'nomad', label: 'Nomad Visa' },
    { id: 'low-tax', label: 'Low Tax (≤15%)' },
    { id: 'fast-fiber', label: 'Fiber 150+ Mbps' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14 space-y-8">
      <section className="flex flex-wrap items-end justify-between gap-6">
        <div className="space-y-3 max-w-2xl">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Institutional Dataset · Baseline NYC = 100
          </div>
          <h1 className="font-serif text-3xl sm:text-5xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Global City Rankings
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
            Browse all {CITIES.length} cities in the rankings table or use the interactive matcher to
            discover hubs tailored to your budget and climate.
          </p>
          <div
            className="inline-flex items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-lg"
            role="group"
            aria-label="Rankings view mode"
          >
            <button
              type="button"
              onClick={() => setSubTab('table')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subTab === 'table'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Rankings Table
            </button>
            <button
              type="button"
              onClick={() => setSubTab('matcher')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subTab === 'matcher'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Find My City
            </button>
          </div>
        </div>

        {subTab === 'table' && (
          <button
            type="button"
            onClick={() => exportCitiesToCSV(rows.map((r) => r.city), currency, fxRates)}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-slate-900 dark:bg-blue-600 hover:bg-blue-800 dark:hover:bg-blue-500 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download CSV ({rows.length})</span>
          </button>
        )}
      </section>

      {subTab === 'matcher' ? (
        <CityMatcherView
          currency={currency}
          fxRates={fxRates}
          tier={tier}
          household={household}
          outsideCenter={outsideCenter}
          tempUnit={tempUnit}
          favoriteCityIds={favoriteCityIds}
          onToggleFavoriteCity={onToggleFavoriteCity}
          onInspectCity={onInspectCity}
          onCompareCity={onCompareCity}
        />
      ) : (
        <>
          {/* Search, Track & Region Filter Toolbar */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="relative w-full sm:w-80">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search city, country, or visa..."
                  className="w-full h-10 pl-9 pr-3 text-sm bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
              </div>

              <div
                className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg"
                role="group"
                aria-label="Filter rankings by visa or lifestyle track"
              >
                {trackOptions.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTrackFilter(opt.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      trackFilter === opt.id
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div
              className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg w-fit"
              role="group"
              aria-label="Filter rankings by region"
            >
              {(['All', ...REGIONS] as const).map((reg) => (
                <button
                  key={reg}
                  type="button"
                  onClick={() => setRegionFilter(reg)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    regionFilter === reg
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {reg}
                </button>
              ))}
            </div>
          </section>

          {/* Data Table */}
          <section className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[960px]">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-600 dark:text-slate-400">
                    <th className="py-3.5 pl-4 pr-1 w-10" aria-label="Favorite" />
                    {columns.map((col) => (
                      <th
                        key={col.key}
                        className={`py-3.5 px-4 whitespace-nowrap ${
                          col.align === 'right' ? 'text-right' : 'text-left'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => toggleSort(col.key)}
                          className={`inline-flex items-center gap-1.5 cursor-pointer hover:text-slate-900 dark:hover:text-white transition-colors ${
                            sortKey === col.key ? 'text-blue-800 dark:text-blue-400 font-semibold' : ''
                          }`}
                        >
                          <span>{col.label}</span>
                          <ArrowUpDown className="w-3 h-3 opacity-60" />
                        </button>
                      </th>
                    ))}
                    <th className="py-3.5 px-4 text-right whitespace-nowrap">Local Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                  {rows.length === 0 ? (
                    <tr>
                      <td colSpan={11} className="py-12 px-4 text-center">
                        <p className="text-slate-600 dark:text-slate-400 text-sm">
                          {trackFilter === 'favorites' && favoriteCityIds.length === 0
                            ? 'No favorite cities saved yet. Click the bookmark icon beside any city to build your shortlist.'
                            : 'No cities match your current filters. Try clearing your search or switching tracks.'}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setQuery('');
                            setRegionFilter('All');
                            setTrackFilter('all');
                          }}
                          className="mt-4 inline-flex items-center justify-center px-4 py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-blue-600 hover:bg-blue-800 dark:hover:bg-blue-500 rounded-md cursor-pointer"
                        >
                          Show All Cities
                        </button>
                      </td>
                    </tr>
                  ) : (
                    rows.map((r) => {
                      const isFav = favSet.has(r.city.id);
                      return (
                        <tr
                          key={r.city.id}
                          onClick={() => onInspectCity(r.city)}
                          className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer"
                        >
                          <td className="py-3 pl-4 pr-1">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onToggleFavoriteCity(r.city.id);
                              }}
                              aria-label={isFav ? `Remove ${r.city.name} from favorites` : `Save ${r.city.name} to favorites`}
                              title={isFav ? 'Saved in Favorites' : 'Save to Favorites'}
                              className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                                isFav
                                  ? 'text-blue-800 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50'
                                  : 'text-slate-300 dark:text-slate-600 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                              }`}
                            >
                              <Bookmark className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                            </button>
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-semibold text-slate-900 dark:text-slate-100">{r.city.name}</div>
                            <div className="text-xs text-slate-500 dark:text-slate-400">
                              {r.city.country} · {r.city.region}
                              {r.visa.remoteFriendly ? ' · Nomad Visa' : ''}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
                            {r.costIndex.toFixed(1)}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                            {formatMoney(r.rent, currency, fxRates)}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
                            {formatMoney(r.basket, currency, fxRates)}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                            {formatMoney(r.salary, currency, fxRates)}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400">
                            {Math.round(r.tax * 100)}%
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-blue-800 dark:text-blue-400">
                            {r.ppr.toFixed(2)}×
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                            {r.broadband}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                            {r.safety}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400">
                            {getLocalTimeFormatted(r.city.timezone)}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
