import { CITIES, CityData } from '../data/cities';

export type LifestyleTier = 'lean' | 'standard' | 'comfortable';
export type HouseholdType = 'solo' | 'couple' | 'family';

export interface CurrencyMeta {
  code: string;
  symbol: string;
  name: string;
  defaultRatePerUSD: number;
}

export const CURRENCIES: CurrencyMeta[] = [
  { code: 'USD', symbol: '$', name: 'US Dollar', defaultRatePerUSD: 1 },
  { code: 'EUR', symbol: '€', name: 'Euro', defaultRatePerUSD: 0.92 },
  { code: 'GBP', symbol: '£', name: 'British Pound', defaultRatePerUSD: 0.79 },
  { code: 'AED', symbol: 'AED ', name: 'UAE Dirham', defaultRatePerUSD: 3.67 },
  { code: 'SAR', symbol: 'SAR ', name: 'Saudi Riyal', defaultRatePerUSD: 3.75 },
  { code: 'QAR', symbol: 'QAR ', name: 'Qatari Riyal', defaultRatePerUSD: 3.64 },
  { code: 'CHF', symbol: 'CHF ', name: 'Swiss Franc', defaultRatePerUSD: 0.88 },
  { code: 'CAD', symbol: 'C$', name: 'Canadian Dollar', defaultRatePerUSD: 1.38 },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar', defaultRatePerUSD: 1.52 },
  { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar', defaultRatePerUSD: 1.34 },
  { code: 'JPY', symbol: '¥', name: 'Japanese Yen', defaultRatePerUSD: 151 },
  { code: 'MYR', symbol: 'RM', name: 'Malaysian Ringgit', defaultRatePerUSD: 4.45 },
  { code: 'THB', symbol: '฿', name: 'Thai Baht', defaultRatePerUSD: 34.5 },
  { code: 'TRY', symbol: '₺', name: 'Turkish Lira', defaultRatePerUSD: 34.8 },
  { code: 'MXN', symbol: 'MX$', name: 'Mexican Peso', defaultRatePerUSD: 20.1 },
  { code: 'BRL', symbol: 'R$', name: 'Brazilian Real', defaultRatePerUSD: 5.85 },
  { code: 'PKR', symbol: 'PKR ', name: 'Pakistani Rupee', defaultRatePerUSD: 278 },
  { code: 'INR', symbol: '₹', name: 'Indian Rupee', defaultRatePerUSD: 84.4 },
];

export type TempUnit = 'C' | 'F';

export function convertTemp(tempC: number, unit: TempUnit): number {
  return unit === 'F' ? Math.round(tempC * 1.8 + 32) : Math.round(tempC);
}

export function formatTemp(tempC: number, unit: TempUnit, withUnit = true): string {
  const val = convertTemp(tempC, unit);
  return withUnit ? `${val}°${unit}` : `${val}°`;
}

export const DEFAULT_FX_RATES: Record<string, number> = Object.fromEntries(
  CURRENCIES.map((c) => [c.code, c.defaultRatePerUSD]),
);

const TIER_MULTIPLIERS: Record<LifestyleTier, number> = {
  lean: 0.82,
  standard: 1.0,
  comfortable: 1.35,
};

export interface BasketBreakdownUSD {
  housing: number;
  groceries: number;
  dining: number;
  transit: number;
  utilitiesInternet: number;
  healthFitness: number;
  childcare: number;
  total: number;
}

export function computeMonthlyBasketUSD(
  city: CityData,
  tier: LifestyleTier,
  household: HouseholdType,
  preferOutsideCenter = false,
): BasketBreakdownUSD {
  const m = TIER_MULTIPLIERS[tier];
  const baseRent = preferOutsideCenter ? city.costs.rentOutside1BR : city.costs.rentCenter1BR;

  const housingFactor = household === 'solo' ? 1.0 : household === 'couple' ? 1.25 : 1.75;
  const foodFactor = household === 'solo' ? 1.0 : household === 'couple' ? 1.8 : 2.9;
  const transitFactor = household === 'solo' ? 1.0 : household === 'couple' ? 1.8 : 2.5;
  const utilFactor = household === 'solo' ? 1.0 : household === 'couple' ? 1.18 : 1.45;
  const healthFactor = household === 'solo' ? 1.0 : household === 'couple' ? 1.9 : 2.7;

  const housing = Math.round(baseRent * housingFactor * (tier === 'lean' ? 0.88 : tier === 'comfortable' ? 1.28 : 1));
  const groceries = Math.round(city.costs.groceries * foodFactor * m);
  const dining = Math.round(city.costs.dining * (household === 'solo' ? 1.0 : household === 'couple' ? 1.65 : 2.2) * m);
  const transit = Math.round(city.costs.transit * transitFactor * (tier === 'comfortable' ? 1.4 : 1));
  const utilitiesInternet = Math.round(city.costs.utilitiesInternet * utilFactor * (tier === 'comfortable' ? 1.12 : 1));
  const healthFitness = Math.round(city.costs.healthFitness * healthFactor * m);
  const childcare = household === 'family' ? Math.round(city.costs.childcare * (tier === 'lean' ? 0.85 : tier === 'comfortable' ? 1.25 : 1)) : 0;

  const total = housing + groceries + dining + transit + utilitiesInternet + healthFitness + childcare;

  return {
    housing,
    groceries,
    dining,
    transit,
    utilitiesInternet,
    healthFitness,
    childcare,
    total,
  };
}

const NYC_REF = CITIES.find((c) => c.id === 'new-york')!;
const NYC_STANDARD_SOLO = computeMonthlyBasketUSD(NYC_REF, 'standard', 'solo').total;

export function getCostIndexNYC100(city: CityData): number {
  const total = computeMonthlyBasketUSD(city, 'standard', 'solo').total;
  return Math.round((total / NYC_STANDARD_SOLO) * 1000) / 10;
}

export function getRentIndexNYC100(city: CityData): number {
  return Math.round((city.costs.rentCenter1BR / NYC_REF.costs.rentCenter1BR) * 1000) / 10;
}

export function getLocalPurchasingPowerRatio(city: CityData): number {
  const basket = computeMonthlyBasketUSD(city, 'standard', 'solo').total;
  return Math.round((city.avgNetSalaryUSD / basket) * 100) / 100;
}

export function computeNetMonthlySavingsUSD(
  city: CityData,
  grossAnnualIncomeUSD: number,
  tier: LifestyleTier,
  household: HouseholdType,
  preferOutsideCenter = false,
  taxRateOverride?: number,
): {
  netMonthlyIncomeUSD: number;
  monthlyCostUSD: number;
  monthlySavingsUSD: number;
  savingsRatePct: number;
  rentUSD: number;
  rentShareOfNetPct: number;
  effectiveTaxRateUsed: number;
} {
  const effectiveTaxRateUsed =
    typeof taxRateOverride === 'number' && Number.isFinite(taxRateOverride)
      ? Math.min(0.65, Math.max(0, taxRateOverride))
      : city.effectiveTaxRate;
  const netMonthlyIncomeUSD = (grossAnnualIncomeUSD * (1 - effectiveTaxRateUsed)) / 12;
  const basket = computeMonthlyBasketUSD(city, tier, household, preferOutsideCenter);
  const monthlyCostUSD = basket.total;
  const monthlySavingsUSD = netMonthlyIncomeUSD - monthlyCostUSD;
  const savingsRatePct = netMonthlyIncomeUSD > 0 ? (monthlySavingsUSD / netMonthlyIncomeUSD) * 100 : 0;
  const rentShareOfNetPct = netMonthlyIncomeUSD > 0 ? (basket.housing / netMonthlyIncomeUSD) * 100 : 0;

  return {
    netMonthlyIncomeUSD,
    monthlyCostUSD,
    monthlySavingsUSD,
    savingsRatePct,
    rentUSD: basket.housing,
    rentShareOfNetPct,
    effectiveTaxRateUsed,
  };
}

export function formatMoney(
  amountUSD: number,
  currencyCode: string,
  fxRates: Record<string, number>,
  options?: { compact?: boolean; signed?: boolean },
): string {
  const meta = CURRENCIES.find((c) => c.code === currencyCode) ?? CURRENCIES[0];
  const rate = fxRates[currencyCode] ?? meta.defaultRatePerUSD;
  const converted = amountUSD * rate;
  const abs = Math.abs(converted);

  let formatted: string;
  if (options?.compact && abs >= 1000) {
    if (abs >= 1_000_000) {
      formatted = `${(abs / 1_000_000).toFixed(2)}M`;
    } else {
      formatted = `${(abs / 1000).toFixed(abs >= 100_000 ? 0 : 1)}k`;
    }
  } else {
    formatted = Math.round(abs).toLocaleString('en-US');
  }

  const sign = converted < 0 ? '-' : options?.signed && converted > 0 ? '+' : '';
  return `${sign}${meta.symbol}${formatted}`;
}

export function formatPctDelta(targetVal: number, baseVal: number): string {
  if (baseVal === 0) return '0%';
  const pct = ((targetVal - baseVal) / baseVal) * 100;
  const rounded = Math.round(pct);
  if (rounded === 0) return '0% equal';
  return rounded > 0 ? `+${rounded}% higher` : `${rounded}% lower`;
}

export function getLocalTimeFormatted(timezone: string, date: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(date);
  } catch {
    return '--:--';
  }
}

