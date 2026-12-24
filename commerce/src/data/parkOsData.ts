export interface ParkOsModuleSpec {
  id:
    | 'marketplace-os'
    | 'booking-os'
    | 'experience-os'
    | 'education-os'
    | 'creator-os'
    | 'events-os'
    | 'payments-os'
    | 'analytics-os';
  number: string;
  name: string;
  headline: string;
  coreResponsibility: string;
  sharedIdentityIntegration: string;
  primaryWorkflows: string[];
}

export interface DigitalServiceCategory {
  id: number;
  name: string;
  pillar:
    | 'Entertainment'
    | 'Tourism & Visitor Services'
    | 'Education & Creativity'
    | 'Lifestyle & Personal Services'
    | 'Commerce & Professional Services';
  accessTier: 'Free Core Included' | 'Freemium + Pro' | 'Paid Booking / Pass';
  description: string;
  providerType: string;
}

export interface DigitalServiceListing {
  id: string;
  categoryId: number;
  categoryName: string;
  pillar: DigitalServiceCategory['pillar'];
  title: string;
  providerName: string;
  priceLabel: string;
  durationOrFormat: string;
  isVirtualAirspace: boolean;
  isFreeCore: boolean;
  summary: string;
}

export interface EntertainmentDivisionSpec {
  id: string;
  number: string;
  name: string;
  purpose: string;
  targetAudience: string;
  freeExperiences: string;
  paidExperiences: string;
  technologyStack: string;
  staffingRoleNeed: string;
  commercialModel: string;
  safetyModeration: string;
  keyMetrics: string;
}

export interface AnnualCalendarEvent {
  id: string;
  cadence: 'Daily' | 'Weekly' | 'Monthly' | 'Seasonal' | 'International' | 'Corporate & Institutional';
  window: string;
  title: string;
  division: string;
  zoneOrVenue: string;
  accessModel: 'Free Open Access' | 'Ticketed Premium' | 'Sponsored Showcase';
  description: string;
}

export interface EmploymentCategorySpec {
  id: string;
  number: string;
  title: string;
  rolePurpose: string;
  coreTasks: string[];
  requiredSkills: string[];
  entryQualifications: string;
  workModel: string;
  incomeMechanism: string;
  suggestedPayStructure: string;
  growthPath: string;
  complianceSafeguards: string;
}

export interface WorkforceStageSpec {
  stage: string;
  activePeople: number;
  planningTimeline: string;
  primaryRoleMix: string;
  monthlyPayrollOrPayoutEstimateUsd: number;
  fundingAssumption: string;
  caveat: string;
}

export interface CommercialRevenueStream {
  id: string;
  number: string;
  name: string;
  payer: string;
  pricingMechanism: string;
  riskAndSafeguard: string;
}

export interface FinancialScenarioProjection {
  scenario: 'Conservative' | 'Base Planning' | 'Ambitious Growth';
  monthlyVisitors: number;
  conversionPct: number;
  villageOccupancyPct: number;
  annualGrossPlatformVolumeUsd: number;
  annualOperatorNetRevenueUsd: number;
  annualOperatingCostsUsd: number;
  projectedNetOperatingMarginPct: number;
  assumptionsNote: string;
}

export interface ComparativeBenchmarkEntry {
  institution: string;
  country: string;
  benchmarkCategory: string;
  operatingStructure: string;
  publishedFactAndFigure: string;
  sourceAndFiscalDate: string;
  adaptationLessonForDcs: string;
}

export interface KpiDefinition {
  code: string;
  name: string;
  formula: string;
  pillar: 'Visitor' | 'Commercial' | 'Workforce' | 'Safety & Ecology';
}

export const GREAT_PARK_DIGITAL_OS_MODULES: ParkOsModuleSpec[] = [
  {
    id: 'marketplace-os',
    number: '01',
    name: 'Marketplace OS',
    headline: '25-Category Digital Service & Experience Catalog',
    coreResponsibility:
      'Unified service discovery across Entertainment, Visitor Tourism, Botanical Education, Lifestyle Coaching, and Eco-Commerce using one shared Digital Valley identity.',
    sharedIdentityIntegration: 'Uses single GIP Member / Visitor SSO + verified Merchant SIO directory credentials.',
    primaryWorkflows: ['25-Category filterable storefront', 'Free vs. paid transparent tagging', 'Merchant autonomous checkout routing'],
  },
  {
    id: 'booking-os',
    number: '02',
    name: 'Booking OS',
    headline: 'Time-Slot, Capacity & Weather-Linked Reservations',
    coreResponsibility:
      'Coordinates Conservatory timed entry, Sky Adventure attraction slots, guided expeditions, and virtual studio bookings with real-time wind/weather interlocks.',
    sharedIdentityIntegration: 'Links visitor pass QR/ID directly to operator capacity tables and weather alert notifications.',
    primaryWorkflows: ['Capacity-capped timed reservations', 'Automated weather-hold alerts', 'Adaptive accessibility slot tags'],
  },
  {
    id: 'experience-os',
    number: '03',
    name: 'Experience OS',
    headline: 'Free Core Park Relaxation, Virtual Airspace & AI Park Guide',
    coreResponsibility:
      'Guarantees calm, barrier-free core botanical park access alongside Daytime/Sunset/Nighttime lighting modes, Virtual Airspace flights, and an AI Park Concierge.',
    sharedIdentityIntegration: 'Persists saved zones, accessibility preferences (≤5% paths, quiet sanctuaries), and custom itineraries.',
    primaryWorkflows: ['Always-free Core Sanctuary access', 'Virtual Airspace flight separation badge', 'AI Park Guide concierge'],
  },
  {
    id: 'education-os',
    number: '04',
    name: 'Education OS',
    headline: 'Botanical, Wildlife, Art & Aviation STEM Academies',
    coreResponsibility:
      'Hosts structured horticulture masterclasses, Faunora wildlife monitoring labs, Flight Centre aerodynamics modules, and youth cultural workshops.',
    sharedIdentityIntegration: 'Issues verified participation certificates and tracks educator & institutional classroom bookings.',
    primaryWorkflows: ['Botanical & Wildlife discovery syllabi', 'Aviation STEM curriculum', 'Live conservatory ecology labs'],
  },
  {
    id: 'creator-os',
    number: '05',
    name: 'Creator OS',
    headline: '14-Category Workforce, Independent Creators & IP Licensing',
    coreResponsibility:
      'Enables independent artists, botanists, guides, and spatial developers to publish experiences, apply across 14 role categories, and license original work with strict third-party IP respect.',
    sharedIdentityIntegration: 'Bound to GIP creator attestation; strictly prohibits unauthorized third-party brand or park assets.',
    primaryWorkflows: ['14-Category workforce opportunity board', '25→100→500→1,000 staged modeling', 'Original asset & festival submission'],
  },
  {
    id: 'events-os',
    number: '06',
    name: 'Events OS',
    headline: '12 Entertainment Divisions, Annual Calendar & Safety Ops',
    coreResponsibility:
      'Manages seasonal floral/light festivals, independent organizer applications, Sky Adventure weather closures, incident reporting, and post-event visitor feedback.',
    sharedIdentityIntegration: 'Connects event organizers, venue schedules, and safety marshals under one operational console.',
    primaryWorkflows: ['Annual programme calendar', 'Independent organizer submission queue', 'Incident reporting & feedback log'],
  },
  {
    id: 'payments-os',
    number: '07',
    name: 'Payments and Revenue OS',
    headline: 'Merchant Checkout Autonomy & 12-Stream Financial Modeling',
    coreResponsibility:
      'Models Village leases ($57,900/mo gross baseline), attraction concession revenue shares, sponsorship tiers, and scenario stress-tests while preserving tenant payment autonomy.',
    sharedIdentityIntegration: 'Maps transparent settlement rules without mandatory lock-in on third-party merchant checkouts.',
    primaryWorkflows: ['Occupancy sensitivity (50%–100%)', 'Conservative/Base/Ambitious P&L', 'Operator revenue-share ledgers'],
  },
  {
    id: 'analytics-os',
    number: '08',
    name: 'Analytics OS',
    headline: '16 Standardized KPIs & Comparative Benchmark Research',
    coreResponsibility:
      'Tracks conversion, retention, accessibility usage, operator safety compliance, and empirical benchmarks against global botanical institutions with dated citations.',
    sharedIdentityIntegration: 'Aggregates anonymized, privacy-safe operational metrics with zero invasive behavioral profiling.',
    primaryWorkflows: ['16 formal KPI formulas', 'Sky Adventure uptime & safety metrics', 'Fact vs. Estimate benchmark audit'],
  },
];

