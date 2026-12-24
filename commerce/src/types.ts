export type DashboardView =
  | 'landing'
  | 'overview'
  | 'member-workspace'
  | 'admin-control'
  | 'business-directory'
  | 'opportunity-exchange'
  | 'commerce-exchange'
  | 'exhibitions-os'
  | 'district-governance'
  | 'great-park'
  | 'park-os'
  | 'organizer'
  | 'offer'
  | 'marketplace'
  | 'applications'
  | 'sio-network'
  | 'growth-tech'
  | 'corridor-3d'
  | 'legal-notice'
  | 'white-paper';

export type UserRole = 'brand_principal' | 'd2_reviewer' | 'super_admin';

export type CheckoutIntegrationMode = 'Native DCS' | 'External Cart Sync' | 'RFQ Deal Room';

export interface AuthSession {
  userId: string;
  name: string;
  email: string;
  role: UserRole;
  organization: string;
  seatCode: string;
  mfaVerified: boolean;
  signedInAt: string;
}

export type ParkTimeOfDay = 'day' | 'sunset' | 'night';

export type TransitMode = 'orbit' | 'walk' | 'carpet' | 'ebike';

export type RetailZone =
  | 'South Entrance Sector · Districts A–C & N–P (Sectors 01–03)'
  | 'Exchange & Innovation Row · Districts D–F & Q–S (Sectors 04–06)'
  | 'Sovereign Central Concourse · Districts G–I & T–V (Sectors 07–09)'
  | 'Couture & Exhibition Row · Districts J–K & W–X (Sectors 10–11)'
  | 'North Lagoon Sector · Districts L–M & Y–Z (Sectors 12–13)';

export type RetailCategory =
  | 'Luxury Flagship & Haute Couture'
  | 'Private Wealth & Investment Banking'
  | 'Global Currency & Exchange House'
  | 'High-Jewelry & Horology Salon'
  | 'Institutional Family Office & Club'
  | 'Fine Dining & Sky Observation Lounge';

export type SpaceStatus = 'Offered' | 'Organizing' | 'Reserved' | 'Leased';

export type ApplicationStatus =
  | 'Pending Review'
  | 'Hold Placed'
  | 'Approved'
  | 'Declined';

export type SpaceTypeOption =
  | 'Virtual Office / Mail & Compliance'
  | 'Coworking Seat'
  | 'Flagship Showroom'
  | 'Park Village Shop';

export type PremiseTypeCode = 'A' | 'B' | 'C' | 'D' | 'E' | 'F';

export type VerificationEvidenceStatus =
  | 'Verified'
  | 'Evidence Submitted'
  | 'Evidence Needed';

export type ApplicationD2Stage =
  | 'Pending D-2'
  | 'Evidence Needed'
  | 'Hold Placed'
  | 'Ready';

export interface RetailSpaceUnit {
  id: string;
  unitCode: string;
  districtLetter: string;
  corridorSide: 'West' | 'East';
  title: string;
  zone: RetailZone;
  blockCorridor: string;
  floorLabel: string;
  retailCategory: RetailCategory;
  sqFt: number;
  frontageFt: number;
  ceilingFt: number;
  askingRatePerSqFtYr: number;
  minTermMonths: number;
  memberHost: string;
  hostDistrict: string;
  status: SpaceStatus;
  amenities: string[];
  brandTarget?: number;
  sioMandateNote: string;
  imageUrl: string;
  updatedAt: string;
  spaceType?: SpaceTypeOption;
  towerLensCode?: string;
  premiseTypeCode?: PremiseTypeCode;
  operatorLedgerEnabled?: boolean;
  merchantLedgerEnabled?: boolean;
  verificationEvidence?: VerificationEvidenceStatus;
  sioDisclosurePreset?: DisclosureLevel;
  humanApprovalThresholdUsd?: number;
}

export interface RentalApplication {
  id: string;
  unitId: string;
  unitCode: string;
  unitTitle: string;
  requestedSqFt: number;
  applicantName: string;
  applicantBrand: string;
  applicantDistrict: string;
  proposedUse: string;
  termMonths: number;
  proposedRatePerSqFtYr: number;
  monthlyCommitment: number;
  submittedAt: string;
  status: ApplicationStatus;
  sioCheckSummary: string;
  d2Stage?: ApplicationD2Stage;
  evidenceStatus?: VerificationEvidenceStatus;
  operatorFeeSummary?: string;
  merchantPayoutRail?: string;
}

/* ---------------- GIP SIO™ Network & Retail Client Growth Types ---------------- */

export type DisclosureLevel = 'L0' | 'L1' | 'L2' | 'L3' | 'L4';

export type OpportunityCategory =
  | 'customer_acquisition'
  | 'supplier_discovery'
  | 'distribution'
  | 'strategic_alliance'
  | 'joint_venture'
  | 'technology_collaboration'
  | 'manufacturing'
  | 'international_expansion'
  | 'logistics_supply_chain'
  | 'market_entry';

export interface GenomeField {
  id: string;
  key: string;
  section: 'organization' | 'offering' | 'capability' | 'intent' | 'commercial_terms' | 'constraints';
  value: string;
  level: DisclosureLevel;
  basis: 'declared' | 'document' | 'third_party';
  version: number;
}

