import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Compass,
  FileCheck2,
  Layers,
  MapPin,
  Moon,
  Mountain,
  Plane,
  Search,
  ShieldAlert,
  ShieldCheck,
  Store,
  Sun,
  Sunrise,
  Trees,
  Waves,
  Wind,
} from 'lucide-react';
import {
  calculateVillageFinancialScenarios,
  COMMERCIAL_TENANT_PACKAGE,
  COMMERCIAL_VILLAGES,
  EIGHT_PARK_EXPERIENCES,
  MASTERPLAN_AREA_ALLOCATION,
  NAME_CLEARANCE_REGISTER,
  ORIGINAL_PARK_GEOGRAPHY,
  PARK_SHOP_UNITS,
  PHASED_LEASING_WAVES,
  SKY_ADVENTURE_ATTRACTIONS,
  SKY_ADVENTURE_OPERATORS,
  VISITOR_OPERATIONAL_METRICS,
  type ParkShopUnit,
  type ShopSizeTier,
  type VillageId,
} from '../data/greatParkArchitecture';
import {
  DISTRICT_INTEGRATION_MODEL,
  GREAT_PARK_IDENTITY,
  PARK_LONG_TERM_ROADMAP,
  PARK_TIME_EXPERIENCES,
  QUALITY_RUBRIC_MATRIX,
  SUSTAINABILITY_STRATEGY,
} from '../data/greatParkData';
import type { DashboardView, ParkTimeOfDay } from '../types';
import { formatCurrency, formatSqFt } from '../utils/format';
import { DistrictVisualCard, ParkAtmosphereVisual } from './ArchitecturalVisuals';

export interface SkyIncidentItem {
  id: string;
  attractionName: string;
  severity: 'Operational Note' | 'Weather Hold' | 'Minor First-Aid';
  reportedBy: string;
  summary: string;
  at: string;
}

export interface SkyBookingItem {
  id: string;
  attractionId: string;
  attractionName: string;
  guestName: string;
  slotLabel: string;
  partySize: number;
  environmentType: string;
  status: 'Confirmed' | 'Weather Advisory Hold';
}

interface GreatParkViewProps {
  reservedShopCodes: string[];
  onToggleReserveShop: (code: string) => void;
  skyWeatherAlertActive: boolean;
  onToggleSkyWeatherAlert: () => void;
  skyBookings: SkyBookingItem[];
  onAddSkyBooking: (booking: Omit<SkyBookingItem, 'id' | 'status'>) => void;
  skyIncidents: SkyIncidentItem[];
  onAddSkyIncident: (incident: Omit<SkyIncidentItem, 'id' | 'at'>) => void;
  onNavigate: (view: DashboardView) => void;
  onLaunchParkOs: () => void;
}

type GreatParkTab = 'masterplan' | 'sky-adventure' | 'blueprints' | 'leasing';
type BlueprintMode = 'land-use' | 'villages' | 'waterfront' | 'circulation';

