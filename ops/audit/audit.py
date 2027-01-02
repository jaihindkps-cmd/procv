#!/usr/bin/env python3
"""Free audit team: 8 static checkers, no AI, no network. Usage: audit.py --run | audit.py repoA repoB ..."""
import os, re, sys, json
SKIP = {'.git', 'node_modules', 'dist', 'build', '.gradle', '__pycache__', 'vendor', '.venv'}
TEXT = {'.js','.ts','.tsx','.jsx','.html','.py','.kt','.java','.xml','.json','.yml','.yaml','.rules','.gradle','.md','.cs','.dart','.css'}
def files(root):
    for d, ds, fs in os.walk(root):
        ds[:] = [x for x in ds if x not in SKIP]
        for f in fs:
            p = os.path.join(d, f)
            yield p, os.path.splitext(f)[1].lower()
def read(p):
    try:
        with open(p, encoding='utf-8', errors='ignore') as h: return h.read()
    except Exception: return ''
def accepted(root):
    s = set(); p = os.path.join(root, 'ops/audit/accepted.txt')
    if os.path.exists(p):
        for l in read(p).splitlines():
            m = re.match(r'(\S+) (\S+)', l.strip())
            if m: s.add((m.group(1), m.group(2)))
    return s
def audit(root):
    R = []  # (severity, code, path, msg)
    acc = accepted(root)
    for p, ext in files(root):
        rel = os.path.relpath(p, root); b = os.path.basename(p)
        if rel.startswith('ops/audit/'): continue
        try: size = os.path.getsize(p)
        except OSError: continue
        if b in ('.env',) or ext in ('.jks', '.keystore', '.p12', '.pem') and 'example' not in b:
            R.append(('RED', 'SEC1', rel, 'secret/keystore file committed'))
        if size > 5_000_000: R.append(('YELLOW', 'BIG1', rel, 'file over 5 MB'))
        if ext not in TEXT or size > 1_500_000: continue
        if '.min.' in b or rel.startswith(('lib/','libs/','vendor/')) or re.search(r'(^|/)(test|tests|__tests__)/|\.test\.|\.spec\.', rel): continue
        t = read(p)
        for pat, code, msg in [
            (r'AKIA[0-9A-Z]{16}', 'SEC2', 'AWS key'), (r'AIza[0-9A-Za-z_\-]{35}', 'SEC3', 'Google API key in code'),
            (r'(?i)(secret|password|passwd|api[_-]?key|token)\s*[:=]\s*["\'][A-Za-z0-9_\-/+=]{16,}["\']', 'SEC4', 'hard-coded secret'),
            (r'-----BEGIN (RSA |EC )?PRIVATE KEY-----', 'SEC5', 'private key')]:
            if re.search(pat, t): R.append(('RED', code, rel, msg))
        if ext in ('.js','.ts','.tsx','.jsx','.html'):
            if re.search(r'\beval\s*\(|new Function\s*\(', t): R.append(('RED', 'XSS1', rel, 'eval/new Function'))
            if re.search(r'\.innerHTML\s*[+]?=|insertAdjacentHTML|dangerouslySetInnerHTML|document\.write\(', t): R.append(('YELLOW', 'XSS2', rel, 'HTML injection sink: escape user text'))
            if re.search(r'(token|secret|password|salt|nonce|\bkey\b|sessionid)\w*\s*[:=(].{0,40}Math\.random\(\)|Math\.random\(\).{0,40}(token|secret|password|salt|nonce)', t, re.I): R.append(('RED', 'CRY1', rel, 'Math.random for security value'))
            if re.search(r'http://(?!localhost|127\.0\.0\.1|10\.|192\.168|www\.w3\.org|schemas\.)', t): R.append(('YELLOW', 'NET1', rel, 'plain http:// URL'))
        if ext == '.rules' or b in ('firestore.rules', 'database.rules.json', 'storage.rules'):
            if re.search(r'allow\s+[a-z, ]+:\s*if\s+true', t) or re.search(r'"\.(read|write)"\s*:\s*"?true', t): R.append(('RED', 'RUL1', rel, 'database rule open to everyone'))
        if b == 'AndroidManifest.xml':
            if 'android:debuggable="true"' in t: R.append(('RED', 'AND1', rel, 'debuggable=true'))
            if 'android:allowBackup="true"' in t: R.append(('YELLOW', 'AND2', rel, 'allowBackup=true leaks private data'))
            if 'usesCleartextTraffic="true"' in t: R.append(('RED', 'AND3', rel, 'cleartext traffic allowed'))
        if b in ('index.html',) and '<html' in t.lower() and 'श्री राधा' not in t and ext == '.html' and os.path.dirname(rel) in ('', 'docs', 'www', 'public', 'web'):
            R.append(('YELLOW', 'NAM1', rel, 'no "॥ श्री राधा ॥" line at top'))
    if not os.path.exists(os.path.join(root, 'CLAUDE.md')): R.append(('YELLOW', 'DOC1', 'CLAUDE.md', 'missing'))
    has_test = any(('test' in r.lower()) for r, _ in ((os.path.relpath(p, root), e) for p, e in files(root)))
    if not has_test: R.append(('YELLOW', 'TST1', '.', 'no test files found'))
    if not os.path.exists(os.path.join(root, '.gitignore')): R.append(('YELLOW', 'GIT1', '.gitignore', 'missing'))
    return [r for r in R if (r[1], r[2]) not in acc]
def main():
    args = [a for a in sys.argv[1:] if a != '--run'] or ['.']
    worst = 0
    for root in args:
        R = audit(root); red = sum(1 for r in R if r[0] == 'RED'); yel = len(R) - red
        print(f'== {root}: RED {red}  YELLOW {yel}  (8 checkers: secrets, XSS, crypto, network, rules, android, name line, docs/tests)')
        for s, c, p, m in sorted(R)[:40]: print(f'  {s:6} {c:5} {p}: {m}')
        worst = max(worst, 1 if red else 0)
    sys.exit(worst)
if __name__ == '__main__': main()
