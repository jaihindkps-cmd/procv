// पुराने CV से भरने की सटीकता: 10 अलग बनावट के बनावटी भारतीय CV (किसी असली व्यक्ति के नहीं)।  चलाएँ: node tests/import_accuracy.js
const { parseCV } = require('../importer.js');
const N = (s) => String(s || '').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
const CV = [
['Naukri साफ़', `RAHUL VERMA
Civil Site Engineer
Mobile: +91 98390 11223 | Email: rahul.verma@example.com | Lucknow, UP

PROFESSIONAL SUMMARY
Civil engineer with 6 years of experience in water supply projects.

WORK EXPERIENCE
Site Engineer, Gannon Dunkerley & Co. Ltd., Lucknow
June 2021 - Present
• Supervised laying of 42 km DI pipeline
• Prepared RA bills and measurement books

Junior Engineer, Simplex Infrastructures Ltd., Kolkata
July 2018 - May 2021
• Quality checks for RCC works

EDUCATION
B.Tech (Civil Engineering), AKTU Lucknow, 2018 - 72%

SKILLS
AutoCAD, MS Project, Billing, Estimation`, { name: 'Rahul Verma', email: 'rahul.verma@example.com', phone: '9839011223', loc: 'Lucknow', exp: [['Site Engineer', 'Gannon Dunkerley'], ['Junior Engineer', 'Simplex Infrastructures']], edu: ['2018'], skill: ['AutoCAD', 'Estimation'] }],
['पुराना biodata', `CURRICULUM VITAE

Name            : Sunita Kumari
Father's Name   : Shri Mohan Lal
Date of Birth   : 12/08/1994
Address         : Village Rampur, Varanasi, UP - 221001
Contact No.     : 9415012345
E-mail ID       : sunita.k@example.com

Career Objective
To work in a school where I can teach children well.

Educational Qualification
B.Ed from MGKVP Varanasi in 2017
B.A. from BHU Varanasi in 2015
Intermediate from UP Board in 2012

Work Experience
Working as Assistant Teacher at Sunbeam School, Varanasi from July 2018 to present

Languages Known : Hindi, English
Declaration
I hereby declare that the above information is true.
Place: Varanasi`, { name: 'Sunita Kumari', email: 'sunita.k@example.com', phone: '9415012345', loc: 'Varanasi', exp: [['Assistant Teacher', 'Sunbeam School']], edu: ['2017', '2015', '2012'], dob: '1994' }],
['Company पहले', `Imran Ali
imran.ali@example.com · 7007012345 · Kanpur

Experience
Infosys Limited                                   Aug 2019 – Oct 2023
Systems Engineer
- Built internal dashboards in React
Capgemini India Pvt Ltd                           Nov 2023 – Present
Consultant
- Migrated 14 services to Azure

Education
IIT Kanpur — M.Tech, Computer Science — 2019
HBTU Kanpur — B.Tech, Computer Science — 2017

Technical Skills
React | Node.js | Azure | SQL`, { name: 'Imran Ali', email: 'imran.ali@example.com', phone: '7007012345', loc: 'Kanpur', exp: [['Systems Engineer', 'Infosys'], ['Consultant', 'Capgemini']], edu: ['2019', '2017'], skill: ['React', 'SQL'] }],
['Fresher', `Neha Gupta
Email - neha.g@example.com
Phone - 8004012345
Prayagraj, Uttar Pradesh

OBJECTIVE
Seeking an entry level position in accounts.

ACADEMIC DETAILS
Degree | Institute | Year | Marks
B.Com | University of Allahabad | 2026 | 68%
Class XII | CBSE | 2023 | 81%
Class X | CBSE | 2021 | 85%

INTERNSHIP
Accounts Intern, Mehta & Associates, Prayagraj (Jan 2026 - Mar 2026)
• Entered vouchers in Tally Prime

KEY SKILLS
Tally Prime, GST, MS Excel`, { name: 'Neha Gupta', email: 'neha.g@example.com', phone: '8004012345', loc: 'Prayagraj', exp: [['Accounts Intern', 'Mehta']], edu: ['2026', '2023', '2021'], skill: ['Tally Prime', 'GST'] }],
['हिन्दी', `जीवन परिचय
नाम: रमेश यादव
मोबाइल: 9451012345
ईमेल: ramesh.y@example.com
पता: गाज़ीपुर, उत्तर प्रदेश

शिक्षा
आईटीआई (इलेक्ट्रीशियन), राजकीय आईटीआई गाज़ीपुर, 2016
हाईस्कूल, यूपी बोर्ड, 2013

अनुभव
इलेक्ट्रीशियन, भारत इलेक्ट्रिकल्स, 2017 - 2022

कौशल
वायरिंग, मोटर रिपेयर, सोलर पैनल`, { name: 'रमेश यादव', email: 'ramesh.y@example.com', phone: '9451012345', loc: 'गाज़ीपुर', exp: [['इलेक्ट्रीशियन', 'भारत इलेक्ट्रिकल्स']], edu: ['2016', '2013'], skill: ['वायरिंग'] }],
['तारीख़ संख्या में', `PRIYA SHARMA
HR Executive
priya.s@example.com | 91-9956012345 | Noida

EMPLOYMENT HISTORY
HR Executive | Genpact | 04/2021 - Till Date
Handled recruitment for 3 business units.
HR Trainee | Teleperformance | 02/2019 - 03/2021
Maintained attendance and payroll inputs.

QUALIFICATION
MBA (HR), Amity University, 2019
BBA, CCS University, 2017

CORE COMPETENCIES
Recruitment, Payroll, Onboarding, Excel`, { name: 'Priya Sharma', email: 'priya.s@example.com', phone: '9956012345', loc: 'Noida', exp: [['HR Executive', 'Genpact'], ['HR Trainee', 'Teleperformance']], edu: ['2019', '2017'], skill: ['Recruitment', 'Payroll'] }],
['लंबी PSU शैली', `ANIL KUMAR MISHRA
Address: Flat 12, Indirapuram, Ghaziabad 201014
Mob: 9811012345  Email: anil.mishra@example.com

SYNOPSIS
15 years of experience in planning and execution of highway projects.

PROFESSIONAL EXPERIENCE
1. Organisation: Larsen & Toubro Limited
   Designation: Project Manager
   Duration: April 2016 to till date
   Responsibilities:
   - Planning of 68 km four lane highway
   - Client and sub-contractor billing
2. Organisation: Punj Lloyd Limited
   Designation: Senior Engineer
   Duration: May 2011 to March 2016
   Responsibilities:
   - Execution of bridges

ACADEMIC QUALIFICATION
B.E. (Civil) from Pune University in 2011`, { name: 'Anil Kumar Mishra', email: 'anil.mishra@example.com', phone: '9811012345', loc: 'Ghaziabad', exp: [['Project Manager', 'Larsen'], ['Senior Engineer', 'Punj Lloyd']], edu: ['2011'] }],
['Nurse, छोटा', `Mary Thomas
Staff Nurse
Kochi, Kerala
+91-9447012345
mary.t@example.com

Profile
Registered nurse with 4 years of ICU experience.

Experience
Staff Nurse
Aster Medcity Hospital, Kochi
03/2022 to Present
Care of ICU patients.

Education
B.Sc Nursing
Amrita College of Nursing
2018 - 2022

Certifications
BLS, ACLS`, { name: 'Mary Thomas', email: 'mary.t@example.com', phone: '9447012345', loc: 'Kochi', exp: [['Staff Nurse', 'Aster Medcity']], edu: ['2022'] }],
['Driver, शीर्षक नहीं के बराबर', `RAJU PRASAD
Mob 6388012345
raju.p@example.com
Patna, Bihar
Worked as Driver at Om Logistics from 2015 to 2020
Worked as Delivery Executive at Flipkart from 2020 to 2025
10th pass, Bihar Board, 2012
Languages: Hindi, Bhojpuri`, { name: 'Raju Prasad', email: 'raju.p@example.com', phone: '6388012345', loc: 'Patna', exp: [['Driver', 'Om Logistics'], ['Delivery Executive', 'Flipkart']], edu: ['2012'] }],
['एक ही company, दो पद', `Kavita Rao
Bengaluru | kavita.rao@example.com | +91 9886012345

SUMMARY
Product manager with 8 years of experience.

EXPERIENCE
Senior Product Manager — Flipkart, Bengaluru
Jan 2022 – Present
• Launched grocery subscriptions
Product Manager — Flipkart, Bengaluru
Mar 2019 – Dec 2021
• Ran 40 A/B tests
Business Analyst — Deloitte, Hyderabad
Jul 2017 – Feb 2019
• Built retail forecasts

EDUCATION
PGDM, IIM Bangalore, 2017
B.E., RV College of Engineering, 2014

SKILLS
Roadmaps, SQL, Experimentation`, { name: 'Kavita Rao', email: 'kavita.rao@example.com', phone: '9886012345', loc: 'Bengaluru', exp: [['Senior Product Manager', 'Flipkart'], ['Product Manager', 'Flipkart'], ['Business Analyst', 'Deloitte']], edu: ['2017', '2014'], skill: ['Roadmaps', 'SQL'] }],
];
let ok = 0, all = 0; const miss = [];
for (const [n, text, w] of CV) {
  const j = parseCV(text), c = (what, pass, got) => { all++; pass ? ok++ : miss.push(`${n}: ${what} → ${JSON.stringify(got)}`); };
  c('नाम', N(j.name) === N(w.name), j.name); c('email', j.email === w.email, j.email); c('phone', String(j.phone || '').replace(/\D/g, '').endsWith(w.phone), j.phone);
  c('शहर', N((j.location || '') + ' ' + (j.address || '')).includes(N(w.loc)), j.location);
  c('अनुभव की गिनती', (j.exp || []).length === w.exp.length, (j.exp || []).length);
  w.exp.forEach(([r, co], i) => { const e = (j.exp || [])[i] || {}; c('पद ' + (i + 1), N(e.role) === N(r), e.role); c('company ' + (i + 1), N(e.company).includes(N(co)), e.company); c('शुरू ' + (i + 1), !!e.start, e); });
  c('पढ़ाई की गिनती', (j.edu || []).length === w.edu.length, j.edu); w.edu.forEach((y, i) => c('साल ' + (i + 1), String(((j.edu || [])[i] || {}).year || '').includes(y), (j.edu || [])[i]));
  (w.skill || []).forEach((s) => c('कौशल ' + s, N(j.skills).includes(N(s)), j.skills)); if (w.dob) c('जन्म', String(j.dob || '').includes(w.dob), j.dob);
}
miss.forEach((m) => console.log('MISS ' + m)); const pc = Math.round(ok / all * 1000) / 10; console.log(`${ok}/${all} खाने सही (${pc}%)`); process.exit(pc >= 97 ? 0 : 1);
