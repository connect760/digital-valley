import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  Landmark,
  MapPin,
  ShieldCheck,
  Sparkles,
  Store,
  X,
} from 'lucide-react';
import { RETAIL_ZONES, ZONE_SHORT_LABELS } from '../data/retailSpaces';
import type {
  CheckoutIntegrationMode,
  DisclosureLevel,
  PremiseTypeCode,
  RentalApplication,
  RetailCategory,
  RetailSpaceUnit,
  RetailZone,
  SpaceTypeOption,
  VerificationEvidenceStatus,
} from '../types';
import { formatCurrency } from '../utils/format';
import { DistrictVisualCard, inferVisualVariant, NonAdditiveTooltip } from './ArchitecturalVisuals';

interface OfferSpaceDrawerProps {
  open: boolean;
  initialPreset?: SpaceTypeOption;
  existingCount: number;
  onClose: () => void;
  onPublishSpace: (unit: RetailSpaceUnit, reservationApp?: RentalApplication) => void;
}

const SPACE_TYPE_PRESETS: {
  type: SpaceTypeOption;
  shortDesc: string;
  defaultSqFt: number;
  defaultRate: number;
  defaultPremise: PremiseTypeCode;
  defaultCategory: RetailCategory;
  icon: typeof Store;
}[] = [
  {
    type: 'Virtual Office / Mail & Compliance',
    shortDesc: 'Registered sovereign suite, compliance dossier & mail desk',
    defaultSqFt: 2500,
    defaultRate: 120,
    defaultPremise: 'A',
    defaultCategory: 'Institutional Family Office & Club',
    icon: ShieldCheck,
  },
  {
    type: 'Coworking Seat',
    shortDesc: 'Executive desk cluster inside a verified District concourse',
    defaultSqFt: 5000,
    defaultRate: 190,
    defaultPremise: 'B',
    defaultCategory: 'Private Wealth & Investment Banking',
    icon: Building2,
  },
  {
    type: 'Flagship Showroom',
    shortDesc: 'Multi-level West A–M or East N–Z luxury flagship or salon',
    defaultSqFt: 45000,
    defaultRate: 520,
    defaultPremise: 'D',
    defaultCategory: 'Luxury Flagship & Haute Couture',
    icon: Sparkles,
  },
  {
    type: 'Park Village Shop',
    shortDesc: 'Boutique pavilion inside GP, WQ, AC, EQ, or WN Park Village',
    defaultSqFt: 800,
    defaultRate: 440,
    defaultPremise: 'F',
    defaultCategory: 'High-Jewelry & Horology Salon',
    icon: Store,
  },
];

const WEST_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M'];
const EAST_LETTERS = ['N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z'];
const PREMISE_TYPES: { code: PremiseTypeCode; label: string }[] = [
  { code: 'A', label: 'A · Sovereign Virtual Suite' },
  { code: 'B', label: 'B · Executive Coworking Floor' },
  { code: 'C', label: 'C · Gallery / Exhibition Bay' },
  { code: 'D', label: 'D · Flagship Concourse Showroom' },
  { code: 'E', label: 'E · Private Banking & Vault Wing' },
  { code: 'F', label: 'F · Great Park Village Atelier' },
];

