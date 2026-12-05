import Link from 'next/link';
import { publicEnquiryAction } from '@/app/actions';
import { setting } from '@/lib/db';
import { PROGRAMME, CONSENT_WORDING } from '@/lib/programme.mjs';
import Script from 'next/script';
import { Advisor } from '@/components/Advisor';
const VOICE_AGENT_ID = process.env.NEXT_PUBLIC_GODI_VOICE_AGENT_ID || 'agent_8701m93sq5vne51a24fgx62s4b0e';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'AI Architect & Strategic Advisor Certification — Global Institute of People', description: 'Develop the strategic and technical capability to design, evaluate and deploy intelligent systems. 30 days of self-study. USD 400.', robots: { index: true } };

const FAQ: [string, string][] = [
  ['Who is the programme for?', 'Business executives, managers, consultants, analysts, developers, data and technology professionals, graduates and entrepreneurs who want to understand, architect and strategically apply AI.'],
  ['How long does it take?', '30 days of self-study, at your own pace within that period.'],
  ['What does it cost?', 'Tuition is USD 400. After your application is reviewed, admissions sends a secure payment link.'],
  ['Is there an internship?', `${PROGRAMME.internship}. Placement is not guaranteed; admissions confirms the terms with each applicant.`],
  ['Is the certification accredited?', 'Please ask admissions for current information on recognition. We do not make claims we cannot document.'],
  ['Does it guarantee a job?', 'No. The programme builds AI architecture and strategic-advisory capability; it does not guarantee employment, promotion or placement.'],
  ['Do I need technical experience?', 'No specific prerequisite is published. Tell us your background in the form and admissions will advise whether the programme fits your goals.'],
];

