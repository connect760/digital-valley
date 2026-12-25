import { lazy, Suspense, useEffect, useState, type ComponentProps, type ComponentType } from 'react';
import { CheckCircle2, Lock, X } from 'lucide-react';
import { AuthModal, DEMO_ACCOUNTS } from './components/AuthModal';
import { DashboardShell } from './components/DashboardShell';
import type { SkyBookingItem, SkyIncidentItem } from './components/GreatParkView';
import { LandingView } from './components/LandingView';
import type { ParkCreatorSubmission, ParkEventSubmission, ParkJobApplication } from './components/ParkOsView';
import { PARK_SHOP_UNITS } from './data/greatParkArchitecture';
import { INITIAL_APPLICATIONS, INITIAL_RETAIL_SPACES } from './data/retailSpaces';
import {
  buildAuditEvent,
  INITIAL_AUDIT_EVENTS,
  INITIAL_AUTONOMOUS_LEADS,
  INITIAL_NETWORK_INVITES,
  INITIAL_RETAIL_SIOS,
  INITIAL_SIO_SESSIONS,
  OPPORTUNITY_CATEGORY_LABELS,
  runAutonomousSioSweep,
  scoreRetailSioMatch,
  verifyAuditChain,
} from './data/sioNetwork';
import type {
  AuthSession,
  AutonomousLeadInvite,
  DashboardView,
  GenomeField,
  NetworkInviteCode,
  OpportunityCategory,
  RentalApplication,
  RetailClientSio,
  RetailSpaceUnit,
  RetailZone,
  SioAuditEvent,
  SioBusinessSession,
  SpaceStatus,
  SpaceTypeOption,
  TransitMode,
  UserRole,
  VerificationEvidenceStatus,
} from './types';
import { computePortfolioMetrics } from './utils/format';

function area<P extends object>(load: () => Promise<ComponentType<P>>) {
  const Area = lazy(() => load().then((component) => ({ default: component })));
  return (props: P) => (
    <Suspense
      fallback={<p role="status" className="p-10 text-center text-sm text-[#5C4D3A]">Opening this area of the Square…</p>}
    >
      <Area {...(props as ComponentProps<typeof Area>)} />
    </Suspense>
  );
}

// Each area of the Square is downloaded when a visitor opens it, so the landing page stays light.
const AdminControlPlaneView = area(() => import('./components/AdminControlPlaneView').then((m) => m.AdminControlPlaneView));
const ApplicationsView = area(() => import('./components/ApplicationsView').then((m) => m.ApplicationsView));
const CommerceSquare3DView = area(() => import('./components/CommerceSquare3DView').then((m) => m.CommerceSquare3DView));
const DistrictExperienceModal = area(() => import('./components/DistrictExperienceModal').then((m) => m.DistrictExperienceModal));
const GreatParkView = area(() => import('./components/GreatParkView').then((m) => m.GreatParkView));
const GrowthTechView = area(() => import('./components/GrowthTechView').then((m) => m.GrowthTechView));
const LegalNoticeView = area(() => import('./components/LegalNoticeView').then((m) => m.LegalNoticeView));
const MarketplaceView = area(() => import('./components/MarketplaceView').then((m) => m.MarketplaceView));
const MemberWorkspaceView = area(() => import('./components/MemberWorkspaceView').then((m) => m.MemberWorkspaceView));
const OfferSpaceDrawer = area(() => import('./components/OfferSpaceDrawer').then((m) => m.OfferSpaceDrawer));
const OfferSpaceView = area(() => import('./components/OfferSpaceView').then((m) => m.OfferSpaceView));
const OverviewView = area(() => import('./components/OverviewView').then((m) => m.OverviewView));
const ParkOsView = area(() => import('./components/ParkOsView').then((m) => m.ParkOsView));
const SioNetworkView = area(() => import('./components/SioNetworkView').then((m) => m.SioNetworkView));
const SpaceOrganizerView = area(() => import('./components/SpaceOrganizerView').then((m) => m.SpaceOrganizerView));
const WhitePaperView = area(() => import('./components/WhitePaperView').then((m) => m.WhitePaperView));

const AUTH_SESSION_STORAGE_KEY = 'dcs_pa_auth_session_v1';
const SPACES_STORAGE_KEY = 'dcs_pa_retail_spaces_v5';
const APPS_STORAGE_KEY = 'dcs_pa_retail_apps_v5';
const SIOS_STORAGE_KEY = 'dcs_pa_retail_sios_v5';
const SIO_SESSIONS_STORAGE_KEY = 'dcs_pa_sio_sessions_v5';
const SIO_LEADS_STORAGE_KEY = 'dcs_pa_sio_leads_v5';
const SIO_INVITES_STORAGE_KEY = 'dcs_pa_sio_invites_v5';
const SIO_AUDIT_STORAGE_KEY = 'dcs_pa_sio_audit_v5';
const PARK_SHOPS_STORAGE_KEY = 'dcs_pa_park_shops_v5';
const SKY_BOOKINGS_STORAGE_KEY = 'dcs_pa_sky_bookings_v5';
const SKY_INCIDENTS_STORAGE_KEY = 'dcs_pa_sky_incidents_v5';
const SAVED_SERVICES_STORAGE_KEY = 'dcs_pa_saved_services_v5';
const PARK_JOBS_STORAGE_KEY = 'dcs_pa_job_apps_v5';
const PARK_EVENTS_STORAGE_KEY = 'dcs_pa_events_v5';
const PARK_CREATORS_STORAGE_KEY = 'dcs_pa_creators_v5';

const PUBLIC_VIEWS: DashboardView[] = ['landing', 'white-paper', 'legal-notice', 'corridor-3d'];

const INITIAL_RESERVED_SHOP_CODES = PARK_SHOP_UNITS.filter((s) => s.defaultStatus === 'Reserved').map(
  (s) => s.code,
);

const INITIAL_SKY_BOOKINGS: SkyBookingItem[] = [
  {
    id: 'sky-bk-1',
    attractionId: 'tethered-balloon',
    attractionName: 'Tethered Panoramic Balloon',
    guestName: 'Elena Vance & Delegation',
    slotLabel: '17:30 – 18:30 Sunset Ridge',
    partySize: 4,
    environmentType: 'Controlled On-Park Zone',
    status: 'Confirmed',
  },
  {
    id: 'sky-bk-2',
    attractionId: 'virtual-paragliding-sim',
    attractionName: 'Virtual Paragliding Simulator',
    guestName: 'Planet America STEM Cohort',
    slotLabel: '14:00 – 15:00 Afternoon',
    partySize: 6,
    environmentType: 'Digital Valley Virtual Airspace',
    status: 'Confirmed',
  },
];

const INITIAL_SKY_INCIDENTS: SkyIncidentItem[] = [
  {
    id: 'inc-1',
    attractionName: 'Tethered Panoramic Balloon',
    severity: 'Operational Note',
    reportedBy: 'Kestrelith Safety Desk',
    summary: 'Daily anemometer calibration and triple-redundant tether winch test passed cleanly.',
    at: '2026-12-15 08:15',
  },
];

const INITIAL_PARK_JOBS: ParkJobApplication[] = [
  {
    id: 'job-init-1',
    categoryTitle: 'Botanical & Ecological Educators',
    applicantName: 'Dr. Soren Lindholm',
    email: 'soren.lindholm@example.org',
    portfolioOrNote: 'Hydrology & urban microclimate botany curriculum lead.',
    preferredModel: 'Project/cohort teaching + part-time residency',
    submittedAt: '2026-12-15',
  },
];

