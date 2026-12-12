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
  await page.evaluate(() => { ats(); xray(); meter(); });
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

test('every offline action runs without errors', async ({ page }) => {
  const errors = await open(page);
  await page.evaluate(() => acts.sample());
  const fails = await page.evaluate(async () => { const out = []; for (const a of ['clLocal','localSummary','fit1','exTxt','exDoc','exJson','applyType','undo','redo']) { try { await acts[a](document.querySelector(`[data-act=${a}]`) || document.body); } catch (e) { out.push(a + ': ' + e.message); } } return out; });
  expect(fails).toEqual([]);
  expect(errors).toEqual([]);
});

test('16 templates incl. right-sidebar Split render', async ({ page }) => {
  await open(page);
  await page.evaluate(() => { acts.sample(); S.tpl = 'split'; render(); });
  expect(await page.evaluate(() => TPLS.length)).toBeGreaterThanOrEqual(16);
  expect(await page.evaluate(() => document.querySelector('#sheet').firstElementChild.tagName)).toBe('MAIN');
});

test('cover letter tones differ (offline)', async ({ page }) => {
  await open(page);
  const t = await page.evaluate(() => { acts.sample(); const r = {}; for (const v of ['formal', 'confident', 'fresher']) { $('#cltone').value = v; r[v] = clLocal(); } return r; });
  expect(new Set(Object.values(t)).size).toBe(3);
  expect(t.formal).toContain('Rahul Sharma');
});

test('bullet builder composes a STAR bullet', async ({ page }) => {
  await open(page);
  await page.evaluate(() => acts.sample());
  await page.click('summary:has-text("Bullet builder")');
  await page.fill('#bbV', 'reduced'); await page.fill('#bbW', 'API latency'); await page.fill('#bbH', 'Redis caching'); await page.fill('#bbR', 'by 40%');
  await expect(page.locator('#bbP')).toHaveText('Reduced API latency using Redis caching, by 40%');
  await page.click('[data-act=bbAdd]');
  expect(await page.evaluate(() => S.exp[0].bullets)).toContain('Reduced API latency');
});

test('offline import parses contact, skills and experience', async ({ page }) => {
  await open(page);
  await page.fill('#cvpaste', 'Anita Verma\nanita@example.com | +91 98111 22233\nlinkedin.com/in/anita\nSummary\nAccountant with 5 years.\nSkills\nTally, GST, Excel\nExperience\nAccountant\nABC Ltd\nFiled GST returns\nEducation\nB.Com\nDU 2018');
  await page.click('[data-act=offImport]');
  const s = await page.evaluate(() => ({ n: S.name, e: S.email, sk: S.skills, r: S.exp[0] && S.exp[0].role, y: S.edu[0] && S.edu[0].year }));
  expect(s).toEqual({ n: 'Anita Verma', e: 'anita@example.com', sk: 'Tally, GST, Excel', r: 'Accountant', y: '2018' });
});

test('writing checks flag passive voice and fillers', async ({ page }) => {
  await open(page);
  await page.evaluate(() => { acts.sample(); S.exp[0].bullets = 'Project was handled by me and various things\nLed a team\nLed a migration\nLed hiring'; fill(); ats(); });
  const out = page.locator('#atsOut');
  await expect(out).toContainText('Passive');
  await expect(out).toContainText('various');
  await expect(out).toContainText('led');
});

test('biodata Hindi label toggle keeps values', async ({ page }) => {
  await open(page);
  await page.click('[data-tab=t11]');
  await page.fill('[data-b=personal]', 'Date of Birth: 12 Aug 1998\nHeight: 5\'4"');
  await page.click('[data-act=bioLang]');
  await expect(page.locator('#bio')).toContainText('जन्म तिथि');
  await expect(page.locator('#bio')).toContainText('12 Aug 1998');
  await page.click('[data-act=bioLang]');
  await expect(page.locator('#bio')).toContainText('Date of Birth');
});

