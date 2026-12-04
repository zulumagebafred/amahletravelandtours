export type DestinationRegion = 'Eswatini' | 'South Africa' | 'Mozambique' | 'Namibia';
export type FilterDestination = 'All' | 'Eswatini' | 'South Africa' | 'Mozambique';
export type DurationFilter = 'All' | '1 Day' | 'Multi-Day';

export interface TourPackage {
  id: string;
  title: string;
  destination: Exclude<FilterDestination, 'All'> | 'Namibia';
  durationCategory: Exclude<DurationFilter, 'All'>;
  durationLabel: string;
  dates?: string;
  pricePerPerson: number;
  depositPerPerson: number;
  depositNote?: string;
  metadataLine: string;
  summary: string;
  departure: string;
  pickupPoints: string[];
  image?: string;
  artworkVariant?: 'eswatini-highlands' | 'durban-coast';
  highlights: string[];
  itinerarySteps: {
    phase: string;
    detail: string;
  }[];
  included: string[];
  recommendedFor: string;
  isSpecialEvent?: boolean;
  specialBadgeLabel?: string;
  isSoldOut?: boolean;
}

export interface RegionalDestination {
  id: string;
  name: DestinationRegion;
  tagline: string;
  description: string;
  image: string;
  actionLabel: string;
  filterValue?: Exclude<FilterDestination, 'All'>;
}

export interface CoreService {
  number: string;
  title: string;
  description: string;
  detail: string;
  iconKey: 'tours' | 'safari' | 'transfers' | 'accommodation';
}

export type DepositStatus = 'Paid' | 'Awaiting POP';

export type PaymentMethodType =
  | 'Manual MoMo / EFT'
  | 'ePayNet Card'
  | 'ePayNet MoMo'
  | 'ePayNet Wallet';

export interface Reservation {
  id: string;
  tourId: string;
  tourTitle: string;
  guestName: string;
  whatsappPhone: string;
  guests: number;
  pickupPoint: string;
  pricePerPerson: number;
  depositPerPerson: number;
  totalCost: number;
  depositDue: number;
  balanceDue: number;
  depositStatus: DepositStatus;
  paymentMethod?: PaymentMethodType;
  paymentReference?: string;
  createdAt: string;
}

export const WHATSAPP_NUMBER = '26878354151';

export const AMAHLE_BANKING = {
  momoCode: '304824',
  fnbAccount: '63000326967',
  branchCode: '282064',
  swiftCode: 'FIRNSZMX',
  accountName: 'Amahle Travel & Tours',
  note: 'All platforms reflect as Amahle Travel & Tours. Remember to send proof of payment after transaction for registration purposes. Terms & Conditions apply.',
};

export const DEFAULT_PICKUP_POINTS = [
  'Mbabane: Nandos behind Hilton (9:00 AM)',
  'Manzini: The George Hotel (10:00 AM)',
  'Ezulwini Valley Lodge Pickup',
  'KMIII Airport (Sikhuphe)',
];

export function formatLilangeni(amount: number): string {
  const formatted = amount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `E${formatted}`;
}

