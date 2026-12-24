import type {
  AutonomousLeadInvite,
  GrowthTechnologyItem,
  NetworkInviteCode,
  OpportunityCategory,
  RetailClientSio,
  RetailSpaceUnit,
  SioArchitectureLayer,
  SioAuditEvent,
  SioBusinessSession,
  SioMatchResult,
  SioProtocolStage,
  SubAgentRole,
} from '../types';

export const OPPORTUNITY_CATEGORY_LABELS: Record<OpportunityCategory, string> = {
  customer_acquisition: 'UHNW & Global Buyer Acquisition',
  supplier_discovery: 'Luxury Maison & Counterparty Discovery',
  distribution: 'Institutional Syndication & Concierge',
  strategic_alliance: 'Bank, Exchange & Commerce Alliance',
  joint_venture: 'Co-Flagship & Exhibition Joint Venture',
  technology_collaboration: 'Settlement & Clienteling Tech Alliance',
  manufacturing: 'Bespoke Atelier & Minting',
  international_expansion: 'Cross-Border Capital & FX Entry',
  logistics_supply_chain: 'Vault & High-Value Custody',
  market_entry: 'Digital Commerce Square 10M Sq. Ft. Entry',
};

export const DISCLOSURE_LEVEL_INFO = {
  L0: { title: 'Private (L0)', rule: 'Never released by the SIO · reserve spreads, walk-away limits & internal underwriting' },
  L1: { title: 'Public (L1)', rule: 'Released automatically in the verified GIP Digital Commerce Square directory card' },
  L2: { title: 'Network (L2)', rule: 'Shared with verified GIP SIOs within your Information Budget' },
  L3: { title: 'Qualified (L3)', rule: 'Requires explicit principal / managing partner approval per counterparty' },
  L4: { title: 'Confidential (L4)', rule: 'Human-to-human only · account credentials & mandate terms never stored by SIO' },
};

