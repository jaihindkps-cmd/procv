import os, sys, tempfile, unittest
sys.path.insert(0, os.path.dirname(__file__)); import audit
def mk(files):
    d = tempfile.mkdtemp()
    for n, c in files.items():
        p = os.path.join(d, n); os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'w').write(c)
    return d
class T(unittest.TestCase):
    def codes(self, f): return {r[1] for r in audit.audit(mk(f))}
    def test_planted_bugs_are_found(self):
        f = {'a.js': 'eval(x); el.innerHTML = y; var t = Math.random()+"token"; fetch("http://evil.example/x"); const password = "abcdefghijklmnop1234";',
             '.env': 'X=1', 'firestore.rules': 'allow read, write: if true;', 'app/AndroidManifest.xml': '<application android:debuggable="true" android:allowBackup="true">', 'index.html': '<html></html>'}
        c = self.codes(f)
        for k in ['XSS1','XSS2','CRY1','NET1','SEC4','SEC1','RUL1','AND1','AND2','NAM1','DOC1']: self.assertIn(k, c, k)
    def test_clean_repo_has_no_red(self):
        f = {'CLAUDE.md': 'x', '.gitignore': 'x', 'a.test.js': 'x', 'index.html': '<html>॥ श्री राधा ॥</html>'}
        self.assertEqual([r for r in audit.audit(mk(f)) if r[0] == 'RED'], [])
    def test_accepted_is_respected(self):
        d = mk({'a.js': 'eval(1)', 'ops/audit/accepted.txt': 'XSS1 a.js # reason'})
        self.assertNotIn('XSS1', {r[1] for r in audit.audit(d)})
if __name__ == '__main__': unittest.main()
