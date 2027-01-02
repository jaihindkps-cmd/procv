// ProCV end-to-end checks. Run: npm test
const { test, expect } = require('@playwright/test');
const path = require('path');
const URL = 'file://' + path.resolve(__dirname, '..', 'index.html');

// consent: false दें तो पहली बार वाला Terms पन्ना दिखेगा; बाकी test उसे पहले से स्वीकार मानते हैं
async function open(page, { lang, consent = true } = {}) {
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('dialog', d => d.accept());
  await page.goto(URL);
  await page.evaluate(l => { localStorage.clear(); if (l) localStorage.setItem('procv.lang', l); }, lang);
  if (consent) await page.evaluate(() => localStorage.setItem('shail_consent_v1', JSON.stringify({ terms: { name: 'Test User', time: 'x', version: ShailConsent.VERSION } })));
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
    while ((n = w.nextNode())) { if (n.parentElement.closest('.radha-naam,#sheet,#letter,#bio,#cardPrev,#cardPrint,textarea,script,style,pre')) continue; if (/[ऀ-ॿ]/.test(n.nodeValue)) o.push(n.nodeValue.trim()); } return o; });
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

// ---------- Smart import: choosing a file fills everything automatically ----------
const FX = f => path.resolve(__dirname, 'fixtures', f);
async function importFx(page, f) {
  await page.setInputFiles('#cvfile', FX(f));
  await page.waitForFunction(() => document.querySelector('#impRep') && document.querySelector('#impRep').textContent.includes('Import'), null, { timeout: 15000 });
  return page.evaluate(() => JSON.parse(JSON.stringify(S)));
}

test('single-column PDF: auto-fills name, contacts, 3 jobs, 3 education rows, personal details', async ({ page }) => {
  const errors = await open(page);
  const s = await importFx(page, 'cv1.pdf');
  expect(s.name).toBe('Kshitij Verma');
  expect(s.email).toBe('kshitij.verma@gmail.com');
  expect(s.phone).toContain('98765');
  expect(s.title).toBe('Senior Civil Engineer');
  expect(s.exp.map(e => [e.role, e.company, e.start, e.end])).toEqual([
    ['Project Manager', 'Welspun Enterprises Ltd', 'Jan 2022', 'Present'],
    ['Senior Engineer', 'APCO Infratech Pvt Ltd', 'Jun 2018', 'Dec 2021'],
    ['Site Engineer', 'Larsen & Toubro Limited', 'Jul 2015', 'May 2018']]);
  expect(s.exp[0].bullets).toContain('ensuring 24x7 water supply'); // wrapped line joined, not lost
  expect(s.edu.length).toBe(3);
  expect(s.edu[0]).toMatchObject({ degree: 'B.Tech in Civil Engineering', year: '2011 – 2015' });
  expect(s.edu[1]).toMatchObject({ degree: '12th', school: 'UP Board', score: '82%' });
  expect(s.skills).toContain('Primavera P6');
  expect(s.father).toBe('Ram Prakash Verma');
  expect(s.dob).toBe('12/08/1993');
  await expect(page.locator('#sheet')).toContainText('APCO Infratech');
  await expect(page.locator('#impRep')).toContainText('Experience (3)');
  expect(errors).toEqual([]);
});

test('two-column (sidebar) PDF is read column by column', async ({ page }) => {
  const errors = await open(page);
  const s = await importFx(page, 'cv2col.pdf');
  expect(s.name).toBe('Neha Sharma');
  expect(s.email).toBe('neha.design@gmail.com');
  expect(s.skills).toContain('Figma');
  expect(s.exp.map(e => [e.role, e.company, e.start, e.end])).toEqual([
    ['Senior Graphic Designer', 'Pixel Studios Pvt Ltd', 'Apr 2021', 'Present'],
    ['Graphic Designer', 'Brandwala Media', 'Jun 2019', 'Mar 2021']]);
  expect(s.exp[0].bullets.split('\n').length).toBe(2);
  expect(s.edu[0].school).toContain('University of Rajasthan');
  expect(s.summary).toContain('D2C brands');
  expect(errors).toEqual([]);
});

