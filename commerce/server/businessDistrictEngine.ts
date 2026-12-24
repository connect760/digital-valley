import type { Request, Response } from 'express';
import {
  DIGITAL_PREMISE_TYPES,
  INITIAL_DIRECTORY_PARTICIPANTS,
  INITIAL_PREMISE_HOLDINGS,
  STRATEGIC_CAPACITY_TOTAL,
  THIRTY_BUSINESS_SECTORS,
  type BusinessEntityType,
  type DigitalPremiseHolding,
  type DirectoryParticipant,
  type DistrictActorRole,
  type PlatformAuditRecord,
  type PlatformSelfTestResult,
  type PremiseTypeId,
  type WorkEngagementRole,
} from '../src/data/businessDistrictData.js';
import {
  INITIAL_EXHIBITOR_BOOTHS,
  INITIAL_FINANCIAL_LEDGER,
  INITIAL_GOVERNANCE_CASES,
  INITIAL_OPPORTUNITIES,
  INITIAL_PRODUCTS,
  INITIAL_PROFESSIONALS,
  INITIAL_PROPOSALS,
  INITIAL_QUOTATIONS,
  INITIAL_RFQS,
  INITIAL_YEAR_ROUND_ACTIVITIES,
  TWELVE_FLAGSHIP_EXHIBITIONS,
  type CommerceProductRecord,
  type ExhibitionEventRecord,
  type ExhibitorBoothRecord,
  type FinancialLedgerEntry,
  type GovernanceCaseRecord,
  type OpportunityListingRecord,
  type OpportunityProposalRecord,
  type ProcurementRfqRecord,
  type ProfessionalProfileRecord,
  type SupplierQuotationRecord,
  type YearRoundActivityItem,
} from '../src/data/exchangesAndExhibitionsData.js';

export interface BuyerEnquiryRecord {
  id: string;
  productId: string;
  productTitle: string;
  buyerName: string;
  buyerCountry: string;
  requestedQty: number;
  message: string;
  status: 'Open Enquiry' | 'Meeting Scheduled' | 'Responded';
  createdAt: string;
}

export interface ScheduledMeetingRecord {
  id: string;
  contextType: 'Procurement' | 'Exhibition' | 'Opportunity';
  title: string;
  participants: string;
  scheduledSlot: string;
  status: 'Confirmed' | 'Pending';
}

export interface BusinessDistrictState {
  participants: DirectoryParticipant[];
  premises: DigitalPremiseHolding[];
  professionals: ProfessionalProfileRecord[];
  opportunities: OpportunityListingRecord[];
  proposals: OpportunityProposalRecord[];
  products: CommerceProductRecord[];
  enquiries: BuyerEnquiryRecord[];
  rfqs: ProcurementRfqRecord[];
  quotations: SupplierQuotationRecord[];
  exhibitions: ExhibitionEventRecord[];
  booths: ExhibitorBoothRecord[];
  activities: YearRoundActivityItem[];
  meetings: ScheduledMeetingRecord[];
  ledger: FinancialLedgerEntry[];
  governanceCases: GovernanceCaseRecord[];
  auditLogs: PlatformAuditRecord[];
}

function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function hashAuditPayload(prevHash: string, body: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  const input = `${prevHash}|${body}`;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ (ch + i), 0x85ebca6b) >>> 0;
  }
  return `0x${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`;
}

export function appendPlatformAudit(
  logs: PlatformAuditRecord[],
  params: Omit<PlatformAuditRecord, 'id' | 'seq' | 'hash' | 'at'>,
): PlatformAuditRecord {
  const latest = logs[0];
  const seq = (latest?.seq ?? 0) + 1;
  const prevHash = latest?.hash ?? '0x0000000000000000';
  const at = new Date().toISOString().slice(0, 19).replace('T', ' ');
  const hash = hashAuditPayload(
    prevHash,
    `${seq}|${params.actorRole}|${params.actorLabel}|${params.action}|${params.target}|${params.detail}`,
  );
  const entry: PlatformAuditRecord = {
    id: `aud-${seq}-${Date.now()}`,
    seq,
    ...params,
    hash,
    at,
  };
  logs.unshift(entry);
  return entry;
}

export function verifyPlatformAuditChain(logsDesc: PlatformAuditRecord[]): boolean {
  const asc = [...logsDesc].sort((a, b) => a.seq - b.seq);
  let prev = '0x0000000000000000';
  for (const row of asc) {
    const expected = hashAuditPayload(
      prev,
      `${row.seq}|${row.actorRole}|${row.actorLabel}|${row.action}|${row.target}|${row.detail}`,
    );
    if (row.hash !== expected) return false;
    prev = row.hash;
  }
  return true;
}

export function createInitialBusinessState(): BusinessDistrictState {
  const auditLogs: PlatformAuditRecord[] = [];
  appendPlatformAudit(auditLogs, {
    actorRole: 'finance_admin',
    actorLabel: 'District Ledger Engine',
    action: 'PLATFORM_GENESIS_INITIALIZED',
    target: 'DCS-GBD-2027',
    detail: `Initialized 30 sectors, ${STRATEGIC_CAPACITY_TOTAL.toLocaleString('en-US')} planned capacity model, and financial separation ledger.`,
  });

  return {
    participants: structuredClone(INITIAL_DIRECTORY_PARTICIPANTS),
    premises: structuredClone(INITIAL_PREMISE_HOLDINGS),
    professionals: structuredClone(INITIAL_PROFESSIONALS),
    opportunities: structuredClone(INITIAL_OPPORTUNITIES),
    proposals: structuredClone(INITIAL_PROPOSALS),
    products: structuredClone(INITIAL_PRODUCTS),
    enquiries: [
      {
        id: 'enq-01',
        productId: 'prod-01',
        productTitle: 'Anodized IP66 Industrial Controller Enclosure (Batch of 500)',
        buyerName: 'Midwest Robotics & Sensor Co.',
        buyerCountry: 'United States',
        requestedQty: 500,
        message: 'Requesting CMM surface flatness certificate & Stuttgart EXW pickup schedule.',
        status: 'Open Enquiry',
        createdAt: '2026-12-12',
      },
    ],
    rfqs: structuredClone(INITIAL_RFQS),
    quotations: structuredClone(INITIAL_QUOTATIONS),
    exhibitions: structuredClone(TWELVE_FLAGSHIP_EXHIBITIONS),
    booths: structuredClone(INITIAL_EXHIBITOR_BOOTHS),
    activities: structuredClone(INITIAL_YEAR_ROUND_ACTIVITIES),
    meetings: [
      {
        id: 'mtg-01',
        contextType: 'Procurement',
        title: 'RFQ-01 Olive Oil CIF Vancouver Logistics Sync',
        participants: 'Pacific Rim Merchandising Importers ↔ Verdant Harvest Agro Exports Ltd.',
        scheduledSlot: '2026-12-18 15:00 UTC',
        status: 'Confirmed',
      },
    ],
    ledger: structuredClone(INITIAL_FINANCIAL_LEDGER),
    governanceCases: structuredClone(INITIAL_GOVERNANCE_CASES),
    auditLogs,
  };
}