export const DIGITAL_SERVICE_CATEGORIES_25: DigitalServiceCategory[] = [
  // Entertainment (1–5)
  { id: 1, name: 'Virtual forest adventures', pillar: 'Entertainment', accessTier: 'Free Core Included', description: 'Guided interactive exploration of Sylvarune Forest and Nymbrel Hollow mist trails.', providerType: 'Digital Park Rangers & 3D Ecologists' },
  { id: 2, name: 'Virtual paragliding simulations', pillar: 'Entertainment', accessTier: 'Freemium + Pro', description: 'Simulated ridge-soaring in Digital Valley Virtual Airspace—distinct from real aviation.', providerType: 'Virtual Aviation Studio' },
  { id: 3, name: 'Digital balloon tours', pillar: 'Entertainment', accessTier: 'Freemium + Pro', description: 'Panoramic twilight airship & balloon flights over Auralith Falls and Lumaqua.', providerType: 'Digital Valley Airspace Crew' },
  { id: 4, name: 'Cosmic entertainment and astronomy', pillar: 'Entertainment', accessTier: 'Free Core Included', description: 'Dark-sky Starlight Lagoon stargazing & planetarium dome sky recitals.', providerType: 'Resident Astronomers & Musicians' },
  { id: 5, name: 'Digital escape rooms', pillar: 'Entertainment', accessTier: 'Paid Booking / Pass', description: 'Botanical & architectural puzzle quests staged across Nymbrel Hollow & pavilions.', providerType: 'Interactive Narrative Designers' },

  // Tourism and visitor services (6–10)
  { id: 6, name: 'AI personal park guide', pillar: 'Tourism & Visitor Services', accessTier: 'Free Core Included', description: 'Multilingual conversational concierge tailoring accessible routes, time-of-day stops, and safety info.', providerType: 'Great Park Digital OS Core' },
  { id: 7, name: 'Guided digital tours', pillar: 'Tourism & Visitor Services', accessTier: 'Freemium + Pro', description: 'Live & audio-described expeditions led by horticulturalists and architectural docents.', providerType: 'Certified Park Docents' },
  { id: 8, name: 'Personal itinerary planning', pillar: 'Tourism & Visitor Services', accessTier: 'Free Core Included', description: 'Zero-dark-pattern custom schedule builder across 8 zones & 5 Villages.', providerType: 'Visitor Experience OS' },
  { id: 9, name: 'Digital reservations', pillar: 'Tourism & Visitor Services', accessTier: 'Free Core Included', description: 'Unified timed passes for Conservatories, Sky Adventure pads & Waterfront dining.', providerType: 'Booking OS' },
  { id: 10, name: 'Digital memory studio', pillar: 'Tourism & Visitor Services', accessTier: 'Freemium + Pro', description: 'Privacy-first souvenir botanical portraits & custom postcard prints from scenic vistas.', providerType: 'Digital Media Photographers' },

  // Education and creativity (11–15)
  { id: 11, name: 'Digital botanical academy', pillar: 'Education & Creativity', accessTier: 'Freemium + Pro', description: 'Structured plant taxonomy, urban ecology, and climate-resilient horticulture courses.', providerType: 'Botanical Faculty & Curators' },
  { id: 12, name: 'Wildlife discovery programmes', pillar: 'Education & Creativity', accessTier: 'Free Core Included', description: 'Wetland pollinator, songbird acoustic, and Faunora Reserve habitat field labs.', providerType: 'Conservation Biologists' },
  { id: 13, name: 'Digital art workshops', pillar: 'Education & Creativity', accessTier: 'Paid Booking / Pass', description: 'Sculpture geometry, botanical illustration, and nocturnal light-design classes.', providerType: 'Arts Quarter Studio Collective' },
  { id: 14, name: 'Music and performance classes', pillar: 'Education & Creativity', accessTier: 'Paid Booking / Pass', description: 'Chamber acoustics, ambient soundscape composition, and live amphitheater coaching.', providerType: 'Performing Arts Educators' },
  { id: 15, name: 'Digital aviation academy', pillar: 'Education & Creativity', accessTier: 'Freemium + Pro', description: 'STEM flight physics, meteorology, and virtual flight fundamentals at the Aviation Centre.', providerType: 'Aviation Educators (Non-Licensing STEM)' },

  // Lifestyle and personal services (16–20)
  { id: 16, name: 'Online fitness coaching', pillar: 'Lifestyle & Personal Services', accessTier: 'Paid Booking / Pass', description: 'Low-impact scenic trail endurance, mobility coaching, and breath-paced movement.', providerType: 'Certified Wellness Coaches' },
  { id: 17, name: 'Meditation and relaxation', pillar: 'Lifestyle & Personal Services', accessTier: 'Free Core Included', description: 'Guided <45 dBA Sanctuary mindfulness sessions alongside Starlight Lagoon & lotus coves.', providerType: 'Sanctuary & Acoustic Practitioners' },
  { id: 18, name: 'Virtual event planning', pillar: 'Lifestyle & Personal Services', accessTier: 'Paid Booking / Pass', description: 'Curated cultural gatherings, chamber concerts, and botanical private receptions.', providerType: 'Independent Event Producers' },
  { id: 19, name: 'Personal design services', pillar: 'Lifestyle & Personal Services', accessTier: 'Paid Booking / Pass', description: 'Biophilic home conservatory styling, landscape consultations, and digital space curation.', providerType: 'Independent Landscape & Interior Studios' },
  { id: 20, name: 'Language and cultural learning', pillar: 'Lifestyle & Personal Services', accessTier: 'Freemium + Pro', description: 'Cross-cultural botanical heritage salons & multilingual conversational cafés.', providerType: 'Global Cultural Instructors' },

  // Commerce and professional services (21–25)
  { id: 21, name: 'Digital and physical merchandise', pillar: 'Commerce & Professional Services', accessTier: 'Paid Booking / Pass', description: 'Original botanical prints, field journals, and artisanal ceramics via autonomous merchant checkouts.', providerType: 'Village Shop Merchants' },
  { id: 22, name: 'Wellness & seasonal membership passes', pillar: 'Commerce & Professional Services', accessTier: 'Paid Booking / Pass', description: 'Optional multi-visit Conservatory & Festival seasonal passes (Core Park always remains free).', providerType: 'Great Park Pass Desk' },
  { id: 23, name: 'Eco-product & craft marketplace', pillar: 'Commerce & Professional Services', accessTier: 'Paid Booking / Pass', description: 'Sustainable horticultural tools, organic teas, and fair-trade crafts from curated shops.', providerType: 'Garden & Wellness Quarter Vendors' },
  { id: 24, name: 'B2B creator consulting & sponsorships', pillar: 'Commerce & Professional Services', accessTier: 'Paid Booking / Pass', description: 'Transparent festival patron sponsorships, botanical research grants & exhibition partnerships.', providerType: 'Commerce Square Brands & SIOs' },
  { id: 25, name: 'Visitor concierge & group logistics', pillar: 'Commerce & Professional Services', accessTier: 'Freemium + Pro', description: 'Accessibility shuttle bookings, school group STEM coordination & multilingual delegation hosting.', providerType: 'Guest Operations Coordinators' },
];

