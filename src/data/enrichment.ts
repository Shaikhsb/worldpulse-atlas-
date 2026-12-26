import { CITIES, CityData } from './cities';

export const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;

export interface CityClimateProfile {
  monthlyHighC: number[];
  monthlyRainMm: number[];
  bestMonths: string;
  climateTag: string;
}

export type VisaTrack = 'nomad' | 'low-tax' | 'skilled';

export interface CityVisaProfile {
  pathway: string;
  summary: string;
  typicalDepositMonths: number;
  estSetupFlightUSD: number;
  checklistNote: string;
  visaTrack: VisaTrack;
  remoteFriendly: boolean;
  lowTaxFriendly: boolean;
}

const CUSTOM_CLIMATE: Record<string, CityClimateProfile> = {
  'new-york': {
    monthlyHighC: [4, 6, 10, 17, 22, 27, 30, 29, 25, 18, 12, 6],
    monthlyRainMm: [92, 78, 108, 105, 102, 112, 116, 112, 108, 98, 90, 96],
    bestMonths: 'May–Jun & Sep–Oct',
    climateTag: 'Four-Season Continental',
  },
  'san-francisco': {
    monthlyHighC: [14, 16, 17, 18, 19, 21, 21, 22, 23, 21, 17, 14],
    monthlyRainMm: [110, 104, 82, 38, 15, 4, 1, 2, 6, 28, 68, 106],
    bestMonths: 'Sep–Nov & Apr–May',
    climateTag: 'Cool Coastal Mediterranean',
  },
  london: {
    monthlyHighC: [8, 9, 12, 15, 18, 21, 24, 23, 20, 16, 11, 9],
    monthlyRainMm: [58, 45, 44, 46, 52, 50, 48, 52, 52, 68, 62, 56],
    bestMonths: 'May–Sep',
    climateTag: 'Temperate Maritime',
  },
  zurich: {
    monthlyHighC: [3, 5, 10, 15, 19, 23, 25, 24, 20, 14, 8, 4],
    monthlyRainMm: [65, 62, 74, 86, 118, 128, 126, 124, 96, 86, 78, 82],
    bestMonths: 'Jun–Sep',
    climateTag: 'Alpine Lake Temperate',
  },
  lisbon: {
    monthlyHighC: [15, 16, 19, 20, 23, 26, 28, 28, 26, 22, 18, 15],
    monthlyRainMm: [98, 82, 55, 62, 52, 16, 4, 6, 32, 88, 108, 116],
    bestMonths: 'Apr–Jun & Sep–Oct',
    climateTag: 'Sunny Atlantic Mediterranean',
  },
  dubai: {
    monthlyHighC: [24, 26, 29, 33, 38, 40, 41, 41, 39, 35, 31, 26],
    monthlyRainMm: [14, 22, 20, 8, 1, 0, 0, 0, 0, 1, 4, 15],
    bestMonths: 'Nov–Mar',
    climateTag: 'Arid Subtropical Desert',
  },
  tokyo: {
    monthlyHighC: [10, 11, 14, 19, 23, 26, 30, 31, 27, 22, 17, 12],
    monthlyRainMm: [54, 58, 114, 128, 140, 168, 154, 164, 212, 205, 92, 52],
    bestMonths: 'Mar–May & Oct–Nov',
    climateTag: 'Humid Subtropical',
  },
  singapore: {
    monthlyHighC: [30, 31, 32, 32, 32, 32, 31, 31, 31, 31, 31, 30],
    monthlyRainMm: [232, 155, 180, 192, 172, 162, 158, 170, 165, 192, 250, 286],
    bestMonths: 'Feb–Apr & Jul–Aug',
    climateTag: 'Equatorial Tropical',
  },
  bangkok: {
    monthlyHighC: [32, 33, 34, 35, 34, 33, 33, 33, 32, 32, 32, 31],
    monthlyRainMm: [14, 24, 36, 76, 202, 158, 168, 208, 322, 232, 48, 12],
    bestMonths: 'Nov–Feb',
    climateTag: 'Tropical Monsoon',
  },
  karachi: {
    monthlyHighC: [26, 28, 31, 34, 35, 35, 33, 32, 32, 34, 31, 27],
    monthlyRainMm: [6, 8, 6, 3, 2, 12, 78, 56, 18, 2, 2, 4],
    bestMonths: 'Nov–Feb',
    climateTag: 'Coastal Arid Warm',
  },
  lahore: {
    monthlyHighC: [19, 22, 28, 34, 39, 40, 36, 35, 35, 32, 26, 21],
    monthlyRainMm: [22, 28, 38, 18, 22, 40, 178, 162, 58, 10, 4, 10],
    bestMonths: 'Oct–Nov & Feb–Mar',
    climateTag: 'Semi-Arid Four-Season',
  },
  sydney: {
    monthlyHighC: [26, 26, 25, 22, 19, 17, 16, 18, 20, 22, 24, 25],
    monthlyRainMm: [102, 118, 130, 126, 118, 132, 96, 80, 68, 76, 84, 78],
    bestMonths: 'Sep–Nov & Mar–May',
    climateTag: 'Temperate Coastal (South)',
  },
  'cape-town': {
    monthlyHighC: [26, 27, 25, 23, 20, 18, 17, 18, 19, 21, 23, 25],
    monthlyRainMm: [15, 16, 20, 42, 72, 95, 86, 78, 44, 32, 20, 18],
    bestMonths: 'Nov–Mar',
    climateTag: 'Southern Mediterranean',
  },
};