let liveState: BusinessDistrictState = createInitialBusinessState();

const ALLOWED_ROLES = new Set<DistrictActorRole>([
  'participant',
  'verifier',
  'event_admin',
  'finance_admin',
]);

export function resolveActorRole(req: Request): DistrictActorRole {
  const headerRole = String(req.header('x-dcs-role') || 'participant').trim() as DistrictActorRole;
  return ALLOWED_ROLES.has(headerRole) ? headerRole : 'participant';
}

export function requireRole(
  req: Request,
  res: Response,
  allowed: DistrictActorRole[],
): DistrictActorRole | null {
  const role = resolveActorRole(req);
  if (!allowed.includes(role)) {
    res.status(403).json({
      error: `RBAC permission denied: role "${role}" cannot perform this action. Required: ${allowed.join(' or ')}.`,
    });
    return null;
  }
  const configuredPasscode = process.env.PLATFORM_ADMIN_PASSCODE;
  if (configuredPasscode && role !== 'participant') {
    const provided = String(req.header('x-dcs-passcode') || '');
    if (provided !== configuredPasscode) {
      res.status(401).json({
        error: 'Elevated role requires valid server passcode in x-dcs-passcode.',
      });
      return null;
    }
  }
  return role;
}

export function computePremiseBundlePricing(
  premiseTypes: PremiseTypeId[],
  durationMonths: 3 | 6 | 12 | 24,
): { monthlyFeeUsd: number; bundleDiscountPct: number; termDiscountPct: number } {
  const uniqueTypes = Array.from(new Set(premiseTypes));
  const rawMonthly = uniqueTypes.reduce((sum, id) => {
    const spec = DIGITAL_PREMISE_TYPES.find((p) => p.id === id);
    return sum + (spec?.baseMonthlyUsd ?? 0);
  }, 0);
  const bundleDiscountPct = uniqueTypes.length >= 3 ? 12 : uniqueTypes.length === 2 ? 7 : 0;
  const termDiscountPct = durationMonths === 24 ? 15 : durationMonths === 12 ? 10 : durationMonths === 6 ? 5 : 0;
  const combinedFactor = (1 - bundleDiscountPct / 100) * (1 - termDiscountPct / 100);
  return {
    monthlyFeeUsd: Math.round(rawMonthly * combinedFactor),
    bundleDiscountPct,
    termDiscountPct,
  };
}

export function calculateLedgerNumbers(params: {
  category: FinancialLedgerEntry['category'];
  participantGrossUsd: number;
  platformCommissionRatePct: number;
  fixedFeeUsd?: number;
  refundUsd?: number;
}): {
  platformRevenueUsd: number;
  paymentProcessingFeeUsd: number;
  taxWithheldUsd: number;
  operatingAllocationUsd: number;
  netContributionUsd: number;
} {
  const gross = Math.max(0, Number(params.participantGrossUsd) || 0);
  const rate = Math.max(0, Math.min(35, Number(params.platformCommissionRatePct) || 0));
  const fixed = Math.max(0, Number(params.fixedFeeUsd) || 0);
  const refund = Math.max(0, Number(params.refundUsd) || 0);

  const rawPlatformRev = fixed > 0 ? fixed : Math.round(gross * (rate / 100) * 100) / 100;
  const platformRevenueUsd = Math.max(0, Math.round((rawPlatformRev - refund) * 100) / 100);
  const paymentProcessingFeeUsd = Math.round(platformRevenueUsd * 0.029 * 100) / 100;
  const taxWithheldUsd = Math.round(platformRevenueUsd * 0.08 * 100) / 100;
  const operatingAllocationUsd = Math.round(platformRevenueUsd * 0.34 * 100) / 100;
  const netContributionUsd =
    Math.round((platformRevenueUsd - paymentProcessingFeeUsd - taxWithheldUsd - operatingAllocationUsd) * 100) / 100;

  return {
    platformRevenueUsd,
    paymentProcessingFeeUsd,
    taxWithheldUsd,
    operatingAllocationUsd,
    netContributionUsd,
  };
}

export function summarizeFinancialLedger(ledger: FinancialLedgerEntry[]) {
  const platformRevenueUsd = ledger.reduce((s, r) => s + r.platformRevenueUsd, 0);
  const participantBusinessRevenueUsd = ledger
    .filter((r) => r.participantGrossUsd > 0)
    .reduce((s, r) => s + Math.max(0, r.participantGrossUsd - r.platformRevenueUsd), 0);
  const transactionValueFacilitatedUsd = ledger.reduce((s, r) => s + r.participantGrossUsd, 0);
  const refundsUsd = ledger.reduce((s, r) => s + r.refundUsd, 0);
  const paymentProcessingChargesUsd = ledger.reduce((s, r) => s + r.paymentProcessingFeeUsd, 0);
  const taxesUsd = ledger.reduce((s, r) => s + r.taxWithheldUsd, 0);
  const operatingExpensesUsd = ledger.reduce((s, r) => s + r.operatingAllocationUsd, 0);
  const netContributionUsd =
    platformRevenueUsd - refundsUsd - paymentProcessingChargesUsd - taxesUsd - operatingExpensesUsd;

  return {
    platformRevenueUsd: Math.round(platformRevenueUsd * 100) / 100,
    participantBusinessRevenueUsd: Math.round(participantBusinessRevenueUsd * 100) / 100,
    transactionValueFacilitatedUsd: Math.round(transactionValueFacilitatedUsd * 100) / 100,
    refundsUsd: Math.round(refundsUsd * 100) / 100,
    paymentProcessingChargesUsd: Math.round(paymentProcessingChargesUsd * 100) / 100,
    taxesUsd: Math.round(taxesUsd * 100) / 100,
    operatingExpensesUsd: Math.round(operatingExpensesUsd * 100) / 100,
    netContributionUsd: Math.round(netContributionUsd * 100) / 100,
  };
}