export const DIGITAL_SERVICE_LISTINGS: DigitalServiceListing[] = [
  {
    id: 'srv-01',
    categoryId: 1,
    categoryName: 'Virtual forest adventures',
    pillar: 'Entertainment',
    title: 'Sylvarune Dawn Canopy & Nymbrel Mist Walk',
    providerName: 'Great Park Ranger Desk',
    priceLabel: 'Free Core Access',
    durationOrFormat: '35 min · Self-Guided / Interactive 3D',
    isVirtualAirspace: false,
    isFreeCore: true,
    summary: 'Step-free botanical audio walk through the northern woodland and waterfall mist glades.',
  },
  {
    id: 'srv-02',
    categoryId: 2,
    categoryName: 'Virtual paragliding simulations',
    pillar: 'Entertainment',
    title: 'Veylora Ridge Thermal Glide (Simulated)',
    providerName: 'Digital Valley Virtual Airspace Studio',
    priceLabel: '$18 Session / Free Web Preview',
    durationOrFormat: '20 min · Adaptive VR Pod or WebGL',
    isVirtualAirspace: true,
    isFreeCore: false,
    summary: 'Zero-risk simulated paraglider descent over Auralith Falls. Clearly distinct from off-site physical aviation.',
  },
  {
    id: 'srv-03',
    categoryId: 3,
    categoryName: 'Digital balloon tours',
    pillar: 'Entertainment',
    title: 'Sunset Aerostat Flight over Lumaqua River',
    providerName: 'Digital Valley Virtual Airspace Studio',
    priceLabel: '$12 Group Pod',
    durationOrFormat: '25 min · Multi-Visitor Virtual Gondola',
    isVirtualAirspace: true,
    isFreeCore: false,
    summary: 'Golden-hour scenic virtual balloon cruise linking Digital Commerce Square to Starlight Lagoon.',
  },
  {
    id: 'srv-04',
    categoryId: 4,
    categoryName: 'Cosmic entertainment and astronomy',
    pillar: 'Entertainment',
    title: 'Starlight Lagoon Dark-Sky Constellation Recital',
    providerName: 'Observatory Cultural Collective',
    priceLabel: 'Free Public Nightly Viewing',
    durationOrFormat: '45 min · Nighttime Sanctuary Plaza',
    isVirtualAirspace: false,
    isFreeCore: true,
    summary: 'Zero-glare celestial sky guide accompanied by low-volume acoustic cello.',
  },
  {
    id: 'srv-05',
    categoryId: 11,
    categoryName: 'Digital botanical academy',
    pillar: 'Education & Creativity',
    title: 'Closed-Loop Bio-Swales & Urban Forest Cooling Lab',
    providerName: 'Living Planet Faculty',
    priceLabel: '$29 Workshop (Free Educator Grant)',
    durationOrFormat: '60 min · Live Conservatory + Remote Stream',
    isVirtualAirspace: false,
    isFreeCore: false,
    summary: 'Hands-on hydrology & native plant ecology session led by botanical curators.',
  },
  {
    id: 'srv-06',
    categoryId: 12,
    categoryName: 'Wildlife discovery programmes',
    pillar: 'Education & Creativity',
    title: 'Faunora Reserve Pollinator & Songbird Field Hour',
    providerName: 'Faunora Conservation Desk',
    priceLabel: 'Free Community Programme',
    durationOrFormat: '40 min · Morning Boardwalk Walk',
    isVirtualAirspace: false,
    isFreeCore: true,
    summary: 'Identify wetland birds and native pollinators using non-intrusive acoustic field kits.',
  },
  {
    id: 'srv-07',
    categoryId: 15,
    categoryName: 'Digital aviation academy',
    pillar: 'Education & Creativity',
    title: 'Mountain Micro-Meteorology & Aerodynamics Intro',
    providerName: 'Flight & Aviation Experience Centre',
    priceLabel: '$19 Youth & Adult Lab',
    durationOrFormat: '50 min · STEM Classroom + Wind Demo',
    isVirtualAirspace: true,
    isFreeCore: false,
    summary: 'Educational science session explaining valley wind shear, lift, and tethered aerostat safety.',
  },
  {
    id: 'srv-08',
    categoryId: 17,
    categoryName: 'Meditation and relaxation',
    pillar: 'Lifestyle & Personal Services',
    title: 'Auralith Falls Acoustic Sanctuary Breath Session',
    providerName: 'Wellness Quarter Collective',
    priceLabel: 'Free Morning Community Circle',
    durationOrFormat: '30 min · Whisper-Zone Stone Deck',
    isVirtualAirspace: false,
    isFreeCore: true,
    summary: 'Natural waterfall white-noise mindfulness beside the quiet Sanctuary cove.',
  },
  {
    id: 'srv-09',
    categoryId: 21,
    categoryName: 'Digital and physical merchandise',
    pillar: 'Commerce & Professional Services',
    title: 'Sylvarune Botanical Monograph & Linen Tote',
    providerName: 'Atlas & Architecture Press (AC-001)',
    priceLabel: '$34 · Merchant Direct Checkout',
    durationOrFormat: 'Village Pickup or Global Dispatch',
    isVirtualAirspace: false,
    isFreeCore: false,
    summary: 'Independent studio edition printed on FSC-certified paper; merchant retains checkout control.',
  },
  {
    id: 'srv-10',
    categoryId: 23,
    categoryName: 'Eco-product & craft marketplace',
    pillar: 'Commerce & Professional Services',
    title: 'Nymbrel Heirloom Botanical Tea Tin Set',
    providerName: 'Veylora Herbal Tea Bar (GP-005)',
    priceLabel: '$28 · Merchant Direct Checkout',
    durationOrFormat: 'Garden Promenade Collection',
    isVirtualAirspace: false,
    isFreeCore: false,
    summary: 'Small-batch herbal infusions curated in Garden Promenade without platform checkout lock-in.',
  },
];