test('studio undo and save/load design', async ({ page }) => {
  await open(page);
  await page.click('[data-tab=t8]');
  const n0 = await page.evaluate(() => G.layers.length);
  await page.click('[data-act=gText]');
  expect(await page.evaluate(() => G.layers.length)).toBe(n0 + 1);
  await page.click('[data-act=gUndo]');
  expect(await page.evaluate(() => G.layers.length)).toBe(n0);
  page.removeAllListeners('dialog'); page.on('dialog', d => d.accept('My post'));
  await page.click('[data-act=gSave]');
  await page.click('[data-act=gText]');
  await page.selectOption('#gdesigns', '0');
  expect(await page.evaluate(() => G.layers.length)).toBe(n0);
});

test('profile completeness meter updates', async ({ page }) => {
  await open(page);
  const a = await page.locator('#meter').innerText();
  await page.evaluate(() => acts.sample());
  const b = await page.locator('#meter').innerText();
  expect(parseInt(b.match(/(\d+)%/)[1])).toBeGreaterThan(parseInt(a.match(/(\d+)%/)[1]));
});

test('library: 10+ roles per industry and one-tap example CV', async ({ page }) => {
  await open(page);
  expect(await page.evaluate(() => Math.min(...LIB.map(x => x.roles.length)))).toBeGreaterThanOrEqual(10);
  await page.click('[data-tab=t9]');
  await page.fill('#libSearch', 'nurse');
  await page.click('[data-act=libSample]');
  const s = await page.evaluate(() => ({ t: S.title, n: S.exp.length, cvs: Object.keys(DB.list).length, sum: S.summary }));
  expect(s.n).toBe(2); expect(s.cvs).toBe(2); expect(s.t).toMatch(/Nurse/i); expect(s.sum.length).toBeGreaterThan(30);
});

test('authenticity check: LinkedIn mismatch, exaggeration, BGV checklist', async ({ page }) => {
  await open(page);
  await page.evaluate(() => { acts.sample(); S.summary += ' World-class engineer.'; fill(); });
  await page.click('[data-tab=t4]');
  await page.fill('#li', 'Experience\nSoftware Engineer\nAcme Technologies Pvt Ltd\nJan 2021 - Present\nEducation\nVTU');
  await page.click('[data-act=auth]');
  const o = page.locator('#authOut');
  await expect(o).toContainText('Beta Soft');      // second company missing from LinkedIn
  await expect(o).toContainText('world-class');
  await expect(o).toContainText('relieving');
  await expect(o).toContainText('Acme Technologies');
});

test('phrase bank search adds a bullet; section rename', async ({ page }) => {
  await open(page);
  await page.evaluate(() => acts.sample());
  await page.click('summary:has-text("Bullet builder")');
  await page.fill('#pbQ', 'safety');
  const n = await page.locator('#pbList [data-pb]').count();
  expect(n).toBeGreaterThan(0);
  await page.locator('#pbList [data-pb]').first().click();
  expect(await page.evaluate(() => lines(S.exp[0].bullets).length)).toBe(4);
  await page.click('[data-tab=t2]');
  page.removeAllListeners('dialog'); page.on('dialog', d => d.accept('Career Highlights'));
  await page.click('[data-act=ren][data-sk=achievements]');
  await expect(page.locator('#sheet')).toContainText('Career Highlights');
});

test('saved indicator shows after an edit', async ({ page }) => {
  await open(page);
  await page.fill('[data-k=name]', 'Test User');
  await expect(page.locator('#saved')).toContainText('✓');
});

test('mobile: header CV name stays readable and FAB does not cover last button', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page);
  await page.fill('[data-k=name]', 'A');
  expect(await page.evaluate(() => $('#cvsel').getBoundingClientRect().width)).toBeGreaterThan(70);
  await page.click('[data-tab=t4]');
  await page.evaluate(() => { const e = document.querySelector('.editor'); e.scrollTop = e.scrollHeight; window.scrollTo(0, document.body.scrollHeight); });
  const overlap = await page.evaluate(() => { const b = $('[data-act=auth]').getBoundingClientRect(), f = $('#pvbtn').getBoundingClientRect(); return !(b.bottom < f.top || b.top > f.bottom || b.right < f.left || b.left > f.right); });
  expect(overlap).toBe(false);
});
