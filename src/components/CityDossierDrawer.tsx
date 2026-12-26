import { useEffect, useState } from 'react';
import { X, ArrowUpRight, Sun, Moon, Bookmark, Wind, Droplets, CloudSun, Plus, Check } from 'lucide-react';
import { CityData } from '../data/cities';
import { getCityVisaProfile } from '../data/enrichment';
import { getCityVibe } from '../data/cityVibes';
import { WeatherChart } from './WeatherChart';
import {
  TempUnit,
  computeMonthlyBasketUSD,
  formatMoney,
  formatTemp,
  formatUtcOffset,
  getCostIndexNYC100,
  getLocalPurchasingPowerRatio,
  getLocalTimeWithSeconds,
  isDaylightLocal,
} from '../utils/economics';

interface LiveWeather {
  tempC: number;
  feelsLikeC: number;
  humidity: number;
  windKmh: number;
  condition: string;
}

function describeWmoCode(code: number): string {
  if (code === 0) return 'Clear sky';
  if (code === 1) return 'Mostly clear';
  if (code === 2) return 'Partly cloudy';
  if (code === 3) return 'Overcast';
  if (code === 45 || code === 48) return 'Foggy';
  if (code >= 51 && code <= 57) return 'Light drizzle';
  if (code >= 61 && code <= 65) return 'Rain';
  if (code === 66 || code === 67) return 'Freezing rain';
  if (code >= 71 && code <= 77) return 'Snow';
  if (code >= 80 && code <= 82) return 'Rain showers';
  if (code === 85 || code === 86) return 'Snow showers';
  if (code >= 95) return 'Thunderstorm';
  return 'Fair';
}

interface CityDossierDrawerProps {
  city: CityData | null;
  currency: string;
  fxRates: Record<string, number>;
  tempUnit?: TempUnit;
  isFavorite: boolean;
  inMatrix?: boolean;
  onToggleFavorite: (id: string) => void;
  onToggleMatrix?: (id: string) => void;
  onClose: () => void;
  onSetAsBase: (id: string) => void;
  onSetAsTarget: (id: string) => void;
}