export default async function Landing({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const [contact, curriculum] = await Promise.all([setting('contact').catch(() => null), setting<string[]>('curriculum').catch(() => [])]);
  const ref = (sp.ref || '').toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 24);
  return (
    <div className="bg-ink-950">
      <header className="sticky top-0 z-30 bg-ink-950/85 backdrop-blur border-b border-line">
        <div className="max-w-[1200px] mx-auto px-5 h-16 flex items-center justify-between gap-4">
          <span className="font-display font-semibold tracking-tight text-[15px] sm:text-[17px]">Global Institute of People</span>
          <nav className="flex items-center gap-1 sm:gap-5 text-[14px] text-soft">
            <a href="#programme" className="hidden sm:inline hover:text-white">Programme</a>
            <a href="#who" className="hidden sm:inline hover:text-white">Who should apply</a>
            <a href="#faq" className="hidden md:inline hover:text-white">FAQ</a>
            <a href="#apply" className="btn btn-primary !min-h-10">Apply for admission</a>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-line">
        <div className="max-w-[1200px] mx-auto px-5 py-14 sm:py-20 grid lg:grid-cols-[1.05fr_1fr] gap-10 items-center">
          <div>
            <p className="text-lime text-[14px] font-medium">{PROGRAMME.name}</p>
            <h1 className="font-display text-[40px] sm:text-[58px] leading-[1.02] font-semibold tracking-tight mt-3" style={{ textWrap: 'balance' }}>Architect the Intelligence Behind Tomorrow.</h1>
            <p className="text-soft text-[18px] mt-5 max-w-xl">Develop the strategic and technical capability to design, evaluate and deploy intelligent systems.</p>
            <dl className="grid grid-cols-3 gap-3 mt-8 max-w-lg">
              {[['Tuition', `USD ${PROGRAMME.priceUsd}`], ['Study', '30 days'], ['Internship', '120 hours*']].map(([k, v]) => (
                <div key={k} className="card-flat px-4 py-3"><dt className="label">{k}</dt><dd className="font-display text-[20px] font-semibold mt-0.5 whitespace-nowrap">{v}</dd></div>
              ))}
            </dl>
            <div className="flex flex-wrap gap-3 mt-8">
              <a href="#apply" className="btn btn-primary !min-h-12 !px-6 text-[15px]">Apply for admission</a>
              <a href="#advisor" className="btn !min-h-12 !px-6 text-[15px]">Ask our AI advisor</a>
            </div>
            <p className="text-[12px] text-muted mt-4">*One-month internship component, subject to published eligibility and placement terms.</p>
          </div>
          <HeroArt />
        </div>
      </section>

      {/* Programme */}
      <section id="programme" className="max-w-[1200px] mx-auto px-5 py-16 grid lg:grid-cols-[1fr_1.2fr] gap-10">
        <div>
          <h2 className="font-display text-[32px] sm:text-[40px] leading-tight font-semibold tracking-tight">From using AI to designing it.</h2>
          <p className="text-soft mt-4 text-[17px]">The programme connects AI architecture with strategic advisory — so you can shape how organisations evaluate, adopt and deploy intelligent systems, not just use them.</p>
        </div>
        <div className="grid gap-3">
          {PROGRAMME.objectives.map((o: string, i: number) => (
            <div key={o} className="card p-5 flex gap-4"><span className="font-display text-lime text-[20px] font-semibold num">{i + 1}</span><p className="text-[16px]">{o}</p></div>
          ))}
        </div>
      </section>

      <section className="border-y border-line bg-ink-900/60">
        <div className="max-w-[1200px] mx-auto px-5 py-16 grid md:grid-cols-3 gap-5">
          <div className="card p-6"><h3 className="font-display text-[20px] font-semibold">30-day self-study</h3><p className="text-soft mt-2 text-[15px]">Study at your own pace within 30 days, alongside your work. Admissions shares the learning schedule when you enrol.</p></div>
          <div className="card p-6"><h3 className="font-display text-[20px] font-semibold">Internship component</h3><p className="text-soft mt-2 text-[15px]">{PROGRAMME.internship}. Placement is not guaranteed.</p></div>
          <div className="card p-6"><h3 className="font-display text-[20px] font-semibold">Tuition: USD 400</h3><p className="text-soft mt-2 text-[15px]">One fee, paid through a secure payment link after your application is reviewed. Your place is confirmed when payment is confirmed.</p></div>
        </div>
      </section>

      {/* Curriculum */}
      <section className="max-w-[1200px] mx-auto px-5 py-16">
        <h2 className="font-display text-[28px] sm:text-[34px] font-semibold tracking-tight">Curriculum</h2>
        {curriculum?.length ? (
          <ol className="grid sm:grid-cols-2 gap-3 mt-6">{curriculum.map((c, i) => <li key={c} className="card-flat p-4 flex gap-3"><span className="text-lime num font-semibold">{String(i + 1).padStart(2, '0')}</span><span>{c}</span></li>)}</ol>
        ) : <p className="text-soft mt-3 text-[16px] max-w-2xl">The detailed module outline is sent by GIP admissions on request. Tell us in the form below and we’ll email it to you.</p>}
      </section>

      {/* Who */}
      <section id="who" className="max-w-[1200px] mx-auto px-5 pb-16">
        <h2 className="font-display text-[28px] sm:text-[34px] font-semibold tracking-tight">Who should apply</h2>
        <ul className="flex flex-wrap gap-2.5 mt-6">{PROGRAMME.audience.map((a: string) => <li key={a} className="chip !text-[14px] !py-2 !px-4 text-soft">{a}</li>)}</ul>
      </section>

      {/* Advisor + Apply */}
      <section className="border-t border-line bg-ink-900/60">
        <div className="max-w-[1200px] mx-auto px-5 py-16 grid lg:grid-cols-2 gap-8 items-start">
          <div id="advisor" className="scroll-mt-20 grid gap-3"><Advisor />
            <p className="text-[13px] text-muted">Prefer to talk? Use the voice button at the bottom of the page — it is the same AI advisor, by voice (ElevenLabs). It will ask your permission before saving anything.</p>
            {/* @ts-expect-error custom element from the ElevenLabs widget */}
            <elevenlabs-convai agent-id={VOICE_AGENT_ID}></elevenlabs-convai>
            <Script src="https://unpkg.com/@elevenlabs/convai-widget-embed" strategy="lazyOnload" />
          </div>
          <div id="apply" className="scroll-mt-20">
            <h2 className="font-display text-[28px] sm:text-[34px] font-semibold tracking-tight">Apply for admission</h2>
            <p className="text-soft mt-2 mb-6 text-[15px]">Takes two minutes. Admissions reviews every application personally and replies by your preferred method.</p>
            {sp.error && <p role="alert" className="card-flat border-rose/50 text-rose px-4 py-3 text-[14px] mb-5">{sp.error}</p>}
            <form action={publicEnquiryAction} className="card p-5 sm:p-6 grid gap-4">
              <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
              <input type="hidden" name="ref" value={ref} />
              <input type="hidden" name="conversation" id="conversation-id" defaultValue="" />
              <div className="grid sm:grid-cols-2 gap-4">
                <F label="Full name" id="full_name"><input id="full_name" name="full_name" required maxLength={120} autoComplete="name" className="input" /></F>
                <F label="Email" id="email"><input id="email" name="email" type="email" required maxLength={160} autoComplete="email" className="input" /></F>
                <F label="Country of residence" id="country"><input id="country" name="country" defaultValue="United Arab Emirates" maxLength={80} autoComplete="country-name" className="input" /></F>
                <F label="Professional role" id="professional_role"><input id="professional_role" name="professional_role" required maxLength={120} placeholder="e.g. Operations manager" className="input" /></F>
              </div>
              <F label="Professional background (optional)" id="background"><input id="background" name="background" maxLength={300} placeholder="Industry, years of experience" className="input" /></F>
              <div className="grid sm:grid-cols-2 gap-4">
                <F label="AI experience" id="ai_experience">
                  <select id="ai_experience" name="ai_experience" className="input" defaultValue="beginner"><option value="none">None yet</option><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option></select>
                </F>
                <F label="Preferred contact" id="preferred_contact">
                  <select id="preferred_contact" name="preferred_contact" className="input"><option value="email">Email</option><option value="phone">Phone</option><option value="whatsapp">WhatsApp</option></select>
                </F>
              </div>
              <F label="What do you want to achieve with AI?" id="learning_objective"><textarea id="learning_objective" name="learning_objective" required maxLength={600} rows={2} className="input" placeholder="e.g. Lead AI adoption in my department" /></F>
              <F label="Why this programme, and why now? (optional)" id="reason_for_interest"><textarea id="reason_for_interest" name="reason_for_interest" maxLength={600} rows={2} className="input" /></F>
              <label className="flex gap-3 items-start text-[14px] leading-snug"><input type="checkbox" name="consent_enquiry" required className="mt-1 w-5 h-5 accent-[#c8f03c] shrink-0" /><span>{CONSENT_WORDING.enquiry} <Link href="/privacy" className="text-lime underline">Privacy notice</Link></span></label>
              <label className="flex gap-3 items-start text-[14px] leading-snug text-soft"><input type="checkbox" name="consent_marketing" className="mt-1 w-5 h-5 accent-[#c8f03c] shrink-0" /><span>{CONSENT_WORDING.marketing} (optional)</span></label>
              <button className="btn btn-primary !min-h-12 text-[15px]">Submit application enquiry</button>
            </form>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="max-w-[900px] mx-auto px-5 py-16">
        <h2 className="font-display text-[28px] sm:text-[34px] font-semibold tracking-tight mb-6">Frequently asked questions</h2>
        <div className="grid gap-2">{FAQ.map(([qq, a]) => (
          <details key={qq} className="card-flat px-5 py-4 group"><summary className="flex justify-between gap-4 font-medium text-[16px]">{qq}<span className="text-lime group-open:rotate-45 transition-transform text-[20px] leading-none">+</span></summary><p className="text-soft mt-3 text-[15px]">{a}</p></details>
        ))}</div>
      </section>

      <footer className="border-t border-line">
        <div className="max-w-[1200px] mx-auto px-5 py-10 flex flex-wrap justify-between gap-6 text-[14px] text-soft">
          <div><div className="font-display font-semibold text-white">Global Institute of People</div><div className="text-muted mt-1">{contact?.address || 'United Arab Emirates'}</div></div>
          <div className="grid gap-1">
            {contact?.email && <span>Admissions: <a className="text-lime" href={`mailto:${contact.email}`}>{contact.email}</a></span>}
            {contact?.phone && <span>Phone: {contact.phone}</span>}
            {contact?.whatsapp && <span>WhatsApp: {contact.whatsapp}</span>}
            <Link href="/privacy" className="text-muted hover:text-white">Privacy notice</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
function F({ label, id, children }: { label: string; id: string; children: React.ReactNode }) {
  return <div className="grid gap-1.5 min-w-0"><label htmlFor={id} className="label">{label}</label>{children}</div>;
}
function HeroArt() {
  // A layered "intelligent system" — data, models, orchestration, decisions — drawn as an architecture stack.
  const layers = [['Decisions & advisory', '#c8f03c'], ['Orchestration & governance', '#7cb8ff'], ['Models & reasoning', '#4f7cf0'], ['Data & signals', '#2a4aa8']];
  return (
    <div className="relative" aria-hidden>
      <svg viewBox="0 0 520 440" className="w-full sm:w-[76%] h-auto">
        <defs>
          <linearGradient id="slab" x1="0" x2="1"><stop offset="0" stopColor="#14245a" /><stop offset="1" stopColor="#0d1a42" /></linearGradient>
          <radialGradient id="glow" cx=".5" cy=".3" r=".6"><stop offset="0" stopColor="#c8f03c" stopOpacity=".18" /><stop offset="1" stopColor="#c8f03c" stopOpacity="0" /></radialGradient>
        </defs>
        <ellipse cx="260" cy="130" rx="240" ry="140" fill="url(#glow)" />
        {[...layers].reverse().map(([, c], i) => {
          const y = 300 - i * 70;
          return (
            <g key={i}>
              <path d={`M260 ${y - 46} L470 ${y + 6} L260 ${y + 58} L50 ${y + 6} Z`} fill="url(#slab)" stroke={c} strokeOpacity=".7" />
              <path d={`M50 ${y + 6} L50 ${y + 20} L260 ${y + 72} L470 ${y + 20} L470 ${y + 6} L260 ${y + 58} Z`} fill="#081024" stroke={c} strokeOpacity=".35" />
              {[0, 1, 2, 3, 4].map((k) => <circle key={k} cx={150 + k * 55} cy={y + 6 + (k % 2 ? -6 : 6)} r="3.5" fill={c} opacity=".9" />)}
            </g>
          );
        })}
        {[0, 1, 2].map((i) => <line key={i} x1={205 + i * 55} x2={205 + i * 55} y1={92} y2={318} stroke="#c8f03c" strokeOpacity=".35" strokeDasharray="3 6" className="flow-line" />)}
      </svg>
      <ul className="absolute right-0 top-0 bottom-0 hidden sm:flex flex-col justify-around py-6 text-right text-[12px] text-soft pointer-events-none">
        {layers.map(([l, c]) => <li key={l}><span className="inline-block w-2 h-2 rounded-full mr-2" style={{ background: c }} />{l}</li>)}
      </ul>
    </div>
  );
}
