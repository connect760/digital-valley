// Real portraits, from Wikimedia Commons only (every file there is public domain or freely licensed).
// The browser looks up the roster's Wikidata record, checks that its birth and death years match the exhibit,
// reads the Commons file's author and licence, and shows them beside the picture. Nothing is shown if any check fails.
const cache = new Map();
const year = c => { const t = c?.mainsnak?.datavalue?.value?.time; return t ? Number(t.slice(1, 5)) : null; };
const strip = h => String(h || "").replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();

async function json(url, tries = 2) {
  try {
    const r = await fetch(url, { credentials: "omit", referrerPolicy: "no-referrer" });
    if (!r.ok) throw Error(r.status);
    return await r.json();
  } catch (e) {
    if (tries <= 1) throw e;
    await new Promise(res => setTimeout(res, 1500));
    return json(url, tries - 1);
  }
}

async function findQid(name, born, died) {
  const s = await json("https://www.wikidata.org/w/api.php?action=wbsearchentities&format=json&language=en&limit=6&origin=*&search=" + encodeURIComponent(name));
  const ids = (s.search || []).map(x => x.id);
  if (!ids.length) return null;
  const e = await json("https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=claims&origin=*&ids=" + ids.join("|"));
  return ids.find(id => { const c = e.entities[id]?.claims || {}; return year(c.P569?.[0]) === born && year(c.P570?.[0]) === died; }) || null;
}

export function portrait(person) {
  if (cache.has(person.id)) return cache.get(person.id);
  const [born, died] = (person.life || "").split(/[–-]/).map(Number);
  const job = (async () => {
    const qid = person.qid || await findQid(person.rosterName || person.name, born, died);
    if (!qid) return null;
    const e = await json(`https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=claims&origin=*&ids=${qid}`);
    const c = e.entities[qid]?.claims || {};
    if (born && year(c.P569?.[0]) !== born) return null;
    if (died && year(c.P570?.[0]) !== died) return null;
    const file = c.P18?.[0]?.mainsnak?.datavalue?.value;
    if (!file) return null;
    const q = await json("https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=640&titles=" + encodeURIComponent("File:" + file));
    const info = Object.values(q.query?.pages || {})[0]?.imageinfo?.[0];
    const m = info?.extmetadata || {};
    const licence = strip(m.LicenseShortName?.value);
    if (!info?.thumburl || !licence) return null;
    return { src: info.thumburl, page: info.descriptionurl, licence, author: strip(m.Artist?.value).slice(0, 90) || "Unknown author", qid };
  })().catch(() => null);
  cache.set(person.id, job);
  job.then(v => { if (!v) cache.delete(person.id); }); // a failed look-up is tried again next time
  return job;
}
