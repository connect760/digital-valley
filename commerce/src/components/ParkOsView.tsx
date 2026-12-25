import { useMemo, useState } from 'react';
import {
  Accessibility,
  BarChart3,
  BookOpen,
  Calendar,
  CheckCircle2,
  Compass,
  CreditCard,
  GraduationCap,
  HeartHandshake,
  Layers,
  Loader2,
  Lock,
  Palette,
  Plane,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Store,
  Ticket,
  Users,
} from 'lucide-react';
import {
  ANALYTICS_KPI_16,
  ANNUAL_PROGRAMME_CALENDAR,
  COMMERCIAL_REVENUE_STREAMS_12,
  COMPARATIVE_PARK_BENCHMARKS,
  DIGITAL_SERVICE_CATEGORIES_25,
  DIGITAL_SERVICE_LISTINGS,
  EMPLOYMENT_CATEGORIES_14,
  ENTERTAINMENT_DIVISIONS_12,
  GOVERNANCE_SAFETY_CHARTER,
  GREAT_PARK_DIGITAL_OS_MODULES,
  PARK_FINANCIAL_SCENARIOS,
  TECHNICAL_MVP_BLUEPRINT,
  WORKFORCE_PLANNING_STAGES,
  type DigitalServiceCategory,
  type ParkOsModuleSpec,
} from '../data/parkOsData';
import type { DashboardView } from '../types';
import { formatCurrency } from '../utils/format';
import type { SkyBookingItem } from './GreatParkView';

export interface ParkJobApplication {
  id: string;
  categoryTitle: string;
  applicantName: string;
  email: string;
  portfolioOrNote: string;
  preferredModel: string;
  submittedAt: string;
}

export interface ParkEventSubmission {
  id: string;
  organizerName: string;
  eventTitle: string;
  division: string;
  preferredCadence: string;
  accessType: 'Free Community' | 'Ticketed' | 'Sponsored';
  submittedAt: string;
}

export interface ParkCreatorSubmission {
  id: string;
  creatorName: string;
  projectTitle: string;
  categoryName: string;
  ipAttested: boolean;
  submittedAt: string;
}

interface ParkOsViewProps {
  memberIdentityLabel: string;
  skyBookings: SkyBookingItem[];
  skyWeatherAlertActive: boolean;
  savedServiceIds: string[];
  onToggleSaveService: (serviceId: string) => void;
  jobApplications: ParkJobApplication[];
  onSubmitJobApplication: (app: Omit<ParkJobApplication, 'id' | 'submittedAt'>) => void;
  eventSubmissions: ParkEventSubmission[];
  onSubmitEventProposal: (proposal: Omit<ParkEventSubmission, 'id' | 'submittedAt'>) => void;
  creatorSubmissions: ParkCreatorSubmission[];
  onSubmitCreatorWork: (item: Omit<ParkCreatorSubmission, 'id' | 'submittedAt'>) => void;
  onNavigate: (view: DashboardView) => void;
  onOpenOfferDrawer?: () => void;
}

const PILLARS: ('All' | DigitalServiceCategory['pillar'])[] = [
  'All',
  'Entertainment',
  'Tourism & Visitor Services',
  'Education & Creativity',
  'Lifestyle & Personal Services',
  'Commerce & Professional Services',
];

function buildDeterministicParkGuideReply(
  question: string,
  accessibilityNeeded: boolean,
): string {
  const q = question.toLowerCase();
  const accessNote = accessibilityNeeded
    ? ' All recommended routes stay strictly on step-free ≤5% grade paths with elevator access to Aerivane Sky-Bridges and Conservatory canopy walks.'
    : '';

  if (q.includes('paragliding') || q.includes('flight') || q.includes('balloon') || q.includes('sky')) {
    return `Kestrelith Grounds reserves 300,000 sq ft within our Entertainment allocation for controlled aerial attractions (Sky Zipline, Tethered Panoramic Balloon, Observation Sky Tower, Indoor Skydiving & Aviation Centre). Physical Tandem Paragliding never launches over crowded park paths—it operates only through an authorized off-site aviation partner with airspace & emergency landing fields. For zero-risk weather-free flying, try our Virtual Paragliding & Balloon experiences in Digital Valley Virtual Airspace.${accessNote}`;
  }
  if (q.includes('quiet') || q.includes('medit') || q.includes('sanctuary') || q.includes('free')) {
    return `The entire 2,000,000 sq ft Core Park—including Sylvarune Forest, Auralith Falls, Floral Kingdom, and Faunora Reserve (<45 dBA acoustic quiet zone)—is permanently free with zero paywalls. Wellness Quarter offers quiet boardwalk entrances beside Starlight Lagoon.${accessNote}`;
  }
  if (q.includes('shop') || q.includes('eat') || q.includes('cafe') || q.includes('dining')) {
    return `You can explore 100 curated shops across 5 Villages (Garden Promenade, Waterfront Quarter, Arts & Culture Quarter, Entertainment Quarter, and Wellness Quarter), featuring 1,450+ shaded waterfront and terrace seats along Lumaqua River.${accessNote}`;
  }
  return `Welcome to Aurelia Sanctuary Park! Start at Digital Commerce Square (free core entry), follow the Lumaqua River boardwalk toward Auralith Falls, cross the Aerivane Sky-Bridges, and visit Living Planet Conservatories or Kestrelith Aviation Centre.${accessNote}`;
}

