import { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  Check,
  FileCheck2,
  Landmark,
  PanelRightOpen,
  ShieldAlert,
  X,
} from 'lucide-react';
import type {
  ApplicationD2Stage,
  ApplicationStatus,
  RentalApplication,
  VerificationEvidenceStatus,
} from '../types';
import { formatCurrency, formatSqFt } from '../utils/format';
import { ApplicationStatusLabel } from './StatusLabel';

interface ApplicationsViewProps {
  applications: RentalApplication[];
  initialSelectedId?: string | null;
  onClearSelectedId?: () => void;
  onApproveApplication: (applicationId: string) => void;
  onHoldApplication: (applicationId: string) => void;
  onDeclineApplication: (applicationId: string) => void;
  onUpdateEvidenceStatus?: (applicationId: string, nextStatus: VerificationEvidenceStatus) => void;
}

const D2_STAGES: ApplicationD2Stage[] = [
  'Pending D-2',
  'Evidence Needed',
  'Hold Placed',
  'Ready',
];

const FILTER_TABS: ('All' | ApplicationStatus | ApplicationD2Stage)[] = [
  'All',
  'Pending D-2',
  'Evidence Needed',
  'Hold Placed',
  'Ready',
  'Approved',
  'Declined',
];

function inferStage(app: RentalApplication): ApplicationD2Stage {
  if (app.d2Stage) return app.d2Stage;
  if (app.status === 'Hold Placed') return 'Hold Placed';
  if (app.status === 'Approved') return 'Ready';
  return 'Pending D-2';
}

