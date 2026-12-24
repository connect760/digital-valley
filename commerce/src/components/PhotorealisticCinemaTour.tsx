import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bike,
  Compass,
  Footprints,
  Layers,
  Moon,
  Pause,
  Play,
  Sparkles,
  Sun,
  Sunrise,
} from 'lucide-react';
import aerialTwilightImg from '../assets/images/dcs_aerial_twilight_1797837773871.jpg';
import couturePromenadeImg from '../assets/images/dcs_couture_promenade_clean_1797837849990.jpg';
import coutureSalonImg from '../assets/images/dcs_couture_salon_interior_1797838030066.jpg';
import districtCVipEsplanadeImg from '../assets/images/district_c_vip_esplanade_1797838466781.jpg';
import grandSovereignPromenadeImg from '../assets/images/grand_sovereign_promenade_1797838170107.jpg';
import horologyLoungeImg from '../assets/images/dcs_horology_lounge_interior_1797838030632.jpg';
import luxuryArrivalImg from '../assets/images/dcs_luxury_arrival_1797837832760.jpg';
import promenadeWaterfallsImg from '../assets/images/dcs_promenade_waterfalls_1797837775502.jpg';
import type { ParkTimeOfDay, TransitMode } from '../types';

interface Hotspot {
  label: string;
  xPct: number;
  yPct: number;
  targetSceneIndex?: number;
  enterDistrictLetter?: string;
}

interface CinemaWaypoint {
  id: string;
  shortLabel: string;
  title: string;
  subtitle: string;
  districtLetter: string;
  src: string;
  alt: string;
  mistIntensity: number;
  hotspots: Hotspot[];
}

