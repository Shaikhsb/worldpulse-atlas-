import { CityData } from './cities';

export interface CityVibeProfile {
  vibe: string;
  bestAreas: string[];
  pros: [string, string];
  con: string;
}

const CURATED_VIBES: Record<string, CityVibeProfile> = {
  'new-york': {
    vibe: 'Relentless global energy',
    bestAreas: ['Williamsburg', 'Astoria', 'Upper West Side'],
    pros: ['Unmatched career ceiling and networking', '24/7 transit, food, and culture'],
    con: 'Very high rent for small apartments',
  },
  'san-francisco': {
    vibe: 'Tech ambition by the bay',
    bestAreas: ['Mission District', 'Noe Valley', 'Marina'],
    pros: ['Top global software salaries and startup density', 'Scenic coastline and mild year-round weather'],
    con: 'Extreme housing prices and uneven street cleanliness',
  },
  london: {
    vibe: 'Historic global crossroads',
    bestAreas: ['Shoreditch', 'Clapham', 'Greenwich'],
    pros: ['Deep finance and tech job market with global flights', 'Walkable neighborhoods and green royal parks'],
    con: 'Steep taxes paired with expensive rentals',
  },
  zurich: {
    vibe: 'Precision alpine calm',
    bestAreas: ['Seefeld', 'Wiedikon', 'Enge'],
    pros: ['High savings potential and clean lakefront living', 'World-class trains, safety, and air quality'],
    con: 'Quiet nightlife and steep dining prices',
  },
  lisbon: {
    vibe: 'Sunlit Atlantic creativity',
    bestAreas: ['Príncipe Real', 'Estrela', 'Alcântara'],
    pros: ['Warm coastal light and strong remote-worker community', 'Easy cafe culture and weekend beaches'],
    con: 'Rising rents relative to local wages',
  },
  porto: {
    vibe: 'Soulful riverfront charm',
    bestAreas: ['Foz do Douro', 'Cedofeita', 'Boavista'],
    pros: ['More affordable than Lisbon with fast fiber', 'Compact, scenic historic center'],
    con: 'Rainier Atlantic winters than southern Portugal',
  },
  madrid: {
    vibe: 'Lively late-night elegance',
    bestAreas: ['Salamanca', 'Chamberí', 'Malasaña'],
    pros: ['Sunny plazas and social outdoor lifestyle', 'Well-connected metro and high-speed rail'],
    con: 'Very hot, dry midsummer afternoons',
  },
  barcelona: {
    vibe: 'Coastal design & energy',
    bestAreas: ['Eixample', 'Gràcia', 'Poblenou'],
    pros: ['Beach access inside a major European city', 'Vibrant startup scene and architecture'],
    con: 'Heavy summer tourism and petty theft watchfulness',
  },
  valencia: {
    vibe: 'Balanced Mediterranean pace',
    bestAreas: ['Ruzafa', 'El Carmen', 'El Cabanyal'],
    pros: ['Over 300 sunny days with moderate rent', 'Flat bike lanes and the huge Turia park'],
    con: 'Humid coastal August heat',
  },
  berlin: {
    vibe: 'Independent creative edge',
    bestAreas: ['Kreuzberg', 'Prenzlauer Berg', 'Neukölln'],
    pros: ['Rich arts, music, and startup culture', 'Strong tenant protections and bikeability'],
    con: 'Long grey winters and tough apartment hunting',
  },
  amsterdam: {
    vibe: 'Canal-side bike efficiency',
    bestAreas: ['De Pijp', 'Jordaan', 'Oost'],
    pros: ['Effortless English proficiency and cycling', 'High work-life balance and global flights'],
    con: 'Severe rental shortage and windy rain',
  },
  paris: {
    vibe: 'Timeless urban beauty',
    bestAreas: ['Le Marais', 'Canal Saint-Martin', 'Batignolles'],
    pros: ['Unrivaled architecture, museums, and dining', 'Fast metro linking every arrondissement'],
    con: 'Tiny central flats and slow bureaucracy',
  },
  dubai: {
    vibe: 'Ambitious desert skyline',
    bestAreas: ['Dubai Marina', 'Business Bay', 'JVC'],
    pros: ['0% personal income tax and ultra-high safety', 'Modern apartments and global flight hub'],
    con: 'Intense summer heat (May–Sep) and car reliance',
  },
  'abu-dhabi': {
    vibe: 'Calm luxury waterfront',
    bestAreas: ['Al Reem Island', 'Saadiyat Island', 'Khalifa City'],
    pros: ['World-leading safety and 0% income tax', 'Cleaner, quieter pace than Dubai'],
    con: 'Less spontaneous nightlife and walkable streets',
  },
  riyadh: {
    vibe: 'Rapidly transforming capital',
    bestAreas: ['Al Olaya', 'Diplomatic Quarter', 'Al Yasmin'],
    pros: ['0% income tax with booming Vision 2030 packages', 'High safety and growing dining/event scene'],
    con: 'Heavy rush-hour traffic and peak desert heat',
  },
  jeddah: {
    vibe: 'Breezy Red Sea commerce',
    bestAreas: ['Al Shati', 'Al Rawdah', 'Al Hamra'],
    pros: ['0% income tax paired with waterfront promenades', 'More relaxed cultural vibe than inland hubs'],
    con: 'Humid coastal summers and car dependency',
  },
  doha: {
    vibe: 'Sleek Gulf tranquility',
    bestAreas: ['The Pearl', 'Lusail', 'West Bay'],
    pros: ['0% personal income tax and spotless infrastructure', 'Modern metro and top global airline access'],
    con: 'Limited walkable outdoor life during summer',
  },
  'kuwait-city': {
    vibe: 'Affluent Gulf heritage',
    bestAreas: ['Salmiya', 'Hawalli', 'Sharq'],
    pros: ['0% income tax and strong senior expat pay', 'Generous living spaces and safe streets'],
    con: 'Extreme summer heat and fewer visa pathways',
  },
  manama: {
    vibe: 'Compact island hospitality',
    bestAreas: ['Juffair', 'Seef', 'Amwaj Islands'],
    pros: ['0% income tax and easy expat integration', 'Lower housing costs than Dubai or Doha'],
    con: 'Smaller local job market outside finance',
  },
  tokyo: {
    vibe: 'Orderly neon serenity',
    bestAreas: ['Shibuya', 'Nakameguro', 'Kichijoji'],
    pros: ['Extraordinary safety, punctuality, and food value', 'Surprise affordability compared to US/UK peers'],
    con: 'Language barrier for daily paperwork and leases',
  },
  osaka: {
    vibe: 'Warm culinary energy',
    bestAreas: ['Namba', 'Umeda', 'Nakazakicho'],
    pros: ['~30% cheaper rents than Tokyo with great food', 'Friendlier street culture and quick access to Kyoto'],
    con: 'Humid summers and smaller global English scene',
  },
  fukuoka: {
    vibe: 'Compact startup harbor',
    bestAreas: ['Tenjin', 'Daimyo', 'Ohori Park'],
    pros: ['Airport is 10 minutes from downtown', 'Affordable rent and dedicated startup visa'],
    con: 'Fewer international corporate HQs than Tokyo',
  },
  singapore: {
    vibe: 'Green futuristic precision',
    bestAreas: ['Tiong Bahru', 'East Coast', 'River Valley'],
    pros: ['Ultra-low taxes, top safety, and spotless transit', 'Direct gateway to all of Southeast Asia'],
    con: 'Expensive private condo rents and year-round humidity',
  },
  bangkok: {
    vibe: 'High-energy tropical metropolis',
    bestAreas: ['Thong Lo', 'Ari', 'Asok'],
    pros: ['Luxury condos and street food at low prices', '5-year DTV remote visa and strong private hospitals'],
    con: 'Congested traffic and smoky spring air dips',
  },
  'chiang-mai': {
    vibe: 'Laid-back mountain cafes',
    bestAreas: ['Nimmanhaemin', 'Old City', 'Santitham'],
    pros: ['Ultra-low monthly cost with reliable fiber', 'Walkable cafe culture and friendly nomad base'],
    con: 'Heavy air-quality haze during Feb–Apr burning season',
  },
  'kuala-lumpur': {
    vibe: 'Modern multicultural value',
    bestAreas: ['Bangsar', 'Mont Kiara', 'KLCC'],
    pros: ['Spacious high-rise pools at remarkably low rent', 'Widespread English and DE Rantau nomad pass'],
    con: 'Car-heavy layout outside core rail corridors',
  },
  bali: {
    vibe: 'Lush island remote scene',
    bestAreas: ['Canggu', 'Ubud', 'Uluwatu'],
    pros: ['Villa lifestyle and wellness/coworking community', 'Low daily food and wellness costs'],
    con: 'Scooter traffic jams and seasonal rainstorms',
  },
  'da-nang': {
    vibe: 'Breezy beach simplicity',
    bestAreas: ['My An', 'An Thuong', 'Hai Chau'],
    pros: ['Walkable sandy coastline at very low cost', 'Calm pace compared to Ho Chi Minh City'],
    con: 'Wet typhoon/rain season from Sep–Nov',
  },
  taipei: {
    vibe: 'Safe night-market warmth',
    bestAreas: ['Da’an', 'Xinyi', 'Zhongshan'],
    pros: ['Outstanding safety, transit, and healthcare', 'Friendly locals and fast mountain escapes'],
    con: 'Frequent damp overcast weather in winter',
  },
  seoul: {
    vibe: 'Fast-paced pop & tech',
    bestAreas: ['Mapo-gu', 'Seongsu', 'Yongsan'],
    pros: ['World-leading broadband and sleek cafe culture', 'Safe late-night transit and vibrant food'],
    con: 'Steep deposit expectations (Jeonse) and cold winters',
  },
  sydney: {
    vibe: 'Sun-soaked harbor lifestyle',
    bestAreas: ['Surry Hills', 'Bondi', 'Newtown'],
    pros: ['Outdoor beach lifestyle with strong wages', 'High safety and multicultural food scene'],
    con: 'Expensive rentals and long flights to Europe/US',
  },
  karachi: {
    vibe: 'Bustling coastal enterprise',
    bestAreas: ['Clifton', 'DHA Phase 6', 'PECHS'],
    pros: ['Extremely affordable rent and vibrant late-night food', 'Strong commercial & freelance talent community'],
    con: 'Infrastructure gaps, traffic, and summer humidity',
  },
  lahore: {
    vibe: 'Historic cultural heartbeat',
    bestAreas: ['Gulberg', 'Model Town', 'DHA Phase 5'],
    pros: ['Rich food, arts, and affordable family living', 'Lively cafe and tech-startup community'],
    con: 'Severe winter smog and intense May–Jun heat',
  },
  islamabad: {
    vibe: 'Green foothill serenity',
    bestAreas: ['F-6 / F-7', 'E-7', 'F-10'],
    pros: ['Cleanest, calmest major city in Pakistan', 'Scenic Margalla hiking trails minutes from home'],
    con: 'Quiet nightlife and smaller commercial market',
  },
  bengaluru: {
    vibe: 'India’s startup garden',
    bestAreas: ['Indiranagar', 'Koramangala', 'HSR Layout'],
    pros: ['Pleasant year-round plateau climate', 'Dense engineering talent and craft-coffee scene'],
    con: 'Notorious peak-hour traffic congestion',
  },
  mumbai: {
    vibe: 'Ambitious oceanfront hustle',
    bestAreas: ['Bandra West', 'Lower Parel', 'Powai'],
    pros: ['India’s financial and media capital with high safety', 'Electric energy and coastal promenade culture'],
    con: 'Cramped expensive rentals and heavy monsoons',
  },
  delhi: {
    vibe: 'Grand historic power center',
    bestAreas: ['Hauz Khas', 'Vasant Vihar', 'Gurugram DLF'],
    pros: ['Strong metro network and diverse cuisine', 'Low living expenses outside luxury enclaves'],
    con: 'Harsh summer heat and winter air pollution',
  },
  istanbul: {
    vibe: 'Two-continent drama',
    bestAreas: ['Cihangir', 'Kadıköy', 'Beşiktaş'],
    pros: ['Ferry rides linking Europe and Asia daily', 'World-class food, history, and cafe culture'],
    con: 'Volatile inflation and crowded bridges',
  },
  tbilisi: {
    vibe: 'Bohemian Caucasus crossroads',
    bestAreas: ['Vake', 'Vera', 'Sololaki'],
    pros: ['1% small-business foreign tax regime', 'Easy visa-free stays and dramatic mountain trips'],
    con: 'Older heating infrastructure in winter apartments',
  },
  tallinn: {
    vibe: 'Digital medieval efficiency',
    bestAreas: ['Kalamaja', 'Kadriorg', 'Rotermann'],
    pros: ['Frictionless e-Residency and digital government', 'Compact walkable old town with top safety'],
    con: 'Dark, snowy winters from November to March',
  },
  toronto: {
    vibe: 'Multicultural lakefront hub',
    bestAreas: ['Queen West', 'Liberty Village', 'Yorkville'],
    pros: ['Safe, diverse neighborhoods and global talent', 'Strong pathway to Canadian permanent residency'],
    con: 'High housing costs and long cold winters',
  },
  'mexico-city': {
    vibe: 'Leafy artistic metropolis',
    bestAreas: ['Roma Norte', 'Condesa', 'Polanco'],
    pros: ['Mild springlike altitude and incredible food', 'US time zone sync with dynamic creative culture'],
    con: 'Traffic spikes and seismic/altitude adjustment',
  },
  medellin: {
    vibe: 'Eternal-spring valley hub',
    bestAreas: ['El Poblado', 'Laureles', 'Envigado'],
    pros: ['Year-round ~22°C weather and mountain views', 'Affordable living inside US Eastern time'],
    con: 'Safety vigilance required outside main districts',
  },
  florianopolis: {
    vibe: 'Island surf & startups',
    bestAreas: ['Lagoa da Conceição', 'Campeche', 'Centro'],
    pros: ['Lush beaches paired with Brazil’s tech scene', 'Safer than most major South American cities'],
    con: 'Crowded island bridges in peak summer months',
  },
  'buenos-aires': {
    vibe: 'European flair in the South',
    bestAreas: ['Palermo Soho', 'Recoleta', 'Belgrano'],
    pros: ['Bookstores, steakhouses, and vibrant late culture', 'Low USD cost base and great cafes'],
    con: 'Currency volatility and complex FX exchanges',
  },
  'cape-town': {
    vibe: 'Dramatic mountain coastline',
    bestAreas: ['Sea Point', 'Gardens', 'Camps Bay'],
    pros: ['Stunning hikes, beaches, and European time zone', 'High food/wine value for foreign earners'],
    con: 'Personal safety caution needed between districts',
  },
  nairobi: {
    vibe: 'East Africa’s highland pulse',
    bestAreas: ['Westlands', 'Kilimani', 'Karen'],
    pros: ['Cool sunny altitude and booming fintech scene', 'Safari parks literally bordering the city'],
    con: 'Traffic bottlenecks and mixed broadband reliability',
  },
  kigali: {
    vibe: 'Clean hillside optimism',
    bestAreas: ['Kimihurura', 'Nyarutarama', 'Kacyiru'],
    pros: ['Spotless, unusually safe African capital', 'Mild green year-round weather'],
    con: 'Smaller local entertainment and retail market',
  },
  'panama-city': {
    vibe: 'Skyscraper canal gateway',
    bestAreas: ['Casco Viejo', 'Punta Pacífica', 'San Francisco'],
    pros: ['USD economy with 0% tax on foreign income', 'Fast regional flight hub to North & South America'],
    con: 'Heavy tropical humidity and rush-hour gridlock',
  },
  montevideo: {
    vibe: 'Quiet coastal stability',
    bestAreas: ['Pocitos', 'Punta Carretas', 'Cordón'],
    pros: ['Stable institutions and new-resident tax holidays', 'Relaxed seaside rambla promenade'],
    con: 'Higher supermarket prices than regional peers',
  },
  'san-jose': {
    vibe: 'Cloud-forest launchpad',
    bestAreas: ['Escazú', 'Santa Ana', 'Barrio Escalante'],
    pros: ['Zero tax on foreign remote income with nomad visa', 'Close to beaches and volcano weekend trips'],
    con: 'Frequent afternoon rain showers in wet season',
  },
  quito: {
    vibe: 'Andean spring altitude',
    bestAreas: ['La Floresta', 'Cumbayá', 'González Suárez'],
    pros: ['Dollarized economy with very low rent', 'US Eastern time zone sync and mountain scenery'],
    con: 'High elevation (2,850m) takes days to adjust to',
  },
};

