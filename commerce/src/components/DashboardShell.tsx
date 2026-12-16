import { useState, type ReactNode } from 'react';
import {
  BookOpen,
  Building2,
  ClipboardCheck,
  Compass,
  Cpu,
  LayoutGrid,
  Menu,
  Network,
  Plus,
  RotateCcw,
  Scale,
  Sparkles,
  Store,
  Trees,
  X,
} from 'lucide-react';
import type { DashboardView } from '../types';
import { formatSqFt } from '../utils/format';
import { DcsEmblem } from './DcsEmblem';

interface DashboardShellProps {
  activeView: DashboardView;
  onChangeView: (view: DashboardView) => void;
  totalSqFt: number;
  offeredSqFt: number;
  activeSioCount: number;
  pendingApplicationsCount: number;
  onResetDemo: () => void;
  children: ReactNode;
}

const NAV_ITEMS: {
  id: DashboardView;
  num: string;
  label: string;
  icon: typeof LayoutGrid;
}[] = [
  { id: 'overview', num: '01', label: 'Square Overview', icon: LayoutGrid },
  { id: 'great-park', num: '02', label: 'Great Park & Villages', icon: Trees },
  { id: 'park-os', num: '03', label: 'Great Park Digital OS', icon: Sparkles },
  { id: 'organizer', num: '04', label: 'District Organizer', icon: Building2 },
  { id: 'offer', num: '05', label: 'Offer District Space', icon: Plus },
  { id: 'marketplace', num: '06', label: 'Luxury & Exchange Market', icon: Store },
  { id: 'applications', num: '07', label: 'Applications & Leases', icon: ClipboardCheck },
  { id: 'sio-network', num: '08', label: 'SIO Network & Matching', icon: Network },
  { id: 'growth-tech', num: '09', label: 'Growth Tech & FX Grid', icon: Cpu },
  { id: 'corridor-3d', num: '10', label: '3D Square & Park', icon: Compass },
  { id: 'legal-notice', num: '11', label: 'IP & Legal Charter', icon: Scale },
  { id: 'white-paper', num: '12', label: 'White Paper', icon: BookOpen },
];

const VIEW_TITLES: Record<DashboardView, string> = {
  overview: 'Digital Commerce Square · 10M Sq. Ft. Global District',
  'business-directory': 'Global Business Directory · 30 Industry Sectors',
  'opportunity-exchange': 'Global Opportunity & Procurement Exchange',
  'commerce-exchange': 'B2B Commerce Products & Institutional Trade Desk',
  'exhibitions-os': '12 Flagship Annual Exhibitions & Pavilions',
  'district-governance': 'District Governance, Audit & Verification Charter',
  'great-park': 'Digital Commerce Square · Great Park, 100 Villages & Sky Adventure',
  'park-os': 'Great Park Digital OS · 8 Modules & 25 Service Categories',
  organizer: 'District A–Z Organizer & Floorplate Subdivision',
  offer: 'Offer Luxury, Banking or Exchange Space',
  marketplace: 'Luxury, Investment Banking & Exchange Marketplace',
  applications: 'Institutional & Luxury Lease Review',
  'sio-network': 'GIP SIO™ Network & Business Matching',
  'growth-tech': 'SIO Growth Prompting & Exchange Tech',
  'corridor-3d': 'Interactive 3D World · Digital Commerce Square & Great Park',
  'legal-notice': 'Intellectual Property, Brand Independence & Safety Charter',
  'white-paper': 'Digital Commerce Square & Great Park · Official White Paper v1.0',
};

