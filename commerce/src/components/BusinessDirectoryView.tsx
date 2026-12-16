import { useMemo, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Globe2,
  Layers,
  Lock,
  Plus,
  Search,
  ShieldCheck,
  Store,
} from 'lucide-react';
import type { BusinessDistrictState } from '../../server/businessDistrictEngine';
import {
  DIGITAL_PREMISE_TYPES,
  STRATEGIC_CAPACITY_TOTAL,
  THIRTY_BUSINESS_SECTORS,
  type BusinessEntityType,
  type BusinessSectorSpec,
  type DistrictActorRole,
  type PremiseTypeId,
  type VerificationStatus,
} from '../data/businessDistrictData';
import type { DashboardView } from '../types';

interface BusinessDirectoryViewProps {
  state: BusinessDistrictState;
  actorRole: DistrictActorRole;
  onRegisterParticipant: (payload: {
    name: string;
    entityType: BusinessEntityType;
    sectorNumber: number;
    country: string;
    cityOrHub: string;
    services: string[];
    products: string[];
    verificationEvidenceNote: string;
    regulatedServiceEligible: boolean;
    privacyLevel: 'Public Directory' | 'Verified Members Only';
    summary: string;
  }) => Promise<void>;
  onVerifyParticipant: (participantId: string, decision: 'approve' | 'reject', note?: string) => Promise<void>;
  onCreatePremiseBundle: (payload: {
    ownerName: string;
    bundleTitle: string;
    premiseTypes: PremiseTypeId[];
    sectorNumber: number;
    durationMonths: 3 | 6 | 12 | 24;
    autoRenew: boolean;
    accessRoles: string[];
  }) => Promise<void>;
  onNavigate: (view: DashboardView) => void;
}

const ENTITY_TYPES: BusinessEntityType[] = [
  'Individual',
  'Professional',
  'Company',
  'Agency',
  'Manufacturer',
  'Exporter',
  'Importer',
  'Distributor',
  'School',
  'Research Organization',
  'Startup',
  'Investor',
  'Trade Association',
];