export const INITIAL_RETAIL_SIOS: RetailClientSio[] = [
  {
    id: 'sio-il-01',
    sioCode: 'GIP-SIO-US-IL-0001',
    seatCode: 'IL-1',
    companyName: 'Vanguard Sovereign Exchange & Wealth House',
    ceoName: 'Hannah Park',
    stateCode: 'IL',
    retailUnitCode: 'DIST-V',
    retailSqFt: 384616,
    industryNaics: '523110',
    status: 'active',
    verified: true,
    summary:
      'operates the 384,616 sq. ft. District V flagship in Digital Commerce Square for sovereign wealth advisory, private investment banking, and multi-currency institutional exchange.',
    capabilities: [
      'private investment banking syndication',
      'multi-currency FX & treasury clearing',
      'UHNW diplomatic wealth hospitality',
      'luxury private-client concierge',
    ],
    offeringTags: ['investment banking', 'sovereign exchange', 'UHNW wealth suites'],
    interestedIn: ['technology_collaboration', 'strategic_alliance', 'international_expansion', 'customer_acquisition'],
    seekingCapabilities: [
      'AI spatial clienteling & VIP lounge intelligence',
      'real-time multi-currency FX settlement grid',
      'high-jewelry & bespoke luxury brand partners',
      'encrypted institutional boardroom suites',
    ],
    capacityNote: '18 private wealth chambers + 95,000 sq. ft. sovereign exchange concourse active in District V',
    engagementModels: ['institutional co-location', 'correspondent exchange alliance', 'VIP client reciprocity'],
    certifications: ['FINRA / GIP Verified Member', 'ISO 27001 Vault Tier'],
    genome: [
      {
        id: 'g-1',
        key: 'summary',
        section: 'organization',
        value: 'Operates 384,616 sq. ft. District V investment banking & wealth house flagship in Digital Commerce Square (Sector 09 East).',
        level: 'L1',
        basis: 'declared',
        version: 1,
      },
      {
        id: 'g-2',
        key: 'capabilities',
        section: 'capability',
        value: 'Private investment banking, multi-currency FX exchange, UHNW hospitality & exhibition co-hosting',
        level: 'L1',
        basis: 'third_party',
        version: 1,
      },
      {
        id: 'g-3',
        key: 'seeking_capabilities',
        section: 'intent',
        value: 'Low-latency FX liquidity partners, luxury maison VIP trunk shows, spatial clienteling AI',
        level: 'L2',
        basis: 'declared',
        version: 1,
      },
      {
        id: 'g-4',
        key: 'pilot_tech_budget',
        section: 'commercial_terms',
        value: 'USD 1,250,000 annual institutional exchange & luxury salon technology allocation',
        level: 'L3',
        basis: 'document',
        version: 1,
      },
      {
        id: 'g-5',
        key: 'walk_away_margin',
        section: 'constraints',
        value: 'Minimum Tier-1 capital & 22 bps institutional FX spread floor (protected L0)',
        level: 'L0',
        basis: 'declared',
        version: 1,
      },
    ],
    mandate: {
      version: 2,
      objectives: [
        'Connect District V private wealth principals with global currency exchange houses & luxury pavilions',
        'Deploy privacy-safe spatial clienteling & real-time treasury visualization across Districts A–Z',
      ],
      categories: ['technology_collaboration', 'strategic_alliance', 'international_expansion', 'customer_acquisition'],
      infoBudgetLimit: 4,
      maxApproaches: 6,
      maxInboundPerDay: 12,
      approvedByCeo: 'Hannah Park',
      approvedAt: '2026-12-12',
    },
  },
  {
    id: 'sio-ca-02',
    sioCode: 'GIP-SIO-US-CA-0002',
    seatCode: 'CA-1',
    companyName: 'Pacific Forge Wealth AI & Settlement Grid',
    ceoName: 'Elena Vance',
    stateCode: 'CA',
    retailUnitCode: 'DIST-J',
    retailSqFt: 384615,
    industryNaics: '541715',
    status: 'active',
    verified: true,
    summary:
      'operates the 384,615 sq. ft. District J (Sector 10 West) flagship delivering real-time FX settlement engines and spatial UHNW clienteling intelligence across Digital Commerce Square.',
    capabilities: [
      'AI spatial clienteling & VIP lounge intelligence',
      'real-time multi-currency FX settlement grid',
      'biometric private vault access telemetry',
      'AR luxury portfolio & bespoke salon staging',
    ],
    offeringTags: ['institutional fintech', 'FX settlement grid', 'luxury clienteling AI'],
    interestedIn: ['technology_collaboration', 'customer_acquisition', 'strategic_alliance'],
    seekingCapabilities: ['investment banking flagships', 'currency exchange houses', 'haute couture salons'],
    capacityNote: 'Deploys turnkey institutional FX desks & spatial lounges across 6 Digital Commerce Square Districts per quarter',
    engagementModels: ['90-day flagship institutional pilot', 'multi-district enterprise license'],
    certifications: ['SOC 2 Type II', 'ISO 27001'],
    genome: [
      {
        id: 'g-ca-1',
        key: 'summary',
        section: 'organization',
        value: 'District J flagship delivering institutional exchange infrastructure and spatial luxury clienteling in Planet America.',
        level: 'L1',
        basis: 'declared',
        version: 1,
      },
      {
        id: 'g-ca-2',
        key: 'integration_approach',
        section: 'capability',
        value: 'Zero-downtime deployment across private wealth chambers and exchange trading floors within 10 days.',
        level: 'L2',
        basis: 'document',
        version: 1,
      },
      {
        id: 'g-ca-3',
        key: 'pricing_schedule',
        section: 'commercial_terms',
        value: 'USD 0.85 / sq.ft. enterprise infrastructure license after 90-day pilot',
        level: 'L3',
        basis: 'document',
        version: 1,
      },
    ],
    mandate: {
      version: 1,
      objectives: ['Equip 26 Districts & 70 Towers in Digital Commerce Square with institutional exchange tech and clienteling AI'],
      categories: ['technology_collaboration', 'customer_acquisition', 'strategic_alliance'],
      infoBudgetLimit: 4,
      maxApproaches: 8,
      maxInboundPerDay: 15,
      approvedByCeo: 'Elena Vance',
      approvedAt: '2026-12-13',
    },
  },
  {
    id: 'sio-ga-03',
    sioCode: 'GIP-SIO-US-GA-0003',
    seatCode: 'GA-1',
    companyName: 'Maison Lumière Haute Couture & Horology',
    ceoName: 'H. Brooks',
    stateCode: 'GA',
    retailUnitCode: 'DIST-K',
    retailSqFt: 384615,
    industryNaics: '448150',
    status: 'active',
    verified: true,
    summary:
      'anchors the 384,615 sq. ft. District K (Sector 11 West) multi-level haute couture, high-jewelry, and bespoke collector sanctuary.',
    capabilities: [
      'high-jewelry & bespoke luxury brand partners',
      'VIP private collector salons',
      'diplomatic & global exhibition production',
      'AR bespoke atelier previews',
    ],
    offeringTags: ['haute couture', 'horology salon', 'VIP collector concierge'],
    interestedIn: ['customer_acquisition', 'strategic_alliance', 'joint_venture', 'technology_collaboration'],
    seekingCapabilities: ['UHNW private wealth referrals', 'currency conversion concierge', 'spatial clienteling'],
    capacityNote: '85,000 sq. ft. private penthouse conservatory in District K open for seasonal investment bank & exhibition events',
    engagementModels: ['co-hosted UHNW trunk show', 'joint collector reserve'],
    certifications: ['Kimberley Process Certified', 'GIP Verified Member'],
    genome: [
      {
        id: 'g-ga-1',
        key: 'summary',
        section: 'organization',
        value: '384,615 sq. ft. District K flagship maison serving international private clients and family offices.',
        level: 'L1',
        basis: 'declared',
        version: 1,
      },
      {
        id: 'g-ga-2',
        key: 'capacity',
        section: 'intent',
        value: 'Penthouse couture conservatory open for joint hospitality with Digital Commerce Square private banks',
        level: 'L2',
        basis: 'declared',
        version: 1,
      },
    ],
    mandate: {
      version: 1,
      objectives: ['Pair Digital Commerce Square investment bank UHNW clients with bespoke couture & rare horology'],
      categories: ['customer_acquisition', 'strategic_alliance', 'joint_venture', 'technology_collaboration'],
      infoBudgetLimit: 4,
      maxApproaches: 5,
      maxInboundPerDay: 10,
      approvedByCeo: 'H. Brooks',
      approvedAt: '2026-12-10',
    },
  },
  {
    id: 'sio-pa-04',
    sioCode: 'GIP-SIO-US-PA-0004',
    seatCode: 'PA-1',
    companyName: 'Sterling Cross-Border Exchange & Bullion House',
    ceoName: 'T. Alvarez',
    stateCode: 'PA',
    retailUnitCode: 'DIST-E',
    retailSqFt: 384616,
    industryNaics: '523999',
    status: 'active',
    verified: true,
    summary:
      'operates the 384,616 sq. ft. District E (Sector 05 Exchange Concourse) institutional currency exchange house, sovereign bullion vault, and FX clearing hall.',
    capabilities: [
      'real-time multi-currency FX settlement grid',
      'allocated gold & bullion custody vaults',
      'cross-border luxury trade settlement',
      'direct institutional desk execution',
    ],
    offeringTags: ['FX exchange house', 'bullion custody', 'cross-border settlement'],
    interestedIn: ['strategic_alliance', 'international_expansion', 'technology_collaboration'],
    seekingCapabilities: ['luxury flagship POS FX conversion', 'private wealth syndication', 'biometric custody telemetry'],
    capacityNote: '40+ currency corridors with live instant clearing in District E adjacent to Exchange Concourse vaults',
    engagementModels: ['correspondent currency settlement', 'flagship FX concierge desk'],
    certifications: ['LBMA Custody Partner', 'GIP Verified Member'],
    genome: [
      {
        id: 'g-pa-1',
        key: 'summary',
        section: 'organization',
        value: 'District E institutional exchange house providing G20 currency clearing & bullion vaulting in Digital Commerce Square.',
        level: 'L1',
        basis: 'third_party',
        version: 1,
      },
      {
        id: 'g-pa-2',
        key: 'service_sla',
        section: 'capability',
        value: 'Sub-second G20 FX settlement & private armored bullion viewing suites',
        level: 'L2',
        basis: 'document',
        version: 1,
      },
    ],
    mandate: {
      version: 1,
      objectives: ['Provide multi-currency settlement desks to Digital Commerce Square flagships and investment banks'],
      categories: ['strategic_alliance', 'international_expansion', 'technology_collaboration'],
      infoBudgetLimit: 5,
      maxApproaches: 6,
      maxInboundPerDay: 12,
      approvedByCeo: 'T. Alvarez',
      approvedAt: '2026-12-11',
    },
  },
  {
    id: 'sio-tx-05',
    sioCode: 'GIP-SIO-US-TX-0005',
    seatCode: 'TX-1',
    companyName: 'Lone Star Institutional & Luxury Collective',
    ceoName: 'L. Morales',
    stateCode: 'TX',
    retailUnitCode: 'DIST-G',
    retailSqFt: 384616,
    industryNaics: '523930',
    status: 'active',
    verified: true,
    summary:
      'organizes 384,616 sq. ft. in District G (Sector 07 Sovereign Core) for sovereign family offices, merchant banks, and international brand embassies.',
    capabilities: [
      'multi-family office curation',
      'private merchant banking lounges',
      'encrypted institutional boardroom suites',
      'international brand DCS embassy',
    ],
    offeringTags: ['family office collective', 'merchant banking', 'brand embassy'],
    interestedIn: ['market_entry', 'customer_acquisition', 'strategic_alliance', 'distribution'],
    seekingCapabilities: ['real-time multi-currency FX settlement grid', 'AI spatial clienteling', 'luxury hospitality partners'],
    capacityNote: '6 subdivided 64,000 sq. ft. family office & luxury embassy wings open in District G',
    engagementModels: ['institutional wing sub-lease', 'cross-border family office co-op'],
    certifications: ['GIP Institutional Verified'],
    genome: [
      {
        id: 'g-tx-1',
        key: 'summary',
        section: 'organization',
        value: 'District G collective hosting sovereign family offices and global brand embassies in Digital Commerce Square.',
        level: 'L1',
        basis: 'declared',
        version: 1,
      },
    ],
    mandate: {
      version: 1,
      objectives: ['Onboard family offices and global brand embassies into District G & link currency settlement partners'],
      categories: ['market_entry', 'customer_acquisition', 'strategic_alliance', 'distribution'],
      infoBudgetLimit: 4,
      maxApproaches: 6,
      maxInboundPerDay: 10,
      approvedByCeo: 'L. Morales',
      approvedAt: '2026-12-13',
    },
  },
];