export function getCityVibe(city: CityData): CityVibeProfile {
  if (CURATED_VIBES[city.id]) return CURATED_VIBES[city.id];

  const pros: [string, string] =
    city.effectiveTaxRate <= 0.1
      ? [
          `Very low effective tax (~${Math.round(city.effectiveTaxRate * 100)}%) boosts take-home pay`,
          city.safetyIndex >= 70
            ? `Strong urban safety benchmark (${city.safetyIndex}/100)`
            : `Strong value relative to Western capital hubs`,
        ]
      : city.broadbandMbps >= 180
        ? [
            `Fast fixed fiber broadband (${city.broadbandMbps} Mbps avg)`,
            city.safetyIndex >= 68
              ? `Reliable safety profile (${city.safetyIndex}/100)`
              : `Established ${city.region} hub with strong transit & services`,
          ]
        : [
            `Distinctive ${city.region} lifestyle in ${city.country}`,
            city.avgNetSalaryUSD >= 2500
              ? 'Competitive local wage benchmark and infrastructure'
              : 'Accessible monthly living expenses for remote earners',
          ];

  const con =
    city.costs.rentCenter1BR >= 1800
      ? 'High central 1BR housing prices eat into monthly surplus'
      : city.effectiveTaxRate >= 0.32
        ? `Higher estimated tax load (~${Math.round(city.effectiveTaxRate * 100)}%) trims net pay`
        : city.broadbandMbps < 80
          ? `Modest average fixed broadband (${city.broadbandMbps} Mbps)`
          : city.safetyIndex < 48
            ? 'Requires extra neighborhood research for personal safety'
            : 'Verify seasonal weather swings and long-stay visa thresholds';

  return {
    vibe:
      city.avgTempC >= 24
        ? `Warm ${city.region} hub`
        : city.avgTempC <= 10
          ? `Crisp four-season ${city.region} center`
          : `Balanced ${city.region} city`,
    bestAreas: ['City Center', 'Waterfront / Park District', 'Modern Residential Zone'],
    pros,
    con,
  };
}
