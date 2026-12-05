import { LEGAL_VERSION } from '@/lib/legal';
// Printable consent form for applicants aged 16 or 17 (white page for printing).
export default function ConsentForm() {
  const line = <span className="inline-block border-b border-black/60 min-w-64 align-bottom">&nbsp;</span>;
  return (
    <main className="min-h-dvh bg-white text-black p-8 print:p-0">
      <div className="max-w-2xl mx-auto space-y-5 text-[15px] leading-relaxed">
        <div className="flex justify-between items-start"><div><h1 className="text-2xl font-bold">Consent form for a participant aged 16 or 17</h1><p className="text-sm">Rwanda Female Digital Promoter Programme · GIP RWANDA LTD</p></div><span className="text-xs print:hidden">Use your browser’s Print (Ctrl/Cmd + P)</span></div>
        <p>I, {line}, am the (tick one) ☐ parent / legal guardian ☐ community leader who referred the participant named below.</p>
        <p>Participant’s full name: {line}<br />Date of birth: {line} &nbsp; District: {line}</p>
        <p>I have read the Programme terms and reward rules, the Privacy notice and the Safeguarding code (version {LEGAL_VERSION}). I understand that:</p>
        <ul className="list-disc pl-6 space-y-1">
          <li>she will take part in training and, with her supervisor’s approval, in promoting Digital Valley Academy to families;</li>
          <li>she may earn a food basket (50,000 RWF value) for her first verified student enrolment each month and 25,000 RWF cash for each further verified enrolment, up to 250,000 RWF a month in total including the basket;</li>
          <li>her activities will take place outside school hours, never alone in private homes, and under an adult supervisor;</li>
          <li>rewards will be paid to this mobile money number: {line};</li>
          <li>I can withdraw this consent at any time by contacting the programme team.</li>
        </ul>
        <p>I give my consent for her to take part.</p>
        <p>Name: {line}<br />Phone: {line}<br />National ID number: {line}<br />Signature: {line} &nbsp; Date: {line}</p>
        <p className="text-xs">For programme staff: received by {line} on {line}. Keep the signed form on file.</p>
        <p className="text-xs text-gray-600">Draft for legal review before use.</p>
      </div>
    </main>
  );
}
