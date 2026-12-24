import { useState } from 'react';
import {
  CalendarDays,
  Check,
  Lock,
  ShieldCheck,
  Sparkles,
  Store,
  X,
} from 'lucide-react';
import type {
  AuthSession,
  AutonomousLeadInvite,
  DashboardView,
  DisclosureLevel,
  RentalApplication,
  RetailClientSio,
  RetailSpaceUnit,
} from '../types';
import { formatSqFt } from '../utils/format';

interface MemberWorkspaceViewProps {
  session: AuthSession;
  activeSio?: RetailClientSio;
  spaces: RetailSpaceUnit[];
  applications: RentalApplication[];
  leads: AutonomousLeadInvite[];
  onLeadDecision: (leadId: string, decision: 'Invite Sent' | 'Meeting Booked' | 'Declined') => void;
  onOpenReserveDrawer: () => void;
  onNavigate: (view: DashboardView) => void;
}

const EXHIBITION_CALENDAR = [
  { quarter: 'Q1 2027', name: 'Meridian Haute Horology & Private Vault Salon', sector: 'West A–C', eligibility: 'Eligible' },
  { quarter: 'Q2 2027', name: 'Aurelia Botanical Architecture & Wellness Biennial', sector: 'Great Park GP–WQ', eligibility: 'Eligible' },
  { quarter: 'Q3 2027', name: 'Global Sovereign Exchange & Family Office Forum', sector: 'East N–S', eligibility: 'Invite Only' },
];