export function getCityClimate(city: CityData): CityClimateProfile {
  if (CUSTOM_CLIMATE[city.id]) return CUSTOM_CLIMATE[city.id];

  // Calibrated curve from latitude + annual mean temp for remaining cities
  const isSouth = city.lat < -5;
  const isTropical = Math.abs(city.lat) < 20;
  const base = city.avgTempC;
  const amplitude = isTropical ? 2.5 : Math.min(13, Math.max(4, Math.abs(city.lat) * 0.24));

  const monthlyHighC = MONTH_LABELS.map((_, idx) => {
    const phase = isSouth ? idx + 6 : idx;
    const swing = -Math.cos(((phase + 0.3) / 12) * Math.PI * 2) * amplitude;
    return Math.round(base + 4 + swing);
  });

  const monthlyRainMm = MONTH_LABELS.map((_, idx) => {
    if (isTropical) {
      const monsoonPeak = isSouth ? 1 : 7;
      const dist = Math.min(Math.abs(idx - monsoonPeak), 12 - Math.abs(idx - monsoonPeak));
      return Math.round(Math.max(18, 220 - dist * 34));
    }
    if (city.region === 'Middle East') {
      return idx <= 2 || idx === 11 ? 16 : 3;
    }
    return Math.round(52 + Math.sin((idx / 12) * Math.PI * 2) * 26);
  });

  const bestMonths = isTropical
    ? isSouth
      ? 'May–Oct'
      : 'Nov–Mar'
    : isSouth
      ? 'Oct–Apr'
      : city.region === 'Middle East'
        ? 'Nov–Mar'
        : 'Apr–Jun & Sep–Oct';

  return {
    monthlyHighC,
    monthlyRainMm,
    bestMonths,
    climateTag: isTropical ? 'Tropical Warm' : isSouth ? 'Southern Temperate' : 'Four-Season Temperate',
  };
}

