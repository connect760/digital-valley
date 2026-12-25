import { useMemo, useState } from 'react';
import {
  LayoutGrid,
  Pencil,
  Plus,
  Scissors,
  Search,
  Sparkles,
  Table2,
  ToggleLeft,
  ToggleRight,
} from 'lucide-react';
import { RETAIL_ZONES, ZONE_SHORT_LABELS } from '../data/retailSpaces';
import type { RetailSpaceUnit, RetailZone, SpaceStatus } from '../types';
import { formatCurrency, formatSqFt, getMonthlyRent } from '../utils/format';
import { AssetCatalogPanel } from './AssetCatalogPanel';
import { EditSpaceModal, SubdivideSpaceModal } from './SpaceModals';
import { SpaceStatusLabel } from './StatusLabel';

interface SpaceOrganizerViewProps {
  spaces: RetailSpaceUnit[];
  initialZoneFilter: RetailZone | 'All';
  onClearInitialZoneFilter: () => void;
  onToggleOfferStatus: (unitId: string) => void;
  onSubdivideSpace: (
    unitId: string,
    suiteASqFt: number,
    suiteAStatus: SpaceStatus,
    suiteBStatus: SpaceStatus,
  ) => void;
  onUpdateSpace: (updated: RetailSpaceUnit) => void;
  onOpenOfferForm: () => void;
}

const STATUS_TABS: ('All' | SpaceStatus)[] = [
  'All',
  'Offered',
  'Organizing',
  'Reserved',
  'Leased',
];

