/* Quick safety check for the static site: no merge markers, every script and data file parses, menu links exist.
   Run: node scripts/check-site.mjs */
import {readFileSync, existsSync, readdirSync, writeFileSync, mkdtempSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
const files = execFileSync('git', ['ls-files', '-z']).toString().split('\0').filter(f => f && existsSync(f)), bad = [], tmp = mkdtempSync(join(tmpdir(), 'dv-'));
const text = f => readFileSync(f, 'utf8'), own = f => !/(^|\/)(vendor|node_modules|three)\/|\.min\.js$|^\.sync\//.test(f);
for(const f of files) if(/\.(html|css|m?js|tsx?|json|ya?ml|md|sql)$/.test(f) && /^(<{7}|>{7}) /m.test(text(f))) bad.push(`${f}: merge markers left in the file`);
const site = files.filter(f => own(f) && !/^(promoters|godi|commerce|api|scripts)\//.test(f));
const parses = (name, code, module) => { const t = join(tmp, 'x.' + (module ? 'mjs' : 'cjs')); writeFileSync(t, code); try{ execFileSync(process.execPath, ['--check', t], {stdio:'pipe'}); }catch(e){ bad.push(`${name}: ${String(e.stderr).split('\n').filter(l => /Error/.test(l))[0] || 'does not parse'}`); } };
for(const f of site){
  if(/\.m?js$/.test(f)){ const s = text(f); parses(f, s, /^\s*(import|export)\b/m.test(s) || /[;}]\s*export\s*\{[^{}]*\}\s*;?\s*$/.test(s)); } /* a minified module can end with export{...} on the same line */
  if(/\.json$/.test(f)) try{ JSON.parse(text(f)); }catch(e){ bad.push(`${f}: ${e.message}`); }
  if(/\.html$/.test(f)) for(const [, a, code] of text(f).matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) if(code.trim() && !/\bsrc=/.test(a) && !/type=["']?(application|importmap|speculationrules|text\/(?!javascript))/i.test(a) && !/importmap/.test(a)) parses(f + ' (inline script)', code, /type=["']?module/.test(a) || /^\s*import\b/m.test(code));
}
/* every link in the shared menu must lead somewhere in this project */
const cfg = JSON.parse(text('vercel.json')), rules = [...cfg.redirects, ...cfg.rewrites, ...Object.values(cfg.services).flatMap(s => s.rewrites || [])].map(r => r.source).filter(s => s !== '/(.*)');
const known = p => rules.some(s => new RegExp('^' + s.replace(/\/:\w+\*/g, '(/.*)?').replace(/:\w+/g, '[^/]+') + '$').test(p)) || existsSync('.' + p) && (!p.endsWith('/') || existsSync('.' + p + 'index.html'));
for(const [, u] of text('lib/site.js').matchAll(/'(\/[^'\s]*)'/g)){ const p = u.split(/[?#]/)[0]; if(p !== '/' && !/\/\*/.test(p) && !known(p)) bad.push(`lib/site.js: the menu links to ${p}, which does not exist`); }
if(bad.length){ console.error('The site check failed:\n- ' + bad.join('\n- ')); process.exit(1); }
console.log(`The site check passed: ${site.length} files.`);
