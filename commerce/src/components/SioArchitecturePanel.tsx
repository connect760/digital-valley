import { useState } from 'react';
import {
  Bot,
  Check,
  CheckCircle2,
  Copy,
  Layers,
  Lock,
  MailPlus,
  Radar,
  ShieldCheck,
  UserPlus,
  X,
} from 'lucide-react';
import {
  OPPORTUNITY_CATEGORY_LABELS,
  SIO_PROTOCOL_STAGES,
  SIO_SEVEN_LAYERS,
  SIO_SUB_AGENTS,
} from '../data/sioNetwork';
import type {
  AutonomousLeadInvite,
  NetworkInviteCode,
  RetailClientSio,
  SioAuditEvent,
} from '../types';

interface SioLeadsPanelProps {
  activeSio: RetailClientSio;
  leads: AutonomousLeadInvite[];
  autoSweepEnabled: boolean;
  onToggleAutoSweep: () => void;
  onRunSweepNow: () => void;
  onLeadDecision: (
    leadId: string,
    decision: 'Invite Sent' | 'Meeting Booked' | 'Declined',
  ) => void;
  networkInvites: NetworkInviteCode[];
  onCreateNetworkInvite: (params: {
    recipientCompany: string;
    recipientContact: string;
    targetUse: string;
  }) => void;
  onWithdrawNetworkInvite: (inviteId: string) => void;
}

