import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

const readSource = (path) =>
  readFile(new URL(`../${path}`, import.meta.url), 'utf8');
const transpile = (source) =>
  ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;

const searchPages = [
  {
    name: 'Blog',
    path: 'src/pages/blog/index.astro',
    pathname: '/blog',
    input: '#blog-search',
    status: '#search-status',
    empty: '#search-empty',
    items: '[data-blog-post]',
  },
  {
    name: 'Projects',
    path: 'src/components/Projects.astro',
    pathname: '/projects',
    input: '#project-search',
    status: '#project-search-status',
    empty: '#project-search-empty',
    items: '[data-project]',
  },
];

// Run the real page scripts with only the DOM/history surface used by search.
// This checks lifecycle races without starting a browser or a server.
async function createSearchFixture(page, query = '') {
  const source = await readSource(page.path);
  const script = source.match(/<script>([\s\S]*?)<\/script>/)?.[1];
  assert.ok(script, `${page.path} must contain its search script`);

  const document = new EventTarget();
  const frames = new Map();
  const state = { index: 3, scrollX: 0, scrollY: 120 };
  const fixture = {
    document,
    frames,
    frameRequests: 0,
    replacements: [],
    elements: new Map(),
    rows: [],
    window: {
      location: {
        href: `https://example.test${page.pathname}?keep=1${query}#list`,
      },
      history: {
        state,
        replaceState(nextState, _unused, url) {
          this.state = nextState;
          fixture.window.location.href = String(url);
          fixture.replacements.push(String(url));
        },
      },
      requestAnimationFrame(callback) {
        const id = ++fixture.frameRequests;
        frames.set(id, callback);
        return id;
      },
      cancelAnimationFrame(id) {
        frames.delete(id);
      },
    },
    mount() {
      this.input = new EventTarget();
      this.input.value = '';
      this.status = { textContent: '' };
      this.empty = {
        hidden: true,
        classList: {
          toggle(className, hidden) {
            assert.equal(className, 'hidden');
            fixture.empty.hidden = hidden;
          },
        },
      };
      this.elements = new Map([
        [page.input, this.input],
        [page.status, this.status],
        [page.empty, this.empty],
      ]);
      this.rows = ['gpu llm', 'gpu astro', 'python'].map((search) => ({
        dataset: { search },
        hidden: false,
      }));
    },
    emit(name) {
      document.dispatchEvent(new Event(name));
    },
    type(value) {
      this.input.value = value;
      this.input.dispatchEvent(new Event('input'));
    },
    flush() {
      const callbacks = [...frames.values()];
      frames.clear();
      callbacks.forEach((callback) => callback());
    },
  };
  fixture.mount();
  document.querySelector = (selector) => fixture.elements.get(selector) ?? null;
  document.querySelectorAll = (selector) =>
    selector === page.items ? fixture.rows : [];

  runInNewContext(transpile(script), {
    document,
    window: fixture.window,
    AbortController,
    URL,
  });
  fixture.emit('astro:page-load');
  return fixture;
}

