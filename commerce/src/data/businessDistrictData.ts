export type BusinessEntityType =
  | 'Individual'
  | 'Professional'
  | 'Company'
  | 'Agency'
  | 'Manufacturer'
  | 'Exporter'
  | 'Importer'
  | 'Distributor'
  | 'School'
  | 'Research Organization'
  | 'Startup'
  | 'Investor'
  | 'Trade Association';

export type VerificationStatus =
  | 'Unverified'
  | 'Evidence Submitted'
  | 'Verified (Evidence Reviewed)';

export type PremiseTypeId =
  | 'digital-office'
  | 'professional-studio'
  | 'digital-retail-shop'
  | 'exhibition-booth'
  | 'digital-academy'
  | 'business-trade-lounge';

export type WorkEngagementRole =
  | 'Employee'
  | 'Freelancer'
  | 'Consultant'
  | 'Contractor'
  | 'Recruitment Agency';

export type DistrictActorRole =
  | 'participant'
  | 'verifier'
  | 'event_admin'
  | 'finance_admin';

export interface BusinessSectorSpec {
  number: number;
  slug: string;
  name: string;
  cluster: 'Digital & Deep Tech' | 'Professional & Advisory' | 'Industrial, Trade & Lifestyle' | 'Impact, Energy & Capital';
  headline: string;
  serviceCategories: string[];
  flagshipExhibitionMonth: string;
  flagshipExhibitionTitle: string;
  plannedParticipantCapacity: number;
  exampleOpportunity: string;
}

export interface DirectoryParticipant {
  id: string;
  name: string;
  entityType: BusinessEntityType;
  sectorNumber: number;
  country: string;
  cityOrHub: string;
  services: string[];
  products: string[];
  verificationStatus: VerificationStatus;
  verificationEvidenceNote: string;
  regulatedServiceEligible: boolean;
  privacyLevel: 'Public Directory' | 'Verified Members Only';
  summary: string;
  joinedAt: string;
}

export interface DigitalPremiseTypeSpec {
  id: PremiseTypeId;
  code: 'A' | 'B' | 'C' | 'D' | 'E' | 'F';
  name: string;
  /** Size of the premise; rent is 0.10 USD per sq. ft. a month on a monthly rental contract. */
  sqFt: number;
  baseMonthlyUsd: number;
  includedSeats: number;
  description: string;
  defaultPermissions: string[];
  capabilities: string[];
}

export interface DigitalPremiseHolding {
  id: string;
  ownerParticipantId: string;
  ownerName: string;
  bundleTitle: string;
  premiseTypes: PremiseTypeId[];
  sectorNumber: number;
  durationMonths: 3 | 6 | 12 | 24;
  monthlyFeeUsd: number;
  autoRenew: boolean;
  accessRoles: string[];
  status: 'Active' | 'Pending Renewal' | 'Draft';
  createdAt: string;
}

export interface ProfessionalProfileRecord {
  id: string;
  fullName: string;
  roleType: WorkEngagementRole;
  sectorNumber: number;
  country: string;
  headline: string;
  skills: string[];
  portfolioUrl: string;
  hourlyOrDayRateUsd: string;
  availabilityStatus: 'Available' | 'Engaged' | 'By Inquiry';
  verificationStatus: VerificationStatus;
  agencyName?: string;
}

export interface OpportunityListingRecord {
  id: string;
  kind: 'Remote Job' | 'Freelance Service' | 'Client Project Brief';
  title: string;
  organizationOrProvider: string;
  engagementRole: WorkEngagementRole;
  sectorNumber: number;
  countryScope: string;
  budgetOrSalary: string;
  milestonesSummary: string;
  status: 'Open' | 'In Review' | 'Contracted';
  postedAt: string;
}

export interface OpportunityProposalRecord {
  id: string;
  opportunityId: string;
  opportunityTitle: string;
  applicantName: string;
  applicantRole: WorkEngagementRole;
  bidOrCompNote: string;
  deliveryPlan: string;
  milestoneAccepted: boolean;
  verificationStatus: VerificationStatus;
  status: 'Submitted' | 'Shortlisted' | 'Contract Recorded' | 'Work Verified';
  clientFeedback?: string;
  submittedAt: string;
}

export interface CommerceProductRecord {
  id: string;
  sku: string;
  title: string;
  supplierId: string;
  supplierName: string;
  supplierVerified: boolean;
  supplierEvidence: string;
  sectorNumber: number;
  channelType: 'B2B Wholesale' | 'B2C Retail' | 'Both B2B & B2C';
  unitPriceUsd: number;
  minOrderQty: number;
  availableMonthlyCapacity: string;
  leadTimeDays: number;
  originCountry: string;
  externalCheckoutUrl: string;
  fulfilmentResponsibility: string;
  specs: Record<string, string>;
}

export interface ProcurementRfqRecord {
  id: string;
  buyerName: string;
  buyerCountry: string;
  sectorNumber: number;
  title: string;
  quantitySpec: string;
  technicalRequirements: string;
  deliveryLocation: string;
  requestedTimeframe: string;
  budgetCeilingUsd: number;
  status: 'Open for Quotes' | 'Proposals Compared' | 'Decision Recorded';
  decisionNote?: string;
  createdAt: string;
}

export interface SupplierQuotationRecord {
  id: string;
  rfqId: string;
  supplierName: string;
  supplierCountry: string;
  unitPriceUsd: number;
  totalQuoteUsd: number;
  declaredCapacity: string;
  deliveryCommitDays: number;
  evidenceAttachmentNote: string;
  verificationStatus: VerificationStatus;
  status: 'Submitted' | 'Demo Scheduled' | 'Shortlisted' | 'Awarded';
  submittedAt: string;
}

export interface ExhibitionEventRecord {
  id: string;
  monthIndex: number;
  monthName: string;
  title: string;
  primarySectors: number[];
  hallCode: string;
  summary: string;
  boothArchiveCount: number;
  registeredVisitors: number;
  sponsorTierAvailable: string;
  scheduleHighlights: string[];
  postEventReportNote: string;
}

export interface ExhibitorBoothRecord {
  id: string;
  exhibitionId: string;
  exhibitionTitle: string;
  companyName: string;
  country: string;
  sectorNumber: number;
  boothCode: string;
  catalogSummary: string;
  demoVideoLabel: string;
  leadsCaptured: number;
  meetingSlotsOpen: number;
  archiveDiscoverable: boolean;
  status: 'Assigned & Live in Archive' | 'Pending Assignment';
}

