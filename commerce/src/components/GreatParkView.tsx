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
            <div className="font-mono text-[10px] uppercase text-[#5C4D3A]">Proposed Gross Ask</div>
            <div className="mt-1 font-mono text-base font-bold tabular-nums text-[#765211]">$57,900/mo</div>
            <div className="text-[10px] text-[#5C4D3A]">$694,800/yr @ 100%</div>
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
          { id: 'leasing', label: '04 · 100-Shop Leasing Register & NOI Model' },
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
            <section className="rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-5 xl:col-span-5 space-y-4">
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
            <section className="rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-5 xl:col-span-7 space-y-4">
              <div className="flex items-center justify-between border-b border-[#DDCDAA] pb-3">
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#765211]">
                    Core Park Breakdown · 2,000,000 Sq Ft Total
                  </div>
                  <h2 className="mt-1 font-editorial text-base font-semibold text-[#352B20]">
                    Eight Integrated Park Experiences
                  </h2>
                </div>
                <Trees className="h-4 w-4 text-[#17635E]" />
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {EIGHT_PARK_EXPERIENCES.map((exp) => (
                  <article
                    key={exp.id}
                    className="flex flex-col justify-between rounded-xl border border-[#DDCDAA] bg-[#FCFAF4] p-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-semibold" style={{ color: exp.accentHex }}>
                          {exp.number} · {exp.name}
                        </span>
                        <span className="font-mono text-[11px] tabular-nums text-[#352B20]">
                          {exp.sqFt === 0 ? 'Cross-Park (0 sf)' : formatSqFt(exp.sqFt)}
                        </span>
                      </div>
                      <div className="mt-1 text-[11px] font-medium text-[#17635E]">
                        {exp.geographyFeature}
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#5C4D3A]">
                        {exp.summary}
                      </p>
                    </div>
                    <div className="mt-3 flex items-center justify-between border-t border-[#DDCDAA] pt-2.5 text-[10px] text-[#5C4D3A]">
                      <span>{exp.pctOfCore > 0 ? `${exp.pctOfCore}% of Core Park` : 'Quiet Acoustic Overlay'}</span>
                      <button
                        type="button"
                        onClick={() => onNavigate('corridor-3d')}
                        className="font-medium text-[#765211] hover:text-[#765211]"
                      >
                        View in 3D →
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          </div>

          {/* Original Mountain, Waterfall & Forest Geography + Name-Clearance Register */}
          <section className="rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-5 space-y-5">
            <div className="flex flex-col justify-between gap-3 border-b border-[#DDCDAA] pb-3 sm:flex-row sm:items-end">
              <div>
                <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.1em] text-[#17635E]">
                  <Mountain className="h-3.5 w-3.5" />
                  <span>Original Mountain, Waterfall &amp; Forest Geography</span>
                </div>
                <h2 className="mt-1 font-editorial text-base font-semibold text-[#352B20]">
                  Cohesive Fictional Hydrology, Ridges &amp; Woodland System
                </h2>
              </div>
              <span className="font-mono text-[11px] text-[#765211]">
                Zero real-world park names or landmarks reproduced
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {ORIGINAL_PARK_GEOGRAPHY.map((geo) => (
                <div
                  key={geo.id}
                  className="rounded-xl border border-[#DDCDAA] bg-[#FCFAF4] p-4 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-editorial text-sm font-bold text-[#765211]">
                      {geo.proposedName}
                    </span>
                    <Waves className="h-3.5 w-3.5 shrink-0 text-[#17635E]" />
                  </div>
                  <div className="text-[11px] font-medium text-[#17635E]">{geo.featureType}</div>
                  <div className="font-mono text-[10px] text-[#5C4D3A]">{geo.elevationOrScale}</div>
                  <p className="text-xs leading-relaxed text-[#5C4D3A]">{geo.ecologicalRole}</p>
                  <p className="border-t border-[#DDCDAA] pt-2 text-[11px] text-[#352B20]">
                    {geo.visitorExperience}
                  </p>
                </div>
              ))}
            </div>

            {/* Mandatory Name-Clearance Register (No false claims of uniqueness/legal availability) */}
            <div className="rounded-xl border border-[#C19644]/35 bg-[#FCFAF4] p-4 space-y-3">
              <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                <div className="flex items-center gap-2">
                  <FileCheck2 className="h-4 w-4 text-[#765211]" />
                  <h3 className="font-editorial text-sm font-semibold text-[#352B20]">
                    Name-Clearance Register (Provisional Creative Placeholders)
                  </h3>
                </div>
                <span className="font-mono text-[10px] text-[#765211]">
                  Global uniqueness &amp; legal availability NOT claimed without formal search
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#DDCDAA] font-mono text-[10px] uppercase tracking-[0.06em] text-[#5C4D3A]">
                      <th className="py-2 pr-3">Proposed Name</th>
                      <th className="py-2 px-2">Feature Identified</th>
                      <th className="py-2 px-2">Preliminary Similarity Check</th>
                      <th className="py-2 px-2">Trademark Status</th>
                      <th className="py-2 px-2">Domain Check</th>
                      <th className="py-2 pl-2 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DDCDAA]">
                    {NAME_CLEARANCE_REGISTER.map((row) => (
                      <tr key={row.proposedName}>
                        <td className="py-2.5 pr-3 font-semibold text-[#765211] whitespace-nowrap">
                          {row.proposedName}
                        </td>
                        <td className="py-2.5 px-2 text-[#352B20]">{row.identifies}</td>
                        <td className="py-2.5 px-2 text-[11px] text-[#5C4D3A]">{row.identicalSimilarCheck}</td>
                        <td className="py-2.5 px-2 text-[11px] text-[#A8341C]">{row.trademarkSearchStatus}</td>
                        <td className="py-2.5 px-2 text-[11px] text-[#5C4D3A]">{row.domainStatus}</td>
                        <td className="py-2.5 pl-2 text-right font-mono text-[10px] text-[#17635E] whitespace-nowrap">
                          {row.approvalStatus}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          {/* Sustainability, District A-Z Integration, Rubric & Phases */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <section className="rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-5 xl:col-span-6 space-y-3">
              <h2 className="border-b border-[#DDCDAA] pb-3 font-editorial text-sm font-semibold text-[#352B20]">
                Ecological Sustainability &amp; District A–Z Integration
              </h2>
              <div className="space-y-2.5">
                {SUSTAINABILITY_STRATEGY.map((s) => (
                  <div key={s.pillar} className="rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] p-3">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#17635E]">{s.pillar}</span>
                      <span className="font-mono text-[10px] text-[#765211]">{s.target}</span>
                    </div>
                    <p className="mt-1 text-[11px] text-[#5C4D3A]">{s.mechanism}</p>
                  </div>
                ))}
              </div>
              <div className="border-t border-[#DDCDAA] pt-3 space-y-2">
                {DISTRICT_INTEGRATION_MODEL.map((seg) => (
                  <div key={seg.corridorSegment} className="text-[11px]">
                    <span className="font-semibold text-[#352B20]">{seg.corridorSegment}:</span>{' '}
                    <span className="text-[#5C4D3A]">{seg.circulationRule}</span>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-5 xl:col-span-6 space-y-3">
              <h2 className="border-b border-[#DDCDAA] pb-3 font-editorial text-sm font-semibold text-[#352B20]">
                Quality Benchmark &amp; 4-Phase Landscape Rollout
              </h2>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {PARK_LONG_TERM_ROADMAP.map((phase) => (
                  <div key={phase.phase} className="rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] p-3">
                    <div className="font-mono text-[10px] text-[#765211]">
                      {phase.phase} · {phase.horizon}
                    </div>
                    <div className="mt-0.5 text-xs font-semibold text-[#352B20]">{phase.title}</div>
                    <ul className="mt-1.5 space-y-1 text-[11px] text-[#5C4D3A]">
                      {phase.deliverables.map((d) => (
                        <li key={d}>• {d}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
              <div className="rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] p-3">
                <div className="font-mono text-[10px] uppercase text-[#17635E]">
                  8 Quality &amp; Design Dimensions Evaluated
                </div>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {QUALITY_RUBRIC_MATRIX.map((q) => (
                    <span
                      key={q.dimension}
                      className="rounded border border-[#DDCDAA] bg-[#FAF5EA] px-2 py-1 text-[10px] text-[#352B20]"
                      title={q.targetStandard}
                    >
                      {q.dimension}
                    </span>
                  ))}
                </div>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* ============================================================
          TAB 2: SKY ADVENTURE & KESTRELITH GROUNDS (10 ATTRACTIONS)
         ============================================================ */}
      {activeTab === 'sky-adventure' && (
        <div className="space-y-6">
          {/* Weather Hold Alert + Conceptual Allocation Governance Notice */}
          <section className="rounded-xl border border-[#C19644]/45 bg-[#FAF5EA] p-5">
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.12em] text-[#765211]">
                  <Plane className="h-3.5 w-3.5" />
                  <span>Masterplan Addendum · Kestrelith Grounds &amp; Digital Valley Virtual Airspace</span>
                </div>
                <h2 className="font-editorial text-xl font-bold text-[#352B20]">
                  300,000 Sq. Ft. Conceptual Adventure Reserve (Inside Existing 600,000 Sq. Ft. Event Envelope)
                </h2>
                <p className="max-w-3xl text-xs leading-relaxed text-[#5C4D3A]">
                  Designed as separated, access-controlled operating enclaves with dedicated emergency access and spectator zones. <strong className="text-[#352B20]">Physical Tandem Paragliding is strictly excluded from crowded park walkways</strong> and requires a separate approved flying site, airspace clearance, emergency landing field, and authorized aviation partner. <strong className="text-[#17635E]">Digital Valley Virtual Airspace</strong> simulations remain 100% distinct from real-world aviation.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={onToggleSkyWeatherAlert}
                  className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
                    skyWeatherAlertActive
                      ? 'border-[#FF8A7A] bg-[#FF8A7A]/15 text-[#A8341C]'
                      : 'border-[#A17127]/45 bg-[#FCFAF4] text-[#17635E]'
                  }`}
                >
                  <Wind className="h-3.5 w-3.5" />
                  <span>
                    {skyWeatherAlertActive
                      ? 'Wind Hold ACTIVE (>20 kt · Outdoor Aerial Paused)'
                      : 'Weather Status: Clear · Outdoor & Virtual Active'}
                  </span>
                </button>
              </div>
            </div>

            {skyWeatherAlertActive && (
              <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-[#FF8A7A]/50 bg-[#FF8A7A]/10 p-3 text-xs text-[#352B20]">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#A8341C]" />
                <span>
                  <strong>Active Wind Advisory:</strong> Tethered Panoramic Balloon, Sky Zipline, Giant Sky Swing, and off-site Tandem Paragliding flights are automatically placed on hold. Enclosed Indoor Skydiving, Aviation Experience Centre, and Digital Valley Virtual Airspace pods remain open.
                </span>
              </div>
            )}
          </section>

          {/* Environment Filter Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] px-4 py-3">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'All', label: 'All 10 Attractions' },
                  { id: 'Physical', label: '7 Controlled Ground Zones' },
                  { id: 'OffSite', label: '1 Off-Site Aviation Partner' },
                  { id: 'Virtual', label: '2 Digital Valley Virtual Airspace' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setEnvFilter(f.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                    envFilter === f.id
                      ? 'bg-[#D9B471] text-[#352B20]'
                      : 'bg-[#FCFAF4] text-[#5C4D3A] hover:text-[#352B20]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <span className="font-mono text-[11px] text-[#5C4D3A]">
              Engineering &amp; aviation safety studies required prior to construction
            </span>
          </div>

          {/* 10 Attractions Portfolio Cards */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {filteredAttractions.map((attr) => {
              const isOffSite = attr.realVsVirtual === 'Physical Off-Site Aviation';
              const isVirtual = attr.realVsVirtual === 'Virtual Airspace';
              const weatherPaused =
                skyWeatherAlertActive &&
                !isVirtual &&
                attr.id !== 'indoor-skydiving' &&
                attr.id !== 'flight-aviation-centre' &&
                attr.id !== 'observation-sky-tower';

              return (
                <article
                  key={attr.id}
                  className="flex flex-col justify-between rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-5 space-y-3"
                >
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-[#765211]">
                        #{attr.number} · {attr.name}
                      </span>
                      <span
                        className={`rounded px-2 py-0.5 font-mono text-[10px] ${
                          isOffSite
                            ? 'bg-[#FF8A7A]/15 text-[#A8341C]'
                            : isVirtual
                              ? 'bg-[#F1D18A]/20 text-[#17635E]'
                              : 'bg-[#F3E9D3] text-[#17635E]'
                        }`}
                      >
                        {attr.environmentType}
                      </span>
                    </div>

                    <p className="text-xs leading-relaxed text-[#352B20]">{attr.summary}</p>

                    <div className="rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] p-3 space-y-1.5 text-[11px]">
                      <div className="font-mono text-[10px] uppercase text-[#5C4D3A]">
                        Site, Emergency &amp; Credential Requirements
                      </div>
                      <ul className="space-y-1 text-[#5C4D3A]">
                        {attr.siteRequirements.map((req) => (
                          <li key={req}>• {req}</li>
                        ))}
                        {attr.operatorCredentialsRequired.map((cred) => (
                          <li key={cred} className="text-[#765211]">✓ {cred}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#DDCDAA] pt-3 text-[11px]">
                    <div className="font-mono tabular-nums text-[#5C4D3A]">
                      Cap: <strong className="text-[#352B20]">{attr.hourlyCapacity}/hr</strong> · Est.{' '}
                      <strong className="text-[#765211]">${attr.suggestedTicketUsd}</strong>
                    </div>
                    <span className={weatherPaused ? 'font-mono text-[#A8341C]' : 'text-[#17635E]'}>
                      {weatherPaused ? 'HOLD: Weather Advisory' : attr.safetyWeatherRule.slice(0, 48)}
                    </span>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Commercial Operator Concession Directory + Booking + Incident/Safety Console */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            {/* Operator Directory & Credentials Verification */}
            <section className="rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-5 xl:col-span-7 space-y-4">
              <div className="flex items-center justify-between border-b border-[#DDCDAA] pb-3">
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#17635E]">
                    Concession &amp; Aviation Partner Governance
                  </div>
                  <h3 className="mt-1 font-editorial text-base font-semibold text-[#352B20]">
                    Attraction Operator Directory &amp; Insurance Verification
                  </h3>
                </div>
                <ShieldCheck className="h-4 w-4 text-[#17635E]" />
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#DDCDAA] font-mono text-[10px] uppercase text-[#5C4D3A]">
                      <th className="py-2 pr-3">Operator / License</th>
                      <th className="py-2 px-2">Insurance &amp; Credentials</th>
                      <th className="py-2 px-2">Commercial Split</th>
                      <th className="py-2 pl-2 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DDCDAA]">
                    {SKY_ADVENTURE_OPERATORS.map((op) => (
                      <tr key={op.id}>
                        <td className="py-3 pr-3">
                          <div className="font-semibold text-[#352B20]">{op.companyName}</div>
                          <div className="font-mono text-[10px] text-[#765211]">{op.licenseId}</div>
                        </td>
                        <td className="py-3 px-2 text-[11px]">
                          <div className="text-[#17635E]">{op.insuranceStatus}</div>
                          <div className="text-[#5C4D3A]">Credentials: {op.credentialStatus}</div>
                        </td>
                        <td className="py-3 px-2 text-[11px] text-[#352B20]">{op.revenueShareModel}</td>
                        <td className="py-3 pl-2 text-right font-mono text-[11px] text-[#17635E] whitespace-nowrap">
                          {op.operatingStatus}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Incident Reporting Log */}
              <div className="border-t border-[#DDCDAA] pt-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-editorial text-sm font-semibold text-[#352B20]">
                    Safety Incident &amp; Weather Hold Log ({skyIncidents.length})
                  </h4>
                  <ShieldAlert className="h-4 w-4 text-[#765211]" />
                </div>

                <form onSubmit={handleIncidentSubmit} className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                  <select
                    value={incidentAttraction}
                    onChange={(e) => setIncidentAttraction(e.target.value)}
                    className="rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] px-2.5 py-1.5 text-xs text-[#352B20] sm:col-span-4"
                  >
                    {SKY_ADVENTURE_ATTRACTIONS.map((a) => (
                      <option key={a.id} value={a.name}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={incidentSeverity}
                    onChange={(e) => setIncidentSeverity(e.target.value as SkyIncidentItem['severity'])}
                    className="rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] px-2.5 py-1.5 text-xs text-[#352B20] sm:col-span-3"
                  >
                    <option value="Operational Note">Operational Note</option>
                    <option value="Weather Hold">Weather Hold</option>
                    <option value="Minor First-Aid">Minor First-Aid</option>
                  </select>
                  <input
                    type="text"
                    required
                    value={incidentSummary}
                    onChange={(e) => setIncidentSummary(e.target.value)}
                    placeholder="Log inspection note, weather gust or incident..."
                    className="rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] px-3 py-1.5 text-xs text-[#352B20] placeholder:text-[#5C4D3A] sm:col-span-3"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-[#D9B471] px-3 py-1.5 text-xs font-semibold text-[#352B20] hover:bg-[#F0D6A0] sm:col-span-2"
                  >
                    Log Event
                  </button>
                </form>

                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                  {skyIncidents.map((inc) => (
                    <div
                      key={inc.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] px-3 py-2 text-[11px]"
                    >
                      <div>
                        <span className="font-semibold text-[#765211]">{inc.attractionName}</span>{' '}
                        <span className="text-[#5C4D3A]">— {inc.summary}</span>
                      </div>
                      <span className="font-mono text-[10px] text-[#17635E]">
                        {inc.severity} · {inc.at}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Quick Sky Adventure & Virtual Airspace Ticketing / Capacity Demo */}
            <section className="rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-5 xl:col-span-5 space-y-4">
              <div className="border-b border-[#DDCDAA] pb-3">
                <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#765211]">
                  Booking OS Integration
                </div>
                <h3 className="mt-1 font-editorial text-base font-semibold text-[#352B20]">
                  Reserve Sky Adventure or Virtual Airspace Slot
                </h3>
              </div>

              <form onSubmit={handleBookingSubmit} className="space-y-3">
                <div>
                  <label className="block text-xs text-[#5C4D3A]">Attraction / Simulator</label>
                  <select
                    value={bookingAttractionId}
                    onChange={(e) => setBookingAttractionId(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] px-3 py-2 text-xs text-[#352B20]"
                  >
                    {SKY_ADVENTURE_ATTRACTIONS.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name} (${a.suggestedTicketUsd} · {a.realVsVirtual})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-[#5C4D3A]">Visitor / Member Name</label>
                    <input
                      type="text"
                      required
                      value={bookingGuestName}
                      onChange={(e) => setBookingGuestName(e.target.value)}
                      placeholder="e.g. Maya Chen"
                      className="mt-1 w-full rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] px-3 py-2 text-xs text-[#352B20]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#5C4D3A]">Party Size</label>
                    <input
                      type="number"
                      min={1}
                      max={12}
                      value={bookingPartySize}
                      onChange={(e) => setBookingPartySize(Number(e.target.value))}
                      className="mt-1 w-full rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] px-3 py-2 font-mono text-xs text-[#352B20]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-[#5C4D3A]">Time Window</label>
                  <select
                    value={bookingSlot}
                    onChange={(e) => setBookingSlot(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] px-3 py-2 text-xs text-[#352B20]"
                  >
                    <option value="10:00 – 11:00 Morning Clear">10:00 – 11:00 Morning Clear</option>
                    <option value="14:00 – 15:00 Window">14:00 – 15:00 Afternoon</option>
                    <option value="17:30 – 18:30 Sunset Ridge">17:30 – 18:30 Sunset Ridge</option>
                    <option value="20:00 – 21:00 Nighttime Sim">20:00 – 21:00 Nighttime Virtual</option>
                  </select>
                </div>

                <button
                  type="submit"
                  className="w-full rounded-lg bg-[#F1D18A] px-4 py-2 text-xs font-semibold text-[#352B20] hover:bg-[#F1D18A]"
                >
                  Confirm Capacity-Checked Slot
                </button>
              </form>

              <div className="border-t border-[#DDCDAA] pt-3 space-y-2">
                <div className="font-mono text-[10px] uppercase text-[#5C4D3A]">
                  Recent Kestrelith &amp; Virtual Airspace Bookings ({skyBookings.length})
                </div>
                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                  {skyBookings.map((b) => (
                    <div
                      key={b.id}
                      className="rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] px-3 py-2 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#352B20]">{b.attractionName}</span>
                        <span
                          className={`font-mono text-[10px] ${
                            b.status === 'Confirmed' ? 'text-[#17635E]' : 'text-[#A8341C]'
                          }`}
                        >
                          {b.status}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-[#5C4D3A]">
                        {b.guestName} · {b.partySize} guest(s) · {b.slotLabel}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* ============================================================
          TAB 3: DIMENSIONED SVG ARCHITECTURAL BLUEPRINTS & 5 VILLAGES
         ============================================================ */}
      {activeTab === 'blueprints' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-4">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'land-use', label: '01 · 4M Sq Ft Dimensioned Land-Use Plan' },
                  { id: 'villages', label: '02 · 5 Commercial Villages Interactive Shop Grid' },
                  { id: 'waterfront', label: '03 · Waterfront, Pavilion & Café Frontage Plan' },
                  { id: 'circulation', label: '04 · Universal Pedestrian & Service Loops' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setBlueprintMode(m.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                    blueprintMode === m.id
                      ? 'bg-[#D9B471] text-[#352B20]'
                      : 'border border-[#DDCDAA] bg-[#FCFAF4] text-[#5C4D3A] hover:text-[#352B20]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <span className="font-mono text-[11px] text-[#17635E]">
              Architectural Schematic · Scaled Proportions
            </span>
          </div>

          {blueprintMode === 'land-use' && (
            <section className="rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-editorial text-base font-semibold text-[#352B20]">
                    Dimensioned Masterplan Land-Use Blueprint (4,000,000 Sq. Ft.)
                  </h2>
                  <p className="text-xs text-[#5C4D3A]">
                    Includes Veylora Heights mountain perimeter, Lumaqua &amp; Auralith hydro-spine, 8 Park Experiences, 5 Villages, and Kestrelith 300k sf reserve.
                  </p>
                </div>
                <span className="font-mono text-xs text-[#765211]">Scale: 1 Grid = 100 ft</span>
              </div>

              <div className="overflow-x-auto rounded-xl border border-[#DDCDAA] bg-[#FCFAF4] p-4">
                <svg
                  viewBox="0 0 1000 540"
                  className="w-full min-w-[720px]"
                  role="img"
                  aria-label="Dimensioned Masterplan Land-Use Plan for Aurelia Sanctuary Park"
                >
                  {/* Grid Backdrop */}
                  <defs>
                    <pattern id="archGrid" width="40" height="40" patternUnits="userSpaceOnUse">
                      <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#DDCDAA" strokeWidth="1" />
                    </pattern>
                  </defs>
                  <rect width="1000" height="540" fill="#FCFAF4" />
                  <rect width="1000" height="540" fill="url(#archGrid)" />

                  {/* Outer Veylora Heights Mountain & Sylvarune Forest Perimeter */}
                  <rect x="28" y="28" width="944" height="484" rx="22" fill="#FAF5EA" stroke="#A17127" strokeWidth="2" strokeDasharray="6 4" />
                  <text x="48" y="52" fill="#17635E" fontSize="11" fontFamily="monospace">
                    VEYLORA HEIGHTS &amp; SYLVARUNE FOREST RING · GRAND BOTANICAL GARDENS (650,000 SF)
                  </text>

                  {/* Northern Starlight Lagoon + Faunora Reserve + Conservatories */}
                  <ellipse cx="500" cy="128" rx="235" ry="62" fill="#FAF5EA" stroke="#A17127" strokeWidth="2" />
                  <text x="500" y="96" textAnchor="middle" fill="#17635E" fontSize="11" fontFamily="monospace">
                    FAUNORA RESERVE &amp; SANCTUARY (&lt;45 dBA QUIET ZONE)
                  </text>
                  {/* Trio Geodesic Conservatories */}
                  <polygon points="500,98 528,116 528,144 500,162 472,144 472,116" fill="#D9B471" fillOpacity="0.28" stroke="#C19644" strokeWidth="2" />
                  <polygon points="424,108 446,120 446,142 424,154 402,142 402,120" fill="#F1D18A" fillOpacity="0.24" stroke="#A17127" strokeWidth="1.5" />
                  <polygon points="576,108 598,120 598,142 576,154 554,142 554,120" fill="#F1D18A" fillOpacity="0.24" stroke="#A17127" strokeWidth="1.5" />
                  <text x="500" y="177" textAnchor="middle" fill="#765211" fontSize="10" fontFamily="monospace">
                    LIVING PLANET CONSERVATORIES (250,000 SF)
                  </text>

                  {/* Lumaqua Central River & Grand Water Gardens */}
                  <rect x="462" y="188" width="76" height="236" rx="10" fill="#FAF5EA" stroke="#A17127" strokeWidth="2" />
                  <text x="500" y="308" textAnchor="middle" fill="#17635E" fontSize="10" fontFamily="monospace" transform="rotate(-90 500 308)">
                    AURALITH FALLS &amp; LUMAQUA WATER GARDENS (350,000 SF)
                  </text>

                  {/* 3 Arched Sky Bridges (Aerivane Trail) */}
                  {[230, 300, 370].map((yPos, idx) => (
                    <g key={yPos}>
                      <rect x="424" y={yPos} width="152" height="14" rx="4" fill="#D9B471" fillOpacity="0.85" />
                      <text x="500" y={yPos + 10} textAnchor="middle" fill="#352B20" fontSize="8" fontWeight="bold" fontFamily="monospace">
                        AERIVANE SKY-BRIDGE {idx + 1}
                      </text>
                    </g>
                  ))}

                  {/* West Wing Zones */}
                  <rect x="74" y="198" width="330" height="100" rx="10" fill="#F3E9D3" stroke="#C19644" strokeWidth="1.5" />
                  <text x="239" y="226" textAnchor="middle" fill="#765211" fontSize="11" fontWeight="bold" fontFamily="monospace">
                    ARTS &amp; CULTURE GARDENS (200,000 SF)
                  </text>
                  <text x="239" y="246" textAnchor="middle" fill="#5C4D3A" fontSize="10" fontFamily="monospace">
                    Meridian Helices + Amphitheater + AC Village (20 Shops)
                  </text>
                  <rect x="92" y="260" width="294" height="24" rx="4" fill="#D9B471" fillOpacity="0.2" stroke="#C19644" />
                  <text x="239" y="276" textAnchor="middle" fill="#765211" fontSize="9.5" fontFamily="monospace">
                    AC-001..AC-020 (14,500 SF) · WN-001..WN-015 Wellness (11,000 SF)
                  </text>

                  <rect x="74" y="314" width="330" height="110" rx="10" fill="#FAF5EA" stroke="#CCB58C" strokeWidth="1.5" />
                  <text x="239" y="344" textAnchor="middle" fill="#5C4D3A" fontSize="11" fontWeight="bold" fontFamily="monospace">
                    FLORAL KINGDOM &amp; NYMBREL HOLLOW (250,000 SF)
                  </text>
                  <text x="239" y="364" textAnchor="middle" fill="#5C4D3A" fontSize="10" fontFamily="monospace">
                    Pollinator Terraces + Garden Promenade Village (25 Shops)
                  </text>
                  <rect x="92" y="380" width="294" height="26" rx="4" fill="#BFE3D6" fillOpacity="0.25" stroke="#A17127" />
                  <text x="239" y="397" textAnchor="middle" fill="#17635E" fontSize="9.5" fontFamily="monospace">
                    GP-001..GP-025 (20,500 SF) · WQ Waterfront West (17,500 SF)
                  </text>

                  {/* East Wing Zones: Entertainment Gardens & Kestrelith Sky Adventure */}
                  <rect x="596" y="198" width="330" height="100" rx="10" fill="#F3E9D3" stroke="#A17127" strokeWidth="1.5" />
                  <text x="761" y="226" textAnchor="middle" fill="#17635E" fontSize="11" fontWeight="bold" fontFamily="monospace">
                    ENTERTAINMENT GARDENS (200,000 SF) + EQ VILLAGE
                  </text>
                  <text x="761" y="246" textAnchor="middle" fill="#5C4D3A" fontSize="10" fontFamily="monospace">
                    Festival Lawn · EQ-001..EQ-020 (16,500 SF · 20 Shops)
                  </text>
                  <text x="761" y="274" textAnchor="middle" fill="#17635E" fontSize="10" fontFamily="monospace">
                    AERIVANE SKY &amp; ADVENTURE GARDENS (100,000 SF CORE)
                  </text>

                  <rect x="596" y="314" width="330" height="110" rx="10" fill="#FAF5EA" stroke="#C19644" strokeWidth="2" strokeDasharray="5 3" />
                  <text x="761" y="342" textAnchor="middle" fill="#765211" fontSize="11" fontWeight="bold" fontFamily="monospace">
                    KESTRELITH GROUNDS SKY ADVENTURE (300,000 SF)
                  </text>
                  <text x="761" y="362" textAnchor="middle" fill="#352B20" fontSize="9.5" fontFamily="monospace">
                    Controlled Pads: Zipline · Tethered Balloon · Rope Course · Swing
                  </text>
                  <text x="761" y="380" textAnchor="middle" fill="#352B20" fontSize="9.5" fontFamily="monospace">
                    Indoor Skydiving · Sky Tower · Flight Centre + Virtual Airspace
                  </text>
                  <text x="761" y="400" textAnchor="middle" fill="#A8341C" fontSize="9" fontFamily="monospace">
                    *Tandem Paragliding Off-Site Partner Only (Not Over Crowds)
                  </text>

                  {/* Southern Threshold: Digital Commerce Square & District A-Z Interface */}
                  <rect x="180" y="438" width="640" height="54" rx="8" fill="#FAF5EA" stroke="#C19644" strokeWidth="2" />
                  <text x="500" y="462" textAnchor="middle" fill="#765211" fontSize="11" fontWeight="bold" fontFamily="monospace">
                    DIGITAL COMMERCE SQUARE &amp; SURROUNDING PROMENADES (600,000 SF) → TO DISTRICTS A–Z
                  </text>
                  <text x="500" y="480" textAnchor="middle" fill="#5C4D3A" fontSize="9.5" fontFamily="monospace">
                    Step-Free (≤5% Grade) Arrival Plazas · Commercial Envelope 400k SF · Visitor Facilities 400k SF
                  </text>

                  {/* North Arrow & Scale Bar */}
                  <g transform="translate(916, 68)">
                    <circle cx="0" cy="0" r="22" fill="#FAF5EA" stroke="#C19644" strokeWidth="1.5" />
                    <polygon points="0,-16 5,2 0,-2 -5,2" fill="#D9B471" />
                    <text x="0" y="14" textAnchor="middle" fill="white" fontSize="9" fontFamily="monospace">
                      N
                    </text>
                  </g>
                  <g transform="translate(48, 496)">
                    <line x1="0" y1="0" x2="100" y2="0" stroke="#C19644" strokeWidth="2.5" />
                    <line x1="0" y1="-5" x2="0" y2="5" stroke="#C19644" strokeWidth="2" />
                    <line x1="50" y1="-4" x2="50" y2="4" stroke="#C19644" strokeWidth="1.5" />
                    <line x1="100" y1="-5" x2="100" y2="5" stroke="#C19644" strokeWidth="2" />
                    <text x="0" y="-8" fill="#5C4D3A" fontSize="9" fontFamily="monospace">0</text>
                    <text x="45" y="-8" fill="#5C4D3A" fontSize="9" fontFamily="monospace">250ft</text>
                    <text x="90" y="-8" fill="#765211" fontSize="9" fontFamily="monospace">500ft</text>
                  </g>
                </svg>
              </div>
            </section>
          )}

          {blueprintMode === 'villages' && (
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
              <section className="rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-5 xl:col-span-8 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DDCDAA] pb-3">
                  <div>
                    <h2 className="font-editorial text-base font-semibold text-[#352B20]">
                      Interactive Commercial Village Floor Plan (100 Shops · 80,000 Sq. Ft.)
                    </h2>
                    <p className="text-xs text-[#5C4D3A]">
                      Select any Village and click a numbered shop bay to inspect interior concept, neighbors &amp; lease status.
                    </p>
                  </div>
                </div>

                {/* 5 Village Selector Pills */}
                <div className="flex flex-wrap gap-2">
                  {COMMERCIAL_VILLAGES.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => {
                        setSelectedVillageId(v.id);
                        const first = PARK_SHOP_UNITS.find((u) => u.villageId === v.id);
                        if (first) setSelectedShopCode(first.code);
                      }}
                      className={`rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                        selectedVillageId === v.id
                          ? 'border-[#C19644] bg-[#F3E9D3] text-[#352B20]'
                          : 'border-[#DDCDAA] bg-[#FCFAF4] text-[#5C4D3A] hover:text-[#352B20]'
                      }`}
                    >
                      <div className="font-semibold">{v.name}</div>
                      <div className="font-mono text-[10px] text-[#765211]">
                        {v.shopCount} shops · {formatSqFt(v.totalRentableSqFt)} · {formatCurrency(v.grossMonthlyAsk)}/mo
                      </div>
                    </button>
                  ))}
                </div>

                {/* Floor Plan Grid of Selected Village */}
                <div className="rounded-xl border border-[#DDCDAA] bg-[#FCFAF4] p-4 space-y-3">
                  <div className="flex items-center justify-between text-[11px] font-mono text-[#17635E]">
                    <span>COVERED PARK PROMENADE (≤3% GRADE ACCESS)</span>
                    <span>
                      {COMMERCIAL_VILLAGES.find((v) => v.id === selectedVillageId)?.leasingWave}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                    {villageShopsForPlan.map((shop) => {
                      const isReserved = reservedSet.has(shop.code);
                      const isSelected = inspectedShop.code === shop.code;
                      return (
                        <button
                          key={shop.code}
                          type="button"
                          onClick={() => setSelectedShopCode(shop.code)}
                          className={`rounded-lg border p-2.5 text-left transition-colors ${
                            isSelected
                              ? 'border-[#C19644] bg-[#F3E9D3]'
                              : isReserved
                                ? 'border-[#A17127]/45 bg-[#FCFAF4]'
                                : 'border-[#DDCDAA] bg-[#FAF5EA] hover:border-[#A17127]/50'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-mono text-xs font-bold text-[#765211]">
                              {shop.code}
                            </span>
                            <span className="font-mono text-[10px] text-[#5C4D3A]">
                              {shop.sqFt}sf
                            </span>
                          </div>
                          <div className="mt-1 truncate text-[11px] font-medium text-[#352B20]">
                            {shop.tier}
                          </div>
                          <div className="mt-1 flex items-center justify-between text-[10px]">
                            <span className="font-mono text-[#765211]">${shop.monthlyRateUsd}</span>
                            <span className={isReserved ? 'text-[#17635E]' : 'text-[#17635E]'}>
                              {isReserved ? 'Reserved' : 'Open'}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="border-t border-[#DDCDAA] pt-2 text-center font-mono text-[10px] text-[#5C4D3A]">
                    REAR SUBTERRANEAN SERVICE &amp; DELIVERY CORRIDOR (HIDDEN FROM PARK GUESTS)
                  </div>
                </div>
              </section>

              {/* Selected Shop Interior & Storefront Concept Inspector */}
              <aside className="rounded-xl border border-[#C19644]/35 bg-[#FAF5EA] p-5 xl:col-span-4 space-y-4">
                <div className="flex items-start justify-between gap-2 border-b border-[#DDCDAA] pb-3">
                  <div>
                    <div className="font-mono text-[11px] font-semibold text-[#765211]">
                      {inspectedShop.code} · {inspectedShop.villageName}
                    </div>
                    <h3 className="mt-0.5 font-editorial text-base font-bold text-[#352B20]">
                      {inspectedShop.conceptName}
                    </h3>
                  </div>
                  <span
                    className={`rounded px-2 py-0.5 font-mono text-[10px] ${
                      reservedSet.has(inspectedShop.code)
                        ? 'bg-[#BFE3D6]/15 text-[#17635E]'
                        : 'bg-[#F1D18A]/20 text-[#17635E]'
                    }`}
                  >
                    {reservedSet.has(inspectedShop.code) ? 'Reserved' : 'Available'}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] p-3 text-xs">
                  <div>
                    <div className="text-[10px] text-[#5C4D3A]">Tier &amp; Size</div>
                    <div className="font-mono font-semibold text-[#352B20]">
                      {inspectedShop.tier} ({inspectedShop.sqFt} sf)
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[#5C4D3A]">Frontage</div>
                    <div className="font-mono font-semibold text-[#352B20]">{inspectedShop.frontageFt} ft</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[#5C4D3A]">Proposed Rate</div>
                    <div className="font-mono font-semibold text-[#765211]">
                      ${inspectedShop.monthlyRateUsd}/mo
                    </div>
                  </div>
                </div>

                <div className="space-y-2.5 text-xs">
                  <div>
                    <div className="font-mono text-[10px] uppercase text-[#17635E]">Interior Design Concept</div>
                    <p className="mt-0.5 text-[#352B20]">{inspectedShop.interiorConcept}</p>
                  </div>
                  <div>
                    <div className="font-mono text-[10px] uppercase text-[#17635E]">Storefront &amp; Elevation</div>
                    <p className="mt-0.5 text-[#352B20]">{inspectedShop.storefrontNote}</p>
                  </div>
                  <div>
                    <div className="font-mono text-[10px] uppercase text-[#17635E]">Neighboring Units &amp; Access</div>
                    <p className="mt-0.5 text-[#5C4D3A]">Adjacent: {inspectedShop.adjacentUnits}</p>
                    <p className="mt-0.5 text-[#5C4D3A]">{inspectedShop.accessRoute}</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onToggleReserveShop(inspectedShop.code)}
                  className={`inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-4 py-2.5 text-xs font-semibold transition-colors ${
                    reservedSet.has(inspectedShop.code)
                      ? 'border border-[#C19644]/50 bg-[#FCFAF4] text-[#765211] hover:bg-[#F3E9D3]'
                      : 'bg-[#D9B471] text-[#352B20] hover:bg-[#F0D6A0]'
                  }`}
                >
                  <Bookmark className="h-3.5 w-3.5" />
                  <span>
                    {reservedSet.has(inspectedShop.code)
                      ? `Release Reservation (${inspectedShop.code})`
                      : `Reserve Shop Unit (${inspectedShop.code})`}
                  </span>
                </button>
              </aside>
            </div>
          )}

          {(blueprintMode === 'waterfront' || blueprintMode === 'circulation') && (
            <section className="rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-5 space-y-4">
              <h2 className="font-editorial text-base font-semibold text-[#352B20]">
                {blueprintMode === 'waterfront'
                  ? 'Waterfront Promenade, Restaurant Frontages & Conservatory Pavilion Plan'
                  : 'Pedestrian Mobility, Universal Accessibility (≤5% Grade) & Service Access Loops'}
              </h2>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="rounded-xl border border-[#DDCDAA] bg-[#FCFAF4] p-4 space-y-2">
                  <div className="font-mono text-[10px] uppercase text-[#17635E]">
                    {blueprintMode === 'waterfront' ? 'Waterfront Dining Terrace Spec' : 'Primary Step-Free Loop'}
                  </div>
                  <div className="font-mono text-lg font-bold text-[#352B20]">
                    {blueprintMode === 'waterfront' ? '1,450+ Promenade Seats' : '≤ 5.0% Max Slope'}
                  </div>
                  <p className="text-xs text-[#5C4D3A]">
                    {blueprintMode === 'waterfront'
                      ? 'Cantilevered travertine decks along Lumaqua keep a minimum 18 ft unobstructed pedestrian boardwalk clear of café tables.'
                      : 'Every trail from Digital Commerce Square across Aerivane Sky-Bridges to Conservatory aerial canopies operates step-free with zero mandatory stairs.'}
                  </p>
                </div>
                <div className="rounded-xl border border-[#DDCDAA] bg-[#FCFAF4] p-4 space-y-2">
                  <div className="font-mono text-[10px] uppercase text-[#765211]">
                    {blueprintMode === 'waterfront' ? 'Pavilion Roof Integration' : 'Subterranean Service Loop'}
                  </div>
                  <div className="font-mono text-lg font-bold text-[#352B20]">
                    {blueprintMode === 'waterfront' ? 'Champagne Gold Canopies' : '100% Pedestrian Separation'}
                  </div>
                  <p className="text-xs text-[#5C4D3A]">
                    {blueprintMode === 'waterfront'
                      ? 'Destination 2,000 sf dining pavilions feature retractable acoustic glazing and rainwater harvesting pergola roofs.'
                      : 'All Village restocking, waste compaction, and maintenance vehicles route below-grade or outside park guest hours (before 08:30).'}
                  </p>
                </div>
                <div className="rounded-xl border border-[#DDCDAA] bg-[#FCFAF4] p-4 space-y-2">
                  <div className="font-mono text-[10px] uppercase text-[#17635E]">
                    {blueprintMode === 'waterfront' ? 'Acoustic & Dark-Sky Rule' : 'Emergency & First-Aid Lanes'}
                  </div>
                  <div className="font-mono text-lg font-bold text-[#352B20]">
                    {blueprintMode === 'waterfront' ? '< 45 dBA Sanctuary Edge' : '12 ft Emergency Spur Access'}
                  </div>
                  <p className="text-xs text-[#5C4D3A]">
                    {blueprintMode === 'waterfront'
                      ? 'Warm cut-off downlighting illuminates dining terraces without spilling glare onto Lumaqua water or Faunora Reserve.'
                      : 'Dedicated camouflaged emergency access spurs link Kestrelith adventure pads and Conservatory hubs directly to perimeter emergency bays.'}
                  </p>
                </div>
              </div>
            </section>
          )}
        </div>
      )}

      {/* ============================================================
          TAB 4: 100-SHOP LEASING REGISTER & FINANCIAL SCENARIOS
         ============================================================ */}
      {activeTab === 'leasing' && (
        <div className="space-y-6">
          {/* Interactive Occupancy & NOI Sensitivity Model */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <section className="rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-5 xl:col-span-7 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DDCDAA] pb-3">
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#765211]">
                    Proposed Initial Commercial Licensing Rates (Not Appraised Market Rates)
                  </div>
                  <h2 className="mt-1 font-editorial text-base font-semibold text-[#352B20]">
                    Occupancy Sensitivity &amp; Net Operating Income (NOI)
                  </h2>
                </div>
                <span className="font-mono text-xs text-[#17635E]">
                  60 Small · 30 Std · 10 Dest = 80,000 SF
                </span>
              </div>

              <div className="rounded-xl border border-[#DDCDAA] bg-[#FCFAF4] p-4 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="occ-slider" className="font-medium text-[#352B20]">
                    Interactive Occupancy Stress-Test: <strong className="text-[#765211]">{occupancySliderPct}%</strong> ({liveOccupancyStats.occupiedUnits} shops · {formatSqFt(liveOccupancyStats.leasedSqFt)})
                  </label>
                  <span className="font-mono font-semibold text-[#17635E]">
                    NOI: {formatCurrency(liveOccupancyStats.noiAnnual)}/yr
                  </span>
                </div>
                <input
                  id="occ-slider"
                  type="range"
                  min={50}
                  max={100}
                  step={5}
                  value={occupancySliderPct}
                  onChange={(e) => setOccupancySliderPct(Number(e.target.value))}
                  className="w-full accent-[#A17127]"
                />
                <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                  <div>
                    <div className="text-[10px] text-[#5C4D3A]">Gross Monthly</div>
                    <div className="font-mono font-semibold tabular-nums text-[#352B20]">
                      {formatCurrency(liveOccupancyStats.grossMonthly)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[#5C4D3A]">Gross Annual</div>
                    <div className="font-mono font-semibold tabular-nums text-[#765211]">
                      {formatCurrency(liveOccupancyStats.grossAnnual)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[#5C4D3A]">Vacancy Loss</div>
                    <div className="font-mono tabular-nums text-[#A8341C]">
                      -{formatCurrency(liveOccupancyStats.vacancyLoss)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[#5C4D3A]">Op &amp; Promo Cost</div>
                    <div className="font-mono tabular-nums text-[#5C4D3A]">
                      -{formatCurrency(liveOccupancyStats.opCost)}
                    </div>
                  </div>
                </div>
              </div>

              {/* 50% / 70% / 85% / 100% Benchmark Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#DDCDAA] font-mono text-[10px] uppercase text-[#5C4D3A]">
                      <th className="py-2 pr-3">Occupancy Scenario</th>
                      <th className="py-2 px-2 text-right">Units / SF</th>
                      <th className="py-2 px-2 text-right">Gross Annual</th>
                      <th className="py-2 px-2 text-right">Vacancy</th>
                      <th className="py-2 px-2 text-right">Op/Promo</th>
                      <th className="py-2 pl-2 text-right">Est. NOI</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DDCDAA]">
                    {financialScenarios.map((row) => (
                      <tr key={row.occupancyPct}>
                        <td className="py-2.5 pr-3 font-medium text-[#352B20]">{row.label}</td>
                        <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[#5C4D3A]">
                          {row.occupiedUnits} · {row.leasedSqFt.toLocaleString('en-US')}
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[#765211]">
                          {formatCurrency(row.grossAnnualRent)}
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[#A8341C]">
                          {formatCurrency(row.vacancyLossAnnual)}
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[#5C4D3A]">
                          {formatCurrency(row.operatingAndPromoCostAnnual)}
                        </td>
                        <td className="py-2.5 pl-2 text-right font-mono font-semibold tabular-nums text-[#17635E]">
                          {formatCurrency(row.netOperatingIncomeAnnual)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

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
                  Showing <strong className="font-mono text-[#352B20]">{filteredShops.length}</strong> of 100 units · Proposed initial monthly rates ($399 Small / $699 Standard / $1,299 Destination).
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
                  <option value="Small">Small (500 sf · $399/mo)</option>
                  <option value="Standard">Standard (1,000 sf · $699/mo)</option>
                  <option value="Destination">Destination (2,000 sf · $1,299/mo)</option>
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