const WAYPOINTS: CinemaWaypoint[] = [
  {
    id: 'vip-esplanade',
    shortLabel: 'District C',
    title: 'VIP Valet Esplanade & Couture Motorcade Arrival',
    subtitle: 'West Corridor · Travertine arrival court, gloved valets, coachbuilt landaulet & cascading basin.',
    districtLetter: 'C',
    src: districtCVipEsplanadeImg,
    alt: 'Two women executives shaking hands on the travertine VIP esplanade alongside a blonde executive in emerald silk, gloved dark-navy valets, a navy-and-platinum landaulet, midnight-blue hypercar, racing-green and cinnabar-red supercars, and multi-tiered waterfalls',
    mistIntensity: 0.72,
    hotspots: [
      { label: 'Enter Flagship Atrium', xPct: 76, yPct: 48, targetSceneIndex: 2 },
      { label: 'Grand Promenade', xPct: 30, yPct: 52, targetSceneIndex: 1 },
      { label: 'District C Suites', xPct: 58, yPct: 62, enterDistrictLetter: 'C' },
    ],
  },
  {
    id: 'grand-promenade',
    shortLabel: 'Promenade',
    title: 'Grand Sovereign Commerce Promenade',
    subtitle: 'Central Axis · Sky-bridge waterfalls, Aurelia Sanctuary domes & bespoke luxury arrival lanes.',
    districtLetter: 'A',
    src: grandSovereignPromenadeImg,
    alt: 'Sweeping golden-hour view of the central Sovereign Commerce Promenade lined with sky-bridge waterfalls, Aurelia Sanctuary domes, bespoke luxury vehicles, and impeccably dressed women executives',
    mistIntensity: 0.65,
    hotspots: [
      { label: 'VIP Valet Esplanade', xPct: 24, yPct: 68, targetSceneIndex: 0 },
      { label: 'Aurelia Sky Lounge', xPct: 66, yPct: 38, targetSceneIndex: 3 },
      { label: 'Aerial Masterplan', xPct: 50, yPct: 24, targetSceneIndex: 7 },
    ],
  },
  {
    id: 'couture-atrium',
    shortLabel: 'Atrium Salon',
    title: 'Couture Flagship Atrium · District A',
    subtitle: 'Double-height champagne-brass arches, turquoise reflecting channel & glass bridge.',
    districtLetter: 'A',
    src: coutureSalonImg,
    alt: 'Double-height champagne-brass couture flagship atrium with turquoise reflecting channel, glass bridge, and stylish guests',
    mistIntensity: 0.35,
    hotspots: [
      { label: 'District A Showrooms', xPct: 52, yPct: 58, enterDistrictLetter: 'A' },
      { label: 'Walk to Park Canal', xPct: 78, yPct: 46, targetSceneIndex: 4 },
    ],
  },
  {
    id: 'sky-lounge',
    shortLabel: 'Sky Lounge',
    title: 'Horizon Observation Lounge · District N',
    subtitle: 'Curved panoramic glass salon overlooking twilight waterfalls & conservatory domes.',
    districtLetter: 'N',
    src: horologyLoungeImg,
    alt: 'Curved glass sky observation lounge overlooking twilight waterfalls and park domes with well-dressed guests conversing',
    mistIntensity: 0.4,
    hotspots: [
      { label: 'District N Suites', xPct: 46, yPct: 62, enterDistrictLetter: 'N' },
      { label: 'Sky-Bridge Waterfalls', xPct: 72, yPct: 42, targetSceneIndex: 6 },
    ],
  },
  {
    id: 'couture-walk',
    shortLabel: 'Park Walk',
    title: 'Couture Promenade & Conservatory Walk',
    subtitle: 'Golden-to-blue hour travertine terrace bridging flagships into Aurelia Sanctuary Park.',
    districtLetter: 'F',
    src: couturePromenadeImg,
    alt: 'International guests strolling past brass glass flagships, espresso cart, and glass footbridge into Aurelia Sanctuary Park',
    mistIntensity: 0.48,
    hotspots: [
      { label: 'District F Suites', xPct: 38, yPct: 58, enterDistrictLetter: 'F' },
      { label: 'Arrival Boulevard', xPct: 76, yPct: 56, targetSceneIndex: 5 },
    ],
  },
  {
    id: 'arrival-boulevard',
    shortLabel: 'Motorcade',
    title: 'Flagship Arrival Boulevard',
    subtitle: 'Wet-stone reflections, bronze valet bollards & bespoke twilight coachwork.',
    districtLetter: 'B',
    src: luxuryArrivalImg,
    alt: 'Bespoke hypercars and chauffeur-driven sedans gliding along the wet-stone arrival lane beside warm flagship facades',
    mistIntensity: 0.42,
    hotspots: [
      { label: 'VIP Valet Esplanade', xPct: 26, yPct: 54, targetSceneIndex: 0 },
      { label: 'District B Suites', xPct: 64, yPct: 60, enterDistrictLetter: 'B' },
    ],
  },
  {
    id: 'waterfalls',
    shortLabel: 'Waterfalls',
    title: 'Sovereign Sky-Bridge Waterfalls',
    subtitle: 'Multi-tiered titanium-and-glass cascades feeding laminar turquoise runnels.',
    districtLetter: 'H',
    src: promenadeWaterfallsImg,
    alt: 'Central promenade with glass-and-titanium sky-bridge waterfalls and recessed turquoise laminar channels at blue hour',
    mistIntensity: 0.85,
    hotspots: [
      { label: 'Grand Promenade', xPct: 50, yPct: 52, targetSceneIndex: 1 },
      { label: 'District H Suites', xPct: 74, yPct: 58, enterDistrictLetter: 'H' },
    ],
  },
  {
    id: 'aerial',
    shortLabel: 'Aerial',
    title: 'Twin Districts A–Z & Aurelia Sanctuary Park',
    subtitle: '70-tower non-additive vertical lens framing the 4,000,000 sq. ft. park envelope.',
    districtLetter: 'M',
    src: aerialTwilightImg,
    alt: 'Symmetrical aerial twilight view of West A–M and East N–Z districts meeting Aurelia Sanctuary Park',
    mistIntensity: 0.3,
    hotspots: [
      { label: 'Descend to District C', xPct: 36, yPct: 58, targetSceneIndex: 0 },
      { label: 'Grand Promenade', xPct: 52, yPct: 48, targetSceneIndex: 1 },
    ],
  },
];

interface PhotorealisticCinemaTourProps {
  transitMode: TransitMode;
  timeOfDay: ParkTimeOfDay;
  onTransitModeChange: (mode: TransitMode) => void;
  onTimeOfDayChange: (mode: ParkTimeOfDay) => void;
  onEnterDistrict?: (letter: string) => void;
  onSwitchTo3DMap: () => void;
}

