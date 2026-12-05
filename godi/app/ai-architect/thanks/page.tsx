import Link from 'next/link';
export const metadata = { title: 'Thank you — GIP admissions' };
export default async function Thanks({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const { ref } = await searchParams;
  return (
    <main className="min-h-dvh grid place-items-center p-6">
      <div className="max-w-lg text-center">
        <svg width="64" height="64" viewBox="0 0 64 64" className="mx-auto" aria-hidden><circle cx="32" cy="32" r="30" fill="#0b1530" stroke="#c8f03c" /><path d="M20 33l8 8 16-17" stroke="#c8f03c" strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
        <h1 className="font-display text-[32px] font-semibold mt-6">Thank you — we have your enquiry.</h1>
        <p className="text-soft mt-3 text-[16px]">GIP admissions will review it and reply by your preferred contact method. {ref && <>Your reference is <span className="text-lime font-semibold num">{ref}</span>.</>}</p>
        <p className="text-muted mt-3 text-[14px]">You can ask us to correct or delete your details at any time by replying to our message.</p>
        <Link href="/ai-architect" className="btn mt-8">Back to the programme</Link>
      </div>
    </main>
  );
}