export const ENTERTAINMENT_DIVISIONS_12: EntertainmentDivisionSpec[] = [
  {
    id: 'div-01',
    number: '01',
    name: 'Botanical & Ecological Cinema & Sound',
    purpose: 'Curate nature documentaries, seasonal phenology recitals, and acoustic field recordings.',
    targetAudience: 'Families, eco-tourists, nature photographers & students',
    freeExperiences: 'Open-air evening lagoon acoustic projections & daytime soundwalks',
    paidExperiences: 'Conservatory twilight chamber & film premieres',
    technologyStack: 'Low-glare laser projection + directional spatial audio',
    staffingRoleNeed: 'Acoustic Designer, Wildlife Field Recordist',
    commercialModel: 'Free core programming underwritten by institutional cultural patrons',
    safetyModeration: 'Zero loud PA spillover into Faunora Reserve (<45 dBA limit)',
    keyMetrics: 'Attendance, quiet-zone compliance, dwell quality',
  },
  {
    id: 'div-02',
    number: '02',
    name: 'Sky Adventure & Aerial Experiences (Kestrelith)',
    purpose: 'Deliver controlled adventure rides, aviation STEM education, and Virtual Airspace sims.',
    targetAudience: 'Adventure travelers, youth STEM groups, virtual explorers',
    freeExperiences: 'Spectator terraces, meteorology board & Virtual Airspace preview',
    paidExperiences: 'Zipline, tethered balloon, wind tunnel, sky tower & off-site partner paragliding',
    technologyStack: 'Wind/lightning telemetry, booking capacity lock & VR motion pods',
    staffingRoleNeed: 'Certified Ride Operators, Aviation Educators, Safety Marshals',
    commercialModel: '15%–20% independent operator concession & revenue-sharing agreements',
    safetyModeration: 'Mandatory weather holds, separate controlled pads & credential audits',
    keyMetrics: 'Zero safety incidents, weather uptime, verified partner compliance',
  },
  {
    id: 'div-03',
    number: '03',
    name: 'Performing Arts & Acoustic Amphitheater',
    purpose: 'Stage chamber music, world folk ensembles, and spoken-word recitals in open travertine bowls.',
    targetAudience: 'Arts patrons, evening park visitors, cultural delegations',
    freeExperiences: 'Daily twilight acoustic recitals & weekend ensemble performances',
    paidExperiences: 'Ticketed gala evenings & artist masterclasses',
    technologyStack: 'Passive stone shell acoustics + adaptive assistive-listening loops',
    staffingRoleNeed: 'Stage Producer, Live Sound Technician, Accessibility Usher',
    commercialModel: '80/20 independent artist ticket split + arts patron underwriting',
    safetyModeration: 'Curfew at 22:00 and real-time decibel monitoring',
    keyMetrics: 'Performer payout share, accessible seat fill rate',
  },
  {
    id: 'div-04',
    number: '04',
    name: 'Sculpture, Light & Digital Art Biennials',
    purpose: 'Commission rotating Champagne Gold & Teal kinetic works and nocturnal light sculptures.',
    targetAudience: 'Designers, collectors, art students, cultural travelers',
    freeExperiences: '24/7 open-air Meridian Helix sculpture trail',
    paidExperiences: 'Curator twilight walks & collector studio salons in AC Quarter',
    technologyStack: 'Dark-sky shielded LED & wind-responsive kinetic bearings',
    staffingRoleNeed: 'Curator, Kinetic Maintenance Engineer, Docent',
    commercialModel: 'Gallery studio sales (merchant autonomous) + exhibition grants',
    safetyModeration: 'IP originality review rejecting copied iconic landmarks',
    keyMetrics: 'Original works commissioned, public engagement scores',
  },
  {
    id: 'div-05',
    number: '05',
    name: 'Botanical Discovery & Floral Festivals',
    purpose: 'Celebrate seasonal blooms across Floral Kingdom and Living Planet Conservatories.',
    targetAudience: 'Horticulturists, families, garden designers, schools',
    freeExperiences: 'All outdoor Floral Kingdom four-season parterre displays',
    paidExperiences: 'Rare orchid conservatory night walks & arrangement workshops',
    technologyStack: 'Phenology lighting presets + QR taxonomy field cards',
    staffingRoleNeed: 'Master Horticulturist, Exhibition Coordinator',
    commercialModel: 'Botanical Academy workshops + GP Village floral retail spillover',
    safetyModeration: 'Allergen & non-toxic plant labeling on accessible raised beds',
    keyMetrics: '350+ species maintained, festival repeat visits',
  },
  {
    id: 'div-06',
    number: '06',
    name: 'Virtual Worlds, Gamified Trails & Escape Quests',
    purpose: 'Turn Nymbrel Hollow & Digital Valley into collaborative puzzle quests and browser adventures.',
    targetAudience: 'Teens, families, remote Planet America members',
    freeExperiences: 'Self-paced ecological scavenger hunt with digital field badges',
    paidExperiences: 'Hosted 60-minute Digital Escape Room adventures',
    technologyStack: 'Three.js / WebGL spatial clues + Booking OS team slots',
    staffingRoleNeed: 'Narrative Designer, Game Master Host',
    commercialModel: 'Team ticket bookings + safe non-gambling progression',
    safetyModeration: 'Strictly zero loot boxes, zero predatory timers, child-safe chat rules',
    keyMetrics: 'Completion rate, family satisfaction, zero unsafe moderation flags',
  },
  {
    id: 'div-07',
    number: '07',
    name: 'Astronomy, Night Sky & Conservatory Nocturne',
    purpose: 'Use dark-sky compliance around Starlight Lagoon for telescope nights and cosmic shows.',
    targetAudience: 'Astronomy clubs, night strollers, youth science camps',
    freeExperiences: 'Nightly shielded pathway lighting & weekend telescope evenings',
    paidExperiences: 'Deep-sky photography labs & private conservatory roof viewings',
    technologyStack: 'Smart sky-quality meters & full-cutoff warm bollards',
    staffingRoleNeed: 'Astronomer Docent, Dark-Sky Lighting Steward',
    commercialModel: 'Freemium sky-pass workshops + telescope equipment partners',
    safetyModeration: 'Glare control protecting wildlife & pedestrian night vision',
    keyMetrics: 'Upward light spill ≤15%, clear-sky program attendance',
  },
  {
    id: 'div-08',
    number: '08',
    name: 'Sanctuary Wellness & Restorative Movement',
    purpose: 'Anchor meditation circles, quiet forest bathing, and accessible lakeside yoga.',
    targetAudience: 'Wellness travelers, remote professionals, seniors',
    freeExperiences: 'Open dawn quietude hours & self-guided breath trails',
    paidExperiences: 'Small-group practitioner sessions in Wellness Quarter',
    technologyStack: 'Ambient decibel signage + quiet audio headsets',
    staffingRoleNeed: 'Certified Breathwork / Mobility Coaches',
    commercialModel: 'Studio passes via Wellness Quarter practitioners',
    safetyModeration: 'Non-medical disclaimer & accessible pacing standards',
    keyMetrics: 'Acoustic quietude (<45 dBA), participant calm ratings',
  },
  {
    id: 'div-09',
    number: '09',
    name: 'Culinary Waterfront & Harvest Showcases',
    purpose: 'Connect Waterfront & Garden Promenade kitchens with seasonal culinary pop-ups.',
    targetAudience: 'Food enthusiasts, Digital Commerce Square executives, tourists',
    freeExperiences: 'Open harvest market browsing & spice/tea sampling lawns',
    paidExperiences: 'Chef tasting terraces & multi-course conservatory dinners',
    technologyStack: 'Digital menu allergen tags + Dining table reservation links',
    staffingRoleNeed: 'Culinary Producers, Food Safety Inspectors',
    commercialModel: '100% merchant autonomous food sales + seasonal table bookings',
    safetyModeration: 'Allergen transparency & sustainable zero-single-use-plastic charter',
    keyMetrics: 'Seated turnover comfort, zero waste target',
  },
  {
    id: 'div-10',
    number: '10',
    name: 'Youth STEAM, Aviation & Ecology Camps',
    purpose: 'Educate students on biodiversity, closed-loop water engineering, and flight physics.',
    targetAudience: 'K–12 schools, youth programs, homeschool co-ops',
    freeExperiences: 'Dedicated weekly school scholarships & open lab exhibits',
    paidExperiences: 'Multi-day digital/hybrid summer STEM academies',
    technologyStack: 'Interactive water-table & aviation wind simulators',
    staffingRoleNeed: 'Vetted Youth Educators, Child-Safety Officers',
    commercialModel: 'Sponsored school bursaries + tuition-supported cohorts',
    safetyModeration: 'Mandatory background checks, parent consent & zero direct unmoderated messaging',
    keyMetrics: 'Students served, scholarship ratio, safety audit score',
  },
  {
    id: 'div-11',
    number: '11',
    name: 'International Cultural & Heritage Exchange Weeks',
    purpose: 'Showcase global gardens, traditional music, and craftsmanship without copying landmarks.',
    targetAudience: 'Global Planet America citizens, diplomatic & business guests',
    freeExperiences: 'Cultural pavilions, open folk performances & craft markets',
    paidExperiences: 'Language salons, tea ceremonies & private trade dinners',
    technologyStack: 'Multilingual live captions in AI Park Guide',
    staffingRoleNeed: 'Cultural Liaison, Multilingual Event Hosts',
    commercialModel: 'Cultural sponsor partnerships + artisan booth revenue',
    safetyModeration: 'Strict cultural respect & authentic attribution guidelines',
    keyMetrics: 'Nations represented, visitor cultural feedback',
  },
  {
    id: 'div-12',
    number: '12',
    name: 'Corporate Forums, Retreats & District A–Z Bridges',
    purpose: 'Host executive summits linking Digital Commerce Square leaders with restorative nature.',
    targetAudience: 'Commerce Square 26 District tenants, institutional delegations',
    freeExperiences: 'Public walking summits along Aerivane Sky-Bridges',
    paidExperiences: 'Private conservatory board retreats & evening hospitality charters',
    technologyStack: 'GIP SIO™ delegation matching + Events OS concierge',
    staffingRoleNeed: 'Corporate Hospitality Producer, SIO Liaison',
    commercialModel: 'Institutional venue charter fees funding free public park upkeep',
    safetyModeration: 'Zero exclusive privatization closing core public trails',
    keyMetrics: 'Charter revenue supporting free park operations, guest satisfaction',
  },
];

export const ANNUAL_PROGRAMME_CALENDAR: AnnualCalendarEvent[] = [
  {
    id: 'cal-daily',
    cadence: 'Daily',
    window: '07:00 – 22:00 Year-Round',
    title: 'Dawn Sanctuary Quietude, Hourly Auralith Mist & Twilight Sky-Bridge Glow',
    division: 'Sanctuary Wellness & Nighttime Nocturne',
    zoneOrVenue: 'Starlight Lagoon · Grand Water Gardens · Aerivane Trail',
    accessModel: 'Free Open Access',
    description: 'Core daily park rhythm shifting automatically across Daytime, Sunset, and Nighttime atmospheres.',
  },
  {
    id: 'cal-weekly',
    cadence: 'Weekly',
    window: 'Sat & Sun Mornings / Friday Dusk',
    title: 'Faunora Wildlife Walk, Aviation STEM Demo & Twilight Chamber Recital',
    division: 'Youth STEAM + Performing Arts',
    zoneOrVenue: 'Faunora Reserve · Aviation Centre · Arts Amphitheater',
    accessModel: 'Free Open Access',
    description: 'Recurring community programming keeping nature education and live acoustic culture accessible.',
  },
  {
    id: 'cal-monthly',
    cadence: 'Monthly',
    window: 'New Moon Saturday',
    title: 'Dark-Sky Telescope Night & Virtual Airspace Group Expedition',
    division: 'Astronomy & Virtual Worlds',
    zoneOrVenue: 'Starlight Lagoon Reserve & Kestrelith Virtual Bays',
    accessModel: 'Free Open Access',
    description: 'Shielded-light stargazing paired with guided Digital Valley Virtual Airspace tours.',
  },
  {
    id: 'cal-seasonal-spring',
    cadence: 'Seasonal',
    window: 'Spring (Mar – May)',
    title: 'Nymbrel Bloom Awakening & Pollinator Parterre Opening',
    division: 'Botanical Discovery & Floral Festivals',
    zoneOrVenue: 'Floral Kingdom & Garden Promenade',
    accessModel: 'Free Open Access',
    description: 'Chromatic spring bulb & blossom showcases curated across GP Village terraces.',
  },
  {
    id: 'cal-seasonal-summer',
    cadence: 'Seasonal',
    window: 'Summer (Jun – Aug)',
    title: 'Aerivane Summer Solstice & Waterfront Culinary Harvest',
    division: 'Culinary Waterfront & Sky Adventure',
    zoneOrVenue: 'Lumaqua Waterfront Quarter & Kestrelith Grounds',
    accessModel: 'Ticketed Premium',
    description: 'Extended golden-hour water dining alongside controlled aerial & virtual flight exhibitions.',
  },
  {
    id: 'cal-international',
    cadence: 'International',
    window: 'Autumn (Oct)',
    title: 'Global Botanical, Kinetic Art & Conservation Biennial',
    division: 'Sculpture Biennials & Cultural Heritage',
    zoneOrVenue: 'Living Planet Conservatories & Arts Quarter',
    accessModel: 'Free Open Access',
    description: 'Cross-border exhibition of original kinetic sculptures, climate horticulture, and crafts.',
  },
  {
    id: 'cal-corporate',
    cadence: 'Corporate & Institutional',
    window: 'Quarterly',
    title: 'Digital Commerce Square A–Z Leadership & Sustainability Forum',
    division: 'Corporate Forums & District Bridges',
    zoneOrVenue: 'Conservatory Gala Terrace & Meridian Plaza',
    accessModel: 'Sponsored Showcase',
    description: 'Convenes District A–Z tenants, exchange houses, and park ecologists with proceeds supporting free public access.',
  },
];