export const GROWTH_TECHNOLOGIES: GrowthTechnologyItem[] = [
  {
    id: 'tech-1',
    name: 'Real-Time Sovereign FX & Multi-Currency Settlement Grid',
    tier: 'Institutional Exchange Tech',
    providerNetworkTag: 'Deployed in District E & District J',
    summary:
      'Enables Digital Commerce Square flagships, investment banks, and exchange houses to clear cross-border UHNW transactions in 40+ currencies with instant settlement.',
    metricsImpact: '+24% international VIP transaction velocity with automated KYC/AML routing',
    matchedCategory: 'international_expansion',
    requiredCapabilities: ['real-time multi-currency FX settlement grid', 'cross-border luxury trade settlement'],
  },
  {
    id: 'tech-2',
    name: 'Spatial UHNW Clienteling & Private Lounge Intelligence',
    tier: 'Spatial & Foot Traffic',
    providerNetworkTag: 'Available via GIP-SIO-US-CA-0002 (District J)',
    summary:
      'Privacy-preserving spatial analytics across Digital Commerce Square pavilions coordinate VIP concierge greeting, exhibition occupancy, and private briefing room readiness.',
    metricsImpact: '+21% private-salon conversion lift with zero stored biometric PII',
    matchedCategory: 'technology_collaboration',
    requiredCapabilities: ['AI spatial clienteling & VIP lounge intelligence', 'AR luxury portfolio & bespoke salon staging'],
  },
  {
    id: 'tech-3',
    name: 'Encrypted Private Wealth Advisory & Deal Chamber Stack',
    tier: 'Wealth Advisory Suites',
    providerNetworkTag: 'Integrated across Sovereign Core (G–I / T–V)',
    summary:
      'Turnkey sovereign-grade acoustics, zero-trust room telemetry, and SIO deal brief displays tailored for investment banks and family office principals.',
    metricsImpact: 'Cuts cross-institution syndicate diligence cycle by 36%',
    matchedCategory: 'strategic_alliance',
    requiredCapabilities: ['encrypted institutional boardroom suites', 'private investment banking syndication'],
  },
  {
    id: 'tech-4',
    name: 'Biometric Armored Vault & High-Jewelry Telemetry',
    tier: 'Luxury Clienteling',
    providerNetworkTag: 'GIP Luxury Alliance Spec (District K / E)',
    summary:
      'RFID + optical chain-of-custody ledger synchronizing rare watch vaults, high jewelry showcases, and allocated bullion reserves across private viewing salons.',
    metricsImpact: '99.98% custody audit accuracy across vaulted exhibition suites',
    matchedCategory: 'logistics_supply_chain',
    requiredCapabilities: ['allocated gold & bullion custody vaults', 'biometric private vault access telemetry'],
  },
  {
    id: 'tech-5',
    name: 'Global Correspondent Syndicate & Omnichannel Settlement',
    tier: 'Omnichannel Settlement',
    providerNetworkTag: '70-Tower / 26-District Network',
    summary:
      'Connects Digital Commerce Square investment desks, currency houses, exhibition halls, and flagship pavilions to global partner banks and buyers worldwide.',
    metricsImpact: 'Bridges virtual DCS flagship storefronts with 50-state & international desks',
    matchedCategory: 'market_entry',
    requiredCapabilities: ['UHNW diplomatic wealth hospitality', 'high-jewelry & bespoke luxury brand partners'],
  },
];