export function DashboardShell({
  activeView,
  onChangeView,
  totalSqFt,
  offeredSqFt,
  activeSioCount,
  pendingApplicationsCount,
  onResetDemo,
  children,
}: DashboardShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavClick = (view: DashboardView) => {
    onChangeView(view);
    setMobileMenuOpen(false);
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="space-y-5">
        {/* Official Brand Lockup */}
        <div className="flex items-center justify-between px-1 pt-1">
          <div className="flex items-center gap-2.5">
            <DcsEmblem className="h-9 w-9 shrink-0" />
            <div>
              <div className="font-editorial text-[12px] font-bold leading-tight tracking-wide text-white">
                DIGITAL COMMERCE <span className="text-[#D9B471]">SQUARE</span>
              </div>
              <div className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-[#00B7B3]">
                Of Planet America · DCS
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-md p-1 text-[#A7B9DC] hover:bg-[#0B1B3A] hover:text-white lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Numbered Rail Navigation */}
        <nav
          aria-label="Primary dashboard navigation"
          className="rounded-xl border border-[#1D3566] bg-[#0B1B3A] p-1.5"
        >
          <ul className="space-y-0.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs font-medium transition-colors ${
                      isActive
                        ? 'border border-[#D9B471]/45 bg-[#122650] text-white'
                        : 'border border-transparent text-[#A7B9DC] hover:bg-[#08152F] hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={`h-3.5 w-3.5 shrink-0 ${
                          isActive ? 'text-[#D9B471]' : 'text-[#6C82AE]'
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    <span className="ml-2 flex items-center gap-1.5 shrink-0">
                      {item.id === 'applications' && pendingApplicationsCount > 0 && (
                        <span className="font-mono text-[10px] font-medium tabular-nums text-[#D9B471]">
                          {pendingApplicationsCount}
                        </span>
                      )}
                      <span
                        className={`font-mono text-[10px] tabular-nums ${
                          isActive ? 'text-[#00B7B3]' : 'text-[#5A709E]'
                        }`}
                      >
                        {item.num}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Quick Portfolio Summary Block */}
        <div className="rounded-xl border border-[#1D3566] bg-[#0B1B3A] p-3.5">
          <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#D9B471]">
            Commerce Square &amp; Park
          </div>
          <div className="mt-2 space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs text-[#A7B9DC]">Commercial Districts</span>
              <span className="font-mono text-xs font-semibold tabular-nums text-white">
                {formatSqFt(totalSqFt)}
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs text-[#A7B9DC]">Open District Pool</span>
              <span className="font-mono text-xs font-semibold tabular-nums text-[#D9B471]">
                {formatSqFt(offeredSqFt)}
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs text-[#A7B9DC]">Great Park Envelope</span>
              <span className="font-mono text-xs font-semibold tabular-nums text-[#3EECE7]">
                4,000,000 sf
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs text-[#A7B9DC]">Assigned SIOs</span>
              <span className="font-mono text-xs font-semibold tabular-nums text-[#5CE0A8]">
                {activeSioCount} active
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Ownership & Governance Notice */}
      <div className="rounded-xl border border-[#1D3566] bg-[#0B1B3A] p-3.5 text-[11px] leading-relaxed text-[#8FA4CD]">
        <p className="text-[#D5E1F5]">
          <strong className="text-[#D9B471]">Global Institute of People LLC, USA</strong> · Digital Valley Ecosystem · 26 Districts, 70 Towers &amp; Aurelia Sanctuary Park.
        </p>
        <p className="mt-2 border-t border-[#1D3566] pt-2 text-[10px] text-[#8FA4CD]">
          100% original virtual destination. All commercial commitments require human member approval.
        </p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#060F22] text-white flex">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-68 shrink-0 border-r border-[#1D3566] bg-[#060F22]">
        <div className="sticky top-0 h-screen overflow-y-auto">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-68 max-w-[85vw] border-r border-[#1D3566] bg-[#060F22]">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Context Header */}
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-[#1D3566] bg-[#060F22]/95 px-4 sm:px-6 backdrop-blur-sm">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg border border-[#1D3566] bg-[#0B1B3A] p-2 text-[#A7B9DC] hover:border-[#D9B471]/55 hover:text-white lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-[#8FA4CD]">
                <span className="hidden sm:inline text-[#D9B471]">Digital Valley</span>
                <span className="hidden sm:inline text-[#29447A]">/</span>
                <span className="hidden md:inline text-[#00B7B3]">Planet America</span>
                <span className="hidden md:inline text-[#29447A]">/</span>
                <span className="truncate font-medium text-white">
                  {VIEW_TITLES[activeView]}
                </span>
              </div>
              <div className="mt-0.5 flex items-center gap-2 text-[11px] text-[#8FA4CD]">
                <span className="font-mono tabular-nums text-[#D9B471]">
                  {formatSqFt(totalSqFt)} Square
                </span>
                <span className="text-[#29447A]">·</span>
                <span className="truncate">
                  26 Districts · 70 Towers · 4M Sq Ft Great Park (100 Shops &amp; Sky Adventure)
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onResetDemo}
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-[#1D3566] bg-[#0B1B3A] px-3 py-2 text-xs font-medium text-[#A7B9DC] transition-colors hover:border-[#00B7B3]/60 hover:text-white"
              title="Restore initial Digital Commerce Square & Great Park masterplan state"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Reset Demo</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeView('offer')}
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-[#D9B471] px-3.5 py-2 text-xs font-semibold text-[#060F22] transition-colors hover:bg-[#F0D6A0]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Offer Space</span>
            </button>
          </div>
        </header>

        {/* Scrollable Viewport */}
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>

        {/* Grounded Footer */}
        <footer className="border-t border-[#1D3566] px-4 py-4 sm:px-6 lg:px-8 text-[11px] text-[#8FA4CD]">
          <div className="mx-auto flex max-w-[1440px] flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <span>
              Global Institute of People LLC, USA · Digital Valley Ecosystem — Digital Commerce Square of Planet America (The Global Commerce District)
            </span>
            <div className="flex flex-wrap items-center gap-3">
              <span>
                100% Original Architecture · Zero Real-World City Imitation · Human-Approved Deals
              </span>
              <button
                type="button"
                onClick={() => onChangeView('white-paper')}
                className="font-medium text-[#00B7B3] underline-offset-2 hover:underline"
              >
                White Paper
              </button>
              <button
                type="button"
                onClick={() => onChangeView('legal-notice')}
                className="font-medium text-[#D9B471] underline-offset-2 hover:underline"
              >
                IP &amp; Independence Charter
              </button>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