export const EMPLOYMENT_CATEGORIES_14: EmploymentCategorySpec[] = [
  {
    id: 'emp-01',
    number: '01',
    title: 'Digital Park Guides & Experience Hosts',
    rolePurpose: 'Welcome visitors, lead live botanical/architectural walks, and operate bilingual arrival concierge desks.',
    coreTasks: ['Conduct scheduled 45-min guided park walks', 'Assist visitors with accessibility route setup', 'Answer wayfinding and ecological questions'],
    requiredSkills: ['Clear storytelling', 'Multilingual fluency preferred', 'Disability-inclusive hospitality'],
    entryQualifications: 'Communication assessment + 2-day Aurelia Park orientation',
    workModel: 'Shift-based hybrid (on-site hospitality + remote Digital OS guiding)',
    incomeMechanism: 'Hourly base stipend + optional guest-booked private tour fee split',
    suggestedPayStructure: '$22–$32/hr planning benchmark (location & skill dependent; no guaranteed minimum hours)',
    growthPath: 'Junior Host → Lead Docent → Visitor Experience Supervisor',
    complianceSafeguards: 'Clear independent vs. part-time classification; transparent tour fee split ledger',
  },
  {
    id: 'emp-02',
    number: '02',
    title: 'Botanical & Ecological Educators',
    rolePurpose: 'Design and teach Digital Botanical Academy courses, species tagging, and soil/water labs.',
    coreTasks: ['Author plant taxonomy cards', 'Lead live conservatory STEM workshops', 'Audit seasonal biodiversity counts'],
    requiredSkills: ['Horticulture, botany, or environmental science expertise', 'Curriculum design'],
    entryQualifications: 'B.S. in Botany/Ecology or equivalent certified Master Gardener credential',
    workModel: 'Project/cohort teaching + part-time residency',
    incomeMechanism: 'Course tuition share (70% creator / 30% platform OS) or salaried faculty track',
    suggestedPayStructure: '$35–$65/hr instructional rate (planning estimate)',
    growthPath: 'Workshop Instructor → Conservatory Curator → Director of Ecology Education',
    complianceSafeguards: 'Scientific accuracy peer review; zero unsupported environmental claims',
  },
  {
    id: 'emp-03',
    number: '03',
    title: 'Entertainment Producers & Event Hosts',
    rolePurpose: 'Coordinate weekly concerts, seasonal festivals, escape quests, and independent organizer approvals.',
    coreTasks: ['Schedule amphitheater technical runs', 'Review community event applications', 'Enforce sound & curfew limits'],
    requiredSkills: ['Live event production', 'Run-of-show logistics', 'Vendor coordination'],
    entryQualifications: '2+ years festival, theatre, or digital event management',
    workModel: 'Full-time operations core + seasonal event contracts',
    incomeMechanism: 'Fixed production retainer or ticketed event producer share',
    suggestedPayStructure: '$30–$55/hr equivalent retainer (planning estimate)',
    growthPath: 'Stage Coordinator → Division Producer → Annual Festival Director',
    complianceSafeguards: 'Written run-of-show safety & noise compliance sign-off required',
  },
  {
    id: 'emp-04',
    number: '04',
    title: '3D Spatial Designers & WebGL Builders',
    rolePurpose: 'Maintain interactive Three.js biomes, seasonal phenology swaps, and Shop/Village spatial interiors.',
    coreTasks: ['Optimize WebGL LOD meshes & textures', 'Build seasonal flora variants', 'Integrate accessibility camera tours'],
    requiredSkills: ['Three.js / WebGL / glTF', 'Blender procedural foliage', 'Performance profiling'],
    entryQualifications: 'Portfolio of lightweight interactive 3D web scenes (<3s load)',
    workModel: 'Remote async sprint or commissioned Village storefront builds',
    incomeMechanism: 'Commissioned milestone fee + optional spatial template licensing',
    suggestedPayStructure: '$45–$85/hr project benchmark (planning estimate)',
    growthPath: 'Asset Modeler → Technical Art Lead → Virtual World Architect',
    complianceSafeguards: 'Strict original-creation IP attestation; zero copied external landmarks',
  },
  {
    id: 'emp-05',
    number: '05',
    title: 'Sky Adventure Safety Marshals & Certified Operators',
    rolePurpose: 'Operate ziplines, tethered balloons, wind tunnel, and manage weather/emergency controls at Kestrelith Grounds.',
    coreTasks: ['Execute daily pre-opening harness & cable checks', 'Enforce wind/storm holds', 'Conduct visitor safety briefings'],
    requiredSkills: ['ACCT / ASTM / aviation ground crew procedures', 'First Aid / CPR', 'Calm crowd leadership'],
    entryQualifications: 'Verified technical operator license & clean safety audit record',
    workModel: 'On-site rostered shifts inside Kestrelith controlled zones',
    incomeMechanism: 'Employed by licensed concessionaires under park safety standards',
    suggestedPayStructure: '$26–$48/hr concessionaire benchmark (credential tier dependent)',
    growthPath: 'Platform Marshal → Lead Flight Crew → Chief Park Safety Auditor',
    complianceSafeguards: 'Independent operator insurance ($5M–$10M) & zero tolerance on weather overrides',
  },
  {
    id: 'emp-06',
    number: '06',
    title: 'Aviation Educators & Virtual Airspace Sim Pilots',
    rolePurpose: 'Teach aviation science at Flight Centre and guide adaptive VR paragliding & balloon experiences.',
    coreTasks: ['Facilitate aerodynamics & weather classes', 'Operate Virtual Airspace motion pods', 'Explain real vs. virtual distinctions'],
    requiredSkills: ['Flight meteorology', 'VR/simulator calibration', 'Youth STEM instruction'],
    entryQualifications: 'Aviation ground instructor background or STEM teaching certification',
    workModel: 'On-site Aviation Centre + remote Virtual Airspace sessions',
    incomeMechanism: 'Hourly lab rate + group simulator hosting fee',
    suggestedPayStructure: '$28–$50/hr planning estimate',
    growthPath: 'Sim Instructor → Aviation Centre Lead → Head of Virtual Airspace',
    complianceSafeguards: 'Explicit disclaimer ensuring VR sims are never represented as FAA flight training credit',
  },
  {
    id: 'emp-07',
    number: '07',
    title: 'Digital Artists, Sculptors & Sound Composers',
    rolePurpose: 'Create original sculptures, ambient acoustic scores, and interactive installations for Arts Quarter.',
    coreTasks: ['Submit original sculpture/audio proposals', 'Host digital art classes', 'Sell original prints in AC Village'],
    requiredSkills: ['Visual arts, kinetic design, or spatial audio composition'],
    entryQualifications: 'Original portfolio review + IP originality pledge',
    workModel: 'Independent creator marketplace & commission grants',
    incomeMechanism: 'Direct sales (merchant autonomous) + exhibition honoraria',
    suggestedPayStructure: 'Variable project commissions ($1,500–$12,000 grants) & direct studio sales',
    growthPath: 'Exhibiting Artist → Resident Fellow → Biennial Featured Creator',
    complianceSafeguards: 'Creator retains underlying copyright; explicit licensing scope only',
  },
  {
    id: 'emp-08',
    number: '08',
    title: 'Commercial Village Retail & Hospitality Operators',
    rolePurpose: 'Own and staff the 100 cafés, tea bars, galleries, outfitters, and wellness studios across 5 Villages.',
    coreTasks: ['Operate daily storefront hospitality', 'Maintain accessible terrace seating', 'Run autonomous merchant checkout'],
    requiredSkills: ['Specialty F&B, retail merchandising, hospitality operations'],
    entryQualifications: 'Village lease approval + health/safety hygiene compliance',
    workModel: 'Independent tenant business (500 / 1,000 / 2,000 sq ft tiers)',
    incomeMechanism: '100% direct retail sales retained by merchant under standardized flat space fee',
    suggestedPayStructure: 'Fixed space package ($399 / $699 / $1,299/mo proposed initial) — merchant sets staff wages',
    growthPath: 'Small Atelier (500 sf) → Standard Shop (1,000 sf) → Destination Pavilion (2,000 sf)',
    complianceSafeguards: 'No undisclosed revenue skim; standardized commercial tenant rights',
  },
  {
    id: 'emp-09',
    number: '09',
    title: 'Wellness, Mindfulness & Mobility Practitioners',
    rolePurpose: 'Lead sound baths, accessible breathwork, and low-impact trail movement along Sanctuary decks.',
    coreTasks: ['Run whisper-zone <45 dBA sessions', 'Adapt routines for seated/wheelchair guests', 'Manage Wellness Quarter classes'],
    requiredSkills: ['Certified mindfulness, yoga, or mobility coaching', 'Trauma-informed & inclusive instruction'],
    entryQualifications: 'Recognized wellness/fitness certification + non-medical scope pledge',
    workModel: 'Studio tenant or Booking OS scheduled sessions',
    incomeMechanism: '80% class pass net + free community circle stipend',
    suggestedPayStructure: '$40–$90/class net creator share (dependent on class enrollment)',
    growthPath: 'Visiting Practitioner → Resident Sanctuary Coach → Wellness Quarter Partner',
    complianceSafeguards: 'Strict prohibition on unverified medical/clinical health claims',
  },
  {
    id: 'emp-10',
    number: '10',
    title: 'Wildlife & Hydrology Conservation Stewards',
    rolePurpose: 'Monitor Faunora Reserve wetlands, Auralith closed-loop water quality, and bio-swale health.',
    coreTasks: ['Sample dissolved oxygen & water clarity', 'Lead citizen-science bird/pollinator walks', 'Maintain dark-sky compliance'],
    requiredSkills: ['Freshwater ecology, wetland stewardship, GIS logging'],
    entryQualifications: 'Environmental monitoring training or ecology degree',
    workModel: 'Core park environmental operations team',
    incomeMechanism: 'Salaried/contract conservation operations budget',
    suggestedPayStructure: '$28–$44/hr planning benchmark',
    growthPath: 'Field Steward → Hydrology Lead → Chief Ecological Officer',
    complianceSafeguards: 'Verified telemetry logs published transparently without greenwashing',
  },
  {
    id: 'emp-11',
    number: '11',
    title: 'Accessibility & Inclusive Experience Specialists',
    rolePurpose: 'Audit step-free slopes (≤5%), audio descriptions, tactile planters, and sensory quiet zones.',
    coreTasks: ['Verify route grades & lift uptime', 'Produce audio-described exhibit tracks', 'Host adaptive visitor tours'],
    requiredSkills: ['Universal design / ADA / WCAG accessibility auditing'],
    entryQualifications: 'CPACC or accessibility design background',
    workModel: 'Cross-park QA + live adaptive guest concierge',
    incomeMechanism: 'Retained governance & guest experience role',
    suggestedPayStructure: '$35–$60/hr planning estimate',
    growthPath: 'Accessibility Auditor → Inclusive Ops Lead → Universal Design Chair',
    complianceSafeguards: 'Binding authority to pause inaccessible paths until remediated',
  },
  {
    id: 'emp-12',
    number: '12',
    title: 'Language, Cultural & Concierge Interpreters',
    rolePurpose: 'Facilitate multilingual salons, District A–Z corporate visits, and accessible guest interpretation.',
    coreTasks: ['Provide live multilingual tour support', 'Moderate cultural learning cafés', 'Assist international delegations'],
    requiredSkills: ['Bilingual/trilingual fluency, cross-cultural etiquette'],
    entryQualifications: 'Language proficiency verification',
    workModel: 'Flexible remote & on-site Booking OS assignments',
    incomeMechanism: 'Per-session booking fee + group concierge retainer',
    suggestedPayStructure: '$26–$45/hr booking benchmark',
    growthPath: 'Interpreter → Cultural Salon Host → Global Delegation Coordinator',
    complianceSafeguards: 'Respectful cultural representation guidelines',
  },
  {
    id: 'emp-13',
    number: '13',
    title: 'AI Park Concierge Curators & Knowledge Engineers',
    rolePurpose: 'Curate verified botanical, safety, and venue knowledge powering AI Park Guide without hallucinations.',
    coreTasks: ['Update weather closure rules & accessibility notes', 'Audit AI responses for child safety & accuracy', 'Maintain multilingual KB'],
    requiredSkills: ['Information architecture, prompt evaluation, safety QA'],
    entryQualifications: 'Experience with knowledge management & AI safety testing',
    workModel: 'Remote core Digital OS engineering & content team',
    incomeMechanism: 'Core Digital OS operational role',
    suggestedPayStructure: '$45–$75/hr planning estimate',
    growthPath: 'KB Curator → Trust & Safety Evaluator → Head of Park Digital OS',
    complianceSafeguards: 'Zero unauthorized medical/aviation/financial advice; strict age-safety filtering',
  },
  {
    id: 'emp-14',
    number: '14',
    title: 'Trust, Child Safety & Governance Moderators',
    rolePurpose: 'Protect youth privacy, vet creators & independent operators, and enforce IP/non-copy rules.',
    coreTasks: ['Verify Sky Adventure operator insurance & licenses', 'Screen Marketplace & Events submissions', 'Respond to incident reports'],
    requiredSkills: ['Risk compliance, COPPA/GDPR-K familiarity, IP screening'],
    entryQualifications: 'Trust & Safety or legal compliance background + vetted background check',
    workModel: '24/7 rotational Park Governance OS desk',
    incomeMechanism: 'Core platform safety & compliance allocation',
    suggestedPayStructure: '$32–$55/hr planning benchmark',
    growthPath: 'Compliance Analyst → Safety Lead → Chief Trust Officer',
    complianceSafeguards: 'Mandatory incident SLA & human escalation on any youth or flight safety flag',
  },
];

