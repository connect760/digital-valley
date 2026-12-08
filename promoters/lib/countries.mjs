// African countries the programme can recruit in: up to 50 promoters per country (PROMOTERS_PER_COUNTRY).
// iso = ISO 3166-1 alpha-2, dial = international calling code, cur = ISO 4217 currency.
export const PROMOTERS_PER_COUNTRY = Number(process.env.PROMOTERS_PER_COUNTRY || 50);
export const TEAMS_PER_COUNTRY = 10; // teams of five
export const COUNTRIES = [
  ['DZ', 'Algeria', '213', 'DZD'], ['AO', 'Angola', '244', 'AOA'], ['BJ', 'Benin', '229', 'XOF'], ['BW', 'Botswana', '267', 'BWP'],
  ['BF', 'Burkina Faso', '226', 'XOF'], ['BI', 'Burundi', '257', 'BIF'], ['CV', 'Cabo Verde', '238', 'CVE'], ['CM', 'Cameroon', '237', 'XAF'],
  ['CF', 'Central African Republic', '236', 'XAF'], ['TD', 'Chad', '235', 'XAF'], ['KM', 'Comoros', '269', 'KMF'], ['CG', 'Congo', '242', 'XAF'],
  ['CD', 'DR Congo', '243', 'CDF'], ['CI', 'Côte d’Ivoire', '225', 'XOF'], ['DJ', 'Djibouti', '253', 'DJF'], ['EG', 'Egypt', '20', 'EGP'],
  ['GQ', 'Equatorial Guinea', '240', 'XAF'], ['ER', 'Eritrea', '291', 'ERN'], ['SZ', 'Eswatini', '268', 'SZL'], ['ET', 'Ethiopia', '251', 'ETB'],
  ['GA', 'Gabon', '241', 'XAF'], ['GM', 'Gambia', '220', 'GMD'], ['GH', 'Ghana', '233', 'GHS'], ['GN', 'Guinea', '224', 'GNF'],
  ['GW', 'Guinea-Bissau', '245', 'XOF'], ['KE', 'Kenya', '254', 'KES'], ['LS', 'Lesotho', '266', 'LSL'], ['LR', 'Liberia', '231', 'LRD'],
  ['LY', 'Libya', '218', 'LYD'], ['MG', 'Madagascar', '261', 'MGA'], ['MW', 'Malawi', '265', 'MWK'], ['ML', 'Mali', '223', 'XOF'],
  ['MR', 'Mauritania', '222', 'MRU'], ['MU', 'Mauritius', '230', 'MUR'], ['MA', 'Morocco', '212', 'MAD'], ['MZ', 'Mozambique', '258', 'MZN'],
  ['NA', 'Namibia', '264', 'NAD'], ['NE', 'Niger', '227', 'XOF'], ['NG', 'Nigeria', '234', 'NGN'], ['RW', 'Rwanda', '250', 'RWF'],
  ['ST', 'São Tomé and Príncipe', '239', 'STN'], ['SN', 'Senegal', '221', 'XOF'], ['SC', 'Seychelles', '248', 'SCR'], ['SL', 'Sierra Leone', '232', 'SLE'],
  ['SO', 'Somalia', '252', 'SOS'], ['ZA', 'South Africa', '27', 'ZAR'], ['SS', 'South Sudan', '211', 'SSP'], ['SD', 'Sudan', '249', 'SDG'],
  ['TZ', 'Tanzania', '255', 'TZS'], ['TG', 'Togo', '228', 'XOF'], ['TN', 'Tunisia', '216', 'TND'], ['UG', 'Uganda', '256', 'UGX'],
  ['ZM', 'Zambia', '260', 'ZMW'], ['ZW', 'Zimbabwe', '263', 'ZWG'],
].map(([iso, name, dial, cur]) => ({ iso, name, dial, cur }));
export const COUNTRY = Object.fromEntries(COUNTRIES.map((c) => [c.iso, c]));
export const countryName = (iso) => COUNTRY[iso]?.name ?? iso;
export const flag = (iso) => (/^[A-Z]{2}$/.test(iso || '') ? String.fromCodePoint(...[...iso].map((ch) => 127397 + ch.charCodeAt(0))) : '🌍');

/** International digits for a phone typed locally (0…), with +, 00, or already international. */
export function intlPhone(raw, iso = 'RW') {
  const c = COUNTRY[iso] || COUNTRY.RW;
  let d = String(raw || '').replace(/\D/g, '');
  if (!d) return '';
  if (String(raw).trim().startsWith('+')) return d;
  if (d.startsWith('00')) return d.slice(2);
  if (d.startsWith(c.dial) && d.length >= c.dial.length + 7) return d;
  if (d.startsWith('0')) d = d.slice(1);
  return c.dial + d;
}
/** Plausible mobile number for the country: Rwanda strictly (2507 + 8 digits), elsewhere 7–12 national digits. */
export function validPhone(intl, iso = 'RW') {
  const c = COUNTRY[iso] || COUNTRY.RW;
  if (iso === 'RW') return /^2507[0-9]{8}$/.test(intl);
  if (!intl.startsWith(c.dial)) return false;
  const national = intl.length - c.dial.length;
  return national >= 7 && national <= 12;
}
