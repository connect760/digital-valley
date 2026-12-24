import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Fingerprint,
  KeyRound,
  Lock,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import type { AuthSession, UserRole } from '../types';
import { DcsEmblem } from './DcsEmblem';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onAuthenticated: (session: AuthSession) => void;
  onSubmitAccessRequest?: (req: {
    name: string;
    email: string;
    organization: string;
    roleIntent: string;
  }) => void;
}

export const DEMO_ACCOUNTS: Record<
  UserRole,
  {
    label: string;
    badge: string;
    name: string;
    email: string;
    organization: string;
    seatCode: string;
    desc: string;
  }
> = {
  brand_principal: {
    label: 'Brand Principal / Tenant',
    badge: 'Member Portal',
    name: 'Julian Thorne',
    email: 'j.thorne@geneva-atlantic.example',
    organization: 'Geneva & Atlantic Fine Art Reserve',
    seatCode: 'CT-014 · DIST-L',
    desc: 'View portfolio KPIs, review D-2 briefs, toggle L0–L4 disclosure, and manage showrooms.',
  },
  d2_reviewer: {
    label: 'D-2 Reviewer',
    badge: 'Verification Desk',
    name: 'Dr. Helena Voss',
    email: 'h.voss@dcs-verification.example',
    organization: 'GIP Independent Verification Desk',
    seatCode: 'D2-DESK-07',
    desc: 'Audit Evidence Submitted dossiers, enforce L5 isolation, and review lease holds.',
  },
  super_admin: {
    label: 'Super Admin',
    badge: 'Control Plane',
    name: 'Arthur Vance',
    email: 'a.vance@globalinstituteofpeople.example',
    organization: 'Global Institute of People LLC, USA',
    seatCode: 'ROOT-US-01',
    desc: 'Full Admin Control Plane access: 1,000-seat cap, non-additive 10M sf ledger & compliance queue.',
  },
};