export function getLocalTimeWithSeconds(timezone: string, date: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(date);
  } catch {
    return '--:--:--';
  }
}

export function getLocalHourFloat(timezone: string, date: Date = new Date()): number {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      hour: 'numeric',
      minute: 'numeric',
      hour12: false,
    }).formatToParts(date);
    const h = Number(parts.find((p) => p.type === 'hour')?.value ?? 0) % 24;
    const m = Number(parts.find((p) => p.type === 'minute')?.value ?? 0);
    return h + m / 60;
  } catch {
    return 12;
  }
}

export function isDaylightLocal(timezone: string, date: Date = new Date()): boolean {
  const h = getLocalHourFloat(timezone, date);
  return h >= 6 && h < 19;
}

export function getUtcOffsetHours(timezone: string, date: Date = new Date()): number {
  try {
    const localStr = date.toLocaleString('en-US', { timeZone: timezone });
    const utcStr = date.toLocaleString('en-US', { timeZone: 'UTC' });
    const diffMs = new Date(localStr).getTime() - new Date(utcStr).getTime();
    return Math.round((diffMs / 3600000) * 2) / 2;
  } catch {
    return 0;
  }
}

export function formatUtcOffset(timezone: string, date: Date = new Date()): string {
  const hrs = getUtcOffsetHours(timezone, date);
  const sign = hrs >= 0 ? '+' : '-';
  const abs = Math.abs(hrs);
  const whole = Math.floor(abs);
  const mins = Math.round((abs - whole) * 60);
  return mins === 0 ? `UTC${sign}${whole}` : `UTC${sign}${whole}:${String(mins).padStart(2, '0')}`;
}