export const WORKFORCE_PLANNING_STAGES: WorkforceStageSpec[] = [
  {
    stage: 'Stage 1 · Core Launch Nucleus',
    activePeople: 25,
    planningTimeline: 'MVP Launch (Months 1–4)',
    primaryRoleMix: '8 Digital OS / 3D / Safety Ops + 10 Guides & Educators + 7 Wave-1 Concession/Shop Leads',
    monthlyPayrollOrPayoutEstimateUsd: 112500,
    fundingAssumption: 'Core seed operating budget + Wave 1 Garden/Waterfront deposits (planning model)',
    caveat: 'Planning projection only; contingent on actual visitor traffic and concession onboarding.',
  },
  {
    stage: 'Stage 2 · Multi-Village Activation',
    activePeople: 100,
    planningTimeline: 'Stabilization (Months 5–12)',
    primaryRoleMix: '35 Village Storefront/Culinary Staff + 25 Kestrelith Adventure/Aviation Crew + 25 Creators/Docents + 15 Ops/Safety',
    monthlyPayrollOrPayoutEstimateUsd: 420000,
    fundingAssumption: '70%+ Village occupancy, ticketed Conservatory/Adventure demand & Marketplace OS bookings',
    caveat: 'Includes independent merchants & partner concession staff; not a single-employer payroll guarantee.',
  },
  {
    stage: 'Stage 3 · Full Ecosystem Scale',
    activePeople: 500,
    planningTimeline: 'Year 2–3 Regional Destination',
    primaryRoleMix: '220 Merchant & Hospitality Operators + 120 Creators/Educators/Guides + 85 Adventure/Event Crew + 75 Tech/Ecology/Safety',
    monthlyPayrollOrPayoutEstimateUsd: 1950000,
    fundingAssumption: 'Cross-district synergy with Digital Commerce Square 26 Districts & global virtual membership',
    caveat: 'Illustrative scale benchmark; conditional on sustained unit economics and independent merchant viability.',
  },
  {
    stage: 'Stage 4 · Global Digital-Physical Network',
    activePeople: 1000,
    planningTimeline: 'Year 4+ Mature Global Ecosystem',
    primaryRoleMix: '450 Independent Village/Pop-up Merchants + 300 Global Digital Educators/Creators + 140 Adventure/Events + 110 Core OS/Ecology',
    monthlyPayrollOrPayoutEstimateUsd: 3800000,
    fundingAssumption: 'International virtual programming, multi-language Marketplace OS & seasonal festivals',
    caveat: 'Long-term capacity target; strictly non-binding and creates zero guaranteed earnings or employment promises.',
  },
];