const VISA_BY_ID: Record<string, Partial<CityVisaProfile>> = {
  lisbon: { pathway: 'D8 Digital Nomad / D7 Passive', summary: 'Residency visa for remote workers earning above ~4× Portuguese minimum wage.', typicalDepositMonths: 2, estSetupFlightUSD: 950, remoteFriendly: true, visaTrack: 'nomad' },
  porto: { pathway: 'D8 Digital Nomad / D7 Passive', summary: 'Same Portuguese remote-work residency with noticeably lower housing thresholds than Lisbon.', typicalDepositMonths: 2, estSetupFlightUSD: 950, remoteFriendly: true, visaTrack: 'nomad' },
  madrid: { pathway: 'Spain Digital Nomad Visa', summary: 'Tax-advantaged remote residency open to non-EU employees and freelancers.', typicalDepositMonths: 2, estSetupFlightUSD: 920, remoteFriendly: true, visaTrack: 'nomad' },
  barcelona: { pathway: 'Spain Digital Nomad Visa', summary: 'Non-EU remote worker residency eligible for Beckham Law flat tax election.', typicalDepositMonths: 2, estSetupFlightUSD: 930, remoteFriendly: true, visaTrack: 'nomad' },
  valencia: { pathway: 'Spain Digital Nomad Visa', summary: 'Accessible remote residency track popular with coastal families and freelancers.', typicalDepositMonths: 2, estSetupFlightUSD: 930, remoteFriendly: true, visaTrack: 'nomad' },
  tallinn: { pathway: 'Estonia Digital Nomad / E-Residency', summary: '1-year remote worker visa plus streamlined digital company incorporation.', typicalDepositMonths: 2, estSetupFlightUSD: 940, remoteFriendly: true, visaTrack: 'nomad' },
  tbilisi: { pathway: 'Remotely from Georgia / 1% IE Tax', summary: 'Long visa-free stays paired with Georgia’s 1% small-business foreign income regime.', typicalDepositMonths: 1, estSetupFlightUSD: 1020, remoteFriendly: true, lowTaxFriendly: true, visaTrack: 'nomad' },
  athens: { pathway: 'Greece Digital Nomad Visa', summary: 'Remote worker permit offering multi-year residency options for non-EU earners.', typicalDepositMonths: 2, estSetupFlightUSD: 960, remoteFriendly: true, visaTrack: 'nomad' },
  budapest: { pathway: 'Hungary White Card', summary: 'Dedicated 1-to-2 year residency card for salaried non-EU remote professionals.', typicalDepositMonths: 2, estSetupFlightUSD: 920, remoteFriendly: true, visaTrack: 'nomad' },
  dubai: { pathway: 'Virtual Working / Golden Visa', summary: '1-year remote work residency or 10-year investor/talent permit with 0% income tax.', typicalDepositMonths: 1, estSetupFlightUSD: 1100, remoteFriendly: true, lowTaxFriendly: true, visaTrack: 'low-tax' },
  'abu-dhabi': { pathway: 'UAE Virtual Work / Golden Visa', summary: '0% personal income tax residency backed by corporate and remote-work visas.', typicalDepositMonths: 1, estSetupFlightUSD: 1100, remoteFriendly: true, lowTaxFriendly: true, visaTrack: 'low-tax' },
  riyadh: { pathway: 'Premium Residency / Work Permit', summary: 'Employer-sponsored or specialized investor residency with 0% personal income tax.', typicalDepositMonths: 1, estSetupFlightUSD: 1150, lowTaxFriendly: true, visaTrack: 'low-tax' },
  jeddah: { pathway: 'Premium Residency / Work Permit', summary: 'Sponsored corporate or investor residency with 0% personal income tax on the Red Sea.', typicalDepositMonths: 1, estSetupFlightUSD: 1140, lowTaxFriendly: true, visaTrack: 'low-tax' },
  doha: { pathway: 'Work / Investor Residency', summary: 'Sponsored corporate residency with streamlined banking and 0% tax.', typicalDepositMonths: 1, estSetupFlightUSD: 1120, lowTaxFriendly: true, visaTrack: 'low-tax' },
  muscat: { pathway: 'Work / Investor Residency', summary: 'Long-stay sponsored or property residency with 0% personal income tax.', typicalDepositMonths: 1, estSetupFlightUSD: 1140, lowTaxFriendly: true, visaTrack: 'low-tax' },
  singapore: { pathway: 'Employment Pass / ONE Pass', summary: 'Points-based high-skill work pass aligned to sector salary benchmarks.', typicalDepositMonths: 2, estSetupFlightUSD: 1400, lowTaxFriendly: true, visaTrack: 'skilled' },
  tokyo: { pathway: 'Highly Skilled / Digital Nomad', summary: '6-month remote worker status plus fast-track points residency for specialists.', typicalDepositMonths: 3, estSetupFlightUSD: 1350, remoteFriendly: true, visaTrack: 'nomad' },
  fukuoka: { pathway: 'Startup Visa / Digital Nomad', summary: 'Municipal startup sponsorship track alongside Japan’s 6-month remote worker status.', typicalDepositMonths: 2, estSetupFlightUSD: 1320, remoteFriendly: true, visaTrack: 'nomad' },
  london: { pathway: 'Skilled Worker / Global Talent', summary: 'Sponsored employment or endorsed tech/research talent visa pathway.', typicalDepositMonths: 1.5, estSetupFlightUSD: 880, visaTrack: 'skilled' },
  zurich: { pathway: 'Swiss Permit B / L', summary: 'Quota-based employment residence for specialized EU and non-EU professionals.', typicalDepositMonths: 3, estSetupFlightUSD: 980, visaTrack: 'skilled' },
  berlin: { pathway: 'EU Blue Card / Opportunity Card', summary: 'Points-based job seeker card and fast-track salaried tech residency.', typicalDepositMonths: 3, estSetupFlightUSD: 900, visaTrack: 'skilled' },
  bangkok: { pathway: 'DTV (Destination Thailand Visa)', summary: '5-year multiple-entry visa designed for remote workers and long stays.', typicalDepositMonths: 2, estSetupFlightUSD: 1150, remoteFriendly: true, visaTrack: 'nomad' },
  'chiang-mai': { pathway: 'DTV (Destination Thailand Visa)', summary: '5-year remote-worker visa ideal for low-cost northern Thailand stays.', typicalDepositMonths: 1.5, estSetupFlightUSD: 1180, remoteFriendly: true, lowTaxFriendly: true, visaTrack: 'nomad' },
  'da-nang': { pathway: 'Long-Stay E-Visa / Business Track', summary: '90-day renewable e-visas paired with affordable coastal living.', typicalDepositMonths: 1, estSetupFlightUSD: 1200, lowTaxFriendly: true, visaTrack: 'low-tax' },
  'kuala-lumpur': { pathway: 'DE Rantau Nomad Pass', summary: '12-month renewable digital professional pass with low tax friction.', typicalDepositMonths: 2.5, estSetupFlightUSD: 1200, remoteFriendly: true, lowTaxFriendly: true, visaTrack: 'nomad' },
  bali: { pathway: 'E33G Remote Worker KITAS', summary: '1-year Indonesian residency tailored for foreign-source remote incomes.', typicalDepositMonths: 2, estSetupFlightUSD: 1250, remoteFriendly: true, visaTrack: 'nomad' },
  taipei: { pathway: 'Taiwan Employment Gold Card', summary: '1-to-3 year open work and residency card for skilled remote talent.', typicalDepositMonths: 2, estSetupFlightUSD: 1280, remoteFriendly: true, visaTrack: 'nomad' },
  toronto: { pathway: 'Express Entry / Tech Stream', summary: 'Permanent residency points system and accelerated global talent permits.', typicalDepositMonths: 2, estSetupFlightUSD: 720, visaTrack: 'skilled' },
  'mexico-city': { pathway: 'Temporary Resident Visa', summary: '1-to-4 year residency granted based on remote income or liquid savings.', typicalDepositMonths: 1, estSetupFlightUSD: 620, remoteFriendly: true, visaTrack: 'nomad' },
  medellin: { pathway: 'Colombia Digital Nomad (V) Visa', summary: 'Up to 2-year residency open to foreign remote employees and freelancers.', typicalDepositMonths: 1, estSetupFlightUSD: 720, remoteFriendly: true, visaTrack: 'nomad' },
  florianopolis: { pathway: 'Brazil Digital Nomad Visa', summary: '1-year renewable residency for foreign-source earners ($1,500+/mo threshold).', typicalDepositMonths: 1, estSetupFlightUSD: 860, remoteFriendly: true, visaTrack: 'nomad' },
  'buenos-aires': { pathway: 'Argentina Rentista / Nomad Visa', summary: 'Flexible remote stay tracks and low USD living costs.', typicalDepositMonths: 1, estSetupFlightUSD: 940, remoteFriendly: true, visaTrack: 'nomad' },
  'cape-town': { pathway: 'South Africa Remote Work Visa', summary: 'Income-qualified long-stay remote visa in European-aligned time zones.', typicalDepositMonths: 1.5, estSetupFlightUSD: 1180, remoteFriendly: true, visaTrack: 'nomad' },
  'kuwait-city': { pathway: 'Work / Sponsored Residency', summary: 'Corporate-sponsored residence paired with 0% personal income tax.', typicalDepositMonths: 1, estSetupFlightUSD: 1160, lowTaxFriendly: true, visaTrack: 'low-tax' },
  manama: { pathway: 'Golden Residency / Work Permit', summary: 'Long-stay investor or corporate permit offering 0% income tax in Bahrain.', typicalDepositMonths: 1, estSetupFlightUSD: 1150, lowTaxFriendly: true, visaTrack: 'low-tax' },
  kigali: { pathway: 'East African Tourist / Nomad Permit', summary: 'Flexible e-visa and investor residency in Rwanda’s fast-growing tech hub.', typicalDepositMonths: 1, estSetupFlightUSD: 1180, remoteFriendly: true, visaTrack: 'nomad' },
  abidjan: { pathway: 'Long-Stay Residence / Work Visa', summary: 'Standard business or employer-sponsored permit in Francophone West Africa.', typicalDepositMonths: 2, estSetupFlightUSD: 1140, visaTrack: 'skilled' },
  accra: { pathway: 'Work / Business Residence Permit', summary: 'Sponsored or startup founder residency in English-speaking West Africa.', typicalDepositMonths: 2, estSetupFlightUSD: 1150, visaTrack: 'skilled' },
  tunis: { pathway: 'Temporary Residence / Remote Stay', summary: 'Visa-free entry for many passports with affordable long-stay rental options.', typicalDepositMonths: 1, estSetupFlightUSD: 980, visaTrack: 'skilled' },
  'panama-city': { pathway: 'Friendly Nations / Nomad Visa', summary: 'Territorial tax system (0% on foreign income) and short-stay remote visa.', typicalDepositMonths: 1, estSetupFlightUSD: 740, remoteFriendly: true, lowTaxFriendly: true, visaTrack: 'low-tax' },
  montevideo: { pathway: 'Uruguay Digital Nomad Permit', summary: 'Streamlined 6-to-12 month remote permit and generous new-resident tax holidays.', typicalDepositMonths: 1.5, estSetupFlightUSD: 940, remoteFriendly: true, visaTrack: 'nomad' },
  'san-jose': { pathway: 'Costa Rica Digital Nomad Visa', summary: '1-to-2 year remote visa offering exemption from local income tax on foreign pay.', typicalDepositMonths: 1, estSetupFlightUSD: 720, remoteFriendly: true, lowTaxFriendly: true, visaTrack: 'nomad' },
  quito: { pathway: 'Ecuador Rentista / Nomad Visa', summary: '2-year remote residency track in a dollarized Andean capital.', typicalDepositMonths: 1, estSetupFlightUSD: 760, remoteFriendly: true, lowTaxFriendly: true, visaTrack: 'nomad' },
  'new-york': { pathway: 'H-1B / O-1 / L-1 Visa', summary: 'Employer sponsorship or extraordinary ability status for long-term US work.', typicalDepositMonths: 2, estSetupFlightUSD: 780, visaTrack: 'skilled' },
};

