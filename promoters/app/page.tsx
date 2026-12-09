import Link from 'next/link';
import { currentUser } from '@/lib/auth';
import { pageLocale } from '@/lib/lang';
import { landing } from '@/lib/landing-i18n';
import { Avatar, DemoBanner } from '@/components/ui';
import { LangSwitch } from '@/components/LangSwitch';

export default async function Landing() {
  const u = await currentUser(); const loc = await pageLocale(); const L = landing[loc];
  const home = u ? (u.promoter ? '/dashboard' : '/manager') : '/login';
  return (
    <main className="min-h-dvh flex flex-col" lang={loc}>
      <DemoBanner />
      <header className="max-w-5xl w-full mx-auto px-5 pt-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2"><div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-400 to-violet-600" /><div className="leading-tight"><div className="font-bold">Digital Valley</div><div className="text-[10px] muted">by Global Institute of People LLC, USA</div></div></div>
        <div className="flex items-center gap-2"><LangSwitch current={loc} /><Link href={home} className="btn btn-ghost btn-sm hidden sm:inline-flex">{u ? L.open : L.signIn}</Link></div>
      </header>
      <section className="max-w-5xl w-full mx-auto px-5 pt-10 sm:pt-16 pb-10 grid lg:grid-cols-[1.2fr_1fr] gap-10 items-center">
        <div className="space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-300/40 bg-cyan-300/10 px-3 py-1.5 text-xs sm:text-sm font-semibold text-cyan-100">🏛️ {L.kicker}</div>
          <h1 className="text-4xl sm:text-6xl font-extrabold leading-[1.05] tracking-tight">{L.title1} <span className="grad-text">{L.title2}</span> {L.title3}</h1>
          <p className="text-lg muted max-w-xl">{L.lead}</p>
          <div className="inline-flex items-center gap-2 rounded-2xl border border-amber-300/50 bg-amber-300/15 px-4 py-2.5 text-sm sm:text-base font-bold text-amber-100">🎓 {L.who}</div>
          <div className="flex flex-wrap gap-3"><Link className="btn btn-primary text-base px-7" href={home}>{u ? L.open : L.signIn} →</Link><Link href="/join" className="btn btn-ghost">{L.join}</Link><a href="#how" className="btn btn-ghost">{L.how}</a></div>
        </div>
        <div className="glass-strong p-5 space-y-4 shadow-2xl shadow-violet-900/40">
          <div className="flex items-center gap-3"><Avatar /><div><div className="font-bold leading-tight">AI Chief Sales Officer</div><div className="text-[11px] muted">Digital Valley Academy Growth Operations</div></div></div>
          {L.aiExamples.map((x, i) => <div key={i} className={`text-sm rounded-2xl px-4 py-2.5 ${i % 2 ? 'glass' : 'bg-gradient-to-br from-blue-600/80 to-violet-600/80 ml-8'}`}>{x}</div>)}
        </div>
      </section>
      <section className="max-w-5xl w-full mx-auto px-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
        {L.stats.map(([n, d]) => <div key={d} className="glass p-4"><div className="text-3xl font-extrabold grad-text">{n}</div><div className="text-xs muted mt-1">{d}</div></div>)}
      </section>
      <section className="max-w-5xl w-full mx-auto px-5 pt-14 space-y-5">
        <h2 className="text-2xl font-bold">{L.trustTitle}</h2>
        <div className="grid sm:grid-cols-2 gap-3">{L.trust.map(([i, h, d]) => (
          <div key={h} className="glass p-5 flex gap-4"><div className="w-12 h-12 shrink-0 rounded-2xl bg-white/10 flex items-center justify-center text-2xl">{i}</div><div><div className="font-semibold">{h}</div><p className="text-sm muted mt-1">{d}</p></div></div>))}</div>
        <div className="glass px-5 py-4 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs sm:text-sm text-center">
          <span>🇺🇸 <b>Global Institute of People LLC</b>, USA</span><span className="muted">·</span><span>🇷🇼 <b>GIP RWANDA LTD</b>, Rwanda</span><span className="muted">·</span><span>🎓 <b>Digital Valley Academy</b></span>
        </div>
      </section>
      <section id="how" className="max-w-5xl w-full mx-auto px-5 pt-14 space-y-5">
        <h2 className="text-2xl font-bold">{L.how}</h2>
        <div className="grid sm:grid-cols-3 gap-3">{L.steps.map(([h, d], i) => <div key={h} className="glass p-5"><div className="w-9 h-9 rounded-full bg-gradient-to-br from-cyan-400 to-violet-600 flex items-center justify-center font-bold">{i + 1}</div><div className="font-semibold mt-3">{h}</div><p className="text-sm muted mt-1">{d}</p></div>)}</div>
      </section>
      <section className="max-w-5xl w-full mx-auto px-5 pt-14 grid lg:grid-cols-2 gap-4">
        <div className="glass p-6"><h2 className="text-xl font-bold">🤖 {L.aiTitle}</h2><p className="muted mt-2">{L.aiBody}</p></div>
        <div className="glass p-6"><h2 className="text-xl font-bold">🛡️ {L.safeTitle}</h2><ul className="mt-2 space-y-2 text-sm muted">{L.safe.map((x) => <li key={x} className="pl-5 relative"><span className="absolute left-0 text-cyan-300">✓</span>{x}</li>)}</ul></div>
      </section>
      <section className="max-w-5xl w-full mx-auto px-5 pt-14"><div className="glass p-6"><h2 className="text-xl font-bold">🌍 {L.missionTitle}</h2><p className="muted mt-2">{L.missionBody}</p><a href="https://www.digitalvalley.space/charter" className="btn btn-ghost btn-sm mt-3">{L.charter} →</a></div></section>
      <section id="join" className="max-w-5xl w-full mx-auto px-5 pt-14"><div className="glass-strong p-6 sm:p-8 grid lg:grid-cols-[1fr_1.2fr] gap-6 items-center">
        <div><h2 className="text-3xl font-extrabold grad-text">{L.joinTitle}</h2><p className="muted mt-2">{L.joinBody}</p><Link href="/join" className="btn btn-primary mt-4">{L.join} →</Link></div>
        <div className="grid grid-cols-2 gap-3">{L.rewards.map(([n, d], i) => <div key={d} className={`glass p-4 text-center ${i === 0 ? 'ring-2 ring-amber-300/50' : ''}`}><div className="text-xl sm:text-2xl font-extrabold text-emerald-300">{n}</div><div className="text-xs muted mt-1">{d}</div></div>)}<p className="col-span-2 text-xs muted text-center">{L.rewardsNote}</p></div>
      </div></section>
      <section className="max-w-5xl w-full mx-auto px-5 pt-14 pb-6 text-center"><Link className="btn btn-primary text-base px-8" href={home}>{u ? L.open : L.signIn} →</Link></section>
      <footer className="max-w-5xl w-full mx-auto px-5 py-8 text-xs muted text-center">{L.footer} · <a className="underline" href="https://www.digitalvalley.space">digitalvalley.space</a></footer>
    </main>
  );
}
