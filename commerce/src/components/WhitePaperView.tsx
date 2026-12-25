import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Building2,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  Cpu,
  Globe2,
  Landmark,
  Layers,
  Printer,
  Scale,
  ShieldCheck,
  Trees,
} from 'lucide-react';
import type { DashboardView } from '../types';
import { NonAdditiveTooltip } from './ArchitecturalVisuals';
import { DcsEmblem } from './DcsEmblem';

interface WhitePaperViewProps {
  onNavigate: (view: DashboardView) => void;
}

interface WhitePaperSection {
  id: string;
  num: string;
  title: string;
  subtitle: string;
}

const WHITE_PAPER_SECTIONS: WhitePaperSection[] = [
  {
    id: 'wp-abstract',
    num: '01',
    title: 'Executive Abstract & Constitutional Thesis',
    subtitle: 'Why a unified 10M sq. ft. Global Commerce District + 4M sq. ft. Ecological Great Park belongs in Planet America',
  },
  {
    id: 'wp-spatial',
    num: '02',
    title: 'Masterplan Spatial & Economic Architecture',
    subtitle: '26 Symmetrical Districts (A–Z), 1,000 Brand Positions, and the 70-Tower Vertical Allocation Lens',
  },
  {
    id: 'wp-park',
    num: '03',
    title: 'Aurelia Sanctuary Great Park & 100 Village Shops',
    subtitle: '2,000,000 sq. ft. Core Botanical Gardens, 8 Curated Park Experiences & 5 Commercial Villages',
  },
  {
    id: 'wp-sio',
    num: '04',
    title: 'GIP SIO™ 7-Layer A2A Protocol & D-2 Human Governance',
    subtitle: 'Selective Disclosure (L0–L4), Competitor Isolation, Cryptographic Audit Chain & Zero-Autonomous Contracting',
  },
  {
    id: 'wp-sectors',
    num: '05',
    title: '30 Business Sectors, Exhibitions OS & Dual-Ledger Economics',
    subtitle: '6 Digital Premise Types, 12 Annual Flagship Exhibitions & Strict Platform-vs-Merchant Ledger Separation',
  },
  {
    id: 'wp-legal',
    num: '06',
    title: 'Intellectual Property, Safety Boundaries & Governance Charter',
    subtitle: 'Zero-Copy Architectural Independence, Provisional Toponyms & Physical vs. Virtual Airspace Compliance',
  },
];

const MASTER_FIGURES = [
  {
    label: 'Proposed Commercial District',
    value: '10,000,000 sq. ft.',
    detail: 'West (A–M) 5M sq. ft. · East (N–Z) 5M sq. ft. · 26 Districts',
    accent: 'text-[#765211]',
  },
  {
    label: 'Vertical Skyline Lens',
    value: '70 Iconic Towers',
    detail: '35 West (T-L01–35) · 35 East (T-R01–35) · ~142,857 sf avg (not additive)',
    accent: 'text-[#17635E]',
  },
  {
    label: 'Brand & Tenancy Capacity',
    value: '1,000 Brand Seats',
    detail: '622 West + 378 East positions across ~384,615 sq. ft. avg/district',
    accent: 'text-[#352B20]',
  },
  {
    label: 'Aurelia Sanctuary Great Park',
    value: '4,000,000 sq. ft.',
    detail: '2M Core Botanical Park · 5 Villages · 100 Park Shops (80,000 sq. ft.)',
    accent: 'text-[#17635E]',
  },
];

const SIO_SEVEN_LAYERS = [
  {
    layer: 'L1 · Identity & Seat Registry',
    role: 'Verifies GIP organization credentials, district seat codes, and corporate NAICS classification.',
  },
  {
    layer: 'L2 · Corporate Genome (L0–L4)',
    role: 'Partitions sensitive data across Public (L0), Member Summary (L1), Capability Fit (L2), Executive Terms (L3), and Human Contract (L4).',
  },
  {
    layer: 'L3 · 7 Specialized Sub-Agents',
    role: 'Orchestrator, Researcher, Matcher, Negotiator, Risk Analyst, Writer, and Guardian cooperate on bounded tasks.',
  },
  {
    layer: 'L4 · Encrypted A2A Dialogue',
    role: 'Conducts structured, info-budgeted introductions and compatibility Q&A without exposing proprietary catalogs.',
  },
  {
    layer: 'L5 · Trust, Competitor & Guardian Gate',
    role: 'Automatically blocks direct-competitor probing and logs tamper-evident hash-chained audit records.',
  },
  {
    layer: 'L6 · Opportunity & Growth Engine',
    role: 'Scores 7-factor synergy across capability, intent, sector, geography, capacity, commercial terms, and evidence.',
  },
  {
    layer: 'L7 · Executive Command (D-2 Sign-Off)',
    role: 'Presents decision briefs to the human CEO or leasing principal. Binding commitments remain strictly human-approved.',
  },
];