export function exportCitiesToCSV(cities: CityData[], currencyCode: string, fxRates: Record<string, number>): void {
  const rate = fxRates[currencyCode] ?? 1;
  const headers = [
    'City',
    'Country',
    'Region',
    'Cost Index (NYC=100)',
    `1BR Center Rent (${currencyCode})`,
    `Standard Monthly Solo Cost (${currencyCode})`,
    `Avg Net Monthly Salary (${currencyCode})`,
    'Effective Tax Rate (%)',
    'Local Purchasing Power Ratio',
    'Broadband (Mbps)',
    'Safety Index',
    'Avg Temp (C)',
    'Timezone',
  ];

  const rows = cities.map((c) => {
    const basket = computeMonthlyBasketUSD(c, 'standard', 'solo').total;
    return [
      `"${c.name}"`,
      `"${c.country}"`,
      `"${c.region}"`,
      getCostIndexNYC100(c),
      Math.round(c.costs.rentCenter1BR * rate),
      Math.round(basket * rate),
      Math.round(c.avgNetSalaryUSD * rate),
      Math.round(c.effectiveTaxRate * 100),
      getLocalPurchasingPowerRatio(c),
      c.broadbandMbps,
      c.safetyIndex,
      c.avgTempC,
      `"${c.timezone}"`,
    ].join(',');
  });

  const csvContent = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `worldpulse-atlas-rankings-${currencyCode.toLowerCase()}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
