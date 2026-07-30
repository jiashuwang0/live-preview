# Mermaid in Markdown Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Render Mermaid fences in the 综合 Markdown preview and include hydrated SVG diagrams in HTML and PDF exports.

**Architecture:** Extend the existing marked code renderer with Mermaid placeholders, then hydrate those placeholders through the already-loaded Mermaid runtime. Route preview and export through one asynchronous render pipeline with a generation guard.

**Tech Stack:** Single-file HTML SPA, marked 4.3.0, DOMPurify 3.1.6, Mermaid 10.9.1, Node.js built-in test runner.

## Global Constraints

- Preserve PlantUML and JSON fence behavior.
- Reuse the existing Mermaid CDN dependency and theme initialization.
- Escape all Mermaid error messages before inserting them into HTML.
- Export only after diagram hydration settles.

---

### Task 1: Add a regression harness

**Files:**
- Create: `tests/mermaid-markdown.test.cjs`
- Modify: none

**Interfaces:**
- Consumes: the inline script in `index.html`
- Produces: behavior tests for `buildMdRenderer()`, Mermaid hydration, and export preparation

- [ ] **Step 1: Write failing tests**

Create a Node test which loads `marked`, extracts the relevant production functions from `index.html`, and verifies:

```js
assert.match(renderMarkdown('```mermaid\nflowchart LR\nA-->B\n```'), /class="mermaid-block"/);
await hydrateMermaidBlocks(root);
assert.match(root.innerHTML, /<svg/);
await prepareMdExport();
assert.equal(root.querySelector('.mermaid-ph'), null);
```

- [ ] **Step 2: Verify RED**

Run:

```bash
node --test tests/mermaid-markdown.test.cjs
```

Expected: failure because the comprehensive Markdown renderer has no Mermaid branch or hydration/export helper.

### Task 2: Implement the shared asynchronous render pipeline

**Files:**
- Modify: `index.html`
- Test: `tests/mermaid-markdown.test.cjs`

**Interfaces:**
- Produces: `hydrateMermaidBlocks(root) -> Promise<{total, ok, err}>`
- Produces: `renderMdNow() -> Promise<{puml, mermaid}>`
- Produces: `prepareMdExport() -> Promise<void>`

- [ ] **Step 1: Add Mermaid placeholder markup and responsive styles**

Add a `mermaid` branch beside PlantUML in `buildMdRenderer()` and add `.mermaid-block` styling matching existing diagram blocks.

- [ ] **Step 2: Add hydration with safe errors**

Decode each block, call `ensureMermaidInit()` and `mermaid.render()`, replace the placeholder with SVG, and return aggregate counts. Escape failure messages with `escapeHtml()`.

- [ ] **Step 3: Guard asynchronous preview generations**

Move immediate rendering into `renderMdNow()`. Increment a generation counter for each render; only the newest generation may update the status.

- [ ] **Step 4: Wait before exports**

Make both HTML and PDF handlers await `prepareMdExport()`, which cancels debounce and completes the current render/hydration before reading `mdPreview.innerHTML` or cloning the preview.

- [ ] **Step 5: Update the sample and README**

Add one Mermaid diagram to `SAMPLE_MD` and list Mermaid support in the 综合 view and dependency summary.

- [ ] **Step 6: Verify GREEN**

Run:

```bash
node --test tests/mermaid-markdown.test.cjs
```

Expected: all tests pass.

### Task 3: Browser verification and publication

**Files:**
- Verify: `index.html`

**Interfaces:**
- Consumes: the completed static SPA
- Produces: verified local behavior and one focused Git commit

- [ ] **Step 1: Run a local server and browser smoke test**

Open `#md`, load the sample, and confirm Mermaid SVG appears with no console errors.

- [ ] **Step 2: Verify exports**

Trigger HTML and PDF export after editing a Mermaid block and confirm neither output contains the loading placeholder.

- [ ] **Step 3: Review the diff**

Confirm the branch contains only Mermaid support, tests, and documentation; it must not contain the original checkout's uncommitted JSON/Diff changes.

- [ ] **Step 4: Commit and publish**

Commit with:

```bash
git add index.html README.md tests/mermaid-markdown.test.cjs docs/superpowers
git commit -m "feat: render Mermaid in Markdown workspace"
git push origin feat/mermaid-in-markdown:main
```

