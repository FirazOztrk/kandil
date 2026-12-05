// Lists every translatable string: K.t('...') calls in the JS sources plus the static texts in index.html.
// Usage: node tools/extract-strings.mjs   (prints the strings missing from tools/translations.tsv)
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const web = join(here, '..', 'web');

export function extract() {
  const keys = [];
  const add = (k) => { if (k && !keys.includes(k)) keys.push(k); };
  const unq = (s) => s.replace(/\\(.)/g, '$1');
  // web/js altındaki tüm kaynak dosyaları (dil dosyaları hariç)
  for (const f of readdirSync(join(web, 'js')).filter((x) => x.endsWith('.js')).sort()) {
    const src = readFileSync(join(web, 'js', f), 'utf8');
    for (const m of src.matchAll(/K\.t\('((?:[^'\\]|\\.)*)'/g)) add(unq(m[1]));
  }
  const html = readFileSync(join(web, 'index.html'), 'utf8')
    .replace(/<script[\s\S]*?<\/script>/g, '').replace(/<svg[\s\S]*?<\/svg>/g, '');
  const title = /<title>([^<]+)<\/title>/.exec(html);
  if (title) add(title[1].trim());
  for (const m of html.matchAll(/(?:title|placeholder)="([^"]+)"/g)) add(m[1]);
  const body = html.slice(html.indexOf('<body'));
  for (const m of body.matchAll(/>([^<>]+)</g)) {
    const t = m[1].trim();
    if (t && /[A-Za-zÇĞİÖŞÜçğıöşü]{2,}/.test(t)) add(t);
  }
  return keys;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const keys = extract();
  const tsv = join(here, 'translations.tsv');
  const have = new Set(existsSync(tsv) ? readFileSync(tsv, 'utf8').split('\n').map((l) => l.split('\t')[0]) : []);
  const missing = keys.filter((k) => !have.has(k));
  console.log(`${keys.length} strings, ${missing.length} missing from translations.tsv`);
  for (const k of missing) console.log(k);
}