for (const page of searchPages) {
  test(`${page.name} search keeps AND matching, URL data and Astro history state`, async () => {
    const fixture = await createSearchFixture(page, '&q=GPU%20LLM');
    const { window } = fixture;
    const originalState = window.history.state;
    assert.equal(fixture.input.value, 'GPU LLM');
    assert.deepEqual(
      fixture.rows.map((row) => row.hidden),
      [false, true, true],
    );

    fixture.type('gpu');
    fixture.type('missing');
    assert.equal(fixture.frames.size, 1);
    fixture.flush();
    assert.ok(fixture.rows.every((row) => row.hidden));
    assert.equal(fixture.empty.hidden, false);
    assert.match(fixture.status.textContent, /0/);

    fixture.type('   ');
    fixture.flush();
    assert.ok(fixture.rows.every((row) => !row.hidden));
    assert.equal(fixture.empty.hidden, true);
    assert.equal(
      window.location.href,
      `https://example.test${page.pathname}?keep=1#list`,
    );
    assert.equal(window.history.state, originalState);

    const writes = fixture.replacements.length;
    fixture.type('');
    fixture.flush();
    assert.equal(fixture.replacements.length, writes);
  });

  test(`${page.name} search cancels stale frames and listeners before a page swap`, async () => {
    const fixture = await createSearchFixture(page);
    fixture.type('gpu');
    const staleCallbacks = [...fixture.frames.values()];
    const oldInput = fixture.input;
    fixture.emit('astro:before-swap');
    assert.equal(fixture.frames.size, 0);

    fixture.window.location.href = 'https://example.test/about?keep=1';
    staleCallbacks.forEach((callback) => callback());
    oldInput.dispatchEvent(new Event('input'));
    assert.equal(fixture.frames.size, 0);
    assert.equal(
      fixture.window.location.href,
      'https://example.test/about?keep=1',
    );

    fixture.elements.clear();
    fixture.rows = [];
    fixture.emit('astro:page-load');
    fixture.mount();
    fixture.window.location.href = `https://example.test${page.pathname}?q=python`;
    fixture.emit('astro:page-load');
    assert.equal(fixture.input.value, 'python');
    assert.deepEqual(
      fixture.rows.map((row) => row.hidden),
      [true, true, false],
    );

    fixture.type('gpu');
    staleCallbacks.forEach((callback) => callback());
    fixture.emit('astro:before-swap');
    assert.equal(fixture.frames.size, 0);
  });

  test(`${page.name} search reinitialization replaces listeners and pending work`, async () => {
    const fixture = await createSearchFixture(page);
    fixture.type('gpu');
    fixture.emit('astro:page-load');
    assert.equal(fixture.frames.size, 0);

    const requests = fixture.frameRequests;
    fixture.type('llm');
    assert.equal(fixture.frameRequests, requests + 1);
    fixture.flush();
    assert.deepEqual(
      fixture.rows.map((row) => row.hidden),
      [false, true, true],
    );
  });
}

test('tag details count each non-draft article once per normalized tag slug', async () => {
  const tagsModule = { exports: {} };
  runInNewContext(transpile(await readSource('src/utils/tags.ts')), {
    module: tagsModule,
    exports: tagsModule.exports,
  });
  const { toTagSlug } = tagsModule.exports;
  const posts = [
    {
      id: 'first',
      data: { tags: ['AI', 'ai', 'ＡＩ', 'C++', 'C#'], draft: false },
    },
    { id: 'second', data: { tags: [' ai ', 'C++'], draft: false } },
    { id: 'draft', data: { tags: ['AI'], draft: true } },
  ];
  const pageSource = await readSource('src/pages/tags/[tag].astro');
  const frontmatter = pageSource.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1];
  assert.ok(frontmatter);
  const pageModule = { exports: {} };
  runInNewContext(transpile(frontmatter), {
    module: pageModule,
    exports: pageModule.exports,
    Astro: { props: { name: 'AI', posts: [] } },
    require(specifier) {
      if (specifier === 'astro:content') {
        return { getCollection: async (_name, filter) => posts.filter(filter) };
      }
      if (specifier === '../../utils/tags') return tagsModule.exports;
      if (specifier === '../../utils/reading')
        return { getReadingStats: () => ({ wordCount: 1 }) };
      throw new Error(`Unexpected frontmatter import: ${specifier}`);
    },
  });

  const routes = await pageModule.exports.getStaticPaths();
  const byTag = (tag) =>
    routes.find((route) => route.params.tag === toTagSlug(tag));
  assert.equal(routes.length, 3);
  assert.equal(byTag('AI').props.name, 'AI');
  assert.deepEqual(
    Array.from(byTag('AI').props.posts, (post) => post.id),
    ['first', 'second'],
  );
  assert.equal(byTag('C++').props.posts.length, 2);
  assert.equal(byTag('C#').props.posts.length, 1);
});
