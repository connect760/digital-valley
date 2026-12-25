import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  PauseCircle,
  PlayCircle,
  Plus,
  Send,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  DISCLOSURE_LEVEL_INFO,
  OPPORTUNITY_CATEGORY_LABELS,
  scoreRetailSioMatch,
} from '../data/sioNetwork';
import {
  SioArchitectureAuditPanel,
  SioAutonomousLeadsPanel,
} from './SioArchitecturePanel';
import type {
  AutonomousLeadInvite,
  DisclosureLevel,
  GenomeField,
  NetworkInviteCode,
  OpportunityCategory,
  RetailClientSio,
  SioAuditEvent,
  SioBusinessSession,
} from '../types';

interface SioNetworkViewProps {
  sios: RetailClientSio[];
  activeSioId: string;
  onSelectActiveSio: (sioId: string) => void;
  onToggleSioPause: (sioId: string) => void;
  onAddGenomeField: (sioId: string, field: GenomeField) => void;
  onRemoveGenomeField: (sioId: string, fieldId: string) => void;
  sessions: SioBusinessSession[];
  onStartSioSession: (
    initiatorId: string,
    responderId: string,
    category: OpportunityCategory,
    score: number,
    relation: 'complementary' | 'competitor',
  ) => void;
  onApproveL3InSession: (sessionId: string) => void;
  onApproveSessionMeeting: (sessionId: string) => void;
  onHandoverToHumans: (sessionId: string) => void;
  onOpenGrowthPrompting: () => void;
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
  auditEvents: SioAuditEvent[];
  chainVerified: boolean | null;
  onVerifyAudit: () => void;
}

const LEVELS: DisclosureLevel[] = ['L0', 'L1', 'L2', 'L3', 'L4'];
const GENOME_SECTIONS: GenomeField['section'][] = [
  'organization',
  'offering',
  'capability',
  'intent',
  'commercial_terms',
  'constraints',
];

function levelColorClass(level: DisclosureLevel): string {
  switch (level) {
    case 'L0':
      return 'text-[#5C4D3A]';
    case 'L1':
      return 'text-[#17635E]';
    case 'L2':
      return 'text-[#17635E]';
    case 'L3':
      return 'text-[#765211]';
    case 'L4':
      return 'text-[#A8341C]';
  }
}