export function ParkOsView({
  memberIdentityLabel,
  skyBookings,
  skyWeatherAlertActive,
  savedServiceIds,
  onToggleSaveService,
  jobApplications,
  onSubmitJobApplication,
  eventSubmissions,
  onSubmitEventProposal,
  creatorSubmissions,
  onSubmitCreatorWork,
  onNavigate,
  onOpenOfferDrawer,
}: ParkOsViewProps) {
  const [activeModule, setActiveModule] = useState<ParkOsModuleSpec['id']>('marketplace-os');
  const [pillarFilter, setPillarFilter] = useState<'All' | DigitalServiceCategory['pillar']>('All');
  const [serviceSearch, setServiceSearch] = useState('');

  // Experience OS state (Accessibility + AI Park Guide)
  const [accessibilityStepFree, setAccessibilityStepFree] = useState(true);
  const [accessibilityAudioDesc, setAccessibilityAudioDesc] = useState(false);
  const [accessibilityQuietZone, setAccessibilityQuietZone] = useState(false);
  const [guideQuestion, setGuideQuestion] = useState(
    'Plan a calm, step-free afternoon across Auralith Falls, Conservatories, and Virtual Airspace.',
  );
  const [guideReply, setGuideReply] = useState<string | null>(null);
  const [guideLoading, setGuideLoading] = useState(false);
  const [guideSourceLabel, setGuideSourceLabel] = useState<'AI' | 'Local Guide' | null>(null);

  // Creator OS & Workforce 14 categories + application
  const [selectedEmpId, setSelectedEmpId] = useState<string>(EMPLOYMENT_CATEGORIES_14[0].id);
  const [applicantName, setApplicantName] = useState('');
  const [applicantEmail, setApplicantEmail] = useState('');
  const [applicantNote, setApplicantNote] = useState('');

  // Creator work submission
  const [creatorName, setCreatorName] = useState('');
  const [creatorTitle, setCreatorTitle] = useState('');
  const [creatorCategory, setCreatorCategory] = useState(DIGITAL_SERVICE_CATEGORIES_25[10].name);
  const [creatorIpConfirmed, setCreatorIpConfirmed] = useState(false);

  // Events OS submission
  const [organizerName, setOrganizerName] = useState('');
  const [eventTitle, setEventTitle] = useState('');
  const [eventDivision, setEventDivision] = useState(ENTERTAINMENT_DIVISIONS_12[2].name);
  const [eventCadence, setEventCadence] = useState('Monthly');
  const [eventAccess, setEventAccess] = useState<ParkEventSubmission['accessType']>('Free Community');

  const savedSet = useMemo(() => new Set(savedServiceIds), [savedServiceIds]);

  const filteredCategories = useMemo(() => {
    const q = serviceSearch.trim().toLowerCase();
    return DIGITAL_SERVICE_CATEGORIES_25.filter((cat) => {
      if (pillarFilter !== 'All' && cat.pillar !== pillarFilter) return false;
      if (!q) return true;
      return (
        cat.name.toLowerCase().includes(q) ||
        cat.description.toLowerCase().includes(q) ||
        cat.providerType.toLowerCase().includes(q)
      );
    });
  }, [pillarFilter, serviceSearch]);

  const filteredListings = useMemo(() => {
    const q = serviceSearch.trim().toLowerCase();
    return DIGITAL_SERVICE_LISTINGS.filter((item) => {
      if (pillarFilter !== 'All' && item.pillar !== pillarFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.categoryName.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q)
      );
    });
  }, [pillarFilter, serviceSearch]);

  const selectedEmployment = useMemo(
    () =>
      EMPLOYMENT_CATEGORIES_14.find((e) => e.id === selectedEmpId) || EMPLOYMENT_CATEGORIES_14[0],
    [selectedEmpId],
  );

  const handleAskParkGuide = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = guideQuestion.trim();
    if (!q) return;
    setGuideLoading(true);
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}api/park-guide`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: q,
          accessibilityNeeded: accessibilityStepFree || accessibilityAudioDesc,
          timeOfDay: accessibilityQuietZone ? 'night' : 'day',
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { answer?: string };
        if (data.answer) {
          setGuideReply(data.answer);
          setGuideSourceLabel('AI');
          return;
        }
      }
      setGuideReply(buildDeterministicParkGuideReply(q, accessibilityStepFree));
      setGuideSourceLabel('Local Guide');
    } catch {
      setGuideReply(buildDeterministicParkGuideReply(q, accessibilityStepFree));
      setGuideSourceLabel('Local Guide');
    } finally {
      setGuideLoading(false);
    }
  };

  const handleJobSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!applicantName.trim() || !applicantEmail.trim()) return;
    onSubmitJobApplication({
      categoryTitle: selectedEmployment.title,
      applicantName: applicantName.trim(),
      email: applicantEmail.trim(),
      portfolioOrNote: applicantNote.trim() || 'Ready for onboarding & credential verification.',
      preferredModel: selectedEmployment.workModel,
    });
    setApplicantName('');
    setApplicantEmail('');
    setApplicantNote('');
  };

  const handleCreatorSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!creatorName.trim() || !creatorTitle.trim() || !creatorIpConfirmed) return;
    onSubmitCreatorWork({
      creatorName: creatorName.trim(),
      projectTitle: creatorTitle.trim(),
      categoryName: creatorCategory,
      ipAttested: creatorIpConfirmed,
    });
    setCreatorName('');
    setCreatorTitle('');
    setCreatorIpConfirmed(false);
  };

  const handleEventSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!organizerName.trim() || !eventTitle.trim()) return;
    onSubmitEventProposal({
      organizerName: organizerName.trim(),
      eventTitle: eventTitle.trim(),
      division: eventDivision,
      preferredCadence: eventCadence,
      accessType: eventAccess,
    });
    setOrganizerName('');
    setEventTitle('');
  };

  return (
    <div className="space-y-6">
      {/* Header Lockup */}
      <section className="rounded-2xl border border-[#A17127]/40 bg-[#FAF5EA] p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#17635E]">
              Unified Platform Division · Shared Digital Commerce Square Identity
            </div>
            <h1 className="mt-1.5 font-editorial text-2xl font-bold tracking-wide text-[#352B20] sm:text-3xl">
              GREAT PARK DIGITAL OS &amp; 25-Category Service Marketplace
            </h1>
            <p className="mt-2 max-w-3xl text-xs leading-relaxed text-[#5C4D3A]">
              Eight interconnected operating modules uniting visitor relaxation, Digital Valley Virtual Airspace, education academies, 14 creator &amp; workforce tracks, events, merchant-autonomous settlements, and KPI governance under active identity <strong className="font-mono text-[#765211]">{memberIdentityLabel}</strong>.
            </p>
          </div>

          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('great-park')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#C19644]/45 bg-[#FCFAF4] px-3.5 py-2 text-xs font-medium text-[#765211] hover:bg-[#F3E9D3]"
            >
              <Layers className="h-3.5 w-3.5" />
              <span>Park Architecture &amp; 100 Shops</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('corridor-3d')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#F1D18A] px-3.5 py-2 text-xs font-semibold text-[#352B20] hover:bg-[#F1D18A]"
            >
              <Compass className="h-3.5 w-3.5" />
              <span>Open 3D World</span>
            </button>
          </div>
        </div>

        {/* 8 Interconnected Modules Grid */}
        <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-8">
          {GREAT_PARK_DIGITAL_OS_MODULES.map((mod) => {
            const active = activeModule === mod.id;
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => setActiveModule(mod.id)}
                className={`rounded-xl border p-2.5 text-left transition-colors ${
                  active
                    ? 'border-[#C19644] bg-[#F3E9D3] text-[#352B20]'
                    : 'border-[#DDCDAA] bg-[#FCFAF4] text-[#5C4D3A] hover:border-[#A17127]/50 hover:text-[#352B20]'
                }`}
              >
                <div className="font-mono text-[10px] text-[#17635E]">{mod.number}</div>
                <div className="mt-0.5 text-xs font-semibold leading-tight">{mod.name}</div>
              </button>
            );
          })}
        </div>

        {/* Quick-Access Strip for Payments & Revenue OS (M7) and Analytics OS (M8) */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DDCDAA] bg-[#FCFAF4] px-4 py-3 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#5C4D3A]">
              Active Identity: <strong className="text-[#765211]">{memberIdentityLabel}</strong>
            </span>
            <button
              type="button"
              onClick={() => setActiveModule('payments-os')}
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-[10.5px] transition-colors ${
                activeModule === 'payments-os'
                  ? 'border-[#C19644] bg-[#F3E9D3] text-[#765211]'
                  : 'border-[#DDCDAA] text-[#352B20] hover:border-[#C19644]/60'
              }`}
            >
              <CreditCard className="h-3 w-3 text-[#765211]" />
              <span>M7 · Payments &amp; Revenue OS</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveModule('analytics-os')}
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-[10.5px] transition-colors ${
                activeModule === 'analytics-os'
                  ? 'border-[#A17127] bg-[#FAF5EA] text-[#17635E]'
                  : 'border-[#DDCDAA] text-[#352B20] hover:border-[#A17127]/60'
              }`}
            >
              <BarChart3 className="h-3 w-3 text-[#17635E]" />
              <span>M8 · Analytics OS</span>
            </button>
          </div>
          <span className="font-mono text-[10px] text-[#17635E]">Dual-Ledger Ready</span>
        </div>
      </section>

      {/* ============================================================
          MODULE 1: MARKETPLACE OS (25 CATEGORIES)
         ============================================================ */}
      {activeModule === 'marketplace-os' && (
        <div className="space-y-6">
          <section className="rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-5 space-y-4">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <div>
                <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.1em] text-[#765211]">
                  <Store className="h-3.5 w-3.5" />
                  <span>Module 01 · Marketplace OS</span>
                </div>
                <h2 className="mt-1 font-editorial text-lg font-semibold text-[#352B20]">
                  25 Digital Service &amp; Experience Categories across 5 Pillars
                </h2>
              </div>
              <div className="relative w-full sm:w-72">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5C4D3A]" />
                <input
                  type="text"
                  value={serviceSearch}
                  onChange={(e) => setServiceSearch(e.target.value)}
                  placeholder="Search 25 categories or listings..."
                  className="w-full rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] py-2 pl-9 pr-3 text-xs text-[#352B20] placeholder:text-[#5C4D3A]"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {PILLARS.map((pillar) => (
                <button
                  key={pillar}
                  type="button"
                  onClick={() => setPillarFilter(pillar)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                    pillarFilter === pillar
                      ? 'bg-[#D9B471] text-[#352B20]'
                      : 'bg-[#FCFAF4] text-[#5C4D3A] hover:text-[#352B20]'
                  }`}
                >
                  {pillar}
                </button>
              ))}
            </div>

            {/* 25-Category Matrix */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
              {filteredCategories.map((cat) => (
                <div
                  key={cat.id}
                  className="flex flex-col justify-between rounded-xl border border-[#DDCDAA] bg-[#FCFAF4] p-3.5 space-y-2"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                      <span className="text-[#17635E]">#{String(cat.id).padStart(2, '0')}</span>
                      <span className="text-[#765211]">{cat.accessTier}</span>
                    </div>
                    <div className="mt-1 font-mono text-[9.5px] uppercase tracking-[0.06em] text-[#5C4D3A] truncate">
                      {cat.pillar}
                    </div>
                    <h3 className="mt-1 text-xs font-semibold text-[#352B20]">{cat.name}</h3>
                    <p className="mt-1 text-[11px] leading-relaxed text-[#5C4D3A]">
                      {cat.description}
                    </p>
                  </div>
                  <div className="border-t border-[#DDCDAA] pt-2 space-y-2">
                    <div className="text-[10px] text-[#5C4D3A] truncate">{cat.providerType}</div>
                    <button
                      type="button"
                      onClick={() => {
                        if (cat.id % 3 === 1) {
                          setServiceSearch(cat.name.split(' ')[0]);
                        } else if (cat.id % 3 === 2) {
                          if (onOpenOfferDrawer) onOpenOfferDrawer();
                          else onNavigate('offer');
                        } else {
                          setActiveModule('creator-os');
                        }
                      }}
                      className="w-full rounded border border-[#DDCDAA] bg-[#FAF5EA] px-2 py-1 font-mono text-[10px] font-medium text-[#765211] transition-colors hover:border-[#C19644]"
                    >
                      {cat.id % 3 === 1
                        ? 'View Pricing'
                        : cat.id % 3 === 2
                          ? 'Lease Seat'
                          : 'Apply as Operator'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Active Service Listings with Saved Itinerary Action */}
          <section className="rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-5 space-y-4">
            <h3 className="font-editorial text-base font-semibold text-[#352B20]">
              Featured Services &amp; Virtual Airspace Catalog ({filteredListings.length})
            </h3>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {filteredListings.map((srv) => {
                const isSaved = savedSet.has(srv.id);
                return (
                  <article
                    key={srv.id}
                    className="flex flex-col justify-between rounded-xl border border-[#DDCDAA] bg-[#FCFAF4] p-4 space-y-3"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono">
                        <span className="text-[#17635E]">{srv.categoryName}</span>
                        <div className="flex items-center gap-2">
                          {srv.isVirtualAirspace && (
                            <span className="rounded bg-[#F1D18A]/20 px-2 py-0.5 text-[#17635E]">
                              Digital Valley Virtual Airspace
                            </span>
                          )}
                          {srv.isFreeCore && (
                            <span className="rounded bg-[#BFE3D6]/15 px-2 py-0.5 text-[#17635E]">
                              Free Core
                            </span>
                          )}
                        </div>
                      </div>
                      <h4 className="mt-1.5 font-display text-sm font-semibold text-[#352B20]">
                        {srv.title}
                      </h4>
                      <p className="mt-1 text-xs text-[#5C4D3A]">{srv.summary}</p>
                    </div>
                    <div className="flex items-center justify-between gap-2 border-t border-[#DDCDAA] pt-3 text-xs">
                      <div>
                        <span className="font-mono font-semibold text-[#765211]">
                          {srv.priceLabel}
                        </span>
                        <span className="ml-2 text-[11px] text-[#5C4D3A]">
                          · {srv.durationOrFormat}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onToggleSaveService(srv.id)}
                        className={`rounded-lg px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                          isSaved
                            ? 'border border-[#A17127]/50 bg-[#FAF5EA] text-[#17635E]'
                            : 'bg-[#D9B471] text-[#352B20] hover:bg-[#F0D6A0]'
                        }`}
                      >
                        {isSaved ? 'Saved in Itinerary ✓' : 'Add to Itinerary'}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* ============================================================
          MODULE 2: BOOKING OS
         ============================================================ */}
      {activeModule === 'booking-os' && (
        <section className="rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-5 space-y-5">
          <div className="flex flex-col justify-between gap-3 border-b border-[#DDCDAA] pb-3 sm:flex-row sm:items-center">
            <div>
              <div className="flex items-center gap-2 font-mono text-[10px] uppercase text-[#765211]">
                <Ticket className="h-3.5 w-3.5" />
                <span>Module 02 · Booking OS</span>
              </div>
              <h2 className="mt-1 font-editorial text-lg font-semibold text-[#352B20]">
                Capacity-Managed Reservations &amp; Weather-Linked Advisories
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('great-park')}
              className="rounded-lg bg-[#D9B471] px-3.5 py-2 text-xs font-semibold text-[#352B20] hover:bg-[#F0D6A0]"
            >
              Book Kestrelith / Virtual Airspace Slot →
            </button>
          </div>

          <div
            className={`rounded-xl border p-4 text-xs ${
              skyWeatherAlertActive
                ? 'border-[#FF8A7A]/50 bg-[#FF8A7A]/10 text-[#352B20]'
                : 'border-[#A17127]/40 bg-[#FCFAF4] text-[#352B20]'
            }`}
          >
            <strong>Live Meteorology Interlock:</strong>{' '}
            {skyWeatherAlertActive
              ? 'Wind hold currently active across outdoor Kestrelith aerial attractions; virtual simulators, Conservatories, and Indoor Skydiving remain open.'
              : 'All outdoor Kestrelith grounds, Conservatory timed slots, Waterfront dining terraces, and Virtual Airspace pods are operating normally.'}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {skyBookings.map((b) => (
              <div key={b.id} className="rounded-xl border border-[#DDCDAA] bg-[#FCFAF4] p-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#352B20]">{b.attractionName}</span>
                  <span className="font-mono text-[10px] text-[#17635E]">{b.status}</span>
                </div>
                <div className="text-[11px] text-[#5C4D3A]">
                  Visitor: <strong className="text-[#352B20]">{b.guestName}</strong> · Party {b.partySize} · {b.slotLabel}
                </div>
                <div className="font-mono text-[10px] text-[#17635E]">{b.environmentType}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ============================================================
          MODULE 3: EXPERIENCE OS (FREE CORE, ACCESSIBILITY & AI PARK GUIDE)
         ============================================================ */}
      {activeModule === 'experience-os' && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <section className="rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-5 xl:col-span-7 space-y-4">
            <div className="flex items-center justify-between border-b border-[#DDCDAA] pb-3">
              <div>
                <div className="flex items-center gap-2 font-mono text-[10px] uppercase text-[#17635E]">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Module 03 · Experience OS · AI Personal Park Guide</span>
                </div>
                <h2 className="mt-1 font-editorial text-lg font-semibold text-[#352B20]">
                  AI Park Concierge &amp; Virtual Airspace Orientation
                </h2>
              </div>
            </div>

            <div className="rounded-lg border border-[#A17127]/35 bg-[#FCFAF4] p-3.5 text-xs text-[#352B20]">
              <strong className="text-[#17635E]">Always-Free Botanical Core &amp; Aviation Clarity:</strong>{' '}
              Outdoor gardens, waterfalls, and Faunora Sanctuary paths are permanently free. Digital Valley Virtual Airspace simulations are strictly separated from licensed real-world flight operations.
            </div>

            <form onSubmit={handleAskParkGuide} className="space-y-3">
              <textarea
                rows={3}
                value={guideQuestion}
                onChange={(e) => setGuideQuestion(e.target.value)}
                className="w-full rounded-xl border border-[#DDCDAA] bg-[#FCFAF4] p-3 text-xs text-[#352B20]"
                placeholder="Ask about accessible trails, Auralith Falls, quiet meditation zones, or Virtual Airspace..."
              />
              <div className="flex items-center justify-between gap-3">
                <span className="text-[11px] text-[#5C4D3A]">
                  Respects active accessibility &amp; quietude preferences
                </span>
                <button
                  type="submit"
                  disabled={guideLoading}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#D9B471] px-4 py-2 text-xs font-semibold text-[#352B20] hover:bg-[#F0D6A0]"
                >
                  {guideLoading ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Consulting Park Guide...</span>
                    </>
                  ) : (
                    <>
                      <Send className="h-3.5 w-3.5" />
                      <span>Ask AI Park Guide</span>
                    </>
                  )}
                </button>
              </div>
            </form>

            {guideReply && (
              <div className="rounded-xl border border-[#C19644]/40 bg-[#FCFAF4] p-4 space-y-1.5">
                <div className="flex items-center justify-between font-mono text-[10px] text-[#765211]">
                  <span>AURELIA PARK GUIDE RESPONSE ({guideSourceLabel})</span>
                  <span>Child-Safe &amp; Verified</span>
                </div>
                <p className="text-xs leading-relaxed text-[#352B20]">{guideReply}</p>
              </div>
            )}
          </section>

          <aside className="rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-5 xl:col-span-5 space-y-4">
            <div className="flex items-center gap-2 border-b border-[#DDCDAA] pb-3">
              <Accessibility className="h-4 w-4 text-[#17635E]" />
              <h3 className="font-editorial text-base font-semibold text-[#352B20]">
                Accessibility &amp; Saved Visitor Itinerary ({savedServiceIds.length})
              </h3>
            </div>

            <div className="space-y-2.5 text-xs">
              <label className="flex cursor-pointer items-center justify-between rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] p-3">
                <span className="text-[#352B20]">Step-Free Routes Only (≤5% Grade &amp; Lifts)</span>
                <input
                  type="checkbox"
                  checked={accessibilityStepFree}
                  onChange={(e) => setAccessibilityStepFree(e.target.checked)}
                  className="h-4 w-4 accent-[#A17127]"
                />
              </label>
              <label className="flex cursor-pointer items-center justify-between rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] p-3">
                <span className="text-[#352B20]">Audio-Described Botanical &amp; Art Plaques</span>
                <input
                  type="checkbox"
                  checked={accessibilityAudioDesc}
                  onChange={(e) => setAccessibilityAudioDesc(e.target.checked)}
                  className="h-4 w-4 accent-[#A17127]"
                />
              </label>
              <label className="flex cursor-pointer items-center justify-between rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] p-3">
                <span className="text-[#352B20]">Sensory Quiet Mode (&lt;45 dBA Sanctuary)</span>
                <input
                  type="checkbox"
                  checked={accessibilityQuietZone}
                  onChange={(e) => setAccessibilityQuietZone(e.target.checked)}
                  className="h-4 w-4 accent-[#A17127]"
                />
              </label>
            </div>

            <div className="border-t border-[#DDCDAA] pt-3 space-y-2">
              <div className="font-mono text-[10px] uppercase text-[#5C4D3A]">
                Your Saved Park Experiences
              </div>
              {savedServiceIds.length === 0 ? (
                <p className="text-xs text-[#5C4D3A]">
                  No items saved yet—add walks, virtual flights, or academy workshops from Marketplace OS.
                </p>
              ) : (
                DIGITAL_SERVICE_LISTINGS.filter((s) => savedSet.has(s.id)).map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] px-3 py-2 text-xs"
                  >
                    <span className="font-medium text-[#352B20]">{s.title}</span>
                    <button
                      type="button"
                      onClick={() => onToggleSaveService(s.id)}
                      className="text-[11px] text-[#A8341C] hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                ))
              )}
            </div>
          </aside>
        </div>
      )}

      {/* ============================================================
          MODULE 4: EDUCATION OS
         ============================================================ */}
      {activeModule === 'education-os' && (
        <section className="rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-5 space-y-4">
          <div className="border-b border-[#DDCDAA] pb-3">
            <div className="flex items-center gap-2 font-mono text-[10px] uppercase text-[#17635E]">
              <GraduationCap className="h-3.5 w-3.5" />
              <span>Module 04 · Education OS</span>
            </div>
            <h2 className="mt-1 font-editorial text-lg font-semibold text-[#352B20]">
              Botanical, Wildlife, Arts &amp; Aviation STEM Academies
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {DIGITAL_SERVICE_CATEGORIES_25.filter((c) => c.pillar === 'Education & Creativity').map(
              (edu) => (
                <article
                  key={edu.id}
                  className="rounded-xl border border-[#DDCDAA] bg-[#FCFAF4] p-4 space-y-2"
                >
                  <div className="flex items-center justify-between font-mono text-[10px]">
                    <span className="text-[#765211]">ACADEMY TRACK #{edu.id}</span>
                    <span className="text-[#17635E]">{edu.accessTier}</span>
                  </div>
                  <h3 className="font-display text-sm font-semibold text-[#352B20]">{edu.name}</h3>
                  <p className="text-xs leading-relaxed text-[#5C4D3A]">{edu.description}</p>
                  <div className="border-t border-[#DDCDAA] pt-2 text-[11px] text-[#5C4D3A]">
                    Faculty: {edu.providerType}
                  </div>
                </article>
              ),
            )}
          </div>
        </section>
      )}

      {/* ============================================================
          MODULE 5: CREATOR OS & 14-CATEGORY WORKFORCE ECONOMY
         ============================================================ */}
      {activeModule === 'creator-os' && (
        <div className="space-y-6">
          {/* 25 -> 100 -> 500 -> 1,000 Planning Stages */}
          <section className="rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-5 space-y-4">
            <div className="flex flex-col justify-between gap-2 border-b border-[#DDCDAA] pb-3 sm:flex-row sm:items-end">
              <div>
                <div className="flex items-center gap-2 font-mono text-[10px] uppercase text-[#765211]">
                  <Users className="h-3.5 w-3.5" />
                  <span>Module 05 · Creator OS &amp; Employment OS</span>
                </div>
                <h2 className="mt-1 font-editorial text-lg font-semibold text-[#352B20]">
                  Phased Workforce Planning Model (25 → 100 → 500 → 1,000 Contributors)
                </h2>
              </div>
              <span className="font-mono text-[10px] text-[#A8341C]">
                Planning assumptions only · Zero guaranteed income or employment promises
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {WORKFORCE_PLANNING_STAGES.map((st) => (
                <div key={st.stage} className="rounded-xl border border-[#DDCDAA] bg-[#FCFAF4] p-4 space-y-2">
                  <div className="font-mono text-[10px] text-[#17635E]">{st.planningTimeline}</div>
                  <div className="text-xs font-semibold text-[#352B20]">{st.stage}</div>
                  <div className="font-mono text-2xl font-bold tabular-nums text-[#765211]">
                    {st.activePeople.toLocaleString('en-US')} people
                  </div>
                  <div className="font-mono text-[11px] text-[#17635E]">
                    Est. Monthly Ecosystem Pool: {formatCurrency(st.monthlyPayrollOrPayoutEstimateUsd)}
                  </div>
                  <p className="text-[11px] text-[#5C4D3A]">{st.primaryRoleMix}</p>
                  <p className="border-t border-[#DDCDAA] pt-2 text-[10px] text-[#5C4D3A]">{st.caveat}</p>
                </div>
              ))}
            </div>
          </section>

          {/* 14 Employment Categories Explorer + Application Form */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <section className="rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-5 xl:col-span-7 space-y-4">
              <h3 className="border-b border-[#DDCDAA] pb-3 font-editorial text-base font-semibold text-[#352B20]">
                14 Employment &amp; Opportunity Categories
              </h3>

              <div className="flex flex-wrap gap-1.5">
                {EMPLOYMENT_CATEGORIES_14.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedEmpId(cat.id)}
                    className={`rounded-lg border px-2.5 py-1.5 text-left text-[11px] transition-colors ${
                      selectedEmpId === cat.id
                        ? 'border-[#C19644] bg-[#F3E9D3] text-[#765211]'
                        : 'border-[#DDCDAA] bg-[#FCFAF4] text-[#5C4D3A] hover:text-[#352B20]'
                    }`}
                  >
                    <span className="font-mono text-[#17635E]">{cat.number}</span> · {cat.title}
                  </button>
                ))}
              </div>

              <div className="rounded-xl border border-[#DDCDAA] bg-[#FCFAF4] p-4 space-y-3 text-xs">
                <div className="flex items-center justify-between gap-2 border-b border-[#DDCDAA] pb-2">
                  <span className="font-editorial text-base font-bold text-[#352B20]">
                    {selectedEmployment.number} · {selectedEmployment.title}
                  </span>
                  <span className="font-mono text-[10px] text-[#765211]">
                    {selectedEmployment.workModel}
                  </span>
                </div>
                <p className="text-[#352B20]">{selectedEmployment.rolePurpose}</p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <div className="font-mono text-[10px] uppercase text-[#17635E]">Core Tasks</div>
                    <ul className="mt-1 space-y-1 text-[11px] text-[#5C4D3A]">
                      {selectedEmployment.coreTasks.map((t) => (
                        <li key={t}>• {t}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <div className="font-mono text-[10px] uppercase text-[#17635E]">Skills &amp; Qualifications</div>
                    <p className="mt-1 text-[11px] text-[#5C4D3A]">
                      {selectedEmployment.requiredSkills.join(', ')} — {selectedEmployment.entryQualifications}
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-2 border-t border-[#DDCDAA] pt-3 text-[11px] sm:grid-cols-2">
                  <div>
                    <strong className="text-[#765211]">Income Model:</strong>{' '}
                    <span className="text-[#352B20]">{selectedEmployment.incomeMechanism}</span>
                  </div>
                  <div>
                    <strong className="text-[#17635E]">Pay Benchmark:</strong>{' '}
                    <span className="text-[#352B20]">{selectedEmployment.suggestedPayStructure}</span>
                  </div>
                  <div>
                    <strong className="text-[#17635E]">Growth Path:</strong>{' '}
                    <span className="text-[#5C4D3A]">{selectedEmployment.growthPath}</span>
                  </div>
                  <div>
                    <strong className="text-[#A8341C]">Safeguards:</strong>{' '}
                    <span className="text-[#5C4D3A]">{selectedEmployment.complianceSafeguards}</span>
                  </div>
                </div>
              </div>
            </section>

            {/* Apply to Workforce Category OR Submit Original Creator Work */}
            <aside className="space-y-4 xl:col-span-5">
              <form
                onSubmit={handleJobSubmit}
                className="rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-5 space-y-3"
              >
                <h3 className="font-editorial text-sm font-semibold text-[#352B20]">
                  Apply for: {selectedEmployment.title}
                </h3>
                <input
                  type="text"
                  required
                  value={applicantName}
                  onChange={(e) => setApplicantName(e.target.value)}
                  placeholder="Full Name"
                  className="w-full rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] px-3 py-2 text-xs text-[#352B20]"
                />
                <input
                  type="email"
                  required
                  value={applicantEmail}
                  onChange={(e) => setApplicantEmail(e.target.value)}
                  placeholder="Contact Email"
                  className="w-full rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] px-3 py-2 text-xs text-[#352B20]"
                />
                <textarea
                  rows={2}
                  value={applicantNote}
                  onChange={(e) => setApplicantNote(e.target.value)}
                  placeholder="Credentials, certifications, or portfolio URL..."
                  className="w-full rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] px-3 py-2 text-xs text-[#352B20]"
                />
                <button
                  type="submit"
                  className="w-full rounded-lg bg-[#D9B471] px-4 py-2 text-xs font-semibold text-[#352B20] hover:bg-[#F0D6A0]"
                >
                  Submit Opportunity Application ({jobApplications.length} queued)
                </button>
              </form>

              <form
                onSubmit={handleCreatorSubmit}
                className="rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-5 space-y-3"
              >
                <div className="flex items-center gap-2 font-editorial text-sm font-semibold text-[#352B20]">
                  <Palette className="h-4 w-4 text-[#17635E]" />
                  <span>Submit Original Creator Experience ({creatorSubmissions.length})</span>
                </div>
                <input
                  type="text"
                  required
                  value={creatorName}
                  onChange={(e) => setCreatorName(e.target.value)}
                  placeholder="Creator or Studio Name"
                  className="w-full rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] px-3 py-2 text-xs text-[#352B20]"
                />
                <input
                  type="text"
                  required
                  value={creatorTitle}
                  onChange={(e) => setCreatorTitle(e.target.value)}
                  placeholder="Original Sculpture, Course, or Digital Experience Title"
                  className="w-full rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] px-3 py-2 text-xs text-[#352B20]"
                />
                <select
                  value={creatorCategory}
                  onChange={(e) => setCreatorCategory(e.target.value)}
                  className="w-full rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] px-3 py-2 text-xs text-[#352B20]"
                >
                  {DIGITAL_SERVICE_CATEGORIES_25.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <label className="flex cursor-pointer items-start gap-2 text-[11px] text-[#5C4D3A]">
                  <input
                    type="checkbox"
                    checked={creatorIpConfirmed}
                    onChange={(e) => setCreatorIpConfirmed(e.target.checked)}
                    className="mt-0.5 accent-[#A17127]"
                  />
                  <span>
                    I attest this work is 100% original and uses zero unauthorized third-party brand marks, park names, or copyrighted landmarks.
                  </span>
                </label>
                <button
                  type="submit"
                  disabled={!creatorIpConfirmed}
                  className="w-full rounded-lg bg-[#F1D18A] px-4 py-2 text-xs font-semibold text-[#352B20] hover:bg-[#F1D18A] disabled:opacity-45"
                >
                  Submit to Creator OS Review
                </button>
              </form>
            </aside>
          </div>
        </div>
      )}

      {/* ============================================================
          MODULE 6: EVENTS OS (12 DIVISIONS + ANNUAL CALENDAR + ORGANIZER FORM)
         ============================================================ */}
      {activeModule === 'events-os' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <section className="rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-5 xl:col-span-8 space-y-4">
              <div className="border-b border-[#DDCDAA] pb-3">
                <div className="flex items-center gap-2 font-mono text-[10px] uppercase text-[#765211]">
                  <Calendar className="h-3.5 w-3.5" />
                  <span>Module 06 · Events OS · Annual Programme Calendar</span>
                </div>
                <h2 className="mt-1 font-editorial text-lg font-semibold text-[#352B20]">
                  Daily, Weekly, Monthly, Seasonal &amp; International Programming
                </h2>
              </div>

              <div className="space-y-2.5">
                {ANNUAL_PROGRAMME_CALENDAR.map((ev) => (
                  <div
                    key={ev.id}
                    className="rounded-xl border border-[#DDCDAA] bg-[#FCFAF4] p-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-mono font-semibold text-[#765211]">
                        {ev.cadence} · {ev.window}
                      </span>
                      <span className="font-mono text-[10px] text-[#17635E]">{ev.accessModel}</span>
                    </div>
                    <div className="mt-1 font-display text-sm font-semibold text-[#352B20]">{ev.title}</div>
                    <div className="mt-0.5 text-[11px] text-[#17635E]">
                      {ev.division} · {ev.zoneOrVenue}
                    </div>
                    <p className="mt-1 text-xs text-[#5C4D3A]">{ev.description}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* Independent Event Organizer Submission */}
            <aside className="rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-5 xl:col-span-4 space-y-4">
              <h3 className="border-b border-[#DDCDAA] pb-3 font-editorial text-base font-semibold text-[#352B20]">
                Independent Organizer Event Submission ({eventSubmissions.length})
              </h3>
              <form onSubmit={handleEventSubmit} className="space-y-3">
                <input
                  type="text"
                  required
                  value={organizerName}
                  onChange={(e) => setOrganizerName(e.target.value)}
                  placeholder="Organizer / Cultural Collective Name"
                  className="w-full rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] px-3 py-2 text-xs text-[#352B20]"
                />
                <input
                  type="text"
                  required
                  value={eventTitle}
                  onChange={(e) => setEventTitle(e.target.value)}
                  placeholder="Proposed Event or Festival Title"
                  className="w-full rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] px-3 py-2 text-xs text-[#352B20]"
                />
                <select
                  value={eventDivision}
                  onChange={(e) => setEventDivision(e.target.value)}
                  className="w-full rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] px-3 py-2 text-xs text-[#352B20]"
                >
                  {ENTERTAINMENT_DIVISIONS_12.map((d) => (
                    <option key={d.id} value={d.name}>
                      {d.number} · {d.name}
                    </option>
                  ))}
                </select>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={eventCadence}
                    onChange={(e) => setEventCadence(e.target.value)}
                    className="rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] px-2.5 py-2 text-xs text-[#352B20]"
                  >
                    <option value="Weekly">Weekly</option>
                    <option value="Monthly">Monthly</option>
                    <option value="Seasonal">Seasonal</option>
                    <option value="International">International</option>
                  </select>
                  <select
                    value={eventAccess}
                    onChange={(e) => setEventAccess(e.target.value as ParkEventSubmission['accessType'])}
                    className="rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] px-2.5 py-2 text-xs text-[#352B20]"
                  >
                    <option value="Free Community">Free Community</option>
                    <option value="Ticketed">Ticketed</option>
                    <option value="Sponsored">Sponsored</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#D9B471] px-4 py-2 text-xs font-semibold text-[#352B20] hover:bg-[#F0D6A0]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Submit Event Proposal</span>
                </button>
              </form>

              <div className="space-y-1.5 border-t border-[#DDCDAA] pt-3">
                {eventSubmissions.map((sub) => (
                  <div key={sub.id} className="rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] px-3 py-2 text-[11px]">
                    <div className="font-semibold text-[#352B20]">{sub.eventTitle}</div>
                    <div className="text-[#5C4D3A]">
                      {sub.organizerName} · {sub.preferredCadence} · {sub.accessType}
                    </div>
                  </div>
                ))}
              </div>
            </aside>
          </div>

          {/* 12 Entertainment Divisions */}
          <section className="rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-5 space-y-4">
            <h3 className="font-editorial text-base font-semibold text-[#352B20]">
              12 Park Entertainment Divisions (Free + Premium Commercial Architecture)
            </h3>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
              {ENTERTAINMENT_DIVISIONS_12.map((div) => (
                <article
                  key={div.id}
                  className="rounded-xl border border-[#DDCDAA] bg-[#FCFAF4] p-4 space-y-2 text-xs"
                >
                  <div className="font-mono text-[11px] font-semibold text-[#765211]">
                    {div.number} · {div.name}
                  </div>
                  <p className="text-[#352B20]">{div.purpose}</p>
                  <div className="space-y-1 border-t border-[#DDCDAA] pt-2 text-[11px]">
                    <div><strong className="text-[#17635E]">Free:</strong> <span className="text-[#5C4D3A]">{div.freeExperiences}</span></div>
                    <div><strong className="text-[#17635E]">Paid:</strong> <span className="text-[#5C4D3A]">{div.paidExperiences}</span></div>
                    <div><strong className="text-[#A8341C]">Safety:</strong> <span className="text-[#5C4D3A]">{div.safetyModeration}</span></div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* ============================================================
          MODULE 7: PAYMENTS & REVENUE OS
         ============================================================ */}
      {activeModule === 'payments-os' && (
        <div className="space-y-6">
          <section className="rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-5 space-y-4">
            <div className="border-b border-[#DDCDAA] pb-3">
              <div className="flex items-center gap-2 font-mono text-[10px] uppercase text-[#765211]">
                <CreditCard className="h-3.5 w-3.5" />
                <span>Module 07 · Payments and Revenue OS</span>
              </div>
              <h2 className="mt-1 font-editorial text-lg font-semibold text-[#352B20]">
                Financial Scenarios (Conservative / Base / Ambitious) &amp; Merchant Checkout Control
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {PARK_FINANCIAL_SCENARIOS.map((sc) => (
                <div key={sc.scenario} className="rounded-xl border border-[#DDCDAA] bg-[#FCFAF4] p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-editorial text-base font-bold text-[#765211]">
                      {sc.scenario}
                    </span>
                    <span className="font-mono text-xs text-[#17635E]">
                      {sc.projectedNetOperatingMarginPct}% Margin
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <div className="text-[10px] text-[#5C4D3A]">Annual Platform GMV</div>
                      <div className="font-mono font-semibold text-[#352B20]">
                        {formatCurrency(sc.annualGrossPlatformVolumeUsd)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-[#5C4D3A]">Operator Net Rev</div>
                      <div className="font-mono font-semibold text-[#765211]">
                        {formatCurrency(sc.annualOperatorNetRevenueUsd)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-[#5C4D3A]">Monthly Visitors</div>
                      <div className="font-mono text-[#5C4D3A]">
                        {sc.monthlyVisitors.toLocaleString('en-US')}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-[#5C4D3A]">Village Occupancy</div>
                      <div className="font-mono text-[#17635E]">{sc.villageOccupancyPct}%</div>
                    </div>
                  </div>
                  <p className="border-t border-[#DDCDAA] pt-2 text-[11px] text-[#5C4D3A]">
                    {sc.assumptionsNote}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-5 space-y-4">
            <h3 className="font-editorial text-base font-semibold text-[#352B20]">
              12 Park Commercial Revenue Streams &amp; Risk Safeguards
            </h3>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
              {COMMERCIAL_REVENUE_STREAMS_12.map((rev) => (
                <div key={rev.id} className="rounded-xl border border-[#DDCDAA] bg-[#FCFAF4] p-3.5 text-xs space-y-1.5">
                  <div className="font-mono text-[10px] text-[#17635E]">
                    STREAM {rev.number} · {rev.payer}
                  </div>
                  <div className="font-semibold text-[#352B20]">{rev.name}</div>
                  <div className="text-[11px] text-[#765211]">{rev.pricingMechanism}</div>
                  <div className="text-[11px] text-[#5C4D3A]">{rev.riskAndSafeguard}</div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* ============================================================
          MODULE 8: ANALYTICS OS, BENCHMARK RESEARCH & GOVERNANCE
         ============================================================ */}
      {activeModule === 'analytics-os' && (
        <div className="space-y-6">
          {/* 16 Standardized KPI Definitions */}
          <section className="rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-5 space-y-4">
            <div className="border-b border-[#DDCDAA] pb-3">
              <div className="flex items-center gap-2 font-mono text-[10px] uppercase text-[#17635E]">
                <BarChart3 className="h-3.5 w-3.5" />
                <span>Module 08 · Analytics OS · 16 Standardized KPI Definitions</span>
              </div>
              <h2 className="mt-1 font-editorial text-lg font-semibold text-[#352B20]">
                Operational, Commercial, Workforce &amp; Safety Measurement Formulas
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
              {ANALYTICS_KPI_16.map((kpi) => (
                <div key={kpi.code} className="rounded-xl border border-[#DDCDAA] bg-[#FCFAF4] p-3.5 space-y-1">
                  <div className="flex items-center justify-between font-mono text-[10px]">
                    <span className="text-[#765211]">{kpi.code}</span>
                    <span className="text-[#17635E]">{kpi.pillar}</span>
                  </div>
                  <div className="text-xs font-semibold text-[#352B20]">{kpi.name}</div>
                  <div className="text-[11px] text-[#5C4D3A]">{kpi.formula}</div>
                </div>
              ))}
            </div>
          </section>

          {/* Comparative International Botanical Research (Published Facts vs Estimates) */}
          <section className="rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-5 space-y-4">
            <div className="flex flex-col justify-between gap-2 border-b border-[#DDCDAA] pb-3 sm:flex-row sm:items-end">
              <div>
                <div className="flex items-center gap-2 font-mono text-[10px] uppercase text-[#765211]">
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>External Institutional Benchmark Studies (Citations &amp; Fiscal Dates)</span>
                </div>
                <h3 className="mt-1 font-editorial text-base font-semibold text-[#352B20]">
                  Comparative Global Park Research (Inspiration Only — Zero Layout/Brand Copying)
                </h3>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#DDCDAA] font-mono text-[10px] uppercase text-[#5C4D3A]">
                    <th className="py-2 pr-3">Institution (External Reference)</th>
                    <th className="py-2 px-2">Operating Structure</th>
                    <th className="py-2 px-2">Published Historical Fact</th>
                    <th className="py-2 px-2">Source &amp; Date</th>
                    <th className="py-2 pl-2">Adaptation for Aurelia Sanctuary Park</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DDCDAA]">
                  {COMPARATIVE_PARK_BENCHMARKS.map((bm) => (
                    <tr key={bm.institution}>
                      <td className="py-3 pr-3">
                        <div className="font-semibold text-[#352B20]">{bm.institution}</div>
                        <div className="text-[10px] text-[#17635E]">
                          {bm.country} · {bm.benchmarkCategory}
                        </div>
                      </td>
                      <td className="py-3 px-2 text-[11px] text-[#5C4D3A]">{bm.operatingStructure}</td>
                      <td className="py-3 px-2 text-[11px] text-[#352B20]">{bm.publishedFactAndFigure}</td>
                      <td className="py-3 px-2 font-mono text-[10px] text-[#765211]">{bm.sourceAndFiscalDate}</td>
                      <td className="py-3 pl-2 text-[11px] text-[#17635E]">{bm.adaptationLessonForDcs}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Governance Charter + Browser-Native Technical MVP Stack */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <section className="rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-5 xl:col-span-6 space-y-3">
              <div className="flex items-center gap-2 border-b border-[#DDCDAA] pb-3">
                <ShieldCheck className="h-4 w-4 text-[#17635E]" />
                <h3 className="font-editorial text-base font-semibold text-[#352B20]">
                  Governance, Child Safety &amp; Zero-Dark-Pattern Charter
                </h3>
              </div>
              <div className="space-y-2.5">
                {GOVERNANCE_SAFETY_CHARTER.map((g) => (
                  <div key={g.pillar} className="rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] p-3">
                    <div className="text-xs font-semibold text-[#765211]">{g.pillar}</div>
                    <p className="mt-1 text-[11px] text-[#5C4D3A]">{g.rule}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-5 xl:col-span-6 space-y-3">
              <div className="flex items-center gap-2 border-b border-[#DDCDAA] pb-3">
                <Lock className="h-4 w-4 text-[#17635E]" />
                <h3 className="font-editorial text-base font-semibold text-[#352B20]">
                  Practical MVP Technical Blueprint (No Heavy VR Hardware Required)
                </h3>
              </div>
              <div className="text-xs text-[#17635E] font-mono">
                {TECHNICAL_MVP_BLUEPRINT.stackSummary}
              </div>
              <div className="space-y-2.5">
                {TECHNICAL_MVP_BLUEPRINT.layers.map((l) => (
                  <div key={l.layer} className="rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] p-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#352B20]">{l.layer}</span>
                      <span className="font-mono text-[10px] text-[#765211]">{l.tech}</span>
                    </div>
                    <p className="mt-1 text-[11px] text-[#5C4D3A]">{l.note}</p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