export const COMMERCIAL_REVENUE_STREAMS_12: CommercialRevenueStream[] = [
  { id: 'rev-01', number: '01', name: 'Commercial Village Space Leases (100 Shops)', payer: 'Independent Retail, F&B & Studio Tenants', pricingMechanism: 'Fixed monthly proposed tier ($399 / $699 / $1,299/mo · $57,900/mo @ 100%)', riskAndSafeguard: 'Vacancy risk modeled at 50%–85%; tenants keep checkout control.' },
  { id: 'rev-02', number: '02', name: 'Sky Adventure Concession Revenue Shares', payer: 'Authorized Kestrelith Ground & Aerial Operators', pricingMechanism: '15%–20% gross ticket share + base pad maintenance fee', riskAndSafeguard: 'Weather sensitivity; balanced by indoor wind tunnel & virtual sims.' },
  { id: 'rev-03', number: '03', name: 'Living Planet Conservatories Timed Passes', payer: 'General Visitors (Free Public Community Days Reserved)', pricingMechanism: 'Low-friction general pass ($14–$22) while outdoor 2M sf park stays 100% free', riskAndSafeguard: 'Never paywall basic public green space or Sanctuary access.' },
  { id: 'rev-04', number: '04', name: 'Virtual Airspace & Simulator Pod Passes', payer: 'On-site Pod Guests & Digital Valley Members', pricingMechanism: '$12–$18 single session or bundled explorer pass', riskAndSafeguard: 'Clear labeling distinguishing simulated flight from physical aviation.' },
  { id: 'rev-05', number: '05', name: 'Digital Botanical, Art & Aviation Academies', payer: 'Adult Learners, Schools & Corporate Teams', pricingMechanism: 'Tuition & workshop fees (70% instructor / 30% Education OS)', riskAndSafeguard: 'Include funded free STEM seats so access is not purely wealth-gated.' },
  { id: 'rev-06', number: '06', name: 'Festival & Amphitheater Ticketed Galas', payer: 'Cultural Concert & Evening Premiere Attendees', pricingMechanism: '80% artist/producer / 20% Events OS venue operations', riskAndSafeguard: 'Daily community acoustic recitals remain open & free.' },
  { id: 'rev-07', number: '07', name: 'Corporate Retreats & District A–Z Summits', payer: 'Digital Commerce Square Brands, Banks & Exchanges', pricingMechanism: 'Chartered conservatory evening & private pavilion packages', riskAndSafeguard: 'Must never close core trails to general public during daylight hours.' },
  { id: 'rev-08', number: '08', name: 'Cultural Patron & Conservation Sponsorships', payer: 'Institutional ESG Partners & Foundations', pricingMechanism: 'Annual transparent exhibition & wetland stewardship grants', riskAndSafeguard: 'No intrusive billboard clutter inside botanical or Sanctuary zones.' },
  { id: 'rev-09', number: '09', name: 'Digital Memory Studio & Custom Prints', payer: 'Park Visitors & Families', pricingMechanism: 'Optional souvenir portraits, panoramic prints & video postcards', riskAndSafeguard: 'Strict opt-in privacy; automatic deletion of unpurchased captures.' },
  { id: 'rev-10', number: '10', name: '3D Storefront & Pop-Up Licensing Add-Ons', payer: 'Village & Seasonal Creators', pricingMechanism: 'Optional spatial customization & featured Marketplace OS placement', riskAndSafeguard: 'Organic search ranking never hides high-rated free offerings.' },
  { id: 'rev-11', number: '11', name: 'Off-Site Aviation Partner Booking Referral', payer: 'Certified External Flight Schools / Tandem Partners', pricingMechanism: '12% Booking OS coordination fee for off-site verified flights', riskAndSafeguard: 'Only listed after CAA/FAA airspace, emergency field & $10M insurance audit.' },
  { id: 'rev-12', number: '12', name: 'Optional Annual Explorer & Wellness Membership', payer: 'Frequent Digital & Local Visitors', pricingMechanism: 'Annual pass bundling Conservatory entry, fitness trails & virtual airspace credits', riskAndSafeguard: 'Transparent 1-click cancellation; zero manipulative auto-renewal traps.' },
];

export const PARK_FINANCIAL_SCENARIOS: FinancialScenarioProjection[] = [
  {
    scenario: 'Conservative',
    monthlyVisitors: 45000,
    conversionPct: 6.5,
    villageOccupancyPct: 55,
    annualGrossPlatformVolumeUsd: 1980000,
    annualOperatorNetRevenueUsd: 940000,
    annualOperatingCostsUsd: 890000,
    projectedNetOperatingMarginPct: 5.3,
    assumptionsNote:
      'Year 1 ramp assumption: 55% Village occupancy ($382k gross rent), conservative 6.5% paid experience conversion, heavy free public programming.',
  },
  {
    scenario: 'Base Planning',
    monthlyVisitors: 115000,
    conversionPct: 10.5,
    villageOccupancyPct: 85,
    annualGrossPlatformVolumeUsd: 5640000,
    annualOperatorNetRevenueUsd: 2680000,
    annualOperatingCostsUsd: 1960000,
    projectedNetOperatingMarginPct: 26.9,
    assumptionsNote:
      'Stabilized planning benchmark: 85% Village occupancy ($590k rent), active Kestrelith concessions, balanced Conservatory/Education/Corporate mix.',
  },
  {
    scenario: 'Ambitious Growth',
    monthlyVisitors: 260000,
    conversionPct: 14.0,
    villageOccupancyPct: 98,
    annualGrossPlatformVolumeUsd: 13800000,
    annualOperatorNetRevenueUsd: 6420000,
    annualOperatingCostsUsd: 3980000,
    projectedNetOperatingMarginPct: 38.0,
    assumptionsNote:
      'Multi-year global showcase scenario assuming full District A–Z cross-visitation, year-round Digital Airspace & international festival patronage.',
  },
];

export const ANALYTICS_KPI_16: KpiDefinition[] = [
  { code: 'KPI-01', name: 'Monthly Active Park Visitors (MAV)', formula: 'Unique authenticated + guest sessions visiting ≥1 Park Zone / month', pillar: 'Visitor' },
  { code: 'KPI-02', name: 'Free-to-Paid Experience Conversion', formula: '(Unique Paid Booking Users ÷ Total MAV) × 100%', pillar: 'Commercial' },
  { code: 'KPI-03', name: 'Average Sanctuary Dwell Time', formula: 'Total quiet-zone & garden session minutes ÷ Total Visits', pillar: 'Visitor' },
  { code: 'KPI-04', name: 'Accessibility Route Utilization', formula: 'Sessions using ≤5% step-free / audio-described modes ÷ Total Visits', pillar: 'Safety & Ecology' },
  { code: 'KPI-05', name: 'Commercial Village Occupancy Rate', formula: 'Leased Shop Sq Ft ÷ 80,000 Total Rentable Sq Ft × 100%', pillar: 'Commercial' },
  { code: 'KPI-06', name: 'Village Net Operating Income (NOI)', formula: 'Collected Village Gross Rent − Operating & Promo Allowances', pillar: 'Commercial' },
  { code: 'KPI-07', name: 'Booking OS Capacity Utilization', formula: 'Booked Adventure & Conservatory Slots ÷ Scheduled Available Capacity', pillar: 'Commercial' },
  { code: 'KPI-08', name: 'Sky Adventure Weather Uptime', formula: 'Operating Hours Without Wind/Storm Hold ÷ Scheduled Hours × 100%', pillar: 'Safety & Ecology' },
  { code: 'KPI-09', name: 'Physical vs. Virtual Airspace Compliance', formula: '100% check that all off-site flights carry verified insurance & sim disclaimers', pillar: 'Safety & Ecology' },
  { code: 'KPI-10', name: 'Safety Incident Rate (LTIR / First-Aid)', formula: '(Recordable Incidents × 100,000) ÷ Total Adventure Participant Hours', pillar: 'Safety & Ecology' },
  { code: 'KPI-11', name: 'Acoustic Quietude Adherence', formula: '% of readings inside Faunora Reserve ≤ 45 dBA target threshold', pillar: 'Safety & Ecology' },
  { code: 'KPI-12', name: 'Creator & Merchant Payout Ratio', formula: 'Total Direct & Shared Payouts Retained by Independent Partners ÷ Gross GMV', pillar: 'Workforce' },
  { code: 'KPI-13', name: 'Active Verified Contributors (25→1,000)', formula: 'Distinct Guides, Educators, Creators & Staff active ≥1 shift/month', pillar: 'Workforce' },
  { code: 'KPI-14', name: 'Education Academy Completion Rate', formula: 'Enrolled Students Completing Course Syllabus ÷ Total Enrolled', pillar: 'Visitor' },
  { code: 'KPI-15', name: 'Closed-Loop Water Reuse Ratio', formula: 'Bio-Filtered Recycled Canal/Lagoon Volume ÷ Total Park Irrigation & Water Need', pillar: 'Safety & Ecology' },
  { code: 'KPI-16', name: 'Visitor Satisfaction & Trust Score', formula: 'Verified Post-Visit Survey Rating (1–5) & Zero Dark-Pattern Audit Score', pillar: 'Visitor' },
];