export function SioNetworkView({
  sios,
  activeSioId,
  onSelectActiveSio,
  onToggleSioPause,
  onAddGenomeField,
  onRemoveGenomeField,
  sessions,
  onStartSioSession,
  onApproveL3InSession,
  onApproveSessionMeeting,
  onHandoverToHumans,
  onOpenGrowthPrompting,
  leads,
  autoSweepEnabled,
  onToggleAutoSweep,
  onRunSweepNow,
  onLeadDecision,
  networkInvites,
  onCreateNetworkInvite,
  onWithdrawNetworkInvite,
  auditEvents,
  chainVerified,
  onVerifyAudit,
}: SioNetworkViewProps) {
  const [subTab, setSubTab] = useState<
    'leads' | 'matching' | 'sessions' | 'genome' | 'architecture'
  >('leads');
  const [matchCategory, setMatchCategory] = useState<OpportunityCategory>('technology_collaboration');
  const [extraTerms, setExtraTerms] = useState('');

  const [fieldKey, setFieldKey] = useState('');
  const [fieldSection, setFieldSection] = useState<GenomeField['section']>('intent');
  const [fieldLevel, setFieldLevel] = useState<DisclosureLevel>('L2');
  const [fieldBasis, setFieldBasis] = useState<GenomeField['basis']>('declared');
  const [fieldValue, setFieldValue] = useState('');

  const activeSio = sios.find((s) => s.id === activeSioId) || sios[0];

  const matches = useMemo(() => {
    if (!activeSio) return [];
    const extras = extraTerms
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    return sios
      .filter((c) => c.id !== activeSio.id)
      .map((cand) => scoreRetailSioMatch(activeSio, cand, matchCategory, extras))
      .sort((a, b) => b.totalScore - a.totalScore);
  }, [sios, activeSio, matchCategory, extraTerms]);

  const mySessions = useMemo(() => {
    if (!activeSio) return [];
    return sessions.filter(
      (s) => s.initiatorClientId === activeSio.id || s.responderClientId === activeSio.id,
    );
  }, [sessions, activeSio]);

  if (!activeSio) return null;

  const handleGenomeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanKey = fieldKey
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_]+/g, '_');
    if (!cleanKey) return;

    onAddGenomeField(activeSio.id, {
      id: `gf-${Date.now()}`,
      key: cleanKey,
      section: fieldSection,
      value:
        fieldLevel === 'L4'
          ? 'Human-to-human only (value never stored in SIO)'
          : fieldValue.trim(),
      level: fieldLevel,
      basis: fieldLevel === 'L0' || fieldLevel === 'L4' ? 'declared' : fieldBasis,
      version: 1,
    });

    setFieldKey('');
    setFieldValue('');
  };

  return (
    <div className="space-y-6">
      {/* Header & Client SIO Switcher */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#765211]">
            GIP SIO™ Network · Global Institute of People LLC
          </div>
          <h1 className="mt-1 font-editorial text-2xl font-bold tracking-wide text-[#352B20]">
            Flagship, Wealth &amp; Exchange SIO Network
          </h1>
          <p className="mt-1 max-w-2xl text-xs text-[#5C4D3A]">
            Every Digital Commerce Square parcel, private bank, and exchange house tenant receives a verified Super Intelligent Officer (SIO) inside the SIP network to qualify partners, protect L0/L4 data, and leave binding decisions strictly with the CEO.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div>
            <label htmlFor="active-sio-select" className="block font-mono text-[10px] uppercase tracking-[0.08em] text-[#7A6A54]">
              Viewing Assigned SIO
            </label>
            <select
              id="active-sio-select"
              value={activeSio.id}
              onChange={(e) => onSelectActiveSio(e.target.value)}
              className="mt-1 rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] px-3 py-2 text-xs text-[#352B20] focus:border-[#C19644] focus:outline-none"
            >
              {sios.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.companyName} · {s.sioCode}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Assigned SIO Command Banner */}
      <section className="rounded-xl border border-[#C19644]/35 bg-[#FCFAF4] p-5">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="font-mono text-xs font-semibold text-[#765211]">
                {activeSio.sioCode}
              </span>
              <span className="text-sm font-semibold text-[#352B20]">
                {activeSio.companyName} SIO
              </span>
              <span className="text-xs text-[#7A6A54]">
                Seat {activeSio.seatCode} · {activeSio.retailUnitCode} ({activeSio.retailSqFt.toLocaleString('en-US')} sq. ft.)
              </span>
              <span
                className={`inline-flex items-center gap-1 text-xs font-medium ${
                  activeSio.status === 'active' ? 'text-[#17635E]' : 'text-[#765211]'
                }`}
              >
                {activeSio.status === 'active' ? (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ) : (
                  <PauseCircle className="h-3.5 w-3.5" />
                )}
                <span>{activeSio.status === 'active' ? 'SIO Active' : 'SIO Paused'}</span>
              </span>
            </div>

            <p className="text-xs text-[#5C4D3A]">
              CEO: <strong className="text-[#352B20]">{activeSio.ceoName}</strong> · Mandate v{activeSio.mandate.version} · Info budget cap:{' '}
              <span className="font-mono text-[#352B20]">{activeSio.mandate.infoBudgetLimit} facts/company</span> · Max approaches:{' '}
              <span className="font-mono text-[#352B20]">{activeSio.mandate.maxApproaches}/opp</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onToggleSioPause(activeSio.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                activeSio.status === 'active'
                  ? 'border-[#C19644]/40 bg-[#FFFEFA] text-[#765211] hover:bg-[#F5C451]/10'
                  : 'border-[#A17127]/40 bg-[#FFFEFA] text-[#17635E] hover:bg-[#BFE3D6]/10'
              }`}
            >
              {activeSio.status === 'active' ? (
                <>
                  <PauseCircle className="h-3.5 w-3.5" />
                  <span>Pause My SIO</span>
                </>
              ) : (
                <>
                  <PlayCircle className="h-3.5 w-3.5" />
                  <span>Resume My SIO</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenGrowthPrompting}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#F5C451] px-3.5 py-2 text-xs font-semibold text-[#352B20] hover:bg-[#FFD875]"
            >
              <span>SIO Growth &amp; FX Prompting</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-[#DDCDAA] pb-3">
        {[
          {
            id: 'leads',
            label: `Autonomous Leads & Invites (${leads.filter((l) => l.shopSioId === activeSio.id).length})`,
          },
          { id: 'matching', label: `7-Factor Business Matching (${matches.length})` },
          { id: 'sessions', label: `Verified SIO Sessions (${mySessions.length})` },
          { id: 'genome', label: `Corporate Genome L0–L4 (${activeSio.genome.length})` },
          { id: 'architecture', label: `7-Layer Architecture & Audit (${auditEvents.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubTab(tab.id as typeof subTab)}
            className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
              subTab === tab.id
                ? 'border border-[#C19644]/40 bg-[#FAF5EA] text-[#765211]'
                : 'text-[#5C4D3A] hover:bg-[#FCFAF4] hover:text-[#352B20]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 0: Autonomous Background Leads & Network Invites */}
      {subTab === 'leads' && (
        <SioAutonomousLeadsPanel
          activeSio={activeSio}
          leads={leads}
          autoSweepEnabled={autoSweepEnabled}
          onToggleAutoSweep={onToggleAutoSweep}
          onRunSweepNow={onRunSweepNow}
          onLeadDecision={(leadId, decision) => {
            onLeadDecision(leadId, decision);
            if (decision === 'Meeting Booked') {
              setSubTab('sessions');
            }
          }}
          networkInvites={networkInvites}
          onCreateNetworkInvite={onCreateNetworkInvite}
          onWithdrawNetworkInvite={onWithdrawNetworkInvite}
        />
      )}

      {/* TAB 1: 7-Factor Weighted Matching */}
      {subTab === 'matching' && (
        <div className="space-y-5">
          <div className="rounded-xl border border-[#DDCDAA] bg-[#FCFAF4] p-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
              <div className="md:col-span-5">
                <label className="block text-xs font-medium text-[#5C4D3A]">
                  Business Objective Category (Mandate-Bound)
                </label>
                <select
                  value={matchCategory}
                  onChange={(e) => setMatchCategory(e.target.value as OpportunityCategory)}
                  className="mt-1.5 w-full rounded-lg border border-[#DDCDAA] bg-[#FFFEFA] px-3 py-2 text-xs text-[#352B20] focus:border-[#C19644] focus:outline-none"
                >
                  {Object.entries(OPPORTUNITY_CATEGORY_LABELS).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-7">
                <label className="block text-xs font-medium text-[#5C4D3A]">
                  Additional Needed Capabilities (comma-separated)
                </label>
                <input
                  type="text"
                  value={extraTerms}
                  onChange={(e) => setExtraTerms(e.target.value)}
                  placeholder="e.g. sovereign clienteling, multi-currency FX custody, B2B institutional salon, AR styling"
                  className="mt-1.5 w-full rounded-lg border border-[#DDCDAA] bg-[#FFFEFA] px-3 py-2 text-xs text-[#352B20] placeholder:text-[#7A6A54] focus:border-[#C19644] focus:outline-none"
                />
              </div>
            </div>
            <p className="mt-3 text-[11px] text-[#7A6A54]">
              Method <span className="font-mono text-[#5C4D3A]">transparent-weighted-v1</span>: Capability 25% · Intent 20% · Industry 15% · Geography 10% · Capacity 10% · Commercial 10% · Evidence 10%. Fees or tier never influence ranking.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            {matches.map((m) => {
              const existingSession = mySessions.find(
                (s) =>
                  (s.initiatorClientId === activeSio.id && s.responderClientId === m.candidateId) ||
                  (s.responderClientId === activeSio.id && s.initiatorClientId === m.candidateId),
              );

              return (
                <article
                  key={m.candidateId}
                  className="flex flex-col justify-between rounded-xl border border-[#DDCDAA] bg-[#FCFAF4] p-5"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3 border-b border-[#DDCDAA] pb-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-[#765211]">
                            {m.candidateSioCode}
                          </span>
                          <span className="text-xs text-[#7A6A54]">
                            {m.stateCode} · {m.retailUnitCode}
                          </span>
                        </div>
                        <h3 className="mt-1 font-display text-base font-semibold text-[#352B20]">
                          {m.companyName}
                        </h3>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="font-mono text-2xl font-semibold tabular-nums text-[#352B20]">
                          {m.totalScore.toFixed(1)}
                        </div>
                        <div className="font-mono text-[10px] text-[#7A6A54]">of 100</div>
                      </div>
                    </div>

                    {m.relation === 'competitor' && (
                      <div className="mt-3 flex items-center gap-2 rounded-lg border border-[#FF8A7A]/35 bg-[#FF8A7A]/10 px-3 py-2 text-xs text-[#A8341C]">
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                        <span>
                          Likely competitor: pricing, capacity, customer &amp; territory exchange blocked automatically.
                        </span>
                      </div>
                    )}

                    <div className="mt-4 space-y-2.5">
                      {Object.entries(m.factors).map(([key, factor]) => (
                        <div key={key} className="grid grid-cols-12 items-center gap-2 text-xs">
                          <div className="col-span-4 capitalize text-[#352B20]">
                            {key}{' '}
                            <span className="font-mono text-[10px] text-[#7A6A54]">
                              {Math.round(factor.weight * 100)}%
                            </span>
                          </div>
                          <div className="col-span-6">
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#FFFEFA]">
                              <div
                                className="h-full bg-[#F5C451]"
                                style={{ width: `${Math.round(factor.score * 100)}%` }}
                              />
                            </div>
                            <div className="mt-0.5 truncate text-[10px] text-[#7A6A54]" title={factor.explanation}>
                              {factor.explanation}
                            </div>
                          </div>
                          <div className="col-span-2 text-right font-mono tabular-nums text-[#352B20]">
                            {Math.round(factor.score * 100)}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#DDCDAA] pt-4">
                    <span
                      className={`text-xs font-medium ${
                        m.recommendMeeting ? 'text-[#17635E]' : 'text-[#5C4D3A]'
                      }`}
                    >
                      {m.recommendMeeting
                        ? 'Meets 60+ executive meeting threshold'
                        : m.relation === 'competitor'
                          ? 'Competitor safeguard active'
                          : 'Below 60 meeting threshold'}
                    </span>

                    {existingSession ? (
                      <button
                        type="button"
                        onClick={() => setSubTab('sessions')}
                        className="rounded-lg border border-[#DDCDAA] bg-[#FFFEFA] px-3 py-1.5 text-xs font-medium text-[#765211] hover:border-[#C19644]/60"
                      >
                        View Active Session
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={activeSio.status !== 'active'}
                        onClick={() => {
                          onStartSioSession(
                            activeSio.id,
                            m.candidateId,
                            matchCategory,
                            m.totalScore,
                            m.relation,
                          );
                          setSubTab('sessions');
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold ${
                          activeSio.status === 'active'
                            ? 'bg-[#F5C451] text-[#352B20] hover:bg-[#FFD875]'
                            : 'cursor-not-allowed bg-[#FAF5EA] text-[#7A6A54]'
                        }`}
                      >
                        <Send className="h-3.5 w-3.5" />
                        <span>Start Verified SIO Session</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: Verified SIO Sessions & CEO Gates */}
      {subTab === 'sessions' && (
        <div className="space-y-4">
          {mySessions.length === 0 ? (
            <div className="rounded-xl border border-[#DDCDAA] bg-[#FCFAF4] px-6 py-12 text-center">
              <p className="font-editorial text-base font-semibold text-[#352B20]">
                No SIO sessions started yet for {activeSio.companyName}
              </p>
              <p className="mt-1 text-xs text-[#5C4D3A]">
                Score partners under Business Matching and initiate a verified, non-binding SIO exchange.
              </p>
            </div>
          ) : (
            mySessions.map((sess) => {
              const otherId =
                sess.initiatorClientId === activeSio.id
                  ? sess.responderClientId
                  : sess.initiatorClientId;
              const other = sios.find((x) => x.id === otherId);

              return (
                <section
                  key={sess.id}
                  className="rounded-xl border border-[#DDCDAA] bg-[#FCFAF4] p-5 space-y-4"
                >
                  <div className="flex flex-col justify-between gap-3 border-b border-[#DDCDAA] pb-3.5 sm:flex-row sm:items-center">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-[#765211]">
                          {other?.sioCode || otherId}
                        </span>
                        <span className="font-display text-base font-semibold text-[#352B20]">
                          {other?.companyName || 'Member SIO'}
                        </span>
                        <span className="text-xs text-[#7A6A54]">
                          Score: <strong className="font-mono text-[#352B20]">{sess.score}/100</strong>
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[#5C4D3A]">
                        {OPPORTUNITY_CATEGORY_LABELS[sess.category]} · Info Budget Used:{' '}
                        <span className="font-mono text-[#352B20]">
                          {sess.infoBudgetUsed.length} / {activeSio.mandate.infoBudgetLimit}
                        </span>{' '}
                        · State: <span className="font-mono text-[#17635E]">{sess.state.replace(/_/g, ' ')}</span>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {sess.pendingL3Key && !sess.pendingL3Approved && (
                        <button
                          type="button"
                          onClick={() => onApproveL3InSession(sess.id)}
                          className="rounded-lg border border-[#C19644]/50 bg-[#FFFEFA] px-3 py-1.5 text-xs font-medium text-[#765211] hover:bg-[#F5C451]/10"
                        >
                          Approve L3 ({sess.pendingL3Key})
                        </button>
                      )}
                      {sess.state === 'briefed' && (
                        <button
                          type="button"
                          onClick={() => onApproveSessionMeeting(sess.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#BFE3D6] px-3.5 py-2 text-xs font-semibold text-[#352B20] hover:bg-[#BFE3D6]"
                        >
                          <Check className="h-3.5 w-3.5" />
                          <span>CEO Approve Meeting</span>
                        </button>
                      )}
                      {sess.state === 'ceo_approved' && (
                        <button
                          type="button"
                          onClick={() => onHandoverToHumans(sess.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#F5C451] px-3.5 py-2 text-xs font-semibold text-[#352B20] hover:bg-[#FFD875]"
                        >
                          <ShieldCheck className="h-3.5 w-3.5" />
                          <span>Hand Over to Human Executives</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Signed Message Transcript */}
                  <div className="space-y-2.5">
                    {sess.messages.map((msg) => (
                      <div
                        key={msg.id}
                        className="rounded-lg border border-[#DDCDAA] bg-[#FFFEFA] p-3.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-[#352B20]">{msg.fromName}</span>
                            <span className="font-mono text-[#765211]">{msg.fromSioCode}</span>
                            <span className={`font-mono ${levelColorClass(msg.maxLevel)}`}>
                              Max {msg.maxLevel}
                            </span>
                          </div>
                          <span className="font-mono text-[#7A6A54]">{msg.sentAt}</span>
                        </div>
                        <p className="mt-2 text-xs leading-relaxed text-[#352B20]">
                          {msg.narrative}
                        </p>
                        <div className="mt-2 text-[10px] text-[#7A6A54]">
                          D-2 Non-binding AI representation · Disclosed:{' '}
                          {msg.disclosedKeys.length ? msg.disclosedKeys.join(', ') : 'none'}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              );
            })
          )}
        </div>
      )}

      {/* TAB 3: Corporate Genome L0-L4 */}
      {subTab === 'genome' && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <section className="rounded-xl border border-[#DDCDAA] bg-[#FCFAF4] p-5 xl:col-span-5 space-y-4">
            <h2 className="border-b border-[#DDCDAA] pb-3 font-editorial text-sm font-semibold text-[#352B20]">
              Add Corporate Genome Fact
            </h2>
            <form onSubmit={handleGenomeSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-[#5C4D3A]">Section</label>
                <select
                  value={fieldSection}
                  onChange={(e) => setFieldSection(e.target.value as GenomeField['section'])}
                  className="mt-1 w-full rounded-lg border border-[#DDCDAA] bg-[#FFFEFA] px-3 py-2 text-xs text-[#352B20] focus:border-[#C19644] focus:outline-none"
                >
                  {GENOME_SECTIONS.map((sec) => (
                    <option key={sec} value={sec}>
                      {sec.replace(/_/g, ' ')}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5C4D3A]">Field Key</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. luxury_flagship_collection_schedule"
                  value={fieldKey}
                  onChange={(e) => setFieldKey(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#DDCDAA] bg-[#FFFEFA] px-3 py-2 font-mono text-xs text-[#352B20] focus:border-[#C19644] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#5C4D3A]">Disclosure Level</label>
                  <select
                    value={fieldLevel}
                    onChange={(e) => setFieldLevel(e.target.value as DisclosureLevel)}
                    className="mt-1 w-full rounded-lg border border-[#DDCDAA] bg-[#FFFEFA] px-3 py-2 font-mono text-xs text-[#352B20] focus:border-[#C19644] focus:outline-none"
                  >
                    {LEVELS.map((l) => (
                      <option key={l} value={l}>
                        {DISCLOSURE_LEVEL_INFO[l].title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5C4D3A]">Evidence Basis</label>
                  <select
                    value={fieldBasis}
                    onChange={(e) => setFieldBasis(e.target.value as GenomeField['basis'])}
                    className="mt-1 w-full rounded-lg border border-[#DDCDAA] bg-[#FFFEFA] px-3 py-2 text-xs text-[#352B20] focus:border-[#C19644] focus:outline-none"
                  >
                    <option value="declared">Declared</option>
                    <option value="document">Document on file</option>
                    <option value="third_party">Third-party attested</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5C4D3A]">
                  {fieldLevel === 'L4' ? 'Confidential Descriptor (value never stored)' : 'Fact Value'}
                </label>
                <textarea
                  rows={2}
                  required={fieldLevel !== 'L4'}
                  disabled={fieldLevel === 'L4'}
                  placeholder={
                    fieldLevel === 'L4'
                      ? 'L4 confidential terms remain human-to-human only'
                      : 'Enter factual details for your SIO...'
                  }
                  value={fieldValue}
                  onChange={(e) => setFieldValue(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#DDCDAA] bg-[#FFFEFA] px-3 py-2 text-xs text-[#352B20] focus:border-[#C19644] focus:outline-none disabled:opacity-50"
                />
              </div>
              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#F5C451] px-4 py-2 text-xs font-semibold text-[#352B20] hover:bg-[#FFD875]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Save Genome Fact</span>
              </button>
            </form>
          </section>

          <section className="rounded-xl border border-[#DDCDAA] bg-[#FCFAF4] p-5 xl:col-span-7 space-y-4">
            <h2 className="border-b border-[#DDCDAA] pb-3 font-editorial text-sm font-semibold text-[#352B20]">
              L0–L4 Disclosure Ladder &amp; Stored Facts
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#DDCDAA] font-mono text-[10px] uppercase tracking-[0.08em] text-[#7A6A54]">
                    <th className="py-2 pr-3">Level</th>
                    <th className="py-2 px-2">Key</th>
                    <th className="py-2 px-2">Value</th>
                    <th className="py-2 px-2">Basis</th>
                    <th className="py-2 pl-2 text-right">Remove</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DDCDAA]">
                  {activeSio.genome.map((f) => (
                    <tr key={f.id}>
                      <td className={`py-2.5 pr-3 font-mono font-semibold ${levelColorClass(f.level)}`}>
                        {f.level}
                      </td>
                      <td className="py-2.5 px-2 font-mono text-[#352B20]">{f.key}</td>
                      <td className="py-2.5 px-2 text-[#5C4D3A]">{f.value}</td>
                      <td className="py-2.5 px-2 text-[#7A6A54]">{f.basis}</td>
                      <td className="py-2.5 pl-2 text-right">
                        <button
                          type="button"
                          onClick={() => onRemoveGenomeField(activeSio.id, f.id)}
                          className="rounded p-1 text-[#7A6A54] hover:text-[#A8341C]"
                          aria-label={`Remove ${f.key}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TAB 4: 7-Layer SIO Architecture & Hash-Chained Audit Log */}
      {subTab === 'architecture' && (
        <SioArchitectureAuditPanel
          auditEvents={auditEvents}
          chainVerified={chainVerified}
          onVerifyAudit={onVerifyAudit}
        />
      )}
    </div>
  );
}