export function PhotorealisticCinemaTour({
  transitMode,
  timeOfDay,
  onTransitModeChange,
  onTimeOfDayChange,
  onEnterDistrict,
  onSwitchTo3DMap,
}: PhotorealisticCinemaTourProps) {
  const [sceneIdx, setSceneIdx] = useState<number>(0);
  const [autoTour, setAutoTour] = useState<boolean>(false);
  const [pointerOffset, setPointerOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [phase, setPhase] = useState<number>(0);
  const [carpetAlt, setCarpetAlt] = useState<number>(20);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const activeScene = WAYPOINTS[sceneIdx] || WAYPOINTS[0];
  const effectiveMode = transitMode === 'orbit' ? 'walk' : transitMode;

  // Ambient camera motion + auto-tour stepping
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.08);
      last = now;
      const rate = effectiveMode === 'walk' ? 0.38 : effectiveMode === 'ebike' ? 0.92 : 0.62;
      setPhase((p) => (p + dt * rate) % (Math.PI * 20));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [effectiveMode]);

  useEffect(() => {
    if (!autoTour) return;
    const timer = window.setInterval(() => {
      setSceneIdx((idx) => (idx + 1) % WAYPOINTS.length);
    }, 6800);
    return () => window.clearInterval(timer);
  }, [autoTour]);

  // Keyboard arrows to move between photorealistic waypoints
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowRight' || e.key === 'KeyD') {
        setSceneIdx((i) => (i + 1) % WAYPOINTS.length);
      } else if (e.key === 'ArrowLeft' || e.key === 'KeyA') {
        setSceneIdx((i) => (i + WAYPOINTS.length - 1) % WAYPOINTS.length);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Subtle waterfall mist & warm golden twilight bokeh canvas overlay
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = canvas.clientWidth || 1024;
      canvas.height = canvas.clientHeight || 600;
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const particles = Array.from({ length: 42 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      r: i < 24 ? 1.4 + Math.random() * 2.2 : 24 + Math.random() * 54,
      vx: (Math.random() - 0.5) * 0.008,
      vy: i < 24 ? -0.006 - Math.random() * 0.01 : -0.002 - Math.random() * 0.004,
      isMist: i >= 24,
      a: Math.random() * Math.PI * 2,
    }));

    let raf = 0;
    const render = (t: number) => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      const mistFactor = activeScene.mistIntensity;

      for (const p of particles) {
        p.x = (p.x + p.vx + 1) % 1;
        p.y = (p.y + p.vy + 1) % 1;
        const px = p.x * w;
        const py = p.y * h;
        const pulse = 0.65 + 0.35 * Math.sin(t * 0.001 + p.a);

        if (p.isMist) {
          const grad = ctx.createRadialGradient(px, py, 0, px, py, p.r);
          grad.addColorStop(0, `rgba(210, 240, 245, ${0.045 * mistFactor * pulse})`);
          grad.addColorStop(1, 'rgba(210, 240, 245, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(px, py, p.r, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle =
            timeOfDay === 'night'
              ? `rgba(120, 240, 238, ${0.26 * pulse})`
              : `rgba(255, 224, 158, ${0.28 * pulse})`;
          ctx.beginPath();
          ctx.arc(px, py, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [activeScene.mistIntensity, timeOfDay]);

  const panX =
    pointerOffset.x * -2.2 +
    Math.sin(phase * (effectiveMode === 'ebike' ? 1.0 : 0.6)) *
      (effectiveMode === 'ebike' ? 2.4 : effectiveMode === 'carpet' ? 1.8 : 1.0);
  const bobY =
    pointerOffset.y * -1.4 +
    (effectiveMode === 'walk'
      ? Math.abs(Math.sin(phase * 2.4)) * 0.65
      : effectiveMode === 'carpet'
        ? Math.sin(phase * 1.2) * 0.9
        : Math.sin(phase * 3.2) * 0.18);
  const scale =
    effectiveMode === 'ebike'
      ? 1.09
      : effectiveMode === 'carpet'
        ? 1.07 + ((carpetAlt - 12) / 30) * 0.08
        : 1.06;

  const gradeOverlay =
    timeOfDay === 'night'
      ? 'bg-[#040B20]/42 mix-blend-multiply'
      : timeOfDay === 'sunset'
        ? 'bg-[#B86A28]/14 mix-blend-soft-light'
        : 'bg-transparent';

  return (
    <div
      className="relative h-full w-full overflow-hidden bg-[#050C1B] select-none"
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
        setPointerOffset({ x: nx, y: ny });
      }}
      onPointerLeave={() => setPointerOffset({ x: 0, y: 0 })}
    >
      {/* Full-Bleed Photorealistic Editorial Plate */}
      <img
        key={activeScene.id}
        src={activeScene.src}
        alt={activeScene.alt}
        referrerPolicy="no-referrer"
        className="h-full w-full object-cover will-change-transform transition-opacity duration-500"
        style={{
          transform: `scale(${scale}) translate3d(${panX}%, ${bobY}%, 0)`,
        }}
      />

      {/* Film Color Grading Overlay */}
      <div className={`pointer-events-none absolute inset-0 transition-colors duration-500 ${gradeOverlay}`} />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050C1B]/82 via-transparent to-[#050C1B]/45" />

      {/* Live Ambient Waterfall Mist & Golden Twilight Bokeh Canvas */}
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute inset-0 h-full w-full"
        aria-hidden="true"
      />

      {/* Interactive On-Scene Waypoint Hotspots */}
      <div className="absolute inset-0">
        {activeScene.hotspots.map((hs) => (
          <button
            key={hs.label}
            type="button"
            onClick={() => {
              if (typeof hs.targetSceneIndex === 'number') setSceneIdx(hs.targetSceneIndex);
              else if (hs.enterDistrictLetter) onEnterDistrict?.(hs.enterDistrictLetter);
            }}
            className="group absolute -translate-x-1/2 -translate-y-1/2 inline-flex items-center gap-1.5 rounded-full border border-[#D9B471]/65 bg-[#050C1B]/72 px-2.5 py-1 font-mono text-[10px] font-medium text-[#F5E0B0] shadow-lg backdrop-blur-xs transition-all hover:scale-105 hover:border-[#3EECE7] hover:bg-[#050C1B]/92 hover:text-[#3EECE7]"
            style={{ left: `${hs.xPct}%`, top: `${hs.yPct}%` }}
          >
            <span className="h-2 w-2 rounded-full bg-[#3EECE7] shadow-[0_0_8px_#3EECE7]" />
            <span>{hs.label}</span>
          </button>
        ))}
      </div>

      {/* Minimal Top Bar: View Toggle, Ride Mode & 35mm Lighting */}
      <div className="absolute inset-x-4 top-4 z-10 flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1 rounded-lg border border-[#D9B471]/40 bg-[#050C1B]/78 p-1 backdrop-blur-md">
          <button
            type="button"
            className="inline-flex items-center gap-1.5 rounded-md bg-[#D9B471] px-2.5 py-1 font-mono text-[10px] font-semibold text-[#050C1B]"
          >
            <Sparkles className="h-3 w-3" />
            <span>Photorealistic</span>
          </button>
          <button
            type="button"
            onClick={onSwitchTo3DMap}
            className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-mono text-[10px] font-medium text-[#D5E1F5] hover:text-white"
          >
            <Layers className="h-3 w-3" />
            <span>3D Massing Map</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Ride Mode Pills */}
          <div className="inline-flex items-center gap-0.5 rounded-lg border border-[#1D3566]/90 bg-[#050C1B]/78 p-0.5 backdrop-blur-md">
            {(
              [
                { id: 'walk', label: 'Walk', icon: Footprints },
                { id: 'carpet', label: 'Magic Carpet', icon: Sparkles },
                { id: 'ebike', label: 'E-Bike', icon: Bike },
              ] as const
            ).map((m) => {
              const Icon = m.icon;
              const active = effectiveMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onTransitModeChange(m.id)}
                  className={`inline-flex items-center gap-1 rounded px-2 py-1 font-mono text-[10px] transition-colors ${
                    active
                      ? m.id === 'carpet'
                        ? 'bg-[#3EECE7] font-semibold text-[#050C1B]'
                        : 'bg-[#D9B471] font-semibold text-[#050C1B]'
                      : 'text-[#C4D2EC] hover:text-white'
                  }`}
                >
                  <Icon className="h-3 w-3" />
                  <span className="hidden sm:inline">{m.label}</span>
                </button>
              );
            })}
          </div>

          {/* 35mm Lighting Mood */}
          <div className="inline-flex items-center gap-0.5 rounded-lg border border-[#1D3566]/90 bg-[#050C1B]/78 p-0.5 backdrop-blur-md">
            {(
              [
                { id: 'day', icon: Sun, title: 'Golden Hour' },
                { id: 'sunset', icon: Sunrise, title: 'Twilight Amber' },
                { id: 'night', icon: Moon, title: 'Midnight Salon' },
              ] as const
            ).map((l) => {
              const Icon = l.icon;
              return (
                <button
                  key={l.id}
                  type="button"
                  title={l.title}
                  onClick={() => onTimeOfDayChange(l.id)}
                  className={`rounded p-1.5 transition-colors ${
                    timeOfDay === l.id
                      ? 'bg-[#3EECE7] text-[#050C1B]'
                      : 'text-[#A7B9DC] hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Unobtrusive Bottom Caption, Waypoint Strip & Actions */}
      <div className="absolute inset-x-4 bottom-4 z-10 flex flex-col gap-2.5 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-lg">
          <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#3EECE7]">
            {activeScene.shortLabel} · {effectiveMode === 'walk' ? '4.5 km/h Stroll' : effectiveMode === 'carpet' ? `Magic Carpet · ${carpetAlt}m Alt` : '22 km/h E-Bike'}
          </div>
          <h2 className="mt-0.5 font-editorial text-xl font-semibold text-white sm:text-2xl">
            {activeScene.title}
          </h2>
          <p className="text-[11px] leading-snug text-[#D5E1F5]">{activeScene.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {effectiveMode === 'carpet' && (
            <label className="inline-flex items-center gap-1.5 rounded-lg border border-[#3EECE7]/45 bg-[#050C1B]/82 px-2.5 py-1.5 font-mono text-[10px] text-[#3EECE7] backdrop-blur-md">
              <span>Alt</span>
              <input
                type="range"
                min={12}
                max={42}
                value={carpetAlt}
                onChange={(e) => setCarpetAlt(Number(e.target.value))}
                className="h-1 w-14 accent-[#3EECE7]"
                aria-label="Magic carpet altitude"
              />
            </label>
          )}

          <button
            type="button"
            onClick={() => setSceneIdx((i) => (i + WAYPOINTS.length - 1) % WAYPOINTS.length)}
            className="rounded-lg border border-[#1D3566] bg-[#050C1B]/82 p-1.5 text-[#D5E1F5] backdrop-blur-md hover:border-[#D9B471] hover:text-white"
            aria-label="Previous scene"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setAutoTour((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg border border-[#1D3566] bg-[#050C1B]/82 px-2.5 py-1.5 font-mono text-[10px] text-[#F0D6A0] backdrop-blur-md hover:border-[#D9B471]"
          >
            {autoTour ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            <span>{autoTour ? 'Pause' : 'Tour'}</span>
          </button>

          <button
            type="button"
            onClick={() => setSceneIdx((i) => (i + 1) % WAYPOINTS.length)}
            className="rounded-lg border border-[#1D3566] bg-[#050C1B]/82 p-1.5 text-[#D5E1F5] backdrop-blur-md hover:border-[#D9B471] hover:text-white"
            aria-label="Next scene"
          >
            <ArrowRight className="h-3.5 w-3.5" />
          </button>

          {onEnterDistrict && (
            <button
              type="button"
              onClick={() => onEnterDistrict(activeScene.districtLetter)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#D9B471] px-3 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-[#050C1B] hover:bg-[#F0D6A0]"
            >
              <Compass className="h-3 w-3" />
              <span>District {activeScene.districtLetter} Suites</span>
            </button>
          )}
        </div>
      </div>

      {/* Hairline Waypoint Dots */}
      <div className="absolute left-1/2 top-16 z-10 flex -translate-x-1/2 items-center gap-1 sm:top-4">
        {WAYPOINTS.map((wp, idx) => (
          <button
            key={wp.id}
            type="button"
            onClick={() => setSceneIdx(idx)}
            title={wp.shortLabel}
            aria-label={`Jump to ${wp.title}`}
            className={`h-1.5 rounded-full transition-all ${
              idx === sceneIdx ? 'w-6 bg-[#D9B471]' : 'w-1.5 bg-white/40 hover:bg-white/80'
            }`}
          />
        ))}
      </div>
    </div>
  );
}
