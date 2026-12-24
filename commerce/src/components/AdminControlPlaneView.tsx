import { useState } from 'react';
import {
  Bookmark,
  Check,
  Download,
  FileCheck2,
  Landmark,
  Lock,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type {
  AuthSession,
  RentalApplication,
  RetailSpaceUnit,
  SioAuditEvent,
  VerificationEvidenceStatus,
} from '../types';
import { formatSqFt } from '../utils/format';
import { NonAdditiveTooltip } from './ArchitecturalVisuals';

interface AdminControlPlaneViewProps {
  session: AuthSession | null;
  spaces: RetailSpaceUnit[];
  applications: RentalApplication[];
  auditEvents: SioAuditEvent[];
  chainVerified: boolean | null;
  onVerifyAudit: () => void;
  onHoldApplication: (applicationId: string) => void;
  onApproveApplication: (applicationId: string) => void;
  onUpdateEvidenceStatus: (applicationId: string, nextStatus: VerificationEvidenceStatus) => void;
  onResetDemo?: () => void;
  onOpenAuth: () => void;
}

export function AdminControlPlaneView({
  session,
  spaces,
  applications,
  auditEvents,
  chainVerified,
  onVerifyAudit,
  onHoldApplication,
  onApproveApplication,
  onUpdateEvidenceStatus,
  onResetDemo,
  onOpenAuth,
}: AdminControlPlaneViewProps) {
  const [ledgerTab, setLedgerTab] = useState<'operator' | 'merchant'>('operator');

  const isAuthorized =
    session?.role === 'super_admin' || session?.role === 'd2_reviewer';

  if (!isAuthorized) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-[#D9B471]/40 bg-[#0B1B3A] p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#D9B471]/45 bg-[#060F22] text-[#D9B471]">
          <Lock className="h-5 w-5" />
        </div>
        <h1 className="mt-4 font-editorial text-3xl font-semibold text-white">
          Admin Control Plane · Role-Gated
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-[#A7B9DC]">
          This workspace requires <strong className="text-white">D-2 Reviewer</strong> or{' '}
          <strong className="text-white">Super Admin</strong> privileges to manage the 1,000-seat
          cap, place holds, and approve compliance evidence.
        </p>
        <button
          type="button"
          onClick={onOpenAuth}
          className="mt-6 rounded-lg bg-[#D9B471] px-5 py-2.5 text-xs font-semibold text-[#050C1B] hover:bg-[#F0D6A0]"
        >
          Switch Role / Sign In
        </button>
      </div>
    );
  }

  const totalSqFt = spaces.reduce((s, u) => s + u.sqFt, 0);
  const westSqFt = spaces
    .filter((u) => u.corridorSide === 'West')
    .reduce((s, u) => s + u.sqFt, 0);
  const eastSqFt = spaces
    .filter((u) => u.corridorSide === 'East')
    .reduce((s, u) => s + u.sqFt, 0);
  const seatsAllocated = spaces.reduce((s, u) => s + (u.brandTarget || 1), 0);
  const heldCount = applications.filter((a) => a.status === 'Hold Placed').length;
  const pendingCount = applications.filter((a) => a.status === 'Pending Review').length;

  return (
    <div className="space-y-6">
      <section className="flex flex-col justify-between gap-4 border-b border-[#1D3566] pb-5 md:flex-row md:items-end">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#D9B471]">
            Admin Control Plane · {session.role === 'super_admin' ? 'Super Admin' : 'D-2 Reviewer'}
          </div>
          <h1 className="mt-1 font-editorial text-3xl font-semibold text-white">
            Inventory, Seat Cap &amp; Compliance Queue
          </h1>
          <p className="mt-1 text-xs text-[#A7B9DC]">
            Enforce the single 10,000,000 sq. ft. baseline, 1,000-seat registry cap, and evidence-reviewed onboarding.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onResetDemo && (
            <button
              type="button"
              onClick={onResetDemo}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#1D3566] bg-[#0B1B3A] px-3.5 py-2 text-xs font-medium text-[#A7B9DC] hover:border-[#D9B471]/60 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Demo</span>
            </button>
          )}
          <button
            type="button"
            onClick={onVerifyAudit}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#00B7B3]/50 bg-[#0B1B3A] px-4 py-2 text-xs font-medium text-[#3EECE7] hover:bg-[#00B7B3]/10"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>
              {chainVerified === true
                ? 'Hash Chain Verified'
                : chainVerified === false
                  ? 'Chain Mismatch'
                  : 'Verify Hash Chain'}
            </span>
          </button>
        </div>
      </section>

      {/* Non-Additive Inventory & 1,000-Seat Cap Allocator */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-[#1D3566] bg-[#0B1B3A] p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#D9B471]">
              1,000-Seat Cap
            </span>
            <span className="font-mono text-[10px] text-[#5CE0A8]">
              {Math.min(100, Math.round((seatsAllocated / 1000) * 100))}% Mapped
            </span>
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold tabular-nums whitespace-nowrap text-white">
            {seatsAllocated} / 1,000 Seats
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#060F22]">
            <div
              className="h-full bg-[#D9B471]"
              style={{ width: `${Math.min(100, (seatsAllocated / 1000) * 100)}%` }}
            />
          </div>
          <div className="mt-2 flex justify-between text-[10px] font-mono text-[#8FA4CD]">
            <span>West cap: 622</span>
            <span>East cap: 378</span>
          </div>
        </div>

        <div className="rounded-xl border border-[#1D3566] bg-[#0B1B3A] p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#62C8FF]">
              Single Baseline Rule
            </span>
            <NonAdditiveTooltip label="Enforced" />
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold tabular-nums whitespace-nowrap text-white">
            {formatSqFt(totalSqFt)}
          </div>
          <div className="mt-2 flex justify-between text-[11px] font-mono tabular-nums text-[#A7B9DC]">
            <span>West: {formatSqFt(westSqFt)}</span>
            <span>East: {formatSqFt(eastSqFt)}</span>
          </div>
        </div>

        <div className="rounded-xl border border-[#1D3566] bg-[#0B1B3A] p-5">
          <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#3EECE7]">
            Active Hold Controls
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold tabular-nums whitespace-nowrap text-[#3EECE7]">
            {heldCount} Held · {pendingCount} Open
          </div>
          <div className="mt-2 text-[11px] text-[#A7B9DC]">
            Explicit human decision required to convert holds to leases.
          </div>
        </div>
      </section>

      {/* Evidence & Compliance Queue */}
      <section className="rounded-xl border border-[#1D3566] bg-[#0B1B3A] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1D3566] pb-3.5">
          <div className="flex items-center gap-2">
            <FileCheck2 className="h-4 w-4 text-[#5CE0A8]" />
            <h2 className="font-editorial text-xl font-semibold text-white">
              Evidence &amp; Compliance Queue
            </h2>
          </div>
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#8FA4CD]">
            Evidence Needed → Evidence Submitted → Verified
          </span>
        </div>

        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#1D3566] font-mono text-[10px] uppercase tracking-[0.08em] text-[#8FA4CD]">
                <th className="py-2.5 pr-3">Entity / District</th>
                <th className="py-2.5 px-2">Lease State</th>
                <th className="py-2.5 px-2">Evidence Stage</th>
                <th className="py-2.5 pl-2 text-right">Admin Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#162B54]">
              {applications.map((app) => {
                const ev: VerificationEvidenceStatus =
                  app.evidenceStatus || (app.status === 'Approved' ? 'Verified' : 'Evidence Submitted');
                return (
                  <tr key={app.id}>
                    <td className="py-3 pr-3">
                      <div className="font-semibold text-white">{app.applicantBrand}</div>
                      <div className="font-mono text-[10px] text-[#D9B471]">
                        {app.unitCode} · {formatSqFt(app.requestedSqFt)}
                      </div>
                    </td>
                    <td className="py-3 px-2 font-mono text-[11px] text-[#A7B9DC]">
                      {app.status}
                    </td>
                    <td className="py-3 px-2">
                      <span
                        className={`inline-flex items-center gap-1 font-mono text-[10px] font-semibold ${
                          ev === 'Verified'
                            ? 'text-[#5CE0A8]'
                            : ev === 'Evidence Submitted'
                              ? 'text-[#3EECE7]'
                              : 'text-[#F5C451]'
                        }`}
                      >
                        <ShieldAlert className="h-3 w-3" />
                        {ev}
                      </span>
                    </td>
                    <td className="py-3 pl-2 text-right">
                      <div className="inline-flex flex-wrap justify-end gap-1.5">
                        {ev !== 'Verified' && (
                          <button
                            type="button"
                            onClick={() => onUpdateEvidenceStatus(app.id, 'Verified')}
                            className="inline-flex items-center gap-1 rounded border border-[#5CE0A8]/50 bg-[#082622] px-2.5 py-1 text-[10px] font-medium text-[#5CE0A8] hover:bg-[#5CE0A8]/15"
                          >
                            <Check className="h-3 w-3" />
                            Approve Evidence
                          </button>
                        )}
                        {ev !== 'Evidence Needed' && app.status !== 'Approved' && (
                          <button
                            type="button"
                            onClick={() => onUpdateEvidenceStatus(app.id, 'Evidence Needed')}
                            className="rounded border border-[#F5C451]/45 px-2.5 py-1 text-[10px] text-[#F5C451] hover:bg-[#F5C451]/10"
                          >
                            Request Docs
                          </button>
                        )}
                        {app.status === 'Pending Review' && (
                          <button
                            type="button"
                            onClick={() => onHoldApplication(app.id)}
                            className="inline-flex items-center gap-1 rounded border border-[#62C8FF]/45 px-2.5 py-1 text-[10px] text-[#62C8FF]"
                          >
                            <Bookmark className="h-3 w-3" />
                            Hold
                          </button>
                        )}
                        {(app.status === 'Pending Review' || app.status === 'Hold Placed') && (
                          <button
                            type="button"
                            onClick={() => onApproveApplication(app.id)}
                            className="rounded bg-[#D9B471] px-2.5 py-1 text-[10px] font-semibold text-[#050C1B]"
                          >
                            Approve Lease
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Dual-Ledger Reconciliation & Export Stubs */}
      <section className="rounded-xl border border-[#1D3566] bg-[#0B1B3A] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1D3566] pb-3.5">
          <div className="flex items-center gap-2">
            <Landmark className="h-4 w-4 text-[#D9B471]" />
            <h2 className="font-editorial text-xl font-semibold text-white">
              Dual-Ledger Reconciliation
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-[#1D3566] bg-[#060F22] p-0.5">
              <button
                type="button"
                onClick={() => setLedgerTab('operator')}
                className={`rounded-md px-3 py-1 font-mono text-[10px] font-medium transition-colors ${
                  ledgerTab === 'operator'
                    ? 'bg-[#D9B471] text-[#050C1B]'
                    : 'text-[#A7B9DC] hover:text-white'
                }`}
              >
                Operator Ledger
              </button>
              <button
                type="button"
                onClick={() => setLedgerTab('merchant')}
                className={`rounded-md px-3 py-1 font-mono text-[10px] font-medium transition-colors ${
                  ledgerTab === 'merchant'
                    ? 'bg-[#3EECE7] text-[#050C1B]'
                    : 'text-[#A7B9DC] hover:text-white'
                }`}
              >
                Merchant Ledger
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                const payload =
                  ledgerTab === 'operator'
                    ? applications.map((a) => ({
                        ledger: 'OPERATOR',
                        unitCode: a.unitCode,
                        entity: a.applicantBrand,
                        monthlyLeaseUsd: a.monthlyCommitment,
                        status: a.status,
                      }))
                    : applications.map((a) => ({
                        ledger: 'PARTICIPANT_MERCHANT',
                        unitCode: a.unitCode,
                        entity: a.applicantBrand,
                        rail: a.merchantPayoutRail || 'Direct entity payout (non-custodial)',
                      }));
                const csvHeader = Object.keys(payload[0] || {}).join(',');
                const csvRows = payload.map((r) =>
                  Object.values(r)
                    .map((v) => `"${String(v).replace(/"/g, '""')}"`)
                    .join(','),
                );
                const blob = new Blob([[csvHeader, ...csvRows].join('\n')], { type: 'text/csv' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `dcs-${ledgerTab}-ledger-stub.csv`;
                a.click();
                URL.revokeObjectURL(url);
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-[#1D3566] bg-[#060F22] px-2.5 py-1.5 font-mono text-[10px] text-[#D5E1F5] hover:border-[#D9B471]"
            >
              <Download className="h-3 w-3" />
              CSV
            </button>
            <button
              type="button"
              onClick={() => {
                const data = {
                  ledgerType: ledgerTab === 'operator' ? 'OPERATOR_LEDGER' : 'PARTICIPANT_MERCHANT_LEDGER',
                  exportedAt: new Date().toISOString(),
                  note: 'Preview export stub — reconcile against production accounting backend.',
                  rows: applications.map((a) => ({
                    id: a.id,
                    unitCode: a.unitCode,
                    entity: a.applicantBrand,
                    monthlyUsd: a.monthlyCommitment,
                    status: a.status,
                    evidenceStatus: a.evidenceStatus || 'Evidence Submitted',
                  })),
                };
                const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `dcs-${ledgerTab}-ledger-stub.json`;
                a.click();
                URL.revokeObjectURL(url);
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-[#1D3566] bg-[#060F22] px-2.5 py-1.5 font-mono text-[10px] text-[#D5E1F5] hover:border-[#3EECE7]"
            >
              <Download className="h-3 w-3" />
              JSON
            </button>
          </div>
        </div>

        <p className="mt-3 text-[11px] text-[#A7B9DC]">
          {ledgerTab === 'operator'
            ? 'Strictly tracks platform lease, booth, virtual-office, and exhibition fees payable to Digital Commerce Square.'
            : 'Strictly isolates participant-to-participant gross trade, advisory retainers, and retail payouts (non-custodial).'}
        </p>

        <div className="mt-3 space-y-2">
          {applications.slice(0, 5).map((app) => (
            <div
              key={`${ledgerTab}-${app.id}`}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#162B54] bg-[#060F22] px-3.5 py-2.5 text-xs"
            >
              <div>
                <span className="font-mono text-[11px] text-[#D9B471]">{app.unitCode}</span>{' '}
                <span className="font-medium text-white">{app.applicantBrand}</span>
              </div>
              <span
                className={`font-mono text-[11px] tabular-nums whitespace-nowrap ${
                  ledgerTab === 'operator' ? 'text-[#F0D6A0]' : 'text-[#3EECE7]'
                }`}
              >
                {ledgerTab === 'operator'
                  ? `$${app.monthlyCommitment.toLocaleString('en-US')}/mo lease`
                  : app.merchantPayoutRail || 'Direct entity settlement'}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Compact Hash-Chained Audit Log */}
      <section className="rounded-xl border border-[#1D3566] bg-[#0B1B3A] p-5">
        <div className="flex items-center justify-between border-b border-[#1D3566] pb-3">
          <h2 className="font-editorial text-lg font-semibold text-white">
            Hash-Chained Audit Ledger (Latest 6)
          </h2>
          <span className="font-mono text-[10px] text-[#8FA4CD]">{auditEvents.length} records</span>
        </div>
        <div className="mt-3 space-y-2 font-mono text-[11px]">
          {auditEvents.slice(0, 6).map((ev) => (
            <div
              key={`${ev.seq}-${ev.hash}`}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#162B54] bg-[#060F22] px-3 py-2"
            >
              <span className="text-[#D5E1F5]">
                <span className="text-[#D9B471]">#{ev.seq}</span> · {ev.action}
              </span>
              <span className="text-[10px] text-[#6C82AE]">
                {ev.layer} · {ev.decision} · {ev.hash.slice(0, 12)}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