export function SpaceOrganizerView({
  spaces,
  initialZoneFilter,
  onClearInitialZoneFilter,
  onToggleOfferStatus,
  onSubdivideSpace,
  onUpdateSpace,
  onOpenOfferForm,
}: SpaceOrganizerViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [zoneFilter, setZoneFilter] = useState<'All' | RetailZone>(initialZoneFilter);
  const [sideFilter, setSideFilter] = useState<'All' | 'West' | 'East'>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | SpaceStatus>('All');
  const [layoutMode, setLayoutMode] = useState<'table' | 'blocks' | 'studio'>('table');
  const [subdividingUnit, setSubdividingUnit] = useState<RetailSpaceUnit | null>(null);
  const [editingUnit, setEditingUnit] = useState<RetailSpaceUnit | null>(null);

  const filteredSpaces = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return spaces.filter((u) => {
      if (zoneFilter !== 'All' && u.zone !== zoneFilter) return false;
      if (sideFilter !== 'All' && u.corridorSide !== sideFilter) return false;
      if (statusFilter !== 'All' && u.status !== statusFilter) return false;
      if (!q) return true;
      return (
        u.unitCode.toLowerCase().includes(q) ||
        u.districtLetter.toLowerCase() === q ||
        u.title.toLowerCase().includes(q) ||
        u.blockCorridor.toLowerCase().includes(q) ||
        u.memberHost.toLowerCase().includes(q) ||
        u.retailCategory.toLowerCase().includes(q)
      );
    });
  }, [spaces, searchQuery, zoneFilter, sideFilter, statusFilter]);

  const filteredSqFt = useMemo(
    () => filteredSpaces.reduce((sum, u) => sum + u.sqFt, 0),
    [filteredSpaces],
  );

  const resetFilters = () => {
    setSearchQuery('');
    setZoneFilter('All');
    setSideFilter('All');
    setStatusFilter('All');
    onClearInitialZoneFilter();
  };

  return (
    <div className="space-y-5">
      {/* Section Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#765211]">
            Digital Commerce Square · 26 Global Districts (A–Z)
          </div>
          <h1 className="mt-1 font-editorial text-2xl font-bold tracking-wide text-[#352B20]">
            District Organizer &amp; Floorplate Subdivision
          </h1>
          <p className="mt-1 text-xs text-[#5C4D3A]">
            Organize the 10,000,000 sq. ft. corridor across 26 themed Districts (A–M West, N–Z East · 1,000 brand positions), subdivide lots, and publish offers.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="inline-flex rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] p-0.5">
            <button
              type="button"
              onClick={() => setLayoutMode('table')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                layoutMode === 'table'
                  ? 'bg-[#F5C451] text-[#352B20]'
                  : 'text-[#5C4D3A] hover:text-[#352B20]'
              }`}
            >
              <Table2 className="h-3.5 w-3.5" />
              <span>Ledger</span>
            </button>
            <button
              type="button"
              onClick={() => setLayoutMode('blocks')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                layoutMode === 'blocks'
                  ? 'bg-[#F5C451] text-[#352B20]'
                  : 'text-[#5C4D3A] hover:text-[#352B20]'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span>Segment Plan</span>
            </button>
            <button
              type="button"
              onClick={() => setLayoutMode('studio')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                layoutMode === 'studio'
                  ? 'bg-[#F1D18A] text-[#352B20]'
                  : 'text-[#5C4D3A] hover:text-[#352B20]'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>3D Studio &amp; Assets</span>
            </button>
          </div>
        </div>
      </div>

      {layoutMode === 'studio' ? (
        <AssetCatalogPanel spaces={spaces} />
      ) : (
        <>
      {/* Filter Toolbar */}
      <div className="rounded-xl border border-[#DDCDAA] bg-[#FCFAF4] p-4 space-y-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-col gap-3 sm:flex-row">
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7A6A54]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search District A–Z, theme, street span, or host..."
                className="w-full rounded-lg border border-[#DDCDAA] bg-[#FFFEFA] py-2 pl-9 pr-3 text-xs text-[#352B20] placeholder:text-[#7A6A54] focus:border-[#C19644] focus:outline-none"
              />
            </div>

            <select
              value={zoneFilter}
              onChange={(e) => {
                setZoneFilter(e.target.value as 'All' | RetailZone);
                onClearInitialZoneFilter();
              }}
              aria-label="Filter by Corridor Sector"
              className="rounded-lg border border-[#DDCDAA] bg-[#FFFEFA] px-3 py-2 text-xs text-[#352B20] focus:border-[#C19644] focus:outline-none"
            >
              <option value="All">All 5 Corridor Segments</option>
              {RETAIL_ZONES.map((z) => (
                <option key={z} value={z}>
                  {z}
                </option>
              ))}
            </select>

            <select
              value={sideFilter}
              onChange={(e) => setSideFilter(e.target.value as 'All' | 'West' | 'East')}
              aria-label="Filter by Corridor Side"
              className="rounded-lg border border-[#DDCDAA] bg-[#FFFEFA] px-3 py-2 text-xs text-[#352B20] focus:border-[#C19644] focus:outline-none"
            >
              <option value="All">Both Sides (A–Z)</option>
              <option value="West">West Side (A–M)</option>
              <option value="East">East Side (N–Z)</option>
            </select>
          </div>

          <div className="flex items-center gap-3 text-xs text-[#5C4D3A]">
            <span>
              Showing{' '}
              <span className="font-mono font-semibold tabular-nums text-[#352B20]">
                {filteredSpaces.length}
              </span>{' '}
              lots
            </span>
            <span className="text-[#7A6A54]">·</span>
            <span className="font-mono font-semibold tabular-nums text-[#765211]">
              {formatSqFt(filteredSqFt)}
            </span>
          </div>
        </div>

        {/* Status Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#DDCDAA] pt-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {STATUS_TABS.map((tab) => {
              const count =
                tab === 'All'
                  ? spaces.length
                  : spaces.filter((s) => s.status === tab).length;
              const isActive = statusFilter === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusFilter(tab)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    isActive
                      ? 'border border-[#C19644]/40 bg-[#FAF5EA] text-[#765211]'
                      : 'text-[#5C4D3A] hover:bg-[#FAF5EA] hover:text-[#352B20]'
                  }`}
                >
                  <span>{tab}</span>
                  <span className="font-mono text-[10px] tabular-nums text-[#7A6A54]">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {(searchQuery || zoneFilter !== 'All' || sideFilter !== 'All' || statusFilter !== 'All') && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-medium text-[#765211] hover:text-[#765211]"
            >
              Clear Filters
            </button>
          )}
        </div>
      </div>

      {/* Empty State */}
      {filteredSpaces.length === 0 ? (
        <div className="rounded-xl border border-[#DDCDAA] bg-[#FCFAF4] px-6 py-14 text-center">
          <p className="font-editorial text-base font-semibold text-[#352B20]">
            No Digital Commerce Square Districts match this filter
          </p>
          <p className="mx-auto mt-1.5 max-w-md text-xs text-[#5C4D3A]">
            Adjust your segment, side, status, or search terms—or register a new retail or showroom suite.
          </p>
          <div className="mt-5 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={resetFilters}
              className="rounded-lg border border-[#DDCDAA] bg-[#FAF5EA] px-4 py-2 text-xs font-medium text-[#352B20] hover:border-[#C19644]/50"
            >
              Clear Filters
            </button>
            <button
              type="button"
              onClick={onOpenOfferForm}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#F5C451] px-4 py-2 text-xs font-semibold text-[#352B20] hover:bg-[#FFD875]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Offer District Space</span>
            </button>
          </div>
        </div>
      ) : layoutMode === 'table' ? (
        /* High-Density District Ledger Table */
        <div className="overflow-hidden rounded-xl border border-[#DDCDAA] bg-[#FCFAF4]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#DDCDAA] bg-[#FFFEFA] font-mono text-[10px] uppercase tracking-[0.08em] text-[#7A6A54]">
                  <th className="py-3 pl-4 pr-3">District</th>
                  <th className="py-3 px-3">Official District &amp; Allocation</th>
                  <th className="py-3 px-3">Segment / Host</th>
                  <th className="py-3 px-3 text-right">Area (sq. ft.)</th>
                  <th className="py-3 px-3 text-right">Rate / sf / yr</th>
                  <th className="py-3 px-3 text-right">Monthly Ask</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 pl-3 pr-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDCDAA]">
                {filteredSpaces.map((unit) => {
                  const canToggleOffer =
                    unit.status === 'Offered' || unit.status === 'Organizing';
                  const canSubdivide = unit.sqFt >= 10000;
                  return (
                    <tr
                      key={unit.id}
                      className="transition-colors hover:bg-[#FAF5EA]"
                    >
                      <td className="py-3 pl-4 pr-3 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span className="flex h-6 w-6 items-center justify-center rounded border border-[#C19644]/45 bg-[#FAF5EA] font-mono text-[11px] font-bold text-[#765211]">
                            {unit.districtLetter}
                          </span>
                          <div>
                            <div className="font-mono text-[11px] font-semibold text-[#765211]">
                              {unit.unitCode}
                            </div>
                            <div className="text-[10px] text-[#7A6A54]">{unit.corridorSide} Side</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 min-w-[220px]">
                        <div className="font-medium text-[#352B20]">{unit.title}</div>
                        <div className="mt-0.5 text-[11px] text-[#7A6A54]">
                          {unit.blockCorridor} · {unit.retailCategory}
                        </div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="text-[#352B20]">{ZONE_SHORT_LABELS[unit.zone]}</div>
                        <div className="mt-0.5 text-[11px] text-[#7A6A54]">
                          {unit.memberHost} · {unit.hostDistrict}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums text-[#352B20] whitespace-nowrap">
                        {unit.sqFt.toLocaleString('en-US')}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-[#5C4D3A] whitespace-nowrap">
                        ${unit.askingRatePerSqFtYr}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-[#765211] whitespace-nowrap">
                        {formatCurrency(getMonthlyRent(unit.sqFt, unit.askingRatePerSqFtYr))}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <SpaceStatusLabel status={unit.status} />
                      </td>
                      <td className="py-3 pl-3 pr-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {canToggleOffer && (
                            <button
                              type="button"
                              onClick={() => onToggleOfferStatus(unit.id)}
                              className="inline-flex items-center gap-1 rounded-md border border-[#DDCDAA] bg-[#FFFEFA] px-2 py-1 text-[11px] font-medium text-[#352B20] hover:border-[#C19644]/60 hover:text-[#765211]"
                                title={
                                  unit.status === 'Offered'
                                    ? 'Pause listing back to Organizing'
                                    : 'Publish lot to Marketplace'
                                }
                              >
                                {unit.status === 'Offered' ? (
                                  <>
                                    <ToggleRight className="h-3.5 w-3.5 text-[#765211]" />
                                    <span>Pause</span>
                                  </>
                                ) : (
                                  <>
                                    <ToggleLeft className="h-3.5 w-3.5 text-[#765211]" />
                                    <span>Offer</span>
                                  </>
                                )}
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={!canSubdivide}
                              onClick={() => setSubdividingUnit(unit)}
                              className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium ${
                                canSubdivide
                                  ? 'border-[#DDCDAA] bg-[#FFFEFA] text-[#352B20] hover:border-[#C19644]/60 hover:text-[#765211]'
                                  : 'cursor-not-allowed border-[#DDCDAA] bg-[#FFFEFA] text-[#7A6A54]'
                              }`}
                              title={
                                canSubdivide
                                  ? 'Subdivide District lot into two suites'
                                  : 'Minimum 10,000 sq. ft. required to subdivide'
                              }
                            >
                            <Scissors className="h-3 w-3" />
                            <span>Split</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingUnit(unit)}
                            className="inline-flex items-center gap-1 rounded-md border border-[#DDCDAA] bg-[#FFFEFA] px-2 py-1 text-[11px] font-medium text-[#352B20] hover:border-[#C19644]/60 hover:text-[#765211]"
                            title="Edit lot terms and status"
                          >
                            <Pencil className="h-3 w-3" />
                            <span>Edit</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Segment Schematic Grid */
        <div className="space-y-4">
          {RETAIL_ZONES.map((zone) => {
            const zoneUnits = filteredSpaces.filter((u) => u.zone === zone);
            if (zoneUnits.length === 0) return null;
            const zoneSqFt = zoneUnits.reduce((s, u) => s + u.sqFt, 0);

            return (
              <section
                key={zone}
                className="rounded-xl border border-[#DDCDAA] bg-[#FCFAF4] p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#DDCDAA] pb-3">
                  <h2 className="font-editorial text-sm font-semibold text-[#352B20]">
                    {zone}
                  </h2>
                  <span className="font-mono text-xs tabular-nums text-[#765211]">
                    {formatSqFt(zoneSqFt)} · {zoneUnits.length} lots
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                  {zoneUnits.map((unit) => (
                    <div
                      key={unit.id}
                      className="flex flex-col justify-between rounded-xl border border-[#DDCDAA] bg-[#FFFEFA] p-4"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="flex h-6 w-6 items-center justify-center rounded border border-[#C19644]/45 bg-[#FAF5EA] font-mono text-[11px] font-bold text-[#765211]">
                              {unit.districtLetter}
                            </span>
                            <span className="font-mono text-xs font-semibold text-[#765211]">
                              {unit.unitCode}
                            </span>
                          </div>
                          <SpaceStatusLabel status={unit.status} />
                        </div>
                        <div className="mt-2 font-display text-sm font-semibold text-[#352B20]">
                          {unit.title}
                        </div>
                        <div className="mt-1 text-xs text-[#5C4D3A]">
                          {unit.blockCorridor} · {unit.retailCategory}
                        </div>
                        <div className="mt-3 grid grid-cols-3 gap-2 border-t border-[#DDCDAA] pt-3 text-xs">
                          <div>
                            <div className="text-[10px] text-[#7A6A54]">Area</div>
                            <div className="font-mono font-semibold tabular-nums text-[#352B20]">
                              {unit.sqFt.toLocaleString('en-US')}
                            </div>
                          </div>
                          <div>
                            <div className="text-[10px] text-[#7A6A54]">Rate / yr</div>
                            <div className="font-mono tabular-nums text-[#5C4D3A]">
                              ${unit.askingRatePerSqFtYr}/sf
                            </div>
                          </div>
                          <div>
                            <div className="text-[10px] text-[#7A6A54]">Side</div>
                            <div className="font-mono tabular-nums text-[#765211]">
                              {unit.corridorSide}
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#DDCDAA] pt-3">
                        <span className="font-mono text-xs font-semibold tabular-nums text-[#352B20]">
                          {formatCurrency(getMonthlyRent(unit.sqFt, unit.askingRatePerSqFtYr))}/mo
                        </span>
                        <div className="flex items-center gap-1.5">
                          {unit.sqFt >= 10000 && (
                            <button
                              type="button"
                              onClick={() => setSubdividingUnit(unit)}
                              className="rounded-md border border-[#DDCDAA] bg-[#FCFAF4] px-2.5 py-1 text-[11px] font-medium text-[#352B20] hover:border-[#C19644]/60 hover:text-[#765211]"
                            >
                              Split
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setEditingUnit(unit)}
                            className="rounded-md border border-[#DDCDAA] bg-[#FCFAF4] px-2.5 py-1 text-[11px] font-medium text-[#352B20] hover:border-[#C19644]/60 hover:text-[#765211]"
                          >
                            Edit
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
        </>
      )}

      {/* Modals */}
      {subdividingUnit && (
        <SubdivideSpaceModal
          unit={subdividingUnit}
          onClose={() => setSubdividingUnit(null)}
          onConfirmSubdivide={(unitId, suiteASqFt, suiteAStatus, suiteBStatus) => {
            onSubdivideSpace(unitId, suiteASqFt, suiteAStatus, suiteBStatus);
            setSubdividingUnit(null);
          }}
        />
      )}

      {editingUnit && (
        <EditSpaceModal
          unit={editingUnit}
          onClose={() => setEditingUnit(null)}
          onSaveSpace={(updated) => {
            onUpdateSpace(updated);
            setEditingUnit(null);
          }}
        />
      )}
    </div>
  );
}