export const INITIAL_SIO_SESSIONS: SioBusinessSession[] = [
  {
    id: 'sess-501',
    initiatorClientId: 'sio-il-01',
    responderClientId: 'sio-ca-02',
    category: 'technology_collaboration',
    relation: 'complementary',
    score: 91.2,
    state: 'briefed',
    infoBudgetUsed: ['seeking_capabilities', 'integration_approach'],
    pendingL3Key: 'pilot_tech_budget',
    pendingL3Approved: false,
    updatedAt: '2026-12-14 13:10',
    messages: [
      {
        id: 'm-1',
        fromSioCode: 'GIP-SIO-US-IL-0001',
        fromName: 'Vanguard Sovereign Exchange & Wealth House SIO',
        type: 'INTRODUCTION',
        maxLevel: 'L2',
        narrative:
          'I am Vanguard Sovereign Exchange & Wealth House SIO (IL), operating under non-binding authority (D-2). We are evaluating spatial UHNW clienteling and real-time FX settlement integration for our 384,616 sq. ft. District V flagship in Digital Commerce Square.',
        disclosedKeys: ['summary', 'capabilities', 'seeking_capabilities'],
        sentAt: '2026-12-14 12:40',
      },
      {
        id: 'm-2',
        fromSioCode: 'GIP-SIO-US-CA-0002',
        fromName: 'Pacific Forge Wealth AI & Settlement Grid SIO',
        type: 'ANSWER',
        maxLevel: 'L2',
        narrative:
          'Verified response from Pacific Forge Wealth AI SIO (CA, District J): our FX settlement and lounge clienteling suite deploys in 10 days with zero floor disruption. Pricing terms (L3) require explicit principal approval prior to release.',
        disclosedKeys: ['integration_approach'],
        sentAt: '2026-12-14 12:55',
      },
      {
        id: 'm-3',
        fromSioCode: 'GIP-SIO-US-IL-0001',
        fromName: 'Vanguard Sovereign Exchange & Wealth House SIO',
        type: 'BRIEF_READY',
        maxLevel: 'L2',
        narrative:
          'Compatibility assessed at 91.2/100 (recommend principal meeting). L3 capital license terms held pending explicit executive sign-off.',
        disclosedKeys: [],
        sentAt: '2026-12-14 13:10',
      },
    ],
  },
];

/* Deterministic 7-Factor GIP Weighted Matching (Capability 25%, Intent 20%, Industry 15%, Geography 10%, Capacity 10%, Commercial 10%, Evidence 10%) */
const WEIGHTS = {
  capability: 0.25,
  intent: 0.2,
  industry: 0.15,
  geography: 0.1,
  capacity: 0.1,
  commercial: 0.1,
  evidence: 0.1,
} as const;

function tokenize(items: string[]): Set<string> {
  const out = new Set<string>();
  for (const raw of items) {
    const matches = raw.toLowerCase().match(/[a-z0-9]+/g) || [];
    for (const w of matches) {
      if (w.length > 2 && !['and', 'the', 'for', 'with', 'retail'].includes(w)) {
        out.add(w);
      }
    }
  }
  return out;
}

