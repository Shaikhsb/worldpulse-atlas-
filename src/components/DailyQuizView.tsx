import { useEffect, useState } from 'react';
import { Check, Copy, RotateCcw, ArrowRight, Bell, BellOff } from 'lucide-react';
import { generateQuizQuestions, getTodayKey, QuizQuestion } from '../data/enrichment';
import { CityBattleGame } from './CityBattleGame';

const QUIZ_STORAGE_KEY = 'worldpulse_daily_quiz_v1';
const DAILY_ALERT_STORAGE_KEY = 'worldpulse_daily_alert_v1';

interface DailyAlertPrefs {
  enabled: boolean;
  lastNotifiedDate: string | null;
}

interface QuizHistoryEntry {
  id: string;
  dateKey: string;
  player: string;
  mode: 'daily' | 'practice';
  score: number;
}

interface QuizStats {
  streak: number;
  bestScore: number;
  lastCompletedDate: string | null;
  lastScore: number;
  playerName: string;
  history: QuizHistoryEntry[];
}

function dateKeyToSeed(key: string): number {
  let hash = 2166136261;
  for (let i = 0; i < key.length; i++) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash) + 1;
}

function scoreGuess(guess: number, actual: number): number {
  if (actual <= 0) return 0;
  const pctError = Math.abs(guess - actual) / actual;
  if (pctError <= 0.05) return 100;
  if (pctError <= 0.12) return 85;
  if (pctError <= 0.22) return 65;
  if (pctError <= 0.35) return 45;
  if (pctError <= 0.5) return 25;
  return 10;
}

