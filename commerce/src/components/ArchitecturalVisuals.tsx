import { useState, useRef, useEffect } from 'react';
import { Info, X } from 'lucide-react';
import type { ParkTimeOfDay, RetailCategory } from '../types';

export type DistrictVisualVariant =
  | 'luxury-pavilion'
  | 'exchange-hall'
  | 'dining-dome'
  | 'conservatory'
  | 'sculpture-garden'
  | 'village-shop';

export function inferVisualVariant(
  source?: string,
  category?: RetailCategory,
): DistrictVisualVariant {
  const s = (source || '').toLowerCase();
  if (s.includes('exchange')) return 'exchange-hall';
  if (s.includes('dining') || s.includes('dome')) return 'dining-dome';
  if (s.includes('conservatory') || s.includes('floral')) return 'conservatory';
  if (s.includes('sculpture') || s.includes('sky_garden')) return 'sculpture-garden';
  if (s.includes('village')) return 'village-shop';

  if (category === 'Global Currency & Exchange House' || category === 'Private Wealth & Investment Banking') {
    return 'exchange-hall';
  }
  if (category === 'Fine Dining & Sky Observation Lounge') {
    return 'dining-dome';
  }
  return 'luxury-pavilion';
}

export function DistrictVisualCard({
  variant,
  code,
  subtitle,
  className = 'h-40 w-full',
}: {
  variant: DistrictVisualVariant;
  code?: string;
  subtitle?: string;
  className?: string;
}) {
  const gradId = `dcs-grad-${variant}-${(code || 'x').replace(/[^a-zA-Z0-9]/g, '')}`;
  const glowId = `dcs-glow-${variant}-${(code || 'x').replace(/[^a-zA-Z0-9]/g, '')}`;

  const palettes: Record<
    DistrictVisualVariant,
    { skyTop: string; skyBot: string; accent: string; secondary: string; label: string }
  > = {
    'luxury-pavilion': {
      skyTop: '#07122B',
      skyBot: '#132854',
      accent: '#D9B471',
      secondary: '#00B7B3',
      label: 'Flagship Pavilion',
    },
    'exchange-hall': {
      skyTop: '#061329',
      skyBot: '#0E2952',
      accent: '#00B7B3',
      secondary: '#D9B471',
      label: 'Exchange Hall',
    },
    'dining-dome': {
      skyTop: '#131630',
      skyBot: '#292241',
      accent: '#F0D6A0',
      secondary: '#D9B471',
      label: 'Observation Dome',
    },
    conservatory: {
      skyTop: '#051A24',
      skyBot: '#0C363C',
      accent: '#5CE0A8',
      secondary: '#3EECE7',
      label: 'Glass Conservatory',
    },
    'sculpture-garden': {
      skyTop: '#071429',
      skyBot: '#172E56',
      accent: '#3EECE7',
      secondary: '#D9B471',
      label: 'Sky Sculpture Deck',
    },
    'village-shop': {
      skyTop: '#091830',
      skyBot: '#152F57',
      accent: '#D9B471',
      secondary: '#5CE0A8',
      label: 'Village Arcade',
    },
  };

  const p = palettes[variant];

  return (
    <div
      className={`relative overflow-hidden bg-[#060F22] ${className}`}
      role="img"
      aria-label={subtitle ? `${p.label} architectural schematic — ${subtitle}` : `${p.label} architectural schematic`}
    >
      <svg
        viewBox="0 0 400 200"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full block"
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={p.skyTop} />
            <stop offset="100%" stopColor={p.skyBot} />
          </linearGradient>
          <radialGradient id={glowId} cx="50%" cy="62%" r="45%">
            <stop offset="0%" stopColor={p.accent} stopOpacity="0.28" />
            <stop offset="100%" stopColor={p.accent} stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Sky & Subtle Architectural Grid */}
        <rect width="400" height="200" fill={`url(#${gradId})`} />
        <rect width="400" height="200" fill={`url(#${glowId})`} />
        <g stroke="#29447A" strokeOpacity="0.26" strokeWidth="0.7">
          {[40, 80, 120, 160].map((y) => (
            <line key={y} x1="0" y1={y} x2="400" y2={y} />
          ))}
          {[80, 160, 240, 320].map((x) => (
            <line key={x} x1={x} y1="0" x2={x} y2="200" />
          ))}
        </g>

        {/* Distant Skyline Silhouette */}
        <path
          d="M0 165 L0 120 L28 120 L28 100 L52 100 L52 135 L85 135 L85 88 L112 88 L112 128 L290 128 L290 92 L318 92 L318 130 L345 130 L345 106 L376 106 L376 125 L400 125 L400 165 Z"
          fill="#060F22"
          fillOpacity="0.55"
        />

        {/* Variant-Specific Elevation */}
        {variant === 'luxury-pavilion' && (
          <g>
            {/* Central Grand Podium */}
            <rect x="92" y="72" width="216" height="90" fill="#0B1B3A" stroke={p.accent} strokeWidth="1.2" />
            <rect x="112" y="42" width="176" height="30" fill="#0E2249" stroke={p.accent} strokeWidth="1" />
            {/* Crown Arch */}
            <path d="M136 42 Q200 14 264 42" fill="none" stroke={p.accent} strokeWidth="1.6" />
            {/* Vertical Colonnade */}
            {[114, 138, 162, 186, 214, 238, 262, 286].map((x) => (
              <line key={x} x1={x} y1="74" x2={x} y2="160" stroke={p.accent} strokeOpacity="0.55" strokeWidth="1" />
            ))}
            {/* Warm Interior Arches */}
            {[126, 150, 174, 200, 226, 250, 274].map((x) => (
              <path
                key={x}
                d={`M${x - 8} 162 L${x - 8} 122 Q${x} 112 ${x + 8} 122 L${x + 8} 162 Z`}
                fill={p.accent}
                fillOpacity="0.16"
                stroke={p.accent}
                strokeOpacity="0.65"
                strokeWidth="0.9"
              />
            ))}
            {/* Sky Terrace Accent */}
            <line x1="82" y1="72" x2="318" y2="72" stroke={p.secondary} strokeWidth="1.3" strokeOpacity="0.7" />
          </g>
        )}

        {variant === 'exchange-hall' && (
          <g>
            {/* Flank Towers */}
            <rect x="74" y="46" width="46" height="116" fill="#0B1B3A" stroke={p.accent} strokeWidth="1.1" />
            <rect x="280" y="46" width="46" height="116" fill="#0B1B3A" stroke={p.accent} strokeWidth="1.1" />
            {/* Vaulted Exchange Bridge */}
            <rect x="120" y="76" width="160" height="86" fill="#091731" stroke={p.secondary} strokeWidth="1.2" />
            <path d="M120 76 L200 32 L280 76 Z" fill="#0E254D" stroke={p.accent} strokeWidth="1.2" />
            {/* Data Ribbon Bars */}
            {[94, 108, 122, 136].map((y, idx) => (
              <line
                key={y}
                x1="136"
                y1={y}
                x2={264 - idx * 8}
                y2={y}
                stroke={idx % 2 === 0 ? p.accent : p.secondary}
                strokeOpacity="0.6"
                strokeWidth="1.5"
                strokeDasharray="10 6"
              />
            ))}
            {/* Tower Mullions */}
            {[86, 97, 108, 292, 303, 314].map((x) => (
              <line key={x} x1={x} y1="50" x2={x} y2="158" stroke="#3EECE7" strokeOpacity="0.3" strokeWidth="0.9" />
            ))}
          </g>
        )}

        {variant === 'dining-dome' && (
          <g>
            {/* Stepped Terrace Plinth */}
            <rect x="64" y="138" width="272" height="24" fill="#0B1B3A" stroke={p.accent} strokeWidth="1" />
            {/* Geodesic Dome */}
            <path d="M108 138 A92 86 0 0 1 292 138 Z" fill="#18203F" stroke={p.accent} strokeWidth="1.5" />
            <ellipse cx="200" cy="138" rx="92" ry="12" fill="none" stroke={p.accent} strokeOpacity="0.5" />
            <path d="M148 138 A52 82 0 0 1 200 52 A52 82 0 0 1 252 138" fill="none" stroke={p.secondary} strokeOpacity="0.55" strokeWidth="1" />
            <path d="M174 138 A26 84 0 0 1 200 52 A26 84 0 0 1 226 138" fill="none" stroke={p.secondary} strokeOpacity="0.4" strokeWidth="0.9" />
            <line x1="128" y1="100" x2="272" y2="100" stroke={p.accent} strokeOpacity="0.45" strokeWidth="0.9" />
            <line x1="154" y1="74" x2="246" y2="74" stroke={p.accent} strokeOpacity="0.35" strokeWidth="0.9" />
            {/* Warm Crown Beacon */}
            <circle cx="200" cy="52" r="4" fill={p.accent} fillOpacity="0.9" />
          </g>
        )}

        {variant === 'conservatory' && (
          <g>
            {/* Botanical Glass Domes */}
            <path d="M62 152 A74 68 0 0 1 210 152 Z" fill="#0E3B42" fillOpacity="0.7" stroke={p.secondary} strokeWidth="1.2" />
            <path d="M168 152 A86 84 0 0 1 340 152 Z" fill="#0A3336" fillOpacity="0.82" stroke={p.accent} strokeWidth="1.4" />
            {/* Ribs */}
            {[204, 232, 254, 276, 304].map((x) => (
              <path key={x} d={`M${x} 152 Q254 88 254 68`} fill="none" stroke={p.accent} strokeOpacity="0.42" strokeWidth="0.9" />
            ))}
            {/* Canopy Foliage Inside */}
            <circle cx="222" cy="136" r="18" fill="#5CE0A8" fillOpacity="0.24" />
            <circle cx="256" cy="126" r="24" fill="#3EECE7" fillOpacity="0.2" />
            <circle cx="288" cy="138" r="16" fill="#5CE0A8" fillOpacity="0.22" />
            <circle cx="136" cy="138" r="20" fill="#5CE0A8" fillOpacity="0.18" />
          </g>
        )}

        {variant === 'sculpture-garden' && (
          <g>
            {/* Floating Cantilevered Decks */}
            <rect x="64" y="130" width="272" height="10" rx="2" fill="#0B1B3A" stroke={p.accent} strokeWidth="1.1" />
            <rect x="108" y="96" width="184" height="8" rx="2" fill="#0B1B3A" stroke={p.secondary} strokeWidth="1.1" />
            {/* Central Helix Sculpture */}
            <path d="M200 32 C176 58 224 80 200 108 C176 132 224 148 200 162" fill="none" stroke={p.secondary} strokeWidth="2.2" />
            <path d="M200 32 C224 58 176 80 200 108 C224 132 176 148 200 162" fill="none" stroke={p.accent} strokeWidth="1.6" strokeOpacity="0.85" />
            {/* Support Struts */}
            <line x1="128" y1="104" x2="108" y2="160" stroke="#A7B9DC" strokeOpacity="0.35" strokeWidth="1" />
            <line x1="272" y1="104" x2="292" y2="160" stroke="#A7B9DC" strokeOpacity="0.35" strokeWidth="1" />
          </g>
        )}

        {variant === 'village-shop' && (
          <g>
            {/* Boutique Arcade */}
            <rect x="52" y="86" width="296" height="76" fill="#0B1B3A" stroke={p.accent} strokeWidth="1.1" />
            <path d="M44 86 L200 54 L356 86 Z" fill="#0F254E" stroke={p.accent} strokeWidth="1.1" />
            {[82, 134, 186, 238, 290].map((x) => (
              <g key={x}>
                <path
                  d={`M${x} 162 L${x} 118 Q${x + 18} 102 ${x + 36} 118 L${x + 36} 162 Z`}
                  fill={p.accent}
                  fillOpacity="0.18"
                  stroke={p.accent}
                  strokeOpacity="0.7"
                  strokeWidth="1"
                />
                <line x1={x - 3} y1="122" x2={x + 39} y2="122" stroke={p.secondary} strokeOpacity="0.55" strokeWidth="1.2" />
              </g>
            ))}
          </g>
        )}

        {/* Horizon Water Reflection Plane */}
        <rect x="0" y="162" width="400" height="38" fill="#050C1C" />
        <line x1="0" y1="162" x2="400" y2="162" stroke={p.accent} strokeOpacity="0.65" strokeWidth="1" />
        <g stroke={p.secondary} strokeOpacity="0.22" strokeWidth="1">
          <line x1="76" y1="171" x2="324" y2="171" />
          <line x1="112" y1="180" x2="288" y2="180" />
          <line x1="148" y1="189" x2="252" y2="189" />
        </g>
      </svg>

      {/* Subtle Label Overlay */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 bg-gradient-to-t from-[#060F22]/95 via-[#060F22]/45 to-transparent px-3 py-2">
        <span className="font-mono text-[10px] uppercase tracking-[0.1em]" style={{ color: p.accent }}>
          {code ? `${code} · ${p.label}` : p.label}
        </span>
        {subtitle && (
          <span className="truncate text-[10px] text-[#A7B9DC]">{subtitle}</span>
        )}
      </div>
    </div>
  );
}

export function ParkAtmosphereVisual({
  timeOfDay,
  title,
  subtitle,
  onSelectTime,
}: {
  timeOfDay: ParkTimeOfDay;
  title: string;
  subtitle: string;
  onSelectTime?: (t: ParkTimeOfDay) => void;
}) {
  const themes: Record<
    ParkTimeOfDay,
    {
      skyTop: string;
      skyMid: string;
      skyBot: string;
      orbX: number;
      orbY: number;
      orbR: number;
      orbFill: string;
      haloColor: string;
      hillFar: string;
      hillMid: string;
      waterTop: string;
      waterBot: string;
      lanternOpacity: number;
      starsOpacity: number;
      badge: string;
      badgeColor: string;
    }
  > = {
    day: {
      skyTop: '#0F3659',
      skyMid: '#1C5E7A',
      skyBot: '#46A3A8',
      orbX: 590,
      orbY: 72,
      orbR: 26,
      orbFill: '#FFF3C4',
      haloColor: '#F6E08E',
      hillFar: '#164B5E',
      hillMid: '#0F3B47',
      waterTop: '#125469',
      waterBot: '#09243A',
      lanternOpacity: 0.12,
      starsOpacity: 0,
      badge: 'Daylight · Botanical Canopy & Solar Glazing',
      badgeColor: '#3EECE7',
    },
    sunset: {
      skyTop: '#161A3E',
      skyMid: '#6E324F',
      skyBot: '#D98E54',
      orbX: 400,
      orbY: 162,
      orbR: 34,
      orbFill: '#FFE0A3',
      haloColor: '#F0A465',
      hillFar: '#2A2342',
      hillMid: '#1A1C37',
      waterTop: '#5E3852',
      waterBot: '#0B1830',
      lanternOpacity: 0.65,
      starsOpacity: 0.35,
      badge: 'Sunset · Golden-Hour Promenade & Horizon Glow',
      badgeColor: '#F0D6A0',
    },
    night: {
      skyTop: '#030816',
      skyMid: '#07142E',
      skyBot: '#0D2647',
      orbX: 190,
      orbY: 66,
      orbR: 19,
      orbFill: '#DCE9FF',
      haloColor: '#62C8FF',
      hillFar: '#08182E',
      hillMid: '#051024',
      waterTop: '#0B2444',
      waterBot: '#040B1A',
      lanternOpacity: 1,
      starsOpacity: 0.95,
      badge: 'Nighttime · Bioluminescent Sanctuary & Starlight Domes',
      badgeColor: '#62C8FF',
    },
  };

  const t = themes[timeOfDay];

  const stars = [
    [60, 32], [118, 54], [164, 24], [250, 48], [312, 22], [388, 42],
    [458, 28], [520, 56], [596, 30], [660, 48], [728, 26], [762, 74],
    [94, 86], [228, 92], [352, 78], [492, 84], [634, 92], [704, 66],
  ];

  return (
    <div className="relative h-full min-h-[260px] w-full overflow-hidden rounded-xl border border-[#1D3566] bg-[#060F22]">
      <svg
        viewBox="0 0 800 320"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full block transition-all duration-500"
      >
        <defs>
          <linearGradient id={`park-sky-${timeOfDay}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={t.skyTop} />
            <stop offset="56%" stopColor={t.skyMid} />
            <stop offset="100%" stopColor={t.skyBot} />
          </linearGradient>
          <radialGradient id={`park-orb-halo-${timeOfDay}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={t.haloColor} stopOpacity="0.6" />
            <stop offset="100%" stopColor={t.haloColor} stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`park-water-${timeOfDay}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={t.waterTop} />
            <stop offset="100%" stopColor={t.waterBot} />
          </linearGradient>
        </defs>

        {/* Sky */}
        <rect width="800" height="225" fill={`url(#park-sky-${timeOfDay})`} />

        {/* Stars */}
        <g opacity={t.starsOpacity}>
          {stars.map(([sx, sy], i) => (
            <circle
              key={`${sx}-${sy}`}
              cx={sx}
              cy={sy}
              r={i % 3 === 0 ? 1.7 : 1}
              fill="#E5F1FF"
            />
          ))}
        </g>

        {/* Sun / Moon Halo & Orb */}
        <circle cx={t.orbX} cy={t.orbY} r={t.orbR * 3.1} fill={`url(#park-orb-halo-${timeOfDay})`} />
        <circle cx={t.orbX} cy={t.orbY} r={t.orbR} fill={t.orbFill} />

        {/* Distant Flanking DCS Towers */}
        <g fill="#060F22" fillOpacity={timeOfDay === 'day' ? 0.25 : 0.6}>
          <rect x="24" y="102" width="26" height="123" />
          <rect x="58" y="80" width="28" height="145" />
          <rect x="94" y="114" width="22" height="111" />
          <rect x="688" y="108" width="24" height="117" />
          <rect x="720" y="74" width="30" height="151" />
          <rect x="758" y="96" width="24" height="129" />
        </g>

        {/* Distant Hills */}
        <path
          d="M0 198 Q180 142 360 182 Q560 132 800 186 L800 225 L0 225 Z"
          fill={t.hillFar}
        />

        {/* Twin Aurelia Sanctuary Conservatories */}
        <g>
          {/* Main Central Biosphere Dome */}
          <path
            d="M276 218 A124 96 0 0 1 524 218 Z"
            fill={timeOfDay === 'night' ? '#0C3B4D' : '#1E5B66'}
            fillOpacity={timeOfDay === 'day' ? 0.55 : 0.72}
            stroke={timeOfDay === 'sunset' ? '#F0D6A0' : '#3EECE7'}
            strokeWidth="1.6"
          />
          {[320, 360, 400, 440, 480].map((x) => (
            <path
              key={x}
              d={`M${x} 218 Q400 142 400 122`}
              fill="none"
              stroke={timeOfDay === 'sunset' ? '#F0D6A0' : '#5CE0A8'}
              strokeOpacity="0.45"
              strokeWidth="1"
            />
          ))}
          {/* Side Pavilion Dome */}
          <path
            d="M150 218 A66 48 0 0 1 282 218 Z"
            fill="#0F3D45"
            fillOpacity="0.65"
            stroke="#3EECE7"
            strokeOpacity="0.65"
            strokeWidth="1.2"
          />
          {/* Sky-Bridge Promenade Arch */}
          <path
            d="M500 196 Q586 156 670 202"
            fill="none"
            stroke="#D9B471"
            strokeWidth="2.2"
            strokeOpacity={0.85}
          />
        </g>

        {/* Midground Sanctuary Forest Ridge */}
        <path
          d="M0 218 Q130 190 290 212 Q470 188 640 214 Q730 198 800 212 L800 228 L0 228 Z"
          fill={t.hillMid}
        />

        {/* Reflecting Lumaqua Lake */}
        <rect x="0" y="222" width="800" height="98" fill={`url(#park-water-${timeOfDay})`} />
        <line x1="0" y1="222" x2="800" y2="222" stroke="#D9B471" strokeOpacity="0.45" strokeWidth="1" />

        {/* Water Reflections */}
        <g opacity={timeOfDay === 'day' ? 0.35 : 0.72}>
          <ellipse cx={t.orbX} cy="244" rx={t.orbR * 1.4} ry="3.5" fill={t.haloColor} fillOpacity="0.45" />
          <ellipse cx={t.orbX} cy="260" rx={t.orbR * 0.9} ry="2.6" fill={t.haloColor} fillOpacity="0.3" />
          <ellipse cx="400" cy="246" rx="92" ry="3.2" fill="#3EECE7" fillOpacity="0.22" />
          <ellipse cx="400" cy="266" rx="64" ry="2.2" fill="#5CE0A8" fillOpacity="0.18" />
        </g>

        {/* Evening Promenade Lanterns */}
        <g opacity={t.lanternOpacity}>
          {[140, 210, 290, 355, 445, 510, 588, 658].map((lx, idx) => (
            <g key={lx}>
              <circle cx={lx} cy={216} r={idx % 2 === 0 ? 5 : 4} fill={idx % 2 === 0 ? '#D9B471' : '#3EECE7'} fillOpacity="0.32" />
              <circle cx={lx} cy={216} r="1.8" fill={idx % 2 === 0 ? '#FFE5A8' : '#7BF5F1'} />
              <line x1={lx} y1={222} x2={lx} y2={244} stroke={idx % 2 === 0 ? '#D9B471' : '#3EECE7'} strokeOpacity="0.28" strokeWidth="1.2" />
            </g>
          ))}
        </g>
      </svg>

      {/* Top Mode Bar */}
      <div className="absolute left-3 right-3 top-3 flex flex-wrap items-center justify-between gap-2">
        <span
          className="rounded-md border border-[#1D3566]/80 bg-[#060F22]/85 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.1em] backdrop-blur-xs"
          style={{ color: t.badgeColor }}
        >
          {t.badge}
        </span>

        {onSelectTime && (
          <div className="inline-flex rounded-md border border-[#1D3566] bg-[#060F22]/85 p-0.5 backdrop-blur-xs">
            {(['day', 'sunset', 'night'] as ParkTimeOfDay[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => onSelectTime(mode)}
                className={`rounded px-2 py-0.5 font-mono text-[10px] capitalize transition-colors ${
                  timeOfDay === mode
                    ? 'bg-[#D9B471] font-semibold text-[#060F22]'
                    : 'text-[#A7B9DC] hover:text-white'
                }`}
              >
                {mode === 'day' ? 'Daytime' : mode === 'sunset' ? 'Sunset' : 'Nighttime'}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Bottom Narrative Caption */}
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#060F22] via-[#060F22]/75 to-transparent p-4">
        <h3 className="font-editorial text-sm font-semibold text-white">{title}</h3>
        <p className="mt-0.5 text-[11px] leading-relaxed text-[#A7B9DC]">{subtitle}</p>
      </div>
    </div>
  );
}

const WEST_DISTRICTS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M'];
const EAST_DISTRICTS = ['N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z'];

export type MasterplanFilter = 'all' | 'west' | 'east' | 'towers';

export function MasterplanSchematic({
  compact = false,
  onSelectDistrict,
}: {
  compact?: boolean;
  onSelectDistrict?: (letter: string, side: 'West' | 'East') => void;
}) {
  const [filter, setFilter] = useState<MasterplanFilter>('all');
  const [selected, setSelected] = useState<{
    kind: 'district' | 'tower' | 'park';
    label: string;
    detail: string;
    side?: 'West' | 'East';
    letter?: string;
  }>({
    kind: 'park',
    label: 'Aurelia Sanctuary Great Park · 4M sq. ft.',
    detail: '100 Village Shops (80k sf net) · Click any West A–M or East N–Z block to inspect',
  });

  const handleDistrictClick = (letter: string, side: 'West' | 'East') => {
    const sf = side === 'West' ? '384,615 sf' : '384,615 sf';
    setSelected({
      kind: 'district',
      label: `District ${letter} · ${side} Concourse`,
      detail: `~${sf} target baseline · Part of 10M sf 26-District inventory`,
      side,
      letter,
    });
    onSelectDistrict?.(letter, side);
  };

  const handleTowerClick = (side: 'West' | 'East', idx: number) => {
    const code = `${side === 'West' ? 'T-L' : 'T-R'}${String(idx + 1).padStart(2, '0')}`;
    setSelected({
      kind: 'tower',
      label: `Tower ${code} · ${side} Skyline`,
      detail: '~142,857 sf avg vertical lens (non-additive view of the 10M sf pool)',
      side,
    });
  };

  return (
    <div className="flex h-full flex-col justify-between bg-[#060F22]">
      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1D3566] px-3.5 py-2">
        <div className="flex items-center gap-1">
          {(
            [
              { id: 'all', label: 'All 26' },
              { id: 'west', label: 'West A–M' },
              { id: 'east', label: 'East N–Z' },
              { id: 'towers', label: '70 Towers' },
            ] as { id: MasterplanFilter; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`whitespace-nowrap rounded px-2 py-1 font-mono text-[10px] font-medium transition-colors ${
                filter === tab.id
                  ? 'bg-[#D9B471] text-[#060F22]'
                  : 'text-[#A7B9DC] hover:bg-[#0B1B3A] hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <span className="font-mono text-[10px] tabular-nums text-[#3EECE7] whitespace-nowrap">
          10M sf · +4M Park
        </span>
      </div>

      {/* Interactive SVG Masterplan */}
      <div className={`relative flex-1 px-2 ${compact ? 'py-2' : 'py-3'}`}>
        <svg viewBox="0 0 460 220" className="h-full w-full block" role="img" aria-label="Interactive Digital Commerce Square Masterplan Schematic">
          {/* Background CAD Grid */}
          <defs>
            <pattern id="dcs-cad-grid" width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M20 0 L0 0 0 20" fill="none" stroke="#162B54" strokeWidth="0.6" />
            </pattern>
          </defs>
          <rect width="460" height="220" fill="url(#dcs-cad-grid)" />

          {/* Aurelia Sanctuary Great Park (North Crown) */}
          <g
            className="cursor-pointer"
            onClick={() =>
              setSelected({
                kind: 'park',
                label: 'Aurelia Sanctuary Great Park · 4M sq. ft.',
                detail: '8 Experiences · 100 Village Shops ($57,900/mo ask) · Sky Adventure Reserve',
              })
            }
          >
            <ellipse
              cx="230"
              cy="34"
              rx="145"
              ry="24"
              fill="#0A3336"
              fillOpacity={filter === 'all' ? 0.92 : 0.45}
              stroke="#3EECE7"
              strokeWidth={selected.kind === 'park' ? 1.8 : 1}
            />
            <ellipse cx="230" cy="34" rx="52" ry="11" fill="#10596A" fillOpacity="0.65" />
            <text
              x="230"
              y="37"
              textAnchor="middle"
              className="fill-[#E5FFFD] font-mono text-[8.5px] font-semibold"
            >
              AURELIA GREAT PARK · 4M SF
            </text>
          </g>

          {/* Central Sovereign Commerce Promenade */}
          <rect x="208" y="62" width="44" height="128" fill="#0B1B3A" stroke="#D9B471" strokeOpacity="0.45" strokeDasharray="3 2" />
          <line x1="230" y1="62" x2="230" y2="190" stroke="#00B7B3" strokeOpacity="0.55" strokeWidth="1" />
          <text
            x="230"
            y="128"
            textAnchor="middle"
            transform="rotate(-90 230 128)"
            className="fill-[#8FA4CD] font-mono text-[7px] tracking-[0.14em]"
          >
            SOVEREIGN PROMENADE
          </text>

          {/* West Wing Districts A–M */}
          {WEST_DISTRICTS.map((letter, idx) => {
            const col = idx < 7 ? 0 : 1;
            const row = idx < 7 ? idx : idx - 7;
            const x = col === 0 ? 116 : 162;
            const y = 66 + row * 18;
            const active = selected.kind === 'district' && selected.letter === letter;
            const dimmed = filter === 'east' || filter === 'towers';
            return (
              <g
                key={letter}
                className="cursor-pointer transition-opacity"
                opacity={dimmed ? 0.25 : 1}
                onClick={() => handleDistrictClick(letter, 'West')}
              >
                <rect
                  x={x}
                  y={y}
                  width="38"
                  height="14"
                  rx="2.5"
                  fill={active ? '#D9B471' : '#0E2249'}
                  stroke={active ? '#FFF3D1' : '#D9B471'}
                  strokeOpacity={active ? 1 : 0.6}
                  strokeWidth={active ? 1.4 : 0.8}
                />
                <text
                  x={x + 19}
                  y={y + 9.8}
                  textAnchor="middle"
                  className={`font-mono text-[8px] font-semibold ${active ? 'fill-[#060F22]' : 'fill-white'}`}
                >
                  {letter}
                </text>
              </g>
            );
          })}

          {/* East Wing Districts N–Z */}
          {EAST_DISTRICTS.map((letter, idx) => {
            const col = idx < 7 ? 0 : 1;
            const row = idx < 7 ? idx : idx - 7;
            const x = col === 0 ? 260 : 306;
            const y = 66 + row * 18;
            const active = selected.kind === 'district' && selected.letter === letter;
            const dimmed = filter === 'west' || filter === 'towers';
            return (
              <g
                key={letter}
                className="cursor-pointer transition-opacity"
                opacity={dimmed ? 0.25 : 1}
                onClick={() => handleDistrictClick(letter, 'East')}
              >
                <rect
                  x={x}
                  y={y}
                  width="38"
                  height="14"
                  rx="2.5"
                  fill={active ? '#00B7B3' : '#0B2340'}
                  stroke={active ? '#C9FFFD' : '#00B7B3'}
                  strokeOpacity={active ? 1 : 0.65}
                  strokeWidth={active ? 1.4 : 0.8}
                />
                <text
                  x={x + 19}
                  y={y + 9.8}
                  textAnchor="middle"
                  className={`font-mono text-[8px] font-semibold ${active ? 'fill-[#060F22]' : 'fill-[#D5F8F6]'}`}
                >
                  {letter}
                </text>
              </g>
            );
          })}

          {/* 70 Flanking Towers Lens (35 West + 35 East nodes represented in 7x5 matrix clusters) */}
          {Array.from({ length: 35 }).map((_, idx) => {
            const row = Math.floor(idx / 5);
            const col = idx % 5;
            const highlight = filter === 'towers';
            const dimmed = filter === 'west' || filter === 'east';
            const wx = 26 + col * 16;
            const wy = 70 + row * 17;
            const ex = 362 + col * 16;
            const ey = 70 + row * 17;
            return (
              <g key={`tw-${idx}`}>
                <rect
                  x={wx}
                  y={wy}
                  width="11"
                  height="11"
                  rx="2"
                  className="cursor-pointer"
                  opacity={dimmed ? 0.2 : highlight ? 1 : 0.55}
                  fill={highlight ? '#62C8FF' : '#183462'}
                  stroke="#62C8FF"
                  strokeWidth="0.6"
                  onClick={() => handleTowerClick('West', idx)}
                />
                <rect
                  x={ex}
                  y={ey}
                  width="11"
                  height="11"
                  rx="2"
                  className="cursor-pointer"
                  opacity={dimmed ? 0.2 : highlight ? 1 : 0.55}
                  fill={highlight ? '#62C8FF' : '#183462'}
                  stroke="#62C8FF"
                  strokeWidth="0.6"
                  onClick={() => handleTowerClick('East', idx)}
                />
              </g>
            );
          })}

          {/* Wing Labels */}
          <text x="64" y="61" textAnchor="middle" className="fill-[#62C8FF] font-mono text-[7px]">
            T-L01–35
          </text>
          <text x="399" y="61" textAnchor="middle" className="fill-[#62C8FF] font-mono text-[7px]">
            T-R01–35
          </text>

          {/* Digital Commerce Square (South Gate) */}
          <rect x="160" y="196" width="140" height="16" rx="3" fill="#0B1B3A" stroke="#D9B471" strokeWidth="1" />
          <text x="230" y="207" textAnchor="middle" className="fill-[#D9B471] font-mono text-[7px] font-semibold">
            DIGITAL COMMERCE SQUARE
          </text>
        </svg>
      </div>

      {/* Live Inspection Readout */}
      <div className="border-t border-[#1D3566] bg-[#08152F] px-3.5 py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <span className="font-mono text-[11px] font-semibold text-[#D9B471]">
            {selected.label}
          </span>
          {selected.kind === 'tower' && (
            <span className="font-mono text-[10px] text-[#62C8FF]">Non-additive lens</span>
          )}
        </div>
        <p className="mt-0.5 text-[11px] leading-snug text-[#A7B9DC]">{selected.detail}</p>
      </div>
    </div>
  );
}

export function NonAdditiveTooltip({
  label = '10M sq. ft. non-additive',
}: {
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <span ref={ref} className="relative inline-flex items-center align-middle">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        aria-label="Non-additive inventory guardrail"
        className="inline-flex items-center gap-1 whitespace-nowrap rounded border border-[#62C8FF]/40 bg-[#060F22] px-1.5 py-0.5 font-mono text-[9.5px] font-medium text-[#62C8FF] transition-colors hover:border-[#62C8FF] focus:outline-none focus-visible:ring-1 focus-visible:ring-[#62C8FF]"
      >
        <Info className="h-2.5 w-2.5 shrink-0" />
        <span>{label}</span>
      </button>
      {open && (
        <div
          role="tooltip"
          className="absolute bottom-full left-1/2 z-40 mb-2 w-72 -translate-x-1/2 rounded-lg border border-[#62C8FF]/45 bg-[#060F22] p-3 text-left text-[11px] leading-relaxed text-[#D5E1F5] shadow-2xl"
        >
          <div className="mb-1 flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[#62C8FF]">
              Single-Baseline Rule
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-[#8FA4CD] hover:text-white"
              aria-label="Close tooltip"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
          <p>
            The <strong className="text-white">70 Towers (~142,857 sq. ft. avg)</strong> express the vertical lens of the exact same{' '}
            <strong className="text-[#D9B471]">10,000,000 sq. ft.</strong> 26-District baseline. Never sum them as 20,000,000 sq. ft.
          </p>
        </div>
      )}
    </span>
  );
}
