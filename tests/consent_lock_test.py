"""सहमति-ताला की पक्की जाँच: रिकॉर्ड खराब हो या storage बंद, शर्तें दिखे बिना ऐप न खुले, और उससे पहले internet न चले।
चलाएँ: python3 tests/consent_lock_test.py"""
import functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '.'))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=ROOT)); threading.Thread(target=srv.serve_forever, daemon=True).start()
B = f'http://127.0.0.1:{srv.server_port}'; bad = 0
def t(n, c, x=''):
    global bad; print(('ok - ' if c else 'FAIL - ') + n + ('' if c else f'  {x}')); bad += not c
with sync_playwright() as p:
    b = p.chromium.launch()
    def fresh():
        c = b.new_context(service_workers='block', viewport={'width': 360, 'height': 740}); g = c.new_page(); g.errs, g.net = [], []
        g.on('pageerror', lambda e: g.errs.append(str(e))); c.route('**/*', lambda r: r.continue_() if r.request.url.startswith((B, 'data:', 'blob:')) else (g.net.append(r.request.url), r.abort())); return c, g
    c, g = fresh(); g.goto(B + '/index.html'); g.wait_for_timeout(1800); t('पहली बार शर्तें', g.is_visible('#sc_b')); t('शर्तों से पहले internet नहीं', not g.net, g.net)
    for v in ('null', '[]', '7', '"x"', '{{{', '{"terms":null}', '{"terms":{"version":"पुराना"}}'):
        g.evaluate("v=>localStorage.setItem('shail_consent_v1',v)", v); g.errs.clear(); g.reload(); g.wait_for_timeout(400); t(f'रिकॉर्ड {v}: शर्तें फिर भी दिखें', g.is_visible('#sc_b') and not g.errs, g.errs)
    c.close(); c, g = fresh(); g.add_init_script("Object.defineProperty(window,'localStorage',{configurable:true,get(){throw new DOMException('denied','SecurityError')}})")
    g.goto(B + '/index.html'); g.wait_for_timeout(600); t('storage बंद: शर्तें दिखें, गड़बड़ी नहीं', g.is_visible('#sc_b') and not g.errs, g.errs)
    b.close()
print('सब पास' if not bad else f'{bad} फ़ेल'); sys.exit(bool(bad))