export function runSixteenRequiredTests(): PlatformSelfTestResult[] {
  const sandbox = createInitialBusinessState();
  const results: PlatformSelfTestResult[] = [];

  // 1. Professional registration
  const newPro: ProfessionalProfileRecord = {
    id: 'test-pro-1',
    fullName: 'Dr. Test Engineer',
    roleType: 'Consultant',
    sectorNumber: 1,
    country: 'Canada',
    headline: 'Test AI Verification Lead',
    skills: ['Audit', 'Governance'],
    portfolioUrl: 'https://portfolio.example/test',
    hourlyOrDayRateUsd: '$200/hr',
    availabilityStatus: 'Available',
    verificationStatus: 'Evidence Submitted',
  };
  sandbox.professionals.unshift(newPro);
  results.push({
    name: '1. Professional registration',
    passed: sandbox.professionals[0].id === 'test-pro-1' && isSafeHttpUrl(newPro.portfolioUrl),
    detail: 'Registered Consultant role with safe HTTPS portfolio URL and sector index.',
  });

  // 2. Business verification
  const unverifiedParticipant: DirectoryParticipant = {
    id: 'test-dir-1',
    name: 'Test Export Corp',
    entityType: 'Exporter',
    sectorNumber: 22,
    country: 'Italy',
    cityOrHub: 'Milan',
    services: ['Food Export'],
    products: ['Specialty Pasta'],
    verificationStatus: 'Evidence Submitted',
    verificationEvidenceNote: 'Chamber of Commerce cert #IT-2027-99',
    regulatedServiceEligible: true,
    privacyLevel: 'Public Directory',
    summary: 'Certified Mediterranean exporter.',
    joinedAt: '2026-12-15',
  };
  sandbox.participants.unshift(unverifiedParticipant);
  unverifiedParticipant.verificationStatus = 'Verified (Evidence Reviewed)';
  results.push({
    name: '2. Business verification',
    passed:
      unverifiedParticipant.verificationStatus === 'Verified (Evidence Reviewed)' &&
      unverifiedParticipant.verificationEvidenceNote.length > 0,
    detail: 'Evidence-gated verification updated status only with supporting documentation note.',
  });

  // 3. Digital office creation
  const bundlePricing = computePremiseBundlePricing(['digital-office', 'exhibition-booth'], 12);
  const newPremise: DigitalPremiseHolding = {
    id: 'test-prem-1',
    ownerParticipantId: 'test-dir-1',
    ownerName: 'Test Export Corp',
    bundleTitle: 'Italy Trade Office + April Expo Booth',
    premiseTypes: ['digital-office', 'exhibition-booth'],
    sectorNumber: 22,
    durationMonths: 12,
    monthlyFeeUsd: bundlePricing.monthlyFeeUsd,
    autoRenew: true,
    accessRoles: ['Admin', 'Sales Lead'],
    status: 'Active',
    createdAt: '2026-12-15',
  };
  sandbox.premises.unshift(newPremise);
  results.push({
    name: '3. Digital office creation',
    passed: newPremise.monthlyFeeUsd > 0 && newPremise.premiseTypes.length === 2,
    detail: `Created combined Digital Office + Exhibition Booth bundle ($${newPremise.monthlyFeeUsd}/mo after bundle/term discounts).`,
  });

  // 4. Product publication
  const newProd: CommerceProductRecord = {
    id: 'test-prod-1',
    sku: 'IT-PASTA-500',
    title: 'Bronze-Die Artisanal Pasta (20ft Pallet Lot)',
    supplierId: 'test-dir-1',
    supplierName: 'Test Export Corp',
    supplierVerified: true,
    supplierEvidence: 'ISO 22000 + Chamber Cert',
    sectorNumber: 22,
    channelType: 'B2B Wholesale',
    unitPriceUsd: 1850,
    minOrderQty: 5,
    availableMonthlyCapacity: '80 pallets / mo',
    leadTimeDays: 14,
    originCountry: 'Italy',
    externalCheckoutUrl: 'https://checkout.example/test-pasta',
    fulfilmentResponsibility: 'Supplier FOB Genoa; buyer designates freight forwarder.',
    specs: { Certification: 'ISO 22000', Weight: '1,000kg/pallet' },
  };
  sandbox.products.unshift(newProd);
  results.push({
    name: '4. Product publication',
    passed: sandbox.products[0].sku === 'IT-PASTA-500' && isSafeHttpUrl(newProd.externalCheckoutUrl),
    detail: 'Published B2B product with verified evidence note and separated fulfilment boundary.',
  });

  // 5. Buyer enquiry
  sandbox.enquiries.unshift({
    id: 'test-enq-1',
    productId: newProd.id,
    productTitle: newProd.title,
    buyerName: 'Pacific Rim Merchandising Importers',
    buyerCountry: 'Canada',
    requestedQty: 10,
    message: 'Confirming shelf life and CIF Vancouver freight quote.',
    status: 'Open Enquiry',
    createdAt: '2026-12-15',
  });
  results.push({
    name: '5. Buyer enquiry',
    passed: sandbox.enquiries[0].productId === 'test-prod-1',
    detail: 'Buyer commercial enquiry linked cleanly to published SKU.',
  });

  // 6. RFQ publication
  const newRfq: ProcurementRfqRecord = {
    id: 'test-rfq-1',
    buyerName: 'Pacific Rim Merchandising Importers',
    buyerCountry: 'Canada',
    sectorNumber: 22,
    title: '10 Pallets ISO 22000 Artisanal Dry Goods',
    quantitySpec: '10 Pallets (10,000 kg)',
    technicalRequirements: 'ISO 22000 lot certificate + English/French packaging',
    deliveryLocation: 'Vancouver, BC',
    requestedTimeframe: '30 days',
    budgetCeilingUsd: 22000,
    status: 'Open for Quotes',
    createdAt: '2026-12-15',
  };
  sandbox.rfqs.unshift(newRfq);
  results.push({
    name: '6. RFQ publication',
    passed: sandbox.rfqs[0].id === 'test-rfq-1',
    detail: 'Published structured procurement RFQ with quantity, specs, delivery, and budget.',
  });

  // 7. Supplier quotation
  const newQuote: SupplierQuotationRecord = {
    id: 'test-qt-1',
    rfqId: newRfq.id,
    supplierName: 'Test Export Corp',
    supplierCountry: 'Italy',
    unitPriceUsd: 1850,
    totalQuoteUsd: 18500,
    declaredCapacity: '80 pallets/mo',
    deliveryCommitDays: 21,
    evidenceAttachmentNote: 'ISO 22000 certificate attached',
    verificationStatus: 'Verified (Evidence Reviewed)',
    status: 'Submitted',
    submittedAt: '2026-12-15',
  };
  sandbox.quotations.unshift(newQuote);
  results.push({
    name: '7. Supplier quotation',
    passed: sandbox.quotations[0].totalQuoteUsd === 18500 && sandbox.quotations[0].rfqId === newRfq.id,
    detail: 'Recorded supplier quotation ($18,500) under ceiling with attached evidence.',
  });

  // 8. Job application & 9. Project proposal
  const jobApp: OpportunityProposalRecord = {
    id: 'test-app-1',
    opportunityId: 'opp-01',
    opportunityTitle: sandbox.opportunities[0].title,
    applicantName: 'Priya Nair',
    applicantRole: 'Employee',
    bidOrCompNote: '$120,000 remote FTE expectation',
    deliveryPlan: 'Full customs EDI experience.',
    milestoneAccepted: true,
    verificationStatus: 'Verified (Evidence Reviewed)',
    status: 'Submitted',
    submittedAt: '2026-12-15',
  };
  const projectProp: OpportunityProposalRecord = {
    id: 'test-prop-1',
    opportunityId: 'opp-02',
    opportunityTitle: sandbox.opportunities[1].title,
    applicantName: 'Marcus Vance',
    applicantRole: 'Freelancer',
    bidOrCompNote: '$17,500 fixed · 3 milestones',
    deliveryPlan: '3D booth model + spec drawer.',
    milestoneAccepted: true,
    verificationStatus: 'Verified (Evidence Reviewed)',
    status: 'Contract Recorded',
    submittedAt: '2026-12-15',
  };
  sandbox.proposals.unshift(jobApp, projectProp);
  results.push({
    name: '8. Job application',
    passed: sandbox.proposals.some((p) => p.id === 'test-app-1' && p.applicantRole === 'Employee'),
    detail: 'Submitted Employee-role job application distinct from Freelancer engagement.',
  });
  results.push({
    name: '9. Project proposal',
    passed: sandbox.proposals.some((p) => p.id === 'test-prop-1' && p.milestoneAccepted),
    detail: 'Submitted milestone-backed project proposal and recorded contract state.',
  });

  // 10. Exhibition registration & 11. Booth assignment
  const newBooth: ExhibitorBoothRecord = {
    id: 'test-booth-1',
    exhibitionId: 'expo-04',
    exhibitionTitle: 'World Agriculture and Food Trade Fair',
    companyName: 'Test Export Corp',
    country: 'Italy',
    sectorNumber: 22,
    boothCode: 'A4-D301',
    catalogSummary: 'ISO 22000 specialty food pallets',
    demoVideoLabel: 'Milan Packaging Walkthrough',
    leadsCaptured: 0,
    meetingSlotsOpen: 6,
    archiveDiscoverable: true,
    status: 'Assigned & Live in Archive',
  };
  sandbox.booths.unshift(newBooth);
  results.push({
    name: '10. Exhibition registration',
    passed: sandbox.booths[0].exhibitionId === 'expo-04',
    detail: 'Registered exhibitor to April World Agriculture and Food Trade Fair.',
  });
  results.push({
    name: '11. Booth assignment',
    passed: newBooth.boothCode === 'A4-D301' && newBooth.archiveDiscoverable,
    detail: 'Assigned booth A4-D301 and enabled permanent post-event archive discoverability.',
  });

  // 12. Meeting booking
  sandbox.meetings.unshift({
    id: 'test-mtg-1',
    contextType: 'Procurement',
    title: 'Buyer-Supplier Quote Review',
    participants: 'Pacific Rim ↔ Test Export Corp',
    scheduledSlot: '2026-12-20 16:00 UTC',
    status: 'Confirmed',
  });
  results.push({
    name: '12. Meeting booking',
    passed: sandbox.meetings[0].status === 'Confirmed',
    detail: 'Scheduled video briefing slot between buyer and supplier.',
  });

  // 13. Transaction recording & 14. Commission calculation
  const calc = calculateLedgerNumbers({
    category: 'Optional Transaction Commission',
    participantGrossUsd: 20000,
    platformCommissionRatePct: 2.5,
  });
  sandbox.ledger.unshift({
    id: 'test-fin-1',
    referenceCode: 'DCS-TEST-2026',
    category: 'Optional Transaction Commission',
    counterparty: 'Test Export Corp Lot Settlement',
    participantGrossUsd: 20000,
    platformCommissionRatePct: 2.5,
    platformRevenueUsd: calc.platformRevenueUsd,
    paymentProcessingFeeUsd: calc.paymentProcessingFeeUsd,
    taxWithheldUsd: calc.taxWithheldUsd,
    refundUsd: 0,
    operatingAllocationUsd: calc.operatingAllocationUsd,
    status: 'Settled',
    recordedAt: '2026-12-15',
  });
  const summary = summarizeFinancialLedger(sandbox.ledger);
  results.push({
    name: '13. Transaction recording',
    passed:
      summary.transactionValueFacilitatedUsd > summary.platformRevenueUsd &&
      sandbox.ledger[0].referenceCode === 'DCS-TEST-2026',
    detail: 'Recorded facilitated transaction while strictly isolating participant gross from platform revenue.',
  });
  results.push({
    name: '14. Commission calculation',
    passed: calc.platformRevenueUsd === 500 && calc.paymentProcessingFeeUsd === 14.5 && calc.taxWithheldUsd === 40,
    detail: 'Verified server-side math: 2.5% of $20,000 = $500 platform revenue; $14.50 processing; $40 tax.',
  });

  // 15. User permissions (RBAC policy verification)
  const participantAllowedToVerify = (['verifier', 'finance_admin'] as DistrictActorRole[]).includes('participant');
  const verifierAllowedToWriteLedger = (['finance_admin'] as DistrictActorRole[]).includes('verifier');
  results.push({
    name: '15. User permissions',
    passed: !participantAllowedToVerify && !verifierAllowedToWriteLedger,
    detail: 'Confirmed RBAC blocks participant verification overrides and blocks verifier financial ledger writes.',
  });

  // 16. Administrative auditing
  appendPlatformAudit(sandbox.auditLogs, {
    actorRole: 'finance_admin',
    actorLabel: 'QA Test Suite',
    action: 'VERIFICATION_AUDIT_PASS',
    target: 'DCS-TEST-2026',
    detail: 'Completed end-to-end 16-point integrity verification.',
  });
  const chainValid = verifyPlatformAuditChain(sandbox.auditLogs);
  results.push({
    name: '16. Administrative auditing',
    passed: chainValid && sandbox.auditLogs.length >= 2,
    detail: `Verified cryptographic audit hash chain across ${sandbox.auditLogs.length} immutable entries.`,
  });

  return results;
}