test('Word .docx (bullets + education table) is imported', async ({ page }) => {
  const errors = await open(page);
  const s = await importFx(page, 'cv3.docx');
  expect(s.name).toBe('Rohit Yadav');
  expect(s.email).toBe('rohit.yadav@gmail.com');
  expect(s.exp.length).toBe(2);
  expect(s.exp[0]).toMatchObject({ role: 'Maintenance Engineer', company: 'Maruti Suzuki India Ltd', start: 'May 2020', end: 'Present' });
  expect(s.exp[0].bullets).toContain('downtime by 18%');
  expect(s.edu.map(e => e.degree)).toEqual(['B.Tech Mechanical', '12th']);
  expect(s.edu[0].score).toBe('74%');
  expect(s.skills).toContain('SolidWorks');
  expect(errors).toEqual([]);
});

test('text CVs in many styles (Naukri, LinkedIn, simple Hindi-belt) parse into separate jobs', async ({ page }) => {
  await open(page);
  for (const [f, jobs, name] of [['cv2.txt', 2, 'Priya Nair'], ['cv3.txt', 2, 'Ramesh Kumar'], ['cv4.txt', 2, 'Amit Singh'], ['cv5.txt', 2, 'Sneha Gupta']]) {
    const s = await importFx(page, f);
    expect(s.name, f).toBe(name);
    expect(s.exp.length, f).toBe(jobs);
    expect(s.exp.every(e => e.role && e.company && e.start), f).toBeTruthy();
  }
});

test('importing over a filled CV keeps the old one (new CV + back button)', async ({ page }) => {
  await open(page);
  await page.evaluate(() => acts.sample());
  const before = await page.evaluate(() => Object.keys(DB.list).length);
  await importFx(page, 'cv2.txt');
  expect(await page.evaluate(() => Object.keys(DB.list).length)).toBe(before + 1);
  await page.click('[data-act=impBack]');
  expect(await page.evaluate(() => S.name)).toBe('Rahul Sharma');
  expect(await page.evaluate(() => Object.keys(DB.list).length)).toBe(before);
});

test('hard CV styles: dates-first, Hindi, fresher with internships/projects, no headings at all', async ({ page }) => {
  await open(page);
  const fs = require('fs');
  const P = f => page.evaluate(t => CVImport.parseCV(t), fs.readFileSync(FX(f), 'utf8'));
  let j = await P('hard-datesFirst.txt');
  expect(j.exp.map(e => [e.role, e.company, e.start])).toEqual([['Senior Accountant', 'Sharma & Associates', 'Apr 2019'], ['Accounts Assistant', 'Gupta Traders', '2016']]);
  j = await P('hard-hindi.txt');
  expect(j.name).toBe('सुनीता देवी');
  expect(j.exp[0]).toMatchObject({ role: 'Primary Teacher', company: 'Saraswati Shishu Mandir', end: 'Present' });
  expect(j.edu.length).toBe(2);
  j = await P('hard-fresher.txt');
  expect(j.languages).toBeUndefined(); // "Languages: Java" inside skills is programming, not spoken languages
  expect(j.skills).toContain('Flutter');
  expect(j.exp[0]).toMatchObject({ role: 'Software Development Intern', company: 'Zoho Corporation' });
  expect(j.projects.map(p => p.name)).toEqual(['Campus Food Ordering App', 'Chatbot for FAQs']);
  expect(j.edu[0]).toMatchObject({ school: 'JNTU Hyderabad', score: '8.4 CGPA' });
  j = await P('hard-noHead.txt');
  expect(j.exp.map(e => [e.role, e.company, e.end])).toEqual([['Electrician', 'Tata Power', '2020'], ['Senior Electrician', 'Adani Electricity', 'Present']]);
  expect(j.edu[0].degree).toContain('ITI');
});

test('round trip: ProCV ATS PDF re-imports with the same jobs and education', async ({ page }) => {
  const errors = await open(page);
  await page.evaluate(() => acts.sample());
  const orig = await page.evaluate(() => JSON.parse(JSON.stringify(S)));
  const res = await page.evaluate(async () => {
    const d = await textPdf(); const blob = d.output('blob');
    const r = await CVImport.extractText(new File([blob], 'x.pdf', { type: 'application/pdf' }), pdfLib);
    return CVImport.parseCV(r.text);
  });
  expect(res.name).toBe(orig.name);
  expect(res.email).toBe(orig.email);
  expect(res.exp.length).toBe(orig.exp.length);
  res.exp.forEach((e, i) => { expect(e.company).toBe(orig.exp[i].company); expect(e.role).toBe(orig.exp[i].role); });
  expect(res.edu.length).toBe(orig.edu.filter(e => e.degree || e.school).length);
  expect(errors).toEqual([]);
});