export function WhitePaperView({ onNavigate }: WhitePaperViewProps) {
  const [activeSectionId, setActiveSectionId] = useState<string>('wp-abstract');
  const [topicFilter, setTopicFilter] = useState<'all' | 'dual-ledger' | 'premises' | 'd2'>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const scrollToSection = (id: string) => {
    setActiveSectionId(id);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleCopyCitation = (secNum: string, title: string) => {
    const text = `Global Institute of People LLC, USA (2026). Digital Commerce Square & Aurelia Sanctuary Great Park White Paper v1.0, Section ${secNum}: ${title}. digitalvalley.space`;
    try {
      navigator.clipboard.writeText(text);
    } catch {
      // ignore clipboard restrictions in headless preview
    }
    setCopiedId(secNum);
    window.setTimeout(() => setCopiedId((prev) => (prev === secNum ? null : prev)), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Institutional Cover Banner */}
      <section className="rounded-2xl border border-[#C19644]/45 bg-[#FAF5EA] p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-start">
          <div className="space-y-3 max-w-3xl">
            <div className="flex items-center gap-3">
              <DcsEmblem className="h-11 w-11 shrink-0" />
              <div>
                <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#17635E]">
                  Institutional White Paper · Version 1.0 · Digital Valley Ecosystem
                </div>
                <div className="font-mono text-[11px] text-[#765211]">
                  Global Institute of People LLC, USA · Digital Commerce Square of Planet America (DCS)
                </div>
              </div>
            </div>

            <h1 className="font-editorial text-2xl sm:text-3xl font-bold tracking-wide text-[#352B20] leading-tight">
              Digital Commerce Square &amp; Aurelia Sanctuary Great Park: Architectural, Economic &amp; Autonomous Protocol Specification
            </h1>

            <p className="text-sm leading-relaxed text-[#352B20]">
              This White Paper establishes the canonical masterplan, spatial accounting rules, park ecology, commercial operating system, and D-2 non-binding AI agent protocol governing Digital Commerce Square of Planet America.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0 print:hidden">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] px-3.5 py-2 text-xs font-medium text-[#5C4D3A] hover:border-[#C19644]/60 hover:text-[#352B20]"
            >
              <Printer className="h-3.5 w-3.5 text-[#765211]" />
              <span>Print / Save PDF</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('corridor-3d')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#D9B471] px-3.5 py-2 text-xs font-semibold text-[#352B20] hover:bg-[#F0D6A0]"
            >
              <Compass className="h-3.5 w-3.5" />
              <span>Explore 3D Masterplan</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Verified Quantitative Baseline Strip */}
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {MASTER_FIGURES.map((item) => (
            <div
              key={item.label}
              className="rounded-xl border border-[#DDCDAA] bg-[#FCFAF4] p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] uppercase tracking-[0.09em] text-[#5C4D3A]">
                  {item.label}
                </span>
                {item.value.includes('70 Iconic') && <NonAdditiveTooltip label="Not 20M" />}
              </div>
              <div className={`mt-1 font-mono text-lg font-bold tabular-nums whitespace-nowrap ${item.accent}`}>
                {item.value}
              </div>
              <div className="mt-1 text-[11px] leading-snug text-[#5C4D3A]">{item.detail}</div>
            </div>
          ))}
        </div>

        {/* Top Jump / Topic Filter Bar */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#DDCDAA] pt-4 print:hidden">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'All Sections', target: 'wp-abstract' },
                { id: 'dual-ledger', label: 'Dual-Ledger', target: 'wp-sectors' },
                { id: 'premises', label: 'Premises A–F', target: 'wp-sectors' },
                { id: 'd2', label: 'D-2 Rules', target: 'wp-sio' },
              ] as const
            ).map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => {
                  setTopicFilter(pill.id);
                  scrollToSection(pill.target);
                }}
                className={`whitespace-nowrap rounded-md border px-3 py-1 font-mono text-[10.5px] font-medium transition-colors ${
                  topicFilter === pill.id
                    ? 'border-[#C19644] bg-[#D9B471] text-[#352B20]'
                    : 'border-[#DDCDAA] bg-[#FCFAF4] text-[#5C4D3A] hover:text-[#352B20]'
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>
          <span className="font-mono text-[10px] text-[#5C4D3A]">
            Click any section to copy academic / investor citation
          </span>
        </div>
      </section>

      {/* Main Two-Column Reading Layout */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Sticky Table of Contents */}
        <aside className="xl:col-span-4 print:hidden">
          <div className="sticky top-20 space-y-4 rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-4">
            <div className="flex items-center gap-2 border-b border-[#DDCDAA] pb-3">
              <BookOpen className="h-4 w-4 text-[#765211]" />
              <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#765211]">
                White Paper Contents
              </span>
            </div>

            <nav aria-label="White paper sections" className="space-y-1.5">
              {WHITE_PAPER_SECTIONS.map((sec) => {
                const isActive = activeSectionId === sec.id;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => scrollToSection(sec.id)}
                    className={`flex w-full items-start gap-2.5 rounded-lg border px-3 py-2.5 text-left transition-colors ${
                      isActive
                        ? 'border-[#C19644]/60 bg-[#F3E9D3] text-[#352B20]'
                        : 'border-transparent bg-[#FCFAF4] text-[#5C4D3A] hover:border-[#DDCDAA] hover:text-[#352B20]'
                    }`}
                  >
                    <span
                      className={`font-mono text-[11px] font-bold shrink-0 ${
                        isActive ? 'text-[#17635E]' : 'text-[#765211]'
                      }`}
                    >
                      {sec.num}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold leading-snug">{sec.title}</div>
                      <div className="mt-0.5 line-clamp-2 text-[11px] text-[#5C4D3A]">
                        {sec.subtitle}
                      </div>
                    </div>
                  </button>
                );
              })}
            </nav>

            <div className="border-t border-[#DDCDAA] pt-3 space-y-2">
              <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#5C4D3A]">
                Related System Modules
              </div>
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <button
                  type="button"
                  onClick={() => onNavigate('great-park')}
                  className="flex items-center gap-1.5 rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] px-2.5 py-2 text-left text-[#352B20] hover:border-[#A17127]"
                >
                  <Trees className="h-3.5 w-3.5 text-[#17635E] shrink-0" />
                  <span className="truncate">Great Park</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('sio-network')}
                  className="flex items-center gap-1.5 rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] px-2.5 py-2 text-left text-[#352B20] hover:border-[#C19644]"
                >
                  <Cpu className="h-3.5 w-3.5 text-[#765211] shrink-0" />
                  <span className="truncate">SIO™ Protocol</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('business-directory')}
                  className="flex items-center gap-1.5 rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] px-2.5 py-2 text-left text-[#352B20] hover:border-[#A17127]"
                >
                  <Globe2 className="h-3.5 w-3.5 text-[#17635E] shrink-0" />
                  <span className="truncate">30 Sectors</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('legal-notice')}
                  className="flex items-center gap-1.5 rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] px-2.5 py-2 text-left text-[#352B20] hover:border-[#A17127]"
                >
                  <Scale className="h-3.5 w-3.5 text-[#17635E] shrink-0" />
                  <span className="truncate">IP Charter</span>
                </button>
              </div>
            </div>
          </div>
        </aside>

        {/* Longform White Paper Chapters */}
        <div className="space-y-6 xl:col-span-8">
          {/* 01 Abstract */}
          <article
            id="wp-abstract"
            className="scroll-mt-20 rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.1em] text-[#17635E]">
                <Landmark className="h-4 w-4 text-[#765211]" />
                <span>Section 01 · Executive Abstract &amp; Constitutional Thesis</span>
              </div>
              <button
                type="button"
                onClick={() => handleCopyCitation('01', 'Executive Abstract & Constitutional Thesis')}
                className="inline-flex items-center gap-1 rounded border border-[#DDCDAA] bg-[#FCFAF4] px-2 py-1 font-mono text-[10px] text-[#5C4D3A] hover:border-[#C19644] hover:text-[#352B20] print:hidden"
              >
                {copiedId === '01' ? <Check className="h-3 w-3 text-[#17635E]" /> : <Copy className="h-3 w-3" />}
                <span>{copiedId === '01' ? 'Copied' : 'Copy Citation'}</span>
              </button>
            </div>
            <h2 className="mt-2 font-editorial text-xl font-bold text-[#352B20]">
              Co-Locating Global Trade, Luxury Flagships, and Regenerative Public Parkland
            </h2>
            <div className="mt-4 space-y-3 text-sm leading-relaxed text-[#352B20]">
              <p>
                Modern commercial marketplaces split digital B2B discovery, institutional finance, cultural exhibition, and civic public life into disconnected silos. Digital Commerce Square of Planet America (<strong className="text-[#765211]">DCS</strong>), conceived and owned by <strong className="text-[#352B20]">Global Institute of People LLC, USA</strong> inside the Digital Valley ecosystem, resolves this fragmentation through one bilaterally symmetrical waterfront capital.
              </p>
              <p>
                Along the central Sovereign Commerce Promenade and twin cascading turquoise canals, 26 flagship Districts (<span className="font-mono text-[#765211]">A–M</span> West, <span className="font-mono text-[#765211]">N–Z</span> East) mirror each other across a unified public concourse. Immediately outward, 70 sculpted glass-and-titanium skyscrapers frame the skyline while stepping down into <strong className="text-[#17635E]">Aurelia Sanctuary Park</strong> — a 4,000,000 sq. ft. ecological and civic perimeter where botanical gardens remain permanently free and open to every visitor.
              </p>
              <div className="rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] p-4 text-xs text-[#5C4D3A]">
                <strong className="text-[#352B20]">Core Design Principle:</strong> Every square foot of built space is explicitly paired with transparent spatial accounting, dual-ledger settlement boundaries, and D-2 non-binding AI agent representation — ensuring institutional trust without sacrificing architectural ambition.
              </div>
            </div>
          </article>

          {/* 02 Spatial & Economic Architecture */}
          <article
            id="wp-spatial"
            className="scroll-mt-20 rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.1em] text-[#17635E]">
                <Building2 className="h-4 w-4 text-[#765211]" />
                <span>Section 02 · Masterplan Spatial &amp; Economic Architecture</span>
              </div>
              <button
                type="button"
                onClick={() => handleCopyCitation('02', 'Masterplan Spatial & Economic Architecture')}
                className="inline-flex items-center gap-1 rounded border border-[#DDCDAA] bg-[#FCFAF4] px-2 py-1 font-mono text-[10px] text-[#5C4D3A] hover:border-[#C19644] hover:text-[#352B20] print:hidden"
              >
                {copiedId === '02' ? <Check className="h-3 w-3 text-[#17635E]" /> : <Copy className="h-3 w-3" />}
                <span>{copiedId === '02' ? 'Copied' : 'Copy Citation'}</span>
              </button>
            </div>
            <h2 className="mt-2 font-editorial text-xl font-bold text-[#352B20]">
              10,000,000 Sq. Ft. Inventory Across 26 Districts and 70 Flanking Towers
            </h2>
            <div className="mt-4 space-y-4 text-sm leading-relaxed text-[#352B20]">
              <p>
                To prevent ambiguous or inflated real-estate accounting, DCS strictly enforces a <strong className="text-[#765211]">single 10,000,000 sq. ft. commercial baseline</strong> partitioned across two perfectly balanced 5,000,000 sq. ft. wings:
              </p>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] p-4">
                  <div className="font-mono text-[11px] font-bold text-[#765211]">
                    WEST CORRIDOR · DISTRICTS A–M
                  </div>
                  <ul className="mt-2 space-y-1.5 text-xs text-[#352B20]">
                    <li>• 13 Districts across 14 commerce transects</li>
                    <li>• 5,000,000 sq. ft. commercial floorplate</li>
                    <li>• 622 flagship luxury &amp; enterprise brand positions</li>
                    <li>• Flanked by 35 towers (T-L01 through T-L35)</li>
                  </ul>
                </div>
                <div className="rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] p-4">
                  <div className="font-mono text-[11px] font-bold text-[#17635E]">
                    EAST CORRIDOR · DISTRICTS N–Z
                  </div>
                  <ul className="mt-2 space-y-1.5 text-xs text-[#352B20]">
                    <li>• 13 Symmetrical counterpart districts</li>
                    <li>• 5,000,000 sq. ft. institutional &amp; trade floorplate</li>
                    <li>• 378 exchange, banking &amp; global brand seats</li>
                    <li>• Flanked by 35 towers (T-R01 through T-R35)</li>
                  </ul>
                </div>
              </div>

              <div className="rounded-lg border border-[#C19644]/40 bg-[#FCFAF4] p-4 text-xs leading-relaxed text-[#352B20]">
                <span className="font-mono font-bold text-[#765211]">NON-ADDITIVE TOWER RULE:</span>{' '}
                The 70 Futuristic Towers (~142,857 sq. ft. average per tower) represent the vertical allocation lens of the exact same 10,000,000 sq. ft. district inventory. District and Tower tallies are never summed to claim 20,000,000 sq. ft.
              </div>
            </div>
          </article>

          {/* 03 Great Park */}
          <article
            id="wp-park"
            className="scroll-mt-20 rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.1em] text-[#17635E]">
                <Trees className="h-4 w-4 text-[#17635E]" />
                <span>Section 03 · Aurelia Sanctuary Great Park &amp; 100 Village Shops</span>
              </div>
              <button
                type="button"
                onClick={() => handleCopyCitation('03', 'Aurelia Sanctuary Great Park & 100 Village Shops')}
                className="inline-flex items-center gap-1 rounded border border-[#DDCDAA] bg-[#FCFAF4] px-2 py-1 font-mono text-[10px] text-[#5C4D3A] hover:border-[#C19644] hover:text-[#352B20] print:hidden"
              >
                {copiedId === '03' ? <Check className="h-3 w-3 text-[#17635E]" /> : <Copy className="h-3 w-3" />}
                <span>{copiedId === '03' ? 'Copied' : 'Copy Citation'}</span>
              </button>
            </div>
            <h2 className="mt-2 font-editorial text-xl font-bold text-[#352B20]">
              4,000,000 Sq. Ft. Integrated Ecological Perimeter
            </h2>
            <div className="mt-4 space-y-4 text-sm leading-relaxed text-[#352B20]">
              <p>
                Surrounding the urban corridor on all four sides — from the Digital Commerce Square entrance in the south to the Starlight Lagoon and Living Planet Conservatories in the north — sits the 4,000,000 sq. ft. Aurelia Sanctuary Park envelope:
              </p>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3 text-xs">
                {[
                  { area: '2,000,000 sq. ft.', title: 'Core Botanical Park', desc: '8 curated nature experiences, arboretum canopy, cascading streams, and contemplative sanctuary.' },
                  { area: '600,000 sq. ft.', title: 'Waterfront Plazas', desc: 'Step-free travertine promenades, Meridian fountain basins, and panoramic viewing bridges.' },
                  { area: '600,000 sq. ft.', title: 'Events & Sky Reserve', desc: 'Acoustic amphitheater lawns, kinetic sculpture courts, and tethered Kestrelith sky decks.' },
                  { area: '400,000 sq. ft.', title: '5 Commercial Villages', desc: 'Villages GP, WQ, AC, EQ & WN housing 100 curated shops totaling 80,000 sq. ft. net retail.' },
                  { area: '400,000 sq. ft.', title: 'Access & Transit Belt', desc: 'Autonomous zero-emission pod loops, ADA boardwalks, and subterranean utility hubs.' },
                  { area: 'Always Free', title: 'Civic Access Covenant', desc: 'Botanical gardens, promenades, and public trails remain permanently free of admission fees.' },
                ].map((block) => (
                  <div
                    key={block.title}
                    className="rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] p-3.5"
                  >
                    <div className="font-mono text-[11px] font-bold text-[#17635E]">{block.area}</div>
                    <div className="mt-0.5 font-semibold text-[#352B20]">{block.title}</div>
                    <p className="mt-1 text-[11px] leading-relaxed text-[#5C4D3A]">{block.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </article>

          {/* 04 GIP SIO Protocol */}
          <article
            id="wp-sio"
            className="scroll-mt-20 rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.1em] text-[#17635E]">
                <Layers className="h-4 w-4 text-[#765211]" />
                <span>Section 04 · GIP SIO™ 7-Layer A2A Protocol &amp; D-2 Governance</span>
              </div>
              <button
                type="button"
                onClick={() => handleCopyCitation('04', 'GIP SIO 7-Layer A2A Protocol & D-2 Governance')}
                className="inline-flex items-center gap-1 rounded border border-[#DDCDAA] bg-[#FCFAF4] px-2 py-1 font-mono text-[10px] text-[#5C4D3A] hover:border-[#C19644] hover:text-[#352B20] print:hidden"
              >
                {copiedId === '04' ? <Check className="h-3 w-3 text-[#17635E]" /> : <Copy className="h-3 w-3" />}
                <span>{copiedId === '04' ? 'Copied' : 'Copy Citation'}</span>
              </button>
            </div>
            <h2 className="mt-2 font-editorial text-xl font-bold text-[#352B20]">
              Structured Enterprise Discovery Without Surrendering Human Authority
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#352B20]">
              Every verified tenant and institutional exchange participant receives a Synthetic Intelligence Officer (<strong className="text-[#765211]">GIP SIO™</strong>). Unlike unconstrained chatbots, each SIO operates under strict <strong className="text-[#352B20]">D-2 non-binding authority</strong> across seven deterministic protocol layers:
            </p>

            <div className="mt-4 space-y-2">
              {SIO_SEVEN_LAYERS.map((row) => (
                <div
                  key={row.layer}
                  className="flex flex-col gap-1 rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                >
                  <div className="font-mono text-xs font-semibold text-[#765211] sm:w-64 shrink-0">
                    {row.layer}
                  </div>
                  <div className="text-xs leading-relaxed text-[#5C4D3A] sm:flex-1">{row.role}</div>
                </div>
              ))}
            </div>
          </article>

          {/* 05 30 Sectors, Exhibitions OS & Dual Ledger */}
          <article
            id="wp-sectors"
            className="scroll-mt-20 rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.1em] text-[#17635E]">
                <Globe2 className="h-4 w-4 text-[#17635E]" />
                <span>Section 05 · 30 Business Sectors, Exhibitions OS &amp; Dual-Ledger Model</span>
              </div>
              <button
                type="button"
                onClick={() => handleCopyCitation('05', '30 Business Sectors, Exhibitions OS & Dual-Ledger Model')}
                className="inline-flex items-center gap-1 rounded border border-[#DDCDAA] bg-[#FCFAF4] px-2 py-1 font-mono text-[10px] text-[#5C4D3A] hover:border-[#C19644] hover:text-[#352B20] print:hidden"
              >
                {copiedId === '05' ? <Check className="h-3 w-3 text-[#17635E]" /> : <Copy className="h-3 w-3" />}
                <span>{copiedId === '05' ? 'Copied' : 'Copy Citation'}</span>
              </button>
            </div>
            <h2 className="mt-2 font-editorial text-xl font-bold text-[#352B20]">
              Sector-Wide Operating System &amp; Financial Separation Architecture
            </h2>
            <div className="mt-4 space-y-3 text-sm leading-relaxed text-[#352B20]">
              <p>
                Beyond luxury flagships and banking suites, DCS powers a year-round <strong className="text-[#352B20]">30-Sector Global Business Directory</strong> organized into four macro clusters (<span className="text-[#17635E]">Digital &amp; Deep Tech</span>, <span className="text-[#765211]">Professional &amp; Advisory</span>, <span className="text-[#17635E]">Industrial, Trade &amp; Lifestyle</span>, and <span className="text-[#17635E]">Impact, Energy &amp; Capital</span>) paired with <strong className="text-[#352B20]">12 Flagship Annual Exhibitions</strong> and six modular Digital Premise formats (<span className="font-mono text-[#765211]">Types A–F</span>).
              </p>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
                <div className="rounded-lg border border-[#C19644]/40 bg-[#FAF5EA] p-4">
                  <div className="flex items-center gap-2 font-semibold text-[#765211]">
                    <CheckCircle2 className="h-4 w-4 text-[#765211]" />
                    <span>Dual-Ledger Settlement Separation</span>
                  </div>
                  <p className="mt-1.5 leading-relaxed text-[#5C4D3A]">
                    Platform premise, booth, and exhibition fees settle exclusively on the Operator Ledger, kept cryptographically and contractually separate from participant-to-participant gross trade, advisory, or retail proceeds.
                  </p>
                </div>
                <div className="rounded-lg border border-[#A17127]/40 bg-[#FCFAF4] p-4">
                  <div className="flex items-center gap-2 font-semibold text-[#17635E]">
                    <ShieldCheck className="h-4 w-4 text-[#17635E]" />
                    <span>Evidence-Reviewed Verification</span>
                  </div>
                  <p className="mt-1.5 leading-relaxed text-[#5C4D3A]">
                    Participants progress transparently from Unverified → Evidence Submitted → Verified (Evidence Reviewed), gating regulated financial, legal, and medical offerings to compliant entities.
                  </p>
                </div>
              </div>
            </div>
          </article>

          {/* 06 Legal & Safety */}
          <article
            id="wp-legal"
            className="scroll-mt-20 rounded-xl border border-[#C19644]/40 bg-[#FAF5EA] p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.1em] text-[#17635E]">
                <Scale className="h-4 w-4 text-[#765211]" />
                <span>Section 06 · Intellectual Property, Safety &amp; Governance Charter</span>
              </div>
              <button
                type="button"
                onClick={() => handleCopyCitation('06', 'Intellectual Property, Safety & Governance Charter')}
                className="inline-flex items-center gap-1 rounded border border-[#DDCDAA] bg-[#FCFAF4] px-2 py-1 font-mono text-[10px] text-[#5C4D3A] hover:border-[#C19644] hover:text-[#352B20] print:hidden"
              >
                {copiedId === '06' ? <Check className="h-3 w-3 text-[#17635E]" /> : <Copy className="h-3 w-3" />}
                <span>{copiedId === '06' ? 'Copied' : 'Copy Citation'}</span>
              </button>
            </div>
            <h2 className="mt-2 font-editorial text-xl font-bold text-[#352B20]">
              Originality Mandate, Toponym Notice &amp; Physical Aviation Boundary
            </h2>
            <div className="mt-4 space-y-3 text-sm leading-relaxed text-[#352B20]">
              <p>
                Digital Commerce Square of Planet America and Aurelia Sanctuary Park are 100% original virtual architectural and ecological creations owned by <strong className="text-[#352B20]">Global Institute of People LLC, USA</strong>. No municipal street grid, real-world park, or third-party monument is imitated.
              </p>
              <ul className="space-y-2 rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] p-4 text-xs text-[#5C4D3A]">
                <li>
                  <strong className="text-[#352B20]">Provisional Nature Toponyms:</strong> Landscape names (Veylora Heights, Auralith Falls, Sylvarune Forest, Lumaqua, Nymbrel Hollow, Aerivane Trail, Faunora Reserve, Kestrelith Grounds) are creative placeholders pending formal USPTO/WIPO clearance.
                </li>
                <li>
                  <strong className="text-[#352B20]">Airspace Separation:</strong> Digital Valley Virtual Airspace simulations carry zero aviation licensing weight; any physical tethered or aerial activity requires separated airspace clearance, wind-hold interlocks, and licensed operator compliance.
                </li>
                <li>
                  <strong className="text-[#352B20]">Third-Party Marks &amp; Creator Ownership:</strong> All external brand names belong strictly to their respective owners without implied endorsement, and independent creators retain full copyright over original submissions in Park OS.
                </li>
              </ul>

              <div className="flex flex-wrap items-center gap-3 pt-2 print:hidden">
                <button
                  type="button"
                  onClick={() => onNavigate('legal-notice')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] px-3.5 py-2 text-xs font-medium text-[#352B20] hover:border-[#C19644]/60 hover:text-[#765211]"
                >
                  <Scale className="h-3.5 w-3.5 text-[#765211]" />
                  <span>View Full IP &amp; Legal Charter</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('overview')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] px-3.5 py-2 text-xs font-medium text-[#17635E] hover:border-[#A17127]"
                >
                  <span>Return to Square Overview</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </article>
        </div>
      </div>
    </div>
  );
}
