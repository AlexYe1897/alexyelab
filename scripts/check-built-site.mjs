import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { markdownToHtml } from 'satteri';
import { load as parseYaml } from 'js-yaml';
import config from '../astro.config.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const dist = path.join(root, 'dist');
const site = new URL(config.site);
assert.ok(existsSync(dist), 'Run npm run build before checking built pages.');

function files(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const filename = path.join(directory, entry.name);
    return entry.isDirectory() ? files(filename) : [filename];
  });
}

function decode(value) {
  return value
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#(x[\da-f]+|\d+);/gi, (_, code) =>
      String.fromCodePoint(
        code[0].toLowerCase() === 'x'
          ? parseInt(code.slice(1), 16)
          : Number(code),
      ),
    );
}

function attribute(tag, name) {
  const match = tag.match(
    new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i'),
  );
  return match ? decode(match[1] ?? match[2]) : undefined;
}

function resolveOutput(url) {
  const filename = path.join(
    dist,
    decodeURIComponent(url.pathname).replace(/^\/+|\/+$/g, ''),
  );
  return [filename, path.join(filename, 'index.html'), `${filename}.html`].find(
    (candidate) => existsSync(candidate) && statSync(candidate).isFile(),
  );
}

const pages = files(dist).filter((filename) => filename.endsWith('.html'));
const redirects = new Map();
for (const [from, destination] of Object.entries(config.redirects ?? {})) {
  const output = resolveOutput(new URL(from, site));
  const target = new URL(destination, site);
  assert.ok(output, `Missing configured redirect page ${from}`);
  assert.equal(
    target.origin,
    site.origin,
    `${from}: unexpected redirect origin`,
  );
  assert.ok(resolveOutput(target), `${from}: missing redirect target`);
  redirects.set(output, target);
}
let mathCount = 0;
let mathmlCount = 0;
let references = 0;
const contentWarnings = [];

for (const filename of pages) {
  const html = readFileSync(filename, 'utf8');
  const label = path.relative(dist, filename);
  assert.match(html, /<title>[^<]+<\/title>/, `${label}: missing title`);
  const tags = [
    ...html.matchAll(/<(?:a|link|script|img|source|meta)\b[^>]*>/g),
  ].map((match) => match[0]);
  const canonicals = tags.filter(
    (tag) => attribute(tag, 'rel') === 'canonical',
  );
  assert.equal(canonicals.length, 1, `${label}: expected one canonical URL`);
  const pageURL = new URL(attribute(canonicals[0], 'href'));
  assert.equal(
    pageURL.origin,
    site.origin,
    `${label}: unexpected canonical origin`,
  );
  const redirect = redirects.get(filename);
  if (redirect) {
    assert.equal(
      pageURL.href,
      redirect.href,
      `${label}: wrong redirect canonical`,
    );
    const refresh = tags.find(
      (tag) => attribute(tag, 'http-equiv')?.toLowerCase() === 'refresh',
    );
    const content = refresh && attribute(refresh, 'content');
    assert.match(
      content ?? '',
      /^0;\s*url=.+$/i,
      `${label}: missing immediate redirect`,
    );
    assert.equal(
      new URL(content.replace(/^0;\s*url=/i, ''), site).href,
      redirect.href,
      `${label}: wrong refresh destination`,
    );
    assert.ok(
      tags.some(
        (tag) =>
          attribute(tag, 'name') === 'robots' &&
          /\bnoindex\b/.test(attribute(tag, 'content') ?? ''),
      ),
      `${label}: redirect must be noindex`,
    );
    assert.ok(
      tags.some(
        (tag) =>
          tag.startsWith('<a ') &&
          new URL(attribute(tag, 'href') ?? '', site).href === redirect.href,
      ),
      `${label}: missing fallback link to redirect target`,
    );
  } else {
    assert.equal(
      resolveOutput(pageURL),
      filename,
      `${label}: canonical points to a different page`,
    );
    assert.ok(
      tags.some(
        (tag) =>
          attribute(tag, 'name') === 'description' &&
          attribute(tag, 'content')?.trim(),
      ),
      `${label}: missing description`,
    );
    const headings = (html.match(/<h1\b/g) ?? []).length;
    assert.ok(headings >= 1, `${label}: missing primary heading`);
    if (headings > 1)
      contentWarnings.push(
        `${label}: ${headings} H1 headings; check duplicate body titles.`,
      );
  }
  mathCount += (html.match(/class="katex"/g) ?? []).length;
  mathmlCount += (html.match(/<math(?:\s|>)/g) ?? []).length;
  assert.doesNotMatch(
    html,
    /class="katex-error"/,
    `${label}: invalid rendered formula`,
  );

  for (const tag of tags) {
    const reference = attribute(tag, 'href') ?? attribute(tag, 'src');
    if (!reference) continue;
    const url = new URL(reference, pageURL);
    if (url.origin !== site.origin) continue;
    const output = resolveOutput(url);
    assert.ok(output, `${label}: missing local target ${reference}`);
    references++;
    if (url.hash && output.endsWith('.html')) {
      const target = readFileSync(output, 'utf8');
      const ids = new Set(
        [...target.matchAll(/\bid="([^"]+)"/g)].map((match) =>
          decode(match[1]),
        ),
      );
      assert.ok(
        ids.has(decodeURIComponent(url.hash.slice(1))),
        `${label}: missing anchor ${reference}`,
      );
    }
  }
}

