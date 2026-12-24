/* Planet registry, compliance rules and the clearly labelled demonstration catalogue.
   Nothing here is a real merchant, person, project or statistic. Every demo record carries demo:true and
   is shown with a DEMO badge. Real records come only from registrations stored in the database. */

export const ENTITY = {
  name: 'Digital Valley',
  operator: 'Global Institute of People LLC (USA)',
  partner: 'VIP Network LLC (UAE), strategic partner',
  founder: 'Ahmer Hilal Shah',
};

/* Planets are built from one reusable template; each planet only supplies its identity and districts.
   status: active | preview | reserved | waitlist   (waitlist = compliance hold, see COMPLIANCE) */
export const PLANETS = [
  { id: 'america', name: 'Planet America', community: 'United States communities', status: 'preview', theme: 'commercial',
    colour: '#4f8dff', accent: '#e8c77a', tagline: 'First commercial demonstration: the Fifth Avenue district.',
    districts: [{ id: 'fifth-avenue', name: 'Fifth Avenue district', note: 'A design inspired by a great shopping avenue. Not affiliated with any real street association, landlord or brand.' },
      { id: 'commerce-square', name: 'Digital Commerce Square', href: '/digitalcommercesquare', note: 'The global commerce district of Planet America: 26 districts, exhibitions and the Great Park. A preview with sample listings; nothing is rented or charged.' }],
    review: 'Representation reviewed by the Digital Valley team only. Community review pending.' },
  { id: 'hausa', name: 'Planet Hausa', community: 'Hausa communities (West Africa and diaspora)', status: 'preview', theme: 'community',
    colour: '#d98b3a', accent: '#2f8f6a', tagline: 'First community economic demonstration: Economic Council headquarters.',
    districts: [{ id: 'council-quarter', name: 'Council Quarter', note: 'Architecture is a design study drawing on Hausa building traditions (earthen plaster, relief patterns, corner pinnacles). It must be reviewed and approved by Hausa community representatives before any public launch.' }],
    review: 'Community consultation not yet held. Names, imagery and cultural content are placeholders until Hausa representatives review and approve them.' },
];
export const PLANET_CAPACITY = 1000;   // charter: 1,000 community identities, one planet each
export const MEMBER_TARGET_PER_PLANET = 1000; // founder: 1,000 invited professionals, business people, scientists and educators per planet

/* Sanctions and export controls: mirrors the waitlist in the Foundational Charter (/charter). Applicants from these
   places can register interest, but nothing is activated until their status is cleared. Others are screened
   individually. Starting configuration for legal review, NOT legal advice. Counsel confirms it against OFAC. */
export const COMPLIANCE = {
  reviewed: '2026-12-07',
  charter: '/charter',
  source: 'https://ofac.treasury.gov/sanctions-programs-and-country-information',
  waitlist: ['Cuba', 'Iran', 'North Korea', 'Syria', 'Crimea region of Ukraine', 'Donetsk region of Ukraine', 'Luhansk region of Ukraine', 'Russia', 'Belarus', 'Venezuela'].map(name => ({ name })),
  screen: ['Myanmar', 'Sudan', 'South Sudan', 'Libya', 'Yemen', 'Somalia', 'Iraq', 'Lebanon', 'Nicaragua', 'Mali', 'Central African Republic', 'DR Congo', 'Zimbabwe', 'Afghanistan'].map(name => ({ name })),
};
export function complianceFor(country) {
  const n = String(country || '').trim().toLowerCase();
  if (!n) return { state: 'unknown' };
  const hit = list => list.some(c => n === c.name.toLowerCase() || n.startsWith(c.name.toLowerCase().split(' (')[0]));
  if (hit(COMPLIANCE.waitlist)) return { state: 'waitlist', note: 'Wait-listed: this jurisdiction is under comprehensive US sanctions. The record is kept on hold and is not activated until there is legal clearance.' };
  if (hit(COMPLIANCE.screen)) return { state: 'screen', note: 'Needs individual sanctions screening by the compliance team before activation.' };
  return { state: 'clear' };
}

export const COUNTRIES = ['United States', 'United Arab Emirates', 'Nigeria', 'Niger', 'Ghana', 'Cameroon', 'Chad', 'Sudan', 'Benin', 'Togo', 'Burkina Faso', 'Mali', 'Kenya', 'Rwanda', 'South Africa', 'Egypt', 'Morocco', 'Saudi Arabia', 'Qatar', 'Pakistan', 'India', 'Bangladesh', 'United Kingdom', 'Canada', 'France', 'Germany', 'Italy', 'Spain', 'Turkey', 'China', 'Japan', 'South Korea', 'Singapore', 'Malaysia', 'Indonesia', 'Australia', 'Brazil', 'Mexico', 'Cuba', 'Iran', 'North Korea', 'Russia', 'Belarus', 'Venezuela', 'Syria', 'Ukraine', 'Crimea region of Ukraine', 'Donetsk region of Ukraine', 'Luhansk region of Ukraine', 'Myanmar', 'Sudan', 'Other'];

/* ---------- Fifth Avenue, one block between Valley Street and Orbit Street (fictional cross streets) ----------
   Every frontage building has a job. side: +1 east (faces west), -1 west (faces east). z0..z1 along the avenue. */