export function scoreRetailSioMatch(
  seeker: RetailClientSio,
  candidate: RetailClientSio,
  category: OpportunityCategory,
  extraRequestedTerms: string[] = [],
): SioMatchResult {
  const reqTokens = tokenize([...seeker.seekingCapabilities, ...extraRequestedTerms]);
  const candTokens = tokenize([...candidate.capabilities, ...candidate.offeringTags]);
  const matchedTokens = [...reqTokens].filter((t) => candTokens.has(t));
  const capScore = reqTokens.size > 0 ? Math.min(1, matchedTokens.length / Math.max(2, reqTokens.size * 0.6)) : 0.5;

  const intentDirect = candidate.interestedIn.includes(category);
  const intentOverlap = candidate.interestedIn.some((c) => seeker.interestedIn.includes(c));
  const intentScore = intentDirect ? 1 : intentOverlap ? 0.65 : 0.25;

  const sameIndustry = seeker.industryNaics === candidate.industryNaics;
  const seekerOffers = tokenize(seeker.offeringTags);
  const candOffers = tokenize(candidate.offeringTags);
  const sharedOffering = [...seekerOffers].filter((t) => candOffers.has(t)).length;
  const relation: 'complementary' | 'competitor' =
    sameIndustry && sharedOffering >= 2 ? 'competitor' : 'complementary';

  const industryScore = relation === 'complementary' ? 0.9 : 0.4;
  const geoScore = candidate.stateCode === seeker.stateCode ? 1 : 0.85;
  const capacityScore = candidate.capacityNote ? 1 : 0.5;
  const commercialScore = candidate.engagementModels.length > 0 ? 1 : 0.5;
  const evidenceScore = Math.min(
    1,
    (candidate.verified ? 0.7 : 0.2) + Math.min(0.3, candidate.certifications.length * 0.15),
  );

  const factors = {
    capability: {
      score: Number(capScore.toFixed(2)),
      weight: WEIGHTS.capability,
      explanation:
        matchedTokens.length > 0
          ? `Matched ${matchedTokens.length} capability terms (${matchedTokens.slice(0, 4).join(', ')})`
          : 'Adjacent institutional & commercial capabilities in L1 profile',
    },
    intent: {
      score: intentScore,
      weight: WEIGHTS.intent,
      explanation: intentDirect
        ? `Explicitly seeks ${OPPORTUNITY_CATEGORY_LABELS[category]}`
        : intentOverlap
          ? 'Aligned secondary partnership interests'
          : 'Different primary category focus',
    },
    industry: {
      score: industryScore,
      weight: WEIGHTS.industry,
      explanation:
        relation === 'complementary'
          ? `Complementary NAICS (${candidate.industryNaics}) to your sector`
          : `Overlapping NAICS (${candidate.industryNaics}) — competitor safeguards active`,
    },
    geography: {
      score: geoScore,
      weight: WEIGHTS.geography,
      explanation: `Seat ${candidate.seatCode} (${candidate.stateCode}) · active in ${candidate.retailUnitCode}`,
    },
    capacity: {
      score: capacityScore,
      weight: WEIGHTS.capacity,
      explanation: candidate.capacityNote || 'Capacity note not yet published',
    },
    commercial: {
      score: commercialScore,
      weight: WEIGHTS.commercial,
      explanation: candidate.engagementModels.join(', ') || 'Engagement model pending',
    },
    evidence: {
      score: Number(evidenceScore.toFixed(2)),
      weight: WEIGHTS.evidence,
      explanation: `${candidate.verified ? 'GIP Verified SIO' : 'Unverified'} · ${candidate.certifications.join(', ') || 'No declared certs'}`,
    },
  };

  const totalScore = Number(
    (
      100 *
      Object.values(factors).reduce((sum, f) => sum + f.score * f.weight, 0)
    ).toFixed(1),
  );

  return {
    candidateId: candidate.id,
    candidateSioCode: candidate.sioCode,
    companyName: candidate.companyName,
    stateCode: candidate.stateCode,
    retailUnitCode: candidate.retailUnitCode,
    totalScore,
    relation,
    recommendMeeting: totalScore >= 60 && relation !== 'competitor',
    factors,
  };
}

/* ---------------- 7-Layer SIO™ Technical Architecture & Protocol Reference (White Paper v1) ---------------- */

export const SIO_SEVEN_LAYERS: Array<{
  layer: SioArchitectureLayer;
  title: string;
  role: string;
  tenantBoundary: 'Private Tenant' | 'Trust Gate';
}> = [
  {
    layer: 'L7 Exec Command',
    title: 'Layer 7 · Executive Command',
    role: 'Managing partner & principal approval inbox, 1-page briefs, meeting sign-off, pause kill-switch.',
    tenantBoundary: 'Private Tenant',
  },
  {
    layer: 'L6 Opportunity',
    title: 'Layer 6 · Opportunity Intelligence',
    role: 'Continuous 7-factor scoring across global merchants, exhibition houses, banks, and exchanges.',
    tenantBoundary: 'Private Tenant',
  },
  {
    layer: 'L5 Trust & Guardian',
    title: 'Layer 5 · Trust, Permission & Guardian',
    role: 'Mandate rules, L0–L4 disclosure ladder, competitor firewall, consent ledger, hash-chained audit.',
    tenantBoundary: 'Trust Gate',
  },
  {
    layer: 'L4 A2A Comm',
    title: 'Layer 4 · SIO-to-SIO Communication',
    role: 'Signed A2A envelopes, D-2 AI identity notice, structured session state machine.',
    tenantBoundary: 'Private Tenant',
  },
  {
    layer: 'L3 Agents',
    title: 'Layer 3 · 7-Sub-Agent Execution',
    role: 'Orchestrator, Researcher, Matcher, Negotiator, Risk Analyst, Writer, and Guardian filter.',
    tenantBoundary: 'Private Tenant',
  },
  {
    layer: 'L2 Intelligence',
    title: 'Layer 2 · Executive Intelligence',
    role: 'Corporate Genome (L0–L4 facts), evidence basis tags, 26 Districts & 70 Towers concourse preferences.',
    tenantBoundary: 'Private Tenant',
  },
  {
    layer: 'L1 Identity',
    title: 'Layer 1 · Corporate Identity',
    role: 'W3C DID 1.0 & VC 2.0 verified GIP credential wallet and Digital Commerce Square member attestation.',
    tenantBoundary: 'Private Tenant',
  },
];

