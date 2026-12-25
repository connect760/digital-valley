import {
  ArrowRight,
  Building2,
  Compass,
  FileText,
  Plane,
  Scale,
  ShieldCheck,
  Trees,
} from 'lucide-react';
import type { DashboardView } from '../types';
import { DcsEmblem } from './DcsEmblem';

interface LegalNoticeViewProps {
  onNavigate: (view: DashboardView) => void;
}

const LEGAL_PILLARS = [
  {
    icon: Building2,
    title: '100% Original Geography & Architecture',
    detail:
      'Digital Commerce Square of Planet America (26 Districts A–Z, 70 Towers, 10,000,000 sq. ft.) and Aurelia Sanctuary Park (4,000,000 sq. ft.) are independently conceived virtual destinations owned by Global Institute of People LLC, USA within Digital Valley. No real-world city, street layout, park, or landmark is copied or simulated.',
  },
  {
    icon: Trees,
    title: 'Provisional Nature Toponyms & Name Clearance',
    detail:
      'Creative names such as Veylora Heights, Auralith Falls, Sylvarune Forest, Lumaqua, Nymbrel Hollow, Aerivane Trail, Faunora Reserve, and Kestrelith Grounds are provisional creative placeholders subject to formal USPTO/WIPO trademark and domain registry clearance prior to commercial filing.',
  },
  {
    icon: Plane,
    title: 'Physical vs. Virtual Aviation Boundary',
    detail:
      'Digital Valley Virtual Airspace simulations are strictly entertainment & STEM visualization and carry zero real-world aviation licensing weight. Any physical paragliding or aerial activity requires separated airspace clearance, authorized off-site partners, emergency landing fields, weather minimums, and verified aviation insurance.',
  },
  {
    icon: FileText,
    title: 'Creator IP, Trademarks & SIO™ Non-Binding Rules',
    detail:
      'All third-party trademarks belong solely to their respective owners without implied endorsement. Independent creators retain copyright to their original submissions, core park gardens remain permanently free, and GIP SIO™ agents operate strictly under D-2 non-binding human-approval governance.',
  },
];

export function LegalNoticeView({ onNavigate }: LegalNoticeViewProps) {
  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#17635E]">
            Global Institute of People LLC, USA · Platform Governance &amp; Compliance
          </div>
          <h1 className="mt-1 font-editorial text-2xl font-bold tracking-wide text-[#352B20]">
            Intellectual Property, Brand Independence &amp; Safety Charter
          </h1>
          <p className="mt-1 max-w-2xl text-xs text-[#5C4D3A]">
            Constitutional originality charter, provisional toponym register notice, aviation safety separation, and creator rights statement for Digital Commerce Square &amp; Aurelia Sanctuary Park.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('overview')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#DDCDAA] bg-[#FAF5EA] px-3.5 py-2 text-xs font-medium text-[#352B20] hover:border-[#C19644]/60 hover:text-[#765211]"
          >
            <span>Return to Overview</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('corridor-3d')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#D9B471] px-3.5 py-2 text-xs font-semibold text-[#352B20] hover:bg-[#F0D6A0]"
          >
            <Compass className="h-3.5 w-3.5" />
            <span>Open 3D Square &amp; Park</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Primary Ownership & Brand Constitution */}
      <article className="rounded-xl border border-[#C19644]/40 bg-[#FAF5EA] p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DDCDAA] pb-4">
          <div className="flex items-center gap-3">
            <DcsEmblem className="h-11 w-11 shrink-0" />
            <div>
              <h2 className="font-editorial text-lg font-bold tracking-wide text-[#352B20]">
                DIGITAL COMMERCE SQUARE OF PLANET AMERICA
              </h2>
              <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#765211]">
                The Global Commerce District · Owned by Global Institute of People LLC, USA
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#A17127]/40 bg-[#FCFAF4] px-3 py-1.5 font-mono text-[11px] text-[#17635E]">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Zero-Copy Charter Active</span>
          </span>
        </div>

        <div className="mt-6 space-y-4 text-sm leading-relaxed text-[#352B20]">
          <p>
            <strong className="font-semibold text-[#352B20]">Digital Commerce Square of Planet America</strong>{' '}
            (abbreviated <strong className="text-[#765211]">DCS</strong>) and{' '}
            <strong className="font-semibold text-[#352B20]">Aurelia Sanctuary Park</strong> (The Great Park) are independently conceived digital and hybrid commercial, botanical, and cultural destinations developed within the{' '}
            <strong className="font-semibold text-[#352B20]">Digital Valley</strong> ecosystem by{' '}
            <strong className="font-semibold text-[#765211]">Global Institute of People LLC, USA</strong>.
          </p>

          <p>
            Every architectural emblem, street promenade, 26-District pavilion grid, 70-Tower skyline silhouette, geodesic conservatory triad, mountain-waterfall terrain, and commercial village floor plan has been created specifically for Planet America without copying or reproducing existing cities, municipal districts, parks, monuments, or protected third-party trade dress.
          </p>

          <p className="rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] p-4 text-[#352B20]">
            All third-party research institutions cited in Analytics OS benchmark studies serve purely as dated comparative governance references. No affiliation, sponsorship, or endorsement exists between Global Institute of People LLC and any external municipal park, botanical garden, brand, or exchange absent an executed written agreement.
          </p>

          <p>
            All third-party trademarks, company names, logos, and product identities belong strictly to their respective legal owners. Global Institute of People LLC claims intellectual property solely over original Digital Valley assets, software code, spatial models, and lawfully acquired works, while respecting creator ownership and child-safe digital standards across Great Park Digital OS.
          </p>
        </div>
      </article>

      {/* Four Compliance Pillars */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {LEGAL_PILLARS.map((pillar) => {
          const Icon = pillar.icon;
          return (
            <div
              key={pillar.title}
              className="rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-5"
            >
              <div className="flex items-center gap-2.5">
                <Icon className="h-4 w-4 text-[#765211]" />
                <h3 className="font-editorial text-sm font-semibold text-[#352B20]">
                  {pillar.title}
                </h3>
              </div>
              <p className="mt-2.5 text-xs leading-relaxed text-[#5C4D3A]">
                {pillar.detail}
              </p>
            </div>
          );
        })}
      </section>

      {/* Attribution Bar */}
      <section className="rounded-xl border border-[#DDCDAA] bg-[#FCFAF4] px-5 py-4">
        <div className="flex flex-col justify-between gap-2 text-xs text-[#5C4D3A] sm:flex-row sm:items-center">
          <div>
            <span className="font-semibold text-[#352B20]">Intellectual Property &amp; Governance Desk:</span>{' '}
            Global Institute of People LLC, USA · Digital Valley — Digital Commerce Square &amp; Aurelia Sanctuary Park Administration.
          </div>
          <span className="inline-flex items-center gap-1.5 shrink-0 font-mono text-[11px] text-[#17635E]">
            <Scale className="h-3.5 w-3.5" />
            <span>D-2 Non-Binding Virtual District</span>
          </span>
        </div>
      </section>
    </div>
  );
}
