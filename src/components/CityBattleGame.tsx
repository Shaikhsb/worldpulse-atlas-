import { useEffect, useState } from 'react';
import { Check, Copy, Flame, RotateCcw, Trophy } from 'lucide-react';
import { CITIES, CityData } from '../data/cities';
import { computeMonthlyBasketUSD } from '../utils/economics';

const BATTLE_STORAGE_KEY = 'worldpulse_city_battle_v1';

interface BattleMetric {
  id: 'rent' | 'cost' | 'salary' | 'broadband' | 'safety' | 'tax';
  question: string;
  label: string;
  getValue: (c: CityData) => number;
  format: (val: number) => string;
}

const BATTLE_METRICS: BattleMetric[] = [
  {
    id: 'rent',
    question: 'Which city has HIGHER 1BR city-center rent?',
    label: '1BR Center Rent / mo',
    getValue: (c) => c.costs.rentCenter1BR,
    format: (v) => `$${Math.round(v).toLocaleString('en-US')}`,
  },
  {
    id: 'cost',
    question: 'Which city is MORE EXPENSIVE to live in overall?',
    label: 'Standard Solo Basket / mo',
    getValue: (c) => computeMonthlyBasketUSD(c, 'standard', 'solo').total,
    format: (v) => `$${Math.round(v).toLocaleString('en-US')}`,
  },
  {
    id: 'salary',
    question: 'Which city has HIGHER average net monthly salary?',
    label: 'Avg Net Salary / mo',
    getValue: (c) => c.avgNetSalaryUSD,
    format: (v) => `$${Math.round(v).toLocaleString('en-US')}`,
  },
  {
    id: 'broadband',
    question: 'Which city has FASTER average fiber broadband?',
    label: 'Fiber Download Speed',
    getValue: (c) => c.broadbandMbps,
    format: (v) => `${Math.round(v)} Mbps`,
  },
  {
    id: 'safety',
    question: 'Which city scores HIGHER on the safety index?',
    label: 'Safety Index (0–100)',
    getValue: (c) => c.safetyIndex,
    format: (v) => `${Math.round(v)} / 100`,
  },
  {
    id: 'tax',
    question: 'Which city has a HIGHER estimated effective tax rate?',
    label: 'Approx. Effective Tax',
    getValue: (c) => Math.round(c.effectiveTaxRate * 100),
    format: (v) => `${Math.round(v)}%`,
  },
];

interface Matchup {
  cityA: CityData;
  cityB: CityData;
  metric: BattleMetric;
}

function createMatchup(excludeIds?: Set<string>): Matchup {
  const metric = BATTLE_METRICS[Math.floor(Math.random() * BATTLE_METRICS.length)];
  const pool = CITIES.filter((c) => !excludeIds?.has(c.id));
  const source = pool.length >= 2 ? pool : CITIES;

  for (let attempt = 0; attempt < 40; attempt++) {
    const a = source[Math.floor(Math.random() * source.length)];
    const b = source[Math.floor(Math.random() * source.length)];
    if (a.id === b.id) continue;
    const valA = metric.getValue(a);
    const valB = metric.getValue(b);
    const diff = Math.abs(valA - valB);
    const minNeeded = Math.max(valA, valB) * 0.1; // Ensure clear, fair difference
    if (diff >= minNeeded && diff > 0) {
      return { cityA: a, cityB: b, metric };
    }
  }
  return { cityA: CITIES[0], cityB: CITIES[5], metric };
}

