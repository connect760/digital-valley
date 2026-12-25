import { useState } from 'react';
import {
  ArrowRight,
  Bike,
  BookOpen,
  Building2,
  Compass,
  FileCheck2,
  Footprints,
  KeyRound,
  Landmark,
  Lock,
  Scale,
  ShieldCheck,
  Sparkles,
  Trees,
} from 'lucide-react';
import aerialTwilightImg from '../assets/images/dcs_aerial_twilight_1797837773871.webp';
import coutureMotorcadeEsplanadeImg from '../assets/images/district_c_vip_esplanade_1797838466781.webp';
import couturePromenadeImg from '../assets/images/dcs_couture_promenade_clean_1797837849990.webp';
import coutureSalonImg from '../assets/images/dcs_couture_salon_interior_1797838030066.webp';
import grandSovereignPromenadeImg from '../assets/images/grand_sovereign_promenade_1797838170107.webp';
import horologyLoungeImg from '../assets/images/dcs_horology_lounge_interior_1797838030632.webp';
import luxuryArrivalImg from '../assets/images/dcs_luxury_arrival_1797837832760.webp';
import promenadeWaterfallsImg from '../assets/images/dcs_promenade_waterfalls_1797837775502.webp';
import type { DashboardView, SpaceTypeOption, TransitMode } from '../types';
import { MasterplanSchematic, NonAdditiveTooltip, ParkAtmosphereVisual } from './ArchitecturalVisuals';
import { DcsEmblem } from './DcsEmblem';

interface LandingViewProps {
  reservedShopsCount: number;
  seatsAllocatedCount: number;
  onReserveSpace: (preset?: SpaceTypeOption) => void;
  onEnterDistrict: (letter: string, officeNumber?: string | null) => void;
  onLaunch3DMode?: (mode: TransitMode) => void;
  onOpenAuth: () => void;
  onNavigate: (view: DashboardView) => void;
  isAuthenticated: boolean;
}

const ALLOCATION_TIERS: {
  id: string;
  tierNum: string;
  title: string;
  subtitle: string;
  preset: SpaceTypeOption;
  priceBand: string;
  footprint: string;
  highlights: string[];
  accent: 'gold' | 'teal' | 'slate';
}[] = [
  {
    id: 'virtual-office',
    tierNum: 'TIER I',
    title: 'Private Virtual Office & Sovereign Suite',
    subtitle: 'Executive presence, regulated compliance dossier, and verified mail desk within Planet America.',
    preset: 'Virtual Office / Mail & Compliance',
    priceBand: 'From $1,250 / mo',
    footprint: 'Registered Suite · Digital Desk',
    highlights: [
      'GIP-verified entity & NAICS compliance profile',
      'SIO™ D-2 selective disclosure preset (L0–L2)',
      'Operator Ledger billing strictly separated from trade',
      'Priority waitlist for coworking & flagship upgrades',
    ],
    accent: 'slate',
  },
  {
    id: 'flagship-showroom',
    tierNum: 'TIER II',
    title: 'District Showroom & Flagship Seat',
    subtitle: 'West A–M (622 positions) or East N–Z (378 positions) coordinates across Premise Types A–F.',
    preset: 'Flagship Showroom',
    priceBand: 'From $8,400 / mo',
    footprint: '10,000 – 384,615 sq. ft. lot',
    highlights: [
      'Native DCS, External Cart Sync, or RFQ Deal Room',
      'Annual exhibition pavilion eligibility (12 global shows)',
      'L5 competitor isolation & hash-chained audit trail',
      'Full 3D Square coordinate & tower-lens elevation',
    ],
    accent: 'gold',
  },
  {
    id: 'village-bespoke',
    tierNum: 'TIER III',
    title: 'Village Atelier & Bespoke Tower Mandate',
    subtitle: 'Curated GP–WN Great Park boutique or private tower mandate with white-glove D-2 onboarding.',
    preset: 'Park Village Shop',
    priceBand: 'Custom Mandate',
    footprint: '800 sf Atelier · or Tower Lens',
    highlights: [
      'Direct frontage inside 4M sq. ft. Aurelia Sanctuary Park',
      'Dedicated D-2 private deal room & family-office desk',
      'Human-only executive sign-off on every binding term',
      'Bespoke multi-currency settlement & compliance review',
    ],
    accent: 'teal',
  },
];

const REGULATED_SECTORS = [
  {
    title: 'Fine Art & Collectibles',
    detail: 'Provenance dossier review, vault specification checks, and private viewing rooms.',
  },
  {
    title: 'Haute Horology & Jewelry',
    detail: 'Authorized-house verification, armored logistics standards, and bespoke salon suites.',
  },
  {
    title: 'Private Wealth & Family Offices',
    detail: 'Strict L0–L4 disclosure gating, institutional entity checks, and human-only mandates.',
  },
  {
    title: 'Clinical Longevity & Wellness',
    detail: 'Licensing attestation before listing publication and separated retail payouts.',
  },
];