export function getCityVisaProfile(city: CityData): CityVisaProfile {
  const custom = VISA_BY_ID[city.id];
  const inferredLowTax = city.effectiveTaxRate <= 0.15;
  if (custom) {
    return {
      pathway: custom.pathway!,
      summary: custom.summary!,
      typicalDepositMonths: custom.typicalDepositMonths!,
      estSetupFlightUSD: custom.estSetupFlightUSD!,
      checklistNote: 'Verify current income thresholds with official embassy portals before applying.',
      remoteFriendly: Boolean(custom.remoteFriendly),
      lowTaxFriendly: custom.lowTaxFriendly ?? inferredLowTax,
      visaTrack: custom.visaTrack ?? (custom.remoteFriendly ? 'nomad' : inferredLowTax ? 'low-tax' : 'skilled'),
    };
  }

  return {
    pathway: city.region === 'Europe' ? 'EU Blue Card / National Work Permit' : 'Standard Work / Long-Stay Visa',
    summary: `Long-stay relocation to ${city.country} typically relies on employer sponsorship, remote income thresholds, or regional residency tracks.`,
    typicalDepositMonths: city.region === 'Asia-Pacific' ? 2 : 1.5,
    estSetupFlightUSD: city.region === 'North America' ? 750 : city.region === 'Latin America' ? 800 : 1050,
    checklistNote: 'Budget for lease deposit, first-month rent, international health coverage, and initial travel.',
    remoteFriendly: false,
    lowTaxFriendly: inferredLowTax,
    visaTrack: inferredLowTax ? 'low-tax' : 'skilled',
  };
}