const INITIAL_EVENT_SUBMISSIONS: ParkEventSubmission[] = [
  {
    id: 'ev-init-1',
    organizerName: 'Aurelia Acoustic Quartet',
    eventTitle: 'Twilight String Recital at Meridian Helix Terrace',
    division: 'Performing Arts & Acoustic Amphitheater',
    preferredCadence: 'Weekly',
    accessType: 'Free Community',
    submittedAt: '2026-12-15',
  },
];

const INITIAL_CREATOR_SUBMISSIONS: ParkCreatorSubmission[] = [
  {
    id: 'cr-init-1',
    creatorName: 'Kaito Studio Collective',
    projectTitle: 'Bioluminescent Pond Reflections Kinetic Study',
    categoryName: 'Digital art workshops',
    ipAttested: true,
    submittedAt: '2026-12-15',
  },
];

function loadSaved<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as T;
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function extractStateAbbrev(district: string): string {
  const parts = district.split(',');
  const maybeCode = parts[parts.length - 1]?.trim().toUpperCase();
  if (maybeCode && /^[A-Z]{2}$/.test(maybeCode)) return maybeCode;
  return 'PA';
}

export default function App() {
  const [activeView, setActiveView] = useState<DashboardView>('landing');
  const [session, setSession] = useState<AuthSession | null>(() =>
    loadSaved<AuthSession | null>(AUTH_SESSION_STORAGE_KEY, null),
  );
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [offerDrawerOpen, setOfferDrawerOpen] = useState(false);
  const [offerDrawerPreset, setOfferDrawerPreset] = useState<SpaceTypeOption | undefined>(undefined);
  const [insideDistrictLetter, setInsideDistrictLetter] = useState<string | null>(null);
  const [insideOfficeNumber, setInsideOfficeNumber] = useState<string | null>(null);
  const [worldTransitMode, setWorldTransitMode] = useState<TransitMode>('orbit');
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null);
  const [spaces, setSpaces] = useState<RetailSpaceUnit[]>(() =>
    loadSaved(SPACES_STORAGE_KEY, INITIAL_RETAIL_SPACES),
  );
  const [applications, setApplications] = useState<RentalApplication[]>(() =>
    loadSaved(APPS_STORAGE_KEY, INITIAL_APPLICATIONS),
  );
  const [sios, setSios] = useState<RetailClientSio[]>(() =>
    loadSaved(SIOS_STORAGE_KEY, INITIAL_RETAIL_SIOS),
  );
  const [sioSessions, setSioSessions] = useState<SioBusinessSession[]>(() =>
    loadSaved(SIO_SESSIONS_STORAGE_KEY, INITIAL_SIO_SESSIONS),
  );
  const [leads, setLeads] = useState<AutonomousLeadInvite[]>(() =>
    loadSaved(SIO_LEADS_STORAGE_KEY, INITIAL_AUTONOMOUS_LEADS),
  );
  const [networkInvites, setNetworkInvites] = useState<NetworkInviteCode[]>(() =>
    loadSaved(SIO_INVITES_STORAGE_KEY, INITIAL_NETWORK_INVITES),
  );
  const [auditEvents, setAuditEvents] = useState<SioAuditEvent[]>(() =>
    loadSaved(SIO_AUDIT_STORAGE_KEY, INITIAL_AUDIT_EVENTS),
  );

  // Great Park & Digital OS State
  const [reservedShopCodes, setReservedShopCodes] = useState<string[]>(() =>
    loadSaved(PARK_SHOPS_STORAGE_KEY, INITIAL_RESERVED_SHOP_CODES),
  );
  const [skyWeatherAlertActive, setSkyWeatherAlertActive] = useState<boolean>(false);
  const [skyBookings, setSkyBookings] = useState<SkyBookingItem[]>(() =>
    loadSaved(SKY_BOOKINGS_STORAGE_KEY, INITIAL_SKY_BOOKINGS),
  );
  const [skyIncidents, setSkyIncidents] = useState<SkyIncidentItem[]>(() =>
    loadSaved(SKY_INCIDENTS_STORAGE_KEY, INITIAL_SKY_INCIDENTS),
  );
  const [savedServiceIds, setSavedServiceIds] = useState<string[]>(() =>
    loadSaved(SAVED_SERVICES_STORAGE_KEY, ['srv-01', 'srv-04']),
  );
  const [parkJobApps, setParkJobApps] = useState<ParkJobApplication[]>(() =>
    loadSaved(PARK_JOBS_STORAGE_KEY, INITIAL_PARK_JOBS),
  );
  const [eventSubmissions, setEventSubmissions] = useState<ParkEventSubmission[]>(() =>
    loadSaved(PARK_EVENTS_STORAGE_KEY, INITIAL_EVENT_SUBMISSIONS),
  );
  const [creatorSubmissions, setCreatorSubmissions] = useState<ParkCreatorSubmission[]>(() =>
    loadSaved(PARK_CREATORS_STORAGE_KEY, INITIAL_CREATOR_SUBMISSIONS),
  );

  const [autoSweepEnabled, setAutoSweepEnabled] = useState<boolean>(true);
  const [chainVerified, setChainVerified] = useState<boolean | null>(null);
  const [activeSioId, setActiveSioId] = useState<string>(INITIAL_RETAIL_SIOS[0].id);
  const [zoneShortcutFilter, setZoneShortcutFilter] = useState<'All' | RetailZone>('All');
  const [isLoading, setIsLoading] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    try {
      if (session) localStorage.setItem(AUTH_SESSION_STORAGE_KEY, JSON.stringify(session));
      else localStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
    } catch {}
  }, [session]);
  useEffect(() => {
    try { localStorage.setItem(SPACES_STORAGE_KEY, JSON.stringify(spaces)); } catch {}
  }, [spaces]);
  useEffect(() => {
    try { localStorage.setItem(APPS_STORAGE_KEY, JSON.stringify(applications)); } catch {}
  }, [applications]);
  useEffect(() => {
    try { localStorage.setItem(SIOS_STORAGE_KEY, JSON.stringify(sios)); } catch {}
  }, [sios]);
  useEffect(() => {
    try { localStorage.setItem(SIO_SESSIONS_STORAGE_KEY, JSON.stringify(sioSessions)); } catch {}
  }, [sioSessions]);
  useEffect(() => {
    try { localStorage.setItem(SIO_LEADS_STORAGE_KEY, JSON.stringify(leads)); } catch {}
  }, [leads]);
  useEffect(() => {
    try { localStorage.setItem(SIO_INVITES_STORAGE_KEY, JSON.stringify(networkInvites)); } catch {}
  }, [networkInvites]);
  useEffect(() => {
    try { localStorage.setItem(SIO_AUDIT_STORAGE_KEY, JSON.stringify(auditEvents)); } catch {}
  }, [auditEvents]);
  useEffect(() => {
    try { localStorage.setItem(PARK_SHOPS_STORAGE_KEY, JSON.stringify(reservedShopCodes)); } catch {}
  }, [reservedShopCodes]);
  useEffect(() => {
    try { localStorage.setItem(SKY_BOOKINGS_STORAGE_KEY, JSON.stringify(skyBookings)); } catch {}
  }, [skyBookings]);
  useEffect(() => {
    try { localStorage.setItem(SKY_INCIDENTS_STORAGE_KEY, JSON.stringify(skyIncidents)); } catch {}
  }, [skyIncidents]);
  useEffect(() => {
    try { localStorage.setItem(SAVED_SERVICES_STORAGE_KEY, JSON.stringify(savedServiceIds)); } catch {}
  }, [savedServiceIds]);
  useEffect(() => {
    try { localStorage.setItem(PARK_JOBS_STORAGE_KEY, JSON.stringify(parkJobApps)); } catch {}
  }, [parkJobApps]);
  useEffect(() => {
    try { localStorage.setItem(PARK_EVENTS_STORAGE_KEY, JSON.stringify(eventSubmissions)); } catch {}
  }, [eventSubmissions]);
  useEffect(() => {
    try { localStorage.setItem(PARK_CREATORS_STORAGE_KEY, JSON.stringify(creatorSubmissions)); } catch {}
  }, [creatorSubmissions]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 4600);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const metrics = computePortfolioMetrics(spaces);
  const pendingApplicationsCount = applications.filter(
    (a) => a.status === 'Pending Review' || a.status === 'Hold Placed',
  ).length;
  const activeSioCount = sios.filter((s) => s.status === 'active').length;
  const activeSio = sios.find((s) => s.id === activeSioId) || sios[0];

  const notify = (msg: string) => setToastMessage(msg);

  const appendAudit = (
    params: Omit<SioAuditEvent, 'seq' | 'hash' | 'at'>,
  ) => {
    setAuditEvents((prev) => [buildAuditEvent(prev, params), ...prev]);
    setChainVerified(null);
  };

  const handleResetDemo = () => {
    setIsLoading(true);
    window.setTimeout(() => {
      setSpaces(INITIAL_RETAIL_SPACES);
      setApplications(INITIAL_APPLICATIONS);
      setSios(INITIAL_RETAIL_SIOS);
      setSioSessions(INITIAL_SIO_SESSIONS);
      setLeads(INITIAL_AUTONOMOUS_LEADS);
      setNetworkInvites(INITIAL_NETWORK_INVITES);
      setAuditEvents(INITIAL_AUDIT_EVENTS);
      setReservedShopCodes(INITIAL_RESERVED_SHOP_CODES);
      setSkyWeatherAlertActive(false);
      setSkyBookings(INITIAL_SKY_BOOKINGS);
      setSkyIncidents(INITIAL_SKY_INCIDENTS);
      setSavedServiceIds(['srv-01', 'srv-04']);
      setParkJobApps(INITIAL_PARK_JOBS);
      setEventSubmissions(INITIAL_EVENT_SUBMISSIONS);
      setCreatorSubmissions(INITIAL_CREATOR_SUBMISSIONS);
      setAutoSweepEnabled(true);
      setChainVerified(null);
      setActiveSioId(INITIAL_RETAIL_SIOS[0].id);
      setZoneShortcutFilter('All');
      setIsLoading(false);
      notify('Restored Digital Commerce Square (10M sq. ft., 26 Districts, 70 Towers) & Aurelia Sanctuary Great Park (4M sq. ft., 100 Village Shops).');
    }, 320);
  };

  const handleInspectZone = (zone: RetailZone) => {
    setZoneShortcutFilter(zone);
    setActiveView('organizer');
  };

  const handleToggleOfferStatus = (unitId: string) => {
    setSpaces((prev) =>
      prev.map((unit) => {
        if (unit.id !== unitId) return unit;
        const nextStatus: SpaceStatus =
          unit.status === 'Offered' ? 'Organizing' : 'Offered';
        notify(
          `${unit.unitCode} moved to ${
            nextStatus === 'Offered' ? 'Offered (live in Marketplace)' : 'Organizing'
          }.`,
        );
        return { ...unit, status: nextStatus, updatedAt: '2026-12-15' };
      }),
    );
  };

  const handleSubdivideSpace = (
    unitId: string,
    suiteASqFt: number,
    suiteAStatus: SpaceStatus,
    suiteBStatus: SpaceStatus,
  ) => {
    setSpaces((prev) => {
      const target = prev.find((u) => u.id === unitId);
      if (!target) return prev;
      const suiteBSqFt = target.sqFt - suiteASqFt;
      if (suiteBSqFt <= 0) return prev;

      const ratio = suiteASqFt / target.sqFt;
      const frontageA = Math.max(10, Math.round(target.frontageFt * ratio));
      const frontageB = Math.max(10, target.frontageFt - frontageA);

      const suiteA: RetailSpaceUnit = {
        ...target,
        id: `${target.id}-a-${Date.now()}`,
        unitCode: `${target.unitCode}-A`,
        title: `${target.title} (Suite A)`,
        sqFt: suiteASqFt,
        frontageFt: frontageA,
        status: suiteAStatus,
        sioMandateNote: `Subdivided from ${target.unitCode} (${suiteASqFt.toLocaleString('en-US')} sq. ft. allocation).`,
        updatedAt: '2026-12-15',
      };

      const suiteB: RetailSpaceUnit = {
        ...target,
        id: `${target.id}-b-${Date.now()}`,
        unitCode: `${target.unitCode}-B`,
        title: `${target.title} (Suite B)`,
        sqFt: suiteBSqFt,
        frontageFt: frontageB,
        status: suiteBStatus,
        sioMandateNote: `Subdivided from ${target.unitCode} (${suiteBSqFt.toLocaleString('en-US')} sq. ft. allocation).`,
        updatedAt: '2026-12-15',
      };

      notify(
        `Subdivided ${target.unitCode} into ${suiteA.unitCode} (${suiteASqFt.toLocaleString('en-US')} sf) & ${suiteB.unitCode} (${suiteBSqFt.toLocaleString('en-US')} sf).`,
      );

      return prev.flatMap((u) => (u.id === unitId ? [suiteA, suiteB] : [u]));
    });
  };

  const handleUpdateSpace = (updated: RetailSpaceUnit) => {
    setSpaces((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
    notify(`Updated allocation terms for ${updated.unitCode}.`);
  };

  const handlePublishSpace = (newSpace: RetailSpaceUnit, reservationApp?: RentalApplication) => {
    const nextSpaces = [newSpace, ...spaces];
    setSpaces(nextSpaces);
    if (reservationApp) {
      setApplications((prev) => [reservationApp, ...prev]);
    }
    appendAudit({
      actor: session?.email || 'guest-concierge',
      subAgent: 'Orchestrator',
      layer: 'L6 Opportunity',
      action: 'OFFER_SPACE_CONFIGURED',
      decision: 'REQUIRE_APPROVAL',
      detail: `${newSpace.unitCode} (${newSpace.sqFt.toLocaleString('en-US')} sf) configured via 4-step drawer`,
    });
    setActiveView(
      session
        ? newSpace.status === 'Offered'
          ? 'marketplace'
          : 'organizer'
        : 'landing',
    );

    if (autoSweepEnabled && newSpace.status === 'Offered') {
      const currentActive = sios.find((s) => s.id === activeSioId) || sios[0];
      if (currentActive && currentActive.status === 'active') {
        const sweep = runAutonomousSioSweep({
          activeSio: currentActive,
          allSios: sios,
          offeredSpaces: nextSpaces.filter((u) => u.status === 'Offered'),
          existingLeads: leads,
          existingAudit: auditEvents,
        });
        if (sweep.newLeads.length > 0) {
          setLeads((prev) => [...sweep.newLeads, ...prev]);
        }
        if (sweep.newAuditEvents.length > 0) {
          setAuditEvents((prev) => [...sweep.newAuditEvents, ...prev]);
        }
        notify(
          reservationApp
            ? `${newSpace.unitCode} reserved & D-2 dossier queued for human review.`
            : `${newSpace.unitCode} published & SIO sweep queued ${sweep.newLeads.length} lead(s).`,
        );
        return;
      }
    }

    notify(
      reservationApp
        ? `${newSpace.unitCode} allocation dossier submitted for D-2 human review.`
        : `${newSpace.unitCode} (${newSpace.sqFt.toLocaleString('en-US')} sq. ft.) added to Digital Commerce Square.`,
    );
  };

  const handleOpenOfferDrawer = (preset?: SpaceTypeOption) => {
    setOfferDrawerPreset(preset);
    setOfferDrawerOpen(true);
  };

  const handleAuthenticated = (nextSession: AuthSession) => {
    setSession(nextSession);
    notify(`Signed in as ${nextSession.name} (${DEMO_ACCOUNTS[nextSession.role].label}).`);
    if (activeView === 'landing') {
      setActiveView(
        nextSession.role === 'super_admin' || nextSession.role === 'd2_reviewer'
          ? 'admin-control'
          : 'member-workspace',
      );
    }
  };

  const handleSwitchRole = (role: UserRole) => {
    const acct = DEMO_ACCOUNTS[role];
    setSession({
      userId: `usr-${role}`,
      name: acct.name,
      email: acct.email,
      role,
      organization: acct.organization,
      seatCode: acct.seatCode,
      mfaVerified: true,
      signedInAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    });
    notify(`Switched preview role to ${acct.label}.`);
  };

  const handleSignOut = () => {
    setSession(null);
    setActiveView('landing');
    notify('Signed out of the client portal.');
  };

  const handleUpdateEvidenceStatus = (
    applicationId: string,
    nextStatus: VerificationEvidenceStatus,
  ) => {
    setApplications((prev) =>
      prev.map((a) =>
        a.id === applicationId
          ? {
              ...a,
              evidenceStatus: nextStatus,
              d2Stage:
                nextStatus === 'Evidence Needed'
                  ? 'Evidence Needed'
                  : nextStatus === 'Verified'
                    ? a.status === 'Hold Placed'
                      ? 'Hold Placed'
                      : 'Ready'
                    : 'Pending D-2',
            }
          : a,
      ),
    );
    appendAudit({
      actor: session?.email || 'd2-reviewer',
      subAgent: 'Guardian',
      layer: 'L5 Trust & Guardian',
      action: 'EVIDENCE_STATUS_UPDATED',
      decision: nextStatus === 'Verified' ? 'ALLOW' : 'REQUIRE_APPROVAL',
      detail: `Application ${applicationId} evidence marked ${nextStatus}`,
    });
    notify(`Evidence status updated to ${nextStatus}.`);
  };

  const handleSubmitApplication = (app: RentalApplication) => {
    setApplications((prev) => [app, ...prev]);
    notify(`Rental application submitted for ${app.unitCode}. Queued in Applications & Leases.`);
  };

  const handleHoldApplication = (applicationId: string) => {
    const targetApp = applications.find((a) => a.id === applicationId);
    if (!targetApp) return;

    setApplications((prev) =>
      prev.map((a) =>
        a.id === applicationId ? { ...a, status: 'Hold Placed' } : a,
      ),
    );
    setSpaces((prev) =>
      prev.map((u) =>
        u.id === targetApp.unitId && u.status === 'Offered'
          ? { ...u, status: 'Reserved', updatedAt: '2026-12-15' }
          : u,
      ),
    );
    notify(`Hold placed on ${targetApp.unitCode} for ${targetApp.applicantBrand}.`);
  };

  const assignClientSioIfMissing = (app: RentalApplication, assignedUnitCode: string) => {
    const alreadyExists = sios.some(
      (s) => s.companyName.toLowerCase() === app.applicantBrand.toLowerCase(),
    );
    if (alreadyExists) return null;

    const stateCode = extractStateAbbrev(app.applicantDistrict);
    const seqNum = String(sios.length + 1).padStart(4, '0');
    const newSioCode = `GIP-SIO-US-${stateCode}-${seqNum}`;
    const newSio: RetailClientSio = {
      id: `sio-${Date.now()}`,
      sioCode: newSioCode,
      seatCode: `${stateCode}-1`,
      companyName: app.applicantBrand,
      ceoName: app.applicantName,
      stateCode,
      retailUnitCode: assignedUnitCode,
      retailSqFt: app.requestedSqFt,
      industryNaics: '452319',
      status: 'active',
      verified: true,
      summary: `operates ${app.requestedSqFt.toLocaleString('en-US')} sq. ft. in Digital Commerce Square (${assignedUnitCode}) for ${app.proposedUse}.`,
      capabilities: [
        app.proposedUse,
        'Digital Commerce Square global district presence',
        'institutional & luxury clienteling',
      ],
      offeringTags: [app.applicantBrand, 'Digital Commerce Square District A–Z flagship'],
      interestedIn: ['technology_collaboration', 'distribution', 'customer_acquisition', 'strategic_alliance'],
      seekingCapabilities: ['AI spatial clienteling & private wealth', 'multi-currency FX settlement rails', 'VIP vault & showroom concierge'],
      capacityNote: `${app.requestedSqFt.toLocaleString('en-US')} sq. ft. newly allocated in Digital Commerce Square (${app.termMonths} mo term)`,
      engagementModels: ['district flagship', 'private wealth & FX co-op'],
      certifications: ['GIP Verified Member', 'Digital Commerce Square District A–Z Tenant'],
      genome: [
        {
          id: `gf-init-1-${Date.now()}`,
          key: 'summary',
          section: 'organization',
          value: `${app.applicantBrand} operates ${app.requestedSqFt.toLocaleString('en-US')} sq. ft. in ${assignedUnitCode}: ${app.proposedUse}.`,
          level: 'L1',
          basis: 'declared',
          version: 1,
        },
        {
          id: `gf-init-2-${Date.now()}`,
          key: 'seeking_capabilities',
          section: 'intent',
          value: 'Institutional luxury clienteling, FX settlement connectivity, and cross-district SIP partners',
          level: 'L2',
          basis: 'declared',
          version: 1,
        },
      ],
      mandate: {
        version: 1,
        objectives: [`Grow ${app.applicantBrand} in Digital Commerce Square Districts A–Z using GIP SIO business matching & institutional tech`],
        categories: ['technology_collaboration', 'distribution', 'customer_acquisition', 'strategic_alliance'],
        infoBudgetLimit: 4,
        maxApproaches: 5,
        maxInboundPerDay: 10,
        approvedByCeo: app.applicantName,
        approvedAt: '2026-12-15',
      },
    };

    const updatedSios = [newSio, ...sios];
    setSios(updatedSios);
    setActiveSioId(newSio.id);

    if (autoSweepEnabled) {
      const sweep = runAutonomousSioSweep({
        activeSio: newSio,
        allSios: updatedSios,
        offeredSpaces: spaces.filter((u) => u.status === 'Offered'),
        existingLeads: leads,
        existingAudit: auditEvents,
      });
      if (sweep.newLeads.length > 0) {
        setLeads((prev) => [...sweep.newLeads, ...prev]);
      }
      if (sweep.newAuditEvents.length > 0) {
        setAuditEvents((prev) => [...sweep.newAuditEvents, ...prev]);
      }
    }

    return newSioCode;
  };

  const handleApproveApplication = (applicationId: string) => {
    const targetApp = applications.find((a) => a.id === applicationId);
    if (!targetApp) return;

    setApplications((prev) =>
      prev.map((a) =>
        a.id === applicationId ? { ...a, status: 'Approved' } : a,
      ),
    );

    let leasedCode = targetApp.unitCode;
    setSpaces((prev) => {
      const parentUnit = prev.find((u) => u.id === targetApp.unitId);
      if (!parentUnit) return prev;

      if (targetApp.requestedSqFt < parentUnit.sqFt && parentUnit.sqFt - targetApp.requestedSqFt >= 10000) {
        const remainingSqFt = parentUnit.sqFt - targetApp.requestedSqFt;
        const leasedRatio = targetApp.requestedSqFt / parentUnit.sqFt;
        const leasedFrontage = Math.max(10, Math.round(parentUnit.frontageFt * leasedRatio));
        const remainingFrontage = Math.max(10, parentUnit.frontageFt - leasedFrontage);
        leasedCode = `${parentUnit.unitCode}-L`;

        const leasedSuite: RetailSpaceUnit = {
          ...parentUnit,
          id: `${parentUnit.id}-leased-${Date.now()}`,
          unitCode: leasedCode,
          title: `${parentUnit.title} (${targetApp.applicantBrand})`,
          sqFt: targetApp.requestedSqFt,
          frontageFt: leasedFrontage,
          askingRatePerSqFtYr: targetApp.proposedRatePerSqFtYr,
          status: 'Leased',
          sioMandateNote: `Leased to ${targetApp.applicantBrand} (${targetApp.termMonths} mo).`,
          updatedAt: '2026-12-15',
        };

        const openRemainder: RetailSpaceUnit = {
          ...parentUnit,
          sqFt: remainingSqFt,
          frontageFt: remainingFrontage,
          status: 'Offered',
          sioMandateNote: `Remaining ${remainingSqFt.toLocaleString('en-US')} sq. ft. open after lease carve-out.`,
          updatedAt: '2026-12-15',
        };

        return prev.flatMap((u) =>
          u.id === parentUnit.id ? [leasedSuite, openRemainder] : [u],
        );
      }

      return prev.map((u) =>
        u.id === parentUnit.id
          ? {
              ...u,
              status: 'Leased',
              sioMandateNote: `Leased to ${targetApp.applicantBrand} (${targetApp.termMonths} mo).`,
              updatedAt: '2026-12-15',
            }
          : u,
      );
    });

    const assignedSioCode = assignClientSioIfMissing(targetApp, leasedCode);
    notify(
      assignedSioCode
        ? `Lease approved for ${targetApp.applicantBrand} & assigned verified SIO ${assignedSioCode}!`
        : `Lease approved for ${targetApp.applicantBrand} on ${targetApp.unitCode}.`,
    );
  };

  const handleDeclineApplication = (applicationId: string) => {
    const targetApp = applications.find((a) => a.id === applicationId);
    if (!targetApp) return;

    setApplications((prev) =>
      prev.map((a) =>
        a.id === applicationId ? { ...a, status: 'Declined' } : a,
      ),
    );

    if (targetApp.status === 'Hold Placed') {
      setSpaces((prev) =>
        prev.map((u) =>
          u.id === targetApp.unitId && u.status === 'Reserved'
            ? { ...u, status: 'Offered', updatedAt: '2026-12-15' }
            : u,
        ),
      );
    }

    notify(`Declined application from ${targetApp.applicantBrand}.`);
  };

  /* ---------------- SIO Network Handlers ---------------- */
  const handleToggleSioPause = (sioId: string) => {
    setSios((prev) =>
      prev.map((s) => {
        if (s.id !== sioId) return s;
        const nextStatus = s.status === 'active' ? 'paused' : 'active';
        notify(`${s.sioCode} is now ${nextStatus}.`);
        return { ...s, status: nextStatus };
      }),
    );
  };

  const handleAddGenomeField = (sioId: string, field: GenomeField) => {
    setSios((prev) =>
      prev.map((s) => {
        if (s.id !== sioId) return s;
        const existing = s.genome.find((f) => f.key === field.key);
        const updatedGenome = existing
          ? s.genome.map((f) =>
              f.key === field.key ? { ...field, version: f.version + 1 } : f,
            )
          : [field, ...s.genome];
        notify(`Saved ${field.key} at ${field.level} for ${s.sioCode}.`);
        return { ...s, genome: updatedGenome };
      }),
    );
  };

  const handleRemoveGenomeField = (sioId: string, fieldId: string) => {
    setSios((prev) =>
      prev.map((s) =>
        s.id === sioId
          ? { ...s, genome: s.genome.filter((f) => f.id !== fieldId) }
          : s,
      ),
    );
    notify('Removed Corporate Genome field.');
  };

  const handleStartSioSession = (
    initiatorId: string,
    responderId: string,
    category: OpportunityCategory,
    score: number,
    relation: 'complementary' | 'competitor',
  ) => {
    const initiator = sios.find((s) => s.id === initiatorId);
    const responder = sios.find((s) => s.id === responderId);
    if (!initiator || !responder) return;

    const newSess: SioBusinessSession = {
      id: `sess-${Date.now()}`,
      initiatorClientId: initiatorId,
      responderClientId: responderId,
      category,
      relation,
      score,
      state: 'briefed',
      infoBudgetUsed: ['seeking_capabilities'],
      updatedAt: '2026-12-15 14:45',
      messages: [
        {
          id: `msg-1-${Date.now()}`,
          fromSioCode: initiator.sioCode,
          fromName: `${initiator.companyName} SIO`,
          type: 'INTRODUCTION',
          maxLevel: 'L2',
          narrative: `I am ${initiator.companyName} SIO (${initiator.stateCode}), a verified GIP member operating under non-binding authority (D-2). We are exploring ${OPPORTUNITY_CATEGORY_LABELS[category]} synergies with ${responder.companyName}.`,
          disclosedKeys: ['summary', 'capabilities', 'seeking_capabilities'],
          sentAt: '2026-12-15 14:44',
        },
        {
          id: `msg-2-${Date.now()}`,
          fromSioCode: responder.sioCode,
          fromName: `${responder.companyName} SIO`,
          type: 'ANSWER',
          maxLevel: 'L2',
          narrative: `Verified response from ${responder.companyName} SIO: confirmed capability overlap (${responder.capabilities.slice(0, 2).join(', ')}). Match scored at ${score.toFixed(1)}/100; ready for CEO meeting decision.`,
          disclosedKeys: ['capacity'],
          sentAt: '2026-12-15 14:45',
        },
      ],
    };

    setSioSessions((prev) => [newSess, ...prev]);
    notify(`Verified SIO session opened between ${initiator.sioCode} & ${responder.sioCode}.`);
  };

  const handleLaunchMatchedSessionByCode = (
    initiatorId: string,
    responderSioCode: string,
    category: OpportunityCategory,
  ) => {
    const initiator = sios.find((s) => s.id === initiatorId);
    const responder = sios.find((s) => s.sioCode === responderSioCode);
    if (!initiator || !responder) {
      notify(`Peer ${responderSioCode} not found in current directory.`);
      return;
    }
    const match = scoreRetailSioMatch(initiator, responder, category);
    handleStartSioSession(initiator.id, responder.id, category, match.totalScore, match.relation);
    setActiveView('sio-network');
  };

  const handleApproveL3InSession = (sessionId: string) => {
    setSioSessions((prev) =>
      prev.map((sess) => {
        if (sess.id !== sessionId) return sess;
        return {
          ...sess,
          pendingL3Approved: true,
          messages: [
            ...sess.messages,
            {
              id: `msg-l3-${Date.now()}`,
              fromSioCode: 'CEO-GATE',
              fromName: 'CEO Explicit Approval',
              type: 'ANSWER',
              maxLevel: 'L3',
              narrative: `CEO approved release of L3 term (${sess.pendingL3Key}) to counterparty for this session only.`,
              disclosedKeys: sess.pendingL3Key ? [sess.pendingL3Key] : [],
              sentAt: '2026-12-15 14:46',
            },
          ],
        };
      }),
    );
    notify('Approved L3 disclosure for this verified session.');
  };

  const handleApproveSessionMeeting = (sessionId: string) => {
    setSioSessions((prev) =>
      prev.map((sess) =>
        sess.id === sessionId
          ? {
              ...sess,
              state: 'ceo_approved',
              messages: [
                ...sess.messages,
                {
                  id: `msg-meet-${Date.now()}`,
                  fromSioCode: 'CEO-GATE',
                  fromName: 'CEO Meeting Sign-Off',
                  type: 'CEO_APPROVED',
                  maxLevel: 'L2',
                  narrative: 'CEO approved direct executive meeting. Binding decisions stay human-to-human.',
                  disclosedKeys: [],
                  sentAt: '2026-12-15 14:47',
                },
              ],
            }
          : sess,
      ),
    );
    notify('Executive meeting approved by CEO.');
  };

  const handleHandoverToHumans = (sessionId: string) => {
    setSioSessions((prev) =>
      prev.map((sess) =>
        sess.id === sessionId ? { ...sess, state: 'handed_to_humans' } : sess,
      ),
    );
    appendAudit({
      actor: activeSioId,
      subAgent: 'Orchestrator',
      layer: 'L7 Exec Command',
      action: 'SESSION_HANDED_TO_HUMAN_EXECUTIVES',
      decision: 'ALLOW',
      detail: `Session ${sessionId} transitioned to human-to-human L4 contracting`,
    });
    notify('Session handed over to human executives for contracting.');
  };

  /* ---------------- Autonomous Background Sweep, Invites & Audit ---------------- */
  const handleToggleAutoSweep = () => {
    setAutoSweepEnabled((prev) => {
      const next = !prev;
      notify(
        next
          ? 'Always-on background SIO business matching enabled.'
          : 'Always-on background SIO sweep paused.',
      );
      return next;
    });
  };

  const handleRunSweepNow = () => {
    const currentActive = sios.find((s) => s.id === activeSioId) || sios[0];
    if (!currentActive) return;

    const sweep = runAutonomousSioSweep({
      activeSio: currentActive,
      allSios: sios,
      offeredSpaces: spaces.filter((u) => u.status === 'Offered'),
      existingLeads: leads,
      existingAudit: auditEvents,
    });

    if (sweep.newLeads.length > 0) {
      setLeads((prev) => [...sweep.newLeads, ...prev]);
    }
    if (sweep.newAuditEvents.length > 0) {
      setAuditEvents((prev) => [...sweep.newAuditEvents, ...prev]);
      setChainVerified(null);
    }

    notify(
      sweep.newLeads.length > 0
        ? `SIO sweep scanned ${sweep.scannedPeers} peers (${sweep.blockedCompetitors} competitor blocked) and queued ${sweep.newLeads.length} new lead(s).`
        : `SIO sweep scanned ${sweep.scannedPeers} peers (${sweep.blockedCompetitors} competitor blocked). All qualifying leads are already queued.`,
    );
  };

  const handleLeadDecision = (
    leadId: string,
    decision: 'Invite Sent' | 'Meeting Booked' | 'Declined',
  ) => {
    const targetLead = leads.find((l) => l.id === leadId);
    if (!targetLead) return;

    setLeads((prev) =>
      prev.map((l) => (l.id === leadId ? { ...l, status: decision } : l)),
    );

    const currentActive = sios.find((s) => s.id === targetLead.shopSioId) || sios[0];
    appendAudit({
      actor: currentActive?.sioCode || targetLead.shopSioId,
      subAgent: 'Guardian',
      layer: 'L7 Exec Command',
      action:
        decision === 'Declined'
          ? 'OWNER_DECLINED_LEAD'
          : decision === 'Invite Sent'
            ? 'OWNER_SENT_RELATIONSHIP_INVITE'
            : 'OWNER_BOOKED_EXEC_MEETING',
      decision: decision === 'Declined' ? 'DENY' : 'ALLOW',
      detail: `${targetLead.targetCompanyName} (${targetLead.targetSioCode}) marked ${decision}`,
    });

    if (decision === 'Meeting Booked' && targetLead.targetClientId) {
      const existing = sioSessions.find(
        (s) =>
          (s.initiatorClientId === targetLead.shopSioId &&
            s.responderClientId === targetLead.targetClientId) ||
          (s.responderClientId === targetLead.shopSioId &&
            s.initiatorClientId === targetLead.targetClientId),
      );
      if (!existing) {
        handleStartSioSession(
          targetLead.shopSioId,
          targetLead.targetClientId,
          targetLead.category,
          targetLead.fitScore,
          'complementary',
        );
      }
      return;
    }

    notify(
      decision === 'Invite Sent'
        ? `D-2 relationship invite dispatched to ${targetLead.targetCompanyName}.`
        : decision === 'Meeting Booked'
          ? `Executive meeting approved with ${targetLead.targetCompanyName}.`
          : `Declined lead from ${targetLead.targetCompanyName}.`,
    );
  };

  const handleCreateNetworkInvite = (params: {
    recipientCompany: string;
    recipientContact: string;
    targetUse: string;
  }) => {
    const currentActive = sios.find((s) => s.id === activeSioId) || sios[0];
    const randA = Math.random().toString(36).slice(2, 7).toUpperCase();
    const randB = Math.random().toString(36).slice(2, 7).toUpperCase();
    const code = `GIP-${randA}-${randB}`;

    const newInvite: NetworkInviteCode = {
      id: `inv-${Date.now()}`,
      code,
      recipientCompany: params.recipientCompany,
      recipientContact: params.recipientContact,
      targetUse: params.targetUse,
      invitedBySioCode: currentActive?.sioCode || 'GIP-SIO-US-IL-0001',
      status: 'Active Invite',
      createdAt: '2026-12-15',
    };

    setNetworkInvites((prev) => [newInvite, ...prev]);
    appendAudit({
      actor: newInvite.invitedBySioCode,
      subAgent: 'Writer',
      layer: 'L4 A2A Comm',
      action: 'NETWORK_INVITE_CODE_ISSUED',
      decision: 'ALLOW',
      detail: `Issued single-use GIP invite ${code} for ${params.recipientCompany}`,
    });
    notify(`Issued single-use GIP invite ${code} for ${params.recipientCompany}.`);
  };

  const handleWithdrawNetworkInvite = (inviteId: string) => {
    setNetworkInvites((prev) =>
      prev.map((inv) =>
        inv.id === inviteId ? { ...inv, status: 'Withdrawn' } : inv,
      ),
    );
    notify('Network invitation withdrawn.');
  };

  const handleVerifyAudit = () => {
    const ok = verifyAuditChain(auditEvents);
    setChainVerified(ok);
    notify(
      ok
        ? `Cryptographic chain verified across all ${auditEvents.length} audit records.`
        : 'Audit chain integrity mismatch detected.',
    );
  };

  /* ---------------- Great Park, Villages, Sky Adventure & Digital OS Handlers ---------------- */
  const handleToggleReserveShop = (code: string) => {
    setReservedShopCodes((prev) => {
      const exists = prev.includes(code);
      notify(
        exists
          ? `Released Commercial Village shop ${code} back to Available.`
          : `Reserved Commercial Village shop ${code} in Leasing Register.`,
      );
      return exists ? prev.filter((c) => c !== code) : [...prev, code];
    });
  };

  const handleToggleSkyWeatherAlert = () => {
    setSkyWeatherAlertActive((prev) => {
      const next = !prev;
      notify(
        next
          ? 'Wind Hold Advisory activated: outdoor Kestrelith aerial attractions paused; Indoor Skydiving & Virtual Airspace remain open.'
          : 'Weather advisory cleared: outdoor Kestrelith grounds resumed normal operation.',
      );
      return next;
    });
  };

  const handleAddSkyBooking = (booking: Omit<SkyBookingItem, 'id' | 'status'>) => {
    const isWeatherAffected =
      skyWeatherAlertActive &&
      booking.environmentType !== 'Digital Valley Virtual Airspace' &&
      booking.attractionId !== 'indoor-skydiving' &&
      booking.attractionId !== 'flight-aviation-centre' &&
      booking.attractionId !== 'observation-sky-tower';

    const newBooking: SkyBookingItem = {
      ...booking,
      id: `sky-bk-${Date.now()}`,
      status: isWeatherAffected ? 'Weather Advisory Hold' : 'Confirmed',
    };
    setSkyBookings((prev) => [newBooking, ...prev]);
    notify(
      isWeatherAffected
        ? `Saved ${booking.attractionName} slot on Weather Advisory Hold.`
        : `Confirmed Booking OS slot for ${booking.attractionName}.`,
    );
  };

  const handleAddSkyIncident = (incident: Omit<SkyIncidentItem, 'id' | 'at'>) => {
    const entry: SkyIncidentItem = {
      ...incident,
      id: `inc-${Date.now()}`,
      at: '2026-12-15 15:10',
    };
    setSkyIncidents((prev) => [entry, ...prev]);
    notify(`Logged ${incident.severity} event for ${incident.attractionName}.`);
  };

  const handleToggleSaveService = (serviceId: string) => {
    setSavedServiceIds((prev) => {
      const exists = prev.includes(serviceId);
      notify(exists ? 'Removed item from visitor itinerary.' : 'Saved service to visitor itinerary.');
      return exists ? prev.filter((id) => id !== serviceId) : [...prev, serviceId];
    });
  };

  const handleSubmitJobApplication = (app: Omit<ParkJobApplication, 'id' | 'submittedAt'>) => {
    setParkJobApps((prev) => [
      { ...app, id: `job-${Date.now()}`, submittedAt: '2026-12-15' },
      ...prev,
    ]);
    notify(`Submitted workforce application for ${app.categoryTitle}.`);
  };

  const handleSubmitEventProposal = (proposal: Omit<ParkEventSubmission, 'id' | 'submittedAt'>) => {
    setEventSubmissions((prev) => [
      { ...proposal, id: `ev-${Date.now()}`, submittedAt: '2026-12-15' },
      ...prev,
    ]);
    notify(`Event proposal "${proposal.eventTitle}" queued in Events OS.`);
  };

  const handleSubmitCreatorWork = (item: Omit<ParkCreatorSubmission, 'id' | 'submittedAt'>) => {
    setCreatorSubmissions((prev) => [
      { ...item, id: `cr-${Date.now()}`, submittedAt: '2026-12-15' },
      ...prev,
    ]);
    notify(`Original work "${item.projectTitle}" submitted to Creator OS.`);
  };

  const isPublicView = PUBLIC_VIEWS.includes(activeView);
  const seatsAllocatedCount = spaces.reduce((sum, u) => sum + (u.brandTarget || 1), 0);

  const authGateFallback = (
    <div className="mx-auto max-w-xl rounded-2xl border border-[#C19644]/40 bg-[#FAF5EA] p-8 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#C19644]/45 bg-[#FCFAF4] text-[#765211]">
        <Lock className="h-5 w-5" />
      </div>
      <h1 className="mt-4 font-editorial text-3xl font-semibold text-[#352B20]">
        Client Portal Sign-In Required
      </h1>
      <p className="mt-2 text-xs leading-relaxed text-[#5C4D3A]">
        Public visitors may explore the Showcase Landing page, 3D District, White Paper, and IP &amp;
        Legal Charter openly. Sign in with a preview role to access leasing, Dual-Ledger, Member, or
        Admin workspaces.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => setAuthModalOpen(true)}
          className="rounded-lg bg-[#D9B471] px-5 py-2.5 text-xs font-semibold text-[#352B20] hover:bg-[#F0D6A0]"
        >
          Sign In / Preview Roles
        </button>
        <button
          type="button"
          onClick={() => setActiveView('landing')}
          className="rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] px-4 py-2.5 text-xs font-medium text-[#352B20] hover:border-[#C19644]/60"
        >
          Back to Showcase
        </button>
      </div>
    </div>
  );

  const districtExperienceModal = (
    <DistrictExperienceModal
      open={Boolean(insideDistrictLetter)}
      districtLetter={insideDistrictLetter || 'A'}
      initialOfficeNumber={insideOfficeNumber}
      spaces={spaces}
      onSelectDistrict={(letter, office) => {
        setInsideDistrictLetter(letter);
        setInsideOfficeNumber(office ?? null);
      }}
      onClose={() => {
        setInsideDistrictLetter(null);
        setInsideOfficeNumber(null);
      }}
      onReserveDistrict={() => {
        setInsideDistrictLetter(null);
        setInsideOfficeNumber(null);
        handleOpenOfferDrawer('Flagship Showroom');
      }}
      onOpen3D={(mode) => {
        setInsideDistrictLetter(null);
        setInsideOfficeNumber(null);
        setWorldTransitMode(mode || 'walk');
        setActiveView('corridor-3d');
      }}
      onOpenMarketplace={() => {
        setInsideDistrictLetter(null);
        setInsideOfficeNumber(null);
        setActiveView('marketplace');
      }}
    />
  );

  if (activeView === 'landing') {
    return (
      <>
        <LandingView
          reservedShopsCount={reservedShopCodes.length}
          seatsAllocatedCount={Math.min(1000, seatsAllocatedCount)}
          onReserveSpace={(preset) => handleOpenOfferDrawer(preset)}
          onEnterDistrict={(letter, office) => {
            setInsideDistrictLetter(letter);
            setInsideOfficeNumber(office ?? null);
          }}
          onLaunch3DMode={(mode) => {
            setWorldTransitMode(mode);
            setActiveView('corridor-3d');
          }}
          onOpenAuth={() => setAuthModalOpen(true)}
          onNavigate={setActiveView}
          isAuthenticated={Boolean(session)}
        />
        <AuthModal
          open={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
          onAuthenticated={handleAuthenticated}
          onSubmitAccessRequest={(req) =>
            notify(`Access request logged for ${req.organization} (${req.name}).`)
          }
        />
        <OfferSpaceDrawer
          open={offerDrawerOpen}
          initialPreset={offerDrawerPreset}
          existingCount={spaces.length}
          onClose={() => setOfferDrawerOpen(false)}
          onPublishSpace={handlePublishSpace}
        />
        {districtExperienceModal}
        {toastMessage && (
          <div
            role="status"
            className="fixed bottom-5 right-5 z-50 flex max-w-md items-center gap-2.5 rounded-xl border border-[#C19644]/50 bg-[#FAF5EA] px-4 py-3 text-xs text-[#352B20] shadow-2xl"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#17635E]" />
            <span className="flex-1">{toastMessage}</span>
            <button
              type="button"
              onClick={() => setToastMessage(null)}
              className="text-[#5C4D3A] hover:text-[#352B20]"
              aria-label="Dismiss notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </>
    );
  }

  return (
    <DashboardShell
      activeView={activeView}
      onChangeView={setActiveView}
      totalSqFt={metrics.totalSqFt}
      offeredSqFt={metrics.offeredSqFt}
      activeSioCount={activeSioCount}
      pendingApplicationsCount={pendingApplicationsCount}
      onResetDemo={handleResetDemo}
      onOpenOfferDrawer={() => handleOpenOfferDrawer()}
      onOpenDistrictTour={(letter) => {
        setInsideDistrictLetter(letter || 'C');
        setInsideOfficeNumber(null);
      }}
      session={session}
      onOpenAuth={() => setAuthModalOpen(true)}
      onSignOut={handleSignOut}
      onSwitchRole={handleSwitchRole}
    >
      {!session && !isPublicView && authGateFallback}

      {session && activeView === 'member-workspace' && (
        <MemberWorkspaceView
          session={session}
          activeSio={activeSio}
          spaces={spaces}
          applications={applications}
          leads={leads}
          onLeadDecision={handleLeadDecision}
          onOpenReserveDrawer={() => handleOpenOfferDrawer()}
          onNavigate={setActiveView}
        />
      )}

      {session && activeView === 'admin-control' && (
        <AdminControlPlaneView
          session={session}
          spaces={spaces}
          applications={applications}
          auditEvents={auditEvents}
          chainVerified={chainVerified}
          onVerifyAudit={handleVerifyAudit}
          onHoldApplication={handleHoldApplication}
          onApproveApplication={handleApproveApplication}
          onUpdateEvidenceStatus={handleUpdateEvidenceStatus}
          onResetDemo={handleResetDemo}
          onOpenAuth={() => setAuthModalOpen(true)}
        />
      )}

      {session && activeView === 'overview' && (
        <OverviewView
          spaces={spaces}
          applications={applications}
          isLoading={isLoading}
          onNavigate={setActiveView}
          onInspectZone={handleInspectZone}
          onOpenOfferDrawer={() => handleOpenOfferDrawer()}
          onEnterDistrict={(letter) => setInsideDistrictLetter(letter)}
          onSelectApplication={(appId) => {
            setSelectedAppId(appId);
            setActiveView('applications');
          }}
        />
      )}

      {session && activeView === 'great-park' && (
        <GreatParkView
          reservedShopCodes={reservedShopCodes}
          onToggleReserveShop={handleToggleReserveShop}
          skyWeatherAlertActive={skyWeatherAlertActive}
          onToggleSkyWeatherAlert={handleToggleSkyWeatherAlert}
          skyBookings={skyBookings}
          onAddSkyBooking={handleAddSkyBooking}
          skyIncidents={skyIncidents}
          onAddSkyIncident={handleAddSkyIncident}
          onNavigate={setActiveView}
          onLaunchParkOs={() => setActiveView('park-os')}
        />
      )}

      {session && activeView === 'park-os' && (
        <ParkOsView
          memberIdentityLabel={`${activeSio?.sioCode || 'GIP-SIO-US-IL-0001'} (${activeSio?.companyName || 'GIP Member'})`}
          skyBookings={skyBookings}
          skyWeatherAlertActive={skyWeatherAlertActive}
          savedServiceIds={savedServiceIds}
          onToggleSaveService={handleToggleSaveService}
          jobApplications={parkJobApps}
          onSubmitJobApplication={handleSubmitJobApplication}
          eventSubmissions={eventSubmissions}
          onSubmitEventProposal={handleSubmitEventProposal}
          creatorSubmissions={creatorSubmissions}
          onSubmitCreatorWork={handleSubmitCreatorWork}
          onNavigate={setActiveView}
          onOpenOfferDrawer={() => handleOpenOfferDrawer()}
        />
      )}

      {session && activeView === 'organizer' && (
        <SpaceOrganizerView
          spaces={spaces}
          initialZoneFilter={zoneShortcutFilter}
          onClearInitialZoneFilter={() => setZoneShortcutFilter('All')}
          onToggleOfferStatus={handleToggleOfferStatus}
          onSubdivideSpace={handleSubdivideSpace}
          onUpdateSpace={handleUpdateSpace}
          onOpenOfferForm={() => handleOpenOfferDrawer()}
        />
      )}

      {session && activeView === 'offer' && (
        <OfferSpaceView
          existingCount={spaces.length}
          currentTotalSqFt={metrics.totalSqFt}
          onPublishSpace={handlePublishSpace}
          onCancel={() => setActiveView('organizer')}
        />
      )}

      {session && activeView === 'marketplace' && (
        <MarketplaceView
          spaces={spaces}
          onSubmitApplication={handleSubmitApplication}
          onEnterDistrict={(letter) => setInsideDistrictLetter(letter)}
        />
      )}

      {session && activeView === 'applications' && (
        <ApplicationsView
          applications={applications}
          initialSelectedId={selectedAppId}
          onClearSelectedId={() => setSelectedAppId(null)}
          onApproveApplication={handleApproveApplication}
          onHoldApplication={handleHoldApplication}
          onDeclineApplication={handleDeclineApplication}
          onUpdateEvidenceStatus={handleUpdateEvidenceStatus}
        />
      )}

      {session && activeView === 'sio-network' && (
        <SioNetworkView
          sios={sios}
          activeSioId={activeSioId}
          onSelectActiveSio={setActiveSioId}
          onToggleSioPause={handleToggleSioPause}
          onAddGenomeField={handleAddGenomeField}
          onRemoveGenomeField={handleRemoveGenomeField}
          sessions={sioSessions}
          onStartSioSession={handleStartSioSession}
          onApproveL3InSession={handleApproveL3InSession}
          onApproveSessionMeeting={handleApproveSessionMeeting}
          onHandoverToHumans={handleHandoverToHumans}
          onOpenGrowthPrompting={() => setActiveView('growth-tech')}
          leads={leads}
          autoSweepEnabled={autoSweepEnabled}
          onToggleAutoSweep={handleToggleAutoSweep}
          onRunSweepNow={handleRunSweepNow}
          onLeadDecision={handleLeadDecision}
          networkInvites={networkInvites}
          onCreateNetworkInvite={handleCreateNetworkInvite}
          onWithdrawNetworkInvite={handleWithdrawNetworkInvite}
          auditEvents={auditEvents}
          chainVerified={chainVerified}
          onVerifyAudit={handleVerifyAudit}
        />
      )}

      {session && activeView === 'growth-tech' && (
        <GrowthTechView
          sios={sios}
          activeSioId={activeSioId}
          onSelectActiveSio={setActiveSioId}
          onLaunchMatchedSession={handleLaunchMatchedSessionByCode}
        />
      )}

      {activeView === 'corridor-3d' && (
        <CommerceSquare3DView
          spaces={spaces}
          sios={sios}
          sessions={sioSessions}
          leads={leads}
          initialTransitMode={worldTransitMode}
          onTransitModeChange={setWorldTransitMode}
          onEnterDistrict={(letter) => {
            setInsideDistrictLetter(letter);
            setInsideOfficeNumber(null);
          }}
          onNavigate={setActiveView}
          onInspectZone={handleInspectZone}
          onSelectSio={setActiveSioId}
        />
      )}

      {activeView === 'legal-notice' && (
        <LegalNoticeView onNavigate={setActiveView} />
      )}

      {activeView === 'white-paper' && (
        <WhitePaperView onNavigate={setActiveView} />
      )}

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={handleAuthenticated}
        onSubmitAccessRequest={(req) =>
          notify(`Access request logged for ${req.organization} (${req.name}).`)
        }
      />

      <OfferSpaceDrawer
        open={offerDrawerOpen}
        initialPreset={offerDrawerPreset}
        existingCount={spaces.length}
        onClose={() => setOfferDrawerOpen(false)}
        onPublishSpace={handlePublishSpace}
      />
      {districtExperienceModal}

      {/* Confirmation Toast */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 flex max-w-md items-center gap-2.5 rounded-xl border border-[#C19644]/50 bg-[#FAF5EA] px-4 py-3 text-xs text-[#352B20] shadow-2xl"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#17635E]" />
          <span className="flex-1">{toastMessage}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="text-[#5C4D3A] hover:text-[#352B20]"
            aria-label="Dismiss notification"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </DashboardShell>
  );
}