export function buildWhatsAppUrl(message: string): string {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

export const INITIAL_TOUR_PACKAGES: TourPackage[] = [
  {
    id: 'ponta-do-ouro-crossover',
    title: 'Ponta Do Ouro, Mozambique — Ultimate Cross Over',
    destination: 'Mozambique',
    durationCategory: 'Multi-Day',
    durationLabel: '2 Days · New Year Crossover',
    dates: '31 Dec 2026 – 1 Jan 2027',
    pricePerPerson: 750,
    depositPerPerson: 200,
    depositNote: 'E200.00 (Non-Refundable) to secure a seat',
    metadataLine: '31 Dec 2026 – 1 Jan 2027 · Mozambique · Special Crossover',
    summary:
      'Ring in 2027 across the Maputo–Katembe Bridge with beach time, Maputo landmarks, photoshoot, nightlife, and guided group transfers.',
    departure: 'Mbabane 9:00 AM · Manzini 10:00 AM',
    pickupPoints: [
      'Mbabane: Nandos behind Hilton (9:00 AM)',
      'Manzini: The George Hotel (10:00 AM)',
    ],
    image: '/src/assets/images/tour_maputo_coast_1796233819997.jpg',
    isSpecialEvent: true,
    specialBadgeLabel: 'Special New Year Crossover',
    highlights: [
      'Cross the iconic Maputo–Katembe Bridge into southern Mozambique',
      'Guided stops at Iron Lady Statue, Samora Machel Statue & Tunduru Botanical Garden',
      'Indian Ocean swimming & golden-hour beach photoshoot in Ponta Do Ouro',
      'New Year’s Eve crossover celebrations & clubbing (own pocket)',
    ],
    itinerarySteps: [
      {
        phase: '31 Dec · Departure & Maputo',
        detail:
          'Morning pickup at Nandos behind Hilton (9:00 AM) & The George Hotel (10:00 AM), border crossing, Maputo landmarks & Katembe Bridge.',
      },
      {
        phase: '31 Dec Night · Ponta Crossover',
        detail:
          'Arrive on the coast for beach swimming, sunset group photoshoot, and New Year’s Eve clubbing (own pocket).',
      },
      {
        phase: '1 Jan · Coastal Recovery & Return',
        detail:
          'Fresh New Year’s Day ocean breeze before afternoon return transfer to Manzini and Mbabane.',
      },
    ],
    included: [
      'Return Group Transport',
      'Iron Lady Statue & Samora Machel Statue',
      'Tunduru Botanical Garden',
      'Maputo–Katembe Bridge crossing',
      'Swimming & Beach Photoshoot',
      'Dedicated Tour Guide (Clubbing own pocket)',
    ],
    recommendedFor:
      'Group travellers, friends, and adventure seekers celebrating New Year’s Eve on Mozambique’s southern coast.',
  },
  {
    id: 'eswatini-highlights',
    title: 'Eswatini Highlights Full-Day Tour',
    destination: 'Eswatini',
    durationCategory: '1 Day',
    durationLabel: '1 Day',
    pricePerPerson: 950,
    depositPerPerson: 250,
    metadataLine: '1 Day · Small Group · Pickup Included',
    summary: 'Local culture, craft markets, and scenic valleys.',
    departure: 'Departs Mbabane & Ezulwini Valley at 8:00 AM',
    pickupPoints: [
      'Mbabane: Nandos behind Hilton (8:00 AM)',
      'Ezulwini Valley Hotel Pickup (8:30 AM)',
      'Manzini: The George Hotel (9:00 AM)',
    ],
    image: '/src/assets/images/tour_eswatini_highlights_1796233820148.jpg',
    highlights: [
      'Explore the Ezulwini Craft Markets and witness master weavers and stone carvers at work',
      'Visit Mantenga Cultural Village for traditional Swazi architecture, dance, and waterfall views',
      'Tour Ngwenya Glass factory or Swazi Candles studio for locally handcrafted art',
      'Scenic drive across the Pine Valley and Sibebe Rock viewpoints',
    ],
    itinerarySteps: [
      {
        phase: 'Morning · Craft & Heritage',
        detail:
          'Hotel pickup in Mbabane or Ezulwini, followed by guided stops at Ngwenya Glass and local artisan cooperatives.',
      },
      {
        phase: 'Midday · Royal Valley & Cuisine',
        detail:
          'Traditional Swazi cultural immersion at Mantenga Reserve and lunch overlooking the Ezulwini valley.',
      },
      {
        phase: 'Afternoon · Scenic Return',
        detail:
          'Visit Swazi Candles and roadside craft stalls before comfortable drop-off at your accommodation.',
      },
    ],
    included: [
      'Air-conditioned tour vehicle & fuel',
      'Registered local Eswatini guide',
      'Mbabane / Ezulwini hotel pickup & drop-off',
      'Reserve & cultural village entry fees',
      'Chilled bottled mineral water',
    ],
    recommendedFor:
      'First-time visitors seeking Eswatini culture, crafts, and landscapes in one seamless day.',
  },
  {
    id: 'malolotja-hiking',
    title: 'Malolotja Nature Reserve Hiking Tour',
    destination: 'Eswatini',
    durationCategory: '1 Day',
    durationLabel: '1 Day',
    pricePerPerson: 850,
    depositPerPerson: 250,
    metadataLine: '1 Day · Adventure · Pickup Included',
    summary: 'Guided mountain trails and canopy views in Hhohho.',
    departure: 'Departs Mbabane at 7:30 AM',
    pickupPoints: [
      'Mbabane: Nandos behind Hilton (7:30 AM)',
      'Ezulwini Valley Hotel Pickup (7:15 AM)',
    ],
    image: '/src/assets/images/tour_malolotja_hiking_1796233818712.jpg',
    highlights: [
      'Trek across ancient highland grasslands and mist-belt Afromontane forest gorges',
      'Experience the Malolotja Treetop Canopy Walkway suspended above the Majolomba river gorge',
      'Spot endemic highveld birdlife, blesbok, zebra, and rare wild proteas',
      'Panoramic overlooks toward Malolotja Falls and Ngwenya Ridge',
    ],
    itinerarySteps: [
      {
        phase: 'Morning · Highland Ascent',
        detail:
          'Depart Mbabane northward into the Hhohho mountains with trail briefing at Malolotja Gate.',
      },
      {
        phase: 'Midday · Gorge & Canopy Bridge',
        detail:
          'Guided hike through deep valleys, suspension bridges, and dramatic waterfall overlooks with trail picnic.',
      },
      {
        phase: 'Afternoon · Ridge Descent',
        detail:
          'Return loop across open grasslands with wildlife sightings before transfer back to Mbabane.',
      },
    ],
    included: [
      'Certified mountain hiking guide',
      'Malolotja Nature Reserve conservation fees',
      'Return transfers from Mbabane & Ezulwini',
      'Trail snacks and bottled water',
    ],
    recommendedFor:
      'Active travellers, photographers, and nature lovers seeking crisp highland air.',
  },
  {
    id: 'eswatini-3-day-hiking',
    title: 'Eswatini 3-Day Hiking Adventure',
    destination: 'Eswatini',
    durationCategory: 'Multi-Day',
    durationLabel: '3 Days',
    pricePerPerson: 3450,
    depositPerPerson: 800,
    metadataLine: '3 Days · Multi-Day · Small Group',
    summary: 'Immersive highland trekking and wilderness exploration.',
    departure: 'Departs Mbabane at 7:00 AM',
    pickupPoints: [
      'Mbabane: Nandos behind Hilton (7:00 AM)',
      'Manzini: The George Hotel (6:30 AM)',
      'KMIII Airport (Sikhuphe)',
    ],
    artworkVariant: 'eswatini-highlands',
    highlights: [
      'Three consecutive days exploring Eswatini’s premier mountain reserves and granite domes',
      'Summit trails across Sibebe Rock, Malolotja Nature Reserve, and Mlilwane Sanctuary',
      'Two nights in handpicked mountain lodges or wild bush camps',
      'Evening fireside dining and authentic highland hospitality',
    ],
    itinerarySteps: [
      {
        phase: 'Day 1 · Sibebe Rock & Pine Valley',
        detail:
          'Morning pickup in Mbabane and guided trek across the dramatic granite massif of Sibebe before evening lodge check-in.',
      },
      {
        phase: 'Day 2 · Malolotja Wilderness',
        detail:
          'Full-day backcountry ridge and gorge trail deep inside Hhohho’s high-altitude reserve.',
      },
      {
        phase: 'Day 3 · Mlilwane Wildlife Trails',
        detail:
          'Gentle morning walk among plains game in Ezulwini followed by afternoon return drop-off.',
      },
    ],
    included: [
      '2 nights accommodation in curated mountain lodges',
      'Dedicated mountain guide & private transfer vehicle',
      'All park & reserve entry permits',
      'Daily breakfasts and trail refreshments',
    ],
    recommendedFor:
      'Dedicated hikers wanting a deep, unhurried expedition across Eswatini’s mountain kingdom.',
  },
  {
    id: 'maputo-day-trip',
    title: 'Maputo Day Trip with Lunch & Beach Time',
    destination: 'Mozambique',
    durationCategory: '1 Day',
    durationLabel: '1 Day',
    pricePerPerson: 1450,
    depositPerPerson: 350,
    metadataLine: '1 Day · Mozambique · Cross-Border',
    summary: 'Coastal escape from Eswatini with seafood lunch.',
    departure: 'Early departure from Mbabane & Manzini at 6:00 AM',
    pickupPoints: [
      'Mbabane: Nandos behind Hilton (6:00 AM)',
      'Manzini: The George Hotel (6:45 AM)',
    ],
    image: '/src/assets/images/tour_maputo_coast_1796233819997.jpg',
    highlights: [
      'Seamless cross-border transfer via Namaacha / Lomahasha directly to the Indian Ocean',
      'Guided architectural highlights: Central Railway Station, Iron House, and Maputo Fortress',
      'Fresh Mozambican peri-peri prawns and seafood lunch at the lively Fish Market (Mercado do Peixe)',
      'Relaxed afternoon coastal breeze along Costa do Sol beach and marginal promenade',
    ],
    itinerarySteps: [
      {
        phase: 'Morning · Cross-Border Transit',
        detail:
          'Private pickup in Mbabane with guided assistance through the Mozambique border post into Maputo.',
      },
      {
        phase: 'Midday · Historic Quarter & Seafood Market',
        detail:
          'Walking tour of Portuguese-Mozambican landmarks followed by freshly grilled seafood lunch by the bay.',
      },
      {
        phase: 'Afternoon · Costa do Sol & Return',
        detail:
          'Leisure time along palm-lined Maputo beaches before late afternoon return to Eswatini.',
      },
    ],
    included: [
      'Cross-border vehicle, fuel & toll fees',
      'Border crossing assistance with experienced driver-guide',
      'Guided Maputo city orientation',
      'Fresh seafood lunch stop & beach access',
    ],
    recommendedFor:
      'Travellers in Eswatini looking to experience Indian Ocean beaches and Lusophone culture in one day.',
  },
  {
    id: 'kruger-panorama',
    title: 'Kruger National Park & Panorama Route',
    destination: 'South Africa',
    durationCategory: 'Multi-Day',
    durationLabel: '2 Days',
    pricePerPerson: 4800,
    depositPerPerson: 1200,
    metadataLine: '2 Days · South Africa · Safari',
    summary: 'Big Five game drives and Blyde River Canyon viewpoints.',
    departure: 'Departs Mbabane at 5:30 AM',
    pickupPoints: [
      'Mbabane: Nandos behind Hilton (5:30 AM)',
      'Ezulwini Valley Hotel Pickup (5:45 AM)',
    ],
    image: '/src/assets/images/tour_kruger_safari_1796233820193.jpg',
    highlights: [
      'Full-day open-vehicle safari searching for Lion, Leopard, Elephant, Rhino, and Buffalo',
      'Sunset and sunrise bush moments in southern Kruger’s wildlife-rich river corridors',
      'Dramatic Mpumalanga Panorama Route: Blyde River Canyon, Three Rondavels, and God’s Window',
      'Overnight stay in a comfortable safari lodge near the park gate',
    ],
    itinerarySteps: [
      {
        phase: 'Day 1 · Cross-Border into Kruger',
        detail:
          'Early departure from Mbabane through Jeppes Reef / Oshoek border into Kruger National Park for full-day game drives.',
      },
      {
        phase: 'Day 2 · Morning Drive & Panorama Route',
        detail:
          'Dawn wildlife tracking followed by scenic escarpment vistas at Bourke’s Luck Potholes and Blyde River Canyon before returning to Eswatini.',
      },
    ],
    included: [
      'Cross-border transfers from Mbabane',
      '1 night safari lodge accommodation (Dinner & Breakfast)',
      'SANParks Kruger conservation & entry fees',
      'Guided game drives and Panorama Route stops',
    ],
    recommendedFor:
      'Safari enthusiasts pairing Big Five wildlife viewing with South Africa’s dramatic escarpment scenery.',
  },
  {
    id: 'discover-durban',
    title: 'Discover Durban: Three-Day Escape',
    destination: 'South Africa',
    durationCategory: 'Multi-Day',
    durationLabel: '3 Days',
    pricePerPerson: 4200,
    depositPerPerson: 1000,
    metadataLine: '3 Days · South Africa · Coastal',
    summary: 'Golden Mile beaches, city culture, and coastal relaxation.',
    departure: 'Departs Mbabane & Ezulwini at 6:30 AM',
    pickupPoints: [
      'Mbabane: Nandos behind Hilton (6:30 AM)',
      'Manzini: The George Hotel (7:15 AM)',
    ],
    artworkVariant: 'durban-coast',
    highlights: [
      'Scenic journey through Zululand down to KwaZulu-Natal’s warm Indian Ocean coast',
      'Promenade walks and ocean swims along Durban’s iconic Golden Mile beachfront',
      'Curated culinary and cultural stops including Victoria Street Market and Moses Mabhida Precinct',
      'Optional uShaka Marine World visit or Umhlanga lighthouse sunset stroll',
    ],
    itinerarySteps: [
      {
        phase: 'Day 1 · Arrival on the Warm Coast',
        detail:
          'Cross-border morning transfer from Mbabane via Pongola to Durban’s beachfront hotel district for sunset along the promenade.',
      },
      {
        phase: 'Day 2 · Durban Culture & Umhlanga',
        detail:
          'Guided city heritage tour, spice market tasting, Golden Mile leisure, and coastal dining in Umhlanga Rocks.',
      },
      {
        phase: 'Day 3 · Morning Ocean Air & Return',
        detail:
          'Relaxed breakfast overlooking the Indian Ocean before comfortable return transfer back to Eswatini.',
      },
    ],
    included: [
      'Private or small-group return transfers from Mbabane',
      '2 nights coastal hotel accommodation with breakfast',
      'Durban cultural & Golden Mile orientation tour',
      'Cross-border road tolls & logistical coordination',
    ],
    recommendedFor:
      'Couples, families, and small groups craving a warm coastal weekend getaway from Eswatini.',
  },
];

export const INITIAL_RESERVATIONS: Reservation[] = [
  {
    id: 'RES-2026-101',
    tourId: 'ponta-do-ouro-crossover',
    tourTitle: 'Ponta Do Ouro, Mozambique — Ultimate Cross Over',
    guestName: 'Sipho Dlamini',
    whatsappPhone: '+268 7612 4890',
    guests: 2,
    pickupPoint: 'Mbabane: Nandos behind Hilton (9:00 AM)',
    pricePerPerson: 750,
    depositPerPerson: 200,
    totalCost: 1500,
    depositDue: 400,
    balanceDue: 1100,
    depositStatus: 'Paid',
    createdAt: '2026-11-28T10:15:00Z',
  },
  {
    id: 'RES-2026-102',
    tourId: 'ponta-do-ouro-crossover',
    tourTitle: 'Ponta Do Ouro, Mozambique — Ultimate Cross Over',
    guestName: 'Nomfundo Nkosi',
    whatsappPhone: '+268 7845 9211',
    guests: 1,
    pickupPoint: 'Manzini: The George Hotel (10:00 AM)',
    pricePerPerson: 750,
    depositPerPerson: 200,
    totalCost: 750,
    depositDue: 200,
    balanceDue: 550,
    depositStatus: 'Awaiting POP',
    createdAt: '2026-11-30T14:22:00Z',
  },
  {
    id: 'RES-2026-103',
    tourId: 'ponta-do-ouro-crossover',
    tourTitle: 'Ponta Do Ouro, Mozambique — Ultimate Cross Over',
    guestName: 'Thabo Maseko',
    whatsappPhone: '+268 7688 3104',
    guests: 3,
    pickupPoint: 'Mbabane: Nandos behind Hilton (9:00 AM)',
    pricePerPerson: 750,
    depositPerPerson: 200,
    totalCost: 2250,
    depositDue: 600,
    balanceDue: 1650,
    depositStatus: 'Paid',
    createdAt: '2026-12-01T09:05:00Z',
  },
  {
    id: 'RES-2026-104',
    tourId: 'ponta-do-ouro-crossover',
    tourTitle: 'Ponta Do Ouro, Mozambique — Ultimate Cross Over',
    guestName: 'Lindiwe Simelane',
    whatsappPhone: '+27 63 442 8819',
    guests: 1,
    pickupPoint: 'Manzini: The George Hotel (10:00 AM)',
    pricePerPerson: 750,
    depositPerPerson: 200,
    totalCost: 750,
    depositDue: 200,
    balanceDue: 550,
    depositStatus: 'Awaiting POP',
    createdAt: '2026-12-02T08:40:00Z',
  },
];

export const REGIONAL_DESTINATIONS: RegionalDestination[] = [
  {
    id: 'dest-eswatini',
    name: 'Eswatini',
    tagline: 'Royal Heritage & Highlands',
    description:
      'Ancient kingdoms, mist-wrapped Malolotja peaks, thriving artisan cooperatives, and intimate rhino sanctuaries—explored from our home base in Mbabane.',
    image: '/src/assets/images/hero_eswatini_highlands_1796233818590.jpg',
    actionLabel: 'View Eswatini Tours',
    filterValue: 'Eswatini',
  },
  {
    id: 'dest-south-africa',
    name: 'South Africa',
    tagline: 'Safari & Coast',
    description:
      'Seamless cross-border routes linking Mbabane with Kruger Big Five game reserves, the Mpumalanga Panorama Route, and Durban’s Golden Mile.',
    image: '/src/assets/images/tour_kruger_safari_1796233820193.jpg',
    actionLabel: 'View South Africa Tours',
    filterValue: 'South Africa',
  },
  {
    id: 'dest-mozambique',
    name: 'Mozambique',
    tagline: 'Island & Beach Escapes',
    description:
      'Just hours from Eswatini’s eastern border, discover Ponta Do Ouro crossovers, Maputo’s coastal boulevards, seafood markets, and warm Indian Ocean shores.',
    image: '/src/assets/images/tour_maputo_coast_1796233819997.jpg',
    actionLabel: 'View Mozambique Tours',
    filterValue: 'Mozambique',
  },
  {
    id: 'dest-namibia',
    name: 'Namibia',
    tagline: 'Desert Luxury',
    description:
      'Bespoke multi-country itineraries extending across towering Sossusvlei dunes, Etosha salt pans, and curated desert camps.',
    image: '/src/assets/images/tour_namibia_dunes_1796233820658.jpg',
    actionLabel: 'Plan Custom Namibia Trip',
  },
];

export const CORE_SERVICES: CoreService[] = [
  {
    number: '01.',
    title: 'Group & Private Tours',
    description:
      'Flexible small-group departures and bespoke private itineraries led by seasoned Eswatini and Southern African driver-guides.',
    detail: 'Door-to-door pickup in Mbabane, Ezulwini & Manzini',
    iconKey: 'tours',
  },
  {
    number: '02.',
    title: 'Cultural & Safari Experiences',
    description:
      'Authentic Swazi heritage immersions, artisan craft trails, mountain canopy hikes, and Big Five cross-border wildlife safaris.',
    detail: 'Curated local access & conservation-first operators',
    iconKey: 'safari',
  },
  {
    number: '03.',
    title: 'Airport Transfers & Shuttles',
    description:
      'Punctual meet-and-greet transfers connecting King Mswati III International Airport (Sikhuphe) with lodges and regional borders.',
    detail: 'Sikhuphe (SHO), OR Tambo & Maputo corridors',
    iconKey: 'transfers',
  },
  {
    number: '04.',
    title: 'Accommodation Arrangements',
    description:
      'Vetted lodges, boutique hotels, bush camps, and coastal guesthouses selected to match your comfort level and route.',
    detail: 'Seamless check-in & full-board itinerary pairing',
    iconKey: 'accommodation',
  },
];