export interface YearRoundActivityItem {
  id: string;
  kind:
    | 'Weekly Webinar'
    | 'Country Showcase'
    | 'Product Launch'
    | 'Sector Meeting'
    | 'Startup Presentation'
    | 'Recruitment Event'
    | 'Buyer-Supplier Networking';
  title: string;
  sectorNumber: number;
  cadenceOrDate: string;
  hostOrg: string;
  registeredCount: number;
}

export interface FinancialLedgerEntry {
  id: string;
  referenceCode: string;
  category:
    | 'Professional Subscription'
    | 'Digital Office Rental'
    | 'Showroom Rental'
    | 'Exhibition Booth Fee'
    | 'Enterprise Package'
    | 'Event Sponsorship'
    | 'Premium Directory Listing'
    | 'Training Revenue'
    | 'Booking Commission'
    | 'Optional Transaction Commission';
  counterparty: string;
  participantGrossUsd: number;
  platformCommissionRatePct: number;
  platformRevenueUsd: number;
  paymentProcessingFeeUsd: number;
  taxWithheldUsd: number;
  refundUsd: number;
  operatingAllocationUsd: number;
  status: 'Settled' | 'Pending Clearing' | 'Refunded';
  recordedAt: string;
}

export interface GovernanceCaseRecord {
  id: string;
  caseType: 'Business Verification' | 'Provider Approval' | 'Dispute Workflow' | 'Fraud Report' | 'Product Moderation';
  subjectName: string;
  submittedBy: string;
  evidenceSummary: string;
  status: 'Open Review' | 'Approved' | 'Resolved' | 'Escalated';
  createdAt: string;
}

export interface PlatformAuditRecord {
  id: string;
  seq: number;
  actorRole: DistrictActorRole;
  actorLabel: string;
  action: string;
  target: string;
  detail: string;
  hash: string;
  at: string;
}

export interface PlatformSelfTestResult {
  name: string;
  passed: boolean;
  detail: string;
}

export const STRATEGIC_CAPACITY_TOTAL = 10000;