export function CityBattleGame() {
  const [matchup, setMatchup] = useState<Matchup>(() => createMatchup());
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [streak, setStreak] = useState(0);
  const [lastRunStreak, setLastRunStreak] = useState<number | null>(null);
  const [bestStreak, setBestStreak] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem(BATTLE_STORAGE_KEY) || 0);
      return Number.isNaN(saved) ? 0 : saved;
    } catch {
      return 0;
    }
  });
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(BATTLE_STORAGE_KEY, String(bestStreak));
    } catch {
      // Ignore quota errors
    }
  }, [bestStreak]);

  const { cityA, cityB, metric } = matchup;
  const valA = metric.getValue(cityA);
  const valB = metric.getValue(cityB);
  const winnerId = valA >= valB ? cityA.id : cityB.id;
  const isRevealed = pickedId !== null;
  const isCorrect = pickedId === winnerId;

  const handlePick = (id: string) => {
    if (isRevealed) return;
    setPickedId(id);
    if (id === winnerId) {
      const next = streak + 1;
      setStreak(next);
      setLastRunStreak(null);
      if (next > bestStreak) setBestStreak(next);
    } else {
      setLastRunStreak(streak);
      setStreak(0);
    }
  };

  const handleNext = () => {
    const exclude = new Set([cityA.id, cityB.id]);
    setMatchup(createMatchup(exclude));
    setPickedId(null);
    setLastRunStreak(null);
  };

  const handleCopyStreak = async () => {
    const text = `WorldPulse City Battle\nCurrent streak: ${streak} | All-time best: ${bestStreak}\nCan you beat my global cost instinct?\n${window.location.origin}/?view=quiz`;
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
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const pctGap = Math.round((Math.abs(valA - valB) / Math.max(1, Math.min(valA, valB))) * 100);

  return (
    <div className="space-y-6">
      {/* Live Streak Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-6 text-xs font-mono tabular-nums">
          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900 dark:text-slate-100">
            <Flame className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            Streak: {streak}
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
            <Trophy className="w-4 h-4 text-blue-700 dark:text-blue-400" />
            Best: {bestStreak}
          </span>
        </div>
        <button
          type="button"
          onClick={handleCopyStreak}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-md hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
        >
          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? 'Streak Copied' : 'Challenge a Friend'}</span>
        </button>
      </div>

      {/* Arena Card */}
      <section className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="text-xs font-medium text-blue-800 dark:text-blue-400">
            {metric.label}
          </div>
          <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-slate-50">
            {metric.question}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Tap the city you think ranks higher. Keep your streak alive.
          </p>
        </div>

        {/* 2-Card Head-to-Head */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[
            { city: cityA, val: valA },
            { city: cityB, val: valB },
          ].map(({ city, val }) => {
            const isWinner = city.id === winnerId;
            const isPicked = city.id === pickedId;

            let cardTone =
              'border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950 hover:border-blue-700 dark:hover:border-blue-400 hover:bg-blue-50/40 dark:hover:bg-blue-950/30';
            if (isRevealed) {
              if (isWinner) {
                cardTone =
                  'border-emerald-500 dark:border-emerald-500 bg-emerald-50/80 dark:bg-emerald-950/40';
              } else if (isPicked) {
                cardTone = 'border-red-500 dark:border-red-500 bg-red-50/80 dark:bg-red-950/40';
              } else {
                cardTone =
                  'border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-950/50 opacity-75';
              }
            }

            return (
              <button
                key={city.id}
                type="button"
                disabled={isRevealed}
                onClick={() => handlePick(city.id)}
                className={`p-6 sm:p-8 rounded-xl border-2 text-center transition-all flex flex-col items-center justify-center gap-2 min-h-[176px] ${
                  isRevealed ? 'cursor-default' : 'cursor-pointer'
                } ${cardTone}`}
              >
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {city.country} · {city.region}
                </span>
                <span className="font-serif text-3xl font-semibold text-slate-900 dark:text-slate-50">
                  {city.name}
                </span>

                {isRevealed ? (
                  <div className="pt-2 space-y-1">
                    <div
                      className={`font-mono tabular-nums text-2xl font-semibold ${
                        isWinner
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : isPicked
                            ? 'text-red-700 dark:text-red-400'
                            : 'text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {metric.format(val)}
                    </div>
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      {isWinner ? 'Higher' : 'Lower'}
                    </div>
                  </div>
                ) : (
                  <span className="mt-2 px-3 py-1 rounded-md text-xs font-semibold text-blue-800 dark:text-blue-400 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                    Pick {city.name}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Result Strip & Next Action */}
        {isRevealed && (
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-0.5">
              <div
                className={`text-sm font-semibold ${
                  isCorrect
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-red-700 dark:text-red-400'
                }`}
              >
                {isCorrect
                  ? `Correct! Streak is now ${streak}.`
                  : `Missed it! Run ended at ${lastRunStreak ?? 0}.`}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {(winnerId === cityA.id ? cityA.name : cityB.name)} leads by{' '}
                <span className="font-mono tabular-nums font-medium">{pctGap}%</span> on{' '}
                {metric.label.toLowerCase()}.
              </p>
            </div>
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-slate-900 dark:bg-blue-600 hover:bg-blue-800 dark:hover:bg-blue-500 rounded-md cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{isCorrect ? 'Next Battle' : 'Start Fresh Run'}</span>
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
