import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

const component = await readFile(
  new URL('../src/components/ArticleImageViewer.astro', import.meta.url),
  'utf8',
);
const script = component.match(/<script>([\s\S]*?)<\/script>/)?.[1];
assert.ok(script, 'The image viewer must supply its client script.');

// Expose the real open handler inside its closure. Keep the complete component
// script, close handlers and Astro lifecycle listeners running unchanged.
const parsed = ts.createSourceFile('viewer.ts', script, ts.ScriptTarget.ES2022);
let initialize;
const findInitialize = (node) => {
  if (
    ts.isVariableDeclaration(node) &&
    ts.isIdentifier(node.name) &&
    node.name.text === 'initializeArticleImageViewer'
  ) {
    initialize = node.initializer;
  }
  ts.forEachChild(node, findInitialize);
};
findInitialize(parsed);
assert.ok(initialize && ts.isArrowFunction(initialize));
assert.ok(ts.isBlock(initialize.body));
const end = initialize.body.end - 1;
const executable = ts.transpileModule(
  `${script.slice(0, end)}\nglobalThis.viewerTestOpen = openImage;\n${script.slice(end)}`,
  { compilerOptions: { target: ts.ScriptTarget.ES2022 } },
).outputText;

// The only CSSOM behavior required here is shorthand overflow assignment and
// removal, plus preserving each declaration's original value and priority.
class Style {
  values = new Map();
  getPropertyValue(name) {
    return this.values.get(name)?.value ?? '';
  }
  getPropertyPriority(name) {
    return this.values.get(name)?.priority ?? '';
  }
  setProperty(name, value, priority = '') {
    this.values.set(name, { value, priority });
    if (name === 'overflow') {
      this.values.set('overflow-x', { value, priority });
      this.values.set('overflow-y', { value, priority });
    }
  }
  removeProperty(name) {
    this.values.delete(name);
    if (name === 'overflow') {
      this.values.delete('overflow-x');
      this.values.delete('overflow-y');
    }
  }
}

function fixture() {
  const document = new EventTarget();
  document.baseURI = 'https://example.test/blog/article/';
  document.documentElement = { style: new Style() };
  document.body = { style: new Style() };
  document.documentElement.style.setProperty('overflow-x', 'clip', 'important');
  document.documentElement.style.setProperty('overflow-y', 'scroll');
  document.body.style.setProperty('overflow', 'auto');

  const closeQueue = [];
  const image = Object.assign(new EventTarget(), {
    style: new Style(),
    hidden: true,
    complete: false,
    naturalWidth: 1200,
    naturalHeight: 800,
    removeAttribute(name) {
      delete this[name];
    },
  });
  const viewport = {
    clientWidth: 800,
    clientHeight: 600,
    scrollWidth: 1200,
    scrollHeight: 800,
    scrollTo() {},
  };
  const closeButton = new EventTarget();
  const status = {};
  const controls = new Map([
    ['[data-viewer-image]', image],
    ['[data-image-viewport]', viewport],
    ['[data-image-status]', status],
    ['[data-image-scale]', {}],
    ['[data-image-original]', {}],
    ['[data-image-zoom-in]', new EventTarget()],
    ['[data-image-zoom-out]', new EventTarget()],
    ['[data-image-reset]', new EventTarget()],
    ['[data-image-close]', closeButton],
  ]);
  const dialog = Object.assign(new EventTarget(), {
    open: false,
    querySelector: (selector) => controls.get(selector) ?? null,
    showModal() {
      this.open = true;
    },
    close() {
      if (!this.open) return;
      this.open = false;
      // Native dialog.close() queues its close event instead of firing it now.
      closeQueue.push(() => this.dispatchEvent(new Event('close')));
    },
  });
  const window = Object.assign(new EventTarget(), {
    scrollX: 17,
    scrollY: 420,
    scrollTo({ left, top }) {
      this.scrollX = left;
      this.scrollY = top;
    },
  });
  const trigger = {
    isConnected: true,
    focusCalls: 0,
    focus() {
      this.focusCalls++;
    },
  };
  const context = {
    document,
    window,
    AbortController,
    URL,
    getComputedStyle: () => {
      result.measurements++;
      return {
        paddingLeft: '16px',
        paddingRight: '16px',
        paddingTop: '16px',
        paddingBottom: '16px',
      };
    },
  };
  const result = {
    document,
    window,
    image,
    dialog,
    status,
    trigger,
    measurements: 0,
    hasDialog: true,
    emit(name) {
      document.dispatchEvent(new Event(name));
    },
    open(source) {
      image.complete = false;
      return context.viewerTestOpen(trigger, { alt: 'A test chart' }, source);
    },
    load() {
      image.complete = true;
      image.dispatchEvent(new Event('load'));
    },
    close() {
      closeButton.dispatchEvent(new Event('click'));
    },
    flushClose() {
      closeQueue.splice(0).forEach((dispatch) => dispatch());
    },
    overflow() {
      return [document.documentElement, document.body].map((element) =>
        ['overflow', 'overflow-x', 'overflow-y'].map((name) => [
          element.style.getPropertyValue(name),
          element.style.getPropertyPriority(name),
        ]),
      );
    },
  };
  document.querySelector = (selector) =>
    result.hasDialog && selector === '[data-article-image-viewer]'
      ? dialog
      : null;
  document.querySelectorAll = () => [];
  runInNewContext(executable, context);
  result.emit('astro:page-load');
  return result;
}