export function AuthModal({
  open,
  onClose,
  onAuthenticated,
  onSubmitAccessRequest,
}: AuthModalProps) {
  const [tab, setTab] = useState<'signin' | 'request'>('signin');
  const [step, setStep] = useState<'credentials' | 'mfa'>('credentials');
  const [selectedRole, setSelectedRole] = useState<UserRole>('brand_principal');
  const [email, setEmail] = useState(DEMO_ACCOUNTS.brand_principal.email);
  const [mfaCode, setMfaCode] = useState('482910');

  const [reqName, setReqName] = useState('');
  const [reqEmail, setReqEmail] = useState('');
  const [reqOrg, setReqOrg] = useState('');
  const [reqIntent, setReqIntent] = useState('Flagship Showroom / Family Office Suite');
  const [reqSubmitted, setReqSubmitted] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handlePickRole = (role: UserRole) => {
    setSelectedRole(role);
    setEmail(DEMO_ACCOUNTS[role].email);
  };

  const handleCompleteSignIn = () => {
    const acct = DEMO_ACCOUNTS[selectedRole];
    onAuthenticated({
      userId: `usr-${selectedRole}`,
      name: acct.name,
      email: email.trim() || acct.email,
      role: selectedRole,
      organization: acct.organization,
      seatCode: acct.seatCode,
      mfaVerified: true,
      signedInAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    });
    setStep('credentials');
    onClose();
  };

  const handleRequestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reqName.trim() || !reqEmail.trim() || !reqOrg.trim()) return;
    onSubmitAccessRequest?.({
      name: reqName.trim(),
      email: reqEmail.trim(),
      organization: reqOrg.trim(),
      roleIntent: reqIntent,
    });
    setReqSubmitted(true);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#020612]/82 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Client Portal Sign-In"
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-[#D9B471]/40 bg-[#08152F] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#1D3566] px-6 py-5">
          <div className="flex items-center gap-3">
            <DcsEmblem className="h-9 w-9 shrink-0" />
            <div>
              <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#D9B471]">
                Sovereign Access Gate · digitalvalley.space
              </div>
              <h2 className="font-editorial text-2xl font-semibold text-white">
                Client Portal &amp; Control Plane
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#8FA4CD] hover:bg-[#0B1B3A] hover:text-white"
            aria-label="Close sign-in modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-[#1D3566] bg-[#060F22] px-6">
          <button
            type="button"
            onClick={() => {
              setTab('signin');
              setStep('credentials');
            }}
            className={`border-b-2 px-4 py-3 text-xs font-medium transition-colors ${
              tab === 'signin'
                ? 'border-[#D9B471] text-[#F0D6A0]'
                : 'border-transparent text-[#8FA4CD] hover:text-white'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('request');
              setReqSubmitted(false);
            }}
            className={`border-b-2 px-4 py-3 text-xs font-medium transition-colors ${
              tab === 'request'
                ? 'border-[#D9B471] text-[#F0D6A0]'
                : 'border-transparent text-[#8FA4CD] hover:text-white'
            }`}
          >
            Request Allocation Access
          </button>
        </div>

        <div className="p-6">
          {tab === 'signin' && step === 'credentials' && (
            <div className="space-y-5">
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#3EECE7]">
                    Preview Quick-Fill Roles
                  </span>
                  <span className="font-mono text-[10px] text-[#8FA4CD]">
                    Demo session · Non-production
                  </span>
                </div>
                <div className="space-y-2">
                  {(Object.keys(DEMO_ACCOUNTS) as UserRole[]).map((role) => {
                    const acct = DEMO_ACCOUNTS[role];
                    const active = selectedRole === role;
                    return (
                      <button
                        key={role}
                        type="button"
                        onClick={() => handlePickRole(role)}
                        className={`w-full rounded-xl border p-3.5 text-left transition-colors ${
                          active
                            ? 'border-[#D9B471]/70 bg-[#102348]'
                            : 'border-[#1D3566] bg-[#060F22] hover:border-[#29447A]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-white">{acct.label}</span>
                          <span
                            className={`font-mono text-[10px] ${
                              active ? 'text-[#D9B471]' : 'text-[#8FA4CD]'
                            }`}
                          >
                            {acct.badge}
                          </span>
                        </div>
                        <div className="mt-1 text-[11px] text-[#A7B9DC]">{acct.desc}</div>
                        <div className="mt-1.5 font-mono text-[10px] text-[#6C82AE]">
                          {acct.name} · {acct.seatCode}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[#A7B9DC]">
                  Institutional Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#1D3566] bg-[#050C1B] px-3.5 py-2.5 text-xs text-white focus:border-[#D9B471] focus:outline-none"
                />
              </div>

              <button
                type="button"
                onClick={() => setStep('mfa')}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#D9B471] px-4 py-3 text-xs font-semibold uppercase tracking-[0.08em] text-[#050C1B] hover:bg-[#F0D6A0]"
              >
                <KeyRound className="h-3.5 w-3.5" />
                <span>Continue to Passkey / MFA Verification</span>
              </button>
            </div>
          )}

          {tab === 'signin' && step === 'mfa' && (
            <div className="space-y-5">
              <div className="rounded-xl border border-[#00B7B3]/35 bg-[#061829] p-4">
                <div className="flex items-center gap-2.5 text-[#3EECE7]">
                  <Fingerprint className="h-5 w-5" />
                  <span className="text-xs font-semibold">Passkey &amp; MFA Verification (Preview UI)</span>
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-[#A7B9DC]">
                  Signing in as <strong className="text-white">{DEMO_ACCOUNTS[selectedRole].name}</strong> ({DEMO_ACCOUNTS[selectedRole].label}).
                  Production deployments enforce FIDO2/WebAuthn hardware passkeys and server-side SSO.
                </p>
              </div>

              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[#A7B9DC]">
                  6-Digit Authenticator Code
                </label>
                <input
                  type="text"
                  maxLength={6}
                  value={mfaCode}
                  onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, ''))}
                  className="mt-1.5 w-full rounded-lg border border-[#1D3566] bg-[#050C1B] px-3.5 py-2.5 text-center font-mono text-lg tracking-[0.4em] tabular-nums text-white focus:border-[#D9B471] focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setStep('credentials')}
                  className="rounded-lg border border-[#1D3566] bg-[#060F22] px-4 py-2.5 text-xs font-medium text-[#A7B9DC] hover:text-white"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={handleCompleteSignIn}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#D9B471] px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.08em] text-[#050C1B] hover:bg-[#F0D6A0]"
                >
                  <ShieldCheck className="h-4 w-4" />
                  <span>Verify &amp; Enter Portal</span>
                </button>
              </div>
            </div>
          )}

          {tab === 'request' && !reqSubmitted && (
            <form onSubmit={handleRequestSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[#A7B9DC]">
                    Principal Name
                  </label>
                  <input
                    required
                    value={reqName}
                    onChange={(e) => setReqName(e.target.value)}
                    placeholder="e.g. Camille Laurent"
                    className="mt-1.5 w-full rounded-lg border border-[#1D3566] bg-[#050C1B] px-3 py-2.5 text-xs text-white focus:border-[#D9B471] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[#A7B9DC]">
                    Corporate Email
                  </label>
                  <input
                    required
                    type="email"
                    value={reqEmail}
                    onChange={(e) => setReqEmail(e.target.value)}
                    placeholder="name@house.com"
                    className="mt-1.5 w-full rounded-lg border border-[#1D3566] bg-[#050C1B] px-3 py-2.5 text-xs text-white focus:border-[#D9B471] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[#A7B9DC]">
                  Brand / Family Office / Institution
                </label>
                <input
                  required
                  value={reqOrg}
                  onChange={(e) => setReqOrg(e.target.value)}
                  placeholder="Legal entity name"
                  className="mt-1.5 w-full rounded-lg border border-[#1D3566] bg-[#050C1B] px-3 py-2.5 text-xs text-white focus:border-[#D9B471] focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[#A7B9DC]">
                  Allocation Interest
                </label>
                <select
                  value={reqIntent}
                  onChange={(e) => setReqIntent(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#1D3566] bg-[#050C1B] px-3 py-2.5 text-xs text-white focus:border-[#D9B471] focus:outline-none"
                >
                  <option>Private Virtual Office &amp; Sovereign Suite</option>
                  <option>Flagship Showroom / Family Office Suite</option>
                  <option>Village Atelier (GP–WN Great Park)</option>
                  <option>Bespoke Tower Mandate (T-L01–35 / T-R01–35)</option>
                </select>
              </div>

              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#D9B471] px-4 py-3 text-xs font-semibold uppercase tracking-[0.08em] text-[#050C1B] hover:bg-[#F0D6A0]"
              >
                <UserCheck className="h-4 w-4" />
                <span>Submit Access Inquiry</span>
              </button>

              <p className="flex items-center gap-1.5 text-[10px] text-[#8FA4CD]">
                <Lock className="h-3 w-3 shrink-0" />
                All submissions undergo manual human verification under GIP D-2 rules.
              </p>
            </form>
          )}

          {tab === 'request' && reqSubmitted && (
            <div className="space-y-4 py-6 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#5CE0A8]/50 bg-[#5CE0A8]/10 text-[#5CE0A8]">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <h3 className="font-editorial text-2xl font-semibold text-white">
                Access Dossier Queued
              </h3>
              <p className="mx-auto max-w-sm text-xs leading-relaxed text-[#A7B9DC]">
                Your inquiry for <strong className="text-white">{reqOrg}</strong> has been logged for
                human desk review. Meanwhile, feel free to explore the portal via the Sign In preview roles.
              </p>
              <button
                type="button"
                onClick={() => setTab('signin')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#D9B471] px-4 py-2 text-xs font-semibold text-[#050C1B]"
              >
                <span>Open Preview Sign-In</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
