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
    for (const [domain, count] of Object.entries({ hydraulic: 26, electrical: 26, ic: 50, hvac: 25 })) {
      await open('model-builder/' + domain + '/');
      await page.waitForSelector('nps-library .item');
      assert.equal(await page.locator('nps-library [data-class-id]').count(), count);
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
    await open('knowledge-base/rules/?classId=IC.VOTING_LOGIC');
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