export function SioAutonomousLeadsPanel({
  activeSio,
  leads,
  autoSweepEnabled,
  onToggleAutoSweep,
  onRunSweepNow,
  onLeadDecision,
  networkInvites,
  onCreateNetworkInvite,
  onWithdrawNetworkInvite,
}: SioLeadsPanelProps) {
  const [recipientCompany, setRecipientCompany] = useState('');
  const [recipientContact, setRecipientContact] = useState('');
  const [targetUse, setTargetUse] = useState('');
  const [copiedCodeId, setCopiedCodeId] = useState<string | null>(null);

  const myLeads = leads.filter((l) => l.shopSioId === activeSio.id);
  const queuedCount = myLeads.filter((l) => l.status === 'Queued for Owner').length;
  const sentOrBookedCount = myLeads.filter(
    (l) => l.status === 'Invite Sent' || l.status === 'Meeting Booked',
  ).length;

  const handleCopyCode = (id: string, code: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(code).catch(() => {});
    }
    setCopiedCodeId(id);
    window.setTimeout(() => setCopiedCodeId(null), 2000);
  };

  const handleSubmitInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipientCompany.trim() || !recipientContact.trim()) return;
    onCreateNetworkInvite({
      recipientCompany: recipientCompany.trim(),
      recipientContact: recipientContact.trim(),
      targetUse:
        targetUse.trim() || 'District A–Z flagship parcel, wealth advisory & GIP SIO network onboarding',
    });
    setRecipientCompany('');
    setRecipientContact('');
    setTargetUse('');
  };

  return (
    <div className="space-y-6">
      {/* Background Autonomous Selling Controls & 7-Stage Protocol */}
      <section className="rounded-xl border border-[#1E2B4D] bg-[#0A1124] p-5 space-y-4">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.1em] text-[#F5C451]">
              <Radar className="h-3.5 w-3.5" />
              <span>Autonomous Background Matching · Institutional Selling Flywheel</span>
            </div>
            <h2 className="mt-1 font-editorial text-base font-semibold text-[#F4F6FB]">
              Proactive Lead Qualification &amp; Relationship Invites for {activeSio.companyName}
            </h2>
            <p className="mt-1 max-w-2xl text-xs text-[#94A3C4]">
              Your assigned SIO continuously discovers aligned Digital Commerce Square luxury flagships, investment banks, and global exchange houses within your L1–L2 mandate, screens out competitors via Guardian, and queues ready-to-send invitations for owner sign-off.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onToggleAutoSweep}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                autoSweepEnabled
                  ? 'border-[#5CE0A8]/45 bg-[#050914] text-[#5CE0A8]'
                  : 'border-[#304372] bg-[#050914] text-[#94A3C4]'
              }`}
            >
              <Bot className="h-3.5 w-3.5" />
              <span>Always-On Sweep: {autoSweepEnabled ? 'Enabled' : 'Paused'}</span>
            </button>

            <button
              type="button"
              disabled={activeSio.status !== 'active'}
              onClick={onRunSweepNow}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold ${
                activeSio.status === 'active'
                  ? 'bg-[#F5C451] text-[#050914] hover:bg-[#FFD875]'
                  : 'cursor-not-allowed bg-[#0E1730] text-[#6C7C9E]'
              }`}
            >
              <Radar className="h-3.5 w-3.5" />
              <span>Run Autonomous Lead Sweep Now</span>
            </button>
          </div>
        </div>

        {/* 7-Stage SIO-to-SIO Protocol Stepper */}
        <div className="border-t border-[#1E2B4D] pt-4">
          <div className="mb-2 flex items-center justify-between text-[11px] text-[#6C7C9E]">
            <span className="font-mono uppercase tracking-[0.08em]">
              7-Stage SIO-to-SIO Protocol (White Paper §4)
            </span>
            <span className="font-mono tabular-nums text-[#F4F6FB]">
              {queuedCount} awaiting owner · {sentOrBookedCount} active invites
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
            {SIO_PROTOCOL_STAGES.map((stage, idx) => {
              const isHumanGate = stage === 'Human Decides';
              return (
                <div
                  key={stage}
                  className={`rounded-lg border px-2.5 py-2 text-xs ${
                    isHumanGate
                      ? 'border-[#5CE0A8]/45 bg-[#050914] text-[#5CE0A8]'
                      : 'border-[#1E2B4D] bg-[#050914] text-[#F4F6FB]'
                  }`}
                >
                  <div className="font-mono text-[10px] text-[#6C7C9E]">
                    0{idx + 1}
                  </div>
                  <div className="mt-0.5 font-medium">{stage}</div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Main Split: Owner Lead Decision Queue (left) + Invite External Shops to Network (right) */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <section className="space-y-4 xl:col-span-8">
          <div className="flex items-center justify-between">
            <h3 className="font-editorial text-sm font-semibold text-[#F4F6FB]">
              Generated Leads &amp; Relationship Invites ({myLeads.length})
            </h3>
            <span className="font-mono text-[11px] text-[#6C7C9E]">
              D-2 Non-Binding · L1–L2 Verified
            </span>
          </div>

          {myLeads.length === 0 ? (
            <div className="rounded-xl border border-[#1E2B4D] bg-[#0A1124] px-6 py-10 text-center">
              <p className="font-editorial text-sm font-semibold text-[#F4F6FB]">
                No background leads queued yet for {activeSio.companyName}
              </p>
              <p className="mt-1 text-xs text-[#94A3C4]">
                Run the Autonomous Lead Sweep to match open District A–Z retail parcels, private wealth suites, and compatible network houses.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {myLeads.map((lead) => (
                <article
                  key={lead.id}
                  className="rounded-xl border border-[#1E2B4D] bg-[#0A1124] p-5 space-y-3.5"
                >
                  <div className="flex flex-col justify-between gap-3 border-b border-[#1E2B4D] pb-3 sm:flex-row sm:items-start">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono font-semibold text-[#F5C451]">
                          {lead.targetSioCode}
                        </span>
                        <span className="text-[#6C7C9E]">{lead.targetDistrict}</span>
                        <span className="font-mono text-[11px] text-[#5CE0A8]">
                          Guardian {lead.guardianVerdict}
                        </span>
                      </div>
                      <h4 className="mt-1 font-display text-base font-semibold text-[#F4F6FB]">
                        {lead.targetCompanyName}
                      </h4>
                      <p className="mt-0.5 text-xs text-[#94A3C4]">
                        {lead.retailCategoryOrUse} ·{' '}
                        <span className="text-[#F4F6FB]">{lead.estimatedDealValue}</span>
                      </p>
                    </div>

                    <div className="text-left sm:text-right shrink-0">
                      <div className="font-mono text-xl font-semibold tabular-nums text-[#F4F6FB]">
                        {lead.fitScore.toFixed(1)}
                        <span className="text-xs font-normal text-[#6C7C9E]">/100</span>
                      </div>
                      <div className="mt-0.5 font-mono text-[11px] text-[#94A3C4]">
                        {OPPORTUNITY_CATEGORY_LABELS[lead.category]}
                      </div>
                    </div>
                  </div>

                  <p className="text-xs leading-relaxed text-[#F4F6FB]">
                    {lead.summaryBrief}
                  </p>

                  <div className="rounded-lg border border-[#1E2B4D] bg-[#050914] px-3.5 py-2.5 text-xs text-[#94A3C4]">
                    <div className="mb-1 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.08em] text-[#6C7C9E]">
                      <span>Sub-Agent: {lead.handledByAgent} · Ready Invite Draft</span>
                      <span>{lead.guardianNote}</span>
                    </div>
                    <p className="leading-relaxed text-[#F4F6FB]">
                      “{lead.suggestedInviteMessage}”
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <span
                      className={`font-mono text-xs font-medium ${
                        lead.status === 'Meeting Booked'
                          ? 'text-[#5CE0A8]'
                          : lead.status === 'Invite Sent'
                            ? 'text-[#62C8FF]'
                            : lead.status === 'Declined'
                              ? 'text-[#FF8A7A]'
                              : 'text-[#F5C451]'
                      }`}
                    >
                      Status: {lead.status} · Stage: {lead.protocolStage}
                    </span>

                    {lead.status === 'Queued for Owner' && (
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onLeadDecision(lead.id, 'Declined')}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#304372] bg-[#050914] px-3 py-1.5 text-xs font-medium text-[#94A3C4] hover:border-[#FF8A7A]/50 hover:text-[#FF8A7A]"
                        >
                          <X className="h-3.5 w-3.5" />
                          <span>Decline</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onLeadDecision(lead.id, 'Invite Sent')}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#F5C451]/45 bg-[#050914] px-3 py-1.5 text-xs font-medium text-[#F5C451] hover:bg-[#F5C451]/10"
                        >
                          <MailPlus className="h-3.5 w-3.5" />
                          <span>Approve &amp; Send Invite</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onLeadDecision(lead.id, 'Meeting Booked')}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#5CE0A8] px-3 py-1.5 text-xs font-semibold text-[#050914] hover:bg-[#7CEBB8]"
                        >
                          <Check className="h-3.5 w-3.5" />
                          <span>Book Exec Meeting</span>
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Right Column: Send Network Invitations to Grow the Selling Network */}
        <section className="space-y-4 xl:col-span-4">
          <div className="rounded-xl border border-[#1E2B4D] bg-[#0A1124] p-5 space-y-4">
            <div className="border-b border-[#1E2B4D] pb-3">
              <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.1em] text-[#62C8FF]">
                <UserPlus className="h-3.5 w-3.5" />
                <span>Network Growth &amp; Invites</span>
              </div>
              <h3 className="mt-1 font-editorial text-sm font-semibold text-[#F4F6FB]">
                Invite a Brand, Bank or Exchange to GIP SIO™
              </h3>
              <p className="mt-1 text-xs text-[#94A3C4]">
                Issue a single-use GIP invitation code so luxury maisons, investment banks, and exchange houses onboard their own verified SIO.
              </p>
            </div>

            <form onSubmit={handleSubmitInvite} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-[#94A3C4]">
                  Business or Brand Name
                </label>
                <input
                  type="text"
                  required
                  value={recipientCompany}
                  onChange={(e) => setRecipientCompany(e.target.value)}
                  placeholder="e.g. Meridian Global Exchange House"
                  className="mt-1 w-full rounded-lg border border-[#304372] bg-[#050914] px-3 py-2 text-xs text-[#F4F6FB] placeholder:text-[#6C7C9E] focus:border-[#F5C451] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#94A3C4]">
                  Owner / Executive Contact
                </label>
                <input
                  type="text"
                  required
                  value={recipientContact}
                  onChange={(e) => setRecipientContact(e.target.value)}
                  placeholder="e.g. director@meridianfx.com"
                  className="mt-1 w-full rounded-lg border border-[#304372] bg-[#050914] px-3 py-2 text-xs text-[#F4F6FB] placeholder:text-[#6C7C9E] focus:border-[#F5C451] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#94A3C4]">
                  District &amp; Institutional Intent
                </label>
                <input
                  type="text"
                  value={targetUse}
                  onChange={(e) => setTargetUse(e.target.value)}
                  placeholder="e.g. District S Flagship & Cross-Border Private Wealth Desk"
                  className="mt-1 w-full rounded-lg border border-[#304372] bg-[#050914] px-3 py-2 text-xs text-[#F4F6FB] placeholder:text-[#6C7C9E] focus:border-[#F5C451] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#F5C451] px-4 py-2 text-xs font-semibold text-[#050914] hover:bg-[#FFD875]"
              >
                <MailPlus className="h-3.5 w-3.5" />
                <span>Generate Single-Use GIP Invite</span>
              </button>
            </form>

            <div className="border-t border-[#1E2B4D] pt-4 space-y-2.5">
              <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#6C7C9E]">
                Issued Invitations ({networkInvites.length})
              </div>
              {networkInvites.map((inv) => (
                <div
                  key={inv.id}
                  className="rounded-lg border border-[#1E2B4D] bg-[#050914] p-3 text-xs space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-semibold text-[#F5C451]">
                      {inv.code}
                    </span>
                    <span
                      className={`font-mono text-[11px] ${
                        inv.status === 'Joined Network'
                          ? 'text-[#5CE0A8]'
                          : inv.status === 'Withdrawn'
                            ? 'text-[#94A3C4]'
                            : 'text-[#62C8FF]'
                      }`}
                    >
                      {inv.status}
                    </span>
                  </div>
                  <div className="font-medium text-[#F4F6FB]">
                    {inv.recipientCompany}
                  </div>
                  <div className="text-[11px] text-[#94A3C4]">{inv.targetUse}</div>
                  <div className="flex items-center justify-between pt-1 text-[11px]">
                    <span className="font-mono text-[#6C7C9E]">{inv.createdAt}</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopyCode(inv.id, inv.code)}
                        className="inline-flex items-center gap-1 text-[#94A3C4] hover:text-[#F5C451]"
                      >
                        <Copy className="h-3 w-3" />
                        <span>{copiedCodeId === inv.id ? 'Copied' : 'Copy Code'}</span>
                      </button>
                      {inv.status === 'Active Invite' && (
                        <button
                          type="button"
                          onClick={() => onWithdrawNetworkInvite(inv.id)}
                          className="text-[#94A3C4] hover:text-[#FF8A7A]"
                        >
                          Withdraw
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

interface SioArchitectureAuditPanelProps {
  auditEvents: SioAuditEvent[];
  onVerifyAudit: () => void;
  chainVerified: boolean | null;
}

export function SioArchitectureAuditPanel({
  auditEvents,
  onVerifyAudit,
  chainVerified,
}: SioArchitectureAuditPanelProps) {
  return (
    <div className="space-y-6">
      {/* 7-Layer Architecture & 7 Sub-Agents */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <section className="rounded-xl border border-[#1E2B4D] bg-[#0A1124] p-5 xl:col-span-7 space-y-4">
          <div className="flex items-center justify-between border-b border-[#1E2B4D] pb-3">
            <div>
              <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.1em] text-[#F5C451]">
                <Layers className="h-3.5 w-3.5" />
                <span>7-Layer Reference Architecture (Figure 1)</span>
              </div>
              <h3 className="mt-1 font-editorial text-sm font-semibold text-[#F4F6FB]">
                Private Tenant Stack &amp; Layer 5 Trust Gate
              </h3>
            </div>
            <span className="font-mono text-[11px] text-[#6C7C9E]">
              Tenant-Isolated Keys
            </span>
          </div>

          <div className="space-y-2">
            {SIO_SEVEN_LAYERS.map((item) => {
              const isTrustGate = item.tenantBoundary === 'Trust Gate';
              return (
                <div
                  key={item.layer}
                  className={`flex flex-col justify-between gap-2 rounded-lg border px-3.5 py-2.5 sm:flex-row sm:items-center ${
                    isTrustGate
                      ? 'border-[#F5C451]/45 bg-[#050914]'
                      : 'border-[#1E2B4D] bg-[#050914]'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#F4F6FB]">
                      {isTrustGate && <Lock className="h-3.5 w-3.5 text-[#F5C451]" />}
                      <span>{item.title}</span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#94A3C4]">{item.role}</p>
                  </div>
                  <span
                    className={`shrink-0 font-mono text-[10px] uppercase tracking-[0.06em] ${
                      isTrustGate ? 'text-[#F5C451]' : 'text-[#6C7C9E]'
                    }`}
                  >
                    {item.tenantBoundary}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-xl border border-[#1E2B4D] bg-[#0A1124] p-5 xl:col-span-5 space-y-4">
          <div className="border-b border-[#1E2B4D] pb-3">
            <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.1em] text-[#62C8FF]">
              <Bot className="h-3.5 w-3.5" />
              <span>Layer 3 · Specialized Sub-Agents</span>
            </div>
            <h3 className="mt-1 font-editorial text-sm font-semibold text-[#F4F6FB]">
              7 Coordinated Agents Behind Every Match
            </h3>
          </div>

          <div className="divide-y divide-[#151F3B]">
            {SIO_SUB_AGENTS.map((agent) => (
              <div key={agent.role} className="py-2.5 first:pt-0 last:pb-0">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-semibold text-[#F4F6FB]">
                    {agent.role}
                  </span>
                  {agent.role === 'Guardian' && (
                    <span className="font-mono text-[10px] text-[#F5C451]">
                      Outbound Firewall
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-[11px] text-[#94A3C4]">
                  {agent.responsibility}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Append-Only Hash-Chained Audit Log */}
      <section className="rounded-xl border border-[#1E2B4D] bg-[#0A1124] p-5 space-y-4">
        <div className="flex flex-col justify-between gap-3 border-b border-[#1E2B4D] pb-3 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.1em] text-[#5CE0A8]">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Layer 5 · Append-Only Hash-Chained Audit Ledger</span>
            </div>
            <h3 className="mt-1 font-editorial text-sm font-semibold text-[#F4F6FB]">
              Every Background Sweep, Guardian Block &amp; Owner Decision ({auditEvents.length} records)
            </h3>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {chainVerified !== null && (
              <span
                className={`inline-flex items-center gap-1.5 font-mono text-xs ${
                  chainVerified ? 'text-[#5CE0A8]' : 'text-[#FF8A7A]'
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>
                  {chainVerified
                    ? `All ${auditEvents.length} hashes verified`
                    : 'Chain mismatch detected'}
                </span>
              </span>
            )}
            <button
              type="button"
              onClick={onVerifyAudit}
              className="rounded-lg border border-[#304372] bg-[#050914] px-3 py-1.5 text-xs font-medium text-[#F5C451] hover:border-[#F5C451]/60"
            >
              Verify Hash Integrity
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#1E2B4D] font-mono text-[10px] uppercase tracking-[0.08em] text-[#6C7C9E]">
                <th className="py-2 pr-3">Seq</th>
                <th className="py-2 px-2">Layer / Agent</th>
                <th className="py-2 px-2">Action &amp; Detail</th>
                <th className="py-2 px-2">Verdict</th>
                <th className="py-2 pl-2 text-right">Chain Hash</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#151F3B]">
              {auditEvents.map((ev) => (
                <tr key={`${ev.seq}-${ev.hash}`}>
                  <td className="py-2.5 pr-3 font-mono tabular-nums text-[#6C7C9E]">
                    #{String(ev.seq).padStart(3, '0')}
                  </td>
                  <td className="py-2.5 px-2">
                    <div className="font-mono text-[11px] text-[#F4F6FB]">
                      {ev.layer}
                    </div>
                    <div className="text-[11px] text-[#6C7C9E]">
                      {ev.subAgent} · {ev.actor}
                    </div>
                  </td>
                  <td className="py-2.5 px-2">
                    <div className="font-mono text-[11px] text-[#F5C451]">
                      {ev.action}
                    </div>
                    <div className="text-[11px] text-[#94A3C4]">{ev.detail}</div>
                  </td>
                  <td
                    className={`py-2.5 px-2 font-mono text-[11px] font-semibold ${
                      ev.decision === 'ALLOW'
                        ? 'text-[#5CE0A8]'
                        : ev.decision === 'REQUIRE_APPROVAL'
                          ? 'text-[#F5C451]'
                          : 'text-[#FF8A7A]'
                    }`}
                  >
                    {ev.decision}
                  </td>
                  <td className="py-2.5 pl-2 text-right font-mono text-[11px] text-[#6C7C9E]">
                    {ev.hash}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Appendix A White Paper Compliance Notice */}
      <footer className="rounded-xl border border-[#1E2B4D] bg-[#050914] px-4 py-3 text-[11px] text-[#6C7C9E]">
        SIO™ (Super Intelligent Officer) is a private-sector AI business agent architecture originated by Ahmer Hilal Shah, Global Institute of People LLC (ORCID 0009-0008-6142-7151). Every outbound exchange carries D-2 non-binding AI representation notice; no government CSIO authority is implied, and human executives retain all binding commercial commitments.
      </footer>
    </div>
  );
}
