import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bike,
  Building2,
  DoorOpen,
  Footprints,
  MapPin,
  Pause,
  Play,
  Search,
  Sparkles,
  Store,
  Waves,
  X,
} from 'lucide-react';
import aerialTwilightImg from '../assets/images/dcs_aerial_twilight_1797837773871.webp';
import coutureMotorcadeEsplanadeImg from '../assets/images/district_c_vip_esplanade_1797838466781.webp';
import couturePromenadeImg from '../assets/images/dcs_couture_promenade_clean_1797837849990.webp';
import coutureSalonImg from '../assets/images/dcs_couture_salon_interior_1797838030066.webp';
import grandSovereignPromenadeImg from '../assets/images/grand_sovereign_promenade_1797838170107.webp';
import horologyLoungeImg from '../assets/images/dcs_horology_lounge_interior_1797838030632.webp';
import luxuryArrivalImg from '../assets/images/dcs_luxury_arrival_1797837832760.webp';
import promenadeWaterfallsImg from '../assets/images/dcs_promenade_waterfalls_1797837775502.webp';
import {
  buildSuitesForDistrict,
  parseOfficeCodeToDistrict,
  type DistrictSuiteItem,
  type DistrictSuiteKind,
} from '../data/districtSuites';
import type { RetailSpaceUnit, TransitMode } from '../types';
import { formatCurrency, formatSqFt, getMonthlyRent } from '../utils/format';

interface DistrictExperienceModalProps {
  open: boolean;
  districtLetter: string;
  initialOfficeNumber?: string | null;
  spaces: RetailSpaceUnit[];
  onSelectDistrict: (letter: string, officeNumber?: string | null) => void;
  onClose: () => void;
  onReserveDistrict: (letter: string, officeNumber?: string | null) => void;
  onOpen3D: (mode?: TransitMode) => void;
  onOpenMarketplace?: () => void;
}

const ALL_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

const SCENE_GALLERY = [
  {
    id: 'grand',
    label: 'Grand Promenade',
    src: grandSovereignPromenadeImg,
    eyebrow: 'Golden-Hour Sovereign Commerce Promenade',
    caption: 'Symmetrical sky-bridge waterfalls, Aurelia domes, bespoke landaulets & hypercars, and international buyers.',
  },
  {
    id: 'motorcade',
    label: 'VIP Motorcade',
    src: coutureMotorcadeEsplanadeImg,
    eyebrow: 'Valet Esplanade & Couture Arrival',
    caption: 'Impeccably dressed women executives greeting companions beside coachbuilt landaulets & turquoise cascades.',
  },
  {
    id: 'salon',
    label: 'Atrium Salon',
    src: coutureSalonImg,
    eyebrow: 'Double-Height Flagship Atrium',
    caption: 'Champagne-brass arches, glass footbridge over turquoise water & poised couture clientele.',
  },
  {
    id: 'lounge',
    label: 'Sky Lounge',
    src: horologyLoungeImg,
    eyebrow: 'Private Observation Salon',
    caption: 'Curved floor-to-ceiling glazing overlooking twilight waterfalls & Aurelia Sanctuary domes.',
  },
  {
    id: 'promenade',
    label: 'Walk',
    src: couturePromenadeImg,
    eyebrow: 'Runway Promenade & Park Walk',
    caption: 'Stylish international guests strolling past brass espresso carts, sculptures & water terraces.',
  },
  {
    id: 'arrival',
    label: 'Arrival',
    src: luxuryArrivalImg,
    eyebrow: 'Valet & Motorcade Boulevard',
    caption: 'Bespoke grand tourers & chauffeur sedans arriving beside warm-lit flagship colonnades.',
  },
  {
    id: 'waterfalls',
    label: 'Waterfalls',
    src: promenadeWaterfallsImg,
    eyebrow: 'Sky-Bridge Water Choreography',
    caption: 'Multi-tiered cascading curtains & edge-lit laminar channels tracing travertine walkways.',
  },
  {
    id: 'aerial',
    label: 'Aerial',
    src: aerialTwilightImg,
    eyebrow: 'Symmetrical Masterplan View',
    caption: 'Twin West A–M & East N–Z skyline framing the central turquoise promenade.',
  },
] as const;

