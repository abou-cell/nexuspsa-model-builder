// Start the app first. Run with the same Playwright setup as check-workspaces.cjs.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || undefined,
    ignoreDefaultArgs: ['--disable-popup-blocking']
  });
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    context.setDefaultTimeout(15000);
    const errors = [];
    context.on('page', p => p.on('pageerror', e => errors.push(e.message)));
    const page = await context.newPage();
    const base = process.env.APP_URL || 'http://localhost:4200/';
    const open = async path => {
      const response = await page.goto(new URL(path, base).href, { waitUntil: 'domcontentloaded' });
      assert.ok(response.ok(), response.url());
    };
    const sidebar = label => page.locator('.sidebar').getByRole('link', { name: label, exact: true });
    const tab = label => page.locator('.workspace-tab').getByRole('link', { name: label, exact: true });
    const system = p => p.getByLabel('Active system');
    const expectSystem = async (p, id) => {
      await p.locator('.diagram canvas').first().waitFor();
      await p.waitForFunction(value => document.querySelector('[aria-label="Active system"]').value === value, id);
      assert.equal(await system(p).inputValue(), id);
    };
    const startDrag = async label => {
      const source = tab(label);
      await source.scrollIntoViewIfNeeded();
      const bounds = await source.boundingBox();
      const x = bounds.x + bounds.width / 2;
      await page.mouse.move(x, bounds.y + 14);
      await page.mouse.down();
      await page.mouse.move(x, bounds.y - 20, { steps: 10 });
      await page.mouse.move(x, 24, { steps: 4 });
      await page.locator('.tab-drop').waitFor();
    };
    const popup = async action => {
      const [child] = await Promise.all([page.waitForEvent('popup'), action()]);
      await child.waitForLoadState('domcontentloaded');
      assert.equal(await child.evaluate(() => window.opener === null), true);
      assert.equal(context.pages().length, 2);
      return child;
    };
    await open('model-builder/hydraulic/');
    await expectSystem(page, 'PTR');
    // Capture the data exposed to a native browser drop without a test hook in the application.
    await page.evaluate(() => {
      document.addEventListener('dragstart', e => {
        window.transfer = ['text/uri-list', 'text/plain'].map(type => e.dataTransfer.getData(type));
      });
    });
    const examples = [['Hydraulic','hydraulic','RRI'], ['Electrical','electrical','ELEC-DC'],
      ['HVAC','hvac','HVAC-EXTRACT'], ['I&C','ic','IC-SAFETY']];
    for (const [label, domain, id] of examples) {
      await sidebar(label).click();
      await system(page).selectOption({ label: id });
      await page.waitForURL(url => url.searchParams.get('system') === id);
      const expected = new URL('model-builder/' + domain + '/?system=' + id, base).href;
      assert.equal(await tab(label).evaluate(a => a.href), expected);
    }
    for (const [label, domain, id] of examples) {
      const expected = new URL('model-builder/' + domain + '/?system=' + id, base).href;
      await startDrag(label);
      assert.deepEqual(await page.evaluate(() => window.transfer), [expected, expected]);
      const child = await popup(() => page.mouse.up());
      await expectSystem(child, id);
      assert.ok((await child.title()).includes(label));
      await expectSystem(page, 'IC-SAFETY');
      await child.close();
      await page.locator('.tab-drop').waitFor({ state: 'detached' });
      console.log('Opened', label, id);
    }

    // A cancelled drag does not change the active tab or open a second page.
    await startDrag('Hydraulic');
    await page.keyboard.press('Escape');
    await page.mouse.up();
    await page.locator('.tab-drop').waitFor({ state: 'detached' });
    assert.equal(context.pages().length, 1);
    await expectSystem(page, 'IC-SAFETY');
    await tab('Hydraulic').click();
    await expectSystem(page, 'RRI');
    await page.getByLabel('Close Hydraulic').click();
    await sidebar('Hydraulic').click();
    await expectSystem(page, 'RRI');
    await page.waitForURL(url => url.searchParams.get('system') === 'RRI');

    // Test a locally created system, zoom persistence, and stale-tab protection.
    await page.getByTitle('New system', { exact: true }).click();
    await page.getByLabel('System ID').fill('TAB-TEST');
    await page.getByRole('button', { name: 'Create system' }).click();
    await expectSystem(page, 'TAB-TEST');
    await page.getByTitle('Zoom in', { exact: true }).click();
    const child = await popup(() => page.getByLabel('Open Hydraulic in a new browser tab').click());
    await expectSystem(child, 'TAB-TEST');
    assert.equal(await child.getByTitle('Actual size').innerText(), await page.getByTitle('Actual size').innerText());
    await child.getByTitle('Zoom out', { exact: true }).click();
    await child.getByTitle('Save model (Ctrl+S)').click();
    assert.equal(await page.locator('.conflict').count(), 0);
    const place = async p => {
      await p.locator('nps-library [data-class-id="HYDRAULIC.MOTOR_PUMP"]').click();
      await p.locator('.diagram').press('Enter');
    };
    await place(child);
    await page.locator('.conflict').waitFor();
    await place(page);
    const read = () => child.evaluate(() => localStorage.getItem('nexus.v1.hydraulic.TAB-TEST'));
    const saved = await read();
    assert.equal(JSON.parse(saved).nodes.length, 1);
    await page.getByTitle('Save model (Ctrl+S)').click();
    assert.equal(await read(), saved);
    page.once('dialog', dialog => dialog.accept());
    await page.getByText('Reload drawing', { exact: true }).click();
    await page.locator('.conflict').waitFor({ state: 'detached' });
    await expectSystem(page, 'TAB-TEST');
    await place(child);
    await page.locator('.conflict').waitFor();
    await sidebar('Electrical').click();
    await expectSystem(page, 'ELEC-DC');
    assert.equal(JSON.parse(await read()).nodes.length, 2);
    await child.close();

    await open('knowledge-base/rules/?classId=IC.VOTING_LOGIC');
    await startDrag('Rules & Failure Modes');
    const rules = await popup(() => page.mouse.up());
    await rules.locator('.entry.chosen').waitFor();
    assert.ok((await rules.locator('.entry.chosen').innerText()).includes('IC.VOTING_LOGIC'));
    await rules.close();
    assert.deepEqual(errors, []);
    console.log('Workspace tabs, cancellation, local system, zoom, conflict and deep link checks passed.');
  } finally {
    await browser.close();
  }
})().catch(err => {
  console.error(err);
  process.exitCode = 1;
});