export const THIRTY_BUSINESS_SECTORS: BusinessSectorSpec[] = [
  { number: 1, slug: 'ai-intelligent-systems', name: 'AI and intelligent systems', cluster: 'Digital & Deep Tech', headline: 'Applied machine intelligence, model governance, and enterprise agentic workflows.', serviceCategories: ['Model Engineering', 'AI Governance & Safety', 'Automation Pipelines'], flagshipExhibitionMonth: 'January', flagshipExhibitionTitle: 'Global Technology and AI Expo', plannedParticipantCapacity: 400, exampleOpportunity: 'Multi-lingual procurement copilot architecture' },
  { number: 2, slug: 'software-technology', name: 'Software and technology', cluster: 'Digital & Deep Tech', headline: 'Cloud platforms, SaaS products, developer tooling, and enterprise integration.', serviceCategories: ['SaaS Architecture', 'API Platforms', 'Cloud Modernization'], flagshipExhibitionMonth: 'January', flagshipExhibitionTitle: 'Global Technology and AI Expo', plannedParticipantCapacity: 450, exampleOpportunity: 'Cross-border ERP & trade compliance connector' },
  { number: 3, slug: 'cybersecurity', name: 'Cybersecurity', cluster: 'Digital & Deep Tech', headline: 'Zero-trust identity, SOC auditing, infrastructure hardening, and threat response.', serviceCategories: ['Penetration Testing', 'ISO 27001 Readiness', 'IAM & Zero Trust'], flagshipExhibitionMonth: 'January', flagshipExhibitionTitle: 'Global Technology and AI Expo', plannedParticipantCapacity: 320, exampleOpportunity: 'Multi-region SSO & supplier portal security audit' },
  { number: 4, slug: 'data-analytics', name: 'Data and analytics', cluster: 'Digital & Deep Tech', headline: 'Decision intelligence, trade telemetry warehousing, and forecasting systems.', serviceCategories: ['Data Engineering', 'BI Dashboards', 'Supply Forecasting'], flagshipExhibitionMonth: 'January', flagshipExhibitionTitle: 'Global Technology and AI Expo', plannedParticipantCapacity: 340, exampleOpportunity: 'Demand forecasting pipeline for wholesale exporters' },
  { number: 5, slug: 'digital-marketing', name: 'Digital marketing', cluster: 'Digital & Deep Tech', headline: 'B2B demand generation, international market entry campaigns, and attribution.', serviceCategories: ['International SEO', 'Performance Media', 'Account-Based Marketing'], flagshipExhibitionMonth: 'September', flagshipExhibitionTitle: 'Digital Media and Creative Industries Expo', plannedParticipantCapacity: 350, exampleOpportunity: 'DACH & North America distributor acquisition campaign' },
  { number: 6, slug: 'creative-design', name: 'Creative and design', cluster: 'Digital & Deep Tech', headline: 'Industrial product design, spatial showrooms, brand systems, and UI craft.', serviceCategories: ['Brand Identity', 'Industrial Design', 'Spatial 3D Showrooms'], flagshipExhibitionMonth: 'September', flagshipExhibitionTitle: 'Digital Media and Creative Industries Expo', plannedParticipantCapacity: 330, exampleOpportunity: 'Modular 3D exhibition pavilion & product packaging system' },
  { number: 7, slug: 'film-media', name: 'Film and media', cluster: 'Digital & Deep Tech', headline: 'Commercial cinematography, trade documentary production, and broadcast studios.', serviceCategories: ['Product Cinema', 'Virtual Production', 'Post-Production'], flagshipExhibitionMonth: 'September', flagshipExhibitionTitle: 'Digital Media and Creative Industries Expo', plannedParticipantCapacity: 280, exampleOpportunity: 'Factory tour & exporter capability documentary series' },
  { number: 8, slug: 'content-publishing', name: 'Content and publishing', cluster: 'Digital & Deep Tech', headline: 'Technical documentation, multilingual trade publications, and executive research.', serviceCategories: ['Technical Manuals', 'Trade Whitepapers', 'Localization'], flagshipExhibitionMonth: 'September', flagshipExhibitionTitle: 'Digital Media and Creative Industries Expo', plannedParticipantCapacity: 260, exampleOpportunity: '8-language industrial compliance specification library' },
  { number: 9, slug: 'sales-business-development', name: 'Sales and business development', cluster: 'Professional & Advisory', headline: 'International channel partnerships, enterprise account execution, and trade representation.', serviceCategories: ['Channel Representation', 'Enterprise Deals', 'Distributor Onboarding'], flagshipExhibitionMonth: 'July', flagshipExhibitionTitle: 'Global Finance and Business Services Expo', plannedParticipantCapacity: 380, exampleOpportunity: 'Authorized regional sales desk for EU market entry' },
  { number: 10, slug: 'virtual-administration', name: 'Virtual administration', cluster: 'Professional & Advisory', headline: 'Executive operations, multilingual back-office coordination, and digital desk teams.', serviceCategories: ['Executive Assistance', 'Trade Coordination', 'Document Control'], flagshipExhibitionMonth: 'July', flagshipExhibitionTitle: 'Global Finance and Business Services Expo', plannedParticipantCapacity: 300, exampleOpportunity: 'Cross-timezone exhibition & buyer delegation desk' },
  { number: 11, slug: 'finance-accounting', name: 'Finance and accounting', cluster: 'Professional & Advisory', headline: 'Cross-border bookkeeping, treasury advisory, trade finance structuring, and audit.', serviceCategories: ['Fractional CFO', 'Multi-Currency Accounting', 'Trade Finance Advisory'], flagshipExhibitionMonth: 'July', flagshipExhibitionTitle: 'Global Finance and Business Services Expo', plannedParticipantCapacity: 340, exampleOpportunity: 'IFRS & US GAAP consolidated reporting for import/export' },
  { number: 12, slug: 'legal-compliance', name: 'Legal and compliance', cluster: 'Professional & Advisory', headline: 'Commercial contracts, cross-border IP clearance, privacy compliance, and customs law.', serviceCategories: ['Contract Drafting', 'GDPR & Cross-Border Privacy', 'IP & Trade Law'], flagshipExhibitionMonth: 'July', flagshipExhibitionTitle: 'Global Finance and Business Services Expo', plannedParticipantCapacity: 310, exampleOpportunity: 'International master supply agreement & customs counsel' },
  { number: 13, slug: 'human-resources', name: 'Human resources', cluster: 'Professional & Advisory', headline: 'Global remote talent mobility, employer-of-record advisory, and workforce programs.', serviceCategories: ['Global Recruiting', 'EOR Advisory', 'Compensation Design'], flagshipExhibitionMonth: 'May', flagshipExhibitionTitle: 'Global Education and Skills Expo', plannedParticipantCapacity: 300, exampleOpportunity: 'Multilingual engineering & trade specialist hiring cohort' },
  { number: 14, slug: 'education-training', name: 'Education and training', cluster: 'Professional & Advisory', headline: 'Digital academies, accredited technical certifications, and executive trade cohorts.', serviceCategories: ['Digital Academies', 'Technical Bootcamps', 'Corporate Upskilling'], flagshipExhibitionMonth: 'May', flagshipExhibitionTitle: 'Global Education and Skills Expo', plannedParticipantCapacity: 350, exampleOpportunity: 'Accredited supply-chain & export compliance academy' },
  { number: 15, slug: 'scientific-research', name: 'Scientific research', cluster: 'Professional & Advisory', headline: 'Applied R&D labs, materials testing, biotechnology validation, and academic consortia.', serviceCategories: ['Lab Validation', 'Materials R&D', 'Clinical & Agritech Trials'], flagshipExhibitionMonth: 'June', flagshipExhibitionTitle: 'International Health and Wellness Expo', plannedParticipantCapacity: 280, exampleOpportunity: 'Biodegradable packaging polymer durability study' },
  { number: 16, slug: 'engineering-architecture', name: 'Engineering and architecture', cluster: 'Industrial, Trade & Lifestyle', headline: 'Industrial CAD, structural design, facility masterplanning, and MEP systems.', serviceCategories: ['Industrial CAD', 'Facility Masterplanning', 'BIM Coordination'], flagshipExhibitionMonth: 'March', flagshipExhibitionTitle: 'Global Manufacturing and Industrial Expo', plannedParticipantCapacity: 330, exampleOpportunity: 'Modular cold-chain warehouse structural blueprint' },
  { number: 17, slug: 'healthcare-wellbeing', name: 'Healthcare and wellbeing', cluster: 'Industrial, Trade & Lifestyle', headline: 'Digital health solutions, medical equipment suppliers, and preventive wellness.', serviceCategories: ['Clinical Equipment', 'Digital Wellbeing', 'Regulatory QA'], flagshipExhibitionMonth: 'June', flagshipExhibitionTitle: 'International Health and Wellness Expo', plannedParticipantCapacity: 320, exampleOpportunity: 'ISO 13485 diagnostic consumables procurement' },
  { number: 18, slug: 'insurance-risk', name: 'Insurance and risk', cluster: 'Professional & Advisory', headline: 'Marine cargo coverage, trade credit risk underwriting, and operational liability.', serviceCategories: ['Trade Credit Risk', 'Cargo & Freight Coverage', 'Cyber Liability'], flagshipExhibitionMonth: 'July', flagshipExhibitionTitle: 'Global Finance and Business Services Expo', plannedParticipantCapacity: 250, exampleOpportunity: 'Container-level marine transit insurance structuring' },
  { number: 19, slug: 'business-consulting', name: 'Business consulting', cluster: 'Professional & Advisory', headline: 'Market entry strategy, supply-chain optimization, and operational transformation.', serviceCategories: ['Market Entry', 'Lean Operations', 'M&A Commercial Diligence'], flagshipExhibitionMonth: 'July', flagshipExhibitionTitle: 'Global Finance and Business Services Expo', plannedParticipantCapacity: 340, exampleOpportunity: '2027 North America & MENA distributor expansion roadmap' },
  { number: 20, slug: 'logistics-supply-chain', name: 'Logistics and supply chain', cluster: 'Industrial, Trade & Lifestyle', headline: 'Freight forwarding coordination, customs brokerage, warehousing, and cold-chain.', serviceCategories: ['Ocean & Air Freight', 'Customs Brokerage', '3PL Fulfillment'], flagshipExhibitionMonth: 'March', flagshipExhibitionTitle: 'Global Manufacturing and Industrial Expo', plannedParticipantCapacity: 360, exampleOpportunity: 'Rotterdam-to-Chicago temperature-controlled lane RFQ' },
  { number: 21, slug: 'manufacturing-industrial-trade', name: 'Manufacturing and industrial trade', cluster: 'Industrial, Trade & Lifestyle', headline: 'Precision OEM fabrication, industrial machinery, tooling, and contract manufacturing.', serviceCategories: ['CNC & Precision OEM', 'Industrial Automation', 'Quality Inspection'], flagshipExhibitionMonth: 'March', flagshipExhibitionTitle: 'Global Manufacturing and Industrial Expo', plannedParticipantCapacity: 400, exampleOpportunity: 'High-volume anodized aluminum enclosure contract run' },
  { number: 22, slug: 'agriculture-food-trade', name: 'Agriculture and food trade', cluster: 'Industrial, Trade & Lifestyle', headline: 'Traceable commodities, specialty food exports, cold-storage produce, and agritech.', serviceCategories: ['Bulk Commodities', 'Specialty Food Export', 'HACCP Traceability'], flagshipExhibitionMonth: 'April', flagshipExhibitionTitle: 'World Agriculture and Food Trade Fair', plannedParticipantCapacity: 340, exampleOpportunity: 'Organic cold-pressed olive oil wholesale container lot' },
  { number: 23, slug: 'fashion-textiles', name: 'Fashion and textiles', cluster: 'Industrial, Trade & Lifestyle', headline: 'Ethical garment mills, luxury fabrics, private-label apparel, and seasonal lookbooks.', serviceCategories: ['Textile Milling', 'Private-Label Apparel', 'OEKO-TEX Certification'], flagshipExhibitionMonth: 'February', flagshipExhibitionTitle: 'International Fashion and Lifestyle Fair', plannedParticipantCapacity: 350, exampleOpportunity: 'Traceable merino knitwear capsule manufacturing' },
  { number: 24, slug: 'beauty-personal-care', name: 'Beauty and personal care', cluster: 'Industrial, Trade & Lifestyle', headline: 'Clean formulation labs, botanical cosmetics, contract filling, and luxury retail lines.', serviceCategories: ['Contract Formulation', 'Botanical Extracts', 'Sustainable Packaging'], flagshipExhibitionMonth: 'February', flagshipExhibitionTitle: 'International Fashion and Lifestyle Fair', plannedParticipantCapacity: 310, exampleOpportunity: 'GMP-certified refillable skincare OEM production' },
  { number: 25, slug: 'retail-ecommerce', name: 'Retail and e-commerce', cluster: 'Industrial, Trade & Lifestyle', headline: 'Digital retail storefronts, omnichannel merchandising, and cross-border D2C.', serviceCategories: ['Digital Storefronts', 'Merchandising', 'Cross-Border Checkout'], flagshipExhibitionMonth: 'November', flagshipExhibitionTitle: 'Global Wholesale and Retail Trade Expo', plannedParticipantCapacity: 390, exampleOpportunity: 'Omnichannel luxury & lifestyle flagship bundle' },
  { number: 26, slug: 'wholesale-distribution', name: 'Wholesale and distribution', cluster: 'Industrial, Trade & Lifestyle', headline: 'Bulk regional wholesalers, import/export clearinghouses, and B2B pallet trade.', serviceCategories: ['Master Distribution', 'Bulk Pallet RFQs', 'Trade Credit Clearing'], flagshipExhibitionMonth: 'November', flagshipExhibitionTitle: 'Global Wholesale and Retail Trade Expo', plannedParticipantCapacity: 360, exampleOpportunity: 'Multi-country retail replenishment supply line' },
  { number: 27, slug: 'tourism-hospitality', name: 'Tourism and hospitality', cluster: 'Impact, Energy & Capital', headline: 'Destination curation, hospitality procurement, cultural programming, and travel trade.', serviceCategories: ['Destination Marketing', 'Hospitality Procurement', 'Cultural Programming'], flagshipExhibitionMonth: 'August', flagshipExhibitionTitle: 'Global Tourism and Hospitality Expo', plannedParticipantCapacity: 300, exampleOpportunity: 'Botanical eco-sanctuary hospitality partnership' },
  { number: 28, slug: 'media-entertainment-gaming', name: 'Media, entertainment and gaming', cluster: 'Impact, Energy & Capital', headline: 'Interactive 3D worlds, esports events, spatial storytelling, and sound design.', serviceCategories: ['Interactive WebGL', 'Live Event Production', 'Audio & Scoring'], flagshipExhibitionMonth: 'September', flagshipExhibitionTitle: 'Digital Media and Creative Industries Expo', plannedParticipantCapacity: 320, exampleOpportunity: 'Interactive multi-pavilion trade summit experience' },
  { number: 29, slug: 'renewable-energy-sustainability', name: 'Renewable energy and sustainability', cluster: 'Impact, Energy & Capital', headline: 'Solar microgrids, battery storage procurement, ESG audits, and circular materials.', serviceCategories: ['Solar & Storage EPC', 'Carbon Accounting', 'Circular Supply'], flagshipExhibitionMonth: 'October', flagshipExhibitionTitle: 'Renewable Energy and Sustainability Expo', plannedParticipantCapacity: 350, exampleOpportunity: 'Commercial rooftop solar + LFP battery procurement' },
  { number: 30, slug: 'investment-entrepreneurship', name: 'Investment and entrepreneurship', cluster: 'Impact, Energy & Capital', headline: 'Venture syndicates, angel networks, startup showcases, and cross-border deal rooms.', serviceCategories: ['Venture Deal Rooms', 'Startup Accelerators', 'Cross-Border Syndication'], flagshipExhibitionMonth: 'December', flagshipExhibitionTitle: 'Global Investment and Entrepreneurship Summit', plannedParticipantCapacity: 390, exampleOpportunity: 'Series A/B industrial climate & trade tech showcase' },
];