export function CityDossierDrawer({
  city,
  currency,
  fxRates,
  tempUnit = 'C',
  isFavorite,
  inMatrix = false,
  onToggleFavorite,
  onToggleMatrix,
  onClose,
  onSetAsBase,
  onSetAsTarget,
}: CityDossierDrawerProps) {
  const [now, setNow] = useState(() => new Date());
  const [weather, setWeather] = useState<LiveWeather | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);

  useEffect(() => {
    if (!city) return;
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, [city]);

  useEffect(() => {
    if (!city) {
      setWeather(null);
      return;
    }
    const controller = new AbortController();
    setWeather(null);
    setWeatherLoading(true);
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${city.lat}&longitude=${city.lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m,weather_code&timezone=auto`;
    fetch(url, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.current) {
          setWeather({
            tempC: Math.round(data.current.temperature_2m),
            feelsLikeC: Math.round(data.current.apparent_temperature),
            humidity: Math.round(data.current.relative_humidity_2m),
            windKmh: Math.round(data.current.wind_speed_10m),
            condition: describeWmoCode(Number(data.current.weather_code)),
          });
        }
      })
      .catch(() => {
        // Silent offline fallback
      })
      .finally(() => {
        if (!controller.signal.aborted) setWeatherLoading(false);
      });
    return () => controller.abort();
  }, [city]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (city) window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [city, onClose]);

  if (!city) return null;

  const basket = computeMonthlyBasketUSD(city, 'standard', 'solo');
  const daylight = isDaylightLocal(city.timezone, now);
  const visa = getCityVisaProfile(city);
  const vibe = getCityVibe(city);

  const lineItems = [
    { label: '1BR Apartment (City Center)', val: city.costs.rentCenter1BR },
    { label: '1BR Apartment (Outside Center)', val: city.costs.rentOutside1BR },
    { label: 'Monthly Groceries', val: city.costs.groceries },
    { label: 'Dining & Coffee Out', val: city.costs.dining },
    { label: 'Public Transit Pass', val: city.costs.transit },
    { label: 'Utilities & Fiber Internet', val: city.costs.utilitiesInternet },
    { label: 'Healthcare & Fitness', val: city.costs.healthFitness },
    { label: 'Childcare / Intl. Preschool', val: city.costs.childcare },
  ];

  return (
    <div
      className="no-print fixed inset-0 z-50 flex justify-end bg-slate-900/40 dark:bg-black/60 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${city.name} city dossier`}
    >
      <div
        className="w-full max-w-lg bg-white dark:bg-slate-900 h-full overflow-y-auto border-l border-slate-200 dark:border-slate-800 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-4">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {city.country} · {city.region}
              {visa.remoteFriendly ? ' · Remote Visa' : ''}
            </div>
            <h2 className="font-serif text-3xl font-semibold text-slate-900 dark:text-slate-100 mt-1">
              {city.name}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
              {city.highlightNote}
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onToggleFavorite(city.id)}
              aria-label={isFavorite ? `Remove ${city.name} from favorites` : `Save ${city.name} to favorites`}
              title={isFavorite ? 'Saved in Favorites' : 'Save to Favorites'}
              className={`inline-flex items-center justify-center p-2 rounded-md border transition-colors cursor-pointer ${
                isFavorite
                  ? 'border-blue-700 bg-blue-50 text-blue-800 dark:border-blue-500 dark:bg-blue-950/60 dark:text-blue-300'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-700'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close city dossier"
              className="p-2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Live Clock & Live Weather Strip */}
        <div className="px-6 py-4 bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Live Local Time ({formatUtcOffset(city.timezone, now)})
              </div>
              <div className="font-mono tabular-nums text-2xl font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                {getLocalTimeWithSeconds(city.timezone, now)}
              </div>
            </div>
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
              {daylight ? (
                <Sun className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-slate-500 dark:text-slate-400" />
              )}
              <span>{daylight ? 'Daylight hours' : 'Nighttime'}</span>
            </div>
          </div>

          {/* Open-Meteo Live Weather */}
          <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800">
            {weatherLoading ? (
              <div className="flex items-center justify-between gap-4 animate-pulse">
                <div className="h-5 w-36 bg-slate-200 dark:bg-slate-800 rounded" />
                <div className="h-4 w-28 bg-slate-200 dark:bg-slate-800 rounded" />
              </div>
            ) : weather ? (
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="inline-flex items-center gap-2">
                  <CloudSun className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />
                  <span className="font-mono tabular-nums text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {formatTemp(weather.tempC, tempUnit)}
                  </span>
                  <span className="text-slate-600 dark:text-slate-300">{weather.condition}</span>
                </div>
                <div className="flex items-center gap-3 text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                  <span title="Feels like">Feels {formatTemp(weather.feelsLikeC, tempUnit, false)}</span>
                  <span className="inline-flex items-center gap-1" title="Humidity">
                    <Droplets className="w-3 h-3" />
                    {weather.humidity}%
                  </span>
                  <span className="inline-flex items-center gap-1" title="Wind speed">
                    <Wind className="w-3 h-3" />
                    {weather.windKmh} km/h
                  </span>
                </div>
              </div>
            ) : (
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Live weather unavailable offline · Annual mean {formatTemp(city.avgTempC, tempUnit)}
              </div>
            )}
          </div>
        </div>

        {/* Key Index Snapshot */}
        <div className="p-6 space-y-6 flex-1">
          <div className="grid grid-cols-2 gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Cost Index (NYC = 100)</div>
              <div className="font-mono tabular-nums text-xl font-semibold text-slate-900 dark:text-slate-100 mt-1">
                {getCostIndexNYC100(city)}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Standard Monthly Solo</div>
              <div className="font-mono tabular-nums text-xl font-semibold text-blue-800 dark:text-blue-400 mt-1">
                {formatMoney(basket.total, currency, fxRates)}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Local Avg Net Salary</div>
              <div className="font-mono tabular-nums text-lg font-semibold text-slate-900 dark:text-slate-100 mt-1">
                {formatMoney(city.avgNetSalaryUSD, currency, fxRates)}/mo
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Purchasing Power Ratio</div>
              <div className="font-mono tabular-nums text-lg font-semibold text-slate-900 dark:text-slate-100 mt-1">
                {getLocalPurchasingPowerRatio(city).toFixed(2)}×
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Approx. Effective Tax</div>
              <div className="font-mono tabular-nums text-base font-medium text-slate-800 dark:text-slate-200 mt-1">
                {Math.round(city.effectiveTaxRate * 100)}%
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Avg Fiber Broadband</div>
              <div className="font-mono tabular-nums text-base font-medium text-slate-800 dark:text-slate-200 mt-1">
                {city.broadbandMbps} Mbps
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Safety Benchmark</div>
              <div className="font-mono tabular-nums text-base font-medium text-slate-800 dark:text-slate-200 mt-1">
                {city.safetyIndex} / 100
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Mean Annual Temp</div>
              <div className="font-mono tabular-nums text-base font-medium text-slate-800 dark:text-slate-200 mt-1">
                {formatTemp(city.avgTempC, tempUnit)}
              </div>
            </div>
          </div>

          {/* Monthly Breakdown Table */}
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3">
              Typical Monthly Costs ({currency})
            </h3>
            <dl className="divide-y divide-slate-100 dark:divide-slate-800">
              {lineItems.map((item) => (
                <div key={item.label} className="py-2.5 flex items-center justify-between gap-4 text-sm">
                  <dt className="text-slate-600 dark:text-slate-400">{item.label}</dt>
                  <dd className="font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
                    {formatMoney(item.val, currency, fxRates)}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          {/* 12-Month Climate Profile */}
          <WeatherChart city={city} tempUnit={tempUnit} />

          {/* Living Vibe, Best Neighborhoods & Pros/Cons */}
          <div className="p-4 bg-slate-50 dark:bg-slate-950/60 rounded-lg border border-slate-200/80 dark:border-slate-800 space-y-3 text-xs">
            <div className="flex items-baseline justify-between gap-2">
              <div className="font-semibold text-slate-900 dark:text-slate-100">Living Vibe &amp; Best Areas</div>
              <span className="text-[11px] text-blue-800 dark:text-blue-400 font-medium">{vibe.vibe}</span>
            </div>
            <div className="text-slate-700 dark:text-slate-300">
              <span className="font-medium text-slate-900 dark:text-slate-100">Popular districts: </span>
              {vibe.bestAreas.join(' · ')}
            </div>
            <div className="space-y-1 pt-1">
              {vibe.pros.map((pro) => (
                <div key={pro} className="text-emerald-800 dark:text-emerald-400 flex items-start gap-1.5">
                  <span aria-hidden="true">+</span>
                  <span>{pro}</span>
                </div>
              ))}
              <div className="text-amber-800 dark:text-amber-400 flex items-start gap-1.5">
                <span aria-hidden="true">−</span>
                <span>{vibe.con}</span>
              </div>
            </div>
          </div>

          {/* Visa & Relocation Profile */}
          <div className="p-4 bg-slate-50 dark:bg-slate-950/60 rounded-lg border border-slate-200/80 dark:border-slate-800 space-y-1.5 text-xs">
            <div className="font-semibold text-slate-900 dark:text-slate-100">Visa &amp; Relocation Track</div>
            <div className="font-medium text-blue-800 dark:text-blue-400">{visa.pathway}</div>
            <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{visa.summary}</p>
            <div className="text-slate-500 dark:text-slate-400 pt-1 tabular-nums">
              Typical lease deposit: ~{visa.typicalDepositMonths} months rent · Est. initial flight:{' '}
              {formatMoney(visa.estSetupFlightUSD, currency, fxRates)}
            </div>
          </div>

          {/* Climate Note */}
          <div className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            <span className="font-medium text-slate-700 dark:text-slate-200">Seasonal note: </span>
            {city.climateNote}
          </div>
        </div>

        {/* Bottom Actions */}
        <div className="p-5 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2.5">
          {onToggleMatrix && (
            <button
              type="button"
              onClick={() => onToggleMatrix(city.id)}
              className={`w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                inMatrix
                  ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300'
                  : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {inMatrix ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              <span>{inMatrix ? 'Added to Multi-City Matrix' : 'Add to Multi-City Matrix'}</span>
            </button>
          )}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                onSetAsBase(city.id);
                onClose();
              }}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-md hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
            >
              Set as Base City
            </button>
            <button
              type="button"
              onClick={() => {
                onSetAsTarget(city.id);
                onClose();
              }}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-slate-900 dark:bg-blue-600 rounded-md hover:bg-blue-800 dark:hover:bg-blue-500 cursor-pointer"
            >
              <span>Compare Target</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