export function ApplicationsView({
  applications,
  initialSelectedId,
  onClearSelectedId,
  onApproveApplication,
  onHoldApplication,
  onDeclineApplication,
  onUpdateEvidenceStatus,
}: ApplicationsViewProps) {
  const [statusFilter, setStatusFilter] = useState<
    'All' | ApplicationStatus | ApplicationD2Stage
  >('All');
  const [drawerAppId, setDrawerAppId] = useState<string | null>(initialSelectedId || null);

  useEffect(() => {
    if (initialSelectedId) {
      setDrawerAppId(initialSelectedId);
      onClearSelectedId?.();
    }
  }, [initialSelectedId, onClearSelectedId]);

  useEffect(() => {
    if (!drawerAppId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerAppId(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawerAppId]);

  const filtered = useMemo(() => {
    if (statusFilter === 'All') return applications;
    return applications.filter((a) => {
      const stage = inferStage(a);
      return a.status === statusFilter || stage === statusFilter;
    });
  }, [applications, statusFilter]);

  const activeRequestedSqFt = filtered
    .filter((a) => a.status !== 'Declined')
    .reduce((s, a) => s + a.requestedSqFt, 0);

  const drawerApp = applications.find((a) => a.id === drawerAppId) || null;

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#765211]">
            SIO Human-Approval Gate · Digital Commerce Square Leases
          </div>
          <h1 className="mt-1 font-editorial text-3xl font-semibold text-[#352B20]">
            Applications &amp; Lease Review
          </h1>
          <p className="mt-1 text-xs text-[#5C4D3A]">
            Approve flagship, private banking, or district leases, place holds, or inspect D-2 compliance evidence.
          </p>
        </div>

        <div className="text-right text-xs">
          <div className="font-mono text-lg font-semibold tabular-nums whitespace-nowrap text-[#352B20]">
            {formatSqFt(activeRequestedSqFt)}
          </div>
          <div className="text-[11px] text-[#5C4D3A]">In active review or leased</div>
        </div>
      </div>

      {/* Compact D-2 Status Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {D2_STAGES.map((stage) => {
          const count = applications.filter((a) => inferStage(a) === stage && a.status !== 'Declined').length;
          const isSelected = statusFilter === stage;
          const color =
            stage === 'Ready'
              ? 'text-[#17635E]'
              : stage === 'Hold Placed'
                ? 'text-[#17635E]'
                : stage === 'Evidence Needed'
                  ? 'text-[#A8341C]'
                  : 'text-[#765211]';
          return (
            <button
              key={stage}
              type="button"
              onClick={() => setStatusFilter(isSelected ? 'All' : stage)}
              className={`rounded-xl border p-3.5 text-left transition-colors ${
                isSelected
                  ? 'border-[#C19644] bg-[#F3E9D3]'
                  : 'border-[#DDCDAA] bg-[#FAF5EA] hover:border-[#DDCDAA]'
              }`}
            >
              <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#5C4D3A]">
                {stage}
              </div>
              <div className={`mt-1 font-mono text-2xl font-semibold tabular-nums ${color}`}>
                {count}
              </div>
            </button>
          );
        })}
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] px-4 py-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {FILTER_TABS.map((tab) => {
            const count =
              tab === 'All'
                ? applications.length
                : applications.filter((a) => a.status === tab || inferStage(a) === tab).length;
            const isActive = statusFilter === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  isActive
                    ? 'border border-[#C19644]/50 bg-[#F3E9D3] text-[#765211]'
                    : 'text-[#5C4D3A] hover:bg-[#FAF5EA] hover:text-[#352B20]'
                }`}
              >
                <span>{tab}</span>
                <span className="font-mono text-[10px] tabular-nums text-[#5C4D3A]">
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5 text-[11px] text-[#5C4D3A]">
          <ShieldAlert className="h-3.5 w-3.5 text-[#765211]" />
          <span>Every approval requires explicit human sign-off</span>
        </div>
      </div>

      {/* Applications List */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] px-6 py-14 text-center">
          <p className="font-editorial text-xl font-semibold text-[#352B20]">
            No lease applications in &ldquo;{statusFilter}&rdquo;
          </p>
          <p className="mt-1 text-xs text-[#5C4D3A]">
            Switch status filters or submit a new inquiry from the Marketplace.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((app) => {
            const canAct = app.status === 'Pending Review' || app.status === 'Hold Placed';
            const stage = inferStage(app);
            return (
              <article
                key={app.id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-5 transition-colors hover:border-[#DDCDAA] lg:flex-row lg:items-center"
              >
                <div className="min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="font-mono text-xs font-semibold text-[#765211]">
                      {app.unitCode}
                    </span>
                    <span className="text-sm font-semibold text-[#352B20]">{app.applicantBrand}</span>
                    <span className="text-xs text-[#5C4D3A]">
                      {app.applicantName} · {app.applicantDistrict}
                    </span>
                    <ApplicationStatusLabel status={app.status} />
                    <span className="font-mono text-[10px] text-[#17635E]">{stage}</span>
                  </div>

                  <div className="text-xs text-[#352B20]">
                    {app.unitTitle} — <span className="text-[#5C4D3A]">{app.proposedUse}</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#5C4D3A]">
                    <span>
                      Requested:{' '}
                      <strong className="font-mono tabular-nums text-[#352B20]">
                        {formatSqFt(app.requestedSqFt)}
                      </strong>
                    </span>
                    <span>
                      Term:{' '}
                      <strong className="font-mono tabular-nums text-[#352B20]">
                        {app.termMonths} mo
                      </strong>
                    </span>
                    <span>
                      Monthly:{' '}
                      <strong className="font-mono tabular-nums text-[#765211]">
                        {formatCurrency(app.monthlyCommitment)}/mo
                      </strong>
                    </span>
                    <span>Submitted: {app.submittedAt}</span>
                  </div>

                  <p className="text-[11px] text-[#5C4D3A]">{app.sioCheckSummary}</p>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setDrawerAppId(app.id)}
                    className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] px-3 py-2 text-xs font-medium text-[#352B20] hover:border-[#C19644]/60"
                  >
                    <PanelRightOpen className="h-3.5 w-3.5 text-[#765211]" />
                    <span>Inspect</span>
                  </button>
                  {canAct && app.status === 'Pending Review' && (
                    <button
                      type="button"
                      onClick={() => onHoldApplication(app.id)}
                      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#A17127]/45 bg-[#FCFAF4] px-3 py-2 text-xs font-medium text-[#17635E] hover:bg-[#F1D18A]/10"
                    >
                      <Bookmark className="h-3.5 w-3.5" />
                      <span>Hold</span>
                    </button>
                  )}
                  {canAct && (
                    <button
                      type="button"
                      onClick={() => onApproveApplication(app.id)}
                      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#BFE3D6] px-3.5 py-2 text-xs font-semibold text-[#352B20] hover:bg-[#BFE3D6]"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>Approve</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Slide-Over Lease Review Drawer */}
      {drawerApp && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#FFFEFA]/95"
          onClick={() => setDrawerAppId(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Lease Application Review Drawer"
        >
          <aside
            className="flex h-full w-full max-w-lg flex-col border-l border-[#C19644]/35 bg-[#FAF5EA] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#DDCDAA] px-6 py-5">
              <div>
                <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#765211]">
                  D-2 Review Dossier · {drawerApp.unitCode}
                </div>
                <h2 className="mt-1 font-editorial text-2xl font-semibold text-[#352B20]">
                  {drawerApp.applicantBrand}
                </h2>
                <p className="mt-0.5 text-xs text-[#5C4D3A]">
                  {drawerApp.applicantName} · {drawerApp.applicantDistrict}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerAppId(null)}
                className="rounded-lg p-1.5 text-[#5C4D3A] hover:bg-[#FAF5EA] hover:text-[#352B20]"
                aria-label="Close review drawer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] p-3">
                  <div className="font-mono text-[10px] uppercase text-[#5C4D3A]">Requested</div>
                  <div className="mt-1 font-mono text-base font-semibold tabular-nums text-[#352B20]">
                    {formatSqFt(drawerApp.requestedSqFt)}
                  </div>
                </div>
                <div className="rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] p-3">
                  <div className="font-mono text-[10px] uppercase text-[#5C4D3A]">Monthly Ask</div>
                  <div className="mt-1 font-mono text-base font-semibold tabular-nums text-[#765211]">
                    {formatCurrency(drawerApp.monthlyCommitment)}
                  </div>
                </div>
              </div>

              <div className="space-y-2 rounded-xl border border-[#DDCDAA] bg-[#FCFAF4] p-4">
                <div className="flex items-center gap-2 font-semibold text-[#352B20]">
                  <Landmark className="h-4 w-4 text-[#765211]" />
                  <span>Dual-Ledger Routing Summary</span>
                </div>
                <p className="text-[11px] text-[#5C4D3A]">
                  {drawerApp.operatorFeeSummary ||
                    'Operator Ledger: Monthly infrastructure lease fee billed separately.'}
                </p>
                <p className="text-[11px] text-[#17635E]">
                  {drawerApp.merchantPayoutRail ||
                    'Participant Ledger: Gross retail & advisory proceeds routed directly to tenant entity.'}
                </p>
              </div>

              <div className="space-y-3 rounded-xl border border-[#DDCDAA] bg-[#FCFAF4] p-4">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 font-semibold text-[#352B20]">
                    <FileCheck2 className="h-4 w-4 text-[#17635E]" />
                    <span>Evidence Verification</span>
                  </span>
                  <span className="font-mono text-[10px] text-[#17635E]">
                    {drawerApp.evidenceStatus || 'Evidence Submitted'}
                  </span>
                </div>
                <p className="text-[11px] text-[#5C4D3A]">{drawerApp.sioCheckSummary}</p>
                {onUpdateEvidenceStatus && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {(['Evidence Needed', 'Evidence Submitted', 'Verified'] as VerificationEvidenceStatus[]).map(
                      (st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => onUpdateEvidenceStatus(drawerApp.id, st)}
                          className={`rounded border px-2.5 py-1 font-mono text-[10px] transition-colors ${
                            (drawerApp.evidenceStatus || 'Evidence Submitted') === st
                              ? 'border-[#A17127] bg-[#FCFAF4] text-[#17635E]'
                              : 'border-[#DDCDAA] text-[#5C4D3A] hover:text-[#352B20]'
                          }`}
                        >
                          {st}
                        </button>
                      ),
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="border-t border-[#DDCDAA] bg-[#FCFAF4] px-6 py-4">
              {drawerApp.status === 'Pending Review' || drawerApp.status === 'Hold Placed' ? (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onDeclineApplication(drawerApp.id);
                      setDrawerAppId(null);
                    }}
                    className="rounded-lg border border-[#DDCDAA] px-3.5 py-2 text-xs font-medium text-[#A8341C] hover:border-[#FF8A7A]/60"
                  >
                    Decline
                  </button>
                  <div className="flex items-center gap-2">
                    {drawerApp.status === 'Pending Review' && (
                      <button
                        type="button"
                        onClick={() => onHoldApplication(drawerApp.id)}
                        className="rounded-lg border border-[#A17127]/45 px-3.5 py-2 text-xs font-medium text-[#17635E] hover:bg-[#F1D18A]/10"
                      >
                        Place Hold
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        onApproveApplication(drawerApp.id);
                        setDrawerAppId(null);
                      }}
                      className="rounded-lg bg-[#BFE3D6] px-4 py-2 text-xs font-semibold text-[#352B20] hover:bg-[#BFE3D6]"
                    >
                      Approve Lease
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between text-xs text-[#5C4D3A]">
                  <span>Decision recorded: {drawerApp.status}</span>
                  <button
                    type="button"
                    onClick={() => setDrawerAppId(null)}
                    className="text-[#765211] hover:underline"
                  >
                    Close
                  </button>
                </div>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
