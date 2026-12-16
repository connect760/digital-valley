import { ArrowRight, Building2, Compass, Layers, Plus, Sparkles, Store, Trees } from 'lucide-react';
import { RETAIL_ZONES, ZONE_SHORT_LABELS } from '../data/retailSpaces';
import type { DashboardView, RentalApplication, RetailSpaceUnit, RetailZone } from '../types';
import {
  computePortfolioMetrics,
  formatCurrency,
  formatSqFt,
  getMonthlyRent,
} from '../utils/format';
import { ApplicationStatusLabel, SpaceStatusLabel } from './StatusLabel';

interface OverviewViewProps {
  spaces: RetailSpaceUnit[];
  applications: RentalApplication[];
  isLoading: boolean;
  onNavigate: (view: DashboardView) => void;
  onInspectZone: (zone: RetailZone) => void;
}

export function OverviewView({
  spaces,
  applications,
  isLoading,
  onNavigate,
  onInspectZone,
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
        <div className="h-44 animate-pulse rounded-2xl border border-[#1D3566] bg-[#0B1B3A]" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-xl border border-[#1D3566] bg-[#0B1B3A]"
            />
          ))}
        </div>
        <div className="h-72 animate-pulse rounded-xl border border-[#1D3566] bg-[#0B1B3A]" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Executive Operations Hero Banner */}
      <section className="overflow-hidden rounded-2xl border border-[#D9B471]/40 bg-[#0B1B3A]">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="flex flex-col justify-between p-6 sm:p-7 lg:col-span-7">
            <div>
              <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#00B7B3]">
                Digital Valley Ecosystem · Planet America · Global Institute of People LLC, USA
              </div>
              <h1 className="mt-2 font-editorial text-2xl font-bold tracking-wide text-white sm:text-3xl">
                DIGITAL COMMERCE SQUARE — 26 Global Districts &amp; The Great Park
              </h1>
              <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-[#A7B9DC]">
                Organize and lease <strong className="text-white">10,000,000 sq. ft.</strong> of original commercial space across <strong className="text-white">26 Districts (A–M West, N–Z East; 1,000 target brands)</strong> and <strong className="text-white">70 Architectural Towers (~142,857 sq. ft. vertical lens)</strong>—anchored by the <strong className="text-[#3EECE7]">4,000,000 sq. ft. Aurelia Sanctuary Great Park</strong>.
              </p>
              <p className="mt-1.5 text-[11px] text-[#8FA4CD]">
                Original destination spanned by Meridian Solar Gate (South), Sovereign Commerce Promenade, Lumaqua Water Gardens, and Starlight Biosphere Sanctuary (North).
              </p>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('corridor-3d')}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-[#D9B471] px-4 py-2.5 text-xs font-semibold text-[#060F22] transition-colors hover:bg-[#F0D6A0]"
              >
                <Compass className="h-3.5 w-3.5" />
                <span>Open 3D Square &amp; Great Park</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('great-park')}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-[#00B7B3]/50 bg-[#060F22] px-4 py-2.5 text-xs font-medium text-[#3EECE7] transition-colors hover:bg-[#00B7B3]/10"
              >
                <Trees className="h-3.5 w-3.5" />
                <span>Great Park, 100 Shops &amp; Sky Adventure</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('park-os')}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-[#29447A] bg-[#060F22] px-3.5 py-2.5 text-xs font-medium text-white transition-colors hover:border-[#D9B471]/60 hover:text-[#F0D6A0]"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#D9B471]" />
                <span>Great Park Digital OS (25 Categories)</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('marketplace')}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#29447A] bg-[#060F22] px-3.5 py-2.5 text-xs font-medium text-white transition-colors hover:border-[#D9B471]/50"
              >
                <Store className="h-3.5 w-3.5 text-[#D9B471]" />
                <span>Commerce Market ({offeredCount})</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('offer')}
                className="inline-flex items-center gap-1.5 whitespace-nowrap px-2 py-2 text-xs font-medium text-[#A7B9DC] transition-colors hover:text-[#D9B471]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Offer lot</span>
              </button>
            </div>
          </div>

          <div className="relative min-h-[240px] border-t border-[#1D3566] bg-[#060F22] lg:col-span-5 lg:border-l lg:border-t-0">
            <img
              src="/src/assets/images/commerce_square_masterplan_1797321124034.jpg"
              referrerPolicy="no-referrer"
              alt="Digital Commerce Square of Planet America — Original Global Commerce District Masterplan"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#060F22] via-transparent to-transparent lg:bg-gradient-to-r lg:from-[#0B1B3A]/60 lg:via-transparent lg:to-transparent" />
            <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="rounded bg-[#060F22]/90 px-2 py-0.5 font-mono text-[11px] text-[#D9B471]">
                26 Districts (A–Z) · 1,000 Brands · 70 Towers
              </span>
              <span className="rounded bg-[#060F22]/90 px-2 py-0.5 font-mono text-[11px] tabular-nums text-[#3EECE7]">
                + 4M Sq. Ft. Great Park &amp; 100 Village Shops
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Primary KPI Strip */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-[#1D3566] bg-[#0B1B3A] p-4">
          <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#A7B9DC]">
            01 · Commercial District Inventory
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold tabular-nums text-white">
            {formatSqFt(metrics.totalSqFt)}
          </div>
          <p className="mt-1.5 text-xs text-[#A7B9DC]">
            Across {spaces.length} lots · avg ~384,615 sf/district · 70 Towers (~142,857 sf vertical lens)
          </p>
        </div>

        <div className="rounded-xl border border-[#1D3566] bg-[#0B1B3A] p-4">
          <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#D9B471]">
            02 · Open Luxury &amp; Exchange Lots
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#D9B471]">
            {formatSqFt(metrics.offeredSqFt)}
          </div>
          <p className="mt-1.5 text-xs text-[#A7B9DC]">
            {offeredCount} lots offered · {formatCurrency(metrics.monthlyOfferedPool)}/mo asking
          </p>
        </div>

        <div className="rounded-xl border border-[#1D3566] bg-[#0B1B3A] p-4">
          <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#00B7B3]">
            03 · Aurelia Great Park &amp; Villages
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#3EECE7]">
            4,000,000 sq. ft.
          </div>
          <p className="mt-1.5 text-xs text-[#A7B9DC]">
            8 Park Experiences · 100 Village Shops ($57,900/mo ask) · 300k sf Sky Adventure Reserve
          </p>
        </div>

        <div className="rounded-xl border border-[#1D3566] bg-[#0B1B3A] p-4">
          <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#5CE0A8]">
            04 · Committed Commerce Utilization
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#5CE0A8]">
            {utilizationPct}% ({formatSqFt(leasedAndReservedSqFt)})
          </div>
          <p className="mt-1.5 text-xs text-[#A7B9DC]">
            Annual portfolio ask: {formatCurrency(metrics.annualPortfolioValue)}
          </p>
        </div>
      </section>

      {/* Square Segment Allocation + Recent Applications */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <section className="rounded-xl border border-[#1D3566] bg-[#0B1B3A] p-5 xl:col-span-6">
          <div className="flex items-center justify-between gap-3 border-b border-[#1D3566] pb-3.5">
            <div>
              <h2 className="font-editorial text-base font-semibold text-white">
                Districts A–Z Allocation by Sector
              </h2>
              <p className="mt-0.5 text-xs text-[#A7B9DC]">
                Inspect, subdivide, or toggle luxury, investment banking &amp; exchange offers
              </p>
            </div>
            <Layers className="h-4 w-4 shrink-0 text-[#D9B471]" />
          </div>

          <div className="mt-4 space-y-4">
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
                  className="group block w-full text-left transition-opacity hover:opacity-95"
                >
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    <span className="font-medium text-white group-hover:text-[#D9B471] transition-colors">
                      {ZONE_SHORT_LABELS[zone]}
                    </span>
                    <span className="font-mono tabular-nums text-[#A7B9DC]">
                      {formatSqFt(zoneTotal)} · {zoneSpaces.length} lots
                    </span>
                  </div>
                  <div className="mt-1.5 flex h-2 w-full overflow-hidden rounded-full bg-[#060F22]">
                    {leasedPct > 0 && (
                      <div
                        className="h-full bg-[#5CE0A8]"
                        style={{ width: `${leasedPct}%` }}
                        title={`Leased: ${formatSqFt(zoneLeased)}`}
                      />
                    )}
                    {reservedPct > 0 && (
                      <div
                        className="h-full bg-[#00B7B3]"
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
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-[#8FA4CD]">
                    <span>
                      Offered:{' '}
                      <span className="font-mono tabular-nums text-[#D9B471]">
                        {formatSqFt(zoneOffered)}
                      </span>
                    </span>
                    <span>
                      Leased:{' '}
                      <span className="font-mono tabular-nums text-[#5CE0A8]">
                        {formatSqFt(zoneLeased)}
                      </span>
                    </span>
                    {zoneReserved > 0 && (
                      <span>
                        Hold:{' '}
                        <span className="font-mono tabular-nums text-[#3EECE7]">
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

        {/* Recent Institutional & Luxury Applications */}
        <section className="rounded-xl border border-[#1D3566] bg-[#0B1B3A] p-5 xl:col-span-6">
          <div className="flex items-center justify-between gap-3 border-b border-[#1D3566] pb-3.5">
            <div>
              <h2 className="font-editorial text-base font-semibold text-white">
                Institutional &amp; Luxury Lease Applications
              </h2>
              <p className="mt-0.5 text-xs text-[#A7B9DC]">
                Member requests requiring host verification or lease approval
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('applications')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#D9B471] hover:text-[#F0D6A0]"
            >
              <span>Review all</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#1D3566] text-[10px] font-mono uppercase tracking-[0.08em] text-[#8FA4CD]">
                  <th className="py-2.5 pr-3">Applicant / Brand</th>
                  <th className="py-2.5 px-2">District</th>
                  <th className="py-2.5 px-2 text-right">Sq. Ft.</th>
                  <th className="py-2.5 px-2 text-right">Monthly</th>
                  <th className="py-2.5 pl-2 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#13254B]">
                {applications.slice(0, 5).map((app) => (
                  <tr key={app.id} className="h-11">
                    <td className="py-2 pr-3">
                      <div className="font-medium text-white">{app.applicantBrand}</div>
                      <div className="text-[11px] text-[#8FA4CD]">
                        {app.applicantName} · {app.applicantDistrict}
                      </div>
                    </td>
                    <td className="py-2 px-2 font-mono text-[11px] text-[#D9B471]">
                      {app.unitCode}
                    </td>
                    <td className="py-2 px-2 text-right font-mono tabular-nums text-white">
                      {app.requestedSqFt.toLocaleString('en-US')}
                    </td>
                    <td className="py-2 px-2 text-right font-mono tabular-nums text-[#A7B9DC]">
                      {formatCurrency(app.monthlyCommitment)}
                    </td>
                    <td className="py-2 pl-2 text-right">
                      <ApplicationStatusLabel status={app.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Highlighted Open District Lots */}
          <div className="mt-4 border-t border-[#1D3566] pt-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#8FA4CD]">
                Largest Open District Podiums
              </span>
              <button
                type="button"
                onClick={() => onNavigate('organizer')}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#A7B9DC] hover:text-[#D9B471]"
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
                    className="flex items-center justify-between gap-2 rounded-lg border border-[#1D3566] bg-[#060F22] px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] text-[#D9B471]">
                          {unit.unitCode}
                        </span>
                        <SpaceStatusLabel status={unit.status} />
                      </div>
                      <div className="mt-0.5 truncate text-xs font-medium text-white">
                        {unit.title}
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="font-mono text-xs font-semibold tabular-nums text-white">
                        {unit.sqFt.toLocaleString('en-US')} sf
                      </div>
                      <div className="font-mono text-[11px] tabular-nums text-[#8FA4CD]">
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
