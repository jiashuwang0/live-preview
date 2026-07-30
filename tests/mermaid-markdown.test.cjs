const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

function extractFunction(name) {
  const functionStart = source.indexOf(`function ${name}(`);
  assert.notEqual(functionStart, -1, `index.html must define ${name}()`);
  const asyncStart = source.lastIndexOf('async ', functionStart);
  const start = asyncStart !== -1 && asyncStart + 6 === functionStart
    ? asyncStart
    : functionStart;
  const brace = source.indexOf('{', start);
  let depth = 0;
  for (let i = brace; i < source.length; i += 1) {
    if (source[i] === '{') depth += 1;
    if (source[i] === '}') {
      depth -= 1;
      if (depth === 0) return source.slice(start, i + 1);
    }
  }
  throw new Error(`Could not extract ${name}()`);
}

function makeContext(extra = {}) {
  return vm.createContext({
    atob,
    btoa,
    decodeURIComponent,
    encodeURIComponent,
    escape,
    setTimeout,
    clearTimeout,
    unescape,
    ...extra,
  });
}

test('综合 Markdown renderer converts a Mermaid token to a hydration block', () => {
  const context = makeContext({
    hljs: {
      getLanguage: () => false,
      highlightAuto: (code) => ({ value: code }),
    },
    marked: { Renderer: class Renderer {} },
  });
  vm.runInContext(
    [
      'const slugCount = {};',
      extractFunction('slugify'),
      extractFunction('buildMdRenderer'),
    ].join('\n'),
    context,
  );

  const html = vm.runInContext(
    "buildMdRenderer().code('flowchart LR\\n  A --> B', 'mermaid')",
    context,
  );

  assert.match(html, /class="mermaid-block"/);
  assert.match(html, /data-code="/);
  assert.match(html, /Mermaid 渲染中/);
});

test('Mermaid hydration replaces the placeholder with SVG', async () => {
  const code = 'flowchart LR\n  A --> B';
  const block = {
    dataset: { code: btoa(unescape(encodeURIComponent(code))) },
    innerHTML: '<div class="ph">Mermaid 渲染中…</div>',
  };
  const context = makeContext({
    mdMermaidRenderSeq: 0,
    ensureMermaidInit: () => {},
    escapeHtml: (value) => String(value),
    mermaid: {
      render: async (_id, input) => {
        assert.equal(input, code);
        return { svg: '<svg aria-label="diagram"></svg>' };
      },
    },
  });
  vm.runInContext(extractFunction('hydrateMermaidBlocks'), context);
  const hydrate = vm.runInContext('hydrateMermaidBlocks', context);

  const result = await hydrate({
    querySelectorAll: () => [block],
  });

  assert.deepEqual({ ...result }, { total: 1, ok: 1, err: 0 });
  assert.equal(block.innerHTML, '<svg aria-label="diagram"></svg>');
});

test('export preparation waits for the current Markdown render', async () => {
  let completed = false;
  const context = makeContext({
    mdTimer: setTimeout(() => {}, 1000),
    renderMdNow: async () => {
      await Promise.resolve();
      completed = true;
      return { puml: { total: 0 }, mermaid: { total: 1 } };
    },
  });
  vm.runInContext(extractFunction('prepareMdExport'), context);
  const prepare = vm.runInContext('prepareMdExport', context);

  await prepare();

  assert.equal(completed, true);
});
