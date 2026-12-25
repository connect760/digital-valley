import { useState, type ReactNode } from 'react';
import {
  BookOpen,
  Briefcase,
  Building2,
  ClipboardCheck,
  Compass,
  Cpu,
  Globe,
  KeyRound,
  LayoutGrid,
  LogOut,
  Menu,
  Network,
  Plus,
  RotateCcw,
  Scale,
  ShieldCheck,
  Sparkles,
  Store,
  Trees,
  X,
} from 'lucide-react';
import type { AuthSession, DashboardView, UserRole } from '../types';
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
  onOpenOfferDrawer: () => void;
  onOpenDistrictTour?: (letter?: string) => void;
  session: AuthSession | null;
  onOpenAuth: () => void;
  onSignOut: () => void;
  onSwitchRole: (role: UserRole) => void;
  children: ReactNode;
}

type NavGroup = {
  heading: string;
  items: {
    id: DashboardView;
    num: string;
    label: string;
    icon: typeof LayoutGrid;
    adminOnly?: boolean;
  }[];
};

const NAV_GROUPS: NavGroup[] = [
  {
    heading: 'Executive Portals',
    items: [
      { id: 'landing', num: '00', label: 'Showcase Landing', icon: Globe },
      { id: 'member-workspace', num: 'M', label: 'Member Workspace', icon: Briefcase },
      { id: 'admin-control', num: 'A', label: 'Admin Control Plane', icon: ShieldCheck, adminOnly: true },
    ],
  },
  {
    heading: 'Spaces & Leasing',
    items: [
      { id: 'overview', num: '01', label: 'Square Overview', icon: LayoutGrid },
      { id: 'great-park', num: '02', label: 'Great Park & Villages', icon: Trees },
      { id: 'organizer', num: '04', label: 'District Organizer', icon: Building2 },
      { id: 'offer', num: '05', label: 'Offer District Space', icon: Plus },
      { id: 'marketplace', num: '06', label: 'Luxury & Exchange Market', icon: Store },
      { id: 'applications', num: '07', label: 'Applications & Leases', icon: ClipboardCheck },
    ],
  },
  {
    heading: 'Commerce & AI',
    items: [
      { id: 'park-os', num: '03', label: 'Great Park Digital OS', icon: Sparkles },
      { id: 'sio-network', num: '08', label: 'SIO Network & Matching', icon: Network },
      { id: 'growth-tech', num: '09', label: 'Growth Tech & FX Grid', icon: Cpu },
      { id: 'corridor-3d', num: '10', label: '3D Square & Park', icon: Compass },
    ],
  },
  {
    heading: 'Governance & Docs',
    items: [
      { id: 'legal-notice', num: '11', label: 'IP & Legal Charter', icon: Scale },
      { id: 'white-paper', num: '12', label: 'White Paper', icon: BookOpen },
    ],
  },
];

const VIEW_TITLES: Record<DashboardView, string> = {
  landing: 'Digital Commerce Square · Public Showcase',
  'member-workspace': 'Member & Brand Workspace · Portfolio & D-2 Queue',
  'admin-control': 'Admin Control Plane · 1,000-Seat Cap & Compliance',
  overview: 'Digital Commerce Square · 10M Sq. Ft. Global District',
  'business-directory': 'Global Business Directory · 30 Industry Sectors',
  'opportunity-exchange': 'Global Opportunity & Procurement Exchange',
  'commerce-exchange': 'B2B Commerce Products & Institutional Trade Desk',
  'exhibitions-os': '12 Flagship Annual Exhibitions & Pavilions',
  'district-governance': 'District Governance, Audit & Verification Charter',
  'great-park': 'Great Park, 100 Villages & Sky Adventure',
  'park-os': 'Great Park Digital OS · 8 Modules & 25 Categories',
  organizer: 'District A–Z Organizer & Floorplate Subdivision',
  offer: 'Offer Luxury, Banking or Exchange Space',
  marketplace: 'Luxury, Investment Banking & Exchange Marketplace',
  applications: 'Institutional & Luxury Lease Review',
  'sio-network': 'GIP SIO™ Network & Business Matching',
  'growth-tech': 'SIO Growth Prompting & Exchange Tech',
  'corridor-3d': 'Interactive 3D World · Square & Great Park',
  'legal-notice': 'Intellectual Property, Brand Independence & Safety Charter',
  'white-paper': 'Digital Commerce Square & Great Park · White Paper v1.0',
};