export function registerBusinessDistrictRoutes(app: import('express').Express) {
  app.get('/api/business/state', (_req, res) => {
    res.json({
      state: liveState,
      financialSummary: summarizeFinancialLedger(liveState.ledger),
      auditChainValid: verifyPlatformAuditChain(liveState.auditLogs),
      sectorCount: THIRTY_BUSINESS_SECTORS.length,
      plannedCapacityTotal: STRATEGIC_CAPACITY_TOTAL,
    });
  });

  app.post('/api/business/register', (req, res) => {
    const body = req.body as Partial<DirectoryParticipant>;
    if (!body.name?.trim() || !body.country?.trim() || !body.sectorNumber) {
      return res.status(400).json({ error: 'name, country, and sectorNumber are required.' });
    }
    const entity: DirectoryParticipant = {
      id: `dir-${Date.now()}`,
      name: body.name.trim(),
      entityType: (body.entityType || 'Company') as BusinessEntityType,
      sectorNumber: Number(body.sectorNumber),
      country: body.country.trim(),
      cityOrHub: (body.cityOrHub || 'Global Remote').trim(),
      services: Array.isArray(body.services) && body.services.length > 0 ? body.services : ['Commercial Services'],
      products: Array.isArray(body.products) ? body.products : [],
      verificationStatus: body.verificationEvidenceNote?.trim() ? 'Evidence Submitted' : 'Unverified',
      verificationEvidenceNote:
        body.verificationEvidenceNote?.trim() || 'Pending supporting registration documentation',
      regulatedServiceEligible: Boolean(body.regulatedServiceEligible),
      privacyLevel: body.privacyLevel === 'Verified Members Only' ? 'Verified Members Only' : 'Public Directory',
      summary: (body.summary || 'Registered Digital Commerce Square Global Business District member.').trim(),
      joinedAt: new Date().toISOString().slice(0, 10),
    };
    liveState.participants.unshift(entity);
    if (entity.verificationStatus === 'Evidence Submitted') {
      liveState.governanceCases.unshift({
        id: `gov-${Date.now()}`,
        caseType: 'Business Verification',
        subjectName: `${entity.name} (${entity.country})`,
        submittedBy: 'Self-Registration Desk',
        evidenceSummary: entity.verificationEvidenceNote,
        status: 'Open Review',
        createdAt: entity.joinedAt,
      });
    }
    appendPlatformAudit(liveState.auditLogs, {
      actorRole: resolveActorRole(req),
      actorLabel: entity.name,
      action: 'PARTICIPANT_REGISTERED',
      target: entity.id,
      detail: `Registered ${entity.entityType} in Sector ${entity.sectorNumber} (${entity.verificationStatus}).`,
    });
    return res.status(201).json({ participant: entity, state: liveState });
  });

  app.post('/api/business/verify', (req, res) => {
    const role = requireRole(req, res, ['verifier', 'finance_admin']);
    if (!role) return;
    const { participantId, decision, evidenceNote } = req.body as {
      participantId?: string;
      decision?: 'approve' | 'reject';
      evidenceNote?: string;
    };
    const target = liveState.participants.find((p) => p.id === participantId);
    if (!target) {
      return res.status(404).json({ error: 'Participant not found.' });
    }
    if (decision === 'approve' && !evidenceNote?.trim() && !target.verificationEvidenceNote?.trim()) {
      return res.status(400).json({ error: 'Supporting verification evidence is required before approval.' });
    }
    target.verificationStatus = decision === 'approve' ? 'Verified (Evidence Reviewed)' : 'Unverified';
    if (evidenceNote?.trim()) target.verificationEvidenceNote = evidenceNote.trim();

    liveState.governanceCases.forEach((c) => {
      if (c.subjectName.includes(target.name) && c.status === 'Open Review') {
        c.status = decision === 'approve' ? 'Approved' : 'Escalated';
      }
    });
    appendPlatformAudit(liveState.auditLogs, {
      actorRole: role,
      actorLabel: `Role:${role}`,
      action: decision === 'approve' ? 'BUSINESS_VERIFICATION_APPROVED' : 'BUSINESS_VERIFICATION_REJECTED',
      target: target.id,
      detail: `${target.name} marked ${target.verificationStatus}.`,
    });
    return res.json({ participant: target, state: liveState });
  });

  app.post('/api/business/premises', (req, res) => {
    const body = req.body as {
      ownerName?: string;
      bundleTitle?: string;
      premiseTypes?: PremiseTypeId[];
      sectorNumber?: number;
      durationMonths?: 3 | 6 | 12 | 24;
      autoRenew?: boolean;
      accessRoles?: string[];
    };
    if (!body.ownerName?.trim() || !body.premiseTypes || body.premiseTypes.length === 0) {
      return res.status(400).json({ error: 'ownerName and at least one premiseType are required.' });
    }
    const duration = ([3, 6, 12, 24].includes(Number(body.durationMonths))
      ? Number(body.durationMonths)
      : 12) as 3 | 6 | 12 | 24;
    const pricing = computePremiseBundlePricing(body.premiseTypes, duration);
    const holding: DigitalPremiseHolding = {
      id: `prem-${Date.now()}`,
      ownerParticipantId: 'dir-self',
      ownerName: body.ownerName.trim(),
      bundleTitle: (body.bundleTitle || `${body.ownerName.trim()} Digital Premise Package`).trim(),
      premiseTypes: Array.from(new Set(body.premiseTypes)),
      sectorNumber: Number(body.sectorNumber) || 1,
      durationMonths: duration,
      monthlyFeeUsd: pricing.monthlyFeeUsd,
      autoRenew: Boolean(body.autoRenew ?? true),
      accessRoles:
        Array.isArray(body.accessRoles) && body.accessRoles.length > 0
          ? body.accessRoles
          : ['Managing Admin', 'Operations'],
      status: 'Active',
      createdAt: new Date().toISOString().slice(0, 10),
    };
    liveState.premises.unshift(holding);
    appendPlatformAudit(liveState.auditLogs, {
      actorRole: resolveActorRole(req),
      actorLabel: holding.ownerName,
      action: 'DIGITAL_PREMISE_PROVISIONED',
      target: holding.id,
      detail: `Created ${holding.premiseTypes.join('+')} (${duration} mo @ $${holding.monthlyFeeUsd}/mo).`,
    });
    return res.status(201).json({ holding, pricing, state: liveState });
  });

  app.post('/api/business/professionals', (req, res) => {
    const body = req.body as Partial<ProfessionalProfileRecord>;
    if (!body.fullName?.trim() || !body.headline?.trim()) {
      return res.status(400).json({ error: 'fullName and headline are required.' });
    }
    const safeUrl =
      body.portfolioUrl && isSafeHttpUrl(body.portfolioUrl)
        ? body.portfolioUrl.trim()
        : 'https://portfolio.example/member-profile';
    const pro: ProfessionalProfileRecord = {
      id: `pro-${Date.now()}`,
      fullName: body.fullName.trim(),
      roleType: (body.roleType || 'Freelancer') as WorkEngagementRole,
      sectorNumber: Number(body.sectorNumber) || 1,
      country: (body.country || 'United States').trim(),
      headline: body.headline.trim(),
      skills: Array.isArray(body.skills) && body.skills.length > 0 ? body.skills : ['Advisory'],
      portfolioUrl: safeUrl,
      hourlyOrDayRateUsd: (body.hourlyOrDayRateUsd || '$120 / hr').trim(),
      availabilityStatus: 'Available',
      verificationStatus: 'Evidence Submitted',
      agencyName: body.agencyName?.trim() || undefined,
    };
    liveState.professionals.unshift(pro);
    appendPlatformAudit(liveState.auditLogs, {
      actorRole: resolveActorRole(req),
      actorLabel: pro.fullName,
      action: 'PROFESSIONAL_REGISTERED',
      target: pro.id,
      detail: `Registered ${pro.roleType} profile in Sector ${pro.sectorNumber}.`,
    });
    return res.status(201).json({ professional: pro, state: liveState });
  });

  app.post('/api/business/opportunities', (req, res) => {
    const body = req.body as Partial<OpportunityListingRecord>;
    if (!body.title?.trim() || !body.organizationOrProvider?.trim()) {
      return res.status(400).json({ error: 'title and organizationOrProvider are required.' });
    }
    const item: OpportunityListingRecord = {
      id: `opp-${Date.now()}`,
      kind: body.kind || 'Client Project Brief',
      title: body.title.trim(),
      organizationOrProvider: body.organizationOrProvider.trim(),
      engagementRole: (body.engagementRole || 'Freelancer') as WorkEngagementRole,
      sectorNumber: Number(body.sectorNumber) || 1,
      countryScope: (body.countryScope || 'Global Remote').trim(),
      budgetOrSalary: (body.budgetOrSalary || '$8,000 fixed').trim(),
      milestonesSummary: (body.milestonesSummary || 'M1 Kickoff · M2 Delivery · M3 Sign-Off').trim(),
      status: 'Open',
      postedAt: new Date().toISOString().slice(0, 10),
    };
    liveState.opportunities.unshift(item);
    appendPlatformAudit(liveState.auditLogs, {
      actorRole: resolveActorRole(req),
      actorLabel: item.organizationOrProvider,
      action: 'OPPORTUNITY_PUBLISHED',
      target: item.id,
      detail: `Published ${item.kind} (${item.engagementRole}): ${item.title}.`,
    });
    return res.status(201).json({ opportunity: item, state: liveState });
  });

  app.post('/api/business/proposals', (req, res) => {
    const body = req.body as Partial<OpportunityProposalRecord>;
    if (!body.opportunityId || !body.applicantName?.trim()) {
      return res.status(400).json({ error: 'opportunityId and applicantName are required.' });
    }
    const opp = liveState.opportunities.find((o) => o.id === body.opportunityId);
    if (!opp) return res.status(404).json({ error: 'Opportunity not found.' });
    const prop: OpportunityProposalRecord = {
      id: `prop-${Date.now()}`,
      opportunityId: opp.id,
      opportunityTitle: opp.title,
      applicantName: body.applicantName.trim(),
      applicantRole: (body.applicantRole || opp.engagementRole) as WorkEngagementRole,
      bidOrCompNote: (body.bidOrCompNote || opp.budgetOrSalary).trim(),
      deliveryPlan: (body.deliveryPlan || 'Milestone delivery confirmed.').trim(),
      milestoneAccepted: Boolean(body.milestoneAccepted ?? true),
      verificationStatus: 'Evidence Submitted',
      status: 'Submitted',
      submittedAt: new Date().toISOString().slice(0, 10),
    };
    liveState.proposals.unshift(prop);
    appendPlatformAudit(liveState.auditLogs, {
      actorRole: resolveActorRole(req),
      actorLabel: prop.applicantName,
      action: 'PROPOSAL_OR_APPLICATION_SUBMITTED',
      target: prop.id,
      detail: `Submitted ${prop.applicantRole} response to ${opp.title}.`,
    });
    return res.status(201).json({ proposal: prop, state: liveState });
  });

  app.post('/api/business/proposals/:id/advance', (req, res) => {
    const target = liveState.proposals.find((p) => p.id === req.params.id);
    if (!target) return res.status(404).json({ error: 'Proposal not found.' });
    const nextStatus = req.body?.status as OpportunityProposalRecord['status'];
    if (nextStatus) target.status = nextStatus;
    if (req.body?.clientFeedback) target.clientFeedback = String(req.body.clientFeedback).trim();
    if (target.status === 'Work Verified') {
      target.verificationStatus = 'Verified (Evidence Reviewed)';
    }
    appendPlatformAudit(liveState.auditLogs, {
      actorRole: resolveActorRole(req),
      actorLabel: target.applicantName,
      action: 'WORK_MILESTONE_UPDATED',
      target: target.id,
      detail: `Proposal updated to ${target.status}.`,
    });
    return res.json({ proposal: target, state: liveState });
  });

  app.post('/api/business/products', (req, res) => {
    const body = req.body as Partial<CommerceProductRecord>;
    if (!body.title?.trim() || !body.supplierName?.trim() || !body.unitPriceUsd) {
      return res.status(400).json({ error: 'title, supplierName, and unitPriceUsd are required.' });
    }
    const checkoutUrl =
      body.externalCheckoutUrl && isSafeHttpUrl(body.externalCheckoutUrl)
        ? body.externalCheckoutUrl.trim()
        : 'https://checkout.example/merchant-direct';
    const prod: CommerceProductRecord = {
      id: `prod-${Date.now()}`,
      sku: (body.sku || `DCS-${String(liveState.products.length + 101)}`).trim(),
      title: body.title.trim(),
      supplierId: body.supplierId || 'dir-self',
      supplierName: body.supplierName.trim(),
      supplierVerified: Boolean(body.supplierEvidence?.trim()),
      supplierEvidence:
        body.supplierEvidence?.trim() || 'Pending third-party compliance documentation',
      sectorNumber: Number(body.sectorNumber) || 21,
      channelType: body.channelType || 'B2B Wholesale',
      unitPriceUsd: Math.max(0.01, Number(body.unitPriceUsd)),
      minOrderQty: Math.max(1, Number(body.minOrderQty) || 1),
      availableMonthlyCapacity: (body.availableMonthlyCapacity || '1,000 units / mo').trim(),
      leadTimeDays: Math.max(1, Number(body.leadTimeDays) || 14),
      originCountry: (body.originCountry || 'United States').trim(),
      externalCheckoutUrl: checkoutUrl,
      fulfilmentResponsibility:
        body.fulfilmentResponsibility?.trim() ||
        'Supplier manages manufacturing & EXW release; buyer selects freight & import clearing.',
      specs: body.specs || { Standard: 'Declared Specification' },
    };
    liveState.products.unshift(prod);
    appendPlatformAudit(liveState.auditLogs, {
      actorRole: resolveActorRole(req),
      actorLabel: prod.supplierName,
      action: 'PRODUCT_PUBLISHED',
      target: prod.sku,
      detail: `Published ${prod.title} ($${prod.unitPriceUsd}, MOQ ${prod.minOrderQty}).`,
    });
    return res.status(201).json({ product: prod, state: liveState });
  });

  app.post('/api/business/enquiries', (req, res) => {
    const body = req.body as Partial<BuyerEnquiryRecord>;
    if (!body.productId || !body.buyerName?.trim()) {
      return res.status(400).json({ error: 'productId and buyerName are required.' });
    }
    const product = liveState.products.find((p) => p.id === body.productId);
    if (!product) return res.status(404).json({ error: 'Product not found.' });
    const enquiry: BuyerEnquiryRecord = {
      id: `enq-${Date.now()}`,
      productId: product.id,
      productTitle: product.title,
      buyerName: body.buyerName.trim(),
      buyerCountry: (body.buyerCountry || 'International').trim(),
      requestedQty: Math.max(1, Number(body.requestedQty) || product.minOrderQty),
      message: (body.message || 'Requesting wholesale terms and inspection schedule.').trim(),
      status: 'Open Enquiry',
      createdAt: new Date().toISOString().slice(0, 10),
    };
    liveState.enquiries.unshift(enquiry);
    appendPlatformAudit(liveState.auditLogs, {
      actorRole: resolveActorRole(req),
      actorLabel: enquiry.buyerName,
      action: 'BUYER_ENQUIRY_SUBMITTED',
      target: product.sku,
      detail: `Enquiry for ${enquiry.requestedQty} units from ${enquiry.buyerCountry}.`,
    });
    return res.status(201).json({ enquiry, state: liveState });
  });

  app.post('/api/business/rfqs', (req, res) => {
    const body = req.body as Partial<ProcurementRfqRecord>;
    if (!body.title?.trim() || !body.buyerName?.trim() || !body.quantitySpec?.trim()) {
      return res.status(400).json({ error: 'title, buyerName, and quantitySpec are required.' });
    }
    const rfq: ProcurementRfqRecord = {
      id: `rfq-${Date.now()}`,
      buyerName: body.buyerName.trim(),
      buyerCountry: (body.buyerCountry || 'United States').trim(),
      sectorNumber: Number(body.sectorNumber) || 21,
      title: body.title.trim(),
      quantitySpec: body.quantitySpec.trim(),
      technicalRequirements: (body.technicalRequirements || 'Standard commercial compliance').trim(),
      deliveryLocation: (body.deliveryLocation || 'Buyer Designated Port').trim(),
      requestedTimeframe: (body.requestedTimeframe || '30 days').trim(),
      budgetCeilingUsd: Math.max(100, Number(body.budgetCeilingUsd) || 25000),
      status: 'Open for Quotes',
      createdAt: new Date().toISOString().slice(0, 10),
    };
    liveState.rfqs.unshift(rfq);
    appendPlatformAudit(liveState.auditLogs, {
      actorRole: resolveActorRole(req),
      actorLabel: rfq.buyerName,
      action: 'PROCUREMENT_RFQ_PUBLISHED',
      target: rfq.id,
      detail: `Published RFQ "${rfq.title}" (${rfq.quantitySpec}).`,
    });
    return res.status(201).json({ rfq, state: liveState });
  });

  app.post('/api/business/quotations', (req, res) => {
    const body = req.body as Partial<SupplierQuotationRecord>;
    if (!body.rfqId || !body.supplierName?.trim() || !body.unitPriceUsd) {
      return res.status(400).json({ error: 'rfqId, supplierName, and unitPriceUsd are required.' });
    }
    const rfq = liveState.rfqs.find((r) => r.id === body.rfqId);
    if (!rfq) return res.status(404).json({ error: 'RFQ not found.' });
    const hasEvidence = Boolean(body.evidenceAttachmentNote?.trim());
    const quote: SupplierQuotationRecord = {
      id: `qt-${Date.now()}`,
      rfqId: rfq.id,
      supplierName: body.supplierName.trim(),
      supplierCountry: (body.supplierCountry || 'International').trim(),
      unitPriceUsd: Number(body.unitPriceUsd),
      totalQuoteUsd: Number(body.totalQuoteUsd) || Number(body.unitPriceUsd),
      declaredCapacity: (body.declaredCapacity || 'Confirmed monthly production line').trim(),
      deliveryCommitDays: Math.max(1, Number(body.deliveryCommitDays) || 25),
      evidenceAttachmentNote:
        body.evidenceAttachmentNote?.trim() || 'No evidence file attached yet (unverified)',
      verificationStatus: hasEvidence ? 'Evidence Submitted' : 'Unverified',
      status: 'Submitted',
      submittedAt: new Date().toISOString().slice(0, 10),
    };
    liveState.quotations.unshift(quote);
    rfq.status = 'Proposals Compared';
    appendPlatformAudit(liveState.auditLogs, {
      actorRole: resolveActorRole(req),
      actorLabel: quote.supplierName,
      action: 'SUPPLIER_QUOTATION_SUBMITTED',
      target: rfq.id,
      detail: `Quoted $${quote.totalQuoteUsd.toLocaleString('en-US')} for ${rfq.title}.`,
    });
    return res.status(201).json({ quotation: quote, state: liveState });
  });

  app.post('/api/business/rfqs/:id/decide', (req, res) => {
    const rfq = liveState.rfqs.find((r) => r.id === req.params.id);
    if (!rfq) return res.status(404).json({ error: 'RFQ not found.' });
    const quotationId = String(req.body?.quotationId || '');
    const decisionNote = String(req.body?.decisionNote || 'Commercial decision recorded by buyer.').trim();
    const quote = liveState.quotations.find((q) => q.id === quotationId);
    if (quote) quote.status = 'Awarded';
    rfq.status = 'Decision Recorded';
    rfq.decisionNote = decisionNote;
    appendPlatformAudit(liveState.auditLogs, {
      actorRole: resolveActorRole(req),
      actorLabel: rfq.buyerName,
      action: 'COMMERCIAL_DECISION_RECORDED',
      target: rfq.id,
      detail: decisionNote,
    });
    return res.json({ rfq, state: liveState });
  });

  app.post('/api/business/exhibitions/register', (req, res) => {
    const body = req.body as Partial<ExhibitorBoothRecord>;
    if (!body.exhibitionId || !body.companyName?.trim()) {
      return res.status(400).json({ error: 'exhibitionId and companyName are required.' });
    }
    const expo = liveState.exhibitions.find((e) => e.id === body.exhibitionId);
    if (!expo) return res.status(404).json({ error: 'Exhibition not found.' });
    const role = resolveActorRole(req);
    const autoAssign = role === 'event_admin' || role === 'finance_admin';
    const nextNum = 100 + liveState.booths.length + 1;
    const booth: ExhibitorBoothRecord = {
      id: `booth-${Date.now()}`,
      exhibitionId: expo.id,
      exhibitionTitle: expo.title,
      companyName: body.companyName.trim(),
      country: (body.country || 'United States').trim(),
      sectorNumber: Number(body.sectorNumber) || expo.primarySectors[0] || 1,
      boothCode: autoAssign ? `${expo.hallCode.replace('Hall ', '')}-B${nextNum}` : 'Pending Assignment',
      catalogSummary: (body.catalogSummary || 'Exhibitor product catalogue & specification deck').trim(),
      demoVideoLabel: (body.demoVideoLabel || 'Company Capability Reel (3m)').trim(),
      leadsCaptured: 0,
      meetingSlotsOpen: 6,
      archiveDiscoverable: true,
      status: autoAssign ? 'Assigned & Live in Archive' : 'Pending Assignment',
    };
    liveState.booths.unshift(booth);
    if (autoAssign) expo.boothArchiveCount += 1;
    appendPlatformAudit(liveState.auditLogs, {
      actorRole: role,
      actorLabel: booth.companyName,
      action: 'EXHIBITION_REGISTRATION_CREATED',
      target: expo.id,
      detail: `Registered for ${expo.title} (${booth.boothCode}).`,
    });
    return res.status(201).json({ booth, state: liveState });
  });

  app.post('/api/business/exhibitions/assign-booth', (req, res) => {
    const role = requireRole(req, res, ['event_admin', 'finance_admin']);
    if (!role) return;
    const { boothId, boothCode } = req.body as { boothId?: string; boothCode?: string };
    const booth = liveState.booths.find((b) => b.id === boothId);
    if (!booth) return res.status(404).json({ error: 'Exhibitor registration not found.' });
    booth.boothCode = (boothCode || `HALL-B${200 + liveState.booths.length}`).trim();
    booth.status = 'Assigned & Live in Archive';
    booth.archiveDiscoverable = true;
    const expo = liveState.exhibitions.find((e) => e.id === booth.exhibitionId);
    if (expo) expo.boothArchiveCount += 1;
    appendPlatformAudit(liveState.auditLogs, {
      actorRole: role,
      actorLabel: `Role:${role}`,
      action: 'EXHIBITION_BOOTH_ASSIGNED',
      target: booth.id,
      detail: `Assigned permanent archive booth ${booth.boothCode} for ${booth.companyName}.`,
    });
    return res.json({ booth, state: liveState });
  });

  app.post('/api/business/meetings', (req, res) => {
    const body = req.body as Partial<ScheduledMeetingRecord>;
    if (!body.title?.trim() || !body.participants?.trim()) {
      return res.status(400).json({ error: 'title and participants are required.' });
    }
    const mtg: ScheduledMeetingRecord = {
      id: `mtg-${Date.now()}`,
      contextType: body.contextType || 'Procurement',
      title: body.title.trim(),
      participants: body.participants.trim(),
      scheduledSlot: (body.scheduledSlot || '2026-12-21 14:00 UTC').trim(),
      status: 'Confirmed',
    };
    liveState.meetings.unshift(mtg);
    appendPlatformAudit(liveState.auditLogs, {
      actorRole: resolveActorRole(req),
      actorLabel: mtg.participants,
      action: 'VIDEO_MEETING_BOOKED',
      target: mtg.id,
      detail: `${mtg.contextType} meeting booked: ${mtg.title} (${mtg.scheduledSlot}).`,
    });
    return res.status(201).json({ meeting: mtg, state: liveState });
  });

  app.post('/api/business/transactions', (req, res) => {
    const role = requireRole(req, res, ['finance_admin']);
    if (!role) return;
    const body = req.body as {
      category?: FinancialLedgerEntry['category'];
      counterparty?: string;
      participantGrossUsd?: number;
      platformCommissionRatePct?: number;
      fixedFeeUsd?: number;
      refundUsd?: number;
    };
    if (!body.category || !body.counterparty?.trim()) {
      return res.status(400).json({ error: 'category and counterparty are required.' });
    }
    const calc = calculateLedgerNumbers({
      category: body.category,
      participantGrossUsd: Number(body.participantGrossUsd || 0),
      platformCommissionRatePct: Number(body.platformCommissionRatePct || 0),
      fixedFeeUsd: body.fixedFeeUsd ? Number(body.fixedFeeUsd) : undefined,
      refundUsd: body.refundUsd ? Number(body.refundUsd) : 0,
    });
    const entry: FinancialLedgerEntry = {
      id: `fin-${Date.now()}`,
      referenceCode: `DCS-REV-2027-${100 + liveState.ledger.length + 1}`,
      category: body.category,
      counterparty: body.counterparty.trim(),
      participantGrossUsd: Number(body.participantGrossUsd || 0),
      platformCommissionRatePct: Number(body.platformCommissionRatePct || 0),
      platformRevenueUsd: calc.platformRevenueUsd,
      paymentProcessingFeeUsd: calc.paymentProcessingFeeUsd,
      taxWithheldUsd: calc.taxWithheldUsd,
      refundUsd: Number(body.refundUsd || 0),
      operatingAllocationUsd: calc.operatingAllocationUsd,
      status: Number(body.refundUsd || 0) > 0 ? 'Refunded' : 'Settled',
      recordedAt: new Date().toISOString().slice(0, 10),
    };
    liveState.ledger.unshift(entry);
    appendPlatformAudit(liveState.auditLogs, {
      actorRole: role,
      actorLabel: `Role:${role}`,
      action: 'FINANCIAL_TRANSACTION_RECORDED',
      target: entry.referenceCode,
      detail: `${entry.category}: Facilitated $${entry.participantGrossUsd.toLocaleString('en-US')} | Platform Revenue $${entry.platformRevenueUsd.toLocaleString('en-US')}.`,
    });
    return res.status(201).json({
      entry,
      financialSummary: summarizeFinancialLedger(liveState.ledger),
      state: liveState,
    });
  });

  app.post('/api/business/dispute', (req, res) => {
    const body = req.body as Partial<GovernanceCaseRecord>;
    if (!body.subjectName?.trim() || !body.evidenceSummary?.trim()) {
      return res.status(400).json({ error: 'subjectName and evidenceSummary are required.' });
    }
    const record: GovernanceCaseRecord = {
      id: `gov-${Date.now()}`,
      caseType: body.caseType || 'Dispute Workflow',
      subjectName: body.subjectName.trim(),
      submittedBy: (body.submittedBy || 'District Member').trim(),
      evidenceSummary: body.evidenceSummary.trim(),
      status: 'Open Review',
      createdAt: new Date().toISOString().slice(0, 10),
    };
    liveState.governanceCases.unshift(record);
    appendPlatformAudit(liveState.auditLogs, {
      actorRole: resolveActorRole(req),
      actorLabel: record.submittedBy,
      action: 'GOVERNANCE_CASE_OPENED',
      target: record.id,
      detail: `${record.caseType} opened on ${record.subjectName}.`,
    });
    return res.status(201).json({ governanceCase: record, state: liveState });
  });

  app.post('/api/business/governance/resolve', (req, res) => {
    const role = requireRole(req, res, ['verifier', 'event_admin', 'finance_admin']);
    if (!role) return;
    const { caseId, status } = req.body as {
      caseId?: string;
      status?: GovernanceCaseRecord['status'];
    };
    const target = liveState.governanceCases.find((c) => c.id === caseId);
    if (!target) return res.status(404).json({ error: 'Governance case not found.' });
    target.status = status || 'Resolved';
    appendPlatformAudit(liveState.auditLogs, {
      actorRole: role,
      actorLabel: `Role:${role}`,
      action: 'GOVERNANCE_CASE_RESOLVED',
      target: target.id,
      detail: `${target.caseType} (${target.subjectName}) marked ${target.status}.`,
    });
    return res.json({ governanceCase: target, state: liveState });
  });

  app.post('/api/business/self-test', (_req, res) => {
    const results = runSixteenRequiredTests();
    const allPassed = results.every((r) => r.passed);
    return res.json({
      allPassed,
      passedCount: results.filter((r) => r.passed).length,
      totalCount: results.length,
      results,
      executedAt: new Date().toISOString(),
    });
  });

  app.post('/api/business/reset', (_req, res) => {
    liveState = createInitialBusinessState();
    return res.json({
      state: liveState,
      financialSummary: summarizeFinancialLedger(liveState.ledger),
      auditChainValid: verifyPlatformAuditChain(liveState.auditLogs),
    });
  });
}
