export function Logo({ small = false }: { small?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <svg width={small ? 26 : 32} height={small ? 26 : 32} viewBox="0 0 32 32" aria-hidden>
        <circle cx="16" cy="16" r="15" fill="#0b1530" stroke="#1d2a52" />
        <path d="M7 19c4-7 8-10 18-11" stroke="#3d63d6" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        <path d="M7 23c5-4 9-6 18-6" stroke="#7cb8ff" strokeWidth="2.2" fill="none" strokeLinecap="round" opacity=".8" />
        <circle cx="25" cy="8" r="2.6" fill="#c8f03c" />
      </svg>
      <span className="leading-none">
        <span className={`font-display font-semibold tracking-tight ${small ? 'text-[15px]' : 'text-[17px]'}`}>GODI <span className="text-lime">2.0</span></span>
        {!small && <span className="block text-[11px] text-muted mt-0.5">Global Institute of People</span>}
      </span>
    </span>
  );
}