function defaultSceneForLetter(letter: string): number {
  const code = letter.charCodeAt(0) - 65;
  return code % 6; // cycles grand, motorcade, salon, lounge, walk, arrival
}

export function DistrictExperienceModal({
  open,
  districtLetter,
  initialOfficeNumber = null,
  spaces,
  onSelectDistrict,
  onClose,
  onReserveDistrict,
  onOpen3D,
  onOpenMarketplace,
}: DistrictExperienceModalProps) {
  const [sceneIdx, setSceneIdx] = useState<number>(() => defaultSceneForLetter(districtLetter));
  const [visitMode, setVisitMode] = useState<'still' | 'walk' | 'carpet' | 'ebike'>('walk');
  const [tourPlaying, setTourPlaying] = useState<boolean>(true);
  const [tourPhase, setTourPhase] = useState<number>(0);
  const [carpetAlt, setCarpetAlt] = useState<number>(22);
  const [activeOfficeNumber, setActiveOfficeNumber] = useState<string | null>(initialOfficeNumber);
  const [suiteFilter, setSuiteFilter] = useState<'All' | DistrictSuiteKind>('All');
  const [officeQuery, setOfficeQuery] = useState<string>('');
  const [jumpNotice, setJumpNotice] = useState<string | null>(null);

  const districtUnit = useMemo(() => {
    return (
      spaces.find((s) => s.districtLetter.toUpperCase() === districtLetter.toUpperCase()) ||
      spaces[0]
    );
  }, [spaces, districtLetter]);

  const suites = useMemo(() => {
    if (!districtUnit) return [];
    return buildSuitesForDistrict(districtLetter, districtUnit);
  }, [districtLetter, districtUnit]);

  const activeSuite = useMemo<DistrictSuiteItem | null>(() => {
    if (!activeOfficeNumber) return null;
    return suites.find((s) => s.officeNumber.toUpperCase() === activeOfficeNumber.toUpperCase()) || null;
  }, [suites, activeOfficeNumber]);

  useEffect(() => {
    if (initialOfficeNumber && initialOfficeNumber.toUpperCase().startsWith(districtLetter.toUpperCase())) {
      setActiveOfficeNumber(initialOfficeNumber.toUpperCase());
      const target = suites.find((s) => s.officeNumber === initialOfficeNumber.toUpperCase());
      if (target) {
        const idx = SCENE_GALLERY.findIndex((g) => g.id === target.sceneId);
        if (idx >= 0) setSceneIdx(idx);
      }
      setVisitMode('walk');
      setTourPlaying(true);
    } else {
      setActiveOfficeNumber(null);
      setSceneIdx(defaultSceneForLetter(districtLetter));
    }
    setJumpNotice(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [districtLetter, initialOfficeNumber]);

  useEffect(() => {
    if (!open || !tourPlaying || visitMode === 'still') return;
    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.08);
      last = now;
      const rate = visitMode === 'walk' ? 0.52 : visitMode === 'ebike' ? 1.15 : 0.78;
      setTourPhase((p) => (p + dt * rate) % (Math.PI * 20));
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [open, tourPlaying, visitMode]);

  const letterIdx = Math.max(0, ALL_LETTERS.indexOf(districtLetter.toUpperCase()));
  const prevLetter = ALL_LETTERS[(letterIdx + 25) % 26];
  const nextLetter = ALL_LETTERS[(letterIdx + 1) % 26];

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (e.key === 'Escape') {
        if (activeOfficeNumber) setActiveOfficeNumber(null);
        else onClose();
      }
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowLeft') onSelectDistrict(prevLetter, null);
      if (e.key === 'ArrowRight') onSelectDistrict(nextLetter, null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose, onSelectDistrict, prevLetter, nextLetter, activeOfficeNumber]);

  if (!open || !districtUnit) return null;

  const side = letterIdx < 13 ? 'West Concourse' : 'East Concourse';
  const scene = SCENE_GALLERY[sceneIdx] || SCENE_GALLERY[0];
  const monthly = getMonthlyRent(districtUnit.sqFt, districtUnit.askingRatePerSqFtYr);

  const handleWalkIntoSuite = (suite: DistrictSuiteItem) => {
    setActiveOfficeNumber(suite.officeNumber);
    const idx = SCENE_GALLERY.findIndex((g) => g.id === suite.sceneId);
    if (idx >= 0) setSceneIdx(idx);
    setVisitMode('walk');
    setTourPlaying(true);
    setJumpNotice(`Entered ${suite.officeNumber} · ${suite.name}`);
  };

  const handleOfficeJump = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = officeQuery.trim();
    if (!raw) return;

    const parsed = parseOfficeCodeToDistrict(raw);
    if (parsed.districtLetter) {
      if (parsed.districtLetter !== districtLetter.toUpperCase()) {
        onSelectDistrict(parsed.districtLetter, parsed.officeNumber);
        setOfficeQuery('');
        return;
      }
      if (parsed.officeNumber) {
        const match = suites.find((s) => s.officeNumber === parsed.officeNumber);
        if (match) {
          handleWalkIntoSuite(match);
          setOfficeQuery('');
          return;
        }
        setJumpNotice(`Suite ${parsed.officeNumber} not found. Valid suffixes: 101–103, 201–203, 301–302.`);
        return;
      }
    }

    const q = raw.toLowerCase();
    const found = suites.find(
      (s) =>
        s.officeNumber.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        s.kind.toLowerCase().includes(q),
    );
    if (found) {
      handleWalkIntoSuite(found);
      setOfficeQuery('');
    } else {
      setJumpNotice(`No showroom or office matching "${raw}" in District ${districtLetter}. Try A-101, N-201, or "Horology".`);
    }
  };

  const filteredSuites =
    suiteFilter === 'All' ? suites : suites.filter((s) => s.kind === suiteFilter);

  const activeSuiteIdx = activeSuite ? suites.findIndex((s) => s.id === activeSuite.id) : -1;
  const prevSuite = activeSuiteIdx >= 0 ? suites[(activeSuiteIdx + suites.length - 1) % suites.length] : null;
  const nextSuite = activeSuiteIdx >= 0 ? suites[(activeSuiteIdx + 1) % suites.length] : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#FFFEFA]/95 p-3 sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Inside District ${districtLetter}`}
    >
      <div
        className="flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[#C19644]/45 bg-[#FCFAF4] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar with Instant A-Z Jump Strip */}
        <div className="border-b border-[#DDCDAA] bg-[#FCFAF4] px-5 py-3.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#C19644]/70 bg-[#F3E9D3] font-editorial text-lg font-bold text-[#765211]">
                {districtLetter}
              </span>
              <div className="min-w-0">
                <div className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-[#17635E]">
                  {side} · District {districtLetter} Experience Tour
                </div>
                <h2 className="truncate font-editorial text-xl font-semibold text-[#352B20] sm:text-2xl">
                  {districtUnit.title}
                </h2>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => onSelectDistrict(prevLetter)}
                className="inline-flex items-center gap-1 rounded-lg border border-[#DDCDAA] bg-[#FAF5EA] px-2.5 py-1.5 font-mono text-[10px] text-[#352B20] hover:border-[#C19644]"
                aria-label={`Previous District ${prevLetter}`}
              >
                <ArrowLeft className="h-3 w-3" />
                <span className="hidden sm:inline">{prevLetter}</span>
              </button>
              <button
                type="button"
                onClick={() => onSelectDistrict(nextLetter)}
                className="inline-flex items-center gap-1 rounded-lg border border-[#DDCDAA] bg-[#FAF5EA] px-2.5 py-1.5 font-mono text-[10px] text-[#352B20] hover:border-[#C19644]"
                aria-label={`Next District ${nextLetter}`}
              >
                <span className="hidden sm:inline">{nextLetter}</span>
                <ArrowRight className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1.5 text-[#5C4D3A] hover:bg-[#FAF5EA] hover:text-[#352B20]"
                aria-label="Close district tour"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* 26-Letter Quick Jump Strip */}
          <div className="mt-3 flex items-center gap-1 overflow-x-auto pb-0.5">
            {ALL_LETTERS.map((l, idx) => {
              const active = l === districtLetter.toUpperCase();
              const isWest = idx < 13;
              return (
                <button
                  key={l}
                  type="button"
                  onClick={() => onSelectDistrict(l, null)}
                  className={`h-6 min-w-6 shrink-0 rounded font-mono text-[10px] font-semibold transition-colors ${
                    active
                      ? isWest
                        ? 'bg-[#D9B471] text-[#352B20]'
                        : 'bg-[#F1D18A] text-[#352B20]'
                      : 'border border-[#DDCDAA]/80 bg-[#FAF5EA] text-[#5C4D3A] hover:border-[#C19644]/60 hover:text-[#352B20]'
                  }`}
                >
                  {l}
                </button>
              );
            })}
          </div>

          {/* Direct Office # / Showroom Walk-In Navigator */}
          <div className="mt-2.5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <form onSubmit={handleOfficeJump} className="flex flex-1 items-center gap-2 max-w-md">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5C4D3A]" />
                <input
                  type="text"
                  value={officeQuery}
                  onChange={(e) => setOfficeQuery(e.target.value)}
                  placeholder={`Enter office # (e.g. ${districtLetter}-101, N-201) or showroom...`}
                  className="w-full rounded-lg border border-[#DDCDAA] bg-[#FAF5EA] py-1.5 pl-8 pr-3 font-mono text-[11px] text-[#352B20] placeholder:text-[#5C4D3A] focus:border-[#C19644] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#D9B471] px-3 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-[#352B20] hover:bg-[#F0D6A0]"
              >
                <DoorOpen className="h-3.5 w-3.5" />
                <span>Walk In</span>
              </button>
            </form>

            {/* Breadcrumb & Active Suite Step Controls */}
            <div className="flex flex-wrap items-center gap-2 font-mono text-[10px]">
              <button
                type="button"
                onClick={() => setActiveOfficeNumber(null)}
                className={`hover:text-[#352B20] ${activeSuite ? 'text-[#5C4D3A] underline underline-offset-2' : 'text-[#765211] font-semibold'}`}
              >
                District {districtLetter} Corridor
              </button>
              {activeSuite && (
                <>
                  <span className="text-[#7A6A54]">/</span>
                  <span className="font-semibold text-[#17635E]">
                    {activeSuite.officeNumber} · {activeSuite.kind}
                  </span>
                  {prevSuite && nextSuite && (
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleWalkIntoSuite(prevSuite)}
                        className="rounded border border-[#DDCDAA] bg-[#FAF5EA] px-1.5 py-0.5 text-[#5C4D3A] hover:border-[#C19644] hover:text-[#352B20]"
                        title={`Walk to ${prevSuite.officeNumber}`}
                      >
                        &larr; {prevSuite.officeNumber}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleWalkIntoSuite(nextSuite)}
                        className="rounded border border-[#DDCDAA] bg-[#FAF5EA] px-1.5 py-0.5 text-[#5C4D3A] hover:border-[#C19644] hover:text-[#352B20]"
                        title={`Walk to ${nextSuite.officeNumber}`}
                      >
                        {nextSuite.officeNumber} &rarr;
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
          {jumpNotice && (
            <div className="mt-1.5 font-mono text-[10px] text-[#17635E]">{jumpNotice}</div>
          )}
        </div>

        {/* Scrollable Editorial Interior */}
        <div className="flex-1 overflow-y-auto">
          {/* Hero Interior Visual with Live Walk / Magic Carpet / E-Bike Motion */}
          <div className="relative h-[300px] w-full overflow-hidden bg-[#FCFAF4] sm:h-[410px]">
            {(() => {
              const panX =
                visitMode === 'still'
                  ? 0
                  : Math.sin(tourPhase * (visitMode === 'ebike' ? 1.0 : 0.65)) *
                    (visitMode === 'ebike' ? 5.5 : visitMode === 'carpet' ? 4.2 : 2.6);
              const bobY =
                visitMode === 'walk'
                  ? Math.abs(Math.sin(tourPhase * 2.6)) * 1.1
                  : visitMode === 'carpet'
                    ? Math.sin(tourPhase * 1.4) * 1.6
                    : visitMode === 'ebike'
                      ? Math.sin(tourPhase * 3.8) * 0.25
                      : 0;
              const zoom =
                visitMode === 'still'
                  ? 1
                  : visitMode === 'walk'
                    ? 1.12
                    : visitMode === 'ebike'
                      ? 1.18
                      : 1.08 + ((carpetAlt - 12) / 30) * 0.14;
              const tilt =
                visitMode === 'carpet'
                  ? Math.cos(tourPhase * 0.65) * 1.1
                  : visitMode === 'ebike'
                    ? Math.cos(tourPhase) * 0.85
                    : 0;
              return (
                <img loading="lazy" decoding="async"
                  src={scene.src}
                  alt={`${districtUnit.title} — ${scene.eyebrow}`}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover will-change-transform"
                  style={{
                    transform: `scale(${zoom}) translate3d(${panX}%, ${bobY}%, 0) rotate(${tilt}deg)`,
                  }}
                />
              );
            })()}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#FCFAF4] via-[#FCFAF4]/20 to-transparent" />
            {visitMode === 'carpet' && (
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#F1D18A]/18 via-[#D9B471]/8 to-transparent" />
            )}

            {/* Top Overlay Controls: Mode Switcher & Scene Selector */}
            <div className="absolute left-4 right-4 top-4 flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-[#C19644]/50 bg-[#FCFAF4]/95 p-1">
                {(
                  [
                    { id: 'walk', label: 'Walk', icon: Footprints },
                    { id: 'carpet', label: 'Magic Carpet', icon: Sparkles },
                    { id: 'ebike', label: 'E-Bike', icon: Bike },
                    { id: 'still', label: 'Still', icon: Pause },
                  ] as const
                ).map((mode) => {
                  const Icon = mode.icon;
                  const active = visitMode === mode.id;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => {
                        setVisitMode(mode.id);
                        setTourPlaying(mode.id !== 'still');
                      }}
                      className={`inline-flex items-center gap-1 rounded px-2.5 py-1 font-mono text-[10px] font-semibold transition-colors ${
                        active
                          ? mode.id === 'carpet'
                            ? 'bg-[#F1D18A] text-[#352B20]'
                            : 'bg-[#D9B471] text-[#352B20]'
                          : 'text-[#352B20] hover:text-[#352B20]'
                      }`}
                    >
                      <Icon className="h-3 w-3" />
                      <span>{mode.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="inline-flex flex-wrap gap-1 rounded-lg border border-[#DDCDAA] bg-[#FCFAF4]/95 p-1">
                {SCENE_GALLERY.map((item, i) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSceneIdx(i)}
                    className={`rounded px-2 py-1 font-mono text-[10px] transition-colors ${
                      sceneIdx === i
                        ? 'bg-[#D9B471] font-semibold text-[#352B20]'
                        : 'text-[#5C4D3A] hover:text-[#352B20]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Bottom Caption + Live Ride Telemetry */}
            <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-3 px-6 pb-4 pt-12">
              <div>
                <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#765211]">
                  {scene.eyebrow}
                </div>
                <p className="mt-0.5 max-w-xl text-xs leading-relaxed text-[#352B20]">
                  {scene.caption}
                </p>
              </div>

              {visitMode !== 'still' && (
                <div className="flex items-center gap-2.5 rounded-lg border border-[#DDCDAA] bg-[#FCFAF4]/95 px-3 py-1.5 font-mono text-[10px]">
                  <button
                    type="button"
                    onClick={() => setTourPlaying((p) => !p)}
                    className="inline-flex items-center gap-1 text-[#765211] hover:text-[#352B20]"
                  >
                    {tourPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                    <span>{tourPlaying ? 'Pause' : 'Resume'}</span>
                  </button>
                  <span className="h-3.5 w-px bg-[#F3E9D3]" />
                  {visitMode === 'carpet' ? (
                    <label className="inline-flex items-center gap-1.5 text-[#17635E]">
                      <span>Alt {carpetAlt}m</span>
                      <input
                        type="range"
                        min={12}
                        max={42}
                        value={carpetAlt}
                        onChange={(e) => setCarpetAlt(Number(e.target.value))}
                        className="h-1 w-14 accent-[#A17127]"
                        aria-label="Magic carpet altitude"
                      />
                    </label>
                  ) : (
                    <span className="tabular-nums text-[#17635E]">
                      {visitMode === 'walk' ? '4.5 km/h stroll' : '22 km/h e-bike'}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* District or Active Suite Metrics, Narrative & Showroom Directory */}
          <div className="space-y-5 p-6">
            {activeSuite && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#A17127]/45 bg-[#FCFAF4] px-4 py-3">
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#17635E]">
                    Now Inside · Office {activeSuite.officeNumber} · {activeSuite.floorLabel}
                  </div>
                  <div className="mt-0.5 font-editorial text-xl font-semibold text-[#352B20]">
                    {activeSuite.name}
                  </div>
                  <p className="mt-0.5 text-[11px] text-[#352B20]">{activeSuite.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveOfficeNumber(null)}
                  className="rounded-lg border border-[#A17127]/50 bg-[#FCFAF4] px-3 py-1.5 font-mono text-[10px] font-semibold text-[#17635E] hover:bg-[#F1D18A]/10"
                >
                  Back to Corridor
                </button>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-3.5">
                <div className="font-mono text-[9.5px] uppercase text-[#5C4D3A]">
                  {activeSuite ? 'Suite Floorplate' : 'Floorplate'}
                </div>
                <div className="mt-1 font-mono text-base font-semibold tabular-nums whitespace-nowrap text-[#352B20]">
                  {formatSqFt(activeSuite ? activeSuite.sqFt : districtUnit.sqFt)}
                </div>
              </div>
              <div className="rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-3.5">
                <div className="font-mono text-[9.5px] uppercase text-[#765211]">
                  {activeSuite ? 'Office Number' : 'Target Seats'}
                </div>
                <div className="mt-1 font-mono text-base font-semibold tabular-nums whitespace-nowrap text-[#765211]">
                  {activeSuite ? activeSuite.officeNumber : `${districtUnit.brandTarget || 24} Brands`}
                </div>
              </div>
              <div className="rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-3.5">
                <div className="font-mono text-[9.5px] uppercase text-[#17635E]">Architecture</div>
                <div className="mt-1 font-mono text-base font-semibold tabular-nums whitespace-nowrap text-[#17635E]">
                  {activeSuite ? activeSuite.ceilingFt : districtUnit.ceilingFt} ft Ceiling
                </div>
              </div>
              <div className="rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-3.5">
                <div className="font-mono text-[9.5px] uppercase text-[#17635E]">Monthly Ask</div>
                <div className="mt-1 font-mono text-base font-semibold tabular-nums whitespace-nowrap text-[#17635E]">
                  {formatCurrency(activeSuite ? activeSuite.monthlyAskUsd : monthly)}
                </div>
              </div>
            </div>

            {/* Showroom & Office-Number Walking Directory inside District */}
            <div className="rounded-xl border border-[#DDCDAA] bg-[#FCFAF4] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DDCDAA] pb-3">
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#765211]">
                    Walk-In Directory · District {districtLetter}
                  </div>
                  <h3 className="font-editorial text-lg font-semibold text-[#352B20]">
                    Choose a Showroom, Office Number, or Lounge to Enter
                  </h3>
                </div>
                <div className="inline-flex flex-wrap gap-1 rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] p-0.5">
                  {(['All', 'Showroom', 'Office', 'Lounge'] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setSuiteFilter(tab)}
                      className={`rounded px-2.5 py-1 font-mono text-[10px] transition-colors ${
                        suiteFilter === tab
                          ? 'bg-[#D9B471] font-semibold text-[#352B20]'
                          : 'text-[#5C4D3A] hover:text-[#352B20]'
                      }`}
                    >
                      {tab === 'All' ? 'All Suites' : `${tab}s`}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                {filteredSuites.map((suite) => {
                  const isActive = activeSuite?.id === suite.id;
                  return (
                    <button
                      key={suite.id}
                      type="button"
                      onClick={() => handleWalkIntoSuite(suite)}
                      className={`group flex flex-col justify-between rounded-xl border p-3 text-left transition-all ${
                        isActive
                          ? 'border-[#A17127] bg-[#FAF5EA]'
                          : 'border-[#DDCDAA] bg-[#FAF5EA] hover:border-[#C19644]/70'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-semibold text-[#765211]">
                            {suite.officeNumber}
                          </span>
                          <span
                            className={`rounded px-1.5 py-0.5 font-mono text-[9px] uppercase ${
                              suite.kind === 'Showroom'
                                ? 'bg-[#D9B471]/15 text-[#765211]'
                                : suite.kind === 'Lounge'
                                  ? 'bg-[#F1D18A]/15 text-[#17635E]'
                                  : 'bg-[#BFE3D6]/15 text-[#17635E]'
                            }`}
                          >
                            {suite.kind}
                          </span>
                        </div>
                        <div className="mt-1.5 text-xs font-semibold leading-snug text-[#352B20] group-hover:text-[#765211]">
                          {suite.name}
                        </div>
                        <div className="mt-0.5 font-mono text-[9.5px] text-[#5C4D3A]">
                          {suite.floorLabel}
                        </div>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between border-t border-[#DDCDAA]/80 pt-2 font-mono text-[9.5px]">
                        <span className="tabular-nums text-[#5C4D3A]">{formatSqFt(suite.sqFt)}</span>
                        <span className={isActive ? 'text-[#17635E]' : 'text-[#765211]'}>
                          {isActive ? 'Inside ●' : 'Walk In →'}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#765211]">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Glamour &amp; Hospitality</span>
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-[#5C4D3A]">
                  Double-height unbranded champagne-brass vitrines, private viewing salons, espresso
                  concierge, and poised international evening guests.
                </p>
              </div>
              <div className="rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#17635E]">
                  <Waves className="h-3.5 w-3.5" />
                  <span>Water &amp; Park Access</span>
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-[#5C4D3A]">
                  Frameless glass footbridges cross turquoise laminar channels connecting directly to
                  Aurelia Sanctuary Park’s lantern-lined trails.
                </p>
              </div>
              <div className="rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#352B20]">
                  <MapPin className="h-3.5 w-3.5 text-[#765211]" />
                  <span>Arrival &amp; Coordinates</span>
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-[#5C4D3A]">
                  {districtUnit.blockCorridor} · {districtUnit.frontageFt} ft illuminated frontage
                  along the wet-stone valet lane.
                </p>
              </div>
            </div>

            {/* Footer Action Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#DDCDAA] pt-4">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onOpen3D('walk')}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#C19644]/45 bg-[#FCFAF4] px-3 py-2 text-xs font-medium text-[#765211] hover:bg-[#D9B471]/10"
                >
                  <Footprints className="h-3.5 w-3.5" />
                  <span>3D Walk</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpen3D('carpet')}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#A17127]/55 bg-[#FCFAF4] px-3 py-2 text-xs font-medium text-[#17635E] hover:bg-[#F1D18A]/10"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Magic Carpet</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpen3D('ebike')}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#A17127]/50 bg-[#FCFAF4] px-3 py-2 text-xs font-medium text-[#17635E] hover:bg-[#BFE3D6]/10"
                >
                  <Bike className="h-3.5 w-3.5" />
                  <span>E-Bike Ride</span>
                </button>
                {onOpenMarketplace && (
                  <button
                    type="button"
                    onClick={onOpenMarketplace}
                    className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] px-3 py-2 text-xs font-medium text-[#352B20] hover:border-[#C19644]/60"
                  >
                    <Store className="h-3.5 w-3.5 text-[#765211]" />
                    <span>Listing</span>
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => onReserveDistrict(districtLetter, activeSuite?.officeNumber || null)}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-[#D9B471] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.06em] text-[#352B20] hover:bg-[#F0D6A0]"
              >
                <Building2 className="h-3.5 w-3.5" />
                <span>
                  {activeSuite ? `Reserve Suite ${activeSuite.officeNumber}` : `Reserve in District ${districtLetter}`}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
