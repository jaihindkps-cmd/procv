/* ProCV smart CV importer — 100% offline, nothing leaves the device.
   - extractText(file): PDF (line + column aware), DOCX (built-in unzip), RTF, HTML, TXT/MD, ProCV JSON backup
   - parseCV(text): splits ANY CV text into ProCV fields: multiple jobs, education, projects, dates, personal details
   Works in the browser (window.CVImport) and in Node (module.exports) for tests. */
(function (root) {
  'use strict';
  /* ---------------- dates ---------------- */
  const MONS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  const MONRE = '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
  const DT = `(?:${MONRE}\\.?,?\\s*['’]?\\s*(?:19|20)?\\d{2}(?!\\d)|\\d{1,2}\\s*[\\/.\\-]\\s*(?:19|20)\\d{2}|(?:19|20)\\d{2})`;
  const PRES = '(?:present|current(?:ly)?|now|till\\s*(?:date|now)?|to\\s*date|ongoing|continuing|today|वर्तमान|अब\\s*तक)';
  const RANGE = new RegExp(`(${DT})\\s*(?:-|–|—|‑|~|to|till|until|se|से)\\s*(${DT}|${PRES})`, 'i');
  const SINCE = new RegExp(`(?:since|from)\\s+(${DT})`, 'i');
  function fmtDate(t) {
    t = String(t || '').trim();
    if (!t) return '';
    if (new RegExp('^' + PRES + '$', 'i').test(t)) return 'Present';
    let m = t.match(new RegExp(`(${MONRE})\\.?,?\\s*['’]?\\s*((?:19|20)?\\d{2})`, 'i'));
    if (m) { const mo = MONS.indexOf(m[1].slice(0, 3).toLowerCase()); let y = m[2]; if (y.length === 2) y = (+y > 50 ? '19' : '20') + y; return MONS[mo][0].toUpperCase() + MONS[mo].slice(1) + ' ' + y; }
    m = t.match(/(\d{1,2})\s*[\/.\-]\s*((?:19|20)\d{2})/);
    if (m && +m[1] >= 1 && +m[1] <= 12) { const mo = MONS[+m[1] - 1]; return mo[0].toUpperCase() + mo.slice(1) + ' ' + m[2]; }
    m = t.match(/(?:19|20)\d{2}/);
    return m ? m[0] : t;
  }
  function findRange(t) {
    let m = t.match(RANGE);
    if (m) return { start: fmtDate(m[1]), end: fmtDate(m[2]), raw: m[0] };
    m = t.match(SINCE);
    if (m) return { start: fmtDate(m[1]), end: 'Present', raw: m[0] };
    return null;
  }

  /* ---------------- headings ---------------- */
  const HEAD = {
    summary: ['summary', 'professional summary', 'profile', 'profile summary', 'career summary', 'executive summary', 'about me', 'about', 'career objective', 'objective', 'carrier objective', 'professional profile', 'summary of qualifications', 'introduction', 'career profile', 'professional overview', 'overview', 'personal statement', 'सारांश', 'उद्देश्य', 'परिचय'],
    skills: ['skills', 'key skills', 'technical skills', 'core competencies', 'core skills', 'areas of expertise', 'expertise', 'top skills', 'skills and tools', 'tools and technologies', 'technical proficiency', 'professional skills', 'it skills', 'skill set', 'skillset', 'competencies', 'key competencies', 'technologies', 'technical expertise', 'soft skills', 'computer skills', 'software skills', 'software proficiency', 'skills and abilities', 'skills summary', 'strengths', 'key strengths', 'कौशल'],
    exp: ['experience', 'work experience', 'professional experience', 'employment history', 'work history', 'employment', 'career history', 'relevant experience', 'internship', 'internships', 'industrial experience', 'experience summary', 'professional background', 'employment details', 'work experience details', 'organisational experience', 'organizational experience', 'job experience', 'experience details', 'career details', 'professional journey', 'internship experience', 'अनुभव', 'कार्य अनुभव'],
    edu: ['education', 'educational qualification', 'educational qualifications', 'academic qualification', 'academic qualifications', 'academic background', 'academics', 'educational background', 'qualifications', 'qualification', 'academic details', 'education and training', 'education details', 'academic profile', 'academic credentials', 'scholastic profile', 'शिक्षा', 'शैक्षणिक योग्यता', 'शैक्षिक योग्यता'],
    certs: ['certifications', 'certification', 'certificates', 'licenses and certifications', 'licences and certifications', 'courses', 'training', 'trainings', 'courses and certifications', 'professional certifications', 'training and certifications', 'certifications and trainings', 'professional training', 'additional qualifications', 'other qualifications', 'technical qualification', 'professional qualification', 'licence', 'license', 'licences', 'licenses', 'driving licence', 'driving license', 'licence details', 'प्रमाणपत्र'],
    misc: ['publications', 'patents', 'memberships', 'professional memberships', 'affiliations', 'conferences', 'workshops', 'seminars', 'workshops and seminars', 'papers', 'research papers', 'other details', 'additional information', 'other information'],
    achievements: ['achievements', 'accomplishments', 'awards', 'honors', 'honours', 'awards and achievements', 'awards and honors', 'awards and honours', 'key achievements', 'recognition', 'recognitions', 'achievements and awards', 'उपलब्धियाँ', 'उपलब्धियां'],
    projects: ['projects', 'academic projects', 'personal projects', 'key projects', 'major projects', 'project details', 'projects undertaken', 'notable projects', 'project experience', 'projects handled', 'projects executed', 'project profile', 'परियोजनाएँ'],
    languages: ['languages', 'languages known', 'language proficiency', 'language', 'linguistic proficiency', 'भाषाएँ', 'भाषा'],
    hobbies: ['hobbies', 'interests', 'hobbies and interests', 'interests and hobbies', 'extracurricular activities', 'extra curricular activities', 'extra-curricular activities', 'co-curricular activities', 'activities', 'personal interests', 'रुचियाँ', 'शौक'],
    volunteer: ['volunteering', 'volunteer experience', 'volunteer work', 'social work', 'community service', 'leadership and activities', 'positions of responsibility'],
    personal: ['personal details', 'personal information', 'personal profile', 'personal data', 'personal particulars', 'personal info', 'personal dossier', 'व्यक्तिगत विवरण', 'व्यक्तिगत जानकारी'],
    refs: ['references', 'referees', 'reference'],
    decl: ['declaration', 'decleration', 'self declaration', 'घोषणा'],
    contact: ['contact', 'contact details', 'contact information', 'contact info', 'संपर्क'],
  };
  const normHead = s => s.toLowerCase().replace(/&/g, ' and ').replace(/[^\p{L}\s-]/gu, ' ').replace(/\s+/g, ' ').trim();
  const HMAP = {};
  Object.entries(HEAD).forEach(([k, arr]) => arr.forEach(h => { HMAP[normHead(h)] = k; }));
  function headingOf(line) {
    const raw = line.replace(/^[\s#*=_\-–—•●▪■|:]+|[\s#*=_\-–—•●▪■|:]+$/g, '');
    if (!raw || raw.length > 48 || /\d{3,}|@|https?:/.test(raw)) return null;
    let n = normHead(raw).replace(/^(my|key|the)\s+/, '');
    if (HMAP[n]) return HMAP[n] === 'misc' ? 'other:' + raw : HMAP[n];
    n = n.replace(/\s+(details|section|summary)$/, '');
    if (HMAP[n]) return HMAP[n] === 'misc' ? 'other:' + raw : HMAP[n];
    // Unknown but clearly a heading (ALL CAPS, 1–4 words, letters only) → "other" section so its text does not pollute the previous one
    if (/^[A-Z][A-Z &/-]{3,40}$/.test(raw) && raw.split(/\s+/).length <= 4 && !/[a-z]/.test(raw)) return 'other:' + raw;
    return null;
  }

  /* ---------------- classifiers ---------------- */
  const ROLE = /\b(engineer|manager|developer|analyst|officer|executive|intern|consultant|lead|head|director|associate|supervisor|designer|architect|administrator|admin|specialist|coordinator|assistant|trainee|accountant|technician|teacher|lecturer|professor|nurse|doctor|pharmacist|driver|operator|clerk|representative|advisor|adviser|agent|programmer|tester|scientist|researcher|surveyor|foreman|incharge|in-charge|chef|cook|cashier|salesman|sales|marketing|hr|recruiter|founder|co-founder|owner|partner|president|vp|ceo|cto|cfo|coo|gm|agm|dgm|staff|fellow|apprentice|controller|planner|estimator|inspector|auditor|editor|writer|content|photographer|mechanic|electrician|fitter|welder|plumber|guard|helper|attendant|receptionist|counsellor|counselor|therapist|trainer|instructor|tutor|faculty|principal|banker|underwriter|buyer|merchandiser|stylist|artist|producer|strategist|owner|steward|pilot|captain|sde|sse|swe|qa|devops|full\s*stack|student|fresher|graduate|frontend|backend|data|software|project|site|field|senior|junior|sr\.?|jr\.?|chief|deputy|asst\.?|principal)s?\b/i;
  const COMP = /\b(ltd\.?|limited|pvt\.?|private|llp|inc\.?|corp\.?|corporation|company|co\.|technologies|technology|tech|solutions|services|systems|group|bank|enterprises?|infra|infrastructure|projects|consulting|consultants|labs?|industries|international|global|software|networks|motors|pharma|pharmaceuticals|healthcare|hospital|clinic|school|college|university|institute|academy|foundation|trust|ngo|agency|studio|studios|media|ventures|holdings|logistics|constructions?|builders|developers|associates|traders|exports|textiles|steel|power|energy|electricals?|automobiles?|finance|financial|insurance|capital|securities|retail|stores?|mart|restaurant|hotels?|resorts?|airlines?|airways|railways?|authority|department|ministry|government|govt\.?|municipal|nigam|board|council|commission|mission|tcs|infosys|wipro|accenture|cognizant|hcl|deloitte|kpmg|ey|pwc|amazon|google|microsoft|flipkart|reliance|tata|mahindra|l&t|larsen|adani|apco|welspun|ibm|oracle|capgemini|genpact|byju'?s|zomato|swiggy|paytm|ola|uber)\b/i;
  const hardCo = p => /\b(ltd|limited|pvt|private|llp|inc|corp|corporation|bank|associates|& co|group)\b/i.test(p);
  const CITIES = /\b(delhi|new delhi|mumbai|pune|bengaluru|bangalore|hyderabad|chennai|kolkata|noida|greater noida|gurgaon|gurugram|lucknow|jaipur|ahmedabad|patna|bhopal|indore|chandigarh|nagpur|kanpur|varanasi|ghaziabad|faridabad|surat|vadodara|kochi|cochin|thiruvananthapuram|coimbatore|mysuru|mysore|mangalore|bhubaneswar|ranchi|raipur|dehradun|agra|meerut|prayagraj|allahabad|gorakhpur|ayodhya|ambedkar nagar|aligarh|bareilly|jodhpur|udaipur|kota|amritsar|ludhiana|jalandhar|guwahati|shimla|jammu|srinagar|visakhapatnam|vijayawada|nashik|aurangabad|thane|navi mumbai|goa|panaji|dubai|abu dhabi|doha|riyadh|muscat|singapore|london|new york|remote|work from home|wfh|india|uttar pradesh|maharashtra|karnataka|tamil nadu|telangana|gujarat|rajasthan|bihar|west bengal|madhya pradesh|haryana|punjab|kerala|odisha|jharkhand|uttarakhand|assam|uae|usa|uk)\b/i;
  const UNI = /\b[A-Z]{2,5}U\b|\b(university|universit|college|institute|institution|school|academy|iit|nit|iiit|iim|bits|board|cbse|icse|vidyalaya|vidyapeeth|vidyapith|mahavidyalaya|vishwavidyalaya|polytechnic|campus|kendriya|navodaya|aktu|uptu|ignou|du\b|jnu|amu|bhu|ssc board|hsc board|state board|up board|विश्वविद्यालय|महाविद्यालय|विद्यालय)/i;
  const DEG_I = /\b(b\.?\s?tech|m\.?\s?tech|b\.?\s?sc|m\.?\s?sc|b\.?\s?com|m\.?\s?com|bca|mca|bba|mba|pgdm|pgdca|pgd|ph\.?\s?d|diploma|polytechnic|iti|b\.?\s?arch|m\.?\s?arch|b\.?\s?pharm|m\.?\s?pharm|d\.?\s?pharm|llb|llm|mbbs|bds|md|ms\b|b\.?\s?ed|m\.?\s?ed|b\.?\s?des|m\.?\s?des|bams|bhms|gnm|anm|b\.?\s?voc|10th|12th|xth|xiith|ssc|hsc|ssli?c|intermediate|matriculation|matric|high\s*school|higher\s*secondary|senior\s*secondary|secondary|graduation|post\s*graduation|graduate|bachelor|bachelors|master|masters|doctorate|associate\s*degree|class\s*(?:x|xii|10|12)|std\.?\s*(?:x|xii|10|12)|hindi medium|हाईस्कूल|इंटरमीडिएट|स्नातक|परास्नातक)\b/i;
  const DEG_C = /(?:^|[\s(,|])(B\.?\s?E\.?|M\.?\s?E\.?|B\.?\s?A\.?|M\.?\s?A\.?|CA|CS|CMA|ICWA|X|XII|BE|ME|BA|MA)(?=$|[\s),|–:-])/;
  // JS का \b देवनागरी नहीं समझता, इसलिए हिन्दी शब्द अलग regex में
  const DEG_H = /हाई ?स्कूल|इंटर(?:मीडिएट)?(?=$|[\s,(])|स्नातक|परास्नातक|आई\.?टी\.?आई|डिप्लोमा|(?:^|\s)(?:बी|एम)\.? ?(?:ए|एससी|कॉम|टेक|एड)\.?(?=$|[\s,(])|दसवीं|बारहवीं|1[02]वीं|मैट्रिक/;
  const UNI_H = /विश्वविद्यालय|विद्यालय|विद्यापीठ|बोर्ड|कॉलेज|संस्थान|राजकीय/;
  const COMP_H = /लिमिटेड|कंपनी|कम्पनी|बैंक|अस्पताल|इंडस्ट्री|इलेक्ट्रिकल्स|ट्रेडर्स|विभाग|निगम|विद्यालय|स्कूल/;
  const isDeg = t => DEG_I.test(t) || DEG_C.test(t) || DEG_H.test(t);
  const isUni = t => UNI.test(t) || UNI_H.test(t);
  const UNI_STRONG = /\b(university|universit|college|institute|institution|academy|iit|nit|iiit|iim|bits|vidyalaya|vidyapeeth|vidyapith|mahavidyalaya|vishwavidyalaya|campus|kendriya|navodaya|aktu|uptu|ignou|public school|convent|विश्वविद्यालय|महाविद्यालय|विद्यालय)/i;
  const BUL = /^\s*(?:[•●▪■◦○·*➢➤►▶✓✔✗→⇒❖⁃▸‣◆◇□☐❑-]|[-]|\d{1,2}[.)](?=\s)|[a-z][.)](?=\s))\s*/;
  const titleish = t => { const w = t.split(/\s+/).filter(x => /\p{L}/u.test(x)); if (!w.length || w.length > 10) return false; const up = w.filter(x => /^[\p{Lu}\d(&]/u.test(x) || /^(of|and|in|at|the|for|&|to|de|da|ka|ki)$/i.test(x)).length; return up / w.length >= 0.6; };
  const sentenceish = t => /[.!?]$/.test(t) && t.split(/\s+/).length > 6;
  const PHONE = /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{2,5}\)?[\s.-]?)?\d{3,5}[\s.-]?\d{4,5}/;
  const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/;
  const URLRE = /(?:https?:\/\/)?(?:www\.)?(?:linkedin\.com|github\.com|gitlab\.com|behance\.net|dribbble\.com|medium\.com|kaggle\.com|leetcode\.com|stackoverflow\.com|[\w-]+\.(?:dev|me|io|in|com|net|org|site|app|xyz)\/?)[^\s,|;)]*/gi;

  /* ---------------- line preparation ---------------- */
  function prep(text) {
    const raw = String(text || '').replace(/\r/g, '').replace(/ /g, ' ').replace(/[​﻿]/g, '').split('\n');
    const out = [];
    raw.forEach(r => {
      let t = r.replace(/\s+$/, '');
      if (!t.trim()) return;
      const b = BUL.test(t);
      t = t.replace(BUL, '').replace(/[   ]{2,}/g, '  ').trim();
      if (!t || /^[-_=–—.•*~]{3,}$/.test(t)) return;
      out.push({ t, b });
    });
    return out;
  }
  // join wrapped lines (a sentence broken across two PDF lines)
  function joinWraps(L) {
    const o = [];
    L.forEach(l => {
      const p = o[o.length - 1];
      if (p && !l.b && !headingOf(l.t) && !findRange(l.t) && !EMAIL.test(l.t) && !/https?:|www\.|\.com\b/i.test(l.t) && ((/^[a-z(,&]/.test(l.t) && (p.b || p.t.length >= 40)) || (p.b && p.t.length >= 70 && !/[.:;!?]$/.test(p.t) && !titleish(l.t))) && p.t.length < 600) {
        p.t += ' ' + l.t;
      } else o.push({ ...l });
    });
    return o;
  }

  /* ---------------- section split ---------------- */
  function sections(L) {
    const S = { head: [] }; const order = []; let cur = 'head'; const other = [];
    const kvRe = PKEYS.map(x => x[1]);
    L.forEach(l => {
      if (!l.b && /^(curriculum\s*vitae|resume|résumé|cv|bio-?\s*data|biodata|जीवन[\s-]*(?:परिचय|वृत्त)|बायो\s*डाटा|बायोडाटा|रिज़्यूमे)\s*:?$/i.test(l.t)) return;
      if (!l.b && cur !== 'personal' && kvRe.some(re => re.test(l.t)) && !/^(languages?|hobbies|interests)/i.test(l.t)) { (S.kv = S.kv || []).push(l); return; }
      // "Skills: Python, SQL" — inline heading with content
      const m = !l.b && l.t.match(/^([\p{L} &/'-]{3,40}?)\s*[:：–-]\s+(.+)$/u);
      if (m) { const h = headingOf(m[1]); if (h && !h.startsWith('other:') && h !== 'personal' && h !== 'contact' && !(cur === 'skills' && /^(languages|skills|certs)$/.test(h))) { cur = h; S[h] = S[h] || []; order.push(h); S[h].push({ t: m[2], b: false }); return; } }
      let h = !l.b && headingOf(l.t);
      // an ALL-CAPS name at the very top is not a section heading
      if (h && h.startsWith('other:') && cur === 'head' && !S.head.some(x => EMAIL.test(x.t) || /\d{6,}/.test(x.t.replace(/\D/g, '')))) h = null;
      if (h) {
        if (h.startsWith('other:')) { cur = 'other' + other.length; other.push({ title: h.slice(6), key: cur }); S[cur] = []; return; }
        cur = h; S[h] = S[h] || []; order.push(h); return;
      }
      (S[cur] = S[cur] || []).push(l);
    });
    S._other = other; S._order = order;
    return S;
  }

  /* ---------------- splitting header lines into parts ---------------- */
  const DUR = /\(\s*\d+\s*(?:\+\s*)?(?:years?|yrs?|months?|mos?)\b[^)]*\)|\b\d+\s*(?:years?|yrs?)\s*\d*\s*(?:months?|mos?)?\s*$/i;
  function parts(t) {
    let s = t.replace(DUR, ' ').replace(/^(?:currently\s+|presently\s+)?(?:work(?:ing|ed)|employed|serv(?:ing|ed))\s+as\s+(?:an?\s+)?/i, '');
    const r = findRange(s); if (r) s = s.replace(r.raw, ' | ');
    s = s.replace(/\(\s*\)/g, ' ');
    const ps = s.split(/\s*[|•·]\s*|\s+[–—-]\s+|\t+|\s{2,}|\s+@\s+/).map(x => x.replace(/^[,\s:()–—-]+|[,\s:(–—-]+$/g, '').trim()).filter(Boolean);
    const o = [];
    ps.forEach(p => {
      const at = p.match(/^(.+?)\s+(?:at|with|in)\s+(.+)$/i);
      if (at && ROLE.test(at[1]) && !COMP.test(at[1]) && at[2].length > 1 && !/^(the|a|an)\s/i.test(at[2]) && titleish(at[2])) { o.push(at[1]); p = at[2]; }
      const c = p.split(/\s*,\s*/);
      if (c.length >= 2 && /[\u0900-\u097f]/.test(p)) { o.push(...c.filter(Boolean)); return; }      // हिन्दी: "पद, कंपनी, शहर"
      if (c.length >= 2 && ROLE.test(c[0]) && !hardCo(c[0]) && COMP.test(c[1]) && !(ROLE.test(c[1]) && !COMP.test(c[1]))) { o.push(c[0]); p = c.slice(1).join(', '); const c2 = p.split(/\s*,\s*/); if (c2.length >= 2 && CITIES.test(c2[c2.length - 1])) { o.push(c2.slice(0, -1).join(', '), c2[c2.length - 1]); } else o.push(p); return; }
      if (c.length >= 2 && CITIES.test(c.slice(1).join(','))) {
        let k = c.length; while (k > 1 && CITIES.test(c[k - 1]) && c[k - 1].split(/\s+/).length <= 3) k--;
        if (k === c.length) { o.push(c[0]); o.push(c.slice(1).join(', ')); return; }
        // "Role, Company Pvt. Ltd., City" → Role | Company Pvt. Ltd. | City
        const head = c.slice(0, k); const merged = [];
        head.forEach(x => { if (merged.length && /^(pvt\.?|ltd\.?|inc\.?|llp|limited|private limited)\.?$/i.test(x)) merged[merged.length - 1] += ', ' + x; else merged.push(x); });
        o.push(...merged, c.slice(k).join(', ')); return;
      }
      o.push(p);
    });
    return o.filter(x => !/^(present|current)$/i.test(x));
  }
  function assignRoleCompany(ps) {
    const e = { role: '', company: '', loc: '' };
    const used = new Set();
    const isLoc = p => CITIES.test(p) && p.split(/\s+/).length <= 5 && !COMP.test(p.replace(CITIES, ''));
    ps.forEach((p, i) => { if (!e.loc && isLoc(p) && !ROLE.test(p)) { e.loc = p; used.add(i); } });
    ps.forEach((p, i) => { if (used.has(i)) return; if (!e.company && COMP.test(p) && (!ROLE.test(p) || hardCo(p))) { e.company = p; used.add(i); } });
    ps.forEach((p, i) => { if (used.has(i)) return; if (!e.role && ROLE.test(p) && !COMP.test(p)) { e.role = p; used.add(i); } });
    ps.forEach((p, i) => { if (used.has(i)) return; if (!e.role && ROLE.test(p)) { e.role = p; used.add(i); } });
    ps.forEach((p, i) => { if (used.has(i)) return; if (!e.role && !e.company) { e.role = p; } else if (!e.company) e.company = p; else if (!e.role) e.role = p; else return; used.add(i); });
    if (e.role && e.company && COMP_H.test(e.role) && !COMP_H.test(e.company)) [e.role, e.company] = [e.company, e.role];
    return e;
  }

  /* ---------------- experience ---------------- */
  const headerLike = l => !l.b && l.t.length <= 120 && !sentenceish(l.t) && l.t.split(/\s+/).length <= 14;
  const looksHeader = l => headerLike(l) && (titleish(l.t) || ROLE.test(l.t) || COMP.test(l.t)) && !/^(responsib|key responsib|roles? (and|&) responsib|duties|achievements?|project|technolog|tools|environment|team size|client)[^:]*:?$/i.test(l.t) && !/:\s*\S/.test(l.t);
  /* PSU/EPC शैली: "Organisation: … / Designation: … / Duration: …" को एक शीर्ष पंक्ति बनाना */
  const KV_EXP = [['company', /^(?:name\s+of\s+(?:the\s+)?)?(?:organi[sz]ation|company|employer|firm)(?:\s*name)?\s*[:\-–]\s*(.+)$/i], ['role', /^(?:designation|position(?:\s*held)?|post(?:\s*held)?|role|job\s*title)\s*[:\-–]\s*(.+)$/i], ['when', /^(?:duration|period|tenure|from|dates?)\s*[:\-–]\s*(.+)$/i]];
  function foldKV(L) {
    const o = []; let cur = null, gap = 0;
    const flush = () => { if (cur) { if (cur.company || cur.role) o.push({ t: [cur.role, cur.company, cur.when].filter(Boolean).join(' | '), b: false }); else o.push(...cur.raw); o.push(...cur.rest); } cur = null; };
    L.forEach(l => {
      const hit = l.t.length <= 140 && KV_EXP.map(([k, re]) => [k, (l.t.match(re) || [])[1]]).find(x => x[1]);
      if (hit) { if (cur && (cur[hit[0]] || gap > 2)) flush(); cur = cur || { raw: [], rest: [] }; cur[hit[0]] = hit[1].trim(); cur.raw.push(l); gap = 0; }
      else if (cur) { cur.rest.push(l); gap++; } else o.push(l);
    });
    flush(); return o;
  }
  function parseEntries(L, kind) {
    if (kind !== 'projects' && L.filter(l => KV_EXP.some(x => x[1].test(l.t))).length >= 2) L = foldKV(L);
    const anchors = [];
    if (kind !== 'projects') L.forEach((l, i) => { if (!l.b && l.t.length <= 140 && findRange(l.t) && !sentenceish(l.t)) anchors.push(i); });
    const entries = [];
    if (!anchors.length) {
      // no dates — each block of header-like lines followed by bullets is one entry
      let cur = null;
      L.forEach(l => {
        if (looksHeader(l) && (!cur || cur.body.length || cur.head.length >= 2)) { if (cur && (cur.head.length >= 2 && !cur.body.length) === false) entries.push(cur); else if (cur) entries.push(cur); cur = { head: [l.t], body: [] }; }
        else if (looksHeader(l) && cur && !cur.body.length) cur.head.push(l.t);
        else { if (!cur) cur = { head: [], body: [] }; cur.body.push(l.t); }
      });
      if (cur) entries.push(cur);
      return entries.map(x => buildEntry(x.head, findRange(x.head.join(' ')), x.body, kind)).filter(Boolean);
    }
    const taken = new Set();
    const groups = anchors.map((a, k) => {
      const r = findRange(L[a].t);
      const rest = L[a].t.replace(r.raw, '').replace(DUR, ' ').replace(/[|,–—()\s-]+/g, ' ').trim();
      const head = [];
      const prevLimit = k ? anchors[k - 1] : -1;
      // lines just above the date line (Company / Role)
      let s = a;
      while (s - 1 > prevLimit && a - s < 2 && looksHeader(L[s - 1]) && !taken.has(s - 1)) {
        const restWords = rest.split(/\s+/).filter(Boolean).length;
        if (a - s === 1 && restWords >= 2) break; // date line already has text: take at most one line above
        s--;
      }
      // don't steal the previous entry's own header lines when that entry has no body yet
      if (k && s <= anchors[k - 1] + 2) { const pr = anchors[k - 1]; let pe = pr + 1; while (pe < s && looksHeader(L[pe]) && pe - pr <= 1) pe++; if (s < pe) s = pe; }
      for (let i = s; i < a; i++) { head.push(L[i].t); taken.add(i); }
      head.push(L[a].t); taken.add(a);
      let e = a + 1;
      const need = () => { const p = parts(head.join(' | ')); const x = assignRoleCompany(p); return !(x.role && x.company); };
      while (e < L.length && e - a <= 2 && !anchors.includes(e) && looksHeader(L[e]) && need() && head.length < 3) {
        // the next line belongs to the NEXT entry if a date line follows right after it
        if (anchors.includes(e + 1) && head.length >= 2) break;
        head.push(L[e].t); taken.add(e); e++;
      }
      return { start: s, a, r, head, bodyFrom: e };
    });
    groups.forEach((g, k) => {
      const end = k + 1 < groups.length ? groups[k + 1].start : L.length;
      const body = [];
      for (let i = g.bodyFrom; i < end; i++) if (!taken.has(i)) body.push(L[i].t);
      entries.push(buildEntry(g.head, g.r, body, kind));
    });
    // lines before the first entry (e.g. a one-line intro) → attach to first entry body
    const pre = []; for (let i = 0; i < groups[0].start; i++) if (!taken.has(i)) pre.push(L[i].t);
    if (pre.length && entries[0]) {
      const first = pre.filter(t => looksHeader({ t, b: false }));
      if (first.length && kind === 'exp' && !entries[0].company) { const x = assignRoleCompany(parts(first.join(' | '))); entries[0].company = entries[0].company || x.company || x.role; }
      else entries[0].bullets = [pre.join('\n'), entries[0].bullets].filter(Boolean).join('\n');
    }
    return entries.filter(Boolean);
  }
  function cleanBody(body) {
    return body.map(t => t.replace(/^(key\s+)?(responsibilities|roles?\s*(?:and|&)\s*responsibilities|duties|job\s+profile|work\s+profile)\s*:\s*/i, '').trim())
      .filter(t => t && !/^(key\s+)?(responsibilities|roles?\s*(?:and|&)\s*responsibilities|duties|achievements|job profile|work profile|key result areas?|kras?)\s*:?$/i.test(t));
  }
  function buildEntry(head, r, body, kind) {
    const ps = parts(head.join(' | '));
    if (kind === 'projects') {
      const name = (ps[0] || body.shift() || '').replace(/\s*\(\s*\)\s*$/, '').replace(/^project\s*(name|title)?\s*:?\s*/i, '');
      let link = ''; const all = head.concat(body).join(' '); const u = all.match(URLRE); if (u) link = u[0];
      const desc = cleanBody(body).filter(t => !(t.match(URLRE) && t.replace(URLRE, '').trim().length < 3)).concat(ps.slice(1).filter(p => !URLRE.test(p) && !(r && p === r.raw))).join('\n');
      URLRE.lastIndex = 0;
      if (!name && !desc) return null;
      return { name, link, desc: r ? desc + (desc ? '\n' : '') + `(${r.start} – ${r.end})` : desc };
    }
    const e = assignRoleCompany(ps);
    if (!e.loc && body.length && CITIES.test(body[0]) && body[0].split(/[\s,]+/).length <= 6 && !/[.]$/.test(body[0]) && !ROLE.test(body[0])) e.loc = body.shift();
    // "Company Name" alone in head without role: keep it as company
    if (!e.company && e.role && COMP.test(e.role) && !ROLE.test(e.role)) { e.company = e.role; e.role = ''; }
    return { role: e.role, company: e.company, loc: e.loc, start: r ? r.start : '', end: r ? r.end : '', bullets: cleanBody(body).join('\n') };
  }

  /* ---------------- education ---------------- */
  const SCORE = /(\d{1,2}(?:\.\d{1,2})?)\s*(?:\/\s*(?:10|4)(?:\.0)?)?\s*(cgpa|gpa|cpi|sgpa|ogpa)\b|(?:cgpa|gpa|cpi|percentage|score|marks|aggregate|grade|division)\s*[:\-–]?\s*(\d{1,3}(?:\.\d{1,2})?\s*(?:%|\/\s*10)?|first|second|third|1st|2nd|3rd|distinction)|(\d{2,3}(?:\.\d{1,2})?)\s*%|\b(first|second|1st|2nd)\s+division\b/i;
  function scoreOf(t) {
    const m = t.match(SCORE); if (!m) return { s: '', raw: '' };
    if (m[1]) return { s: m[1] + ' ' + m[2].toUpperCase(), raw: m[0] };
    if (m[3]) return { s: /^\d/.test(m[3]) ? (/%|\//.test(m[3]) ? m[3].replace(/\s+/g, '') + (/\//.test(m[3]) ? ' CGPA' : '') : (+m[3] <= 10 ? m[3] + ' CGPA' : m[3] + '%')) : m[3][0].toUpperCase() + m[3].slice(1) + ' Division', raw: m[0] };
    if (m[4]) return { s: m[4] + '%', raw: m[0] };
    return { s: m[5][0].toUpperCase() + m[5].slice(1) + ' Division', raw: m[0] };
  }
  function yearOf(t) {
    const r = findRange(t); if (r) return { y: r.start.replace(/^[A-Z][a-z]{2} /, '') + ' – ' + (r.end === 'Present' ? 'Present' : r.end.replace(/^[A-Z][a-z]{2} /, '')), raw: r.raw };
    const m = t.match(new RegExp(`(?:${MONRE}\\.?,?\\s*)?((?:19|20)\\d{2})`, 'i')); return m ? { y: m[1], raw: m[0] } : { y: '', raw: '' };
  }
  function parseEdu(L) {
    const out = []; let cur = null;
    const push = () => { if (cur && (cur.degree || cur.school)) out.push(cur); };
    const absorb = (t, e, isNew) => {
      let s = t; const y = yearOf(s); if (y.y && !e.year) { e.year = y.y; s = s.replace(y.raw, ' '); } else if (y.y) s = s.replace(y.raw, ' ');
      const sc = scoreOf(s); if (sc.s && !e.score) { e.score = sc.s; } if (sc.raw) s = s.replace(sc.raw, ' ');
      s = s.replace(/\b(passed|passing year|year of passing|completed|pursuing|expected|batch)\b\s*:?/ig, ' ');
      const ps = s.split(/\s*[|•·,;]\s*|\s+[–—-]\s+|\t+|\s{2,}|\s+(?:from|at)\s+/i).map(x => x.replace(/^[\s:()–—-]+|[\s:(–—-]+$/g, '').trim()).filter(x => x && !/^(cgpa|gpa|percentage|marks|score)$/i.test(x));
      let lastDeg = false;
      ps.forEach(p => {
        const wasDeg = lastDeg; lastDeg = false;
        if (wasDeg && e.degree && !isUni(p) && !CITIES.test(p) && !/\d/.test(p) && p.split(/\s+/).length <= 5) { if (!isDeg(p) || p.length > 12) e.degree += ', ' + p; lastDeg = true; return; }
        if (isDeg(p) && !UNI_STRONG.test(p) && !e.degree && (lastDeg = true)) { const pm = p.match(/^(.*?)\s*\((.+)\)\s*$/); if (pm && isUni(pm[2])) { e.degree = pm[1]; if (!e.school) e.school = pm[2]; } else e.degree = p; }
        else if ((isUni(p) || (e.degree && !e.school && titleish(p) && p.replace(CITIES, '').replace(/[\s,]/g, '').length > 1)) && !e.school) e.school = p;
        else if (isDeg(p) && !e.degree) e.degree = p;
        else if (e.school && CITIES.test(p) && p.length < 30 && !e.school.includes(p)) e.school += ', ' + p;
        else if (isNew && !e.degree) e.degree = p;
      });
    };
    const TH = /^(qualification|qualifications|degree|course|exam(?:ination)?|class|institute|institution|university|board|board\/university|school|college|year|passing year|year of passing|marks|percentage|%|cgpa|result|grade|division|score|stream|specialization|subject)s?$/i;
    for (let i = 0; i < L.length; i++) {
      const t = L[i].t;
      if (t.split(/\s*[|\t,]\s*|\s{2,}/).filter(x => TH.test(x.trim())).length >= 2) continue;
      const deg = isDeg(t);
      const uniOnly = !deg && isUni(t);
      const nextDeg = L[i + 1] && isDeg(L[i + 1].t) && !UNI_STRONG.test(L[i + 1].t);
      if (deg || (uniOnly && nextDeg && (!cur || cur.school))) {
        if (!(cur && !cur.degree && deg && !(cur.school && cur.year && cur.score))) { push(); cur = { degree: '', school: '', year: '', score: '' }; }
        absorb(t, cur, true);
      } else if (cur) absorb(t, cur, false);
      else { cur = { degree: '', school: '', year: '', score: '' }; absorb(t, cur, true); }
    }
    push();
    return out.map(e => ({ degree: e.degree, school: e.school, year: e.year, score: e.score }));
  }

  /* ---------------- lists ---------------- */
  function listItems(L, sep = /\s*[,;|•·]\s*|\s{2,}|\t/) {
    const o = [];
    L.forEach(l => {
      let t = l.t;
      const lab = t.match(/^([\p{L} /&+.#-]{2,40}?)\s*[:：–-]\s+(.+)$/u);
      if (lab && lab[2].split(/[,;|]/).length >= 2) t = lab[2];
      t.split(sep).map(x => x.replace(/^and\s+/i, '').replace(/[.]+$/, '').trim()).filter(x => x && x.length <= 60).forEach(x => o.push(x));
    });
    const seen = new Set(); return o.filter(x => { const k = x.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; });
  }
  const linesOf = L => L.map(l => l.t).join('\n');

  /* ---------------- personal key:value ---------------- */
  const PKEYS = [
    ['dob', /^(?:date\s*of\s*birth|d\.?\s*o\.?\s*b\.?|birth\s*date|born(?:\s*on)?|जन्म\s*तिथि)\s*[:\-–]?\s*(.+)$/i],
    ['gender', /^(?:gender|sex|लिंग)\s*[:\-–]\s*(.+)$/i],
    ['marital', /^(?:marital\s*status|वैवाहिक\s*स्थिति)\s*[:\-–]\s*(.+)$/i],
    ['nationality', /^(?:nationality|राष्ट्रीयता)\s*[:\-–]\s*(.+)$/i],
    ['father', /^(?:father'?s?\s*name|father|s\/o|पिता\s*का\s*नाम)\s*[:\-–]?\s*(.+)$/i],
    ['address', /^(?:permanent\s*address|present\s*address|current\s*address|correspondence\s*address|address|residential\s*address|पता)\s*[:\-–]\s*(.+)$/i],
    ['languages', /^(?:languages?\s*known|languages?|भाषाएँ)\s*[:\-–]\s*(.+)$/i],
    ['hobbies', /^(?:hobbies|interests|hobbies\s*(?:and|&)\s*interests)\s*[:\-–]\s*(.+)$/i],
    ['place', /^(?:place|स्थान)\s*[:\-–]\s*([\p{L} ,.]{2,40})$/iu],
    ['location', /^(?:location|current\s*location|city|based\s*in)\s*[:\-–]\s*(.+)$/i],
    ['years', /^(?:total\s*experience|experience|work\s*experience|total\s*exp\.?)\s*[:\-–]\s*(\d{1,2}(?:\.\d)?)\s*\+?\s*(?:years?|yrs?)/i],
  ];
  function personal(L, j) {
    L.forEach((l, i) => {
      PKEYS.forEach(([k, re]) => {
        const m = l.t.match(re); if (!m || j[k]) return;
        let v = m[1].trim().replace(/\s{2,}.*$/, '');
        if (k === 'address' && L[i + 1] && !/[:：]/.test(L[i + 1].t) && L[i + 1].t.length < 80 && !headingOf(L[i + 1].t) && /\d|,/.test(L[i + 1].t)) v += ', ' + L[i + 1].t;
        if (k === 'gender') v = v.replace(/^m$/i, 'Male').replace(/^f$/i, 'Female');
        j[k] = v;
      });
    });
  }

  /* ---------------- header: name, title, contacts ---------------- */
  function header(Hl, all, j) {
    const em = all.match(EMAIL); if (em) j.email = em[0];
    const noMail = all.replace(new RegExp(EMAIL.source, 'g'), ' ').replace(URLRE, ' ');
    URLRE.lastIndex = 0;
    // phone: prefer 10-digit Indian mobile, avoid dates / years / pin codes
    const cand = (noMail.match(/(?:\+?91[\s.-]?)?(?:\(?0?\d{2,4}\)?[\s.-]?)?\d{3,5}[\s.-]?\d{3,5}(?:[\s.-]?\d{2,4})?/g) || []).map(x => x.trim()).filter(x => { const d = x.replace(/\D/g, ''); return d.length >= 10 && d.length <= 13 && !/^(19|20)\d{2}\D+(19|20)\d{2}$/.test(x); });
    if (cand.length) j.phone = cand[0];
    const headTxt = Hl.map(l => l.t).join('\n');
    const links = ((headTxt.match(URLRE) || []).concat((all.match(URLRE) || []).filter(u => /linkedin\.com\/in\//i.test(u)))).filter(u => !/@/.test(u) && /\/|linkedin|github/i.test(u) && !/\.(pdf|docx?)$/i.test(u) && !/^[\w-]+\.(com|in|net|org)$/i.test(u));
    URLRE.lastIndex = 0;
    if (links.length) j.links = [...new Set(links.map(u => u.replace(/[.,]$/, '')))].slice(0, 4).join(', ');
    const H = Hl.length ? Hl : prep(all).slice(0, 8);
    const isContact = t => EMAIL.test(t) || /https?:|linkedin|github|www\./i.test(t) || t.replace(/\D/g, '').length >= 10 || /^(phone|mobile|mob|email|e-mail|contact|address|tel|ph)\b/i.test(t);
    const notName = t => isContact(t) || /\d/.test(t) || /^(resume|curriculum\s*vitae|cv|bio\s*-?\s*data|biodata)$/i.test(t.replace(/[^a-z ]/gi, '').trim()) || ((h => h && !h.startsWith('other:'))(headingOf(t)));
    for (const l of H) {
      let t = l.t.replace(/^(name|नाम)\s*[:\-–]\s*/i, '').replace(/\s{2,}.*$/, '').trim();
      const top = l === H[0];                 // सबसे ऊपर की पंक्ति में लंबे (दक्षिण भारतीय आदि) नाम भी मानें
      if (!t || notName(t) || t.length > (top ? 64 : 40)) continue;
      const w = t.split(/\s+/);
      if (w.length < 1 || w.length > (top ? 6 : 5) || !/^[\p{L}\p{M} .'-]+$/u.test(t) || ROLE.test(t) && w.length > 2) continue;
      j.name = /^[\p{Lu} .'-]+$/u.test(t) && t.length > 3 ? t.toLowerCase().replace(/(^|[\s.'-])\p{L}/gu, c => c.toUpperCase()) : t;
      break;
    }
    // title: a short line near the name with a role word (or the bit after a separator on the name line)
    let afterName = false;
    for (const l of H) {
      const t = l.t;
      if (j.name && t.toLowerCase().includes(j.name.split(' ')[0].toLowerCase()) && !afterName) { afterName = true; const rest = t.split(/\s*[|–—]\s*/).slice(1).find(x => ROLE.test(x)); if (rest) { j.title = rest; break; } continue; }
      if (isContact(t) || headingOf(t)) continue;
      const seg = t.split(/\s*[|•·]\s*/).find(x => ROLE.test(x) && x.split(/\s+/).length <= 9 && !/\d{4}/.test(x));
      if (seg && (afterName || !j.name)) { j.title = seg.replace(/^(title|designation|position)\s*[:\-–]\s*/i, ''); break; }
    }
    // location: City, State on a contact line
    for (const l of H) {
      const segs = l.t.split(/\s*[|•·]\s*|\s{2,}/);
      const s = segs.find(x => CITIES.test(x) && !EMAIL.test(x) && !ROLE.test(x) && x.replace(/\D/g, '').length < 6 && x.length < 50);
      if (s) { j.location = s.replace(/^(location|address|city)\s*[:\-–]\s*/i, '').replace(/^[^\p{L}]+/u, '').trim(); break; }
    }
  }

  /* ---------------- main ---------------- */
  function parseCV(text) {
    const L0 = prep(text);
    const L = joinWraps(L0);
    const all = L.map(l => (l.b ? '• ' : '') + l.t).join('\n');
    const S = sections(L);
    const j = {};
    // if the CV had no recognisable header block, use first lines
    header(S.head.length ? S.head : L.slice(0, 6), String(text || ''), j);
    const inSkills = new Set((S.skills || []).map(l => l.t));
    personal(L.filter(l => !inSkills.has(l.t)), j);
    if (S.summary) j.summary = S.summary.map(l => l.t).join(' ').replace(/\s+/g, ' ').trim();
    else {
      // a paragraph in the header (after contacts) is usually the summary
      const para = S.head.filter(l => l.t.split(/\s+/).length >= 14 && !EMAIL.test(l.t));
      if (para.length) j.summary = para.map(l => l.t).join(' ');
    }
    if (S.skills) j.skills = listItems(S.skills.filter(l => !/^(languages?\s*known|hobbies)\s*:/i.test(l.t))).join(', ');
    if (S.languages && !j.languages) j.languages = listItems(S.languages).join(', ');
    else if (S.languages) j.languages = listItems(S.languages).join(', ');
    if (S.hobbies) j.hobbies = listItems(S.hobbies).join(', ');
    if (S.certs) j.certs = linesOf(S.certs);
    if (S.achievements) j.achievements = linesOf(S.achievements);
    if (S.volunteer) j.volunteer = linesOf(S.volunteer);
    if (S.refs) { const r = linesOf(S.refs); if (!/available on request/i.test(r)) j.refs = r; }
    if (S.exp) j.exp = parseEntries(S.exp, 'exp').filter(e => e.role || e.company || e.bullets);
    if (S.projects) j.projects = parseEntries(S.projects, 'projects');
    if (S.edu) j.edu = parseEdu(S.edu);
    if (S.personal) personal(S.personal, j);
    // CVs without headings: find jobs written as sentences and degree lines anywhere
    if (!j.exp) {
      const ex = [];
      L.forEach(l => {
        const m = l.t.match(/^(?:currently\s+)?(?:i\s+(?:am\s+|have\s+)?)?(?:worked|working|work|employed|served|serving)\s+(?:as\s+(?:an?\s+)?)?(.+?)\s+(?:at|in|with|for)\s+(.+?)(?:\s+(?:from|since|during)\s+.*|\s*\(.*\)|\s+\d{4}.*)?\.?$/i);
        const r = findRange(l.t);
        if (m && (r || ROLE.test(m[1]))) { const co = m[2].split(/\s*,\s*/); ex.push({ role: m[1].replace(/^(an?\s+)/i, ''), company: co[0], loc: co.slice(1).join(', '), start: r ? r.start : '', end: r ? r.end : '', bullets: '' }); }
      });
      if (ex.length) j.exp = ex;
    }
    if (!j.edu) { const ed = L.filter(l => isDeg(l.t) && (isUni(l.t) || /(?:19|20)\d{2}/.test(l.t)) && l.t.split(/\s+/).length <= 16); if (ed.length) j.edu = parseEdu(ed); }
    if (S.decl) { const p = S.decl.map(l => l.t).join(' ').match(/place\s*[:\-–]\s*([\p{L} ]{2,30})/iu); if (p && !j.place) j.place = p[1].trim(); j.showDecl = true; }
    if (S._other.length) { const o = S._other.find(x => S[x.key] && S[x.key].length); if (o) { j.customTitle = o.title.replace(/\b\w+/g, w => w[0] + w.slice(1).toLowerCase()); j.customText = linesOf(S[o.key]); } }
    // languages/hobbies captured as key:value but no dedicated section
    ['languages', 'hobbies'].forEach(k => { if (j[k]) j[k] = j[k].split(/\s*[,;|]\s*/).filter(Boolean).join(', '); });
    if (!j.title && j.exp && j.exp[0] && j.exp[0].role) j.title = j.exp[0].role;
    if (!j.years) { const y = (j.summary || all).match(/(\d{1,2}(?:\.\d)?)\s*\+?\s*(?:years?|yrs?)\s*(?:of\s*)?(?:\w+\s+){0,3}?(?:experience|exp\b)/i); if (y && +y[1] < 50) j.years = y[1]; }
    Object.keys(j).forEach(k => { if (j[k] === '' || (Array.isArray(j[k]) && !j[k].length)) delete j[k]; });
    return j;
  }

  /* report: what was filled and what the user still needs to add */
  const FIELD_NAMES = { name: 'Name', title: 'Job title', email: 'Email', phone: 'Phone', location: 'Location', links: 'LinkedIn / links', summary: 'Summary', skills: 'Skills', exp: 'Experience', edu: 'Education', projects: 'Projects', certs: 'Certifications', languages: 'Languages', achievements: 'Achievements', hobbies: 'Hobbies', dob: 'Date of birth', address: 'Address', father: "Father's name", gender: 'Gender', marital: 'Marital status', nationality: 'Nationality', years: 'Years of experience' };
  function report(j) {
    const found = [], missing = [], warn = [];
    Object.entries(FIELD_NAMES).forEach(([k, n]) => {
      const v = j[k];
      if (Array.isArray(v) ? v.length : v) found.push(Array.isArray(v) ? `${n} (${v.length})` : n);
      else if (['name', 'title', 'email', 'phone', 'location', 'summary', 'skills', 'exp', 'edu'].includes(k)) missing.push(n);
    });
    (j.exp || []).forEach((e, i) => {
      if (!e.role || !e.company) warn.push(`Experience ${i + 1}: ${!e.role ? 'job title' : 'company'} नहीं मिला`);
      if (!e.start) warn.push(`Experience ${i + 1}: तारीख नहीं मिली`);
      if (!e.bullets) warn.push(`Experience ${i + 1}: काम का विवरण (bullets) नहीं मिला`);
    });
    (j.edu || []).forEach((e, i) => { if (!e.year) warn.push(`Education ${i + 1}: साल नहीं मिला`); });
    return { found, missing, warn };
  }

  /* ---------------- text extraction ---------------- */
  // PDF: rebuild real lines from x/y positions and read two-column (sidebar) layouts column by column
  async function pdfLines(pdf) {
    const pages = [];
    for (let p = 1; p <= pdf.numPages; p++) {
      const page = await pdf.getPage(p);
      const vw = page.getViewport({ scale: 1 }).width;
      const c = await page.getTextContent();
      const items = c.items.filter(i => i.str && i.str.trim()).map(i => ({ s: i.str, x: i.transform[4], y: i.transform[5], w: i.width || i.str.length * Math.abs(i.transform[0]) * 0.5, h: Math.abs(i.transform[3]) || Math.abs(i.transform[0]) || 10 }));
      pages.push(layout(items, vw));
    }
    return pages.join('\n');
  }
  function rows(items) {
    const s = items.slice().sort((a, b) => b.y - a.y || a.x - b.x);
    const R = [];
    s.forEach(it => { const r = R.find(r => Math.abs(r.y - it.y) <= Math.max(2, Math.min(r.h, it.h) * 0.45)); if (r) { r.items.push(it); r.h = Math.max(r.h, it.h); } else R.push({ y: it.y, h: it.h, items: [it] }); });
    R.sort((a, b) => b.y - a.y);
    return R.map(r => { r.items.sort((a, b) => a.x - b.x); let t = '', end = null; r.items.forEach(it => { if (end !== null) { const gap = it.x - end; t += gap > it.h * 1.5 ? '   ' : (gap > it.h * 0.12 && !/\s$/.test(t) && !/^\s/.test(it.s) ? ' ' : ''); } t += it.s; end = it.x + it.w; }); return { y: r.y, h: r.h, t }; });
  }
  function layout(items, vw) {
    if (!items.length) return '';
    // look for an empty vertical gutter between 22% and 70% of the page width
    let best = null;
    for (let gx = vw * 0.22; gx <= vw * 0.7; gx += 3) {
      const cross = items.filter(i => i.x < gx - 1 && i.x + i.w > gx + 1).length;
      const left = items.filter(i => i.x + i.w <= gx).length, right = items.filter(i => i.x >= gx).length;
      if (left >= items.length * 0.12 && right >= items.length * 0.12 && cross <= items.length * 0.03) { if (!best || cross < best.cross || (cross === best.cross && Math.abs(gx - vw * 0.4) < Math.abs(best.gx - vw * 0.4))) best = { gx, cross }; }
    }
    if (best) {
      // check both sides really are columns (several rows on each side share the same y band)
      const L = items.filter(i => i.x + i.w <= best.gx), Rr = items.filter(i => i.x >= best.gx), C = items.filter(i => i.x < best.gx && i.x + i.w > best.gx);
      const lr = rows(L), rr = rows(Rr);
      const overlap = lr.filter(a => rr.some(b => Math.abs(a.y - b.y) < 3)).length;
      if (lr.length >= 4 && rr.length >= 4 && overlap / Math.min(lr.length, rr.length) < 0.85) {
        const topY = Math.min(...lr.map(r => r.y).concat(rr.map(r => r.y)).filter(y => y >= 0).sort((a, b) => b - a).slice(0, 1));
        const head = rows(C.filter(i => i.y >= topY - 1)), tail = rows(C.filter(i => i.y < topY - 1));
        return [...head, ...lr, ...rr, ...tail].map(r => r.t).join('\n');
      }
    }
    return rows(items).map(r => r.t).join('\n');
  }
  // minimal ZIP reader (DOCX) using the browser's DecompressionStream — no extra library
  async function unzip(buf, want) {
    const v = new DataView(buf), u8 = new Uint8Array(buf);
    let eocd = -1; for (let i = u8.length - 22; i >= Math.max(0, u8.length - 65557); i--) if (v.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    if (eocd < 0) throw new Error('Word file खुल नहीं पाई (zip नहीं)');
    let p = v.getUint32(eocd + 16, true); const n = v.getUint16(eocd + 10, true); const out = {};
    for (let k = 0; k < n; k++) {
      if (v.getUint32(p, true) !== 0x02014b50) break;
      const method = v.getUint16(p + 10, true), csize = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), lo = v.getUint32(p + 42, true);
      const name = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nl));
      p += 46 + nl + xl + cl;
      if (!want(name)) continue;
      const lnl = v.getUint16(lo + 26, true), lxl = v.getUint16(lo + 28, true);
      const data = u8.subarray(lo + 30 + lnl + lxl, lo + 30 + lnl + lxl + csize);
      if (method === 0) out[name] = data.slice();
      else if (method === 8) { const ds = new DecompressionStream('deflate-raw'); out[name] = new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(ds)).arrayBuffer()); }
    }
    return out;
  }
  const xmlDecode = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, d) => String.fromCharCode(+d)).replace(/&amp;/g, '&');
  function docxXmlToText(xml) {
    // each table row → one line "cell | cell | cell" so rows stay together
    xml = xml.replace(/<w:tr[ >][\s\S]*?<\/w:tr>/g, tr => {
      const cells = (tr.match(/<w:tc[ >][\s\S]*?<\/w:tc>/g) || []).map(tc => (tc.match(/<w:t(?:\s[^>]*)?>[\s\S]*?<\/w:t>/g) || []).map(x => xmlDecode(x.replace(/<[^>]+>/g, ''))).join(' ').trim()).filter(Boolean);
      return cells.length ? `<w:p><w:r><w:t>${cells.join(' | ').replace(/&/g, '&amp;').replace(/</g, '&lt;')}</w:t></w:r></w:p>` : '';
    });
    xml = xml.replace(/<w:tab\/>/g, '<w:t>\t</w:t>').replace(/<w:br[^>]*\/>/g, '<w:t>\n</w:t>').replace(/<\/w:tc>/g, '<w:t>\t</w:t></w:tc>');
    const paras = xml.match(/<w:p[ >][\s\S]*?<\/w:p>|<w:p\/>/g) || [];
    return paras.map(p => {
      const t = (p.match(/<w:t(?:\s[^>]*)?>[\s\S]*?<\/w:t>/g) || []).map(x => xmlDecode(x.replace(/<[^>]+>/g, ''))).join('');
      const list = /<w:numPr>/.test(p) ? '• ' : '';
      return t.trim() ? list + t.replace(/\t+$/, '') : '';
    }).join('\n').replace(/\n{3,}/g, '\n\n');
  }
  async function docxText(buf) {
    const f = await unzip(buf, n => /^word\/(document|header\d*|footer\d*)\.xml$/.test(n));
    const dec = new TextDecoder();
    const order = Object.keys(f).sort((a, b) => (a.includes('header') ? 0 : a.includes('document') ? 1 : 2) - (b.includes('header') ? 0 : b.includes('document') ? 1 : 2));
    // text boxes (used by many Canva/Word templates) sit inside w:txbxContent in document.xml — docxXmlToText already reads every w:p, incl. those
    return order.map(k => docxXmlToText(dec.decode(f[k]))).join('\n');
  }
  function rtfText(s) {
    return s.replace(/\\par[d]?\b ?/g, '\n').replace(/\\line\b ?/g, '\n').replace(/\\tab\b ?/g, '\t').replace(/\\'([0-9a-f]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16))).replace(/\\u(-?\d+)\??/g, (_, d) => String.fromCharCode((+d + 65536) % 65536))
      .replace(/\{\\\*[^{}]*\}/g, '').replace(/\{\\(?:fonttbl|colortbl|stylesheet|info)[\s\S]*?\}\}?/g, '').replace(/\\[a-z]+-?\d* ?/gi, '').replace(/[{}]/g, '').replace(/\n{3,}/g, '\n\n').trim();
  }
  function htmlText(s) {
    const d = new DOMParser().parseFromString(s, 'text/html');
    d.querySelectorAll('script,style').forEach(e => e.remove());
    d.querySelectorAll('br').forEach(e => e.replaceWith('\n'));
    d.querySelectorAll('li').forEach(e => e.prepend('• '));
    d.querySelectorAll('p,div,li,h1,h2,h3,h4,h5,h6,tr,section,header,article').forEach(e => e.append('\n'));
    d.querySelectorAll('td,th').forEach(e => e.append('\t'));
    return d.body.textContent.replace(/[ \t]*\n[ \t]*/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  }
  async function extractText(file, loadPdf) {
    const name = (file.name || '').toLowerCase(), type = file.type || '';
    if (/\.pdf$/.test(name) || type === 'application/pdf') { const lib = await loadPdf(); const pdf = await lib.getDocument({ data: await file.arrayBuffer() }).promise.catch(e => {
      if (e && e.name === 'PasswordException') throw new Error('यह PDF password से बंद है। Password हटाकर (खोलें → Print → Save as PDF) फिर चुनें');
      throw new Error('यह PDF खराब या अधूरी है। दूसरी file चुनें');
    }); return { kind: 'pdf', text: await pdfLines(pdf), pages: pdf.numPages }; }
    if (/\.docx$/.test(name) || /officedocument\.wordprocessingml/.test(type)) return { kind: 'docx', text: await docxText(await file.arrayBuffer()) };
    if (/\.doc$/.test(name) || type === 'application/msword') {
      // ProCV's own Word export is HTML inside .doc; real old binary .doc can't be read offline
      const s = await file.text();
      if (/<html|<body|<p[ >]/i.test(s)) return { kind: 'doc', text: htmlText(s) };
      throw new Error('पुरानी .doc file सीधे नहीं पढ़ी जा सकती — Word में "Save As → .docx या PDF" करके फिर चुनें');
    }
    if (/\.rtf$/.test(name)) return { kind: 'rtf', text: rtfText(await file.text()) };
    if (/\.html?$/.test(name) || type === 'text/html') return { kind: 'html', text: htmlText(await file.text()) };
    if (/\.json$/.test(name)) return { kind: 'json', json: JSON.parse(await file.text()) };
    if (/^image\//.test(type) || /\.(jpe?g|png|webp|heic)$/.test(name)) return { kind: 'image' };
    return { kind: 'text', text: await file.text() };
  }

  const api = { parseCV, report, extractText, docxXmlToText, rtfText, layout, findRange, fmtDate, isDeg, _prep: prep, _sections: sections };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.CVImport = api;
})(typeof window !== 'undefined' ? window : globalThis);
