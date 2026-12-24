import { useMemo, useState } from 'react';
import { ArrowUpRight, Search, ShieldCheck, X } from 'lucide-react';
import { RETAIL_ZONES, ZONE_SHORT_LABELS } from '../data/retailSpaces';
import type { RentalApplication, RetailSpaceUnit, RetailZone } from '../types';
import { formatCurrency, formatSqFt, getMonthlyRent } from '../utils/format';
import { DistrictVisualCard, inferVisualVariant } from './ArchitecturalVisuals';
import { SpaceStatusLabel } from './StatusLabel';

interface MarketplaceViewProps {
  spaces: RetailSpaceUnit[];
  onSubmitApplication: (application: RentalApplication) => void;
  onEnterDistrict?: (letter: string) => void;
}

type SizeBracket = 'all' | 'under200' | '200to385' | 'over385';

export function MarketplaceView({
  spaces,
  onSubmitApplication,
  onEnterDistrict,
}: MarketplaceViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [zoneFilter, setZoneFilter] = useState<'All' | RetailZone>('All');
  const [sizeBracket, setSizeBracket] = useState<SizeBracket>('all');
  const [includeReserved, setIncludeReserved] = useState(true);
  const [selectedUnit, setSelectedUnit] = useState<RetailSpaceUnit | null>(null);

  const [applicantName, setApplicantName] = useState('');
  const [applicantBrand, setApplicantBrand] = useState('');
  const [applicantDistrict, setApplicantDistrict] = useState('Illinois, IL');
  const [requestedSqFt, setRequestedSqFt] = useState<number>(0);
  const [termMonths, setTermMonths] = useState<number>(12);
  const [proposedUse, setProposedUse] = useState('');

  const marketplaceSpaces = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return spaces.filter((u) => {
      if (u.status === 'Leased' || u.status === 'Organizing') return false;
      if (!includeReserved && u.status === 'Reserved') return false;
      if (zoneFilter !== 'All' && u.zone !== zoneFilter) return false;
      if (sizeBracket === 'under200' && u.sqFt >= 200000) return false;
      if (sizeBracket === '200to385' && (u.sqFt < 200000 || u.sqFt > 385000)) return false;
      if (sizeBracket === 'over385' && u.sqFt <= 385000) return false;

      if (!q) return true;
      return (
        u.unitCode.toLowerCase().includes(q) ||
        u.districtLetter.toLowerCase() === q ||
        u.title.toLowerCase().includes(q) ||
        u.blockCorridor.toLowerCase().includes(q) ||
        u.retailCategory.toLowerCase().includes(q)
      );
    });
  }, [spaces, includeReserved, zoneFilter, sizeBracket, searchQuery]);

  const openUnitModal = (unit: RetailSpaceUnit) => {
    setSelectedUnit(unit);
    setRequestedSqFt(unit.sqFt);
    setTermMonths(unit.minTermMonths);
    setProposedUse(`${unit.retailCategory} flagship & client suite`);
  };

  const handleApplicationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUnit) return;
    const clampedSqFt = Math.max(10000, Math.min(selectedUnit.sqFt, requestedSqFt || selectedUnit.sqFt));

    const newApp: RentalApplication = {
      id: `app-${Date.now()}`,
      unitId: selectedUnit.id,
      unitCode: selectedUnit.unitCode,
      unitTitle: selectedUnit.title,
      requestedSqFt: clampedSqFt,
      applicantName: applicantName.trim(),
      applicantBrand: applicantBrand.trim(),
      applicantDistrict: applicantDistrict.trim(),
      proposedUse: proposedUse.trim(),
      termMonths: Math.max(selectedUnit.minTermMonths, termMonths),
      proposedRatePerSqFtYr: selectedUnit.askingRatePerSqFtYr,
      monthlyCommitment: getMonthlyRent(clampedSqFt, selectedUnit.askingRatePerSqFtYr),
      submittedAt: '2026-12-14 14:30',
      status: 'Pending Review',
      sioCheckSummary:
        clampedSqFt < selectedUnit.sqFt
          ? `Partial-district request (${clampedSqFt.toLocaleString('en-US')} of ${selectedUnit.sqFt.toLocaleString('en-US')} sq. ft.) · Subdivide on approval`
          : `Full District ${selectedUnit.districtLetter} luxury/banking/exchange request queued for host review`,
    };

    onSubmitApplication(newApp);
    setSelectedUnit(null);
    setApplicantName('');
    setApplicantBrand('');
    setProposedUse('');
  };

  const totalDisplayedSqFt = marketplaceSpaces.reduce((s, u) => s + u.sqFt, 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#F5C451]">
            10,000,000 Sq. Ft. Masterplan · Districts A–Z &amp; 70 Towers
          </div>
          <h1 className="mt-1 font-editorial text-2xl font-bold tracking-wide text-[#F4F6FB]">
            Luxury, Investment Banking &amp; Exchange Marketplace
          </h1>
          <p className="mt-1 text-xs text-[#94A3C4]">
            Browse multi-level luxury flagships, private wealth suites, and global currency exchange podiums offered across Districts A–Z.
          </p>
        </div>

        <div className="text-right text-xs">
          <div className="font-mono text-lg font-semibold tabular-nums text-[#F5C451]">
            {formatSqFt(totalDisplayedSqFt)}
          </div>
          <div className="text-[11px] text-[#6C7C9E]">
            {marketplaceSpaces.length} Digital Commerce Square allocations matching filters
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-[#1E2B4D] bg-[#0A1124] p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6C7C9E]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search District A–Z, street span, banking or luxury house..."
              className="w-full rounded-lg border border-[#1E2B4D] bg-[#050914] py-2 pl-9 pr-3 text-xs text-[#F4F6FB] placeholder:text-[#6C7C9E] focus:border-[#F5C451] focus:outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={zoneFilter}
              onChange={(e) => setZoneFilter(e.target.value as 'All' | RetailZone)}
              className="w-full rounded-lg border border-[#1E2B4D] bg-[#050914] px-3 py-2 text-xs text-[#F4F6FB] focus:border-[#F5C451] focus:outline-none"
            >
              <option value="All">All Corridor Segments</option>
              {RETAIL_ZONES.map((z) => (
                <option key={z} value={z}>
                  {ZONE_SHORT_LABELS[z]}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={sizeBracket}
              onChange={(e) => setSizeBracket(e.target.value as SizeBracket)}
              className="w-full rounded-lg border border-[#1E2B4D] bg-[#050914] px-3 py-2 text-xs text-[#F4F6FB] focus:border-[#F5C451] focus:outline-none"
            >
              <option value="all">Any Size</option>
              <option value="under200">Under 200k sq. ft.</option>
              <option value="200to385">200k–385k sq. ft.</option>
              <option value="over385">385k+ sq. ft.</option>
            </select>
          </div>

          <label className="flex items-center justify-start md:justify-end gap-2 text-xs text-[#94A3C4] md:col-span-2 cursor-pointer">
            <input
              type="checkbox"
              checked={includeReserved}
              onChange={(e) => setIncludeReserved(e.target.checked)}
              className="h-3.5 w-3.5 accent-[#F5C451]"
            />
            <span>Show Holds</span>
          </label>
        </div>
      </div>

      {/* Marketplace Cards */}
      {marketplaceSpaces.length === 0 ? (
        <div className="rounded-xl border border-[#1E2B4D] bg-[#0A1124] px-6 py-14 text-center">
          <p className="font-editorial text-base font-semibold text-[#F4F6FB]">
            No offered District lots match these filters
          </p>
          <p className="mt-1 text-xs text-[#94A3C4]">
            Widen your size bracket or segment filter to inspect available luxury flagships, investment banks, and exchange podiums.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setZoneFilter('All');
              setSizeBracket('all');
              setIncludeReserved(true);
            }}
            className="mt-4 rounded-lg border border-[#304372] bg-[#0E1730] px-4 py-2 text-xs font-medium text-[#F4F6FB] hover:border-[#F5C451]/60"
          >
            Reset Marketplace Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {marketplaceSpaces.map((unit) => {
            const monthly = getMonthlyRent(unit.sqFt, unit.askingRatePerSqFtYr);
            return (
              <article
                key={unit.id}
                className="flex flex-col justify-between overflow-hidden rounded-xl border border-[#1E2B4D] bg-[#0A1124] transition-colors hover:border-[#F5C451]/45"
              >
                <div>
                  <div className="relative h-44 overflow-hidden border-b border-[#1E2B4D]">
                    <DistrictVisualCard
                      variant={inferVisualVariant(unit.imageUrl, unit.retailCategory)}
                      code={unit.unitCode}
                      subtitle={unit.retailCategory}
                      className="h-full w-full"
                    />
                    <div className="absolute left-3 top-3">
                      {onEnterDistrict && (
                        <button
                          type="button"
                          onClick={() => onEnterDistrict(unit.districtLetter)}
                          className="rounded-md border border-[#D9B471]/60 bg-[#050C1B]/88 px-2.5 py-1 font-mono text-[10px] font-semibold text-[#F0D6A0] backdrop-blur-xs transition-colors hover:bg-[#D9B471] hover:text-[#050C1B]"
                        >
                          Step Inside →
                        </button>
                      )}
                    </div>
                    <div className="absolute right-3 top-3 rounded-md bg-[#060F22]/85 px-2 py-1 backdrop-blur-xs">
                      <SpaceStatusLabel status={unit.status} />
                    </div>
                  </div>

                  <div className="p-5">
                    <h2 className="font-display text-base font-semibold text-[#F4F6FB]">
                      {unit.title}
                    </h2>
                    <p className="mt-1 text-xs text-[#94A3C4]">
                      {unit.blockCorridor} · {unit.retailCategory}
                    </p>

                    <div className="mt-4 grid grid-cols-3 gap-3 border-y border-[#1E2B4D] py-3 text-xs">
                      <div>
                        <div className="text-[10px] text-[#6C7C9E]">Floor Area</div>
                        <div className="mt-0.5 font-mono font-semibold tabular-nums text-[#F4F6FB]">
                          {unit.sqFt.toLocaleString('en-US')} sf
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-[#6C7C9E]">Frontage</div>
                        <div className="mt-0.5 font-mono tabular-nums text-[#94A3C4]">
                          {unit.frontageFt} ft
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-[#6C7C9E]">Annual Rate</div>
                        <div className="mt-0.5 font-mono tabular-nums text-[#94A3C4]">
                          ${unit.askingRatePerSqFtYr}/sf
                        </div>
                      </div>
                    </div>

                    <p className="mt-3 text-[11px] leading-relaxed text-[#6C7C9E]">
                      {unit.brandTarget ? `Target: ${unit.brandTarget} brands · ` : ''}
                      {unit.amenities.join(' · ')}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-[#1E2B4D] bg-[#050914] px-5 py-3.5">
                  <div>
                    <div className="font-mono text-sm font-semibold tabular-nums text-[#F4F6FB]">
                      {formatCurrency(monthly)}
                      <span className="text-[11px] font-normal text-[#6C7C9E]">/mo</span>
                    </div>
                    <div className="text-[10px] text-[#6C7C9E]">
                      Host: {unit.memberHost} · Min {unit.minTermMonths} mo
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => openUnitModal(unit)}
                    className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#F5C451] px-3.5 py-2 text-xs font-semibold text-[#050914] transition-colors hover:bg-[#FFD875]"
                  >
                    <span>Request Allocation</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Rental Application Modal */}
      {selectedUnit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleApplicationSubmit}
            role="dialog"
            aria-modal="true"
            aria-labelledby="request-rental-title"
            className="w-full max-w-xl rounded-2xl border border-[#F5C451]/40 bg-[#0A1124] shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#1E2B4D] px-6 py-4">
              <div>
                <div className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#F5C451]">
                  Lease Inquiry · District {selectedUnit.districtLetter} ({selectedUnit.unitCode})
                </div>
                <h2
                  id="request-rental-title"
                  className="mt-1 font-editorial text-lg font-semibold text-[#F4F6FB]"
                >
                  {selectedUnit.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedUnit(null)}
                className="rounded-lg p-1.5 text-[#94A3C4] hover:bg-[#0E1730] hover:text-white"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[70vh] space-y-4 overflow-y-auto p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#1E2B4D] bg-[#050914] px-4 py-3 text-xs">
                <span className="text-[#94A3C4]">
                  Available: <strong className="font-mono text-[#F4F6FB]">{formatSqFt(selectedUnit.sqFt)}</strong> · ${selectedUnit.askingRatePerSqFtYr}/sq.ft./yr
                </span>
                <span className="font-mono font-semibold text-[#F5C451]">
                  Est. {formatCurrency(getMonthlyRent(requestedSqFt || selectedUnit.sqFt, selectedUnit.askingRatePerSqFtYr))}/mo
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-[#94A3C4]">
                    Member Contact Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Jordan Mercer"
                    value={applicantName}
                    onChange={(e) => setApplicantName(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-[#304372] bg-[#050914] px-3 py-2 text-xs text-[#F4F6FB] focus:border-[#F5C451] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#94A3C4]">
                    Institution, Brand or Exchange House
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Sterling Meridian Capital / Maison Mercer"
                    value={applicantBrand}
                    onChange={(e) => setApplicantBrand(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-[#304372] bg-[#050914] px-3 py-2 text-xs text-[#F4F6FB] focus:border-[#F5C451] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#94A3C4]">
                    Planet America State District
                  </label>
                  <input
                    type="text"
                    required
                    value={applicantDistrict}
                    onChange={(e) => setApplicantDistrict(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-[#304372] bg-[#050914] px-3 py-2 text-xs text-[#F4F6FB] focus:border-[#F5C451] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#94A3C4]">
                    Requested Sq. Ft. (10,000 – {selectedUnit.sqFt.toLocaleString('en-US')})
                  </label>
                  <input
                    type="number"
                    min={10000}
                    max={selectedUnit.sqFt}
                    step={1000}
                    required
                    value={requestedSqFt}
                    onChange={(e) => setRequestedSqFt(Number(e.target.value))}
                    className="mt-1.5 w-full rounded-lg border border-[#304372] bg-[#050914] px-3 py-2 font-mono text-xs tabular-nums text-[#F4F6FB] focus:border-[#F5C451] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#94A3C4]">
                    Lease Term (Min {selectedUnit.minTermMonths} mo)
                  </label>
                  <input
                    type="number"
                    min={selectedUnit.minTermMonths}
                    max={120}
                    required
                    value={termMonths}
                    onChange={(e) => setTermMonths(Number(e.target.value))}
                    className="mt-1.5 w-full rounded-lg border border-[#304372] bg-[#050914] px-3 py-2 font-mono text-xs tabular-nums text-[#F4F6FB] focus:border-[#F5C451] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#94A3C4]">
                    Proposed Luxury, Banking or Exchange Use
                  </label>
                  <input
                    type="text"
                    required
                    value={proposedUse}
                    onChange={(e) => setProposedUse(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-[#304372] bg-[#050914] px-3 py-2 text-xs text-[#F4F6FB] focus:border-[#F5C451] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-start gap-2.5 rounded-lg border border-[#1E2B4D] bg-[#050914] p-3 text-[11px] text-[#94A3C4]">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#5CE0A8]" />
                <span>
                  {selectedUnit.sioMandateNote} Submitting this request routes to the member host for approval—no automatic lease commitment is executed without sign-off.
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-[#1E2B4D] px-6 py-4">
              <button
                type="button"
                onClick={() => setSelectedUnit(null)}
                className="rounded-lg border border-[#304372] bg-[#050914] px-4 py-2 text-xs font-medium text-[#94A3C4] hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#F5C451] px-4 py-2 text-xs font-semibold text-[#050914] hover:bg-[#FFD875]"
              >
                Submit Allocation Application
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