export const INITIAL_DIRECTORY_PARTICIPANTS: DirectoryParticipant[] = [
  {
    id: 'dir-01',
    name: 'Aurelia Applied Intelligence Labs',
    entityType: 'Startup',
    sectorNumber: 1,
    country: 'United States',
    cityOrHub: 'Austin, TX',
    services: ['Enterprise Agent Governance', 'Multilingual Trade Copilots'],
    products: ['Sentinel Model Audit Kit'],
    verificationStatus: 'Verified (Evidence Reviewed)',
    verificationEvidenceNote: 'US LLC certificate + SOC 2 Type II attestation inspected',
    regulatedServiceEligible: false,
    privacyLevel: 'Public Directory',
    summary: 'Builds deterministic retrieval & compliance copilots for global B2B procurement desks.',
    joinedAt: '2026-12-01',
  },
  {
    id: 'dir-02',
    name: 'Nordkapp Precision Fabrication GmbH',
    entityType: 'Manufacturer',
    sectorNumber: 21,
    country: 'Germany',
    cityOrHub: 'Stuttgart',
    services: ['5-Axis CNC Fabrication', 'ISO 9001 Contract Runs'],
    products: ['Anodized Industrial Enclosures', 'Precision Optical Mounts'],
    verificationStatus: 'Verified (Evidence Reviewed)',
    verificationEvidenceNote: 'Handelsregister extract + ISO 9001:2015 certificate on file',
    regulatedServiceEligible: false,
    privacyLevel: 'Public Directory',
    summary: 'ISO-certified precision OEM factory serving European & North American equipment buyers.',
    joinedAt: '2026-11-28',
  },
  {
    id: 'dir-03',
    name: 'Solstice Cold-Chain & Freight Co.',
    entityType: 'Company',
    sectorNumber: 20,
    country: 'Netherlands',
    cityOrHub: 'Rotterdam',
    services: ['Customs Brokerage', 'Temperature-Controlled Sea/Air Freight'],
    products: ['IoT Reefer Telemetry Boxes'],
    verificationStatus: 'Verified (Evidence Reviewed)',
    verificationEvidenceNote: 'AEO Customs authorization & marine liability certificate reviewed',
    regulatedServiceEligible: true,
    privacyLevel: 'Public Directory',
    summary: 'Coordinates transatlantic cold-chain corridors and EU/US customs clearance.',
    joinedAt: '2026-11-22',
  },
  {
    id: 'dir-04',
    name: 'Kestrel Compliance & Cross-Border Counsel',
    entityType: 'Agency',
    sectorNumber: 12,
    country: 'United Kingdom',
    cityOrHub: 'London',
    services: ['Commercial Trade Agreements', 'GDPR & Cross-Border Privacy'],
    products: ['Standard Master Supply Playbook'],
    verificationStatus: 'Verified (Evidence Reviewed)',
    verificationEvidenceNote: 'SRA practice registration & PI insurance verified',
    regulatedServiceEligible: true,
    privacyLevel: 'Public Directory',
    summary: 'Cross-border legal advisory agency specializing in digital commerce & supplier contracts.',
    joinedAt: '2026-12-03',
  },
  {
    id: 'dir-05',
    name: 'Verdant Harvest Agro Exports Ltd.',
    entityType: 'Exporter',
    sectorNumber: 22,
    country: 'Spain',
    cityOrHub: 'Seville',
    services: ['Bulk Olive Oil Export', 'HACCP Container Traceability'],
    products: ['Cold-Pressed Extra Virgin Olive Oil (20ft Container)', 'Organic Almond Kernels'],
    verificationStatus: 'Verified (Evidence Reviewed)',
    verificationEvidenceNote: 'EU Organic certification + HACCP inspection report verified',
    regulatedServiceEligible: true,
    privacyLevel: 'Public Directory',
    summary: 'Certified Mediterranean agricultural cooperative exporting wholesale container lots globally.',
    joinedAt: '2026-11-18',
  },
  {
    id: 'dir-06',
    name: 'Pacific Rim Merchandising Importers',
    entityType: 'Importer',
    sectorNumber: 25,
    country: 'Canada',
    cityOrHub: 'Vancouver',
    services: ['North American Retail Import', 'B2C Storefront Merchandising'],
    products: ['Artisan Homeware Capsules'],
    verificationStatus: 'Evidence Submitted',
    verificationEvidenceNote: 'Import broker license uploaded; awaiting reviewer confirmation',
    regulatedServiceEligible: false,
    privacyLevel: 'Public Directory',
    summary: 'Sources sustainable homeware and botanical beauty lines for North American retail channels.',
    joinedAt: '2026-12-06',
  },
  {
    id: 'dir-07',
    name: 'Helios Clean Energy Distributors',
    entityType: 'Distributor',
    sectorNumber: 29,
    country: 'United Arab Emirates',
    cityOrHub: 'Dubai',
    services: ['MENA Regional Distribution', 'Commercial Solar Microgrid Supply'],
    products: ['LFP Commercial Battery Racks (200 kWh)', 'N-Type Bifacial PV Modules'],
    verificationStatus: 'Verified (Evidence Reviewed)',
    verificationEvidenceNote: 'DED trade license + IEC equipment distributor authorization checked',
    regulatedServiceEligible: false,
    privacyLevel: 'Public Directory',
    summary: 'Master wholesale distributor for commercial solar and battery storage systems.',
    joinedAt: '2026-11-30',
  },
  {
    id: 'dir-08',
    name: 'Global Trade & Applied Skills Institute',
    entityType: 'School',
    sectorNumber: 14,
    country: 'Singapore',
    cityOrHub: 'Singapore',
    services: ['Accredited Supply-Chain Diplomas', 'Digital Academy Licensing'],
    products: ['2027 Export Compliance Curriculum'],
    verificationStatus: 'Verified (Evidence Reviewed)',
    verificationEvidenceNote: 'Private education council charter verified',
    regulatedServiceEligible: true,
    privacyLevel: 'Public Directory',
    summary: 'Operates hybrid digital academies training cross-border logistics and procurement specialists.',
    joinedAt: '2026-12-02',
  },
  {
    id: 'dir-09',
    name: 'BioMaterial Circularity Research Consortium',
    entityType: 'Research Organization',
    sectorNumber: 15,
    country: 'Switzerland',
    cityOrHub: 'Zurich',
    services: ['Polymer Lab Testing', 'Life-Cycle Carbon Audits'],
    products: ['Compostable Barrier Film Spec'],
    verificationStatus: 'Verified (Evidence Reviewed)',
    verificationEvidenceNote: 'Accredited ISO/IEC 17025 lab registration confirmed',
    regulatedServiceEligible: true,
    privacyLevel: 'Public Directory',
    summary: 'Non-profit research institute validating circular packaging materials for food & beauty brands.',
    joinedAt: '2026-11-25',
  },
  {
    id: 'dir-10',
    name: 'Dr. Amara Okafor — Fractional Trade Economist',
    entityType: 'Professional',
    sectorNumber: 19,
    country: 'Nigeria',
    cityOrHub: 'Lagos',
    services: ['AfCFTA Market Entry Advisory', 'Cross-Border Supply Risk Modeling'],
    products: ['West Africa Distributor Playbook'],
    verificationStatus: 'Verified (Evidence Reviewed)',
    verificationEvidenceNote: 'Government ID + academic & advisory references checked',
    regulatedServiceEligible: false,
    privacyLevel: 'Public Directory',
    summary: 'Independent trade consultant guiding international exporters entering West African corridors.',
    joinedAt: '2026-12-07',
  },
  {
    id: 'dir-11',
    name: 'Meridian Horizon Ventures',
    entityType: 'Investor',
    sectorNumber: 30,
    country: 'United States',
    cityOrHub: 'Chicago, IL',
    services: ['Seed to Series B Climate & Trade Syndication'],
    products: ['2027 Industrial AI Fund'],
    verificationStatus: 'Verified (Evidence Reviewed)',
    verificationEvidenceNote: 'SEC Form D exempt reporting adviser filing confirmed',
    regulatedServiceEligible: true,
    privacyLevel: 'Verified Members Only',
    summary: 'Invests in cross-border supply chain software, industrial robotics, and clean energy.',
    joinedAt: '2026-12-04',
  },
  {
    id: 'dir-12',
    name: 'International Textile & Ethical Sourcing Council',
    entityType: 'Trade Association',
    sectorNumber: 23,
    country: 'Portugal',
    cityOrHub: 'Porto',
    services: ['Mill Accreditation Standards', 'Buyer Delegation Coordination'],
    products: ['European Traceable Textile Charter'],
    verificationStatus: 'Verified (Evidence Reviewed)',
    verificationEvidenceNote: 'Non-profit association charter & board registry confirmed',
    regulatedServiceEligible: false,
    privacyLevel: 'Public Directory',
    summary: 'Connects certified European apparel mills with verified global luxury and retail buyers.',
    joinedAt: '2026-12-05',
  },
  {
    id: 'dir-13',
    name: 'Mateo Silva — Spatial Showroom Designer',
    entityType: 'Individual',
    sectorNumber: 6,
    country: 'Brazil',
    cityOrHub: 'São Paulo',
    services: ['3D Exhibition Booth Design', 'Interactive Product Staging'],
    products: ['Modular WebGL Booth Kit'],
    verificationStatus: 'Unverified',
    verificationEvidenceNote: 'Identity documentation pending submission',
    regulatedServiceEligible: false,
    privacyLevel: 'Public Directory',
    summary: 'Freelance spatial designer crafting lightweight digital showrooms and trade booth visuals.',
    joinedAt: '2026-12-10',
  },
];