export function DashboardShell({
  activeView,
  onChangeView,
  totalSqFt,
  offeredSqFt,
  activeSioCount,
  pendingApplicationsCount,
  onResetDemo,
  onOpenOfferDrawer,
  onOpenDistrictTour,
  session,
  onOpenAuth,
  onSignOut,
  onSwitchRole,
  children,
}: DashboardShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavClick = (view: DashboardView) => {
    onChangeView(view);
    setMobileMenuOpen(false);
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="space-y-4">
        {/* Official Brand Lockup */}
        <div className="flex items-center justify-between px-1 pt-1">
          <button
            type="button"
            onClick={() => handleNavClick('landing')}
            className="flex items-center gap-2.5 text-left"
          >
            <DcsEmblem className="h-9 w-9 shrink-0" />
            <div>
              <div className="font-editorial text-[14px] font-semibold leading-none tracking-[0.06em] text-[#352B20]">
                DIGITAL <span className="text-[#765211]">SQUARE</span>
              </div>
              <div className="mt-1 font-mono text-[9px] uppercase tracking-[0.14em] text-[#17635E]">
                Of Planet America · DCS
              </div>
            </div>
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-md p-1 text-[#5C4D3A] hover:bg-[#FAF5EA] hover:text-[#352B20] lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <a
          href="/planets/?planet=america"
          className="block rounded-lg border border-[#DDCDAA] px-3 py-2 text-xs font-medium text-[#5C4D3A] transition-colors hover:border-[#C19644]/60 hover:text-[#352B20]"
        >
          ← Back to Planet America
        </a>

        {/* Grouped Rail Navigation */}
        <nav
          aria-label="Primary dashboard navigation"
          className="space-y-3 rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-2"
        >
          {NAV_GROUPS.map((group) => (
            <div key={group.heading}>
              <div className="px-2 pb-1 pt-0.5 font-mono text-[9px] uppercase tracking-[0.14em] text-[#5C4D3A]">
                {group.heading}
              </div>
              <ul className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeView === item.id;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => handleNavClick(item.id)}
                        className={`flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-[11.5px] font-medium transition-colors ${
                          isActive
                            ? 'border border-[#C19644]/45 bg-[#F3E9D3] text-[#352B20]'
                            : 'border border-transparent text-[#5C4D3A] hover:bg-[#FAF5EA] hover:text-[#352B20]'
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <Icon
                            className={`h-3.5 w-3.5 shrink-0 ${
                              isActive ? 'text-[#765211]' : 'text-[#5C4D3A]'
                            }`}
                          />
                          <span className="truncate">{item.label}</span>
                        </span>
                        <span className="ml-1.5 flex shrink-0 items-center gap-1.5">
                          {item.id === 'applications' && pendingApplicationsCount > 0 && (
                            <span className="font-mono text-[10px] font-semibold tabular-nums text-[#765211]">
                              {pendingApplicationsCount}
                            </span>
                          )}
                          <span
                            className={`font-mono text-[9.5px] tabular-nums ${
                              isActive ? 'text-[#17635E]' : 'text-[#7A6A54]'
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
            </div>
          ))}
        </nav>

        {/* Compact Portfolio Summary Block (no wrapping) */}
        <div className="rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-3.5">
          <div className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-[#765211]">
            Commerce Square &amp; Park
          </div>
          <div className="mt-2.5 space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[11px] text-[#5C4D3A]">Inventory</span>
              <span className="font-mono text-[11px] font-semibold tabular-nums whitespace-nowrap text-[#352B20]">
                {formatSqFt(totalSqFt)}
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[11px] text-[#5C4D3A]">Open Pool</span>
              <span className="font-mono text-[11px] font-semibold tabular-nums whitespace-nowrap text-[#765211]">
                {formatSqFt(offeredSqFt)}
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[11px] text-[#5C4D3A]">Park</span>
              <span className="font-mono text-[11px] font-semibold tabular-nums whitespace-nowrap text-[#17635E]">
                4,000,000 sf
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[11px] text-[#5C4D3A]">Active SIOs</span>
              <span className="font-mono text-[11px] font-semibold tabular-nums whitespace-nowrap text-[#17635E]">
                {activeSioCount} active
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Ownership Notice */}
      <div className="mt-4 rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-3 text-[10.5px] leading-relaxed text-[#5C4D3A]">
        <p className="text-[#352B20]">
          <strong className="text-[#765211]">Global Institute of People LLC</strong> · USA
        </p>
        <p className="mt-1 text-[10px]">
          100% original virtual destination · Human-approved contracts only.
        </p>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#FCFAF4] text-[#352B20]">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden w-68 shrink-0 border-r border-[#DDCDAA] bg-[#FCFAF4] lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#352B20]/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-68 max-w-[85vw] border-r border-[#DDCDAA] bg-[#FCFAF4] overflow-y-auto">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Context Header */}
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-[#DDCDAA] bg-[#FCFAF4]/95 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg border border-[#DDCDAA] bg-[#FAF5EA] p-2 text-[#5C4D3A] hover:border-[#C19644]/55 hover:text-[#352B20] lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-[#5C4D3A]">
                <span className="hidden text-[#765211] sm:inline">Digital Valley</span>
                <span className="hidden text-[#7A6A54] sm:inline">/</span>
                <span className="truncate font-medium text-[#352B20]">
                  {VIEW_TITLES[activeView]}
                </span>
              </div>
              <div className="mt-0.5 flex items-center gap-2 text-[11px] text-[#5C4D3A]">
                <span className="font-mono tabular-nums whitespace-nowrap text-[#765211]">
                  {formatSqFt(totalSqFt)} Square
                </span>
                <span className="hidden text-[#7A6A54] sm:inline">·</span>
                <span className="hidden truncate sm:inline">
                  26 Districts · 70 Towers (non-additive) · 4M sf Park
                </span>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {onOpenDistrictTour && (
              <button
                type="button"
                onClick={() => onOpenDistrictTour('C')}
                className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#A17127]/55 bg-[#FAF5EA] px-3 py-2 text-xs font-semibold text-[#17635E] transition-colors hover:bg-[#F1D18A] hover:text-[#352B20]"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Step Inside A&ndash;Z</span>
              </button>
            )}

            {/* Organization / Role Switcher when signed in */}
            {session ? (
              <div className="hidden items-center gap-1.5 rounded-lg border border-[#DDCDAA] bg-[#FAF5EA] px-2 py-1 xl:flex">
                <select
                  aria-label="Switch preview role"
                  value={session.role}
                  onChange={(e) => onSwitchRole(e.target.value as UserRole)}
                  className="bg-transparent font-mono text-[10px] text-[#352B20] focus:outline-none"
                >
                  <option className="bg-[#FAF5EA]" value="brand_principal">
                    Brand Principal · {session.seatCode}
                  </option>
                  <option className="bg-[#FAF5EA]" value="d2_reviewer">
                    D-2 Reviewer · Desk 07
                  </option>
                  <option className="bg-[#FAF5EA]" value="super_admin">
                    Super Admin · Root-01
                  </option>
                </select>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="rounded p-1 text-[#5C4D3A] hover:text-[#352B20]"
                  title="Sign out"
                  aria-label="Sign out"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#C19644]/45 bg-[#FAF5EA] px-3 py-2 text-xs font-medium text-[#765211] hover:bg-[#D9B471]/10"
              >
                <KeyRound className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sign In</span>
              </button>
            )}

            <button
              type="button"
              onClick={onResetDemo}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#DDCDAA] bg-[#FAF5EA] px-2.5 py-2 text-xs font-medium text-[#5C4D3A] transition-colors hover:border-[#A17127]/60 hover:text-[#352B20]"
              title="Restore initial Digital Commerce Square & Great Park masterplan state"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Reset Demo</span>
            </button>

            <button
              type="button"
              onClick={onOpenOfferDrawer}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#D9B471] px-3.5 py-2 text-xs font-semibold text-[#352B20] transition-colors hover:bg-[#F0D6A0]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Offer Space</span>
            </button>
          </div>
        </header>

        {/* Scrollable Viewport */}
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>

        {/* Grounded Footer (deduplicated — White Paper & Legal live in left rail) */}
        <footer className="border-t border-[#DDCDAA] px-4 py-4 text-[11px] text-[#5C4D3A] sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-[1440px] flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <span>
              Global Institute of People LLC, USA · Digital Valley Ecosystem — Digital Commerce Square of Planet America
            </span>
            <span>
              100% Original Architecture · Dual-Ledger Separated · Human-Approved Deals
            </span>
          </div>
        </footer>
      </div>
    </div>
  );
}