export const SIO_SUB_AGENTS: Array<{ role: SubAgentRole; responsibility: string }> = [
  { role: 'Orchestrator', responsibility: 'Runs scheduled background sweeps under Executive Mandate' },
  { role: 'Researcher', responsibility: 'Reads verified L1/L2 directories & District A–Z availability' },
  { role: 'Matcher', responsibility: 'Computes 7-factor weighted fit & flags direct competitors' },
  { role: 'Negotiator', responsibility: 'Conducts non-binding D-2 qualification dialogue (L1–L2)' },
  { role: 'Risk Analyst', responsibility: 'Checks NAICS overlap, FX/custody capacity & Tier-1 readiness' },
  { role: 'Writer', responsibility: 'Compiles 1-page briefs & tailored relationship invites' },
  { role: 'Guardian', responsibility: 'Enforces L0/L4 isolation & logs hash-chained proof' },
];

export const SIO_PROTOCOL_STAGES: SioProtocolStage[] = [
  'Discover',
  'Match',
  'Verify',
  'Dialogue',
  'Assess',
  'Brief',
  'Human Decides',
];

export const INITIAL_AUTONOMOUS_LEADS: AutonomousLeadInvite[] = [
  {
    id: 'lead-101',
    shopSioId: 'sio-il-01',
    targetClientId: 'sio-pa-04',
    targetCompanyName: 'Sterling Cross-Border Exchange & Bullion House',
    targetSioCode: 'GIP-SIO-US-PA-0004',
    targetDistrict: 'District E (DIST-E · 384,616 sq. ft.)',
    retailCategoryOrUse: 'Correspondent Multi-Currency FX & Precious Metals Settlement Alliance',
    category: 'strategic_alliance',
    fitScore: 90.4,
    estimatedDealValue: '$2.4M annual FX clearing volume reciprocity',
    protocolStage: 'Human Decides',
    handledByAgent: 'Negotiator',
    guardianVerdict: 'PASS',
    guardianNote: 'L1–L2 only · L0 Tier-1 capital & FX spread floor isolated',
    summaryBrief:
      'Your SIO matched Sterling Cross-Border Exchange in District E (Sector 05 Exchange Concourse) with Vanguard’s private investment banking clients needing sub-second multi-currency FX & allocated bullion custody.',
    suggestedInviteMessage:
      'Non-binding D-2 introduction from Vanguard Sovereign Exchange SIO (GIP-SIO-US-IL-0001): Our verified matching engine scored a 90.4/100 institutional clearing synergy across District V and District E in Digital Commerce Square. Would your managing partners accept a 20-minute briefing?',
    status: 'Queued for Owner',
    createdAt: '2026-12-14 09:20',
  },
  {
    id: 'lead-102',
    shopSioId: 'sio-il-01',
    targetClientId: 'sio-ga-03',
    targetCompanyName: 'Maison Lumière Haute Couture & Horology',
    targetSioCode: 'GIP-SIO-US-GA-0003',
    targetDistrict: 'District K (DIST-K · 384,615 sq. ft.)',
    retailCategoryOrUse: 'UHNW Private Bank & Couture Exhibition Penthouse Loop',
    category: 'customer_acquisition',
    fitScore: 87.8,
    estimatedDealValue: '+28% UHNW private client cross-visitation',
    protocolStage: 'Human Decides',
    handledByAgent: 'Writer',
    guardianVerdict: 'PASS',
    guardianNote: 'Verified Kimberley & GIP Member VC 2.0 credentials',
    summaryBrief:
      'Maison Lumière’s SIO confirmed availability of its 85,000 sq. ft. District K penthouse salon for private client hospitality shared with Vanguard’s family office principals.',
    suggestedInviteMessage:
      'Non-binding D-2 invite from Vanguard Sovereign Exchange SIO: Let us connect principals to co-host seasonal private collector previews between District V and District K inside Digital Commerce Square.',
    status: 'Queued for Owner',
    createdAt: '2026-12-14 11:05',
  },
  {
    id: 'lead-103',
    shopSioId: 'sio-tx-05',
    targetClientId: 'sio-ca-02',
    targetCompanyName: 'Pacific Forge Wealth AI & Settlement Grid',
    targetSioCode: 'GIP-SIO-US-CA-0002',
    targetDistrict: 'District J (DIST-J · 384,615 sq. ft.)',
    retailCategoryOrUse: 'Encrypted Boardrooms & FX Settlement Grid for 6 District G Family Office Wings',
    category: 'technology_collaboration',
    fitScore: 88.6,
    estimatedDealValue: '36% faster syndicate diligence across 6 wings',
    protocolStage: 'Human Decides',
    handledByAgent: 'Risk Analyst',
    guardianVerdict: 'PASS',
    guardianNote: 'Zero PII telemetry storage · SOC 2 Type II attested',
    summaryBrief:
      'Background SIO scan matched Pacific Forge institutional settlement & spatial intelligence with your 6 upcoming 64,000 sq. ft. family office wings in District G.',
    suggestedInviteMessage:
      'Non-binding D-2 introduction from Lone Star Institutional Collective SIO: Exploring a multi-wing settlement & clienteling infrastructure pilot across District G.',
    status: 'Queued for Owner',
    createdAt: '2026-12-14 12:15',
  },
];

export const INITIAL_NETWORK_INVITES: NetworkInviteCode[] = [
  {
    id: 'inv-1',
    code: 'GIP-DCS8K-914LM',
    recipientCompany: 'Beacon Hill Merchant Bank & Family Office',
    recipientContact: 'partners@beaconhillbank.example',
    targetUse: 'District R Private Investment Banking Wing (120,000 sq. ft.)',
    invitedBySioCode: 'GIP-SIO-US-IL-0001',
    status: 'Active Invite',
    createdAt: '2026-12-13',
  },
  {
    id: 'inv-2',
    code: 'GIP-FX04P-207QR',
    recipientCompany: 'Helvetia Global Currency & Bullion Desk',
    recipientContact: 'clearing@helvetiafx.example',
    targetUse: 'District N Digital Commerce Square Exchange Suite (184,616 sq. ft.)',
    invitedBySioCode: 'GIP-SIO-US-PA-0004',
    status: 'Joined Network',
    createdAt: '2026-12-11',
  },
];