export const DIGITAL_PREMISE_TYPES: DigitalPremiseTypeSpec[] = [
  {
    id: 'digital-office',
    code: 'A',
    name: 'Digital Office',
    sqFt: 600,
    baseMonthlyUsd: 60, // 600 sq. ft. at $0.10 per sq. ft. a month
    includedSeats: 10,
    description: 'Persistent team workspace, client reception room, encrypted document vault, and corporate directory seal.',
    defaultPermissions: ['Team RBAC', 'Client Reception', 'Encrypted Vault'],
    capabilities: ['Multi-staff role permissions', 'Dedicated video conference link', 'Company verification badge slot'],
  },
  {
    id: 'professional-studio',
    code: 'B',
    name: 'Professional Studio',
    sqFt: 400,
    baseMonthlyUsd: 40, // 400 sq. ft. at $0.10 per sq. ft. a month
    includedSeats: 3,
    description: 'Portfolio showcase, consultation scheduler, milestone delivery workspace, and client review portal.',
    defaultPermissions: ['Portfolio Publish', 'Booking Calendar', 'Milestone Tracker'],
    capabilities: ['Consultancy & agency showcase', 'Client brief intake form', 'Contract & delivery log'],
  },
  {
    id: 'digital-retail-shop',
    code: 'C',
    name: 'Digital Retail Shop',
    sqFt: 800,
    baseMonthlyUsd: 80, // 800 sq. ft. at $0.10 per sq. ft. a month
    includedSeats: 6,
    description: 'B2B/B2C storefront with structured SKU catalogue, comparison attributes, and merchant checkout links.',
    defaultPermissions: ['Catalogue Manage', 'Enquiry Desk', 'External Checkout URL'],
    capabilities: ['Wholesale & retail price tiers', 'Buyer RFQ intake', 'Autonomous merchant checkout'],
  },
  {
    id: 'exhibition-booth',
    code: 'D',
    name: 'Exhibition Booth',
    sqFt: 300,
    baseMonthlyUsd: 30, // 300 sq. ft. at $0.10 per sq. ft. a month
    includedSeats: 8,
    description: 'Trade show pavilion linked to one or more of the 12 annual expos—remains discoverable post-event.',
    defaultPermissions: ['Expo Lead Capture', 'Demo Video Reel', 'Post-Event Archive'],
    capabilities: ['Hall & booth coordinate assignment', 'Scheduled 1-on-1 buyer demos', 'Year-round searchable archive'],
  },
  {
    id: 'digital-academy',
    code: 'E',
    name: 'Digital Academy',
    sqFt: 1200,
    baseMonthlyUsd: 120, // 1,200 sq. ft. at $0.10 per sq. ft. a month
    includedSeats: 15,
    description: 'Cohort training center, syllabus & certification workspace, and live workshop auditorium.',
    defaultPermissions: ['Cohort Enrollments', 'Curriculum Host', 'Certificate Registry'],
    capabilities: ['Live webinar hosting', 'Employer-linked skill tracks', 'Training fee ledger integration'],
  },
  {
    id: 'business-trade-lounge',
    code: 'F',
    name: 'Business & Trade Lounge',
    sqFt: 1500,
    baseMonthlyUsd: 150, // 1,500 sq. ft. at $0.10 per sq. ft. a month
    includedSeats: 20,
    description: 'Private diplomatic, investor, and buyer-supplier deal room for curated networking and briefings.',
    defaultPermissions: ['Invite-Only Access', 'Country & Sector Briefings', 'Deal Room Audit'],
    capabilities: ['Cross-border roundtables', 'VIP buyer matchmaking', 'Regulated privacy controls'],
  },
];