test('Word export is a real .docx: re-imports with the same jobs, Hindi and odd characters stay', async ({ page }) => {
  const errors = await open(page);
  await page.evaluate(() => { acts.sample(); S.exp[0].bullets += '\nउत्तर प्रदेश जल निगम के साथ काम <b>&amp; "R&D"\u0007'; save(); });
  const { orig, res, text, head } = await page.evaluate(async () => {
    const bytes = docxBytes();
    const r = await CVImport.extractText(new File([bytes], 'x.docx'), pdfLib);
    return { orig: JSON.parse(JSON.stringify(S)), res: CVImport.parseCV(r.text), text: r.text, head: [...bytes.slice(0, 4)] };
  });
  expect(head).toEqual([0x50, 0x4b, 3, 4]);
  expect(res.name).toBe(orig.name);
  expect(res.email).toBe(orig.email);
  expect(res.exp.map(e => [e.role, e.company])).toEqual(orig.exp.map(e => [e.role, e.company]));
  expect(res.edu.length).toBe(1);
  expect(text).toContain('उत्तर प्रदेश जल निगम के साथ काम <b>&amp; "R&D"');
  // hidden sections stay out; an empty CV still gives a file that opens
  const other = await page.evaluate(async () => { const t = async () => (await CVImport.extractText(new File([docxBytes()], 'x.docx'), pdfLib)).text; S.hidden.skills = true; const a = await t(); S = norm({}); return [a, await t()]; });
  expect(other[0]).not.toContain('Team Leadership');
  expect(other[1]).toContain('Your Name');
  expect(errors).toEqual([]);
});