export interface RelocationEssential {
  category: string;
  title: string;
  description: string;
  actionTip: string;
}

export const RELOCATION_ESSENTIALS: RelocationEssential[] = [
  {
    category: 'Banking & FX',
    title: 'Multi-Currency Accounts',
    description: 'Cut 2.5%–4% wire markups when receiving global income and paying local rent in EUR, GBP, AED, or JPY.',
    actionTip: 'Compare mid-market transfer spreads before funding deposits.',
  },
  {
    category: 'Health Protection',
    title: 'International Medical Cover',
    description: 'Mandatory for most digital nomad and Schengen visas, covering hospitalization and evacuation abroad.',
    actionTip: 'Verify outpatient and pre-existing coverage terms by region.',
  },
  {
    category: 'Connectivity',
    title: 'Global Roaming eSIMs',
    description: 'Land with instant 5G data for airport transfers, maps, and banking OTP verification on arrival day.',
    actionTip: 'Keep your primary SIM active on Wi-Fi calling for bank codes.',
  },
  {
    category: 'Tax & Legal',
    title: 'Cross-Border Residency Review',
    description: 'Most countries trigger tax residency after 183 days. Check double-taxation treaties with your home state.',
    actionTip: 'Log entry/exit dates carefully if splitting time across hubs.',
  },
];