export function computeChainHash(prevHash: string, payload: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  const input = `${prevHash}|${payload}`;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ (ch + i), 0x85ebca6b) >>> 0;
  }
  return `0x${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`;
}

export function buildAuditEvent(
  prevEvents: SioAuditEvent[],
  params: Omit<SioAuditEvent, 'seq' | 'hash' | 'at'>,
  timestamp?: string,
): SioAuditEvent {
  const prev = prevEvents[0];
  const seq = (prev?.seq ?? 0) + 1;
  const prevHash = prev?.hash ?? '0x0000000000000000';
  const at = timestamp || new Date().toISOString().slice(0, 16).replace('T', ' ');
  const hash = computeChainHash(
    prevHash,
    `${seq}|${params.actor}|${params.subAgent}|${params.layer}|${params.action}|${params.decision}|${params.detail}`,
  );
  return {
    seq,
    ...params,
    hash,
    at,
  };
}

export function verifyAuditChain(eventsDesc: SioAuditEvent[]): boolean {
  const asc = [...eventsDesc].sort((a, b) => a.seq - b.seq);
  let prevHash = '0x0000000000000000';
  for (const ev of asc) {
    const expected = computeChainHash(
      prevHash,
      `${ev.seq}|${ev.actor}|${ev.subAgent}|${ev.layer}|${ev.action}|${ev.decision}|${ev.detail}`,
    );
    if (ev.hash !== expected) return false;
    prevHash = ev.hash;
  }
  return true;
}

function buildInitialAuditChain(): SioAuditEvent[] {
  const seedSpecs: Array<Omit<SioAuditEvent, 'seq' | 'hash' | 'at'> & { at: string }> = [
    {
      actor: 'GIP-SIO-US-IL-0001',
      subAgent: 'Orchestrator',
      layer: 'L1 Identity',
      action: 'DID_VC_ATTESTATION_VERIFIED',
      decision: 'ALLOW',
      detail: 'W3C DID & Digital Commerce Square District V (DIST-V · 384,616 sq. ft.) sovereign mandate loaded',
      at: '2026-12-14 09:00',
    },
    {
      actor: 'GIP-SIO-US-IL-0001',
      subAgent: 'Matcher',
      layer: 'L6 Opportunity',
      action: 'AUTONOMOUS_BACKGROUND_SWEEP',
      decision: 'ALLOW',
      detail: 'Evaluated 4 verified peers across 10M sq. ft. DCS inventory; queued 2 matches (90.4 & 87.8)',
      at: '2026-12-14 09:18',
    },
    {
      actor: 'GIP-SIO-US-IL-0001',
      subAgent: 'Guardian',
      layer: 'L5 Trust & Guardian',
      action: 'OUTBOUND_L0_L4_FILTER_CHECK',
      decision: 'ALLOW',
      detail: 'Isolated walk_away_margin (L0 FX spread floor) from outbound A2A envelope; D-2 verified',
      at: '2026-12-14 09:19',
    },
    {
      actor: 'GIP-SIO-US-CA-0002',
      subAgent: 'Negotiator',
      layer: 'L4 A2A Comm',
      action: 'L3_PRICING_GATE_HELD',
      decision: 'REQUIRE_APPROVAL',
      detail: 'Held pilot_tech_budget (L3) pending explicit executive approval in Layer 7',
      at: '2026-12-14 13:10',
    },
  ];

  const chain: SioAuditEvent[] = [];
  for (const spec of seedSpecs) {
    const ev = buildAuditEvent(chain, spec, spec.at);
    chain.unshift(ev);
  }
  return chain;
}

export const INITIAL_AUDIT_EVENTS: SioAuditEvent[] = buildInitialAuditChain();