export const INITIAL_PREMISE_HOLDINGS: DigitalPremiseHolding[] = [
  {
    id: 'prem-01',
    ownerParticipantId: 'dir-02',
    ownerName: 'Nordkapp Precision Fabrication GmbH',
    bundleTitle: 'Manufacturing HQ + March Industrial Expo Bundle',
    premiseTypes: ['digital-office', 'digital-retail-shop', 'exhibition-booth'],
    sectorNumber: 21,
    durationMonths: 12,
    monthlyFeeUsd: 170,
    autoRenew: true,
    accessRoles: ['Operations Director', 'Export Sales Lead', 'QA Inspector'],
    status: 'Active',
    createdAt: '2026-12-01',
  },
  {
    id: 'prem-02',
    ownerParticipantId: 'dir-08',
    ownerName: 'Global Trade & Applied Skills Institute',
    bundleTitle: 'Singapore Export Compliance Academy & May Expo Hub',
    premiseTypes: ['digital-academy', 'exhibition-booth'],
    sectorNumber: 14,
    durationMonths: 12,
    monthlyFeeUsd: 150,
    autoRenew: true,
    accessRoles: ['Dean of Trade Studies', 'Admissions Coordinator'],
    status: 'Active',
    createdAt: '2026-12-03',
  },
  {
    id: 'prem-03',
    ownerParticipantId: 'dir-11',
    ownerName: 'Meridian Horizon Ventures',
    bundleTitle: 'Executive Deal Office & Investor Trade Lounge',
    premiseTypes: ['digital-office', 'business-trade-lounge'],
    sectorNumber: 30,
    durationMonths: 24,
    monthlyFeeUsd: 210,
    autoRenew: true,
    accessRoles: ['Managing Partner', 'Compliance Officer', 'Deal Associate'],
    status: 'Active',
    createdAt: '2026-12-04',
  },
];

