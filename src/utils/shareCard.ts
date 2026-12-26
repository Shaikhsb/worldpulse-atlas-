import { CityData } from '../data/cities';
import {
  HouseholdType,
  LifestyleTier,
  computeMonthlyBasketUSD,
  computeNetMonthlySavingsUSD,
  formatMoney,
} from './economics';

export interface ShareCardInput {
  baseCity: CityData;
  targetCity: CityData;
  grossAnnualIncomeUSD: number;
  currency: string;
  fxRates: Record<string, number>;
  tier: LifestyleTier;
  household: HouseholdType;
  outsideCenter: boolean;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function renderComparisonCardDataUrl(input: ShareCardInput): string | null {
  try {
    const { baseCity, targetCity, grossAnnualIncomeUSD, currency, fxRates, tier, household, outsideCenter } = input;
    const W = 1200;
    const H = 630;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const baseBasket = computeMonthlyBasketUSD(baseCity, tier, household, outsideCenter);
    const targetBasket = computeMonthlyBasketUSD(targetCity, tier, household, outsideCenter);
    const baseFin = computeNetMonthlySavingsUSD(baseCity, grossAnnualIncomeUSD, tier, household, outsideCenter);
    const targetFin = computeNetMonthlySavingsUSD(targetCity, grossAnnualIncomeUSD, tier, household, outsideCenter);

    const monthlyDiffUSD = targetFin.monthlySavingsUSD - baseFin.monthlySavingsUSD;
    const fiveYearDiffUSD = monthlyDiffUSD * 60;
    const betterCity = monthlyDiffUSD >= 0 ? targetCity : baseCity;
    const costPctDiff = Math.round(((targetBasket.total - baseBasket.total) / Math.max(1, baseBasket.total)) * 100);

    // Rich editorial navy background gradient
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#020617');
    bg.addColorStop(0.55, '#0f172a');
    bg.addColorStop(1, '#172554');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle cartographic grid lines
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
    ctx.lineWidth = 1;
    for (let x = 80; x < W; x += 120) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 90; y < H; y += 110) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // Subtle blue accent rule at top
    ctx.fillStyle = '#3b82f6';
    ctx.fillRect(0, 0, W, 6);

    // Header brand line
    ctx.fillStyle = '#93c5fd';
    ctx.font = '600 18px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('WORLDPULSE ATLAS · COST & WEALTH COMPARISON', 64, 70);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '500 18px "IBM Plex Mono", monospace';
    const metaRight = `${tier.toUpperCase()} · ${household.toUpperCase()} · ${formatMoney(grossAnnualIncomeUSD, currency, fxRates)}/YR`;
    ctx.textAlign = 'right';
    ctx.fillText(metaRight, W - 64, 70);
    ctx.textAlign = 'left';

    // City vs City title
    ctx.fillStyle = '#f8fafc';
    ctx.font = '600 58px Georgia, "Fraunces", serif';
    ctx.fillText(`${baseCity.name}  vs  ${targetCity.name}`, 64, 152);

    // Big headline verdict
    ctx.fillStyle = '#34d399';
    ctx.font = '600 32px "Plus Jakarta Sans", system-ui, sans-serif';
    const verdict =
      Math.abs(monthlyDiffUSD) < 25
        ? 'Both cities leave roughly equal savings each month.'
        : `${betterCity.name} saves +${formatMoney(Math.abs(monthlyDiffUSD), currency, fxRates)}/mo  (${formatMoney(Math.abs(fiveYearDiffUSD), currency, fxRates, { compact: true })} over 5 yrs)`;
    ctx.fillText(verdict, 64, 210);

    // Two comparison cards
    const cardY = 262;
    const cardH = 264;
    const cardW = 516;

    const drawCityCard = (
      x: number,
      city: CityData,
      basketTotal: number,
      fin: ReturnType<typeof computeNetMonthlySavingsUSD>,
      isWinner: boolean,
    ) => {
      drawRoundedRect(ctx, x, cardY, cardW, cardH, 16);
      ctx.fillStyle = isWinner ? 'rgba(30, 58, 138, 0.38)' : 'rgba(15, 23, 42, 0.72)';
      ctx.fill();
      ctx.strokeStyle = isWinner ? '#60a5fa' : 'rgba(148, 163, 184, 0.28)';
      ctx.lineWidth = isWinner ? 2 : 1;
      ctx.stroke();

      ctx.fillStyle = '#94a3b8';
      ctx.font = '500 17px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(`${city.country} · ${city.region}`, x + 32, cardY + 42);

      ctx.fillStyle = '#ffffff';
      ctx.font = '600 34px Georgia, "Fraunces", serif';
      ctx.fillText(city.name, x + 32, cardY + 86);

      if (isWinner && Math.abs(monthlyDiffUSD) >= 25) {
        ctx.fillStyle = '#34d399';
        ctx.font = '600 15px "IBM Plex Mono", monospace';
        ctx.textAlign = 'right';
        ctx.fillText('HIGHER SAVINGS', x + cardW - 32, cardY + 42);
        ctx.textAlign = 'left';
      }

      // Metric rows
      const drawMetric = (label: string, val: string, ry: number, color = '#f1f5f9') => {
        ctx.fillStyle = '#94a3b8';
        ctx.font = '500 17px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.fillText(label, x + 32, ry);
        ctx.fillStyle = color;
        ctx.font = '600 22px "IBM Plex Mono", monospace';
        ctx.textAlign = 'right';
        ctx.fillText(val, x + cardW - 32, ry);
        ctx.textAlign = 'left';
      };

      drawMetric('Monthly Living Cost', formatMoney(basketTotal, currency, fxRates), cardY + 140);
      drawMetric('Approx. Tax · Rent %', `${Math.round(city.effectiveTaxRate * 100)}% · ${Math.round(fin.rentShareOfNetPct)}% net`, cardY + 186, '#cbd5e1');
      drawMetric(
        'Est. Monthly Savings',
        formatMoney(fin.monthlySavingsUSD, currency, fxRates, { signed: true }),
        cardY + 234,
        fin.monthlySavingsUSD >= 0 ? '#34d399' : '#f87171',
      );
    };

    drawCityCard(64, baseCity, baseBasket.total, baseFin, monthlyDiffUSD < 0);
    drawCityCard(64 + cardW + 40, targetCity, targetBasket.total, targetFin, monthlyDiffUSD >= 0);

    // Footer bar
    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 17px "Plus Jakarta Sans", system-ui, sans-serif';
    const costNote =
      costPctDiff === 0
        ? `Living costs are equal between ${baseCity.name} and ${targetCity.name}.`
        : `${targetCity.name} living costs are ${Math.abs(costPctDiff)}% ${costPctDiff > 0 ? 'higher' : 'lower'} than ${baseCity.name}.`;
    ctx.fillText(costNote, 64, 582);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#60a5fa';
    ctx.font = '600 17px "IBM Plex Mono", monospace';
    ctx.fillText('worldpulse atlas', W - 64, 582);
    ctx.textAlign = 'left';

    return canvas.toDataURL('image/png');
  } catch {
    return null;
  }
}