test('a queued close event cannot clear a reopened image or retain scroll lock', () => {
  const viewer = fixture();
  const originalOverflow = viewer.overflow();
  assert.equal(viewer.open('https://example.test/first.png'), true);
  viewer.load();
  viewer.close();
  assert.equal(viewer.dialog.open, false);

  assert.equal(viewer.open('https://example.test/second.png'), true);
  viewer.load();
  viewer.flushClose();
  assert.equal(viewer.dialog.open, true);
  assert.equal(viewer.image.src, 'https://example.test/second.png');
  assert.equal(viewer.image.hidden, false);
  assert.equal(
    viewer.document.documentElement.style.getPropertyValue('overflow'),
    'hidden',
  );

  viewer.close();
  viewer.flushClose();
  assert.equal(viewer.image.src, undefined);
  assert.deepEqual(viewer.overflow(), originalOverflow);
  assert.equal(viewer.window.scrollX, 17);
  assert.equal(viewer.window.scrollY, 420);
  assert.ok(viewer.trigger.focusCalls > 0);
});

test('reentrant opens do not overwrite the original scroll styles', () => {
  const viewer = fixture();
  const originalOverflow = viewer.overflow();
  viewer.open('https://example.test/first.png');
  viewer.load();
  assert.equal(viewer.open('https://example.test/unexpected.png'), false);
  assert.equal(viewer.image.src, 'https://example.test/first.png');
  viewer.close();
  viewer.flushClose();
  assert.deepEqual(viewer.overflow(), originalOverflow);
});

test('navigation and reinitialization clear the old dialog and its listeners', () => {
  const viewer = fixture();
  const originalOverflow = viewer.overflow();
  viewer.open('https://example.test/first.png');
  viewer.load();
  viewer.emit('astro:before-swap');
  assert.equal(viewer.dialog.open, false);
  assert.equal(viewer.image.src, undefined);
  assert.equal(viewer.image.hidden, true);
  assert.deepEqual(viewer.overflow(), originalOverflow);

  viewer.status.textContent = 'unchanged';
  viewer.image.dispatchEvent(new Event('error'));
  viewer.image.dispatchEvent(new Event('load'));
  viewer.window.dispatchEvent(new Event('resize'));
  assert.equal(viewer.status.textContent, 'unchanged');
  assert.equal(viewer.image.hidden, true);

  viewer.hasDialog = false;
  viewer.emit('astro:page-load');
  viewer.hasDialog = true;
  viewer.emit('astro:page-load');
  viewer.open('https://example.test/returned.png');
  viewer.load();
  viewer.flushClose();
  assert.equal(viewer.image.src, 'https://example.test/returned.png');
  assert.equal(viewer.image.hidden, false);
  const measurements = viewer.measurements;
  viewer.window.dispatchEvent(new Event('resize'));
  assert.equal(viewer.measurements, measurements + 1);

  // Initializing again without a swap must perform the same immediate cleanup.
  viewer.emit('astro:page-load');
  assert.equal(viewer.dialog.open, false);
  assert.equal(viewer.image.src, undefined);
  assert.deepEqual(viewer.overflow(), originalOverflow);
  viewer.flushClose();
  viewer.open('https://example.test/reinitialized.png');
  viewer.load();
  viewer.close();
  viewer.flushClose();
  assert.deepEqual(viewer.overflow(), originalOverflow);
});