export interface SioMandate {
  version: number;
  objectives: string[];
  categories: OpportunityCategory[];
  infoBudgetLimit: number;
  maxApproaches: number;
  maxInboundPerDay: number;
  approvedByCeo: string;
  approvedAt: string;
}

export interface RetailClientSio {
  id: string;
  sioCode: string;
  seatCode: string;
  companyName: string;
  ceoName: string;
  stateCode: string;
  retailUnitCode: string;
  retailSqFt: number;
  industryNaics: string;
  status: 'active' | 'paused' | 'provisioning';
  verified: boolean;
  summary: string;
  capabilities: string[];
  offeringTags: string[];
  interestedIn: OpportunityCategory[];
  seekingCapabilities: string[];
  capacityNote: string;
  engagementModels: string[];
  certifications: string[];
  genome: GenomeField[];
  mandate: SioMandate;
}

export interface SioMatchFactor {
  score: number;
  weight: number;
  explanation: string;
}

export interface SioMatchResult {
  candidateId: string;
  candidateSioCode: string;
  companyName: string;
  stateCode: string;
  retailUnitCode: string;
  totalScore: number;
  relation: 'complementary' | 'competitor';
  recommendMeeting: boolean;
  factors: Record<
    'capability' | 'intent' | 'industry' | 'geography' | 'capacity' | 'commercial' | 'evidence',
    SioMatchFactor
  >;
}

export interface SioSessionMessage {
  id: string;
  fromSioCode: string;
  fromName: string;
  type: 'INTRODUCTION' | 'QUESTION' | 'ANSWER' | 'BRIEF_READY' | 'CEO_APPROVED';
  maxLevel: DisclosureLevel;
  narrative: string;
  disclosedKeys: string[];
  sentAt: string;
}

export interface SioBusinessSession {
  id: string;
  initiatorClientId: string;
  responderClientId: string;
  category: OpportunityCategory;
  relation: 'complementary' | 'competitor';
  score: number;
  state: 'verified' | 'in_dialogue' | 'briefed' | 'ceo_approved' | 'handed_to_humans' | 'declined';
  infoBudgetUsed: string[];
  pendingL3Key?: string;
  pendingL3Approved?: boolean;
  messages: SioSessionMessage[];
  updatedAt: string;
}

export interface GrowthTechnologyItem {
  id: string;
  name: string;
  tier:
    | 'Luxury Clienteling'
    | 'Institutional Exchange Tech'
    | 'Spatial & Foot Traffic'
    | 'Wealth Advisory Suites'
    | 'Omnichannel Settlement';
  providerNetworkTag: string;
  summary: string;
  metricsImpact: string;
  matchedCategory: OpportunityCategory;
  requiredCapabilities: string[];
}

export interface GeminiMatchPromptResponse {
  executiveBrief: string;
  topPartnerMatches: Array<{
    sioCode: string;
    companyName: string;
    synergySummary: string;
    suggestedFirstPrompt: string;
  }>;
  recommendedTechnologies: Array<{
    techName: string;
    category: string;
    businessImpact: string;
    implementationStep: string;
  }>;
  nonBindingSioOutreachDraft: string;
  humanApprovalChecklist: string[];
}

/* ---------------- SIO™ Technical Architecture: 7-Layer Stack & Autonomous Selling Engine ---------------- */

export type SioProtocolStage =
  | 'Discover'
  | 'Match'
  | 'Verify'
  | 'Dialogue'
  | 'Assess'
  | 'Brief'
  | 'Human Decides';

export type SubAgentRole =
  | 'Orchestrator'
  | 'Researcher'
  | 'Matcher'
  | 'Negotiator'
  | 'Risk Analyst'
  | 'Writer'
  | 'Guardian';

export interface AutonomousLeadInvite {
  id: string;
  shopSioId: string;
  targetClientId?: string;
  targetCompanyName: string;
  targetSioCode: string;
  targetDistrict: string;
  retailCategoryOrUse: string;
  category: OpportunityCategory;
  fitScore: number;
  estimatedDealValue: string;
  protocolStage: SioProtocolStage;
  handledByAgent: SubAgentRole;
  guardianVerdict: 'PASS' | 'ESCALATE';
  guardianNote: string;
  summaryBrief: string;
  suggestedInviteMessage: string;
  status: 'Queued for Owner' | 'Invite Sent' | 'Meeting Booked' | 'Declined';
  createdAt: string;
}

export interface NetworkInviteCode {
  id: string;
  code: string;
  recipientCompany: string;
  recipientContact: string;
  targetUse: string;
  invitedBySioCode: string;
  status: 'Active Invite' | 'Joined Network' | 'Withdrawn';
  createdAt: string;
}

export type SioArchitectureLayer =
  | 'L1 Identity'
  | 'L2 Intelligence'
  | 'L3 Agents'
  | 'L4 A2A Comm'
  | 'L5 Trust & Guardian'
  | 'L6 Opportunity'
  | 'L7 Exec Command';

export interface SioAuditEvent {
  seq: number;
  actor: string;
  subAgent: SubAgentRole;
  layer: SioArchitectureLayer;
  action: string;
  decision: 'ALLOW' | 'REQUIRE_APPROVAL' | 'DENY';
  detail: string;
  hash: string;
  at: string;
}
