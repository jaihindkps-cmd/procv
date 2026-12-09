// ProCV end-to-end checks. Run: npm test
const { test, expect } = require('@playwright/test');
const path = require('path');
const URL = 'file://' + path.resolve(__dirname, '..', 'index.html');

async function open(page, { lang } = {}) {
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('dialog', d => d.accept());
  await page.goto(URL);
  await page.evaluate(l => { localStorage.clear(); if (l) localStorage.setItem('procv.lang', l); }, lang);
  await page.reload();
  return errors;
}

test('loads, fills sample, renders all templates without errors', async ({ page }) => {
  const errors = await open(page);
  await page.evaluate(() => acts.sample());
  const tpls = await page.evaluate(() => TPLS.map(t => t[0]));
  expect(tpls.length).toBeGreaterThanOrEqual(12);
  for (const t of tpls) {
    await page.evaluate(t => { S.tpl = t; render(); }, t);
    await expect(page.locator('#sheet h1')).toContainText('Rahul Sharma');
  }
  expect(errors).toEqual([]);
});

test('user text is escaped (no HTML injection)', async ({ page }) => {
  await open(page);
  await page.evaluate(() => { acts.sample(); S.name = '<img src=x onerror=alert(1)>'; fill(); });
  expect(await page.locator('#sheet img[src="x"]').count()).toBe(0);
});

test('ATS score, placeholder warning and keyword match', async ({ page }) => {
  await open(page);
  await page.evaluate(() => { acts.sample(); S.exp[0].bullets += '\nCut cost by [X]%'; fill(); });
  await page.click('[data-tab=t4]');
  await page.fill('#jd', 'Python AWS Docker Kubernetes microservices');
  await page.click('[data-act=ats]');
  await expect(page.locator('#atsOut')).toContainText('Score:');
  await expect(page.locator('#atsOut')).toContainText('[X]');
  await expect(page.locator('#atsOut')).toContainText('Keyword match');
});

test('ATS X-Ray finds contact fields and a timeline gap', async ({ page }) => {
  await open(page);
  await page.evaluate(() => { acts.sample(); S.exp[1].end = 'Jun 2019'; fill(); xray(); });
  const x = page.locator('#xray');
  await expect(x).toContainText('rahul.sharma@example.com');
  await expect(x).toContainText('gap');
});

test('ATS text PDF contains selectable text', async ({ page }) => {
  await open(page);
  const out = await page.evaluate(async () => { acts.sample(); const d = await textPdf(); return { pages: d.getNumberOfPages(), raw: d.output() }; });
  expect(out.pages).toBeGreaterThanOrEqual(1);
  expect(out.raw).toContain('Rahul Sharma');
});

test('industry library has 25 industries and adds skills', async ({ page }) => {
  await open(page);
  expect(await page.evaluate(() => LIB.length)).toBeGreaterThanOrEqual(25);
  await page.click('[data-tab=t9]');
  await page.fill('#libSearch', 'site engineer');
  await page.click('[data-act=libAllSkills]');
  expect(await page.evaluate(() => sk().length)).toBeGreaterThan(5);
});

test('job tracker: add job, match score, status, tailored CV', async ({ page }) => {
  await open(page);
  await page.evaluate(() => acts.sample());
  await page.click('[data-tab=t10]');
  await page.fill('#jbC', 'Infosys'); await page.fill('#jbR', 'Backend Developer');
  await page.fill('#jbJ', 'Python Node.js AWS Docker');
  await page.click('[data-act=jobAdd]');
  await page.click('[data-act=jobMatch]');
  await page.selectOption('[data-job="0"]', 'Applied');
  await expect(page.locator('#jobList')).toContainText('Match');
  await page.click('[data-act=jobCv]');
  expect(await page.evaluate(() => Object.keys(DB.list).length)).toBe(2);
});

test('biodata renders only filled rows', async ({ page }) => {
  await open(page);
  await page.click('[data-tab=t11]');
  await page.fill('[data-b=name]', 'Priya Sharma');
  await page.fill('[data-b=personal]', 'Date of Birth: 12 Aug 1998\nGotra: ');
  await expect(page.locator('#bio h1')).toHaveText('Priya Sharma');
  await expect(page.locator('#bio tr')).toHaveCount(1);
});

test('English-only mode leaves no Hindi in the interface', async ({ page }) => {
  await open(page, { lang: 'en' });
  for (const t of ['t1', 't9', 't2', 't3', 't4', 't10', 't5', 't6', 't7', 't8', 't11']) await page.click(`[data-tab=${t}]`);
  const left = await page.evaluate(() => { const o = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) { if (n.parentElement.closest('#sheet,#letter,#bio,#cardPrev,#cardPrint,textarea,script,style,pre')) continue; if (/[ऀ-ॿ]/.test(n.nodeValue)) o.push(n.nodeValue.trim()); } return o; });
  expect(left).toEqual([]);
});

test('mobile: preview toggle and no horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page);
  await page.evaluate(() => acts.sample());
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await page.click('#pvbtn');
  await expect(page.locator('#preview')).toBeVisible();
});