export function GreatParkView({
  reservedShopCodes,
  onToggleReserveShop,
  skyWeatherAlertActive,
  onToggleSkyWeatherAlert,
  skyBookings,
  onAddSkyBooking,
  skyIncidents,
  onAddSkyIncident,
  onNavigate,
  onLaunchParkOs,
}: GreatParkViewProps) {
  const [activeTab, setActiveTab] = useState<GreatParkTab>('masterplan');
  const [timeOfDay, setTimeOfDay] = useState<ParkTimeOfDay>('day');
  const [blueprintMode, setBlueprintMode] = useState<BlueprintMode>('land-use');
  const [selectedVillageId, setSelectedVillageId] = useState<VillageId>('GP');
  const [selectedShopCode, setSelectedShopCode] = useState<string>('GP-001');
  const [shopSearch, setShopSearch] = useState('');
  const [shopVillageFilter, setShopVillageFilter] = useState<'All' | VillageId>('All');
  const [shopTierFilter, setShopTierFilter] = useState<'All' | ShopSizeTier>('All');
  const [occupancySliderPct, setOccupancySliderPct] = useState<number>(85);
  const [envFilter, setEnvFilter] = useState<'All' | 'Physical' | 'OffSite' | 'Virtual'>('All');

  // Sky booking & incident mini-forms
  const [bookingAttractionId, setBookingAttractionId] = useState<string>(SKY_ADVENTURE_ATTRACTIONS[0].id);
  const [bookingGuestName, setBookingGuestName] = useState('');
  const [bookingSlot, setBookingSlot] = useState('14:00 – 15:00 Window');
  const [bookingPartySize, setBookingPartySize] = useState(2);

  const [incidentAttraction, setIncidentAttraction] = useState('Tethered Panoramic Balloon');
  const [incidentSeverity, setIncidentSeverity] = useState<SkyIncidentItem['severity']>('Weather Hold');
  const [incidentSummary, setIncidentSummary] = useState('');

  const activeTimeExp =
    PARK_TIME_EXPERIENCES.find((t) => t.id === timeOfDay) || PARK_TIME_EXPERIENCES[0];

  const reservedSet = useMemo(() => new Set(reservedShopCodes), [reservedShopCodes]);

  const financialScenarios = useMemo(() => calculateVillageFinancialScenarios(), []);

  const liveOccupancyStats = useMemo(() => {
    const ratio = occupancySliderPct / 100;
    const grossAnnual = VISITOR_OPERATIONAL_METRICS.grossAnnualAt100Pct * ratio;
    const opCost = Math.round(110000 + grossAnnual * 0.13);
    return {
      occupiedUnits: Math.round(VISITOR_OPERATIONAL_METRICS.totalUnits * ratio),
      leasedSqFt: Math.round(VISITOR_OPERATIONAL_METRICS.totalRentableSqFt * ratio),
      grossMonthly: Math.round(VISITOR_OPERATIONAL_METRICS.grossMonthlyAt100Pct * ratio),
      grossAnnual: Math.round(grossAnnual),
      vacancyLoss: Math.round(VISITOR_OPERATIONAL_METRICS.grossAnnualAt100Pct - grossAnnual),
      opCost,
      noiAnnual: Math.round(grossAnnual - opCost),
    };
  }, [occupancySliderPct]);

  const villageShopsForPlan = useMemo(
    () => PARK_SHOP_UNITS.filter((s) => s.villageId === selectedVillageId),
    [selectedVillageId],
  );

  const inspectedShop: ParkShopUnit = useMemo(
    () =>
      PARK_SHOP_UNITS.find((s) => s.code === selectedShopCode) ||
      villageShopsForPlan[0] ||
      PARK_SHOP_UNITS[0],
    [selectedShopCode, villageShopsForPlan],
  );

  const filteredShops = useMemo(() => {
    const q = shopSearch.trim().toLowerCase();
    return PARK_SHOP_UNITS.filter((shop) => {
      if (shopVillageFilter !== 'All' && shop.villageId !== shopVillageFilter) return false;
      if (shopTierFilter !== 'All' && shop.tier !== shopTierFilter) return false;
      if (!q) return true;
      return (
        shop.code.toLowerCase().includes(q) ||
        shop.conceptName.toLowerCase().includes(q) ||
        shop.category.toLowerCase().includes(q) ||
        shop.villageName.toLowerCase().includes(q)
      );
    });
  }, [shopSearch, shopVillageFilter, shopTierFilter]);

  const filteredAttractions = useMemo(() => {
    return SKY_ADVENTURE_ATTRACTIONS.filter((a) => {
      if (envFilter === 'All') return true;
      if (envFilter === 'Physical') return a.realVsVirtual === 'Physical Controlled Ground';
      if (envFilter === 'OffSite') return a.realVsVirtual === 'Physical Off-Site Aviation';
      return a.realVsVirtual === 'Virtual Airspace';
    });
  }, [envFilter]);

  const handleBookingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const target = SKY_ADVENTURE_ATTRACTIONS.find((a) => a.id === bookingAttractionId);
    if (!target || !bookingGuestName.trim()) return;
    onAddSkyBooking({
      attractionId: target.id,
      attractionName: target.name,
      guestName: bookingGuestName.trim(),
      slotLabel: bookingSlot,
      partySize: Math.max(1, Math.min(12, bookingPartySize)),
      environmentType: target.environmentType,
    });
    setBookingGuestName('');
  };

  const handleIncidentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!incidentSummary.trim()) return;
    onAddSkyIncident({
      attractionName: incidentAttraction,
      severity: incidentSeverity,
      reportedBy: 'Kestrelith Safety Desk',
      summary: incidentSummary.trim(),
    });
    setIncidentSummary('');
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="rounded-2xl border border-[#C19644]/35 bg-[#FAF5EA] p-6">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#17635E]">
              Digital Commerce Square of Planet America · {GREAT_PARK_IDENTITY.ecosystem}
            </div>
            <h1 className="mt-1.5 font-editorial text-2xl font-bold tracking-wide text-[#352B20] sm:text-3xl">
              {GREAT_PARK_IDENTITY.parkName} — The Great Park Masterplan
            </h1>
            <p className="mt-2 max-w-3xl text-xs leading-relaxed text-[#5C4D3A]">
              An independently conceived <strong className="text-[#352B20]">4,000,000 sq. ft.</strong> botanical, mountain, waterfall, and cultural destination integrating <strong className="text-[#352B20]">8 Park Experiences (2,000,000 sq. ft. Core Park)</strong>, <strong className="text-[#352B20]">5 Commercial Villages (100 shops · 80,000 sq. ft.)</strong>, and the <strong className="text-[#352B20]">300,000 sq. ft. Kestrelith Grounds Sky Adventure Reserve</strong>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('corridor-3d')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#D9B471] px-4 py-2.5 text-xs font-semibold text-[#352B20] transition-colors hover:bg-[#F0D6A0]"
            >
              <Compass className="h-3.5 w-3.5" />
              <span>Explore 3D World</span>
            </button>
            <button
              type="button"
              onClick={onLaunchParkOs}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#A17127]/50 bg-[#FCFAF4] px-4 py-2.5 text-xs font-medium text-[#17635E] transition-colors hover:bg-[#F1D18A]/10"
            >
              <span>Open Great Park Digital OS</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Exact Non-Double-Counted Masterplan Summary Strip */}
        <div className="mt-5 grid grid-cols-2 gap-3 border-t border-[#DDCDAA] pt-4 sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-xl border border-[#DDCDAA] bg-[#FCFAF4] p-3">
            <div className="font-mono text-[10px] uppercase text-[#5C4D3A]">Total Envelope</div>
            <div className="mt-1 font-mono text-base font-bold tabular-nums text-[#352B20]">4,000,000 sf</div>
            <div className="text-[10px] text-[#17635E]">Zero Double-Counting</div>
          </div>
          <div className="rounded-xl border border-[#DDCDAA] bg-[#FCFAF4] p-3">
            <div className="font-mono text-[10px] uppercase text-[#5C4D3A]">Core Park Land</div>
            <div className="mt-1 font-mono text-base font-bold tabular-nums text-[#17635E]">2,000,000 sf</div>
            <div className="text-[10px] text-[#5C4D3A]">8 Experiences (50%)</div>
          </div>
          <div className="rounded-xl border border-[#DDCDAA] bg-[#FCFAF4] p-3">
            <div className="font-mono text-[10px] uppercase text-[#5C4D3A]">Events &amp; Adventure</div>
            <div className="mt-1 font-mono text-base font-bold tabular-nums text-[#765211]">600,000 sf</div>
            <div className="text-[10px] text-[#5C4D3A]">300k Sky Reserve inside</div>
          </div>
          <div className="rounded-xl border border-[#DDCDAA] bg-[#FCFAF4] p-3">
            <div className="font-mono text-[10px] uppercase text-[#5C4D3A]">5 Villages · Shops</div>
            <div className="mt-1 font-mono text-base font-bold tabular-nums text-[#352B20]">100 Shops</div>
            <div className="text-[10px] text-[#5C4D3A]">80,000 sf Net Rentable</div>
          </div>
          <div className="rounded-xl border border-[#DDCDAA] bg-[#FCFAF4] p-3">
            <div className="font-mono text-[10px] uppercase text-[#5C4D3A]">Monthly Rent</div>
            <div className="mt-1 font-mono text-base font-bold tabular-nums text-[#765211]">$0.10 / sq. ft.</div>
            <div className="text-[10px] text-[#5C4D3A]">Monthly rental contract · shops from $50</div>
          </div>
          <div className="rounded-xl border border-[#DDCDAA] bg-[#FCFAF4] p-3">
            <div className="flex items-center justify-between font-mono text-[10px] uppercase text-[#5C4D3A]">
              <span>Reserved Now</span>
              <span className="text-[#17635E]">{reservedSet.size}%</span>
            </div>
            <div className="mt-1 font-mono text-base font-bold tabular-nums text-[#17635E]">
              {reservedSet.size} / 100
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#F3E9D3]">
              <div
                className="h-full bg-[#F1D18A] transition-all"
                style={{ width: `${Math.min(100, reservedSet.size)}%` }}
              />
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('leasing')}
              className="mt-2 w-full rounded bg-[#D9B471] px-2 py-1 text-[10px] font-semibold text-[#352B20] hover:bg-[#F0D6A0]"
            >
              Reserve Village Shop
            </button>
          </div>
        </div>
      </section>

      {/* Primary View Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#DDCDAA] pb-3">
        {[
          { id: 'masterplan', label: '01 · Masterplan, 8 Experiences & Mountain World' },
          { id: 'sky-adventure', label: '02 · Sky Adventure & Kestrelith Grounds (10 Attractions)' },
          { id: 'blueprints', label: '03 · Dimensioned SVG Floor Plans & 5 Villages' },
          { id: 'leasing', label: '04 · 100 Village Shops to Rent' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id as GreatParkTab)}
            className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
              activeTab === tab.id
                ? 'border border-[#C19644]/55 bg-[#F3E9D3] text-[#765211]'
                : 'border border-transparent bg-[#FAF5EA] text-[#5C4D3A] hover:text-[#352B20]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ============================================================
          TAB 1: MASTERPLAN, 8 EXPERIENCES & MOUNTAIN/WATER WORLD
         ============================================================ */}
      {activeTab === 'masterplan' && (
        <div className="space-y-6">
          {/* Daytime / Sunset / Nighttime Atmosphere Visual Switcher */}
          <section className="overflow-hidden rounded-2xl border border-[#DDCDAA] bg-[#FAF5EA]">
            <div className="grid grid-cols-1 lg:grid-cols-12">
              <div className="relative min-h-[280px] bg-[#FCFAF4] lg:col-span-7">
                <ParkAtmosphereVisual
                  timeOfDay={timeOfDay}
                  title={activeTimeExp.headline}
                  subtitle={`${activeTimeExp.windowLabel} · ${GREAT_PARK_IDENTITY.waterCircuitLength}`}
                  onSelectTime={setTimeOfDay}
                />
              </div>

              <div className="flex flex-col justify-between p-6 lg:col-span-5">
                <div className="space-y-4">
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { id: 'day', label: 'Daytime', icon: Sun },
                        { id: 'sunset', label: 'Sunset', icon: Sunrise },
                        { id: 'night', label: 'Nighttime', icon: Moon },
                      ] as const
                    ).map((mode) => {
                      const Icon = mode.icon;
                      const active = timeOfDay === mode.id;
                      return (
                        <button
                          key={mode.id}
                          type="button"
                          onClick={() => setTimeOfDay(mode.id)}
                          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                            active
                              ? 'bg-[#D9B471] text-[#352B20]'
                              : 'border border-[#DDCDAA] bg-[#FCFAF4] text-[#5C4D3A] hover:text-[#352B20]'
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5" />
                          <span>{mode.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div>
                    <h2 className="font-editorial text-lg font-bold text-[#352B20]">
                      {activeTimeExp.headline}
                    </h2>
                    <p className="mt-2 text-xs leading-relaxed text-[#5C4D3A]">
                      {activeTimeExp.narrative}
                    </p>
                  </div>

                  <ul className="space-y-1.5 text-xs text-[#352B20]">
                    {activeTimeExp.highlights.map((h) => (
                      <li key={h} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#17635E]" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-2 border-t border-[#DDCDAA] pt-4">
                  <div className="overflow-hidden rounded-lg border border-[#DDCDAA]">
                    <DistrictVisualCard
                      variant="conservatory"
                      code="BIO-01"
                      subtitle="Living Conservatories"
                      className="h-20 w-full"
                    />
                  </div>
                  <div className="overflow-hidden rounded-lg border border-[#DDCDAA]">
                    <DistrictVisualCard
                      variant="sculpture-garden"
                      code="ART-02"
                      subtitle="Sculpture Sky Gardens"
                      className="h-20 w-full"
                    />
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 4,000,000 sq ft Masterplan Envelope & 2,000,000 sq ft Core Breakdown */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <section className="rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-5 xl:col-span-12 space-y-4">
              <div className="flex items-center justify-between border-b border-[#DDCDAA] pb-3">
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#17635E]">
                    Exact Land-Use Budget · 4,000,000 Sq Ft
                  </div>
                  <h2 className="mt-1 font-editorial text-base font-semibold text-[#352B20]">
                    Non-Overlapping Masterplan Envelope
                  </h2>
                </div>
                <Layers className="h-4 w-4 text-[#765211]" />
              </div>

              <div className="space-y-3">
                {MASTERPLAN_AREA_ALLOCATION.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] p-3.5"
                  >
                    <div className="flex items-baseline justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#352B20]">{item.label}</span>
                      <span className="font-mono font-semibold tabular-nums text-[#765211]">
                        {formatSqFt(item.sqFt)} ({item.pct}%)
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#FAF5EA]">
                      <div
                        className="h-full"
                        style={{ width: `${item.pct}%`, backgroundColor: item.colorHex }}
                      />
                    </div>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-[#5C4D3A]">
                      {item.subAllocationNote}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* Eight Park Experiences (2,000,000 sq ft exact) */}
            {/* Standardized Tenant Package + Phased Leasing Waves */}
            <section className="rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-5 xl:col-span-5 space-y-4">
              <div className="border-b border-[#DDCDAA] pb-3">
                <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#17635E]">
                  Merchant Sovereignty &amp; Rollout
                </div>
                <h2 className="mt-1 font-editorial text-base font-semibold text-[#352B20]">
                  {COMMERCIAL_TENANT_PACKAGE.headline}
                </h2>
              </div>

              <ul className="space-y-2 text-xs text-[#352B20]">
                {COMMERCIAL_TENANT_PACKAGE.highlights.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#17635E]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <div className="border-t border-[#DDCDAA] pt-3 space-y-2.5">
                <div className="font-mono text-[10px] uppercase text-[#765211]">
                  3-Wave Phased Leasing Priority Plan
                </div>
                {PHASED_LEASING_WAVES.map((w) => (
                  <div key={w.wave} className="rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] p-3">
                    <div className="flex items-center justify-between text-xs font-semibold text-[#352B20]">
                      <span>{w.wave}</span>
                      <span className="font-mono text-[#765211]">{w.targetUnits} shops</span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#17635E]">{w.villages}</div>
                    <p className="mt-1 text-[11px] text-[#5C4D3A]">{w.rationale}</p>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Complete Searchable 100-Shop Register (GP-001 .. WN-015) */}
          <section className="rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-5 space-y-4">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <div>
                <h2 className="font-editorial text-base font-semibold text-[#352B20]">
                  Complete 100-Shop Village Leasing Register (GP-001 – WN-015)
                </h2>
                <p className="text-xs text-[#5C4D3A]">
                  Showing <strong className="font-mono text-[#352B20]">{filteredShops.length}</strong> of 100 units · Monthly rental contracts at $0.10 per sq. ft. a month ($50 Small / $100 Standard / $200 Destination).
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5C4D3A]" />
                  <input
                    type="text"
                    value={shopSearch}
                    onChange={(e) => setShopSearch(e.target.value)}
                    placeholder="Search code (WQ-005) or concept..."
                    className="rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] py-1.5 pl-8 pr-3 text-xs text-[#352B20] placeholder:text-[#5C4D3A]"
                  />
                </div>
                <select
                  value={shopVillageFilter}
                  onChange={(e) => setShopVillageFilter(e.target.value as 'All' | VillageId)}
                  className="rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] px-2.5 py-1.5 text-xs text-[#352B20]"
                >
                  <option value="All">All 5 Villages (100)</option>
                  {COMMERCIAL_VILLAGES.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name} ({v.shopCount})
                    </option>
                  ))}
                </select>
                <select
                  value={shopTierFilter}
                  onChange={(e) => setShopTierFilter(e.target.value as 'All' | ShopSizeTier)}
                  className="rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] px-2.5 py-1.5 text-xs text-[#352B20]"
                >
                  <option value="All">All 3 Tiers</option>
                  <option value="Small">Small (500 sf · $50/mo)</option>
                  <option value="Standard">Standard (1,000 sf · $100/mo)</option>
                  <option value="Destination">Destination (2,000 sf · $200/mo)</option>
                </select>
              </div>
            </div>

            {/* Quick Village Filter Pills */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {(['All', 'GP', 'WQ', 'AC', 'EQ', 'WN'] as const).map((code) => {
                  const active = shopVillageFilter === code;
                  return (
                    <button
                      key={code}
                      type="button"
                      onClick={() => setShopVillageFilter(code)}
                      className={`rounded-md border px-2.5 py-1 font-mono text-[10.5px] font-medium transition-colors ${
                        active
                          ? 'border-[#C19644] bg-[#D9B471] text-[#352B20]'
                          : 'border-[#DDCDAA] bg-[#FCFAF4] text-[#5C4D3A] hover:text-[#352B20]'
                      }`}
                    >
                      {code === 'All' ? 'All Villages (100)' : code}
                    </button>
                  );
                })}
              </div>
              <span className="font-mono text-[10px] tabular-nums text-[#17635E]">
                {reservedSet.size} / 100 reserved
              </span>
            </div>

            <div className="max-h-[460px] overflow-auto rounded-xl border border-[#DDCDAA]">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 bg-[#FCFAF4]">
                  <tr className="border-b border-[#DDCDAA] font-mono text-[10px] uppercase text-[#5C4D3A]">
                    <th className="py-2.5 pl-4 pr-2">Shop ID</th>
                    <th className="py-2.5 px-2">Village</th>
                    <th className="py-2.5 px-2">Concept &amp; Category</th>
                    <th className="py-2.5 px-2">Tier</th>
                    <th className="py-2.5 px-2 text-right">Sq Ft</th>
                    <th className="py-2.5 px-2 text-right">Frontage</th>
                    <th className="py-2.5 px-2 text-right">Rate / Mo</th>
                    <th className="py-2.5 px-2">Neighbors</th>
                    <th className="py-2.5 pl-2 pr-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DDCDAA] bg-[#FAF5EA]">
                  {filteredShops.map((shop) => {
                    const isReserved = reservedSet.has(shop.code);
                    return (
                      <tr key={shop.code} className="hover:bg-[#F3E9D3]">
                        <td className="py-2.5 pl-4 pr-2 font-mono font-semibold text-[#765211] whitespace-nowrap">
                          {shop.code}
                        </td>
                        <td className="py-2.5 px-2 text-[#352B20] whitespace-nowrap">
                          {shop.villageName}
                        </td>
                        <td className="py-2.5 px-2">
                          <div className="font-medium text-[#352B20]">{shop.conceptName}</div>
                          <div className="text-[10px] text-[#5C4D3A]">{shop.category}</div>
                        </td>
                        <td className="py-2.5 px-2 font-mono text-[11px] text-[#17635E] whitespace-nowrap">
                          {shop.tier}
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[#352B20]">
                          {shop.sqFt.toLocaleString('en-US')}
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[#5C4D3A]">
                          {shop.frontageFt} ft
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono font-semibold tabular-nums text-[#765211]">
                          ${shop.monthlyRateUsd.toLocaleString('en-US')}
                        </td>
                        <td className="py-2.5 px-2 text-[11px] text-[#5C4D3A] whitespace-nowrap">
                          {shop.adjacentUnits}
                        </td>
                        <td className="py-2.5 pl-2 pr-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onToggleReserveShop(shop.code)}
                            className={`rounded px-2.5 py-1 font-mono text-[10px] font-semibold transition-colors ${
                              isReserved
                                ? 'border border-[#A17127]/50 bg-[#FCFAF4] text-[#17635E]'
                                : 'bg-[#D9B471] text-[#352B20] hover:bg-[#F0D6A0]'
                            }`}
                          >
                            {isReserved ? 'Reserved ✓' : 'Reserve'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