export function OfferSpaceDrawer({
  open,
  initialPreset,
  existingCount,
  onClose,
  onPublishSpace,
}: OfferSpaceDrawerProps) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  // Step 1: Space Type
  const [spaceType, setSpaceType] = useState<SpaceTypeOption>('Flagship Showroom');

  // Step 2: Coordinates
  const [corridorSide, setCorridorSide] = useState<'West' | 'East'>('West');
  const [districtLetter, setDistrictLetter] = useState('A');
  const [towerNum, setTowerNum] = useState(7);
  const [premiseType, setPremiseType] = useState<PremiseTypeCode>('D');
  const [zone, setZone] = useState<RetailZone>(RETAIL_ZONES[0]);
  const [sqFt, setSqFt] = useState(45000);
  const [askingRate, setAskingRate] = useState(520);
  const [title, setTitle] = useState('');
  const [entityName, setEntityName] = useState('');
  const [naicsCode, setNaicsCode] = useState('448120');

  // Step 3: Commercial & Dual-Ledger
  const [operatorLedger, setOperatorLedger] = useState(true);
  const [merchantLedger, setMerchantLedger] = useState(true);
  const [checkoutMode, setCheckoutMode] = useState<CheckoutIntegrationMode>('Native DCS');
  const [evidenceStatus, setEvidenceStatus] =
    useState<VerificationEvidenceStatus>('Evidence Submitted');

  // Step 4: D-2 Defaults
  const [disclosurePreset, setDisclosurePreset] = useState<DisclosureLevel>('L2');
  const [approvalThreshold, setApprovalThreshold] = useState(50000);
  const [publishMode, setPublishMode] = useState<'Offered' | 'Organizing'>('Offered');
  const [createHoldApplication, setCreateHoldApplication] = useState(true);
  const [humanAttested, setHumanAttested] = useState(true);

  useEffect(() => {
    if (!open) return;
    setStep(1);
    if (initialPreset) {
      const p = SPACE_TYPE_PRESETS.find((x) => x.type === initialPreset);
      if (p) {
        setSpaceType(p.type);
        setSqFt(p.defaultSqFt);
        setAskingRate(p.defaultRate);
        setPremiseType(p.defaultPremise);
      }
    }
  }, [open, initialPreset]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const activePreset = SPACE_TYPE_PRESETS.find((p) => p.type === spaceType) || SPACE_TYPE_PRESETS[2];
  const letters = corridorSide === 'West' ? WEST_LETTERS : EAST_LETTERS;
  const towerLensCode = `${corridorSide === 'West' ? 'T-L' : 'T-R'}${String(towerNum).padStart(2, '0')}`;
  const monthlyEstimate = Math.round((sqFt * askingRate) / 12);

  const handleSelectSpaceType = (type: SpaceTypeOption) => {
    setSpaceType(type);
    const p = SPACE_TYPE_PRESETS.find((x) => x.type === type);
    if (p) {
      setSqFt(p.defaultSqFt);
      setAskingRate(p.defaultRate);
      setPremiseType(p.defaultPremise);
    }
  };

  const handleSwitchSide = (side: 'West' | 'East') => {
    setCorridorSide(side);
    setDistrictLetter(side === 'West' ? 'A' : 'N');
  };

  const handleSubmit = () => {
    if (!humanAttested) return;
    const unitCode = `${spaceType === 'Park Village Shop' ? 'GP' : 'DIST'}-${districtLetter}${existingCount + 1}`;
    const finalTitle =
      title.trim() || `${activePreset.type} · ${entityName.trim() || `District ${districtLetter}`}`;

    const newUnit: RetailSpaceUnit = {
      id: `unit-custom-${Date.now()}`,
      unitCode,
      districtLetter,
      corridorSide,
      title: finalTitle,
      zone,
      blockCorridor: `${corridorSide} Concourse · ${towerLensCode} · Type ${premiseType}`,
      floorLabel: `Premise Type ${premiseType} · ${towerLensCode}`,
      retailCategory: activePreset.defaultCategory,
      sqFt,
      frontageFt: Math.max(24, Math.round(Math.sqrt(sqFt) * 0.9)),
      ceilingFt: spaceType === 'Flagship Showroom' ? 28 : 16,
      askingRatePerSqFtYr: askingRate,
      minTermMonths: spaceType === 'Virtual Office / Mail & Compliance' ? 12 : 24,
      memberHost: entityName.trim() || 'A. Vance',
      hostDistrict: `NAICS ${naicsCode} · ${corridorSide} Wing`,
      status: publishMode,
      amenities: [
        `Checkout: ${checkoutMode}`,
        `D-2 Preset: ${disclosurePreset}`,
        `Evidence: ${evidenceStatus}`,
      ],
      sioMandateNote: `${spaceType} via ${towerLensCode} (Premise ${premiseType}) · Operator Ledger ${operatorLedger ? 'ON' : 'OFF'} / Merchant Ledger ${merchantLedger ? 'ON' : 'OFF'} · Human threshold $${approvalThreshold.toLocaleString('en-US')}.`,
      imageUrl: `schematic:${inferVisualVariant(spaceType, activePreset.defaultCategory)}`,
      updatedAt: '2026-12-20',
      spaceType,
      towerLensCode,
      premiseTypeCode: premiseType,
      operatorLedgerEnabled: operatorLedger,
      merchantLedgerEnabled: merchantLedger,
      verificationEvidence: evidenceStatus,
      sioDisclosurePreset: disclosurePreset,
      humanApprovalThresholdUsd: approvalThreshold,
    };

    const app: RentalApplication | undefined = createHoldApplication
      ? {
          id: `app-${Date.now()}`,
          unitId: newUnit.id,
          unitCode: newUnit.unitCode,
          unitTitle: newUnit.title,
          requestedSqFt: sqFt,
          applicantName: entityName.trim() || 'Authorized Principal',
          applicantBrand: entityName.trim() || finalTitle,
          applicantDistrict: `NAICS ${naicsCode} · ${corridorSide} Wing`,
          proposedUse: `${spaceType} (${checkoutMode})`,
          termMonths: newUnit.minTermMonths,
          proposedRatePerSqFtYr: askingRate,
          monthlyCommitment: monthlyEstimate,
          submittedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
          status: 'Pending Review',
          sioCheckSummary: `Guided Reservation submitted · ${disclosurePreset} disclosure · Human approval > $${approvalThreshold.toLocaleString('en-US')}`,
          d2Stage: evidenceStatus === 'Evidence Needed' ? 'Evidence Needed' : 'Pending D-2',
          evidenceStatus,
          operatorFeeSummary: `Operator Ledger: ${formatCurrency(monthlyEstimate)}/mo allocation fee`,
          merchantPayoutRail: `Participant Ledger: ${checkoutMode} (strictly separated)`,
        }
      : undefined;

    onPublishSpace(newUnit, app);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#FFFEFA]/95"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Guided Reserve and Offer Space Configurator"
    >
      <aside
        className="flex h-full w-full max-w-xl flex-col border-l border-[#C19644]/35 bg-[#FAF5EA] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="border-b border-[#DDCDAA] px-6 py-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#765211]">
                4-Step Concierge Allocation · Step {step} of 4
              </div>
              <h2 className="mt-1 font-editorial text-2xl font-semibold text-[#352B20]">
                Reserve or Offer District Space
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-[#5C4D3A] hover:bg-[#FAF5EA] hover:text-[#352B20]"
              aria-label="Close drawer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Step Indicator */}
          <div className="mt-4 grid grid-cols-4 gap-2">
            {[
              { n: 1, label: 'Space Type' },
              { n: 2, label: 'Coordinates' },
              { n: 3, label: 'Dual-Ledger' },
              { n: 4, label: 'SIO™ D-2' },
            ].map((s) => (
              <button
                key={s.n}
                type="button"
                onClick={() => setStep(s.n as 1 | 2 | 3 | 4)}
                className="text-left"
              >
                <div
                  className={`h-1 rounded-full transition-colors ${
                    step >= s.n ? 'bg-[#D9B471]' : 'bg-[#F3E9D3]'
                  }`}
                />
                <div
                  className={`mt-1.5 font-mono text-[9.5px] uppercase tracking-[0.06em] ${
                    step === s.n ? 'text-[#765211]' : 'text-[#5C4D3A]'
                  }`}
                >
                  0{s.n} {s.label}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {step === 1 && (
            <div className="space-y-4">
              <p className="text-xs leading-relaxed text-[#5C4D3A]">
                Select the allocation class. Footprint, Premise Type A–F, and baseline pricing update
                automatically.
              </p>

              <div className="space-y-2.5">
                {SPACE_TYPE_PRESETS.map((preset) => {
                  const Icon = preset.icon;
                  const active = spaceType === preset.type;
                  return (
                    <button
                      key={preset.type}
                      type="button"
                      onClick={() => handleSelectSpaceType(preset.type)}
                      className={`flex w-full items-start justify-between gap-3 rounded-xl border p-4 text-left transition-colors ${
                        active
                          ? 'border-[#C19644] bg-[#F3E9D3]'
                          : 'border-[#DDCDAA] bg-[#FCFAF4] hover:border-[#DDCDAA]'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <Icon
                          className={`mt-0.5 h-4 w-4 shrink-0 ${
                            active ? 'text-[#765211]' : 'text-[#5C4D3A]'
                          }`}
                        />
                        <div>
                          <div className="text-xs font-semibold text-[#352B20]">{preset.type}</div>
                          <div className="mt-0.5 text-[11px] text-[#5C4D3A]">{preset.shortDesc}</div>
                        </div>
                      </div>
                      <span className="shrink-0 font-mono text-[10px] tabular-nums text-[#765211]">
                        {preset.defaultSqFt.toLocaleString('en-US')} sf
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="overflow-hidden rounded-xl border border-[#DDCDAA]">
                <DistrictVisualCard
                  variant={inferVisualVariant(spaceType, activePreset.defaultCategory)}
                  code={`TYPE ${premiseType}`}
                  subtitle={spaceType}
                  className="h-32 w-full"
                />
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#352B20]">
                  <MapPin className="h-3.5 w-3.5 text-[#765211]" />
                  District &amp; Tower Lens Coordinates
                </span>
                <NonAdditiveTooltip label="Vertical lens only" />
              </div>

              <div className="grid grid-cols-2 gap-2">
                {(['West', 'East'] as const).map((side) => (
                  <button
                    key={side}
                    type="button"
                    onClick={() => handleSwitchSide(side)}
                    className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                      corridorSide === side
                        ? 'border-[#C19644] bg-[#F3E9D3] text-[#352B20]'
                        : 'border-[#DDCDAA] bg-[#FCFAF4] text-[#5C4D3A]'
                    }`}
                  >
                    {side === 'West' ? 'West Concourse (A–M)' : 'East Concourse (N–Z)'}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-mono text-[10px] uppercase text-[#5C4D3A]">
                    District Letter
                  </label>
                  <select
                    value={districtLetter}
                    onChange={(e) => setDistrictLetter(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] px-3 py-2 text-xs text-[#352B20] focus:border-[#C19644] focus:outline-none"
                  >
                    {letters.map((l) => (
                      <option key={l} value={l}>
                        District {l}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase text-[#5C4D3A]">
                    Tower Lens ({corridorSide === 'West' ? 'T-L01–35' : 'T-R01–35'})
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={35}
                    value={towerNum}
                    onChange={(e) => setTowerNum(Math.min(35, Math.max(1, Number(e.target.value) || 1)))}
                    className="mt-1 w-full rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] px-3 py-2 font-mono text-xs tabular-nums text-[#352B20] focus:border-[#C19644] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-mono text-[10px] uppercase text-[#5C4D3A]">
                  Premise Type (A–F)
                </label>
                <select
                  value={premiseType}
                  onChange={(e) => setPremiseType(e.target.value as PremiseTypeCode)}
                  className="mt-1 w-full rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] px-3 py-2 text-xs text-[#352B20] focus:border-[#C19644] focus:outline-none"
                >
                  {PREMISE_TYPES.map((p) => (
                    <option key={p.code} value={p.code}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-mono text-[10px] uppercase text-[#5C4D3A]">
                  Sector Zone
                </label>
                <select
                  value={zone}
                  onChange={(e) => setZone(e.target.value as RetailZone)}
                  className="mt-1 w-full rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] px-3 py-2 text-xs text-[#352B20] focus:border-[#C19644] focus:outline-none"
                >
                  {RETAIL_ZONES.map((z) => (
                    <option key={z} value={z}>
                      {ZONE_SHORT_LABELS[z]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-mono text-[10px] uppercase text-[#5C4D3A]">
                    Allocation (sq. ft.)
                  </label>
                  <input
                    type="number"
                    min={200}
                    step={100}
                    value={sqFt}
                    onChange={(e) => setSqFt(Math.max(200, Number(e.target.value) || 200))}
                    className="mt-1 w-full rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] px-3 py-2 font-mono text-xs tabular-nums text-[#352B20] focus:border-[#C19644] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase text-[#5C4D3A]">
                    Rate ($ / sq. ft. / yr)
                  </label>
                  <input
                    type="number"
                    min={50}
                    value={askingRate}
                    onChange={(e) => setAskingRate(Math.max(50, Number(e.target.value) || 50))}
                    className="mt-1 w-full rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] px-3 py-2 font-mono text-xs tabular-nums text-[#352B20] focus:border-[#C19644] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block font-mono text-[10px] uppercase text-[#5C4D3A]">
                    Entity / Brand Name
                  </label>
                  <input
                    value={entityName}
                    onChange={(e) => setEntityName(e.target.value)}
                    placeholder="e.g. Maison Lumière"
                    className="mt-1 w-full rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] px-3 py-2 text-xs text-[#352B20] focus:border-[#C19644] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase text-[#5C4D3A]">
                    NAICS Code
                  </label>
                  <input
                    value={naicsCode}
                    onChange={(e) => setNaicsCode(e.target.value)}
                    placeholder="448120"
                    className="mt-1 w-full rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] px-3 py-2 font-mono text-xs tabular-nums text-[#352B20] focus:border-[#C19644] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-mono text-[10px] uppercase text-[#5C4D3A]">
                  Listing / Suite Title (Optional)
                </label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={`${spaceType} · District ${districtLetter}`}
                  className="mt-1 w-full rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] px-3 py-2 text-xs text-[#352B20] focus:border-[#C19644] focus:outline-none"
                />
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#352B20]">
                <Landmark className="h-4 w-4 text-[#765211]" />
                <span>Dual-Ledger Separation &amp; Commerce Integration</span>
              </div>

              <div className="space-y-2.5">
                <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-[#C19644]/40 bg-[#FAF5EA] p-4">
                  <div>
                    <div className="text-xs font-semibold text-[#765211]">Operator Ledger</div>
                    <p className="mt-0.5 text-[11px] text-[#5C4D3A]">
                      Bills lease allocation, booth, and exhibition fees to the DCS platform.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={operatorLedger}
                    onChange={(e) => setOperatorLedger(e.target.checked)}
                    className="mt-1 h-4 w-4 accent-[#A17127]"
                  />
                </label>

                <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-[#A17127]/40 bg-[#FAF5EA] p-4">
                  <div>
                    <div className="text-xs font-semibold text-[#17635E]">
                      Participant / Merchant Ledger
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#5C4D3A]">
                      Isolates gross trade, advisory retainers, and retail payouts to your entity.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={merchantLedger}
                    onChange={(e) => setMerchantLedger(e.target.checked)}
                    className="mt-1 h-4 w-4 accent-[#A17127]"
                  />
                </label>
              </div>

              <div>
                <label className="block font-mono text-[10px] uppercase text-[#5C4D3A]">
                  Commerce Integration Mode
                </label>
                <div className="mt-1.5 grid grid-cols-3 gap-2">
                  {(['Native DCS', 'External Cart Sync', 'RFQ Deal Room'] as CheckoutIntegrationMode[]).map(
                    (mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setCheckoutMode(mode)}
                        className={`rounded-lg border px-2 py-2.5 text-[11px] font-medium transition-colors ${
                          checkoutMode === mode
                            ? 'border-[#A17127] bg-[#FAF5EA] text-[#352B20]'
                            : 'border-[#DDCDAA] bg-[#FCFAF4] text-[#5C4D3A]'
                        }`}
                      >
                        {mode}
                      </button>
                    ),
                  )}
                </div>
              </div>

              <div>
                <label className="block font-mono text-[10px] uppercase text-[#5C4D3A]">
                  Verification Evidence Status
                </label>
                <select
                  value={evidenceStatus}
                  onChange={(e) => setEvidenceStatus(e.target.value as VerificationEvidenceStatus)}
                  className="mt-1 w-full rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] px-3 py-2 text-xs text-[#352B20] focus:border-[#C19644] focus:outline-none"
                >
                  <option value="Evidence Needed">Evidence Needed (Pending upload)</option>
                  <option value="Evidence Submitted">Evidence Submitted (Queued for D-2 desk)</option>
                  <option value="Verified">Verified (Approved entity standing)</option>
                </select>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#352B20]">
                <ShieldCheck className="h-4 w-4 text-[#17635E]" />
                <span>GIP SIO™ D-2 Governance Defaults</span>
              </div>

              <div>
                <label className="block font-mono text-[10px] uppercase text-[#5C4D3A]">
                  Selective Disclosure Preset (L0–L4)
                </label>
                <div className="mt-1.5 grid grid-cols-5 gap-1.5">
                  {(['L0', 'L1', 'L2', 'L3', 'L4'] as DisclosureLevel[]).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setDisclosurePreset(lvl)}
                      className={`rounded-lg border py-2 font-mono text-xs font-semibold transition-colors ${
                        disclosurePreset === lvl
                          ? 'border-[#C19644] bg-[#D9B471] text-[#352B20]'
                          : 'border-[#DDCDAA] bg-[#FCFAF4] text-[#5C4D3A] hover:text-[#352B20]'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
                <p className="mt-1.5 text-[11px] text-[#5C4D3A]">
                  L0–L2 cover public &amp; capability facts. L3–L4 require explicit executive approval.
                  L5 competitor isolation is enforced automatically.
                </p>
              </div>

              <div>
                <label className="block font-mono text-[10px] uppercase text-[#5C4D3A]">
                  Human-Approval Threshold (USD)
                </label>
                <input
                  type="number"
                  min={0}
                  step={5000}
                  value={approvalThreshold}
                  onChange={(e) => setApprovalThreshold(Math.max(0, Number(e.target.value) || 0))}
                  className="mt-1 w-full rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] px-3 py-2 font-mono text-xs tabular-nums text-[#352B20] focus:border-[#C19644] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                {(['Offered', 'Organizing'] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setPublishMode(status)}
                    className={`rounded-lg border py-2 text-xs font-medium ${
                      publishMode === status
                        ? 'border-[#A17127] bg-[#FCFAF4] text-[#17635E]'
                        : 'border-[#DDCDAA] bg-[#FCFAF4] text-[#5C4D3A]'
                    }`}
                  >
                    {status === 'Offered' ? 'List as Offered' : 'Keep in Organizing'}
                  </button>
                ))}
              </div>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] p-3 text-xs text-[#352B20]">
                <input
                  type="checkbox"
                  checked={createHoldApplication}
                  onChange={(e) => setCreateHoldApplication(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#A17127]"
                />
                <span>Also queue a D-2 review dossier in Applications &amp; Leases</span>
              </label>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-[#C19644]/35 bg-[#FAF5EA] p-3 text-xs text-[#765211]">
                <input
                  type="checkbox"
                  checked={humanAttested}
                  onChange={(e) => setHumanAttested(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#A17127]"
                />
                <span>
                  I confirm this submission is non-binding under GIP SIO™ D-2 rules and requires
                  explicit human executive sign-off before contracting.
                </span>
              </label>
            </div>
          )}
        </div>

        {/* Sticky Footer Summary + Actions */}
        <div className="border-t border-[#DDCDAA] bg-[#FCFAF4] px-6 py-4">
          <div className="mb-3 flex items-center justify-between text-xs">
            <span className="text-[#5C4D3A]">
              {corridorSide} · District {districtLetter} · {towerLensCode} · Type {premiseType}
            </span>
            <span className="font-mono font-semibold tabular-nums whitespace-nowrap text-[#765211]">
              {formatCurrency(monthlyEstimate)}/mo est.
            </span>
          </div>

          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              disabled={step === 1}
              onClick={() => setStep((s) => Math.max(1, s - 1) as 1 | 2 | 3 | 4)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#DDCDAA] px-3.5 py-2 text-xs font-medium text-[#5C4D3A] hover:text-[#352B20] disabled:opacity-40"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back</span>
            </button>

            {step < 4 ? (
              <button
                type="button"
                onClick={() => setStep((s) => Math.min(4, s + 1) as 1 | 2 | 3 | 4)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#D9B471] px-4 py-2 text-xs font-semibold text-[#352B20] hover:bg-[#F0D6A0]"
              >
                <span>Continue</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                disabled={!humanAttested}
                onClick={handleSubmit}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#BFE3D6] px-4 py-2 text-xs font-semibold text-[#352B20] hover:bg-[#BFE3D6] disabled:opacity-40"
              >
                {createHoldApplication ? (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ) : (
                  <Check className="h-3.5 w-3.5" />
                )}
                <span>Publish &amp; Queue D-2</span>
              </button>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}