export const FIFTH_AVENUE = [
  { id: 'fa-halvane', side: 1, z0: 36, z1: 60, type: 'beaux', floors: 9, mansard: true, kind: 'showroom', walkIn: true, merchant: 'demo-jeweller', name: 'Halvane · Fine Jewellery', brand: 'HALVANE', sub: 'FINE JEWELLERY · DEMO BRAND', style: 'jewel', serif: true },
  { id: 'fa-merchant', side: 1, z0: 14, z1: 36, type: 'modern', floors: 13, kind: 'merchant-centre', name: 'Merchant Registration Centre', brand: 'MERCHANT CENTRE', sub: 'DIGITAL VALLEY', style: 'service', accent: '#bfe3ff' },
  { id: 'fa-pro', side: 1, z0: -14, z1: 14, type: 'deco', floors: 30, kind: 'professional', name: 'Professional Exchange Tower', brand: 'PROFESSIONAL EXCHANGE', sub: 'DIGITAL VALLEY', style: 'service', accent: '#e8c77a' },
  { id: 'fa-unit-a', side: 1, z0: -36, z1: -14, type: 'brick', floors: 11, kind: 'available', name: 'Storefront A available', style: 'available' },
  { id: 'fa-unit-b', side: 1, z0: -60, z1: -36, type: 'beaux', floors: 12, kind: 'available', name: 'Storefront B available', style: 'available' },
  { id: 'fa-orrery', side: -1, z0: 38, z1: 60, type: 'brick', floors: 10, kind: 'showroom', merchant: 'demo-watchmaker', name: 'Orrery & Vale · Watches', brand: 'ORRERY & VALE', sub: 'WATCHMAKERS · DEMO BRAND', style: 'luxury', serif: true, awning: '#14241d' },
  { id: 'fa-castellan', side: -1, z0: 14, z1: 38, type: 'beaux', floors: 11, mansard: true, kind: 'showroom', merchant: 'demo-atelier', name: 'Castellan · Leather', brand: 'CASTELLAN', sub: 'LEATHER ATELIER · DEMO BRAND', style: 'classic', serif: true, awning: '#3a1f16' },
  { id: 'fa-concierge', side: -1, z0: -12, z1: 14, type: 'modern', floors: 18, kind: 'ai-concierge', name: 'AI Shopping Concierge', brand: 'AI CONCIERGE', sub: 'ASK ANYTHING · DIGITAL VALLEY', style: 'modern', accent: '#9fe3ff' },
  { id: 'fa-office', side: -1, z0: -36, z1: -12, type: 'deco', floors: 16, kind: 'merchant-dashboard', name: 'Merchant Office (dashboards)', brand: 'MERCHANT OFFICE', sub: 'DIGITAL VALLEY', style: 'service', accent: '#e8c77a' },
  { id: 'fa-unit-c', side: -1, z0: -60, z1: -36, type: 'brick', floors: 9, kind: 'available', name: 'Storefront C available', style: 'available' },
];
export const CROSSINGS = [{ z: 72, w: 24, name: 'Valley St' }, { z: -72, w: 24, name: 'Orbit St' }];

/* Demo merchants, products and directory entries live in /planets/data/demo.json so the browser and the
   AI gateway read the same labelled records. */
export async function loadDemo() { const r = await fetch(new URL('../data/demo.json', import.meta.url)); return r.json(); }

/* ---------- Planet Hausa: Council Quarter places ---------- */
export const HAUSA_PLACES = [
  { id: 'hz-gate', kind: 'entry', name: 'Planet Hausa arrival gate', x: 0, z: 46 },
  { id: 'hz-community', kind: 'community-centre', name: 'Community Centre', x: -30, z: 8 },
  { id: 'hz-council', kind: 'council-hq', name: 'Economic Council Headquarters', x: 0, z: -34 },
  { id: 'hz-enterprise', kind: 'enterprise', name: 'Local Enterprise Support Centre', x: 32, z: 6 },
  { id: 'hz-partners', kind: 'partnerships', name: 'International Partnership Pavilion', x: 34, z: -30 },
  { id: 'hz-research', kind: 'research', name: 'Research & Impact Office', x: -34, z: -30 },
];

/* Country-level context indicators, fetched live from the World Bank Open Data API in the visitor's browser.
   Hausa communities live mainly in northern Nigeria and southern Niger, so these are COUNTRY-level figures,
   not Hausa-specific figures. They are labelled that way everywhere they appear. */
export const INDICATORS = [
  { id: 'NY.GDP.PCAP.CD', name: 'GDP per capita (current US$)' },
  { id: 'NY.GDP.MKTP.KD.ZG', name: 'GDP growth (annual %)' },
  { id: 'SL.UEM.TOTL.ZS', name: 'Unemployment, total (% of labour force, modelled ILO estimate)' },
  { id: 'IT.NET.USER.ZS', name: 'Individuals using the Internet (% of population)' },
  { id: 'SE.ADT.LITR.ZS', name: 'Adult literacy rate (% of people 15+)' },
  { id: 'SP.POP.TOTL', name: 'Population, total' },
];
export const INDICATOR_COUNTRIES = [{ code: 'NGA', name: 'Nigeria' }, { code: 'NER', name: 'Niger' }];
