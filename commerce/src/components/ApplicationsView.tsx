import { useMemo, useState } from 'react';
import { Bookmark, Check, ShieldAlert, X } from 'lucide-react';
import type { ApplicationStatus, RentalApplication } from '../types';
import { formatCurrency, formatSqFt } from '../utils/format';
import { ApplicationStatusLabel } from './StatusLabel';

interface ApplicationsViewProps {
  applications: RentalApplication[];
  onApproveApplication: (applicationId: string) => void;
  onHoldApplication: (applicationId: string) => void;
  onDeclineApplication: (applicationId: string) => void;
}

const FILTER_TABS: ('All' | ApplicationStatus)[] = [
  'All',
  'Pending Review',
  'Hold Placed',
  'Approved',
  'Declined',
];

export function ApplicationsView({
  applications,
  onApproveApplication,
  onHoldApplication,
  onDeclineApplication,
}: ApplicationsViewProps) {
  const [statusFilter, setStatusFilter] = useState<'All' | ApplicationStatus>('All');

  const filtered = useMemo(() => {
    if (statusFilter === 'All') return applications;
    return applications.filter((a) => a.status === statusFilter);
  }, [applications, statusFilter]);

  const activeRequestedSqFt = filtered
    .filter((a) => a.status !== 'Declined')
    .reduce((s, a) => s + a.requestedSqFt, 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#D9B471]">
            SIO Human-Approval Gate · Digital Commerce Square Leases
          </div>
          <h1 className="mt-1 font-editorial text-2xl font-bold tracking-wide text-[#F4F6FB]">
            Applications &amp; Lease Review
          </h1>
          <p className="mt-1 text-xs text-[#94A3C4]">
            Approve luxury flagship, private banking, or district leases, place temporary holds, or decline inquiries. Partial-lot approvals split the District lot while conserving total sq. ft.
          </p>
        </div>

        <div className="text-right text-xs">
          <div className="font-mono text-lg font-semibold tabular-nums text-[#F4F6FB]">
            {formatSqFt(activeRequestedSqFt)}
          </div>
          <div className="text-[11px] text-[#6C7C9E]">In active review or leased</div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#1E2B4D] bg-[#0A1124] px-4 py-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {FILTER_TABS.map((tab) => {
            const count =
              tab === 'All'
                ? applications.length
                : applications.filter((a) => a.status === tab).length;
            const isActive = statusFilter === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  isActive
                    ? 'border border-[#F5C451]/40 bg-[#121D3A] text-[#F5C451]'
                    : 'text-[#94A3C4] hover:bg-[#0E1730] hover:text-[#F4F6FB]'
                }`}
              >
                <span>{tab}</span>
                <span className="font-mono text-[10px] tabular-nums text-[#6C7C9E]">
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5 text-[11px] text-[#6C7C9E]">
          <ShieldAlert className="h-3.5 w-3.5 text-[#F5C451]" />
          <span>Every approval requires explicit member action</span>
        </div>
      </div>

      {/* Applications List */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-[#1E2B4D] bg-[#0A1124] px-6 py-14 text-center">
          <p className="font-editorial text-base font-semibold text-[#F4F6FB]">
            No lease applications in &ldquo;{statusFilter}&rdquo;
          </p>
          <p className="mt-1 text-xs text-[#94A3C4]">
            Switch status tabs or submit a new member inquiry from the Marketplace.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((app) => {
            const canAct = app.status === 'Pending Review' || app.status === 'Hold Placed';
            return (
              <article
                key={app.id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-[#1E2B4D] bg-[#0A1124] p-5 lg:flex-row lg:items-center"
              >
                <div className="min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="font-mono text-xs font-semibold text-[#F5C451]">
                      {app.unitCode}
                    </span>
                    <span className="text-sm font-semibold text-[#F4F6FB]">
                      {app.applicantBrand}
                    </span>
                    <span className="text-xs text-[#6C7C9E]">
                      {app.applicantName} · {app.applicantDistrict}
                    </span>
                    <ApplicationStatusLabel status={app.status} />
                  </div>

                  <div className="text-xs text-[#F4F6FB]">
                    {app.unitTitle} — <span className="text-[#94A3C4]">{app.proposedUse}</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#6C7C9E]">
                    <span>
                      Requested:{' '}
                      <strong className="font-mono tabular-nums text-[#F4F6FB]">
                        {formatSqFt(app.requestedSqFt)}
                      </strong>
                    </span>
                    <span>
                      Term:{' '}
                      <strong className="font-mono tabular-nums text-[#F4F6FB]">
                        {app.termMonths} mo
                      </strong>
                    </span>
                    <span>
                      Monthly Commitment:{' '}
                      <strong className="font-mono tabular-nums text-[#F5C451]">
                        {formatCurrency(app.monthlyCommitment)}/mo
                      </strong>
                    </span>
                    <span>Submitted: {app.submittedAt}</span>
                  </div>

                  <p className="text-[11px] text-[#94A3C4]">{app.sioCheckSummary}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {canAct ? (
                    <>
                      {app.status === 'Pending Review' && (
                        <button
                          type="button"
                          onClick={() => onHoldApplication(app.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#62C8FF]/45 bg-[#050914] px-3 py-2 text-xs font-medium text-[#62C8FF] hover:bg-[#62C8FF]/10"
                        >
                          <Bookmark className="h-3.5 w-3.5" />
                          <span>Place Hold</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onApproveApplication(app.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#5CE0A8] px-3.5 py-2 text-xs font-semibold text-[#050914] hover:bg-[#7CEBB8]"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>Approve Lease</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeclineApplication(app.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#304372] bg-[#050914] px-3 py-2 text-xs font-medium text-[#FF8A7A] hover:border-[#FF8A7A]/50"
                      >
                        <X className="h-3.5 w-3.5" />
                        <span>Decline</span>
                      </button>
                    </>
                  ) : (
                    <span className="font-mono text-[11px] text-[#6C7C9E]">
                      Decision recorded
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