let expectedMath = 0;
for (const filename of files(path.join(root, 'src/content')).filter((file) =>
  file.endsWith('.md'),
)) {
  const { frontmatter } = markdownToHtml(readFileSync(filename, 'utf8'), {
    features: { frontmatter: true },
  });
  assert.equal(
    frontmatter?.kind,
    'yaml',
    `${filename}: expected YAML frontmatter`,
  );
  const metadata = parseYaml(frontmatter.value);
  if (metadata.draft !== false) continue;
  markdownToHtml(readFileSync(filename, 'utf8'), {
    features: { frontmatter: true, math: true },
    mdastPlugins: [
      {
        name: 'count-published-math',
        math() {
          expectedMath++;
        },
        inlineMath() {
          expectedMath++;
        },
      },
    ],
  });
}
assert.equal(
  mathCount,
  expectedMath,
  'Built formula count differs from published Markdown; check Astro math configuration.',
);
assert.ok(
  mathmlCount >= mathCount,
  'Rendered formulas must include accessible MathML.',
);

let mathFonts = 0;
for (const filename of files(dist).filter((file) => file.endsWith('.css'))) {
  const cssURL = new URL(
    `/${path.relative(dist, filename).split(path.sep).join('/')}`,
    site,
  );
  for (const match of readFileSync(filename, 'utf8').matchAll(
    /url\(([^)]+)\)/g,
  )) {
    const reference = match[1].trim().replace(/^['"]|['"]$/g, '');
    if (reference.startsWith('data:') || reference.startsWith('#')) continue;
    const url = new URL(reference, cssURL);
    const isMathFont = /KaTeX.*\.(?:woff2?|ttf)$/.test(url.pathname);
    if (isMathFont) {
      assert.equal(url.origin, site.origin, 'KaTeX fonts must be self-hosted.');
      mathFonts++;
    }
    if (url.origin === site.origin)
      assert.ok(resolveOutput(url), `Missing stylesheet resource ${reference}`);
  }
}
if (mathCount > 0)
  assert.ok(mathFonts > 0, 'No bundled KaTeX font references found.');

const image = readFileSync(path.join(dist, 'og-default.png'));
assert.deepEqual(
  image.subarray(0, 8),
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  'Default share image must be actual PNG bytes.',
);
assert.equal(image.readUInt32BE(16), 1200, 'Share image must be 1200 px wide.');
assert.equal(image.readUInt32BE(20), 630, 'Share image must be 630 px high.');

console.log(
  `Built-site checks passed: ${pages.length} pages (${redirects.size} redirects), ${references} local references, ${mathCount} formulas, ${mathFonts} math font references, valid PNG share image.`,
);
for (const warning of contentWarnings)
  console.warn(`Content advisory (non-blocking): ${warning}`);
