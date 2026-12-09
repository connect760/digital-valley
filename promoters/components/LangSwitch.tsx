import { setLocale } from '@/app/actions';
import { LOCALES, LOCALE_NAMES, type Locale } from '@/lib/i18n';
export function LangSwitch({ current }: { current: Locale }) {
  return (
    <form action={setLocale} className="glass flex p-1 gap-1 !rounded-full" aria-label="Language">
      {LOCALES.filter((l) => l !== 'rw').map((l) => <button key={l} name="locale" value={l} aria-pressed={current === l} className={`px-3 py-1.5 rounded-full text-xs font-semibold ${current === l ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white' : 'text-white/70 hover:text-white'}`} title={LOCALE_NAMES[l]}>{l.toUpperCase()}</button>)}
    </form>
  );
}
