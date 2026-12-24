import { useState } from 'react';
import { CheckCircle2, ShieldCheck } from 'lucide-react';
import { RETAIL_ZONES, ZONE_IMAGE_MAP } from '../data/retailSpaces';
import type { RetailCategory, RetailSpaceUnit, RetailZone, SpaceStatus } from '../types';
import { formatCurrency, formatSqFt, getAnnualRent, getMonthlyRent } from '../utils/format';
import { DistrictVisualCard, inferVisualVariant } from './ArchitecturalVisuals';

interface OfferSpaceViewProps {
  existingCount: number;
  currentTotalSqFt: number;
  onPublishSpace: (newSpace: RetailSpaceUnit) => void;
  onCancel: () => void;
}

const CATEGORIES: RetailCategory[] = [
  'Luxury Flagship & Haute Couture',
  'Private Wealth & Investment Banking',
  'Global Currency & Exchange House',
  'High-Jewelry & Horology Salon',
  'Institutional Family Office & Club',
  'Fine Dining & Sky Observation Lounge',
];

const DISTRICT_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

export function OfferSpaceView({
  existingCount,
  currentTotalSqFt,
  onPublishSpace,
  onCancel,
}: OfferSpaceViewProps) {
  const [districtLetter, setDistrictLetter] = useState<string>('A');
  const inferredSide: 'West' | 'East' = 'ABCDEFGHIJKLM'.includes(districtLetter) ? 'West' : 'East';
  const [unitCode, setUnitCode] = useState(`DIST-${districtLetter}-${String(existingCount + 1).slice(-2)}`);
  const [title, setTitle] = useState('');
  const [zone, setZone] = useState<RetailZone>(RETAIL_ZONES[0]);
  const [blockCorridor, setBlockCorridor] = useState('Sector 01 · Digital Commerce Square West Promenade');
  const [floorLabel, setFloorLabel] = useState('Multi-Level Podium (Levels 1–4)');
  const [retailCategory, setRetailCategory] = useState<RetailCategory>('Private Wealth & Investment Banking');
  const [sqFt, setSqFt] = useState(192000);
  const [frontageFt, setFrontageFt] = useState(120);
  const [ceilingFt, setCeilingFt] = useState(24);
  const [askingRatePerSqFtYr, setAskingRatePerSqFtYr] = useState(450);
  const [minTermMonths, setMinTermMonths] = useState(24);
  const [memberHost, setMemberHost] = useState('');
  const [hostDistrict, setHostDistrict] = useState('Illinois, IL');
  const [amenitiesText, setAmenitiesText] = useState(
    'Double-Height Solar Facade, Private Wealth Clienteling Vault, Low-Latency FX Settlement Fiber',
  );
  const [sioNote, setSioNote] = useState(
    'Member host verified; dedicated to Digital Commerce Square luxury flagship, investment banking & global exchange tenancy.',
  );
  const [publishMode, setPublishMode] = useState<SpaceStatus>('Offered');
  const [confirmedGovernance, setConfirmedGovernance] = useState(false);

  const safeSqFt = Math.max(1000, sqFt || 0);
  const safeRate = Math.max(40, askingRatePerSqFtYr || 0);
  const monthlyAsk = getMonthlyRent(safeSqFt, safeRate);
  const annualAsk = getAnnualRent(safeSqFt, safeRate);
  const projectedTotalSqFt = currentTotalSqFt + safeSqFt;

  const handleDistrictChange = (letter: string) => {
    setDistrictLetter(letter);
    setUnitCode(`DIST-${letter}-S${String(existingCount + 1).slice(-2)}`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmedGovernance) return;

    const amenities = amenitiesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const newUnit: RetailSpaceUnit = {
      id: `unit-${Date.now()}`,
      unitCode: unitCode.trim().toUpperCase() || `DIST-${districtLetter}`,
      districtLetter,
      corridorSide: inferredSide,
      title: title.trim(),
      zone,
      blockCorridor: blockCorridor.trim(),
      floorLabel: floorLabel.trim(),
      retailCategory,
      sqFt: safeSqFt,
      frontageFt: Math.max(10, frontageFt || 20),
      ceilingFt: Math.max(9, ceilingFt || 12),
      askingRatePerSqFtYr: safeRate,
      minTermMonths: Math.max(1, minTermMonths || 6),
      memberHost: memberHost.trim(),
      hostDistrict: hostDistrict.trim(),
      status: publishMode,
      amenities: amenities.length > 0 ? amenities : ['Digital Commerce Square District Access'],
      sioMandateNote: sioNote.trim(),
      imageUrl: ZONE_IMAGE_MAP[zone],
      updatedAt: '2026-12-15',
    };

    onPublishSpace(newUnit);
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#D9B471]">
          Digital Commerce Square · 10M Sq. Ft. Global Commerce District
        </div>
        <h1 className="mt-1 font-editorial text-2xl font-bold tracking-wide text-[#F4F6FB]">
          Offer Digital Commerce Square Luxury, Banking &amp; Exchange Space
        </h1>
        <p className="mt-1 text-xs text-[#94A3C4]">
          Register a multi-level podium, private wealth advisory suite, or currency exchange flagship inside Districts A–Z and publish it to the Planet America marketplace.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left Form Panels */}
        <div className="space-y-5 xl:col-span-8">
          <section className="rounded-xl border border-[#1E2B4D] bg-[#0A1124] p-5 space-y-4">
            <h2 className="border-b border-[#1E2B4D] pb-3 font-editorial text-sm font-semibold text-[#F4F6FB]">
              01 · District Assignment &amp; Institutional / Luxury Classification
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-[#94A3C4]">
                  District Letter (A–Z)
                </label>
                <select
                  value={districtLetter}
                  onChange={(e) => handleDistrictChange(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#304372] bg-[#050914] px-3 py-2 font-mono text-xs text-[#F5C451] focus:border-[#F5C451] focus:outline-none"
                >
                  {DISTRICT_LETTERS.map((l) => (
                    <option key={l} value={l}>
                      District {l} ({'ABCDEFGHIJKLM'.includes(l) ? 'West' : 'East'})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#94A3C4]">Lot / Suite Code</label>
                <input
                  type="text"
                  required
                  value={unitCode}
                  onChange={(e) => setUnitCode(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#304372] bg-[#050914] px-3 py-2 font-mono text-xs uppercase text-[#F4F6FB] focus:border-[#F5C451] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#94A3C4]">
                  Allocation Classification
                </label>
                <select
                  value={retailCategory}
                  onChange={(e) => setRetailCategory(e.target.value as RetailCategory)}
                  className="mt-1.5 w-full rounded-lg border border-[#304372] bg-[#050914] px-3 py-2 text-xs text-[#F4F6FB] focus:border-[#F5C451] focus:outline-none"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#94A3C4]">
                  Listing Headline
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. District G · Private Wealth & Sovereign FX Podium"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#304372] bg-[#050914] px-3 py-2 text-xs text-[#F4F6FB] placeholder:text-[#6C7C9E] focus:border-[#F5C451] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#94A3C4]">Corridor Segment</label>
                <select
                  value={zone}
                  onChange={(e) => setZone(e.target.value as RetailZone)}
                  className="mt-1.5 w-full rounded-lg border border-[#304372] bg-[#050914] px-3 py-2 text-xs text-[#F4F6FB] focus:border-[#F5C451] focus:outline-none"
                >
                  {RETAIL_ZONES.map((z) => (
                    <option key={z} value={z}>
                      {z}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#94A3C4]">
                  Cross-Street Span
                </label>
                <input
                  type="text"
                  required
                  value={blockCorridor}
                  onChange={(e) => setBlockCorridor(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#304372] bg-[#050914] px-3 py-2 text-xs text-[#F4F6FB] focus:border-[#F5C451] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#94A3C4]">Floor Allocation</label>
                <input
                  type="text"
                  required
                  value={floorLabel}
                  onChange={(e) => setFloorLabel(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#304372] bg-[#050914] px-3 py-2 text-xs text-[#F4F6FB] focus:border-[#F5C451] focus:outline-none"
                />
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-[#1E2B4D] bg-[#0A1124] p-5 space-y-4">
            <h2 className="border-b border-[#1E2B4D] pb-3 font-editorial text-sm font-semibold text-[#F4F6FB]">
              02 · Dimensions &amp; Rental Rate
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-[#94A3C4]">
                  Floor Area (sq. ft.)
                </label>
                <input
                  type="number"
                  min={1000}
                  step={500}
                  required
                  value={sqFt}
                  onChange={(e) => setSqFt(Number(e.target.value))}
                  className="mt-1.5 w-full rounded-lg border border-[#304372] bg-[#050914] px-3 py-2 font-mono text-xs tabular-nums text-[#F4F6FB] focus:border-[#F5C451] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#94A3C4]">
                  Asking Rate ($/sq.ft./yr)
                </label>
                <input
                  type="number"
                  min={40}
                  step={5}
                  required
                  value={askingRatePerSqFtYr}
                  onChange={(e) => setAskingRatePerSqFtYr(Number(e.target.value))}
                  className="mt-1.5 w-full rounded-lg border border-[#304372] bg-[#050914] px-3 py-2 font-mono text-xs tabular-nums text-[#F4F6FB] focus:border-[#F5C451] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#94A3C4]">
                  Min Lease Term (months)
                </label>
                <input
                  type="number"
                  min={1}
                  max={120}
                  required
                  value={minTermMonths}
                  onChange={(e) => setMinTermMonths(Number(e.target.value))}
                  className="mt-1.5 w-full rounded-lg border border-[#304372] bg-[#050914] px-3 py-2 font-mono text-xs tabular-nums text-[#F4F6FB] focus:border-[#F5C451] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#94A3C4]">
                  Frontage (linear ft)
                </label>
                <input
                  type="number"
                  min={10}
                  required
                  value={frontageFt}
                  onChange={(e) => setFrontageFt(Number(e.target.value))}
                  className="mt-1.5 w-full rounded-lg border border-[#304372] bg-[#050914] px-3 py-2 font-mono text-xs tabular-nums text-[#F4F6FB] focus:border-[#F5C451] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#94A3C4]">
                  Clear Ceiling Height (ft)
                </label>
                <input
                  type="number"
                  min={9}
                  required
                  value={ceilingFt}
                  onChange={(e) => setCeilingFt(Number(e.target.value))}
                  className="mt-1.5 w-full rounded-lg border border-[#304372] bg-[#050914] px-3 py-2 font-mono text-xs tabular-nums text-[#F4F6FB] focus:border-[#F5C451] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#94A3C4]">
                  Initial Visibility
                </label>
                <select
                  value={publishMode}
                  onChange={(e) => setPublishMode(e.target.value as SpaceStatus)}
                  className="mt-1.5 w-full rounded-lg border border-[#304372] bg-[#050914] px-3 py-2 text-xs text-[#F4F6FB] focus:border-[#F5C451] focus:outline-none"
                >
                  <option value="Offered">Offered (Live in Marketplace)</option>
                  <option value="Organizing">Organizing (Organizer Draft)</option>
                </select>
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-[#1E2B4D] bg-[#0A1124] p-5 space-y-4">
            <h2 className="border-b border-[#1E2B4D] pb-3 font-editorial text-sm font-semibold text-[#F4F6FB]">
              03 · Planet America Host &amp; Specifications
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[#94A3C4]">
                  Member Host Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. R. Caldwell"
                  value={memberHost}
                  onChange={(e) => setMemberHost(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#304372] bg-[#050914] px-3 py-2 text-xs text-[#F4F6FB] placeholder:text-[#6C7C9E] focus:border-[#F5C451] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#94A3C4]">
                  Member State District
                </label>
                <input
                  type="text"
                  required
                  value={hostDistrict}
                  onChange={(e) => setHostDistrict(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#304372] bg-[#050914] px-3 py-2 text-xs text-[#F4F6FB] focus:border-[#F5C451] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#94A3C4]">
                  Podium, Banking &amp; Exchange Specifications (comma-separated)
                </label>
                <input
                  type="text"
                  value={amenitiesText}
                  onChange={(e) => setAmenitiesText(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#304372] bg-[#050914] px-3 py-2 text-xs text-[#F4F6FB] focus:border-[#F5C451] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#94A3C4]">
                  SIO Human-Approval &amp; Compliance Note
                </label>
                <textarea
                  rows={2}
                  value={sioNote}
                  onChange={(e) => setSioNote(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#304372] bg-[#050914] px-3 py-2 text-xs text-[#F4F6FB] focus:border-[#F5C451] focus:outline-none"
                />
              </div>
            </div>
          </section>
        </div>

        {/* Right Live Math & Governance Summary */}
        <aside className="space-y-5 xl:col-span-4">
          <div className="sticky top-22 rounded-xl border border-[#F5C451]/35 bg-[#0A1124] p-5 space-y-4">
            <div className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#F5C451]">
              Live Portfolio Math · District {districtLetter} ({inferredSide})
            </div>

            <div className="overflow-hidden rounded-lg border border-[#1E2B4D]">
              <DistrictVisualCard
                variant={inferVisualVariant(ZONE_IMAGE_MAP[zone], retailCategory)}
                code={`DIST-${districtLetter}`}
                subtitle={zone}
                className="h-36 w-full"
              />
            </div>

            <div className="space-y-2.5 border-b border-[#1E2B4D] pb-4 text-xs">
              <div className="flex items-baseline justify-between">
                <span className="text-[#94A3C4]">Lot Allocation</span>
                <span className="font-mono font-semibold tabular-nums text-[#F4F6FB]">
                  {formatSqFt(safeSqFt)}
                </span>
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-[#94A3C4]">Annual Asking Rent</span>
                <span className="font-mono tabular-nums text-[#F4F6FB]">
                  {formatCurrency(annualAsk)}/yr
                </span>
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-[#94A3C4]">Monthly Rental Ask</span>
                <span className="font-mono text-base font-semibold tabular-nums text-[#F5C451]">
                  {formatCurrency(monthlyAsk)}/mo
                </span>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex items-baseline justify-between">
                <span className="text-[#94A3C4]">Current A–Z Pool</span>
                <span className="font-mono tabular-nums text-[#94A3C4]">
                  {formatSqFt(currentTotalSqFt)}
                </span>
              </div>
              <div className="flex items-baseline justify-between">
                <span className="font-medium text-[#F4F6FB]">New Corridor Total</span>
                <span className="font-mono font-semibold tabular-nums text-[#5CE0A8]">
                  {formatSqFt(projectedTotalSqFt)}
                </span>
              </div>
            </div>

            <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-[#1E2B4D] bg-[#050914] p-3 text-[11px] leading-relaxed text-[#94A3C4]">
              <input
                type="checkbox"
                checked={confirmedGovernance}
                onChange={(e) => setConfirmedGovernance(e.target.checked)}
                className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-[#F5C451]"
              />
              <span>
                I confirm this Digital Commerce Square retail, private banking, or exchange house allocation requires human member verification before binding lease execution.
              </span>
            </label>

            <div className="flex flex-col gap-2 pt-1">
              <button
                type="submit"
                disabled={!confirmedGovernance}
                className={`inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold transition-colors ${
                  confirmedGovernance
                    ? 'bg-[#F5C451] text-[#050914] hover:bg-[#FFD875]'
                    : 'cursor-not-allowed bg-[#0E1730] text-[#6C7C9E]'
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>
                  {publishMode === 'Offered'
                    ? 'Publish Lot to Marketplace'
                    : 'Save to District Organizer'}
                </span>
              </button>
              <button
                type="button"
                onClick={onCancel}
                className="w-full rounded-lg border border-[#304372] bg-[#050914] px-4 py-2 text-xs font-medium text-[#94A3C4] hover:text-white"
              >
                Back to Organizer
              </button>
            </div>

            <div className="flex items-center gap-2 text-[10px] text-[#6C7C9E]">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#5CE0A8]" />
              <span>SIO audit trail records district letter and host on save.</span>
            </div>
          </div>
        </aside>
      </form>
    </div>
  );
}