export const COMPARATIVE_PARK_BENCHMARKS: ComparativeBenchmarkEntry[] = [
  {
    institution: 'Gardens by the Bay (External Benchmark Study)',
    country: 'Singapore',
    benchmarkCategory: 'Bioclimatic Conservatories & Hybrid Free/Ticketed Model',
    operatingStructure: 'Independent public-benefit company limited by guarantee overseeing 101-hectare gardens.',
    publishedFactAndFigure:
      'Reported ~14.7 million total visits in FY2023/24 with free outdoor gardens alongside ticketed Cooled Conservatories & Skyway; sustained >80% self-generated operating cost recovery pre/post pandemic in public annual disclosures.',
    sourceAndFiscalDate: 'Gardens by the Bay Annual Report FY2023/24 (Published 2024)',
    adaptationLessonForDcs:
      'Validates keeping outdoor 2,000,000 sq ft core gardens free while selectively monetizing Conservatories, Skyway & waterfront dining.',
  },
  {
    institution: 'Singapore Botanic Gardens (External Benchmark Study)',
    country: 'Singapore',
    benchmarkCategory: 'Civic Arboretum & Research Garden',
    operatingStructure: 'National Parks Board stewardship with free historic core grounds + ticketed National Orchid Garden.',
    publishedFactAndFigure:
      'UNESCO World Heritage tropical botanic garden maintaining free dawn-to-midnight civic parkland paired with dedicated research herbarium & modest ticketed specialist orchid house.',
    sourceAndFiscalDate: 'NParks Singapore Annual Disclosure / UNESCO Site Brief (2023–2024)',
    adaptationLessonForDcs:
      'Supports separating open botanical trails from specialized conservatory habitats and academic research tracks.',
  },
  {
    institution: 'Royal Botanic Gardens, Kew (External Benchmark Study)',
    country: 'United Kingdom',
    benchmarkCategory: 'Scientific Conservatory, Education & Conservation Trust',
    operatingStructure: 'Non-departmental public body & registered charity combining visitor tickets, membership, grants & publishing.',
    publishedFactAndFigure:
      'Recorded ~2.1–2.4 million annual visits across Kew & Wakehurst in FY2023–24, supported by >100,000+ memberships, scientific research grants, and commercial retail/events licensing.',
    sourceAndFiscalDate: 'RBG Kew Annual Report and Accounts 2023–24 (Published 2024)',
    adaptationLessonForDcs:
      'Demonstrates the power of pairing a Digital Botanical Academy and biodiversity telemetry with transparent publishing & events revenue.',
  },
  {
    institution: 'Central Park Conservancy (External Third-Party Research Benchmark Only)',
    country: 'United States',
    benchmarkCategory: 'Nonprofit Conservancy & Civic Park Stewardship Model',
    operatingStructure: 'Private non-profit partner managing maintenance, horticulture & visitor programming under municipal agreement.',
    publishedFactAndFigure:
      'Frequently cited ~42 million estimated annual visits and ~$100M+ annual operating scale predominantly funded through philanthropic endowment, membership & special events. Cited strictly as an institutional governance benchmark—NOT imitated in Digital Commerce Square geography or naming.',
    sourceAndFiscalDate: 'Central Park Conservancy FY2024 Annual Report (External Reference Only)',
    adaptationLessonForDcs:
      'Highlights how structured stewardship endowments, patron grants, and acoustic quiet zones sustain heavily visited parkland without turning the landscape into a billboard mall.',
  },
  {
    institution: 'The Butchart Gardens (External Benchmark Study)',
    country: 'Canada',
    benchmarkCategory: 'Seasonal Floral Choreography & Independent Dining',
    operatingStructure: 'Privately held heritage floral garden balancing timed entry, multiple dining tiers, and seed/craft retail.',
    publishedFactAndFigure:
      'Cultivates ~900+ plant varieties across >1 million annual blooms spanning 55 acres, maintaining multi-season floral rotation and quiet evening illumination.',
    sourceAndFiscalDate: 'The Butchart Gardens Horticultural Fact Sheet (2024 Reference)',
    adaptationLessonForDcs:
      'Informs Floral Kingdom seasonal bloom rotation and pairing shaded terrace dining cleanly beside quiet display beds.',
  },
  {
    institution: 'Keukenhof Gardens (External Benchmark Study)',
    country: 'Netherlands',
    benchmarkCategory: 'Peak-Season Floral Exhibition & Timed Capacity Management',
    operatingStructure: 'Foundation-managed showcase operating intense 8-week spring floral seasons with strict pre-booked timed entry.',
    publishedFactAndFigure:
      'Welcomed ~1.4 million visitors during its 8-week 2024 spring season with ~7 million planted bulbs and strict timed-slot bus/visitor flow controls.',
    sourceAndFiscalDate: 'Keukenhof 2024 Season Review (May 2024)',
    adaptationLessonForDcs:
      'Proves timed capacity windows in Booking OS prevent overcrowding during peak floral festivals.',
  },
  {
    institution: 'Dubai Miracle Garden (External Benchmark Study)',
    country: 'UAE',
    benchmarkCategory: 'Closed-Loop Arid Irrigation & Vertical Floral Engineering',
    operatingStructure: 'Commercial seasonal botanical attraction using drip subsurface greywater irrigation.',
    publishedFactAndFigure:
      'Reports >1.5 million seasonal visitors across 72,000 sq m using sub-surface drip irrigation to minimize evaporation in warm climates.',
    sourceAndFiscalDate: 'Dubai Miracle Garden Public Press Disclosures (2023–2024)',
    adaptationLessonForDcs:
      'Reinforces Digital Commerce Square closed-loop greywater recirculation & microclimate shade targets.',
  },
  {
    institution: 'Nong Nooch Tropical Garden (External Benchmark Study)',
    country: 'Thailand',
    benchmarkCategory: 'Botanical Collection + Cultural Arts Integration',
    operatingStructure: 'Privately operated ~500-acre tropical botanical park combining cycad/palm conservation with cultural theater & skywalks.',
    publishedFactAndFigure:
      'Maintains one of Southeast Asia’s largest palm & cycad botanical collections linked by elevated shaded walkways.',
    sourceAndFiscalDate: 'Nong Nooch Botanical Conservation Index (2024 Reference)',
    adaptationLessonForDcs:
      'Validates uniting elevated shaded sky-bridges (Aerivane Trail) with multi-biome botanical preservation.',
  },
];

export const TECHNICAL_MVP_BLUEPRINT = {
  stackSummary: 'Next.js / Vite React SPA + Vercel Edge + Supabase Postgres/Auth + Three.js/WebGL (Browser-Native, Zero Heavy VR Hardware Assumption)',
  layers: [
    { layer: 'Presentation & 3D Viewport', tech: 'React 19 + Tailwind CSS + Three.js LOD Instancing', note: 'Runs smoothly at 60fps in standard desktop/mobile browsers without requiring VR headsets or dedicated GPUs.' },
    { layer: 'Single Shared Identity & DB', tech: 'Supabase Auth (Single SSO) + Postgres Row-Level Security', note: 'One shared identity table linking Visitors, Village Merchants, Sky Adventure Operators, Creators & District A–Z SIOs.' },
    { layer: 'Booking, Weather & Revenue Ledger', tech: 'Serverless API Routes (/api/*) + Merchant Checkout Redirects', note: 'Handles Booking OS slot locks & weather holds while merchants keep payment processor sovereignty.' },
    { layer: 'AI Park Guide & Safety Firewall', tech: 'Gemini Server Route (/api/park-guide) + Deterministic Fallback', note: 'Grounded strictly in verified park zones, accessibility paths, and non-binding safety rules; zero personal profiling of minors.' },
  ],
};

export const GOVERNANCE_SAFETY_CHARTER = [
  {
    pillar: 'Child Safety & Youth Privacy',
    rule: 'COPPA / GDPR-K aligned defaults: minors cannot enter unmoderated 1:1 DMs, GPS location tracking is disabled, and all Youth STEAM educators undergo credential verification.',
  },
  {
    pillar: 'Physical vs. Virtual Aviation Boundary',
    rule: 'Digital Valley Virtual Airspace simulators are explicitly labeled as non-regulatory entertainment. Real tandem paragliding requires an external approved flying site, airspace clearance, weather minimums, and $10M third-party aviation insurance.',
  },
  {
    pillar: 'Zero Dark Patterns & Free Core Park',
    rule: 'Core outdoor botanical gardens, Sanctuary coves, and relaxation spaces are permanently free. No deceptive countdown timers, hidden fees, or loot-box mechanics anywhere in Digital OS.',
  },
  {
    pillar: 'Original IP & Creator Ownership',
    rule: 'Global Institute of People LLC owns original Digital Valley & Digital Commerce Square assets; independent creators retain ownership of their original submissions and third-party trademarks remain with respective owners.',
  },
];