export function BusinessDirectoryView({
  state,
  actorRole,
  onRegisterParticipant,
  onVerifyParticipant,
  onCreatePremiseBundle,
  onNavigate,
}: BusinessDirectoryViewProps) {
  const [activeTab, setActiveTab] = useState<'sectors' | 'directory' | 'premises'>('sectors');
  const [selectedSector, setSelectedSector] = useState<BusinessSectorSpec | null>(null);
  const [clusterFilter, setClusterFilter] = useState<'All' | BusinessSectorSpec['cluster']>('All');
  const [sectorSearch, setSectorSearch] = useState('');

  // Directory filters
  const [dirSearch, setDirSearch] = useState('');
  const [dirSector, setDirSector] = useState<number | 'All'>('All');
  const [dirType, setDirType] = useState<BusinessEntityType | 'All'>('All');
  const [dirCountry, setDirCountry] = useState<string>('All');
  const [dirVerifyFilter, setDirVerifyFilter] = useState<VerificationStatus | 'All'>('All');

  // Registration Form State
  const [regName, setRegName] = useState('');
  const [regType, setRegType] = useState<BusinessEntityType>('Company');
  const [regSector, setRegSector] = useState<number>(21);
  const [regCountry, setRegCountry] = useState('');
  const [regCity, setRegCity] = useState('');
  const [regServices, setRegServices] = useState('');
  const [regProducts, setRegProducts] = useState('');
  const [regEvidence, setRegEvidence] = useState('');
  const [regRegulated, setRegRegulated] = useState(false);
  const [regPrivacy, setRegPrivacy] = useState<'Public Directory' | 'Verified Members Only'>('Public Directory');
  const [regSummary, setRegSummary] = useState('');
  const [submittingReg, setSubmittingReg] = useState(false);

  // Digital Premises Composer State
  const [premOwner, setPremOwner] = useState('Nordkapp Precision Fabrication GmbH');
  const [premTitle, setPremTitle] = useState('');
  const [premSelected, setPremSelected] = useState<PremiseTypeId[]>(['digital-office', 'digital-retail-shop']);
  const [premSector, setPremSector] = useState<number>(21);
  const [premDuration, setPremDuration] = useState<3 | 6 | 12 | 24>(12);
  const [premAutoRenew, setPremAutoRenew] = useState(true);
  const [premRoles, setPremRoles] = useState('Managing Admin, Operations Lead, Compliance');
  const [submittingPrem, setSubmittingPrem] = useState(false);

  const countries = useMemo(
    () => Array.from(new Set(state.participants.map((p) => p.country))).sort(),
    [state.participants],
  );

  const filteredSectors = useMemo(() => {
    const q = sectorSearch.trim().toLowerCase();
    return THIRTY_BUSINESS_SECTORS.filter((s) => {
      const clusterOk = clusterFilter === 'All' || s.cluster === clusterFilter;
      const queryOk =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.headline.toLowerCase().includes(q) ||
        s.serviceCategories.some((c) => c.toLowerCase().includes(q));
      return clusterOk && queryOk;
    });
  }, [clusterFilter, sectorSearch]);

  const filteredParticipants = useMemo(() => {
    const q = dirSearch.trim().toLowerCase();
    return state.participants.filter((p) => {
      if (dirSector !== 'All' && p.sectorNumber !== dirSector) return false;
      if (dirType !== 'All' && p.entityType !== dirType) return false;
      if (dirCountry !== 'All' && p.country !== dirCountry) return false;
      if (dirVerifyFilter !== 'All' && p.verificationStatus !== dirVerifyFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q) ||
        p.services.some((s) => s.toLowerCase().includes(q)) ||
        p.products.some((pr) => pr.toLowerCase().includes(q))
      );
    });
  }, [state.participants, dirSearch, dirSector, dirType, dirCountry, dirVerifyFilter]);

  const verifiedCount = state.participants.filter(
    (p) => p.verificationStatus === 'Verified (Evidence Reviewed)',
  ).length;

  // Live bundle price preview matching server rules
  const premisePreview = useMemo(() => {
    const raw = premSelected.reduce((sum, id) => {
      const spec = DIGITAL_PREMISE_TYPES.find((p) => p.id === id);
      return sum + (spec?.baseMonthlyUsd ?? 0);
    }, 0);
    const bundleDisc = premSelected.length >= 3 ? 12 : premSelected.length === 2 ? 7 : 0;
    const termDisc = premDuration === 24 ? 15 : premDuration === 12 ? 10 : premDuration === 6 ? 5 : 0;
    const monthly = Math.round(raw * (1 - bundleDisc / 100) * (1 - termDisc / 100));
    return { raw, bundleDisc, termDisc, monthly };
  }, [premSelected, premDuration]);

  const handleTogglePremise = (id: PremiseTypeId) => {
    setPremSelected((prev) =>
      prev.includes(id) ? (prev.length > 1 ? prev.filter((x) => x !== id) : prev) : [...prev, id],
    );
  };

  const handleRegisterSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!regName.trim() || !regCountry.trim()) return;
    setSubmittingReg(true);
    try {
      await onRegisterParticipant({
        name: regName,
        entityType: regType,
        sectorNumber: regSector,
        country: regCountry,
        cityOrHub: regCity || 'Remote Hub',
        services: regServices.split(',').map((s) => s.trim()).filter(Boolean),
        products: regProducts.split(',').map((s) => s.trim()).filter(Boolean),
        verificationEvidenceNote: regEvidence,
        regulatedServiceEligible: regRegulated,
        privacyLevel: regPrivacy,
        summary: regSummary || `${regType} operating across Sector ${regSector}.`,
      });
      setRegName('');
      setRegCountry('');
      setRegCity('');
      setRegServices('');
      setRegProducts('');
      setRegEvidence('');
      setRegSummary('');
    } finally {
      setSubmittingReg(false);
    }
  };

  const handlePremiseSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!premOwner.trim() || premSelected.length === 0) return;
    setSubmittingPrem(true);
    try {
      await onCreatePremiseBundle({
        ownerName: premOwner,
        bundleTitle: premTitle || `${premOwner} Multi-Premise Package`,
        premiseTypes: premSelected,
        sectorNumber: premSector,
        durationMonths: premDuration,
        autoRenew: premAutoRenew,
        accessRoles: premRoles.split(',').map((r) => r.trim()).filter(Boolean),
      });
      setPremTitle('');
    } finally {
      setSubmittingPrem(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Honest Capacity Banner */}
      <section className="rounded-2xl border border-[#D9B471]/40 bg-[#0B1B3A] p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#00B7B3]">
              Global Business District 2027 · Phase 1 &amp; Phase 2 Operations
            </div>
            <h1 className="mt-1.5 font-editorial text-2xl font-bold text-white">
              30 Commercial Sectors, Global Directory &amp; Six Digital Premises
            </h1>
            <p className="mt-1.5 max-w-3xl text-xs leading-relaxed text-[#A7B9DC]">
              Planned long-term district capacity is <strong className="text-white">{STRATEGIC_CAPACITY_TOTAL.toLocaleString('en-US')} participants</strong> across 30 specialized sectors. Current live registry records below reflect actual directory accounts and reviewed verification evidence—never conflated with target capacity.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-3 shrink-0">
            <div className="rounded-xl border border-[#1D3566] bg-[#060F22] px-3.5 py-2.5">
              <div className="text-[10px] font-mono uppercase text-[#8FA4CD]">Sectors</div>
              <div className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-[#D9B471]">30</div>
            </div>
            <div className="rounded-xl border border-[#1D3566] bg-[#060F22] px-3.5 py-2.5">
              <div className="text-[10px] font-mono uppercase text-[#8FA4CD]">Registered / Verified</div>
              <div className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-[#5CE0A8]">
                {state.participants.length} / {verifiedCount}
              </div>
            </div>
            <div className="rounded-xl border border-[#1D3566] bg-[#060F22] px-3.5 py-2.5">
              <div className="text-[10px] font-mono uppercase text-[#8FA4CD]">Premise Bundles</div>
              <div className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-[#3EECE7]">
                {state.premises.length}
              </div>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mt-5 flex flex-wrap gap-2 border-t border-[#1D3566] pt-4">
          <button
            type="button"
            onClick={() => setActiveTab('sectors')}
            className={`inline-flex items-center gap-2 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
              activeTab === 'sectors'
                ? 'bg-[#D9B471] text-[#060F22] font-semibold'
                : 'border border-[#1D3566] bg-[#060F22] text-[#A7B9DC] hover:text-white'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            <span>30 Sectors &amp; Landing Pages</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('directory')}
            className={`inline-flex items-center gap-2 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
              activeTab === 'directory'
                ? 'bg-[#D9B471] text-[#060F22] font-semibold'
                : 'border border-[#1D3566] bg-[#060F22] text-[#A7B9DC] hover:text-white'
            }`}
          >
            <Globe2 className="h-3.5 w-3.5" />
            <span>Global Directory &amp; Registration ({state.participants.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('premises')}
            className={`inline-flex items-center gap-2 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
              activeTab === 'premises'
                ? 'bg-[#D9B471] text-[#060F22] font-semibold'
                : 'border border-[#1D3566] bg-[#060F22] text-[#A7B9DC] hover:text-white'
            }`}
          >
            <Building2 className="h-3.5 w-3.5" />
            <span>6 Digital Premises &amp; Bundles ({state.premises.length})</span>
          </button>
        </div>
      </section>

      {/* TAB 1: 30 SECTORS & DEDICATED LANDING PAGE */}
      {activeTab === 'sectors' && !selectedSector && (
        <section className="space-y-4">
          <div className="flex flex-col gap-3 rounded-xl border border-[#1D3566] bg-[#0B1B3A] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#6C82AE]" />
              <input
                type="text"
                value={sectorSearch}
                onChange={(e) => setSectorSearch(e.target.value)}
                placeholder="Search 30 sectors, service categories, or exhibitions..."
                className="w-full rounded-lg border border-[#1D3566] bg-[#060F22] py-2 pl-9 pr-3 text-xs text-white placeholder-[#6C82AE] focus:border-[#D9B471] focus:outline-none"
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(['All', 'Digital & Deep Tech', 'Professional & Advisory', 'Industrial, Trade & Lifestyle', 'Impact, Energy & Capital'] as const).map((cl) => (
                <button
                  key={cl}
                  type="button"
                  onClick={() => setClusterFilter(cl)}
                  className={`whitespace-nowrap rounded-md px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                    clusterFilter === cl
                      ? 'bg-[#00B7B3] text-[#060F22] font-semibold'
                      : 'border border-[#1D3566] bg-[#060F22] text-[#A7B9DC] hover:text-white'
                  }`}
                >
                  {cl}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
            {filteredSectors.map((sec) => {
              const registeredInSector = state.participants.filter((p) => p.sectorNumber === sec.number).length;
              const openOpps = state.opportunities.filter((o) => o.sectorNumber === sec.number).length;
              return (
                <button
                  key={sec.number}
                  type="button"
                  onClick={() => setSelectedSector(sec)}
                  className="group flex flex-col justify-between rounded-xl border border-[#1D3566] bg-[#0B1B3A] p-4 text-left transition-colors hover:border-[#D9B471]/60"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#8FA4CD]">
                      <span className="font-mono text-[#D9B471]">
                        Sector {String(sec.number).padStart(2, '0')} · {sec.cluster}
                      </span>
                      <span className="font-mono tabular-nums text-[#3EECE7]">
                        Cap {sec.plannedParticipantCapacity}
                      </span>
                    </div>
                    <h2 className="mt-1.5 font-editorial text-base font-semibold text-white group-hover:text-[#F0D6A0]">
                      {sec.name}
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-[#A7B9DC]">
                      {sec.headline}
                    </p>
                  </div>
                  <div className="mt-3 border-t border-[#13254B] pt-2.5 text-[11px] text-[#8FA4CD]">
                    <div className="truncate text-[#D5E1F5]">
                      Expo: {sec.flagshipExhibitionMonth} — {sec.flagshipExhibitionTitle}
                    </div>
                    <div className="mt-1 flex items-center justify-between font-mono tabular-nums">
                      <span>{registeredInSector} active member(s) · {openOpps} opp(s)</span>
                      <span className="text-[#D9B471] group-hover:underline">Open Landing →</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* DEDICATED SECTOR LANDING PAGE */}
      {activeTab === 'sectors' && selectedSector && (
        <section className="space-y-5 rounded-2xl border border-[#D9B471]/40 bg-[#0B1B3A] p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1D3566] pb-4">
            <div>
              <button
                type="button"
                onClick={() => setSelectedSector(null)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D9B471] hover:underline"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back to all 30 Sectors</span>
              </button>
              <div className="mt-2 font-mono text-[11px] uppercase tracking-[0.12em] text-[#00B7B3]">
                Sector {String(selectedSector.number).padStart(2, '0')} · {selectedSector.cluster} · Planned Capacity {selectedSector.plannedParticipantCapacity} seats
              </div>
              <h2 className="mt-1 font-editorial text-2xl font-bold text-white">
                {selectedSector.name}
              </h2>
              <p className="mt-1 text-sm text-[#A7B9DC]">{selectedSector.headline}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setDirSector(selectedSector.number);
                  setSelectedSector(null);
                  setActiveTab('directory');
                }}
                className="rounded-lg bg-[#D9B471] px-3.5 py-2 text-xs font-semibold text-[#060F22] hover:bg-[#F0D6A0]"
              >
                Register in Sector {selectedSector.number}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('commerce-exchange')}
                className="rounded-lg border border-[#1D3566] bg-[#060F22] px-3.5 py-2 text-xs font-medium text-white hover:border-[#00B7B3]"
              >
                Explore Products &amp; RFQs
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="rounded-xl border border-[#1D3566] bg-[#060F22] p-4">
              <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#D9B471]">
                Service Categories
              </div>
              <ul className="mt-2 space-y-1.5 text-xs text-white">
                {selectedSector.serviceCategories.map((srv) => (
                  <li key={srv}>• {srv}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl border border-[#1D3566] bg-[#060F22] p-4">
              <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#00B7B3]">
                Linked Annual Exhibition
              </div>
              <div className="mt-2 text-sm font-semibold text-white">
                {selectedSector.flagshipExhibitionMonth} — {selectedSector.flagshipExhibitionTitle}
              </div>
              <button
                type="button"
                onClick={() => onNavigate('exhibitions-os')}
                className="mt-2 text-xs font-medium text-[#3EECE7] hover:underline"
              >
                View Expo Programme &amp; Booths →
              </button>
            </div>
            <div className="rounded-xl border border-[#1D3566] bg-[#060F22] p-4">
              <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#5CE0A8]">
                Commercial Opportunity Focus
              </div>
              <div className="mt-2 text-xs leading-relaxed text-[#D5E1F5]">
                {selectedSector.exampleOpportunity}
              </div>
              <button
                type="button"
                onClick={() => onNavigate('opportunity-exchange')}
                className="mt-2 text-xs font-medium text-[#5CE0A8] hover:underline"
              >
                Open Opportunity Exchange →
              </button>
            </div>
          </div>

          {/* Participants, Products & Opportunities inside this Sector */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-[#1D3566] bg-[#060F22] p-4">
              <h3 className="font-editorial text-sm font-semibold text-white">
                Directory Members in {selectedSector.name}
              </h3>
              <div className="mt-3 space-y-2.5">
                {state.participants.filter((p) => p.sectorNumber === selectedSector.number).length === 0 ? (
                  <p className="text-xs text-[#8FA4CD]">
                    No members registered in this sector yet. Register below to become an anchor participant.
                  </p>
                ) : (
                  state.participants
                    .filter((p) => p.sectorNumber === selectedSector.number)
                    .map((p) => (
                      <div key={p.id} className="rounded-lg border border-[#13254B] bg-[#0B1B3A] p-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-white">{p.name}</span>
                          <span className="font-mono text-[10px] text-[#3EECE7]">{p.entityType}</span>
                        </div>
                        <div className="mt-1 text-[11px] text-[#A7B9DC]">
                          {p.country} · {p.verificationStatus}
                        </div>
                      </div>
                    ))
                )}
              </div>
            </div>

            <div className="rounded-xl border border-[#1D3566] bg-[#060F22] p-4">
              <h3 className="font-editorial text-sm font-semibold text-white">
                Sector Commercial Catalogues &amp; Remote Opportunities
              </h3>
              <div className="mt-3 space-y-2.5">
                {state.products
                  .filter((pr) => pr.sectorNumber === selectedSector.number)
                  .map((pr) => (
                    <div key={pr.id} className="rounded-lg border border-[#13254B] bg-[#0B1B3A] p-3">
                      <div className="text-xs font-semibold text-[#D9B471]">{pr.title}</div>
                      <div className="mt-0.5 text-[11px] text-[#A7B9DC]">
                        {pr.supplierName} · ${pr.unitPriceUsd.toLocaleString('en-US')} / unit · MOQ {pr.minOrderQty}
                      </div>
                    </div>
                  ))}
                {state.opportunities
                  .filter((o) => o.sectorNumber === selectedSector.number)
                  .map((o) => (
                    <div key={o.id} className="rounded-lg border border-[#13254B] bg-[#0B1B3A] p-3">
                      <div className="text-xs font-semibold text-[#5CE0A8]">{o.title}</div>
                      <div className="mt-0.5 text-[11px] text-[#A7B9DC]">
                        {o.kind} ({o.engagementRole}) · {o.budgetOrSalary}
                      </div>
                    </div>
                  ))}
                {state.products.filter((pr) => pr.sectorNumber === selectedSector.number).length === 0 &&
                  state.opportunities.filter((o) => o.sectorNumber === selectedSector.number).length === 0 && (
                    <p className="text-xs text-[#8FA4CD]">
                      Sector open for foundational product listings, RFQs, and remote briefs.
                    </p>
                  )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* TAB 2: GLOBAL BUSINESS DIRECTORY & REGISTRATION */}
      {activeTab === 'directory' && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <section className="space-y-4 xl:col-span-8">
            <div className="rounded-xl border border-[#1D3566] bg-[#0B1B3A] p-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <input
                  type="text"
                  value={dirSearch}
                  onChange={(e) => setDirSearch(e.target.value)}
                  placeholder="Name, service, product..."
                  className="rounded-lg border border-[#1D3566] bg-[#060F22] px-3 py-2 text-xs text-white placeholder-[#6C82AE] focus:border-[#D9B471] focus:outline-none lg:col-span-2"
                />
                <select
                  value={dirType}
                  onChange={(e) => setDirType(e.target.value as BusinessEntityType | 'All')}
                  className="rounded-lg border border-[#1D3566] bg-[#060F22] px-2.5 py-2 text-xs text-white focus:border-[#D9B471] focus:outline-none"
                >
                  <option value="All">All 13 Entity Types</option>
                  {ENTITY_TYPES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
                <select
                  value={dirCountry}
                  onChange={(e) => setDirCountry(e.target.value)}
                  className="rounded-lg border border-[#1D3566] bg-[#060F22] px-2.5 py-2 text-xs text-white focus:border-[#D9B471] focus:outline-none"
                >
                  <option value="All">All Countries</option>
                  {countries.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <select
                  value={dirVerifyFilter}
                  onChange={(e) => setDirVerifyFilter(e.target.value as VerificationStatus | 'All')}
                  className="rounded-lg border border-[#1D3566] bg-[#060F22] px-2.5 py-2 text-xs text-white focus:border-[#D9B471] focus:outline-none"
                >
                  <option value="All">Any Verification</option>
                  <option value="Verified (Evidence Reviewed)">Verified (Evidence Reviewed)</option>
                  <option value="Evidence Submitted">Evidence Submitted</option>
                  <option value="Unverified">Unverified</option>
                </select>
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#8FA4CD]">
                <select
                  value={dirSector === 'All' ? 'All' : String(dirSector)}
                  onChange={(e) => setDirSector(e.target.value === 'All' ? 'All' : Number(e.target.value))}
                  className="rounded-lg border border-[#1D3566] bg-[#060F22] px-2.5 py-1.5 text-xs text-white"
                >
                  <option value="All">All 30 Sectors</option>
                  {THIRTY_BUSINESS_SECTORS.map((s) => (
                    <option key={s.number} value={s.number}>
                      {String(s.number).padStart(2, '0')} · {s.name}
                    </option>
                  ))}
                </select>
                <span className="font-mono tabular-nums">
                  Showing {filteredParticipants.length} of {state.participants.length} directory profiles
                </span>
              </div>
            </div>

            <div className="space-y-3">
              {filteredParticipants.map((p) => {
                const sec = THIRTY_BUSINESS_SECTORS.find((s) => s.number === p.sectorNumber);
                return (
                  <div
                    key={p.id}
                    className="rounded-xl border border-[#1D3566] bg-[#0B1B3A] p-4"
                  >
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#8FA4CD]">
                          <span className="font-mono text-[#D9B471]">{p.entityType}</span>
                          <span>·</span>
                          <span>{p.country} ({p.cityOrHub})</span>
                          <span>·</span>
                          <span>Sector {String(p.sectorNumber).padStart(2, '0')}: {sec?.name}</span>
                        </div>
                        <h3 className="mt-1 font-editorial text-base font-semibold text-white">
                          {p.name}
                        </h3>
                      </div>
                      <div className="text-right text-[11px]">
                        <span
                          className={`inline-flex items-center gap-1 font-medium ${
                            p.verificationStatus === 'Verified (Evidence Reviewed)'
                              ? 'text-[#5CE0A8]'
                              : p.verificationStatus === 'Evidence Submitted'
                                ? 'text-[#D9B471]'
                                : 'text-[#8FA4CD]'
                          }`}
                        >
                          <ShieldCheck className="h-3.5 w-3.5" />
                          <span>{p.verificationStatus}</span>
                        </span>
                        <div className="text-[#8FA4CD]">{p.privacyLevel}</div>
                      </div>
                    </div>

                    <p className="mt-2 text-xs text-[#D5E1F5]">{p.summary}</p>
                    <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[#A7B9DC]">
                      <span>Services: <strong className="text-white">{p.services.join(', ')}</strong></span>
                      {p.products.length > 0 && (
                        <span>Products: <strong className="text-[#3EECE7]">{p.products.join(', ')}</strong></span>
                      )}
                    </div>
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#13254B] pt-2 text-[11px] text-[#8FA4CD]">
                      <span>Evidence Note: {p.verificationEvidenceNote}</span>
                      {p.verificationStatus !== 'Verified (Evidence Reviewed)' && (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onVerifyParticipant(p.id, 'approve', p.verificationEvidenceNote)}
                            className="rounded border border-[#5CE0A8]/50 bg-[#060F22] px-2.5 py-1 text-[11px] font-medium text-[#5CE0A8] hover:bg-[#5CE0A8]/10"
                            title={actorRole === 'verifier' || actorRole === 'finance_admin' ? 'Approve verification evidence' : 'Requires Verifier role (RBAC protected)'}
                          >
                            Approve Evidence ({actorRole === 'verifier' || actorRole === 'finance_admin' ? 'Allowed' : 'RBAC Check'})
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Participant Registration Form */}
          <aside className="rounded-xl border border-[#D9B471]/40 bg-[#0B1B3A] p-5 xl:col-span-4 h-fit">
            <h2 className="font-editorial text-base font-semibold text-white">
              Register Participant or Organization
            </h2>
            <p className="mt-1 text-xs text-[#A7B9DC]">
              Supports all 13 participant categories. Regulated services require verification review before public qualification.
            </p>
            <form onSubmit={handleRegisterSubmit} className="mt-4 space-y-3">
              <div>
                <label className="block text-[11px] text-[#A7B9DC]">Legal / Public Name *</label>
                <input
                  required
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder="e.g., Alpine Robotics Export GmbH"
                  className="mt-1 w-full rounded-lg border border-[#1D3566] bg-[#060F22] px-3 py-2 text-xs text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] text-[#A7B9DC]">Entity Type</label>
                  <select
                    value={regType}
                    onChange={(e) => setRegType(e.target.value as BusinessEntityType)}
                    className="mt-1 w-full rounded-lg border border-[#1D3566] bg-[#060F22] px-2.5 py-2 text-xs text-white"
                  >
                    {ENTITY_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-[#A7B9DC]">Country *</label>
                  <input
                    required
                    value={regCountry}
                    onChange={(e) => setRegCountry(e.target.value)}
                    placeholder="e.g., Japan"
                    className="mt-1 w-full rounded-lg border border-[#1D3566] bg-[#060F22] px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] text-[#A7B9DC]">Primary Sector (1–30)</label>
                <select
                  value={regSector}
                  onChange={(e) => setRegSector(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-[#1D3566] bg-[#060F22] px-2.5 py-2 text-xs text-white"
                >
                  {THIRTY_BUSINESS_SECTORS.map((s) => (
                    <option key={s.number} value={s.number}>
                      {String(s.number).padStart(2, '0')} · {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] text-[#A7B9DC]">City / Operating Hub</label>
                  <input
                    value={regCity}
                    onChange={(e) => setRegCity(e.target.value)}
                    placeholder="Osaka / Remote"
                    className="mt-1 w-full rounded-lg border border-[#1D3566] bg-[#060F22] px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#A7B9DC]">Directory Privacy</label>
                  <select
                    value={regPrivacy}
                    onChange={(e) => setRegPrivacy(e.target.value as 'Public Directory' | 'Verified Members Only')}
                    className="mt-1 w-full rounded-lg border border-[#1D3566] bg-[#060F22] px-2.5 py-2 text-xs text-white"
                  >
                    <option value="Public Directory">Public Directory</option>
                    <option value="Verified Members Only">Verified Members Only</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-[11px] text-[#A7B9DC]">Services Offered (comma-separated)</label>
                <input
                  value={regServices}
                  onChange={(e) => setRegServices(e.target.value)}
                  placeholder="OEM Assembly, Export Compliance"
                  className="mt-1 w-full rounded-lg border border-[#1D3566] bg-[#060F22] px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#A7B9DC]">Products (optional, comma-separated)</label>
                <input
                  value={regProducts}
                  onChange={(e) => setRegProducts(e.target.value)}
                  placeholder="Precision Actuator Kit"
                  className="mt-1 w-full rounded-lg border border-[#1D3566] bg-[#060F22] px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#A7B9DC]">Verification Evidence Reference</label>
                <input
                  value={regEvidence}
                  onChange={(e) => setRegEvidence(e.target.value)}
                  placeholder="Company registry # / ISO cert / license ID"
                  className="mt-1 w-full rounded-lg border border-[#1D3566] bg-[#060F22] px-3 py-2 text-xs text-white"
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-[#A7B9DC]">
                <input
                  type="checkbox"
                  checked={regRegulated}
                  onChange={(e) => setRegRegulated(e.target.checked)}
                />
                <span>Declares regulated financial, legal, medical, or customs service eligibility</span>
              </label>
              <div>
                <label className="block text-[11px] text-[#A7B9DC]">Summary</label>
                <textarea
                  rows={2}
                  value={regSummary}
                  onChange={(e) => setRegSummary(e.target.value)}
                  placeholder="Brief capability and international trade profile..."
                  className="mt-1 w-full rounded-lg border border-[#1D3566] bg-[#060F22] px-3 py-2 text-xs text-white"
                />
              </div>
              <button
                type="submit"
                disabled={submittingReg}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#D9B471] px-4 py-2.5 text-xs font-semibold text-[#060F22] hover:bg-[#F0D6A0] disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{submittingReg ? 'Registering...' : 'Submit Directory Registration'}</span>
              </button>
            </form>
          </aside>
        </div>
      )}

      {/* TAB 3: SIX DIGITAL PREMISES & COMBINED PACKAGES */}
      {activeTab === 'premises' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {DIGITAL_PREMISE_TYPES.map((prem) => {
              const selected = premSelected.includes(prem.id);
              return (
                <div
                  key={prem.id}
                  className={`flex flex-col justify-between rounded-xl border p-4 transition-colors ${
                    selected
                      ? 'border-[#D9B471] bg-[#122650]/70'
                      : 'border-[#1D3566] bg-[#0B1B3A]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono text-[#D9B471]">
                        Type {prem.code} · {prem.includedSeats} seats
                      </span>
                      <span className="font-mono font-semibold tabular-nums text-white">
                        ${prem.baseMonthlyUsd}/mo
                      </span>
                    </div>
                    <h3 className="mt-1.5 font-editorial text-base font-semibold text-white">
                      {prem.name}
                    </h3>
                    <p className="mt-1 text-xs text-[#A7B9DC]">{prem.description}</p>
                    <ul className="mt-2.5 space-y-1 text-[11px] text-[#D5E1F5]">
                      {prem.capabilities.map((cap) => (
                        <li key={cap}>• {cap}</li>
                      ))}
                    </ul>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleTogglePremise(prem.id)}
                    className={`mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                      selected
                        ? 'bg-[#D9B471] text-[#060F22]'
                        : 'border border-[#1D3566] bg-[#060F22] text-white hover:border-[#D9B471]'
                    }`}
                  >
                    {selected ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Included in Combined Bundle</span>
                      </>
                    ) : (
                      <>
                        <Store className="h-3.5 w-3.5" />
                        <span>Add to Bundle</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <form
              onSubmit={handlePremiseSubmit}
              className="rounded-xl border border-[#D9B471]/40 bg-[#0B1B3A] p-5 xl:col-span-5"
            >
              <h3 className="font-editorial text-base font-semibold text-white">
                Combine Premises &amp; Configure Access Permissions
              </h3>
              <p className="mt-1 text-xs text-[#A7B9DC]">
                Combine any of the 6 premise types into one unified tenant package with multi-premise ({premisePreview.bundleDisc}%) and duration ({premisePreview.termDisc}%) adjustments.
              </p>
              <div className="mt-4 space-y-3">
                <div>
                  <label className="block text-[11px] text-[#A7B9DC]">Business / Member Name *</label>
                  <input
                    required
                    value={premOwner}
                    onChange={(e) => setPremOwner(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#1D3566] bg-[#060F22] px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#A7B9DC]">Bundle Label</label>
                  <input
                    value={premTitle}
                    onChange={(e) => setPremTitle(e.target.value)}
                    placeholder="e.g., Global HQ + Exhibition Pavilion"
                    className="mt-1 w-full rounded-lg border border-[#1D3566] bg-[#060F22] px-3 py-2 text-xs text-white"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] text-[#A7B9DC]">Primary Sector</label>
                    <select
                      value={premSector}
                      onChange={(e) => setPremSector(Number(e.target.value))}
                      className="mt-1 w-full rounded-lg border border-[#1D3566] bg-[#060F22] px-2.5 py-2 text-xs text-white"
                    >
                      {THIRTY_BUSINESS_SECTORS.map((s) => (
                        <option key={s.number} value={s.number}>{s.number}. {s.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#A7B9DC]">Duration Term</label>
                    <select
                      value={premDuration}
                      onChange={(e) => setPremDuration(Number(e.target.value) as 3 | 6 | 12 | 24)}
                      className="mt-1 w-full rounded-lg border border-[#1D3566] bg-[#060F22] px-2.5 py-2 text-xs text-white"
                    >
                      <option value={3}>3 Months (0% term disc.)</option>
                      <option value={6}>6 Months (-5%)</option>
                      <option value={12}>12 Months (-10%)</option>
                      <option value={24}>24 Months (-15%)</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] text-[#A7B9DC]">RBAC Access Roles (comma-separated)</label>
                  <input
                    value={premRoles}
                    onChange={(e) => setPremRoles(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#1D3566] bg-[#060F22] px-3 py-2 text-xs text-white"
                  />
                </div>
                <label className="flex items-center gap-2 text-xs text-[#A7B9DC]">
                  <input
                    type="checkbox"
                    checked={premAutoRenew}
                    onChange={(e) => setPremAutoRenew(e.target.checked)}
                  />
                  <span>Enable automatic renewal workflow with 30-day principal notice</span>
                </label>
                <div className="rounded-lg border border-[#1D3566] bg-[#060F22] p-3 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#8FA4CD]">Selected Premises ({premSelected.length}):</span>
                    <span className="font-mono text-white">${premisePreview.raw}/mo list</span>
                  </div>
                  <div className="mt-1 flex justify-between font-semibold">
                    <span className="text-[#D9B471]">Configured Package Fee:</span>
                    <span className="font-mono tabular-nums text-[#5CE0A8]">${premisePreview.monthly}/mo</span>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={submittingPrem}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#D9B471] px-4 py-2.5 text-xs font-semibold text-[#060F22] hover:bg-[#F0D6A0]"
                >
                  <Lock className="h-3.5 w-3.5" />
                  <span>{submittingPrem ? 'Provisioning...' : 'Provision Digital Premise Bundle'}</span>
                </button>
              </div>
            </form>

            <div className="rounded-xl border border-[#1D3566] bg-[#0B1B3A] p-5 xl:col-span-7">
              <h3 className="font-editorial text-base font-semibold text-white">
                Active Combined Digital Premises Register
              </h3>
              <div className="mt-3 space-y-3">
                {state.premises.map((h) => (
                  <div key={h.id} className="rounded-xl border border-[#1D3566] bg-[#060F22] p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="font-mono text-[11px] text-[#00B7B3]">
                          {h.ownerName} · {h.durationMonths} mo · {h.autoRenew ? 'Auto-Renew On' : 'Manual Renewal'}
                        </div>
                        <div className="mt-0.5 text-sm font-semibold text-white">{h.bundleTitle}</div>
                      </div>
                      <div className="text-right font-mono">
                        <div className="text-sm font-semibold tabular-nums text-[#D9B471]">
                          ${h.monthlyFeeUsd.toLocaleString('en-US')}/mo
                        </div>
                        <div className="text-[11px] text-[#5CE0A8]">{h.status}</div>
                      </div>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-[#A7B9DC]">
                      <span>
                        Included:{' '}
                        <strong className="text-white">
                          {h.premiseTypes
                            .map((id) => DIGITAL_PREMISE_TYPES.find((p) => p.id === id)?.name || id)
                            .join(' + ')}
                        </strong>
                      </span>
                      <span>·</span>
                      <span>RBAC Roles: {h.accessRoles.join(', ')}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
