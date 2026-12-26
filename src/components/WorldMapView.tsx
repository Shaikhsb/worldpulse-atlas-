import { useEffect, useMemo, useState } from 'react';
import { geoNaturalEarth1, geoPath, geoGraticule10, geoCircle, type GeoPermissibleObjects } from 'd3-geo';
import { feature } from 'topojson-client';
import countriesAtlas from 'world-atlas/countries-110m.json';
import { Sun, Moon, Clock } from 'lucide-react';
import { CITIES, CityData, getCityById } from '../data/cities';
import {
  HouseholdType,
  LifestyleTier,
  computeNetMonthlySavingsUSD,
  formatMoney,
  formatUtcOffset,
  getCostIndexNYC100,
  getLocalTimeWithSeconds,
  getRentIndexNYC100,
  getUtcOffsetHours,
  isDaylightLocal,
} from '../utils/economics';

type MapMetric = 'cost' | 'rent' | 'savings' | 'broadband' | 'safety';

interface WorldMapViewProps {
  grossAnnualIncomeUSD: number;
  currency: string;
  fxRates: Record<string, number>;
  tier: LifestyleTier;
  household: HouseholdType;
  outsideCenter: boolean;
  onInspectCity: (city: CityData) => void;
}

const MAP_WIDTH = 960;
const MAP_HEIGHT = 480;

const METRIC_OPTIONS: { id: MapMetric; label: string; desc: string }[] = [
  { id: 'cost', label: 'Cost Index', desc: 'Overall living cost relative to New York (NYC = 100).' },
  { id: 'rent', label: '1BR Rent', desc: 'City center 1-bedroom apartment monthly rent index.' },
  { id: 'savings', label: 'Monthly Savings', desc: 'Estimated take-home surplus on your current income.' },
  { id: 'broadband', label: 'Broadband', desc: 'Typical fixed fiber download speed in Mbps.' },
  { id: 'safety', label: 'Safety Index', desc: 'Comparative urban safety benchmark (0–100).' },
];