export function DailyQuizView() {
  const todayKey = getTodayKey();
  const [mode, setMode] = useState<'daily' | 'practice' | 'battle'>('daily');
  const [practiceSeed, setPracticeSeed] = useState(() => Date.now());
  const [questions, setQuestions] = useState<QuizQuestion[]>(() =>
    generateQuizQuestions(dateKeyToSeed(todayKey)),
  );
  const [currentIdx, setCurrentIdx] = useState(0);
  const [guess, setGuess] = useState<number>(() =>
    Math.round((questions[0].minGuess + questions[0].maxGuess) / 2),
  );
  const [roundResults, setRoundResults] = useState<
    { question: QuizQuestion; guess: number; points: number }[]
  >([]);
  const [revealed, setRevealed] = useState(false);
  const [copiedResult, setCopiedResult] = useState(false);

  const [stats, setStats] = useState<QuizStats>(() => {
    try {
      const raw = localStorage.getItem(QUIZ_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<QuizStats>;
        return {
          streak: parsed.streak ?? 0,
          bestScore: parsed.bestScore ?? 0,
          lastCompletedDate: parsed.lastCompletedDate ?? null,
          lastScore: parsed.lastScore ?? 0,
          playerName: parsed.playerName ?? '',
          history: Array.isArray(parsed.history) ? parsed.history : [],
        };
      }
    } catch {
      // Ignore storage access errors
    }
    return { streak: 0, bestScore: 0, lastCompletedDate: null, lastScore: 0, playerName: '', history: [] };
  });

  const [alertPrefs, setAlertPrefs] = useState<DailyAlertPrefs>(() => {
    try {
      const raw = localStorage.getItem(DAILY_ALERT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<DailyAlertPrefs>;
        return {
          enabled: Boolean(parsed.enabled),
          lastNotifiedDate: parsed.lastNotifiedDate ?? null,
        };
      }
    } catch {
      // Ignore storage access errors
    }
    return { enabled: false, lastNotifiedDate: null };
  });

  const [alertBlocked, setAlertBlocked] = useState(() =>
    typeof window !== 'undefined' && 'Notification' in window
      ? Notification.permission === 'denied'
      : false,
  );

  const notificationsSupported = typeof window !== 'undefined' && 'Notification' in window;
  const alertActive =
    notificationsSupported && alertPrefs.enabled && Notification.permission === 'granted';

  useEffect(() => {
    try {
      localStorage.setItem(QUIZ_STORAGE_KEY, JSON.stringify(stats));
    } catch {
      // Ignore storage quota errors
    }
  }, [stats]);

  useEffect(() => {
    try {
      localStorage.setItem(DAILY_ALERT_STORAGE_KEY, JSON.stringify(alertPrefs));
    } catch {
      // Ignore storage quota errors
    }
  }, [alertPrefs]);

  useEffect(() => {
    if (
      !alertActive ||
      stats.lastCompletedDate === todayKey ||
      alertPrefs.lastNotifiedDate === todayKey
    ) {
      return;
    }
    try {
      new Notification('WorldPulse Daily Quiz', {
        body: 'Today’s global cost challenge is ready. Keep your streak going!',
        icon: '/pwa-192x192.png',
        tag: 'worldpulse-daily-quiz',
      });
      setAlertPrefs((prev) => ({ ...prev, lastNotifiedDate: todayKey }));
    } catch {
      // Ignore notification delivery errors in restricted contexts
    }
  }, [alertActive, alertPrefs.lastNotifiedDate, stats.lastCompletedDate, todayKey]);

  const handleToggleDailyAlert = async () => {
    if (!notificationsSupported) return;
    if (alertActive) {
      setAlertPrefs((prev) => ({ ...prev, enabled: false }));
      return;
    }
    try {
      let permission = Notification.permission;
      if (permission === 'default') {
        permission = await Notification.requestPermission();
      }
      if (permission === 'granted') {
        setAlertBlocked(false);
        setAlertPrefs({ enabled: true, lastNotifiedDate: todayKey });
        if (stats.lastCompletedDate !== todayKey) {
          new Notification('WorldPulse Daily Alert On', {
            body: 'We’ll nudge you when you open the app with an unfinished daily quiz.',
            icon: '/pwa-192x192.png',
            tag: 'worldpulse-daily-quiz-confirm',
          });
        }
      } else if (permission === 'denied') {
        setAlertBlocked(true);
        setAlertPrefs((prev) => ({ ...prev, enabled: false }));
      }
    } catch {
      // Ignore permission request errors
    }
  };

  const currentQuestion = questions[currentIdx];
  const isFinished = roundResults.length === questions.length;
  const totalScore = roundResults.reduce((acc, r) => acc + r.points, 0);

  const formatVal = (q: QuizQuestion, val: number) =>
    q.kind === 'usd' ? `$${Math.round(val).toLocaleString('en-US')}` : `${Math.round(val)} Mbps`;

  const handleSubmitGuess = () => {
    if (revealed) return;
    const pts = scoreGuess(guess, currentQuestion.actualValueUSD);
    const nextResults = [...roundResults, { question: currentQuestion, guess, points: pts }];
    setRoundResults(nextResults);
    setRevealed(true);

    if (nextResults.length === questions.length) {
      const finalScore = nextResults.reduce((acc, r) => acc + r.points, 0);
      setStats((prev) => {
        const alreadyDoneToday = prev.lastCompletedDate === todayKey;
        const nextStreak = mode === 'daily' ? (alreadyDoneToday ? prev.streak : prev.streak + 1) : prev.streak;
        const newEntry: QuizHistoryEntry = {
          id: `${Date.now()}`,
          dateKey: todayKey,
          player: prev.playerName.trim() || 'You',
          mode: mode === 'daily' ? 'daily' : 'practice',
          score: finalScore,
        };
        const nextHistory = [newEntry, ...prev.history]
          .sort((a, b) => b.score - a.score)
          .slice(0, 8);
        return {
          ...prev,
          streak: nextStreak,
          bestScore: Math.max(prev.bestScore, finalScore),
          lastCompletedDate: mode === 'daily' ? todayKey : prev.lastCompletedDate,
          lastScore: mode === 'daily' ? finalScore : prev.lastScore,
          history: nextHistory,
        };
      });
    }
  };

  const handleNext = () => {
    if (currentIdx + 1 < questions.length) {
      const nextIdx = currentIdx + 1;
      const nextQ = questions[nextIdx];
      setCurrentIdx(nextIdx);
      setGuess(Math.round((nextQ.minGuess + nextQ.maxGuess) / 2 / nextQ.step) * nextQ.step);
      setRevealed(false);
    }
  };

  const startPracticeRound = () => {
    const nextSeed = practiceSeed + 7919;
    const nextQs = generateQuizQuestions(nextSeed);
    setPracticeSeed(nextSeed);
    setMode('practice');
    setQuestions(nextQs);
    setCurrentIdx(0);
    setGuess(Math.round((nextQs[0].minGuess + nextQs[0].maxGuess) / 2 / nextQs[0].step) * nextQs[0].step);
    setRoundResults([]);
    setRevealed(false);
  };

  const startDailyRound = () => {
    const nextQs = generateQuizQuestions(dateKeyToSeed(todayKey));
    setMode('daily');
    setQuestions(nextQs);
    setCurrentIdx(0);
    setGuess(Math.round((nextQs[0].minGuess + nextQs[0].maxGuess) / 2 / nextQs[0].step) * nextQs[0].step);
    setRoundResults([]);
    setRevealed(false);
  };

  const handleShareScore = async () => {
    const playerTag = stats.playerName.trim() ? ` · ${stats.playerName.trim()}` : '';
    const text = [
      `WorldPulse Daily Quiz (${todayKey})${playerTag}`,
      `Score: ${totalScore} / 500 pts · Streak: ${stats.streak} day(s)`,
      roundResults
        .map((r, i) => `Q${i + 1} ${r.question.cityName}: ${r.points}/100`)
        .join(' | '),
      window.location.origin,
    ].join('\n');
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
    setCopiedResult(true);
    setTimeout(() => setCopiedResult(false), 2000);
  };

  const lastResult = revealed ? roundResults[roundResults.length - 1] : null;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14 space-y-10">
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Daily Global Benchmark Challenge · {todayKey}
          </span>
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-700 dark:text-slate-300 font-mono tabular-nums">
            <span>Streak: {stats.streak}</span>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
            <span>Best: {stats.bestScore}/500</span>
            {notificationsSupported && (
              <>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                <button
                  type="button"
                  onClick={handleToggleDailyAlert}
                  disabled={alertBlocked}
                  title={
                    alertBlocked
                      ? 'Notifications are blocked in your browser settings'
                      : alertActive
                        ? 'Turn off daily streak reminder'
                        : 'Get a gentle reminder on open when today’s challenge is waiting'
                  }
                  className={`inline-flex items-center gap-1.5 font-sans font-semibold px-2.5 py-1 rounded-md border transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                    alertActive
                      ? 'border-blue-300 dark:border-blue-700 bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {alertActive ? <Bell className="w-3 h-3" /> : <BellOff className="w-3 h-3" />}
                  <span>
                    {alertBlocked ? 'Alerts Blocked' : alertActive ? 'Daily Alert On' : 'Enable Daily Alert'}
                  </span>
                </button>
              </>
            )}
          </div>
        </div>

        <h1 className="font-serif text-3xl sm:text-5xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
          Guess the Cost
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
          Five rapid rounds testing how well you know real rents, net salaries, groceries, and
          fiber speeds across world capitals.
        </p>

        <div className="inline-flex flex-wrap items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
          <button
            type="button"
            onClick={startDailyRound}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
              mode === 'daily'
                ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-50 shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Today’s Challenge
          </button>
          <button
            type="button"
            onClick={startPracticeRound}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
              mode === 'practice'
                ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-50 shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Practice Round
          </button>
          <button
            type="button"
            onClick={() => setMode('battle')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
              mode === 'battle'
                ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-50 shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            City Battle
          </button>
        </div>
      </section>

      {mode === 'battle' ? (
        <CityBattleGame />
      ) : (
        <>
          {/* Main Quiz Card */}
          <section className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 overflow-hidden">
        {isFinished && (!revealed || currentIdx === questions.length - 1) && roundResults.length === questions.length ? (
          <div className="p-6 sm:p-10 space-y-8">
            <div className="text-center space-y-2 border-b border-slate-200 dark:border-slate-800 pb-6">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {mode === 'daily' ? 'Daily Challenge Complete' : 'Practice Round Complete'}
              </div>
              <div className="font-mono tabular-nums text-5xl font-semibold text-blue-800 dark:text-blue-400">
                {totalScore} <span className="text-xl text-slate-400 dark:text-slate-500 font-normal">/ 500</span>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto pt-1">
                {totalScore >= 400
                  ? 'Sharp global intuition — well ahead of most travelers.'
                  : totalScore >= 260
                    ? 'Solid regional awareness across major cost benchmarks.'
                    : 'Interesting surprises across global hubs — play a practice round to sharpen up.'}
              </p>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {roundResults.map((res, i) => (
                <div
                  key={res.question.id}
                  className="py-3.5 grid grid-cols-1 sm:grid-cols-[1fr_110px_110px_70px] gap-2 items-center text-sm"
                >
                  <div>
                    <div className="font-semibold text-slate-900 dark:text-slate-50">
                      {i + 1}. {res.question.cityName}, {res.question.country}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">{res.question.explanation}</div>
                  </div>
                  <div className="text-xs sm:text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                    You: {formatVal(res.question, res.guess)}
                  </div>
                  <div className="text-xs sm:text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-50">
                    Actual: {formatVal(res.question, res.question.actualValueUSD)}
                  </div>
                  <div className="text-xs sm:text-right font-mono tabular-nums font-semibold text-blue-800 dark:text-blue-400">
                    +{res.points}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleShareScore}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-slate-900 dark:bg-blue-700 hover:bg-blue-800 dark:hover:bg-blue-600 rounded-md cursor-pointer"
              >
                {copiedResult ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedResult ? 'Scorecard Copied' : 'Copy Scorecard'}</span>
              </button>
              <button
                type="button"
                onClick={startPracticeRound}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Play Another Set</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="p-6 sm:p-10 space-y-8">
            {/* Progress Row */}
            <div className="flex items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
              <span>
                Question {currentIdx + 1} of {questions.length}
              </span>
              <span className="font-mono tabular-nums font-medium text-slate-800 dark:text-slate-200">
                Score: {totalScore} pts
              </span>
            </div>

            <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-700 dark:bg-blue-500 transition-all duration-300"
                style={{ width: `${((currentIdx + (revealed ? 1 : 0)) / questions.length) * 100}%` }}
              />
            </div>

            <div className="space-y-2">
              <div className="text-xs font-medium text-blue-800 dark:text-blue-400">
                {currentQuestion.cityName} · {currentQuestion.country}
              </div>
              <h2 className="font-serif text-2xl sm:text-3xl font-medium text-slate-900 dark:text-slate-50 leading-snug">
                {currentQuestion.prompt}
              </h2>
            </div>

            {/* Interactive Slider Input */}
            <div className="space-y-4 pt-2">
              <div className="flex items-baseline justify-between gap-4">
                <span className="text-xs text-slate-500 dark:text-slate-400">Your Estimate ({currentQuestion.unitLabel})</span>
                <span className="font-mono tabular-nums text-3xl font-semibold text-slate-900 dark:text-slate-50">
                  {formatVal(currentQuestion, guess)}
                </span>
              </div>

              <input
                type="range"
                min={currentQuestion.minGuess}
                max={currentQuestion.maxGuess}
                step={currentQuestion.step}
                value={guess}
                disabled={revealed}
                onChange={(e) => setGuess(Number(e.target.value))}
                className="w-full accent-blue-700 dark:accent-blue-500 cursor-pointer disabled:opacity-60"
                aria-label="Estimate value slider"
              />

              <div className="flex justify-between text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                <span>{formatVal(currentQuestion, currentQuestion.minGuess)}</span>
                <span>{formatVal(currentQuestion, currentQuestion.maxGuess)}</span>
              </div>
            </div>

            {/* Reveal Box or Submit Button */}
            {lastResult ? (
              <div className="p-5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-4">
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Actual Benchmark</div>
                    <div className="font-mono tabular-nums text-2xl font-semibold text-slate-900 dark:text-slate-50">
                      {formatVal(currentQuestion, currentQuestion.actualValueUSD)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-slate-500 dark:text-slate-400">Accuracy Points</div>
                    <div
                      className={`font-mono tabular-nums text-2xl font-semibold ${
                        lastResult.points >= 65
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-blue-800 dark:text-blue-400'
                      }`}
                    >
                      +{lastResult.points} / 100
                    </div>
                  </div>
                </div>

                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {currentQuestion.explanation}
                </p>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleNext}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-slate-900 dark:bg-blue-700 hover:bg-blue-800 dark:hover:bg-blue-600 rounded-md cursor-pointer"
                  >
                    <span>
                      {currentIdx + 1 === questions.length ? 'View Scorecard' : 'Next Question'}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleSubmitGuess}
                  className="px-6 py-2.5 text-xs font-semibold text-white bg-slate-900 dark:bg-blue-700 hover:bg-blue-800 dark:hover:bg-blue-600 rounded-md transition-colors cursor-pointer"
                >
                  Lock Estimate
                </button>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Personal Top Runs (Saved in this Browser) */}
      <section className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 p-6 space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-serif text-xl font-semibold text-slate-900 dark:text-slate-50">Your Top Runs</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Saved locally in this browser across daily and practice rounds.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="quiz-player-name" className="text-xs text-slate-600 dark:text-slate-300">
              Name on scorecard
            </label>
            <input
              id="quiz-player-name"
              type="text"
              maxLength={24}
              placeholder="Optional"
              value={stats.playerName}
              onChange={(e) => setStats((prev) => ({ ...prev, playerName: e.target.value }))}
              className="w-32 h-8 px-2.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-700 dark:focus:ring-blue-500"
            />
          </div>
        </div>

        {stats.history.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center border border-dashed border-slate-200 dark:border-slate-700 rounded-lg">
            Finish a 5-round set to record your first personal high score here.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
            {stats.history.map((entry, idx) => (
              <div key={entry.id} className="py-2.5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="font-mono tabular-nums text-xs text-slate-400 dark:text-slate-500 w-5">
                    {idx + 1}.
                  </span>
                  <div>
                    <div className="font-medium text-slate-900 dark:text-slate-50 text-xs">{entry.player}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {entry.dateKey} · {entry.mode === 'daily' ? 'Daily Challenge' : 'Practice'}
                    </div>
                  </div>
                </div>
                <span className="font-mono tabular-nums text-sm font-semibold text-blue-800 dark:text-blue-400">
                  {entry.score} / 500
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
        </>
      )}
    </div>
  );
}