export interface QuizQuestion {
  id: string;
  cityId: string;
  cityName: string;
  country: string;
  prompt: string;
  unitLabel: string;
  actualValueUSD: number; // raw number (USD or Mbps depending on kind)
  kind: 'usd' | 'mbps';
  minGuess: number;
  maxGuess: number;
  step: number;
  explanation: string;
}

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function getTodayKey(date: Date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function generateQuizQuestions(seedNumber: number): QuizQuestion[] {
  const rand = seededRandom(seedNumber);
  const shuffled = [...CITIES].sort(() => rand() - 0.5);
  const picks = shuffled.slice(0, 5);

  const templates: ((c: CityData) => QuizQuestion)[] = [
    (c) => ({
      id: `${seedNumber}-${c.id}-rent`,
      cityId: c.id,
      cityName: c.name,
      country: c.country,
      prompt: `What is the typical monthly rent for a 1-bedroom apartment in central ${c.name}?`,
      unitLabel: 'per month (USD)',
      actualValueUSD: c.costs.rentCenter1BR,
      kind: 'usd',
      minGuess: 150,
      maxGuess: 4500,
      step: 50,
      explanation: `Central 1BR rent in ${c.name} averages around $${c.costs.rentCenter1BR.toLocaleString()}/mo vs $${c.costs.rentOutside1BR.toLocaleString()}/mo outside the center.`,
    }),
    (c) => ({
      id: `${seedNumber}-${c.id}-salary`,
      cityId: c.id,
      cityName: c.name,
      country: c.country,
      prompt: `What is the average monthly net take-home salary in ${c.name}?`,
      unitLabel: 'per month after tax (USD)',
      actualValueUSD: c.avgNetSalaryUSD,
      kind: 'usd',
      minGuess: 250,
      maxGuess: 8000,
      step: 50,
      explanation: `Local net wages average ~$${c.avgNetSalaryUSD.toLocaleString()}/mo with an approximate ${Math.round(c.effectiveTaxRate * 100)}% effective tax benchmark.`,
    }),
    (c) => ({
      id: `${seedNumber}-${c.id}-groceries`,
      cityId: c.id,
      cityName: c.name,
      country: c.country,
      prompt: `How much does a solo resident typically spend on monthly groceries in ${c.name}?`,
      unitLabel: 'per month (USD)',
      actualValueUSD: c.costs.groceries,
      kind: 'usd',
      minGuess: 100,
      maxGuess: 900,
      step: 10,
      explanation: `Standard solo grocery spend in ${c.name} is ~$${c.costs.groceries}/mo alongside ~$${c.costs.dining}/mo for dining out.`,
    }),
    (c) => ({
      id: `${seedNumber}-${c.id}-dining`,
      cityId: c.id,
      cityName: c.name,
      country: c.country,
      prompt: `What does a typical solo resident spend on dining out & coffee each month in ${c.name}?`,
      unitLabel: 'per month (USD)',
      actualValueUSD: c.costs.dining,
      kind: 'usd',
      minGuess: 50,
      maxGuess: 900,
      step: 10,
      explanation: `Dining and coffee budgets average ~$${c.costs.dining}/mo in ${c.name}, ${c.costs.dining > c.costs.groceries ? 'exceeding' : 'staying below'} home grocery spend.`,
    }),
    (c) => ({
      id: `${seedNumber}-${c.id}-broadband`,
      cityId: c.id,
      cityName: c.name,
      country: c.country,
      prompt: `What is the typical fixed fiber broadband download speed in ${c.name}?`,
      unitLabel: 'Mbps',
      actualValueUSD: c.broadbandMbps,
      kind: 'mbps',
      minGuess: 20,
      maxGuess: 320,
      step: 5,
      explanation: `${c.name} averages ${c.broadbandMbps} Mbps fixed broadband, paired with an urban safety index of ${c.safetyIndex}/100.`,
    }),
  ];

  return picks.map((city, i) => templates[i % templates.length](city));
}
