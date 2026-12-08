'use client';
export function PrintButton() { return <button type="button" onClick={() => window.print()} className="btn btn-ghost w-full print:hidden">Print or save as PDF</button>; }