export function runAutonomousSioSweep(params: {
  activeSio: RetailClientSio;
  allSios: RetailClientSio[];
  offeredSpaces: RetailSpaceUnit[];
  existingLeads: AutonomousLeadInvite[];
  existingAudit: SioAuditEvent[];
}): {
  newLeads: AutonomousLeadInvite[];
  newAuditEvents: SioAuditEvent[];
  scannedPeers: number;
  blockedCompetitors: number;
} {
  const { activeSio, allSios, offeredSpaces, existingLeads, existingAudit } = params;
  const nowStr = new Date().toISOString().slice(0, 16).replace('T', ' ');
  const auditWork = [...existingAudit];
  const newAuditEvents: SioAuditEvent[] = [];
  const newLeads: AutonomousLeadInvite[] = [];

  const pushAudit = (ev: Omit<SioAuditEvent, 'seq' | 'hash' | 'at'>) => {
    const built = buildAuditEvent(auditWork, ev, nowStr);
    auditWork.unshift(built);
    newAuditEvents.unshift(built);
  };

  pushAudit({
    actor: activeSio.sioCode,
    subAgent: 'Orchestrator',
    layer: 'L3 Agents',
    action: 'AUTONOMOUS_SWEEP_TRIGGERED',
    decision: 'ALLOW',
    detail: `Scanning network peers & ${offeredSpaces.length} open 10M sq. ft. DCS District A–Z lots under Mandate v${activeSio.mandate.version}`,
  });

  const existingTargets = new Set(
    existingLeads
      .filter((l) => l.shopSioId === activeSio.id && l.status !== 'Declined')
      .map((l) => l.targetSioCode),
  );

  let scannedPeers = 0;
  let blockedCompetitors = 0;
  const primaryCat: OpportunityCategory = activeSio.mandate.categories[0] || 'strategic_alliance';

  for (const cand of allSios) {
    if (cand.id === activeSio.id) continue;
    scannedPeers += 1;

    if (cand.status !== 'active' || !cand.verified) {
      pushAudit({
        actor: activeSio.sioCode,
        subAgent: 'Guardian',
        layer: 'L5 Trust & Guardian',
        action: 'PEER_STATUS_SKIPPED',
        decision: 'DENY',
        detail: `${cand.sioCode} is currently ${cand.status}; no L2 facts shared`,
      });
      continue;
    }

    const bestCat =
      activeSio.mandate.categories.find((c) => cand.interestedIn.includes(c)) || primaryCat;
    const match = scoreRetailSioMatch(activeSio, cand, bestCat);

    if (match.relation === 'competitor') {
      blockedCompetitors += 1;
      pushAudit({
        actor: activeSio.sioCode,
        subAgent: 'Guardian',
        layer: 'L5 Trust & Guardian',
        action: 'COMPETITOR_FIREWALL_BLOCKED',
        decision: 'DENY',
        detail: `Blocked ${cand.sioCode} (${cand.companyName}) — NAICS ${cand.industryNaics} overlap`,
      });
      continue;
    }

    if (match.totalScore >= 60 && !existingTargets.has(cand.sioCode)) {
      const lead: AutonomousLeadInvite = {
        id: `lead-${Date.now()}-${cand.seatCode}`,
        shopSioId: activeSio.id,
        targetClientId: cand.id,
        targetCompanyName: cand.companyName,
        targetSioCode: cand.sioCode,
        targetDistrict: `${cand.stateCode} · ${cand.retailUnitCode} (${cand.retailSqFt.toLocaleString('en-US')} sq. ft.)`,
        retailCategoryOrUse: cand.capabilities.slice(0, 2).join(' + '),
        category: bestCat,
        fitScore: match.totalScore,
        estimatedDealValue: cand.engagementModels[0] || 'Institutional DCS alliance',
        protocolStage: 'Human Decides',
        handledByAgent: 'Matcher',
        guardianVerdict: 'PASS',
        guardianNote: 'L1–L2 envelope verified · D-2 non-binding AI disclosure attached',
        summaryBrief: `Autonomous SIO sweep matched ${cand.companyName} (${cand.sioCode}) at ${match.totalScore.toFixed(1)}/100 for ${OPPORTUNITY_CATEGORY_LABELS[bestCat]}. ${cand.capacityNote}`,
        suggestedInviteMessage: `Non-binding D-2 introduction from ${activeSio.companyName} SIO (${activeSio.sioCode}): Our background matching engine scored a ${match.totalScore.toFixed(1)}/100 synergy for ${OPPORTUNITY_CATEGORY_LABELS[bestCat]}. Can our principals schedule an introductory briefing?`,
        status: 'Queued for Owner',
        createdAt: nowStr,
      };
      newLeads.push(lead);
      existingTargets.add(cand.sioCode);

      pushAudit({
        actor: activeSio.sioCode,
        subAgent: 'Writer',
        layer: 'L7 Exec Command',
        action: 'QUALIFIED_LEAD_BRIEF_QUEUED',
        decision: 'REQUIRE_APPROVAL',
        detail: `Queued ${cand.companyName} (${match.totalScore.toFixed(1)}/100) for executive invite decision`,
      });
    }
  }

  if (offeredSpaces.length > 0 && newLeads.length < 3) {
    const topSpace = offeredSpaces[0];
    const spaceCode = `DCS-SPACE-${topSpace.unitCode}`;
    if (!existingTargets.has(spaceCode)) {
      newLeads.push({
        id: `lead-space-${Date.now()}`,
        shopSioId: activeSio.id,
        targetCompanyName: `${topSpace.memberHost} (${topSpace.unitCode})`,
        targetSioCode: spaceCode,
        targetDistrict: `${topSpace.hostDistrict} · ${topSpace.blockCorridor}`,
        retailCategoryOrUse: `${topSpace.retailCategory} (${topSpace.sqFt.toLocaleString('en-US')} sq. ft.)`,
        category: 'market_entry',
        fitScore: 83.4,
        estimatedDealValue: `$${topSpace.askingRatePerSqFtYr}/sq.ft./yr open allocation`,
        protocolStage: 'Human Decides',
        handledByAgent: 'Researcher',
        guardianVerdict: 'PASS',
        guardianNote: 'Open Planet America District lot listing · ready for executive invite',
        summaryBrief: `Your SIO matched ${topSpace.title} (${topSpace.sqFt.toLocaleString('en-US')} sq. ft. open for global retail, exhibitions, private wealth, or exchange tenancy) with your Digital Commerce Square growth mandate.`,
        suggestedInviteMessage: `Non-binding D-2 inquiry from ${activeSio.companyName} SIO (${activeSio.sioCode}): Exploring flagship allocation or institutional co-location in ${topSpace.unitCode} (${topSpace.blockCorridor}).`,
        status: 'Queued for Owner',
        createdAt: nowStr,
      });

      pushAudit({
        actor: activeSio.sioCode,
        subAgent: 'Researcher',
        layer: 'L6 Opportunity',
        action: 'COMMERCE_SQUARE_DISTRICT_LEAD_MATCHED',
        decision: 'REQUIRE_APPROVAL',
        detail: `Matched open ${topSpace.unitCode} (${topSpace.sqFt.toLocaleString('en-US')} sq. ft.) for principal review`,
      });
    }
  }

  return {
    newLeads,
    newAuditEvents,
    scannedPeers,
    blockedCompetitors,
  };
}
