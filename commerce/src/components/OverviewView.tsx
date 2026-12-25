import { ArrowRight, Building2, Compass, Layers, Plus, Sparkles, Store, Trees } from 'lucide-react';
import { RETAIL_ZONES, ZONE_SHORT_LABELS } from '../data/retailSpaces';
import type { DashboardView, RentalApplication, RetailSpaceUnit, RetailZone } from '../types';
import {
  computePortfolioMetrics,
  formatCurrency,
  formatSqFt,
  getMonthlyRent,
} from '../utils/format';
import { MasterplanSchematic, NonAdditiveTooltip } from './ArchitecturalVisuals';
import { ApplicationStatusLabel, SpaceStatusLabel } from './StatusLabel';

interface OverviewViewProps {
  spaces: RetailSpaceUnit[];
  applications: RentalApplication[];
  isLoading: boolean;
  onNavigate: (view: DashboardView) => void;
  onInspectZone: (zone: RetailZone) => void;
  onOpenOfferDrawer: () => void;
  onSelectApplication: (applicationId: string) => void;
  onEnterDistrict?: (letter: string) => void;
}

export function OverviewView({
  spaces,
  applications,
  isLoading,
  onNavigate,
  onInspectZone,
  onOpenOfferDrawer,
  onSelectApplication,
  onEnterDistrict,
}: OverviewViewProps) {
  const metrics = computePortfolioMetrics(spaces);
  const offeredCount = spaces.filter((s) => s.status === 'Offered').length;
  const leasedAndReservedSqFt = metrics.leasedSqFt + metrics.reservedSqFt;
  const utilizationPct =
    metrics.totalSqFt > 0
      ? Math.round((leasedAndReservedSqFt / metrics.totalSqFt) * 100)
      : 0;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-44 animate-pulse rounded-2xl border border-[#DDCDAA] bg-[#FAF5EA]" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-xl border border-[#DDCDAA] bg-[#FAF5EA]"
            />
          ))}
        </div>
        <div className="h-72 animate-pulse rounded-xl border border-[#DDCDAA] bg-[#FAF5EA]" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Executive Operations Hero Banner with Interactive Masterplan */}
      <section className="overflow-hidden rounded-2xl border border-[#C19644]/40 bg-[#FAF5EA]">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="flex flex-col justify-between p-6 sm:p-7 lg:col-span-6">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#17635E]">
                Digital Valley Ecosystem · Planet America · Global Institute of People LLC
              </div>
              <h1 className="mt-2 font-editorial text-3xl font-semibold leading-tight tracking-wide text-[#352B20] sm:text-[36px]">
                Digital Commerce Square — 26 Global Districts &amp; The Great Park
              </h1>
              <p className="mt-3 max-w-xl text-xs leading-relaxed text-[#5C4D3A] sm:text-sm">
                Organize and lease <strong className="text-[#352B20]">10,000,000 sq. ft.</strong> across{' '}
                <strong className="text-[#352B20]">26 Districts (A–M West, N–Z East; 1,000 seats)</strong>{' '}
                and <strong className="text-[#352B20]">70 Towers</strong>{' '}
                <NonAdditiveTooltip label="~142,857 sf vertical lens" /> — anchored by the{' '}
                <strong className="text-[#17635E]">4,000,000 sq. ft. Aurelia Sanctuary Park</strong>.
              </p>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => onNavigate('corridor-3d')}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-[#D9B471] px-4 py-2.5 text-xs font-semibold text-[#352B20] transition-colors hover:bg-[#F0D6A0]"
              >
                <Compass className="h-3.5 w-3.5" />
                <span>Open 3D Square &amp; Park</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('great-park')}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-[#A17127]/50 bg-[#FCFAF4] px-3.5 py-2.5 text-xs font-medium text-[#17635E] transition-colors hover:bg-[#F1D18A]/10"
              >
                <Trees className="h-3.5 w-3.5" />
                <span>Great Park (100 Shops)</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('park-os')}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] px-3.5 py-2.5 text-xs font-medium text-[#352B20] transition-colors hover:border-[#C19644]/60"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#765211]" />
                <span>Digital OS (25)</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('marketplace')}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] px-3.5 py-2.5 text-xs font-medium text-[#352B20] transition-colors hover:border-[#C19644]/50"
              >
                <Store className="h-3.5 w-3.5 text-[#765211]" />
                <span>Market ({offeredCount})</span>
              </button>
              <button
                type="button"
                onClick={onOpenOfferDrawer}
                className="inline-flex items-center gap-1 whitespace-nowrap px-2 py-2 text-xs font-medium text-[#765211] transition-colors hover:text-[#765211]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Offer lot</span>
              </button>
            </div>
          </div>

          <div className="min-h-[290px] border-t border-[#DDCDAA] bg-[#FCFAF4] lg:col-span-6 lg:border-l lg:border-t-0">
            <MasterplanSchematic
              compact
              onSelectDistrict={(letter, side) => {
                if (onEnterDistrict) onEnterDistrict(letter);
                else onInspectZone(side === 'West' ? RETAIL_ZONES[0] : RETAIL_ZONES[2]);
              }}
            />
          </div>
        </div>
      </section>

      {/* Primary KPI Strip (strict single-line metrics) */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#5C4D3A]">
              01 · District Inventory
            </span>
            <NonAdditiveTooltip label="Single pool" />
          </div>
          <div className="mt-2 font-mono text-xl font-semibold tabular-nums whitespace-nowrap text-[#352B20] xl:text-2xl">
            {formatSqFt(metrics.totalSqFt)}
          </div>
          <p className="mt-1.5 truncate text-[11px] text-[#5C4D3A]" title="Across 26 districts · avg ~384,615 sf/district · 70 Towers vertical lens">
            {spaces.length} lots · avg ~384,615 sf/district
          </p>
        </div>

        <div className="rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-4">
          <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#765211]">
            02 · Open District Lots
          </div>
          <div className="mt-2 font-mono text-xl font-semibold tabular-nums whitespace-nowrap text-[#765211] xl:text-2xl">
            {formatSqFt(metrics.offeredSqFt)}
          </div>
          <p className="mt-1.5 truncate text-[11px] text-[#5C4D3A]">
            {offeredCount} lots · {formatCurrency(metrics.monthlyOfferedPool)}/mo asking
          </p>
        </div>

        <div className="rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-4">
          <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#17635E]">
            03 · Aurelia Great Park
          </div>
          <div className="mt-2 font-mono text-xl font-semibold tabular-nums whitespace-nowrap text-[#17635E] xl:text-2xl">
            4,000,000 sf
          </div>
          <p className="mt-1.5 truncate text-[11px] text-[#5C4D3A]">
            100 Village Shops · 80k sf net retail
          </p>
        </div>

        <div className="rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-4">
          <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#17635E]">
            04 · Committed Utilization
          </div>
          <div className="mt-2 font-mono text-[18px] font-semibold tabular-nums whitespace-nowrap text-[#17635E] xl:text-[20px]">
            {utilizationPct}% ({formatSqFt(leasedAndReservedSqFt)})
          </div>
          <p className="mt-1.5 truncate text-[11px] text-[#5C4D3A]">
            Annual ask: {formatCurrency(metrics.annualPortfolioValue)}
          </p>
        </div>
      </section>

      {/* Square Segment Allocation + Recent Applications */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <section className="rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-5 xl:col-span-6">
          <div className="flex items-center justify-between gap-3 border-b border-[#DDCDAA] pb-3.5">
            <div>
              <h2 className="font-editorial text-xl font-semibold text-[#352B20]">
                Districts A–Z Allocation by Sector
              </h2>
              <p className="mt-0.5 text-xs text-[#5C4D3A]">
                Inspect, subdivide, or toggle flagship &amp; exchange offers
              </p>
            </div>
            <Layers className="h-4 w-4 shrink-0 text-[#765211]" />
          </div>

          <div className="mt-4 divide-y divide-[#DDCDAA]">
            {RETAIL_ZONES.map((zone) => {
              const zoneSpaces = spaces.filter((u) => u.zone === zone);
              const zoneTotal = zoneSpaces.reduce((s, u) => s + u.sqFt, 0);
              const zoneOffered = zoneSpaces
                .filter((u) => u.status === 'Offered')
                .reduce((s, u) => s + u.sqFt, 0);
              const zoneLeased = zoneSpaces
                .filter((u) => u.status === 'Leased')
                .reduce((s, u) => s + u.sqFt, 0);
              const zoneReserved = zoneSpaces
                .filter((u) => u.status === 'Reserved')
                .reduce((s, u) => s + u.sqFt, 0);

              const offeredPct = zoneTotal > 0 ? (zoneOffered / zoneTotal) * 100 : 0;
              const leasedPct = zoneTotal > 0 ? (zoneLeased / zoneTotal) * 100 : 0;
              const reservedPct = zoneTotal > 0 ? (zoneReserved / zoneTotal) * 100 : 0;

              return (
                <button
                  key={zone}
                  type="button"
                  onClick={() => onInspectZone(zone)}
                  className="group block w-full py-3.5 first:pt-1 last:pb-1 text-left transition-opacity hover:opacity-95"
                >
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    <span className="font-medium text-[#352B20] transition-colors group-hover:text-[#765211]">
                      {ZONE_SHORT_LABELS[zone]}
                    </span>
                    <span className="font-mono tabular-nums whitespace-nowrap text-[#352B20]">
                      {formatSqFt(zoneTotal)} · {zoneSpaces.length} lots
                    </span>
                  </div>
                  <div className="mt-2 flex h-2.5 w-full overflow-hidden rounded-full border border-[#DDCDAA] bg-[#FCFAF4]">
                    {leasedPct > 0 && (
                      <div
                        className="h-full bg-[#BFE3D6]"
                        style={{ width: `${leasedPct}%` }}
                        title={`Leased: ${formatSqFt(zoneLeased)}`}
                      />
                    )}
                    {reservedPct > 0 && (
                      <div
                        className="h-full bg-[#F1D18A]"
                        style={{ width: `${reservedPct}%` }}
                        title={`Reserved: ${formatSqFt(zoneReserved)}`}
                      />
                    )}
                    {offeredPct > 0 && (
                      <div
                        className="h-full bg-[#D9B471]"
                        style={{ width: `${offeredPct}%` }}
                        title={`Offered: ${formatSqFt(zoneOffered)}`}
                      />
                    )}
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-0.5 text-[11px] text-[#5C4D3A]">
                    <span>
                      Offered:{' '}
                      <span className="font-mono tabular-nums text-[#765211]">
                        {formatSqFt(zoneOffered)} ({Math.round(offeredPct)}%)
                      </span>
                    </span>
                    <span>
                      Leased:{' '}
                      <span className="font-mono tabular-nums text-[#17635E]">
                        {formatSqFt(zoneLeased)} ({Math.round(leasedPct)}%)
                      </span>
                    </span>
                    {zoneReserved > 0 && (
                      <span>
                        Hold:{' '}
                        <span className="font-mono tabular-nums text-[#17635E]">
                          {formatSqFt(zoneReserved)}
                        </span>
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Clickable Recent Institutional & Luxury Applications */}
        <section className="rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-5 xl:col-span-6">
          <div className="flex items-center justify-between gap-3 border-b border-[#DDCDAA] pb-3.5">
            <div>
              <h2 className="font-editorial text-xl font-semibold text-[#352B20]">
                Institutional &amp; Luxury Lease Applications
              </h2>
              <p className="mt-0.5 text-xs text-[#5C4D3A]">
                Click any row to open the D-2 review drawer
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('applications')}
              className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-medium text-[#765211] hover:text-[#765211]"
            >
              <span>Review all</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#DDCDAA] font-mono text-[10px] uppercase tracking-[0.08em] text-[#5C4D3A]">
                  <th className="py-2.5 pr-3">Applicant / Brand</th>
                  <th className="py-2.5 px-2">District</th>
                  <th className="py-2.5 px-2 text-right">Sq. Ft.</th>
                  <th className="py-2.5 px-2 text-right">Monthly</th>
                  <th className="py-2.5 pl-2 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDCDAA]">
                {applications.slice(0, 5).map((app) => (
                  <tr
                    key={app.id}
                    onClick={() => onSelectApplication(app.id)}
                    className="h-12 cursor-pointer transition-colors hover:bg-[#F3E9D3]"
                  >
                    <td className="py-2 pr-3">
                      <div className="font-medium text-[#352B20]">{app.applicantBrand}</div>
                      <div className="text-[11px] text-[#5C4D3A]">
                        {app.applicantName} · {app.applicantDistrict}
                      </div>
                    </td>
                    <td className="py-2 px-2 font-mono text-[11px] whitespace-nowrap text-[#765211]">
                      {app.unitCode}
                    </td>
                    <td className="py-2 px-2 text-right font-mono tabular-nums whitespace-nowrap text-[#352B20]">
                      {app.requestedSqFt.toLocaleString('en-US')}
                    </td>
                    <td className="py-2 px-2 text-right font-mono tabular-nums whitespace-nowrap text-[#5C4D3A]">
                      {formatCurrency(app.monthlyCommitment)}
                    </td>
                    <td className="py-2 pl-2 text-right whitespace-nowrap">
                      <ApplicationStatusLabel status={app.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Highlighted Open District Lots */}
          <div className="mt-4 border-t border-[#DDCDAA] pt-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#5C4D3A]">
                Largest Open District Podiums
              </span>
              <button
                type="button"
                onClick={() => onNavigate('organizer')}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#5C4D3A] hover:text-[#765211]"
              >
                <Building2 className="h-3.5 w-3.5" />
                <span>Open Organizer →</span>
              </button>
            </div>
            <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {spaces
                .filter((s) => s.status === 'Offered')
                .sort((a, b) => b.sqFt - a.sqFt)
                .slice(0, 2)
                .map((unit) => (
                  <div
                    key={unit.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] text-[#765211]">
                          {unit.unitCode}
                        </span>
                        <SpaceStatusLabel status={unit.status} />
                      </div>
                      <div className="mt-0.5 truncate text-xs font-medium text-[#352B20]">
                        {unit.title}
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="font-mono text-xs font-semibold tabular-nums whitespace-nowrap text-[#352B20]">
                        {unit.sqFt.toLocaleString('en-US')} sf
                      </div>
                      <div className="font-mono text-[11px] tabular-nums whitespace-nowrap text-[#5C4D3A]">
                        {formatCurrency(getMonthlyRent(unit.sqFt, unit.askingRatePerSqFtYr))}/mo
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