export function MemberWorkspaceView({
  session,
  activeSio,
  spaces,
  applications,
  leads,
  onLeadDecision,
  onOpenReserveDrawer,
  onNavigate,
}: MemberWorkspaceViewProps) {
  const [disclosureLevel, setDisclosureLevel] = useState<DisclosureLevel>('L2');
  const [competitorIsolationOn, setCompetitorIsolationOn] = useState(true);

  const memberSpaces = spaces.filter((s) => s.status === 'Leased' || s.status === 'Reserved').slice(0, 6);
  const allocatedSqFt = memberSpaces.reduce((acc, s) => acc + s.sqFt, 0);
  const queuedLeads = leads.filter((l) => l.status === 'Queued for Owner');
  const activeApps = applications.filter((a) => a.status === 'Pending Review' || a.status === 'Hold Placed');

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="flex flex-col justify-between gap-4 border-b border-[#1D3566] pb-5 md:flex-row md:items-end">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#D9B471]">
            Member Brand Workspace · {session.seatCode}
          </div>
          <h1 className="mt-1 font-editorial text-3xl font-semibold text-white">
            {session.organization}
          </h1>
          <p className="mt-1 text-xs text-[#A7B9DC]">
            Signed in as <strong className="text-white">{session.name}</strong> · Active SIO™:{' '}
            <span className="font-mono text-[#3EECE7]">{activeSio?.sioCode || 'GIP-SIO-US-IL-0001'}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('sio-network')}
            className="whitespace-nowrap rounded-lg border border-[#29447A] bg-[#0B1B3A] px-3.5 py-2 text-xs font-medium text-[#D5E1F5] hover:border-[#00B7B3]/60"
          >
            Open Full SIO Network
          </button>
          <button
            type="button"
            onClick={onOpenReserveDrawer}
            className="whitespace-nowrap rounded-lg bg-[#D9B471] px-4 py-2 text-xs font-semibold text-[#050C1B] hover:bg-[#F0D6A0]"
          >
            + Add Showroom / Seat
          </button>
        </div>
      </section>

      {/* Portfolio KPIs */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-[#1D3566] bg-[#0B1B3A] p-4">
          <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#8FA4CD]">
            Allocated Sq. Ft.
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold tabular-nums whitespace-nowrap text-white">
            {formatSqFt(allocatedSqFt)}
          </div>
          <div className="mt-1 text-[11px] text-[#A7B9DC]">
            Committed across active suites
          </div>
        </div>

        <div className="rounded-xl border border-[#1D3566] bg-[#0B1B3A] p-4">
          <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#D9B471]">
            Active Showrooms
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold tabular-nums whitespace-nowrap text-[#F0D6A0]">
            {memberSpaces.length} Spaces
          </div>
          <div className="mt-1 text-[11px] text-[#A7B9DC]">
            {activeApps.length} lease application(s) open
          </div>
        </div>

        <div className="rounded-xl border border-[#1D3566] bg-[#0B1B3A] p-4">
          <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#3EECE7]">
            Pending D-2 Briefs
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold tabular-nums whitespace-nowrap text-[#3EECE7]">
            {queuedLeads.length} Briefs
          </div>
          <div className="mt-1 text-[11px] text-[#A7B9DC]">
            Awaiting explicit human sign-off
          </div>
        </div>

        <div className="rounded-xl border border-[#1D3566] bg-[#0B1B3A] p-4">
          <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#5CE0A8]">
            Ledger Settlement
          </div>
          <div className="mt-2 font-mono text-xl font-semibold whitespace-nowrap text-[#5CE0A8]">
            Dual-Ledger Clear
          </div>
          <div className="mt-1 text-[11px] text-[#A7B9DC]">
            Operator &amp; Merchant separated
          </div>
        </div>
      </section>

      {/* Main Split: D-2 Approval Queue & Commerce/Asset Manager */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* SIO D-2 Approval Queue */}
        <section className="rounded-xl border border-[#1D3566] bg-[#0B1B3A] p-5 xl:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1D3566] pb-4">
            <div>
              <h2 className="font-editorial text-xl font-semibold text-white">
                SIO™ D-2 Approval Queue
              </h2>
              <p className="mt-0.5 text-xs text-[#A7B9DC]">
                Non-binding synergy briefs requiring explicit human executive decision
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCompetitorIsolationOn((v) => !v)}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1.5 font-mono text-[10px] font-medium transition-colors ${
                  competitorIsolationOn
                    ? 'border-[#5CE0A8]/50 bg-[#082622] text-[#5CE0A8]'
                    : 'border-[#FF8A7A]/50 bg-[#2A1014] text-[#FF8A7A]'
                }`}
              >
                <Lock className="h-3 w-3" />
                <span>L5 Isolation: {competitorIsolationOn ? 'ON' : 'OFF'}</span>
              </button>
            </div>
          </div>

          {/* Selective Disclosure L0-L4 Control */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#1D3566] bg-[#060F22] px-4 py-3">
            <span className="text-xs text-[#A7B9DC]">Active Disclosure Ceiling (L0–L4):</span>
            <div className="flex items-center gap-1.5">
              {(['L0', 'L1', 'L2', 'L3', 'L4'] as DisclosureLevel[]).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setDisclosureLevel(lvl)}
                  className={`rounded px-2.5 py-1 font-mono text-[11px] font-semibold transition-colors ${
                    disclosureLevel === lvl
                      ? 'bg-[#D9B471] text-[#050C1B]'
                      : 'text-[#A7B9DC] hover:bg-[#0B1B3A] hover:text-white'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 space-y-3">
            {leads.slice(0, 4).map((lead) => {
              const isQueued = lead.status === 'Queued for Owner';
              return (
                <article
                  key={lead.id}
                  className="rounded-xl border border-[#1D3566] bg-[#060F22] p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold text-white">
                          {lead.targetCompanyName}
                        </span>
                        <span className="font-mono text-[10px] text-[#D9B471]">
                          {lead.targetSioCode}
                        </span>
                        <span className="font-mono text-[10px] text-[#5CE0A8]">
                          Fit {lead.fitScore.toFixed(1)}%
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-[#A7B9DC]">{lead.summaryBrief}</p>
                    </div>
                    <span className="font-mono text-[10px] text-[#3EECE7] whitespace-nowrap">
                      {lead.estimatedDealValue}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#162B54] pt-3">
                    <span className="text-[10px] font-mono text-[#8FA4CD]">
                      Guardian: {lead.guardianVerdict} · {lead.status}
                    </span>
                    {isQueued && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onLeadDecision(lead.id, 'Meeting Booked')}
                          className="inline-flex items-center gap-1 rounded-md bg-[#5CE0A8] px-2.5 py-1 text-[11px] font-semibold text-[#050C1B] hover:bg-[#7CEBB8]"
                        >
                          <Check className="h-3 w-3" />
                          <span>Human Sign-Off</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onLeadDecision(lead.id, 'Declined')}
                          className="inline-flex items-center gap-1 rounded-md border border-[#304372] px-2.5 py-1 text-[11px] text-[#FF8A7A] hover:border-[#FF8A7A]/60"
                        >
                          <X className="h-3 w-3" />
                          <span>Decline</span>
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Commerce & Asset Manager */}
        <section className="space-y-6 xl:col-span-5">
          <div className="rounded-xl border border-[#1D3566] bg-[#0B1B3A] p-5">
            <div className="flex items-center justify-between gap-2 border-b border-[#1D3566] pb-3.5">
              <div className="flex items-center gap-2">
                <Store className="h-4 w-4 text-[#D9B471]" />
                <h2 className="font-editorial text-xl font-semibold text-white">
                  Commerce &amp; Asset Manager
                </h2>
              </div>
              <span className="font-mono text-[10px] text-[#5CE0A8]">IP Attested</span>
            </div>

            <div className="mt-4 space-y-2.5">
              {memberSpaces.slice(0, 4).map((unit, idx) => {
                const mode =
                  idx % 3 === 0
                    ? 'Native DCS'
                    : idx % 3 === 1
                      ? 'External Cart Sync'
                      : 'RFQ Deal Room';
                return (
                  <div
                    key={unit.id}
                    className="rounded-lg border border-[#1D3566] bg-[#060F22] p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-semibold text-[#D9B471]">
                        {unit.unitCode}
                      </span>
                      <span className="font-mono text-[10px] text-[#3EECE7]">{mode}</span>
                    </div>
                    <div className="mt-1 truncate text-xs font-medium text-white">{unit.title}</div>
                    <div className="mt-1.5 flex items-center justify-between text-[10px] text-[#8FA4CD]">
                      <span className="font-mono tabular-nums">{formatSqFt(unit.sqFt)}</span>
                      <span className="inline-flex items-center gap-1 text-[#5CE0A8]">
                        <ShieldCheck className="h-3 w-3" />
                        Export Rights OK
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Exhibition Calendar */}
          <div className="rounded-xl border border-[#1D3566] bg-[#0B1B3A] p-5">
            <div className="flex items-center gap-2 border-b border-[#1D3566] pb-3.5">
              <CalendarDays className="h-4 w-4 text-[#3EECE7]" />
              <h2 className="font-editorial text-xl font-semibold text-white">
                Exhibition Calendar
              </h2>
            </div>
            <div className="mt-3 space-y-3">
              {EXHIBITION_CALENDAR.map((ex) => (
                <div
                  key={ex.name}
                  className="flex items-start justify-between gap-3 border-b border-[#162B54] pb-2.5 last:border-b-0 last:pb-0"
                >
                  <div>
                    <div className="font-mono text-[10px] text-[#D9B471]">{ex.quarter} · {ex.sector}</div>
                    <div className="mt-0.5 text-xs font-medium text-white">{ex.name}</div>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[10px] text-[#5CE0A8]">
                    <Sparkles className="h-3 w-3" />
                    {ex.eligibility}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
