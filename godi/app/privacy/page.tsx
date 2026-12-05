import { setting } from '@/lib/db';
import { CONSENT_WORDING } from '@/lib/programme.mjs';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Privacy notice — Global Institute of People' };
export default async function Privacy() {
  const contact = await setting('contact').catch(() => null);
  const S = ({ h, children }: { h: string; children: React.ReactNode }) => <section className="mt-8"><h2 className="font-display text-[20px] font-semibold">{h}</h2><div className="text-soft mt-2 space-y-2 text-[16px] leading-relaxed">{children}</div></section>;
  return (
    <main className="max-w-[760px] mx-auto px-5 py-14">
      <h1 className="font-display text-[34px] font-semibold">Privacy notice — programme enquiries</h1>
      <p className="text-muted mt-2 text-[14px]">Global Institute of People (GIP) · consent wording version {CONSENT_WORDING.version}</p>
      <S h="What we collect">Only what you give us in the enquiry form or tell our admissions team: your name, email, country, professional role and background, AI experience, learning objective, reasons for interest and preferred contact method. If you use our AI advisor, we keep the conversation so admissions can follow up on questions it could not answer.</S>
      <S h="Why we use it"><p>To answer your enquiry, assess whether the AI Architect & Strategic Advisor Certification fits your goals, and process your application and enrolment. We only send marketing if you separately opted in, and you can withdraw at any time.</p></S>
      <S h="How we decide who to contact">We prioritise enquiries using an explainable suitability score based on what you told us. It never uses nationality, ethnicity, religion, financial status or other sensitive attributes, and a person reviews it before any decision about you.</S>
      <S h="Automated assistants">Our website advisor and any voice assistant are AI and say so. They answer from approved programme information and cannot enrol you, change fees or make promises on GIP’s behalf.</S>
      <S h="Who can see it">Only authorised GIP admissions staff. Your data is stored in an access-controlled database, encrypted in transit, and every access-relevant action is logged.</S>
      <S h="How long we keep it">Enquiries that do not lead to enrolment are kept for up to 24 months after our last contact, then deleted. Records of enrolled students are kept as required for academic and financial records.</S>
      <S h="Your choices">You can ask us to show, correct or delete your data, or to stop contacting you{contact?.email ? <> — email <a className="text-lime" href={`mailto:${contact.email}`}>{contact.email}</a></> : ''}. We act on requests without undue delay.</S>
    </main>
  );
}
