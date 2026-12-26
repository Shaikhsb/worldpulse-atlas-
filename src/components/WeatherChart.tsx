import { CityData } from '../data/cities';
import { getCityClimate, MONTH_LABELS } from '../data/enrichment';
import { convertTemp, TempUnit } from '../utils/economics';

interface WeatherChartProps {
  city: CityData;
  tempUnit?: TempUnit;
}

export function WeatherChart({ city, tempUnit = 'C' }: WeatherChartProps) {
  const climate = getCityClimate(city);
  const w = 420;
  const h = 155;
  const padL = 28;
  const padR = 12;
  const padT = 18;
  const padB = 26;
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;

  const maxTemp = Math.max(...climate.monthlyHighC, 30);
  const minTemp = Math.min(...climate.monthlyHighC, 0);
  const tempRange = Math.max(10, maxTemp - minTemp);

  const maxRain = Math.max(...climate.monthlyRainMm, 80);

  const xStep = innerW / 12;
  const points = climate.monthlyHighC
    .map((t, i) => {
      const x = padL + i * xStep + xStep / 2;
      const y = padT + innerH - ((t - minTemp) / tempRange) * innerH;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div className="space-y-3">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          12-Month Climate Profile
        </h3>
        <span className="text-xs font-medium text-blue-800 dark:text-blue-400">
          Best: {climate.bestMonths}
        </span>
      </div>

      <div className="border border-slate-200 dark:border-slate-800 rounded-lg bg-slate-50/50 dark:bg-slate-950/60 p-3">
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto block" role="img" aria-label={`Monthly temperature and rainfall chart for ${city.name}`}>
          {/* Horizontal grid reference */}
          {[0, 0.5, 1].map((frac) => {
            const y = padT + innerH - frac * innerH;
            const tempVal = convertTemp(minTemp + frac * tempRange, tempUnit);
            return (
              <g key={frac}>
                <line x1={padL} y1={y} x2={w - padR} y2={y} className="stroke-slate-200 dark:stroke-slate-800" strokeWidth={0.8} />
                <text x={padL - 5} y={y + 3} fontSize="8.5" textAnchor="end" className="fill-slate-500 dark:fill-slate-400" fontFamily="IBM Plex Mono, monospace">
                  {tempVal}°
                </text>
              </g>
            );
          })}

          {/* Rainfall Bars */}
          {climate.monthlyRainMm.map((rain, i) => {
            const barH = (rain / maxRain) * (innerH * 0.58);
            const x = padL + i * xStep + xStep * 0.24;
            const y = padT + innerH - barH;
            return (
              <rect
                key={`r-${i}`}
                x={x}
                y={y}
                width={xStep * 0.52}
                height={Math.max(1, barH)}
                rx={1.5}
                className="fill-slate-300 dark:fill-slate-700"
              />
            );
          })}

          {/* High Temperature Line */}
          <polyline
            fill="none"
            className="stroke-blue-700 dark:stroke-blue-400"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            points={points}
          />

          {/* Dots & Month Labels */}
          {climate.monthlyHighC.map((t, i) => {
            const x = padL + i * xStep + xStep / 2;
            const y = padT + innerH - ((t - minTemp) / tempRange) * innerH;
            return (
              <g key={`p-${i}`}>
                <circle cx={x} cy={y} r={2.3} className="fill-blue-700 dark:fill-blue-400 stroke-white dark:stroke-slate-950" strokeWidth={0.8} />
                <text x={x} y={h - 7} fontSize="8.5" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400">
                  {MONTH_LABELS[i]}
                </text>
              </g>
            );
          })}
        </svg>

        <div className="flex items-center justify-between gap-3 pt-2 text-[11px] text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block w-3 h-0.5 bg-blue-700 dark:bg-blue-400" />
              Avg high (°{tempUnit})
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block w-2.5 h-2.5 bg-slate-300 dark:bg-slate-700 rounded-[1px]" />
              Rainfall (mm)
            </span>
          </div>
          <span>{climate.climateTag}</span>
        </div>
      </div>
    </div>
  );
}
