// Start npm start first. Requires Playwright and its Chromium browser.
// Optional executable override for environments with an existing Chromium.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    page.setDefaultTimeout(7500);
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
    const base = process.env.APP_URL || 'http://localhost:4200/';
    const title = (text) => page.getByTitle(text, { exact: true }).first().click();
    const open = async (path) => {
      const response = await page.goto(new URL(path, base).href, { waitUntil: 'domcontentloaded' });
      assert.ok(response.ok(), response.url());
    };
    const read = async (domain, id) => {
      await title('Save model (Ctrl+S)');
      return page.evaluate((key) => JSON.parse(localStorage.getItem(key)), 'nexus.v1.' + domain + '.' + id);
    };
    const dimensions = (selector) => page.locator(selector).evaluateAll((els) =>
      [...new Set(els.map(e => e.offsetWidth + 'x' + e.offsetHeight))]
    );
    let paletteRows, thumbnails;
    for (const [domain, count] of Object.entries({ hydraulic: 26, electrical: 26, ic: 50, hvac: 25 })) {
      await open('model-builder/' + domain + '/');
      await page.waitForSelector('nps-library .item');
      assert.equal(await page.locator('nps-library [data-class-id]').count(), count);
      const rows = await dimensions('nps-library .row');
      const icons = await dimensions('nps-library .thumb');
      assert.equal(rows.length, 1, domain + ' palette rows');
      assert.equal(icons.length, 1, domain + ' symbol sizes');
      paletteRows ??= rows;
      thumbnails ??= icons;
      assert.deepEqual(rows, paletteRows);
      assert.deepEqual(icons, thumbnails);
      const systems = page.getByLabel('Active system');
      const ids = await systems.locator('option').allTextContents();
      assert.equal(ids.length, 3);
      for (const id of ids) {
        await systems.selectOption({ label: id });
        await title('Validate drawing');
        const doc = await read(domain, id);
        assert.equal(doc.systemId, id);
        assert.ok(doc.nodes.length && doc.nodes.every((n) => n.kbClass || n.category === 'Test Tap'));
        assert.ok(doc.links.every((l) => l.fromPort && l.toPort));
        const issues = await page.locator('.tray tbody').innerText();
        assert.doesNotMatch(issues, /KB_UNRESOLVED|PORT_UNKNOWN|TAP_INVALID|DANGLING_LINK/);
        console.log(id, doc.nodes.length, doc.links.length, issues.slice(0, 55));
      }
    }
    await open('model-builder/hydraulic/?system=PTR');
    await page.waitForSelector('.diagram canvas');
    // An inspector can replace the library temporarily. Restore its search
    // and only recalculate zoom when the user has left Fit enabled.
    const search = page.getByLabel('Search components', { exact: true });
    await search.fill('pump');
    await title('Fit diagram to viewport');
    const original = await read('hydraulic', 'PTR');
    assert.equal(original.fitted, true);
    await title('Properties');
    await search.waitFor({ state: 'hidden' });
    await page.waitForFunction(() => parseInt(document.querySelector('[title="Actual size"]').textContent) < 100);
    await title('Close inspector');
    assert.equal(await search.inputValue(), 'pump');
    await search.fill('');
    await title('Zoom in');
    const manual = await read('hydraulic', 'PTR');
    assert.equal(manual.fitted, false);
    await title('Properties');
    assert.equal((await read('hydraulic', 'PTR')).scale, manual.scale);
    await title('Close inspector');
    await title('Fit diagram to viewport');
    const before = await read('hydraulic', 'PTR');
    const wire = before.links.find((l) => l.pidClass === 'test');
    const pipe = before.links.find((l) => l.labelKeys?.includes(wire.from));
    assert.equal(wire.toPort, 'TEST');
    assert.equal(pipe.pidClass, 'pipe');
    // Use the rendered pipe in document coordinates and its persisted viewport.
    const clickPoint = async (drawing, x, y) => {
      const box = await page.locator('.diagram').boundingBox();
      const [left, top] = drawing.position.split(' ').map(Number);
      await page.mouse.click(box.x + (x - left) * drawing.scale, box.y + (y - top) * drawing.scale);
    };
    const point = await read('hydraulic', 'PTR');
    await page.getByLabel('Choose Tester', { exact: true }).click();
    await clickPoint(point, 230, 110);
    await page.getByText('Click a process pipe', { exact: false }).waitFor();
    await clickPoint(point, 248, 230);
    await page.getByText('Tester attached to pipe').waitFor();
    const countTests = async () =>
      (await read('hydraulic', 'PTR')).links.filter((l) => l.relation === 'TEST').length;
    assert.equal(await countTests(), 2);
    await title('Undo');
    assert.equal(await countTests(), 1);
    await title('Redo');
    assert.equal(await countTests(), 2);
    await page.reload();
    await page.waitForSelector('.diagram canvas');
    assert.equal(await countTests(), 2);
    await open('knowledge-base/');
    await page.waitForSelector('.entry');
    assert.equal(await page.locator('.entries .entry').count(), 127);
    assert.deepEqual(await dimensions('.entry .thumb'), thumbnails);
    await open('knowledge-base/rules/?classId=IC.VOTING_LOGIC');
    await page.waitForFunction(() => {
      const row = document.querySelector('.entries .chosen');
      if (!row?.textContent.includes('IC.VOTING_LOGIC')) return false;
      const list = row.parentElement.getBoundingClientRect();
      const bounds = row.getBoundingClientRect();
      return bounds.top >= list.top - 1 && bounds.bottom <= list.bottom + 1;
    });
    await page.getByText('Test a Boolean gate').click();
    for (const n of [3, 4]) {
      await page.getByLabel('Inputs', { exact: true }).fill(String(n));
      const rows = await page.locator('.details tbody tr').allTextContents();
      assert.equal(rows.length, 2 ** n);
      for (const row of rows) {
        const bits = row.slice(0, n);
        const ok = bits.split('1').length - 1 >= 2;
        assert.equal(row.slice(n), ok ? '10' : '01');
      }
    }
    assert.deepEqual(errors, []);
    console.log('Workspaces, tester attachment, undo/redo, persistence and KB checks passed.');
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