export function LandingView({
  reservedShopsCount,
  seatsAllocatedCount,
  onReserveSpace,
  onEnterDistrict,
  onLaunch3DMode,
  onOpenAuth,
  onNavigate,
  isAuthenticated,
}: LandingViewProps) {
  const [heroSlide, setHeroSlide] = useState<'grand' | 'motorcade' | 'salon' | 'lounge' | 'promenade' | 'arrival' | 'couture' | 'aerial' | 'park'>('grand');
  const [imgFallback, setImgFallback] = useState(false);
  const [officeInput, setOfficeInput] = useState('');

  const heroMeta: Record<'grand' | 'motorcade' | 'salon' | 'lounge' | 'promenade' | 'arrival' | 'couture' | 'aerial', { src: string; alt: string; eyebrow: string; caption: string }> = {
    grand: {
      src: grandSovereignPromenadeImg,
      alt: 'Sweeping golden-hour view of the Sovereign Commerce Promenade framed by sky-bridge waterfalls, Aurelia Sanctuary domes, bespoke luxury automobiles, and stylish women executives strolling along travertine walkways',
      eyebrow: 'Sovereign Commerce Promenade · Golden Hour to Twilight',
      caption: 'Sky-bridge waterfalls, bespoke landaulets & hypercars, and international buyers curving toward Aurelia Sanctuary Park.',
    },
    motorcade: {
      src: coutureMotorcadeEsplanadeImg,
      alt: 'Impeccably dressed women executives greeting companions on the VIP valet esplanade beside a bespoke navy-and-platinum landaulet, French racing blue hypercar, emerald and rosso sports cars, and turquoise waterfalls',
      eyebrow: 'VIP Valet Esplanade · Couture & Coachbuilt Arrival',
      caption: 'Global executives and buyers arriving by bespoke motorcade outside double-height champagne-brass flagships.',
    },
    salon: {
      src: coutureSalonImg,
      alt: 'Double-height champagne-brass couture flagship atrium with turquoise reflecting channel, glass bridge, and stylish guests',
      eyebrow: 'Flagship Atrium Salon · West District A–M',
      caption: 'Double-height brass arches, turquoise water channels & poised couture clientele inside every suite.',
    },
    lounge: {
      src: horologyLoungeImg,
      alt: 'Curved glass sky observation lounge overlooking twilight waterfalls and park domes with well-dressed guests',
      eyebrow: 'Sky Observation Lounge · East District N–Z',
      caption: 'Private hospitality salons overlooking illuminated cascades and Aurelia Sanctuary conservatories.',
    },
    promenade: {
      src: promenadeWaterfallsImg,
      alt: 'Sovereign Commerce Promenade with glass sky-bridge waterfalls and recessed aqua runnels',
      eyebrow: 'Sovereign Commerce Promenade · Blue Hour',
      caption: 'Multi-tiered sky-bridge waterfalls, edge-lit laminar runnels & champagne-brass colonnades.',
    },
    arrival: {
      src: luxuryArrivalImg,
      alt: 'Bespoke hypercars and chauffeur-driven sedans gliding along the wet-stone arrival boulevard beside cascading waterfalls',
      eyebrow: 'Flagship Arrival Boulevard · Automotive Choreography',
      caption: 'Bespoke grand tourers, brass valet bollards, warm under-chassis glow & mirror wet-stone reflections.',
    },
    couture: {
      src: couturePromenadeImg,
      alt: 'Guests in haute couture strolling past unbranded brass glass flagships, espresso cart, and glass footbridge into Aurelia Sanctuary Park',
      eyebrow: 'Runway Promenade · Aurelia Park Transition',
      caption: 'International guests, brass espresso service, kinetic bronze helix & glowing glass conservatories.',
    },
    aerial: {
      src: aerialTwilightImg,
      alt: 'Elevated twilight view of symmetrical West A–M and East N–Z districts and Aurelia Sanctuary Park',
      eyebrow: 'Elevated Masterplan · West A–M & East N–Z',
      caption: 'Choreographed plaza prism arcs transitioning into luminous Aurelia Sanctuary Park domes.',
    },
  };

  return (
    <div className="min-h-screen bg-[#FCFAF4] text-[#352B20]">
      {/* Minimal Editorial Navigation */}
      <header className="sticky top-0 z-40 border-b border-[#DDCDAA]/80 bg-[#FCFAF4]/95">
        <div className="mx-auto flex h-16 max-w-[1380px] items-center justify-between gap-4 px-5 sm:px-8">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex items-center gap-3 text-left"
          >
            <DcsEmblem className="h-9 w-9 shrink-0" />
            <div>
              <div className="whitespace-nowrap font-editorial text-sm font-semibold leading-none tracking-[0.04em] text-[#352B20] sm:text-lg">
                DIGITAL COMMERCE <span className="text-[#765211]">SQUARE</span>
              </div>
              <div className="mt-1 font-mono text-[9px] uppercase tracking-[0.18em] text-[#5C4D3A]">
                Planet America<span className="hidden 2xl:inline"> · digitalvalley.space</span>
              </div>
            </div>
          </button>

          <nav className="hidden items-center gap-4 text-[11px] font-medium uppercase tracking-[0.08em] text-[#5C4D3A] min-[1360px]:flex">
            <a href="/planets/?planet=america" className="whitespace-nowrap hover:text-[#765211] transition-colors">
              ← Planet America
            </a>
            <a href="#tiers" className="hover:text-[#765211] transition-colors">
              Allocations
            </a>
            <a href="#masterplan" className="hover:text-[#765211] transition-colors">
              Masterplan
            </a>
            <a href="#trust" className="whitespace-nowrap hover:text-[#765211] transition-colors">
              Dual-Ledger
            </a>
            <button
              type="button"
              onClick={() => onEnterDistrict('C', null)}
              className="whitespace-nowrap font-semibold text-[#17635E] hover:text-[#352B20] transition-colors uppercase"
            >
              Step Inside A&ndash;Z
            </button>
            <button
              type="button"
              onClick={() => onNavigate('white-paper')}
              className="whitespace-nowrap hover:text-[#17635E] transition-colors uppercase"
            >
              White Paper
            </button>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={isAuthenticated ? () => onNavigate('member-workspace') : onOpenAuth}
              className="whitespace-nowrap rounded-lg border border-[#DDCDAA] bg-[#FAF5EA]/95 px-2 py-2 text-[11px] sm:px-3.5 sm:text-xs font-medium text-[#352B20] transition-colors hover:border-[#C19644]/60 hover:text-[#352B20]"
            >
              {isAuthenticated ? 'Enter Portal' : 'Client Sign-In'}
            </button>
            <button
              type="button"
              onClick={() => onReserveSpace()}
              className="hidden whitespace-nowrap rounded-lg bg-[#D9B471] px-3.5 py-2 sm:block text-xs font-semibold text-[#352B20] transition-colors hover:bg-[#F0D6A0]"
            >
              + Reserve Space
            </button>
          </div>
        </div>
      </header>

      {/* Editorial Hero — Full-Bleed Architectural Presence */}
      <section className="relative overflow-hidden border-b border-[#DDCDAA]/80">
        {/* Subtle Architectural Background Grid & Radial Illumination */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 72% 36%, rgba(217,180,113,0.28) 0%, rgba(217,180,113,0.1) 40%, rgba(255,254,250,0) 72%)',
          }}
        />
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.07]"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <defs>
            <pattern id="dcs-hero-grid" width="64" height="64" patternUnits="userSpaceOnUse">
              <path d="M64 0 L0 0 0 64" fill="none" stroke="#D9B471" strokeWidth="0.7" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#dcs-hero-grid)" />
        </svg>

        <div className="relative mx-auto grid max-w-[1380px] grid-cols-1 gap-10 px-5 py-16 sm:px-8 lg:grid-cols-12 lg:items-center lg:py-22">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-[#765211]">
              <span className="h-px w-8 bg-[#D9B471]" />
              Global Institute of People LLC, USA · Digital Valley
            </div>

            <h1 className="mt-5 font-editorial text-4xl font-semibold leading-[1.06] tracking-tight text-[#352B20] sm:text-5xl lg:text-[62px]">
              Reserve Your Seat in{' '}
              <span className="italic text-[#765211]">Global Virtual Commerce</span>
            </h1>

            <p className="mt-6 max-w-2xl text-sm leading-relaxed text-[#5C4D3A] sm:text-[15px]">
              A sovereign 10,000,000 sq. ft. architectural district engineered for luxury houses,
              family offices, regulated galleries, and institutional trade—anchored by the
              4,000,000 sq. ft. Aurelia Sanctuary Great Park and governed by the human-approved{' '}
              <span className="text-[#352B20]">GIP SIO™ D-2 protocol</span>.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onEnterDistrict('C', null)}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-[#D9B471] px-5 py-3 text-xs font-semibold uppercase tracking-[0.08em] text-[#352B20] transition-colors hover:bg-[#F0D6A0]"
              >
                <Sparkles className="h-4 w-4" />
                <span>Step Inside Districts (A&ndash;Z)</span>
              </button>

              <button
                type="button"
                onClick={() => onReserveSpace('Flagship Showroom')}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-[#C19644]/55 bg-[#FAF5EA]/95 px-5 py-3 text-xs font-semibold uppercase tracking-[0.08em] text-[#765211] transition-colors hover:bg-[#D9B471]/10"
              >
                <span>Reserve Space</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={isAuthenticated ? () => onNavigate('member-workspace') : onOpenAuth}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-[#DDCDAA] bg-[#FAF5EA]/95 px-4 py-3 text-xs font-medium text-[#352B20] transition-colors hover:border-[#C19644]/60 hover:text-[#352B20]"
              >
                <KeyRound className="h-3.5 w-3.5" />
                <span>{isAuthenticated ? 'Member Portal' : 'Sign In'}</span>
              </button>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#5C4D3A]">
                3D Tour:
              </span>
              <button
                type="button"
                onClick={() => (onLaunch3DMode ? onLaunch3DMode('walk') : onNavigate('corridor-3d'))}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#C19644]/40 bg-[#FAF5EA] px-2.5 py-1 font-mono text-[10px] text-[#765211] hover:border-[#C19644]"
              >
                <Footprints className="h-3 w-3" />
                <span>Walk</span>
              </button>
              <button
                type="button"
                onClick={() => (onLaunch3DMode ? onLaunch3DMode('carpet') : onNavigate('corridor-3d'))}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#A17127]/45 bg-[#FAF5EA] px-2.5 py-1 font-mono text-[10px] text-[#17635E] hover:border-[#A17127]"
              >
                <Sparkles className="h-3 w-3" />
                <span>Magic Carpet</span>
              </button>
              <button
                type="button"
                onClick={() => (onLaunch3DMode ? onLaunch3DMode('ebike') : onNavigate('corridor-3d'))}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#A17127]/45 bg-[#FAF5EA] px-2.5 py-1 font-mono text-[10px] text-[#17635E] hover:border-[#A17127]"
              >
                <Bike className="h-3 w-3" />
                <span>E-Bike</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('corridor-3d')}
                className="inline-flex items-center gap-1 px-1.5 py-1 font-mono text-[10px] text-[#5C4D3A] hover:text-[#352B20]"
              >
                <Compass className="h-3 w-3" />
                <span>3D Map</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-2xl border border-[#C19644]/35 bg-[#FAF5EA] shadow-2xl">
              <div className="relative h-[300px] w-full bg-[#FCFAF4] sm:h-[330px]">
                {heroSlide === 'park' || imgFallback ? (
                  <ParkAtmosphereVisual
                    timeOfDay="sunset"
                    title="Aurelia Sanctuary Great Park & Meridian Skyline"
                    subtitle="4M sq. ft. permanently conserved botanical heart facing 70 architectural towers."
                  />
                ) : (
                  <>
                    <img loading="lazy" decoding="async"
                      src={heroMeta[heroSlide].src}
                      alt={heroMeta[heroSlide].alt}
                      onError={() => setImgFallback(true)}
                      className="h-full w-full object-cover"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#FCFAF4]/95 via-transparent to-[#FCFAF4]/30" />
                    <div className="absolute inset-x-0 bottom-0 p-4">
                      <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#17635E]">
                        {heroMeta[heroSlide].eyebrow}
                      </div>
                      <p className="mt-0.5 text-[11px] leading-snug text-[#352B20]">
                        {heroMeta[heroSlide].caption}
                      </p>
                    </div>
                  </>
                )}

                {/* Subtle Slide Switcher */}
                <div className="absolute right-3 top-3 inline-flex max-w-[calc(100%-1.5rem)] flex-wrap justify-end gap-0.5 rounded-md border border-[#DDCDAA]/90 bg-[#FCFAF4]/95 p-0.5">
                  {(
                    [
                      { id: 'grand', label: 'Grand' },
                      { id: 'motorcade', label: 'Motorcade' },
                      { id: 'salon', label: 'Salon' },
                      { id: 'lounge', label: 'Lounge' },
                      { id: 'promenade', label: 'Waterfalls' },
                      { id: 'arrival', label: 'Arrival' },
                      { id: 'couture', label: 'Walk' },
                      { id: 'aerial', label: 'Aerial' },
                      { id: 'park', label: 'Park' },
                    ] as const
                  ).map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        setImgFallback(false);
                        setHeroSlide(s.id);
                      }}
                      className={`rounded px-2 py-0.5 font-mono text-[9.5px] transition-colors ${
                        heroSlide === s.id
                          ? 'bg-[#D9B471] font-semibold text-[#352B20]'
                          : 'text-[#5C4D3A] hover:text-[#352B20]'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-[#DDCDAA] px-4 py-3 text-[11px]">
                <span className="font-mono uppercase tracking-[0.12em] text-[#765211]">
                  Preview · Sample Allocation
                </span>
                <span className="font-mono tabular-nums whitespace-nowrap text-[#17635E]">
                  {seatsAllocatedCount} / 1,000 seats active
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Canonical Scarcity & Inventory Strip */}
      <section className="border-b border-[#DDCDAA]/80 bg-[#FCFAF4]">
        <div className="mx-auto grid max-w-[1380px] grid-cols-2 gap-px bg-[#F3E9D3]/50 lg:grid-cols-4">
          <div className="bg-[#FCFAF4] px-5 py-6 sm:px-8">
            <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#5C4D3A]">
              Commercial Baseline
            </div>
            <div className="mt-2 font-mono text-2xl font-semibold tabular-nums whitespace-nowrap text-[#352B20]">
              10,000,000 sf
            </div>
            <div className="mt-1 text-[11px] text-[#5C4D3A]">
              West A–M (5M) · East N–Z (5M)
            </div>
          </div>

          <div className="bg-[#FCFAF4] px-5 py-6 sm:px-8">
            <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#765211]">
              Capped Brand Registry
            </div>
            <div className="mt-2 font-mono text-2xl font-semibold tabular-nums whitespace-nowrap text-[#765211]">
              1,000 Seats
            </div>
            <div className="mt-1 text-[11px] text-[#5C4D3A]">
              622 West · 378 East · 26 Districts
            </div>
          </div>

          <div className="bg-[#FCFAF4] px-5 py-6 sm:px-8">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#17635E]">
                Vertical Tower Lens
              </span>
              <NonAdditiveTooltip label="Not 20M" />
            </div>
            <div className="mt-2 font-mono text-2xl font-semibold tabular-nums whitespace-nowrap text-[#352B20]">
              70 Towers
            </div>
            <div className="mt-1 text-[11px] text-[#5C4D3A]">
              T-L01–35 · T-R01–35 (~142,857 sf avg)
            </div>
          </div>

          <div className="bg-[#FCFAF4] px-5 py-6 sm:px-8">
            <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#17635E]">
              Aurelia Great Park
            </div>
            <div className="mt-2 font-mono text-2xl font-semibold tabular-nums whitespace-nowrap text-[#17635E]">
              4,000,000 sf
            </div>
            <div className="mt-1 text-[11px] text-[#5C4D3A]">
              2M free reserve · {reservedShopsCount}/100 village shops
            </div>
          </div>
        </div>
      </section>

      {/* Architectural Visualization Gallery */}
      <section className="mx-auto max-w-[1380px] px-5 pt-16 sm:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <figure
            onClick={() => onEnterDistrict('A')}
            className="group cursor-pointer overflow-hidden rounded-2xl border border-[#C19644]/60 bg-[#FAF5EA] transition-colors hover:border-[#C19644] lg:col-span-2"
          >
            <div className="relative h-72 overflow-hidden sm:h-96">
              <img loading="lazy" decoding="async"
                src={grandSovereignPromenadeImg}
                alt="Sweeping golden-hour view of the central Sovereign Commerce Promenade lined with bespoke landaulets, hypercars, grand tourers, waterfalls, and impeccably dressed women executives curving toward Aurelia Sanctuary Park"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.02]"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#FCFAF4]/95 via-transparent to-transparent" />
              <span className="absolute bottom-4 right-4 rounded-md border border-[#C19644]/70 bg-[#FCFAF4]/95 px-3 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#765211]">
                Enter Sovereign Promenade &rarr;
              </span>
            </div>
            <figcaption className="flex flex-wrap items-baseline justify-between gap-2 border-t border-[#DDCDAA] px-5 py-4">
              <span className="font-editorial text-xl font-semibold text-[#352B20]">
                Grand Sovereign Commerce Promenade &mdash; Golden Hour to Twilight
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#765211]">
                28mm Masterplan Panorama · West A&ndash;M &amp; East N&ndash;Z
              </span>
            </figcaption>
          </figure>

          <figure
            onClick={() => onEnterDistrict('C')}
            className="group cursor-pointer overflow-hidden rounded-2xl border border-[#A17127]/45 bg-[#FAF5EA] transition-colors hover:border-[#A17127] lg:col-span-2"
          >
            <div className="relative h-72 overflow-hidden sm:h-88">
              <img loading="lazy" decoding="async"
                src={coutureMotorcadeEsplanadeImg}
                alt="Impeccably dressed women executives greeting companions on the VIP valet esplanade beside a bespoke landaulet, carbon hypercar, emerald and rosso sports cars, and turquoise waterfalls"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.02]"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#FCFAF4]/95 via-transparent to-transparent" />
              <span className="absolute bottom-4 right-4 rounded-md border border-[#A17127]/70 bg-[#FCFAF4]/95 px-3 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#17635E]">
                Step Inside District C &rarr;
              </span>
            </div>
            <figcaption className="flex flex-wrap items-baseline justify-between gap-2 border-t border-[#DDCDAA] px-5 py-4">
              <span className="font-editorial text-xl font-semibold text-[#352B20]">
                VIP Valet Esplanade &amp; Couture Motorcade Arrival
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#17635E]">
                35mm Editorial Study · Global Buyers &amp; Flagships
              </span>
            </figcaption>
          </figure>

          <figure
            onClick={() => onEnterDistrict('A')}
            className="group cursor-pointer overflow-hidden rounded-2xl border border-[#C19644]/45 bg-[#FAF5EA] transition-colors hover:border-[#C19644]"
          >
            <div className="relative h-64 overflow-hidden sm:h-72">
              <img loading="lazy" decoding="async"
                src={coutureSalonImg}
                alt="Double-height champagne-brass couture flagship atrium with turquoise reflecting channel, glass bridge, and stylish guests"
                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#FCFAF4]/95 via-transparent to-transparent" />
              <span className="absolute bottom-3 right-3 rounded-md border border-[#C19644]/60 bg-[#FCFAF4]/95 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[#765211]">
                Step Inside District A &rarr;
              </span>
            </div>
            <figcaption className="flex flex-wrap items-baseline justify-between gap-2 border-t border-[#DDCDAA] px-5 py-3.5">
              <span className="font-editorial text-lg font-semibold text-[#352B20]">
                Inside the Couture Flagship Atrium
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#765211]">
                West Flagship · Brass &amp; Water
              </span>
            </figcaption>
          </figure>

          <figure
            onClick={() => onEnterDistrict('N')}
            className="group cursor-pointer overflow-hidden rounded-2xl border border-[#A17127]/45 bg-[#FAF5EA] transition-colors hover:border-[#A17127]"
          >
            <div className="relative h-64 overflow-hidden sm:h-72">
              <img loading="lazy" decoding="async"
                src={horologyLoungeImg}
                alt="Curved glass sky observation lounge overlooking twilight waterfalls and conservatories with well-dressed guests conversing"
                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#FCFAF4]/95 via-transparent to-transparent" />
              <span className="absolute bottom-3 right-3 rounded-md border border-[#A17127]/60 bg-[#FCFAF4]/95 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[#17635E]">
                Step Inside District N &rarr;
              </span>
            </div>
            <figcaption className="flex flex-wrap items-baseline justify-between gap-2 border-t border-[#DDCDAA] px-5 py-3.5">
              <span className="font-editorial text-lg font-semibold text-[#352B20]">
                Inside the Sky Lounge &amp; Observation Salon
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#17635E]">
                East Horizon · Private Hospitality
              </span>
            </figcaption>
          </figure>

          <figure
            onClick={() => onEnterDistrict('B')}
            className="group cursor-pointer overflow-hidden rounded-2xl border border-[#DDCDAA] bg-[#FAF5EA] transition-colors hover:border-[#C19644]/60"
          >
            <div className="relative h-64 overflow-hidden sm:h-72">
              <img loading="lazy" decoding="async"
                src={luxuryArrivalImg}
                alt="Bespoke hypercars, grand tourers, and chauffeur-driven sedans gliding along the wet-stone flagship arrival lane"
                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#FCFAF4]/95 via-transparent to-transparent" />
            </div>
            <figcaption className="flex flex-wrap items-baseline justify-between gap-2 border-t border-[#DDCDAA] px-5 py-3.5">
              <span className="font-editorial text-lg font-semibold text-[#352B20]">
                Flagship Arrival Boulevard &amp; Bespoke Motorcade
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#765211]">
                35mm Editorial Study &rarr;
              </span>
            </figcaption>
          </figure>

          <figure
            onClick={() => onEnterDistrict('F')}
            className="group cursor-pointer overflow-hidden rounded-2xl border border-[#DDCDAA] bg-[#FAF5EA] transition-colors hover:border-[#A17127]/60"
          >
            <div className="relative h-64 overflow-hidden sm:h-72">
              <img loading="lazy" decoding="async"
                src={couturePromenadeImg}
                alt="Stylish guests strolling past unbranded brass glass flagships, espresso cart, kinetic sculpture, and glass footbridge into Aurelia Sanctuary Park"
                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#FCFAF4]/95 via-transparent to-transparent" />
            </div>
            <figcaption className="flex flex-wrap items-baseline justify-between gap-2 border-t border-[#DDCDAA] px-5 py-3.5">
              <span className="font-editorial text-lg font-semibold text-[#352B20]">
                Couture Promenade &amp; Aurelia Conservatory Walk
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#17635E]">
                Golden-to-Blue Hour &rarr;
              </span>
            </figcaption>
          </figure>

          <figure
            onClick={() => onEnterDistrict('H')}
            className="group cursor-pointer overflow-hidden rounded-2xl border border-[#DDCDAA] bg-[#FAF5EA] transition-colors hover:border-[#A17127]/60"
          >
            <div className="relative h-64 overflow-hidden sm:h-72">
              <img loading="lazy" decoding="async"
                src={promenadeWaterfallsImg}
                alt="Central Sovereign Commerce Promenade with glass-and-titanium waterfalls and laminar pathway streams"
                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#FCFAF4]/95 via-transparent to-transparent" />
            </div>
            <figcaption className="flex flex-wrap items-baseline justify-between gap-2 border-t border-[#DDCDAA] px-5 py-3.5">
              <span className="font-editorial text-lg font-semibold text-[#352B20]">
                Sovereign Commerce Promenade &amp; Sky-Bridge Waterfalls
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#17635E]">
                24mm Twilight Study &rarr;
              </span>
            </figcaption>
          </figure>

          <figure
            onClick={() => onEnterDistrict('M')}
            className="group cursor-pointer overflow-hidden rounded-2xl border border-[#DDCDAA] bg-[#FAF5EA] transition-colors hover:border-[#C19644]/60"
          >
            <div className="relative h-64 overflow-hidden sm:h-72">
              <img loading="lazy" decoding="async"
                src={aerialTwilightImg}
                alt="Symmetrical aerial blue-hour visualization of West A–M and East N–Z districts meeting Aurelia Sanctuary Park"
                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#FCFAF4]/95 via-transparent to-transparent" />
            </div>
            <figcaption className="flex flex-wrap items-baseline justify-between gap-2 border-t border-[#DDCDAA] px-5 py-3.5">
              <span className="font-editorial text-lg font-semibold text-[#352B20]">
                Symmetrical Districts A–Z &amp; Aurelia Sanctuary Horizon
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#765211]">
                Water Choreography &rarr;
              </span>
            </figcaption>
          </figure>
        </div>

        {/* One-Click Step Inside Any of the 26 Districts (A–Z) */}
        <div className="mt-8 rounded-2xl border border-[#DDCDAA] bg-[#FAF5EA] p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#765211]">
                Instant District Entry · 26 Flagship Coordinates
              </div>
              <h3 className="mt-1 font-editorial text-2xl font-semibold text-[#352B20]">
                Step Inside Any District (A&ndash;Z) or Enter by Office #
              </h3>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const cleaned = officeInput.trim().toUpperCase();
                const m = cleaned.match(/^([A-Z])[- ]?(\d{3})$/);
                if (m) {
                  onEnterDistrict(m[1], `${m[1]}-${m[2]}`);
                  setOfficeInput('');
                } else if (/^[A-Z]$/.test(cleaned)) {
                  onEnterDistrict(cleaned, null);
                  setOfficeInput('');
                } else {
                  onEnterDistrict('A', 'A-101');
                }
              }}
              className="flex w-full max-w-sm items-center gap-2"
            >
              <input
                type="text"
                value={officeInput}
                onChange={(e) => setOfficeInput(e.target.value)}
                placeholder="Office # (e.g. A-101, N-201, M-301)"
                className="flex-1 rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] px-3 py-2 font-mono text-xs text-[#352B20] placeholder:text-[#5C4D3A] focus:border-[#C19644] focus:outline-none"
              />
              <button
                type="submit"
                className="whitespace-nowrap rounded-lg bg-[#D9B471] px-3.5 py-2 font-mono text-[11px] font-semibold text-[#352B20] hover:bg-[#F0D6A0]"
              >
                Walk In &rarr;
              </button>
            </form>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div>
              <div className="mb-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#765211]">
                West Promenade (A&ndash;M · 5M sf · 622 Seats)
              </div>
              <div className="grid grid-cols-7 gap-1.5 sm:grid-cols-13">
                {'ABCDEFGHIJKLM'.split('').map((letter) => (
                  <button
                    key={letter}
                    type="button"
                    onClick={() => onEnterDistrict(letter)}
                    className="flex h-10 items-center justify-center rounded-lg border border-[#C19644]/35 bg-[#FCFAF4] font-mono text-xs font-semibold text-[#765211] transition-all hover:border-[#C19644] hover:bg-[#D9B471] hover:text-[#352B20]"
                  >
                    {letter}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#17635E]">
                East Horizon (N&ndash;Z · 5M sf · 378 Seats)
              </div>
              <div className="grid grid-cols-7 gap-1.5 sm:grid-cols-13">
                {'NOPQRSTUVWXYZ'.split('').map((letter) => (
                  <button
                    key={letter}
                    type="button"
                    onClick={() => onEnterDistrict(letter)}
                    className="flex h-10 items-center justify-center rounded-lg border border-[#A17127]/35 bg-[#FCFAF4] font-mono text-xs font-semibold text-[#17635E] transition-all hover:border-[#A17127] hover:bg-[#F1D18A] hover:text-[#352B20]"
                  >
                    {letter}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Experience Visiting Inside: Walk, Magic Carpet & E-Bike */}
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
          <button
            type="button"
            onClick={() => (onLaunch3DMode ? onLaunch3DMode('walk') : onNavigate('corridor-3d'))}
            className="group flex items-start gap-4 rounded-2xl border border-[#C19644]/35 bg-[#FAF5EA] p-5 text-left transition-all hover:border-[#C19644] hover:bg-[#FAF5EA]"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#C19644]/50 bg-[#FCFAF4] text-[#765211]">
              <Footprints className="h-5 w-5" />
            </div>
            <div>
              <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#765211]">
                Eye-Level Promenade
              </div>
              <div className="mt-0.5 font-editorial text-xl font-semibold text-[#352B20]">
                Walking Mode
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#5C4D3A]">
                Stroll past champagne-brass vitrines, turquoise waterfalls, and flagship arrivals at
                your own pace.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => (onLaunch3DMode ? onLaunch3DMode('carpet') : onNavigate('corridor-3d'))}
            className="group flex items-start gap-4 rounded-2xl border border-[#A17127]/40 bg-[#FAF5EA] p-5 text-left transition-all hover:border-[#A17127] hover:bg-[#FAF5EA]"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#A17127]/55 bg-[#FCFAF4] text-[#17635E]">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#17635E]">
                Signature Aerial Glide
              </div>
              <div className="mt-0.5 font-editorial text-xl font-semibold text-[#352B20]">
                Magic Carpet Rides
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#5C4D3A]">
                Float above sky-bridges, cascading curtains, and Aurelia Sanctuary domes with live
                altitude control.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => (onLaunch3DMode ? onLaunch3DMode('ebike') : onNavigate('corridor-3d'))}
            className="group flex items-start gap-4 rounded-2xl border border-[#A17127]/35 bg-[#FAF5EA] p-5 text-left transition-all hover:border-[#A17127] hover:bg-[#FAF5EA]"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#A17127]/50 bg-[#FCFAF4] text-[#17635E]">
              <Bike className="h-5 w-5" />
            </div>
            <div>
              <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#17635E]">
                Cruiser Lane Tour
              </div>
              <div className="mt-0.5 font-editorial text-xl font-semibold text-[#352B20]">
                E-Bike Rides
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#5C4D3A]">
                Cruise swiftly across West A&ndash;M, East N&ndash;Z, and park trails with auto-tour
                or manual steering.
              </p>
            </div>
          </button>
        </div>
      </section>

      {/* Curated Allocation Tracks (3 Tiers) */}
      <section id="tiers" className="mx-auto max-w-[1380px] px-5 py-20 sm:px-8">
        <div className="flex flex-col justify-between gap-6 border-b border-[#DDCDAA] pb-8 md:flex-row md:items-end">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#765211]">
              Curated Participation Tiers
            </div>
            <h2 className="mt-2 font-editorial text-3xl font-semibold text-[#352B20] sm:text-4xl">
              Three Distinct Paths into Digital Commerce Square
            </h2>
          </div>
          <p className="max-w-md text-xs leading-relaxed text-[#5C4D3A]">
            Begin with a sovereign virtual presence or secure multi-floor flagship coordinates.
            Every allocation retains separated Dual-Ledger settlement and human-only D-2 sign-off.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
          {ALLOCATION_TIERS.map((tier) => {
            const borderClass =
              tier.accent === 'gold'
                ? 'border-[#C19644]/60 bg-[#FAF5EA]'
                : tier.accent === 'teal'
                  ? 'border-[#A17127]/45 bg-[#FAF5EA]'
                  : 'border-[#DDCDAA] bg-[#FAF5EA]';
            const labelColor =
              tier.accent === 'gold'
                ? 'text-[#765211]'
                : tier.accent === 'teal'
                  ? 'text-[#17635E]'
                  : 'text-[#5C4D3A]';

            return (
              <article
                key={tier.id}
                className={`flex flex-col justify-between rounded-2xl border p-7 transition-colors hover:border-[#C19644]/80 ${borderClass}`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className={`font-mono text-[10px] uppercase tracking-[0.18em] ${labelColor}`}>
                      {tier.tierNum}
                    </span>
                    <span className="font-mono text-[10px] text-[#5C4D3A] whitespace-nowrap">
                      {tier.footprint}
                    </span>
                  </div>

                  <h3 className="mt-4 font-editorial text-2xl font-semibold leading-tight text-[#352B20]">
                    {tier.title}
                  </h3>
                  <p className="mt-2.5 text-xs leading-relaxed text-[#5C4D3A]">{tier.subtitle}</p>

                  <div className="mt-6 border-y border-[#DDCDAA]/80 py-4">
                    <div className="font-mono text-xl font-semibold tabular-nums whitespace-nowrap text-[#352B20]">
                      {tier.priceBand}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#5C4D3A]">
                      Operator Ledger lease / seat allocation fee
                    </div>
                  </div>

                  <ul className="mt-5 space-y-2.5 text-xs text-[#352B20]">
                    {tier.highlights.map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <Sparkles className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${labelColor}`} />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => onReserveSpace(tier.preset)}
                  className={`mt-8 inline-flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg px-4 py-3 text-xs font-semibold uppercase tracking-[0.08em] transition-colors ${
                    tier.accent === 'gold'
                      ? 'bg-[#D9B471] text-[#352B20] hover:bg-[#F0D6A0]'
                      : 'border border-[#C19644]/45 bg-[#FCFAF4] text-[#765211] hover:bg-[#D9B471]/10'
                  }`}
                >
                  <span>Request Allocation</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </article>
            );
          })}
        </div>
      </section>

      {/* Interactive Spatial & Coordinate Preview */}
      <section id="masterplan" className="border-y border-[#DDCDAA]/80 bg-[#FCFAF4] py-20">
        <div className="mx-auto max-w-[1380px] px-5 sm:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5">
              <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#17635E]">
                Interactive Coordinate Atlas
              </div>
              <h2 className="mt-2 font-editorial text-3xl font-semibold text-[#352B20] sm:text-4xl">
                Symmetrical Architecture. Zero Double-Counting.
              </h2>
              <p className="mt-4 text-xs leading-relaxed text-[#5C4D3A]">
                Inspect West Concourse Districts <strong className="text-[#352B20]">A–M</strong>, East
                Concourse Districts <strong className="text-[#352B20]">N–Z</strong>, and the flanking{' '}
                <strong className="text-[#352B20]">70 Towers</strong> directly below. The park sanctuary
                anchors five commercial villages totaling exactly{' '}
                <strong className="text-[#17635E]">100 shops (80,000 sq. ft. net retail)</strong>.
              </p>

              <div className="mt-6 space-y-3 border-t border-[#DDCDAA] pt-5 text-xs">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[#5C4D3A]">West Wing · Districts A–M</span>
                  <span className="font-mono tabular-nums whitespace-nowrap text-[#765211]">
                    5,000,000 sf · 622 seats
                  </span>
                </div>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[#5C4D3A]">East Wing · Districts N–Z</span>
                  <span className="font-mono tabular-nums whitespace-nowrap text-[#17635E]">
                    5,000,000 sf · 378 seats
                  </span>
                </div>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[#5C4D3A]">5 Park Villages (GP, WQ, AC, EQ, WN)</span>
                  <span className="font-mono tabular-nums whitespace-nowrap text-[#17635E]">
                    100 shops · 80,000 sf
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 pt-2">
                  <span className="text-[#5C4D3A]">Accounting Safeguard</span>
                  <NonAdditiveTooltip label="Explain 10M vs 70 Towers" />
                </div>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('great-park')}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#A17127]/50 bg-[#FCFAF4] px-4 py-2.5 text-xs font-medium text-[#17635E] hover:bg-[#F1D18A]/10"
                >
                  <Trees className="h-3.5 w-3.5" />
                  <span>Explore Great Park</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('corridor-3d')}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] px-4 py-2.5 text-xs font-medium text-[#352B20] hover:border-[#C19644]/60"
                >
                  <Building2 className="h-3.5 w-3.5 text-[#765211]" />
                  <span>Launch 3D Experience</span>
                </button>
              </div>
            </div>

            <div className="overflow-hidden rounded-2xl border border-[#DDCDAA] bg-[#FCFAF4] shadow-2xl lg:col-span-7">
              <MasterplanSchematic onSelectDistrict={(letter) => onEnterDistrict(letter)} />
            </div>
          </div>
        </div>
      </section>

      {/* Dual-Ledger & Evidence-Reviewed Trust Band */}
      <section id="trust" className="mx-auto max-w-[1380px] px-5 py-20 sm:px-8">
        <div className="max-w-2xl">
          <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#765211]">
            Sovereign Financial &amp; Trust Architecture
          </div>
          <h2 className="mt-2 font-editorial text-3xl font-semibold text-[#352B20] sm:text-4xl">
            Dual-Ledger Separation. Evidence-Reviewed Entry.
          </h2>
          <p className="mt-3 text-xs leading-relaxed text-[#5C4D3A]">
            Institutional trust requires strict accounting boundaries and explicit human agency.
            Global Institute of People LLC never commingles platform leases with member retail proceeds.
          </p>
        </div>

        {/* Dual-Ledger Split */}
        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-[#C19644]/40 bg-[#FAF5EA] p-7">
            <div className="flex items-center gap-2.5 text-[#765211]">
              <Landmark className="h-5 w-5" />
              <span className="font-mono text-[11px] uppercase tracking-[0.14em]">
                Operator Ledger
              </span>
            </div>
            <h3 className="mt-3 font-editorial text-2xl font-semibold text-[#352B20]">
              District Infrastructure &amp; Allocations
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[#5C4D3A]">
              Records exclusively lease agreements, virtual-office subscriptions, booth allocations,
              and flagship annual exhibition fees payable to Digital Commerce Square.
            </p>
          </div>

          <div className="rounded-2xl border border-[#A17127]/40 bg-[#FAF5EA] p-7">
            <div className="flex items-center gap-2.5 text-[#17635E]">
              <ShieldCheck className="h-5 w-5" />
              <span className="font-mono text-[11px] uppercase tracking-[0.14em]">
                Participant / Merchant Ledger
              </span>
            </div>
            <h3 className="mt-3 font-editorial text-2xl font-semibold text-[#352B20]">
              Gross Trade, Advisory &amp; Retail Proceeds
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[#5C4D3A]">
              Tracks merchant transactions, private advisory retainers, and showroom retail payouts
              routed to verified tenant entities—strictly isolated from Operator revenues.
            </p>
          </div>
        </div>

        {/* Regulated-Sector Verification Row */}
        <div className="mt-8 rounded-2xl border border-[#DDCDAA] bg-[#FAF5EA] p-6 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DDCDAA] pb-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#352B20]">
              <FileCheck2 className="h-4 w-4 text-[#17635E]" />
              <span>Evidence-Reviewed Verification · Regulated Sectors</span>
            </div>
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#17635E]">
              Unverified → Evidence Submitted → Verified
            </span>
          </div>
          <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {REGULATED_SECTORS.map((sec) => (
              <div key={sec.title} className="space-y-1.5">
                <div className="text-xs font-semibold text-[#352B20]">{sec.title}</div>
                <p className="text-[11px] leading-relaxed text-[#5C4D3A]">{sec.detail}</p>
              </div>
            ))}
          </div>
        </div>

        {/* D-2 Closing Banner */}
        <div className="mt-10 flex flex-col justify-between gap-6 rounded-2xl border border-[#C19644]/35 bg-[#FAF5EA] p-7 md:flex-row md:items-center">
          <div className="max-w-xl">
            <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-[#765211]">
              <Lock className="h-3.5 w-3.5" />
              GIP SIO™ D-2 Protocol · Non-Binding Until Human Sign-Off
            </div>
            <h3 className="mt-2 font-editorial text-2xl font-semibold text-[#352B20]">
              Ready to initiate your institutional or luxury allocation?
            </h3>
            <p className="mt-1.5 text-xs text-[#5C4D3A]">
              Browse the full White Paper openly, sign in to preview role-gated Member &amp; Admin
              workspaces, or submit a guided allocation dossier.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('white-paper')}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] px-4 py-2.5 text-xs font-medium text-[#352B20] hover:border-[#A17127]/60 hover:text-[#352B20]"
            >
              <BookOpen className="h-3.5 w-3.5 text-[#17635E]" />
              <span>Read White Paper</span>
            </button>
            <button
              type="button"
              onClick={() => onReserveSpace()}
              className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-[#D9B471] px-5 py-2.5 text-xs font-semibold text-[#352B20] hover:bg-[#F0D6A0]"
            >
              <span>Reserve Space</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-[#DDCDAA] bg-[#FFFEFA] px-5 py-8 sm:px-8">
        <div className="mx-auto flex max-w-[1380px] flex-col justify-between gap-4 text-[11px] text-[#5C4D3A] sm:flex-row sm:items-center">
          <div>
            <strong className="text-[#765211]">Global Institute of People LLC, USA</strong> ·
            Digital Commerce Square of Planet America (`digitalvalley.space`)
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <a href="/planets/?planet=america" className="hover:text-[#352B20]">
              Back to Planet America
            </a>
            <button
              type="button"
              onClick={() => onNavigate('white-paper')}
              className="hover:text-[#17635E]"
            >
              White Paper v1.0
            </button>
            <button
              type="button"
              onClick={() => onNavigate('legal-notice')}
              className="inline-flex items-center gap-1 hover:text-[#765211]"
            >
              <Scale className="h-3 w-3" />
              <span>IP &amp; Legal Charter</span>
            </button>
            <button type="button" onClick={onOpenAuth} className="hover:text-[#352B20]">
              Client Portal Sign-In
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