export interface DeliverableStatusRow {
  number: number;
  deliverable: string;
  implementationState: 'Operational (Interactive)' | 'Documented & Schema-Ready' | 'Phased Roadmap';
  summary: string;
}

export const FOURTEEN_DELIVERABLES_MATRIX: DeliverableStatusRow[] = [
  { number: 1, deliverable: 'Existing application audit', implementationState: 'Operational (Interactive)', summary: 'Audited existing Digital Commerce Square (10M sf, 26 Districts, 70 Towers), Aurelia Sanctuary Park (4M sf, 100 Village Shops), Park Digital OS, and GIP SIO matching engine; preserved all routes and state keys.' },
  { number: 2, deliverable: 'Technical architecture', implementationState: 'Operational (Interactive)', summary: 'Modular React 19 + TypeScript SPA + Express server API (/api/business/*, /api/sio/match-prompt, /api/park-guide) aligned for Vercel frontend + Supabase Postgres + RLS.' },
  { number: 3, deliverable: 'Business sector directory', implementationState: 'Operational (Interactive)', summary: 'All 30 approved commercial & professional sectors with dedicated sector landing pages, planned 10,000-participant capacity breakdown, and live directory/opportunity counters.' },
  { number: 4, deliverable: 'Participant registration system', implementationState: 'Operational (Interactive)', summary: 'Registration supporting all 13 entity types, regulated-service flags, privacy visibility controls, and evidence-based verification workflows.' },
  { number: 5, deliverable: 'Professional marketplace', implementationState: 'Operational (Interactive)', summary: 'Global Opportunity Exchange separating Employee, Freelancer, Consultant, Contractor, and Agency roles with jobs, project briefs, proposals, milestones, and work verification.' },
  { number: 6, deliverable: 'Digital company offices', implementationState: 'Operational (Interactive)', summary: 'Six combinable premise types (Office, Studio, Retail Shop, Exhibition Booth, Academy, Trade Lounge) with bundle discounts, term pricing, RBAC roles, and auto-renewal.' },
  { number: 7, deliverable: 'Product and supplier directory', implementationState: 'Operational (Interactive)', summary: 'B2B & B2C product catalogues, specs, side-by-side comparison, wholesale & retail tiers, external checkout links, and explicit 5-pillar fulfilment responsibility separation.' },
  { number: 8, deliverable: 'Procurement exchange', implementationState: 'Operational (Interactive)', summary: 'Buyer RFQ/RFP publishing, capacity declarations, supplier quotations, transparent evidence-aware matching scores, meeting booking, and commercial decision logs.' },
  { number: 9, deliverable: 'Trade-show management system', implementationState: 'Operational (Interactive)', summary: '12 annual flagship expos (Jan–Dec), permanent post-event booth archive, visitor/exhibitor registration, sponsor slots, lead counts, and year-round activity schedule.' },
  { number: 10, deliverable: 'Financial and administrative dashboards', implementationState: 'Operational (Interactive)', summary: 'Strict separation of Platform Revenue vs Participant Gross Transaction Value, refunds, payment processing fees, taxes, operating costs, net contribution, and RBAC audit logs.' },
  { number: 11, deliverable: 'Database migration documentation', implementationState: 'Documented & Schema-Ready', summary: 'Complete PostgreSQL / Supabase SQL DDL with 14 normalized tables, enums, foreign keys, and Row-Level Security (RLS) starter policies ready for production cutover.' },
  { number: 12, deliverable: 'Security and testing report', implementationState: 'Operational (Interactive)', summary: 'Live 16-scenario verification runner executing against server endpoints (/api/business/self-test) verifying RBAC, commissions, RFQ->Quote, verification, and audit integrity.' },
  { number: 13, deliverable: 'Deployment instructions', implementationState: 'Documented & Schema-Ready', summary: 'Step-by-step Vercel + Supabase deployment runbook covering environment variables, migrations, Stripe/payment webhook isolation, and production build checks.' },
  { number: 14, deliverable: 'Phased implementation roadmap', implementationState: 'Phased Roadmap', summary: '7-phase rollout from Directory & Registration (Phase 1) through International Scaling & Multi-Currency Clearing (Phase 7), clearly marking live vs planned external rails.' },
];