test('every script the page loads is also packed into the APK and the offline cache', () => {
  const fs = require('fs'), root = path.resolve(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');
  const need = [...read('index.html').matchAll(/<script src="([^"]+)"/g)].map(m => m[1]);
  expect(need.length).toBeGreaterThan(5);
  for (const f of ['main', 'release']) for (const n of need.filter(n => !n.startsWith('lib/'))) expect(read(`.github/workflows/${f}.yml`).match(/cp index\.html .*/)[0].split(' '), `${f}.yml`).toContain(n);
  for (const n of need.filter(n => !n.startsWith('lib/'))) expect(read('sw.js')).toContain(`'${n}'`);
});

// OCR needs http(s) (web workers don't load from file://). The APK serves from https://localhost, so serve the same way here.
test.describe('offline OCR (photo / scanned CV)', () => {
  let server, base;
  test.beforeAll(async () => {
    const http = require('http'), fs = require('fs');
    const root = path.resolve(__dirname, '..');
    const T = { '.html': 'text/html', '.js': 'text/javascript', '.gz': 'application/gzip', '.json': 'application/json', '.jpg': 'image/jpeg', '.pdf': 'application/pdf', '.woff2': 'font/woff2', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
    server = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
    await new Promise(ok => server.listen(0, '127.0.0.1', ok));
    base = `http://127.0.0.1:${server.address().port}/index.html`;
  });
  test.afterAll(() => server && server.close());
  for (const f of ['cv-photo.jpg', 'cv-scan.pdf']) {
    test(`reads ${f} offline and fills the CV`, async ({ page }) => {
      test.setTimeout(120000);
      const errors = [];
      page.on('pageerror', e => errors.push(String(e)));
      await page.route(u => !String(u).startsWith('http://127.0.0.1'), r => r.abort()); // prove: no internet needed
      await page.goto(base);
      await page.evaluate(() => localStorage.clear());
      await page.reload();
      await page.setInputFiles('#cvfile', FX(f));
      await page.waitForFunction(() => document.querySelector('#impRep').textContent.includes('✅'), null, { timeout: 110000 });
      const s = await page.evaluate(() => JSON.parse(JSON.stringify(S)));
      expect(s.name).toBe('Priya Nair');
      expect(s.email).toBe('priya.nair@outlook.com');
      expect(s.exp.length).toBe(2);
      expect(s.exp[0].company).toContain('Infosys');
      expect(errors).toEqual([]);
    });
  }
});

// ---------- Terms पहली बार ----------
test('first launch: Terms before anything; decline blocks, accept opens and is remembered', async ({ page }) => {
  const errors = await open(page, { consent: false });
  await expect(page.locator('#sc_b')).toBeVisible();
  await page.click('#sc_no');
  await expect(page.locator('text=Review Terms')).toBeVisible();
  await page.click('text=Review Terms');
  await page.evaluate(() => { const b = document.querySelector('#sc_b'); b.scrollTop = b.scrollHeight; });
  await expect(page.locator('#sc_c')).toBeEnabled();
  await page.click('#sc_ok'); await expect(page.locator('#sc_b')).toBeVisible();       // बिना नाम/टिक आगे नहीं
  await page.fill('#sc_n', 'Test User'); await page.check('#sc_c'); await page.click('#sc_ok');
  await expect(page.locator('#sc_b')).toHaveCount(0);
  await page.reload(); await page.waitForTimeout(200);
  await expect(page.locator('#sc_b')).toHaveCount(0);
  expect(errors).toEqual([]);
});

// ---------- import: गलत/कठिन files ----------
test('import negatives: empty file, password PDF, corrupt PDF/DOCX give a clear message and keep the CV', async ({ page }) => {
  const errors = await open(page);
  await page.evaluate(() => acts.sample());
  const fs = require('fs');
  const bad = [['empty.txt', 'text/plain', Buffer.from('')], ['blank.txt', 'text/plain', Buffer.from('  \n \n')],
    ['locked.pdf', 'application/pdf', fs.readFileSync(FX('locked.pdf'))], ['broken.pdf', 'application/pdf', Buffer.from('%PDF-1.4 not really')],
    ['broken.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', Buffer.from('PK nope')]];
  for (const [name, mimeType, buffer] of bad) {
    await page.evaluate(() => { document.querySelector('#toast').textContent = ''; });
    await page.setInputFiles('#cvfile', { name, mimeType, buffer });
    await page.waitForFunction(() => document.querySelector('#toast').textContent && !/पढ़ रहे|Reading|…$/.test(document.querySelector('#toast').textContent), null, { timeout: 8000 });
    const msg = await page.locator('#toast').textContent();
    console.log('   ', name, '->', msg);
    if (name === 'locked.pdf') expect(msg).toContain('password से बंद');
    if (name === 'broken.pdf') expect(msg).toContain('खराब');
    expect(await page.evaluate(() => S.name), name).toBe('Rahul Sharma');
  }
  expect(errors).toEqual([]);
});

test('long CV: 20 years, 9 jobs and a very long name', async ({ page }) => {
  const errors = await open(page);
  const name = 'Venkata Satyanarayana Subrahmanyam Raghavendra Chakravarthy';
  let t = name + '\nChief Project Manager\nlong.name@example.com | 9876500000 | Hyderabad\n\nWORK EXPERIENCE\n';
  for (let i = 0; i < 9; i++) t += `Project Manager ${i + 1} | Example Infra ${i + 1} Pvt Ltd | Jan ${2006 + 2 * i} - ${i === 8 ? 'Present' : 'Dec ' + (2007 + 2 * i)}\n• Delivered package ${i + 1} on time\n`;
  t += '\nEDUCATION\nB.Tech Civil | Example University | 2005 | 70%\n\nSKILLS\nPlanning, Billing\n';
  await page.setInputFiles('#cvfile', { name: 'long.txt', mimeType: 'text/plain', buffer: Buffer.from(t) });
  await page.waitForFunction(() => document.querySelector('#impRep') && document.querySelector('#impRep').textContent.includes('Import'));
  const s = await page.evaluate(() => JSON.parse(JSON.stringify(S)));
  expect(s.name).toBe(name); expect(s.exp.length).toBe(9); expect(s.exp[8].end).toBe('Present');
  expect(await page.evaluate(() => { const h = document.querySelector('#sheet'); return h.scrollWidth <= h.clientWidth + 1; })).toBeTruthy();
  expect(errors).toEqual([]);
});