export function WorldMapView({
  grossAnnualIncomeUSD,
  currency,
  fxRates,
  tier,
  household,
  outsideCenter,
  onInspectCity,
}: WorldMapViewProps) {
  const [metric, setMetric] = useState<MapMetric>('cost');
  const [showDayNight, setShowDayNight] = useState(true);
  const [hoveredCityId, setHoveredCityId] = useState<string | null>(null);
  const [now, setNow] = useState(() => new Date());

  // 3-city Meeting Overlap Planner
  const [meetingCityIds, setMeetingCityIds] = useState<[string, string, string]>([
    'new-york',
    'london',
    'dubai',
  ]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const projection = useMemo(() => {
    return geoNaturalEarth1()
      .scale(174)
      .translate([MAP_WIDTH / 2, MAP_HEIGHT / 2 + 16]);
  }, []);

  const pathGenerator = useMemo(() => geoPath(projection), [projection]);

  const countriesPath = useMemo(() => {
    const topology = countriesAtlas as unknown as Parameters<typeof feature>[0] & {
      objects: { countries: Parameters<typeof feature>[1] };
    };
    const geo = feature(topology, topology.objects.countries);
    return pathGenerator(geo as unknown as GeoPermissibleObjects) ?? '';
  }, [pathGenerator]);

  const graticulePath = useMemo(() => {
    return pathGenerator(geoGraticule10()) ?? '';
  }, [pathGenerator]);

  const nightOverlayPath = useMemo(() => {
    if (!showDayNight) return '';
    // Recompute minute-rounded using exact spherical antisolar circle (90° radius)
    const rounded = new Date(Math.floor(now.getTime() / 60000) * 60000);
    const start = Date.UTC(rounded.getUTCFullYear(), 0, 0);
    const dayOfYear = (rounded.getTime() - start) / 86400000;
    const declinationDeg = -23.44 * Math.cos(((2 * Math.PI) / 365) * (dayOfYear + 10));
    const utcHours = rounded.getUTCHours() + rounded.getUTCMinutes() / 60;
    const subsolarLon = -((utcHours - 12) * 15);
    const antipodeLon = ((subsolarLon + 180 + 540) % 360) - 180;
    const antipodeLat = -declinationDeg;

    const circle = geoCircle().center([antipodeLon, antipodeLat]).radius(90)();
    return pathGenerator(circle) ?? '';
  }, [showDayNight, now, pathGenerator]);

  const cityMetrics = useMemo(() => {
    const map = new Map<string, { raw: number; label: string; color: string; radius: number }>();

    CITIES.forEach((city) => {
      if (metric === 'cost') {
        const val = getCostIndexNYC100(city);
        const color = val >= 80 ? '#b91c1c' : val >= 55 ? '#1d4ed8' : '#047857';
        map.set(city.id, {
          raw: val,
          label: `Index ${val}`,
          color,
          radius: 4.5 + (val / 100) * 5.5,
        });
      } else if (metric === 'rent') {
        const val = getRentIndexNYC100(city);
        const color = val >= 65 ? '#b91c1c' : val >= 35 ? '#1d4ed8' : '#047857';
        map.set(city.id, {
          raw: city.costs.rentCenter1BR,
          label: `${formatMoney(city.costs.rentCenter1BR, currency, fxRates)}/mo`,
          color,
          radius: 4.5 + (val / 100) * 6,
        });
      } else if (metric === 'savings') {
        const sav = computeNetMonthlySavingsUSD(city, grossAnnualIncomeUSD, tier, household, outsideCenter).monthlySavingsUSD;
        const color = sav < 0 ? '#b91c1c' : sav < 2500 ? '#1d4ed8' : '#047857';
        const scaled = Math.max(0, Math.min(1, (sav + 1000) / 8000));
        map.set(city.id, {
          raw: sav,
          label: `${formatMoney(sav, currency, fxRates, { signed: true })}/mo`,
          color,
          radius: 4.5 + scaled * 5.5,
        });
      } else if (metric === 'broadband') {
        const val = city.broadbandMbps;
        const color = val >= 210 ? '#047857' : val >= 120 ? '#1d4ed8' : '#b91c1c';
        map.set(city.id, {
          raw: val,
          label: `${val} Mbps`,
          color,
          radius: 4.5 + (val / 300) * 5.5,
        });
      } else {
        const val = city.safetyIndex;
        const color = val >= 70 ? '#047857' : val >= 50 ? '#1d4ed8' : '#b91c1c';
        map.set(city.id, {
          raw: val,
          label: `${val} / 100`,
          color,
          radius: 4.5 + (val / 100) * 5.5,
        });
      }
    });

    return map;
  }, [metric, currency, fxRates, grossAnnualIncomeUSD, tier, household, outsideCenter]);

  const hoveredCity = hoveredCityId ? getCityById(hoveredCityId) : null;
  const activeMetricMeta = METRIC_OPTIONS.find((m) => m.id === metric)!;

  // Legend labels per metric
  const legendItems =
    metric === 'cost' || metric === 'rent'
      ? [
          { color: '#047857', label: 'Lower cost' },
          { color: '#1d4ed8', label: 'Moderate cost' },
          { color: '#b91c1c', label: 'High cost' },
        ]
      : metric === 'savings'
        ? [
            { color: '#047857', label: 'High surplus' },
            { color: '#1d4ed8', label: 'Positive surplus' },
            { color: '#b91c1c', label: 'Monthly deficit' },
          ]
        : metric === 'broadband'
          ? [
              { color: '#047857', label: '210+ Mbps' },
              { color: '#1d4ed8', label: '120–209 Mbps' },
              { color: '#b91c1c', label: 'Under 120 Mbps' },
            ]
          : [
              { color: '#047857', label: '70+ Safety' },
              { color: '#1d4ed8', label: '50–69 Safety' },
              { color: '#b91c1c', label: 'Under 50 Safety' },
            ];

  // Compute UTC hours overlap (0..23) for 3 selected meeting cities
  const sortedCities = useMemo(() => [...CITIES].sort((a, b) => a.name.localeCompare(b.name)), []);
  const meetingCities = meetingCityIds.map((id) => getCityById(id));
  const meetingOffsets = meetingCities.map((c) => getUtcOffsetHours(c.timezone, now));
  const hours = Array.from({ length: 24 }, (_, i) => i);

  const overlapCount = hours.filter((utcH) =>
    meetingOffsets.every((off) => {
      const localH = ((utcH + off) % 24 + 24) % 24;
      return localH >= 9 && localH < 18;
    }),
  ).length;

  const updateMeetingCity = (idx: 0 | 1 | 2, newId: string) => {
    setMeetingCityIds((prev) => {
      const next: [string, string, string] = [...prev] as [string, string, string];
      next[idx] = newId;
      return next;
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14 space-y-12">
      {/* Header */}
      <section className="space-y-3 max-w-3xl">
        <div className="text-xs text-slate-500 dark:text-slate-400">Live Cartographic Atlas · {CITIES.length} Global Hubs</div>
        <h1 className="font-serif text-3xl sm:text-5xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
          World Pulse &amp; Live Daylight Map
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
          Inspect global living costs, broadband speeds, safety benchmarks, and real-time sunlight
          across continents. Click any city pin to open its live dossier.
        </p>
      </section>

      {/* Map Card */}
      <section className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 overflow-hidden">
        {/* Layer Toolbar */}
        <div className="p-4 sm:px-6 bg-slate-50/70 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
          <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg" role="group" aria-label="Map metric layer">
            {METRIC_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setMetric(opt.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  metric === opt.id
                    ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-50 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowDayNight((prev) => !prev)}
            className={`inline-flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              showDayNight
                ? 'bg-slate-900 dark:bg-blue-700 text-white border-slate-900 dark:border-blue-600'
                : 'bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            {showDayNight ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            <span>{showDayNight ? 'Day/Night Terminator: On' : 'Day/Night Terminator: Off'}</span>
          </button>
        </div>

        {/* SVG Map Canvas */}
        <div className="relative bg-[#f4f6f9] dark:bg-slate-950 w-full overflow-hidden">
          <svg
            viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
            className="w-full h-auto block select-none"
            role="img"
            aria-label="Interactive Natural Earth world map showing global city metrics"
          >
            {/* Graticule grid */}
            <path d={graticulePath} fill="none" className="stroke-slate-200 dark:stroke-slate-800" strokeWidth={0.6} />

            {/* Landmasses */}
            <path d={countriesPath} className="fill-white stroke-slate-300 dark:fill-slate-900 dark:stroke-slate-700" strokeWidth={0.65} />

            {/* Live Astronomical Night Shadow */}
            {showDayNight && nightOverlayPath && (
              <path
                d={nightOverlayPath}
                className="fill-slate-900/15 dark:fill-black/45"
                pointerEvents="none"
              />
            )}

            {/* City Markers */}
            {CITIES.map((city) => {
              const projected = projection([city.lon, city.lat]);
              if (!projected) return null;
              const [cx, cy] = projected;
              const info = cityMetrics.get(city.id)!;
              const isHovered = hoveredCityId === city.id;

              return (
                <g
                  key={city.id}
                  transform={`translate(${cx}, ${cy})`}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredCityId(city.id)}
                  onMouseLeave={() => setHoveredCityId((prev) => (prev === city.id ? null : prev))}
                  onClick={() => onInspectCity(city)}
                >
                  <circle
                    r={isHovered ? info.radius + 5 : info.radius + 3}
                    fill={info.color}
                    fillOpacity={isHovered ? 0.24 : 0.08}
                  />
                  <circle
                    r={isHovered ? info.radius + 1.5 : info.radius}
                    fill={info.color}
                    className="stroke-white dark:stroke-slate-950"
                    strokeWidth={1.4}
                  />
                </g>
              );
            })}
          </svg>

          {/* Compact Inspect Tooltip Bar anchored cleanly inside bottom-left */}
          <div className="sm:absolute sm:bottom-4 sm:left-4 bg-white/95 dark:bg-slate-900/95 backdrop-blur border border-slate-200 dark:border-slate-700 rounded-lg px-4 py-3 text-xs sm:max-w-xs">
            {hoveredCity ? (
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-4">
                  <span className="font-serif text-sm font-semibold text-slate-900 dark:text-slate-50">
                    {hoveredCity.name}, {hoveredCity.country}
                  </span>
                  <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {getLocalTimeWithSeconds(hoveredCity.timezone, now).slice(0, 5)}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-slate-700 dark:text-slate-200 font-mono tabular-nums font-medium">
                  <span>{cityMetrics.get(hoveredCity.id)?.label}</span>
                  <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                  <span className="font-sans text-slate-500 dark:text-slate-400 font-normal">
                    {isDaylightLocal(hoveredCity.timezone, now) ? 'Daylight' : 'Night'}
                  </span>
                </div>
                <div className="text-[11px] text-blue-700 dark:text-blue-400 font-medium pt-0.5">
                  Click marker for full city dossier
                </div>
              </div>
            ) : (
              <div className="text-slate-600 dark:text-slate-300 leading-relaxed">
                <span className="font-semibold text-slate-900 dark:text-slate-50">{activeMetricMeta.label}:</span>{' '}
                {activeMetricMeta.desc} Hover or click any marker to inspect.
              </div>
            )}
          </div>
        </div>

        {/* Map Legend Footer */}
        <div className="px-6 py-3.5 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600 dark:text-slate-300">
          <div className="flex flex-wrap items-center gap-5">
            {legendItems.map((item) => (
              <span key={item.label} className="inline-flex items-center gap-2">
                <span
                  className="inline-block w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                {item.label}
              </span>
            ))}
          </div>
          <div className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
            UTC {now.toISOString().slice(11, 19)}
          </div>
        </div>
      </section>

      {/* Global Meeting Timezone Overlap Strip */}
      <section className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <Clock className="w-3.5 h-3.5" />
              <span>Distributed Team Planner</span>
            </div>
            <h2 className="font-serif text-2xl font-semibold text-slate-900 dark:text-slate-50">
              Global Working-Hours Overlap
            </h2>
          </div>
          <div className="text-xs font-medium text-slate-700 dark:text-slate-300 tabular-nums">
            {overlapCount > 0 ? (
              <span className="text-emerald-700 dark:text-emerald-400">{overlapCount} shared core hours (09:00–18:00 local)</span>
            ) : (
              <span className="text-red-700 dark:text-red-400">0 shared core hours across all three cities</span>
            )}
          </div>
        </div>

        {/* 3 City Pickers */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {([0, 1, 2] as const).map((idx) => {
            const c = meetingCities[idx];
            return (
              <div key={idx} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>City {idx + 1}</span>
                  <span className="font-mono tabular-nums">
                    {getLocalTimeWithSeconds(c.timezone, now)} · {formatUtcOffset(c.timezone, now)}
                  </span>
                </div>
                <select
                  aria-label={`Select meeting city ${idx + 1}`}
                  value={c.id}
                  onChange={(e) => updateMeetingCity(idx, e.target.value)}
                  className="w-full h-10 px-3 text-sm font-medium bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-700 dark:focus:ring-blue-500"
                >
                  {sortedCities.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.name} ({opt.country})
                    </option>
                  ))}
                </select>
              </div>
            );
          })}
        </div>

        {/* 24-Hour Matrix */}
        <div className="overflow-x-auto pb-1">
          <div className="min-w-[720px] space-y-2.5">
            {meetingCities.map((c, rIdx) => {
              const offset = meetingOffsets[rIdx];
              return (
                <div key={`${c.id}-${rIdx}`} className="grid grid-cols-[120px_1fr] items-center gap-3">
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">{c.name}</div>
                  <div className="grid grid-cols-[repeat(24,minmax(0,1fr))] gap-1">
                    {hours.map((utcH) => {
                      const localH = ((utcH + offset) % 24 + 24) % 24;
                      const formatted = String(Math.floor(localH)).padStart(2, '0');
                      const isWorkHour = localH >= 9 && localH < 18;
                      const isShared = meetingOffsets.every((o) => {
                        const lh = ((utcH + o) % 24 + 24) % 24;
                        return lh >= 9 && lh < 18;
                      });
                      const isCurrentUtcHour = now.getUTCHours() === utcH;

                      return (
                        <div
                          key={utcH}
                          title={`${c.name}: ${formatted}:00 local`}
                          className={`h-8 rounded-[3px] flex items-center justify-center font-mono text-[10px] tabular-nums transition-colors ${
                            isShared
                              ? 'bg-blue-700 dark:bg-blue-600 text-white font-semibold'
                              : isWorkHour
                                ? 'bg-slate-200 dark:bg-slate-700 text-slate-900 dark:text-slate-100'
                                : 'bg-slate-50 dark:bg-slate-950 text-slate-400 dark:text-slate-600 border border-slate-100 dark:border-slate-800'
                          } ${isCurrentUtcHour ? 'ring-2 ring-amber-500 ring-offset-1 ring-offset-white dark:ring-offset-slate-900' : ''}`}
                        >
                          {formatted}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
            <div className="flex flex-wrap items-center gap-5 pt-2 text-[11px] text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block w-3 h-3 rounded-[2px] bg-blue-700 dark:bg-blue-600" />
                Shared overlap (09:00–18:00)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block w-3 h-3 rounded-[2px] bg-slate-200 dark:bg-slate-700" />
                Local business hours
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block w-3 h-3 rounded-[2px] border border-amber-500" />
                Current hour
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
