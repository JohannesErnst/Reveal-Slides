#!/usr/bin/env node
// Builds the website from every branch that has an index.html:
//   default branch  ->  /
//   other branches  ->  /<branch>/     ("talks/berlin" becomes /talks-berlin/)
//   overview        ->  /presentations/
// Usage: node scripts/build-site.mjs [output folder] [default branch]
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const out = process.argv[2] || '_site';
const main = process.argv[3] || 'master';
const git = (...args) => execFileSync('git', args, { maxBuffer: 1 << 30 });
const list = (prefix) => git('for-each-ref', '--format=%(refname)', prefix).toString().split('\n').filter(Boolean)
  .map((ref) => ({ ref, name: ref.slice(prefix.length + 1) })).filter((b) => b.name !== 'HEAD');

const remote = list('refs/remotes/origin');
const branches = remote.length ? remote : list('refs/heads');
const skip = /^(gh-pages|dependabot\/|renovate\/|claude\/)/;

rmSync(out, { recursive: true, force: true });

const has = (ref, file) => { try { git('cat-file', '-e', `${ref}:${file}`); return true; } catch { return false; } };
const unpack = ({ ref }, dir) => {
  mkdirSync(dir, { recursive: true });
  execFileSync('tar', ['-x', '-C', dir], { input: git('archive', ref) });
  for (const extra of ['.github', '.gitignore', '.gitattributes', 'scripts', 'README.md', 'CLAUDE.md']) rmSync(join(dir, extra), { recursive: true, force: true });
};
const text = (s) => s.replace(/<[^>]*>/g, '').trim();
const titleOf = (dir) => text(readFileSync(join(dir, 'index.html'), 'utf8').match(/<title>([^<]*)<\/title>/i)?.[1] || '');

const root = branches.find((b) => b.name === main);
if (!root) throw new Error(`Branch "${main}" not found`);
unpack(root, out);

const decks = [];
for (const branch of branches.filter((b) => b.name !== main && !skip.test(b.name))) {
  const slug = branch.name.replace(/[^\w.-]+/g, '-').replace(/^[.-]+/, '');
  if (!has(branch.ref, 'index.html')) { console.log(`skip ${branch.name}: no index.html`); continue; }
  if (!slug || slug === 'presentations' || existsSync(join(out, slug))) {
    // GitHub shows this as a warning on the run
    console.log(`::warning::Branch "${branch.name}" was not published, because /${slug}/ is already taken. Rename the branch.`);
    continue;
  }
  unpack(branch, join(out, slug));
  decks.push({
    slug,
    title: titleOf(join(out, slug)) || branch.name,
    date: git('log', '-1', '--format=%cs', branch.ref).toString().trim(),
  });
  console.log(`${branch.name} -> /${slug}/`);
}
decks.sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));

const row = (href, title, note) => `<li><a href="${href}">${title}</a><span>${note}</span></li>`;
mkdirSync(join(out, 'presentations'), { recursive: true });
writeFileSync(join(out, 'presentations', 'index.html'), `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Presentations</title>
<link rel="stylesheet" href="../css/fonts.css">
<style>
  body { margin: 0; padding: clamp(28px, 7vw, 96px); font: 18px/1.5 'Hanken Grotesk', system-ui, sans-serif; color: #1a1a19; background: #fff; }
  main { max-width: 860px; }
  h1 { font-size: clamp(40px, 7vw, 72px); font-weight: 550; line-height: 1.05; letter-spacing: -0.02em; margin: 0 0 40px; }
  ul { list-style: none; margin: 0; padding: 0; border-top: 3px solid; }
  li { display: flex; flex-wrap: wrap; gap: 4px 24px; justify-content: space-between; align-items: baseline; padding: 18px 0; border-bottom: 1px solid #c9c9c3; }
  a { color: inherit; font-size: 26px; font-weight: 550; text-decoration: none; }
  a:hover, a:focus-visible { background: #ffe600; }
  span { color: #62625d; }
</style>
<main>
<h1>Presentations</h1>
<ul>
${[...decks.map((d) => row(`../${encodeURIComponent(d.slug)}/`, d.title, `Updated ${d.date}`)), row('../', titleOf(out), 'Template and examples')].join('\n')}
</ul>
</main>
</html>
`);
writeFileSync(join(out, '.nojekyll'), '');
console.log(`${decks.length} presentation(s) plus the reference deck in ${out}/`);