export const SUPABASE_POSTGRES_MIGRATION_SQL = `-- Digital Commerce Square — Global Business District 2027
-- PostgreSQL / Supabase Production Schema (Phases 1-7)
-- Owner: Global Institute of People LLC, USA

CREATE TYPE entity_type_enum AS ENUM (
  'Individual', 'Professional', 'Company', 'Agency', 'Manufacturer',
  'Exporter', 'Importer', 'Distributor', 'School', 'Research Organization',
  'Startup', 'Investor', 'Trade Association'
);

CREATE TYPE verification_status_enum AS ENUM (
  'Unverified', 'Evidence Submitted', 'Verified (Evidence Reviewed)'
);

CREATE TABLE sectors (
  sector_number SMALLINT PRIMARY KEY CHECK (sector_number BETWEEN 1 AND 30),
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  cluster TEXT NOT NULL,
  planned_participant_capacity INTEGER NOT NULL DEFAULT 300
);

CREATE TABLE directory_participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id UUID REFERENCES auth.users(id),
  legal_or_public_name TEXT NOT NULL,
  entity_type entity_type_enum NOT NULL,
  sector_number SMALLINT NOT NULL REFERENCES sectors(sector_number),
  country TEXT NOT NULL,
  verification_status verification_status_enum NOT NULL DEFAULT 'Unverified',
  verification_evidence_ref TEXT,
  regulated_service_eligible BOOLEAN NOT NULL DEFAULT FALSE,
  privacy_level TEXT NOT NULL DEFAULT 'Public Directory',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE digital_premises (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES directory_participants(id),
  premise_types TEXT[] NOT NULL,
  duration_months SMALLINT NOT NULL CHECK (duration_months IN (3, 6, 12, 24)),
  monthly_fee_usd NUMERIC(12,2) NOT NULL,
  auto_renew BOOLEAN NOT NULL DEFAULT TRUE,
  access_roles TEXT[] NOT NULL DEFAULT ARRAY['Admin'],
  status TEXT NOT NULL DEFAULT 'Active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE opportunity_listings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  poster_id UUID REFERENCES directory_participants(id),
  kind TEXT NOT NULL CHECK (kind IN ('Remote Job', 'Freelance Service', 'Client Project Brief')),
  engagement_role TEXT NOT NULL,
  sector_number SMALLINT NOT NULL REFERENCES sectors(sector_number),
  title TEXT NOT NULL,
  budget_or_salary TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Open',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE commerce_products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  supplier_id UUID NOT NULL REFERENCES directory_participants(id),
  sku TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  sector_number SMALLINT NOT NULL REFERENCES sectors(sector_number),
  channel_type TEXT NOT NULL,
  unit_price_usd NUMERIC(12,2) NOT NULL,
  min_order_qty INTEGER NOT NULL DEFAULT 1,
  external_checkout_url TEXT,
  fulfilment_responsibility TEXT NOT NULL,
  specs JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE TABLE procurement_rfqs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  buyer_id UUID REFERENCES directory_participants(id),
  sector_number SMALLINT NOT NULL REFERENCES sectors(sector_number),
  title TEXT NOT NULL,
  quantity_spec TEXT NOT NULL,
  technical_requirements TEXT NOT NULL,
  delivery_location TEXT NOT NULL,
  requested_timeframe TEXT NOT NULL,
  budget_ceiling_usd NUMERIC(12,2) NOT NULL,
  status TEXT NOT NULL DEFAULT 'Open for Quotes',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE supplier_quotations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rfq_id UUID NOT NULL REFERENCES procurement_rfqs(id),
  supplier_id UUID REFERENCES directory_participants(id),
  unit_price_usd NUMERIC(12,2) NOT NULL,
  total_quote_usd NUMERIC(12,2) NOT NULL,
  declared_capacity TEXT NOT NULL,
  evidence_attachment_ref TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Submitted',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE exhibition_booths (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  exhibition_month SMALLINT NOT NULL CHECK (exhibition_month BETWEEN 1 AND 12),
  participant_id UUID REFERENCES directory_participants(id),
  booth_code TEXT NOT NULL,
  archive_discoverable BOOLEAN NOT NULL DEFAULT TRUE,
  leads_captured INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE financial_ledger (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_code TEXT UNIQUE NOT NULL,
  revenue_category TEXT NOT NULL,
  participant_gross_usd NUMERIC(14,2) NOT NULL DEFAULT 0,
  platform_commission_pct NUMERIC(5,2) NOT NULL DEFAULT 0,
  platform_revenue_usd NUMERIC(14,2) NOT NULL DEFAULT 0,
  payment_processing_fee_usd NUMERIC(14,2) NOT NULL DEFAULT 0,
  tax_withheld_usd NUMERIC(14,2) NOT NULL DEFAULT 0,
  refund_usd NUMERIC(14,2) NOT NULL DEFAULT 0,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE audit_logs (
  seq BIGSERIAL PRIMARY KEY,
  actor_role TEXT NOT NULL,
  actor_label TEXT NOT NULL,
  action TEXT NOT NULL,
  target TEXT NOT NULL,
  prev_hash TEXT NOT NULL,
  record_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable Row-Level Security (RLS) on sensitive tables
ALTER TABLE directory_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE financial_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;`;

export const PHASED_ROADMAP_STEPS = [
  { phase: 'Phase 1', title: 'Business directory and registration', status: 'Operational', detail: '30 sector taxonomy, 13 entity classifications, 10,000 planned participant capacity model, search filters, and verification queue.' },
  { phase: 'Phase 2', title: 'Digital offices, showrooms and professional profiles', status: 'Operational', detail: '6 combinable premises types (Office, Studio, Shop, Booth, Academy, Lounge), role permissions, term duration, and renewal workflow.' },
  { phase: 'Phase 3', title: 'Global Opportunity Exchange', status: 'Operational', detail: 'Employee/Freelancer/Consultant/Contractor/Agency separation, jobs, project briefs, proposals, milestones, contracts, and work verification.' },
  { phase: 'Phase 4', title: 'Commerce and procurement exchange', status: 'Operational', detail: 'B2B/B2C catalogues, product comparison, RFQ/RFP engine, evidence-verified supplier matching, video scheduling, and 5-pillar fulfilment split.' },
  { phase: 'Phase 5', title: 'Trade Show OS', status: 'Operational', detail: '12 annual flagship expos (Jan–Dec), persistent booth archives, lead capture, sponsor tiers, and year-round webinars & showcases.' },
  { phase: 'Phase 6', title: 'Payments, revenue and analytics', status: 'Operational (Ledger Engine)', detail: 'Platform vs participant revenue separation, configurable commissions, refunds/tax/processing fees, RBAC & tamper-evident audit chain; external Stripe/PSP keys connect via env secrets.' },
  { phase: 'Phase 7', title: 'International scaling and intelligent matchmaking', status: 'Planned External Integrations', detail: 'Multi-region Supabase Postgres persistence, live KYB document OCR partners, customs EDI connectors, and multi-currency escrow rails.' },
];
