"""कंपनी-स्तर का साझा टेस्टर (हर वेब ऐप पर एक जैसे हमले)।
चलाएँ:  npm i --no-save axe-core && python3 tests/company_qa.py          (इसी ऐप पर)
        python3 tests/company_qa.py <ऐप> <folder> [पुराना folder]        (पुराने वर्ज़न से update भी जाँचें)
जाँचता है: शर्तें पहले, चुपचाप network call, सुगमता, छूने की जगह, 320-1280px, खराब/भरी/बंद storage, script डालना,
अनियमित tap, साल/29 फ़रवरी/दूसरा देश, 6 गुना धीमा फ़ोन, CSP, offline, update।  © 2026 Kshiteesh Singh"""
import sys,os,json,random,threading,functools,http.server,time
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__)); APP,ROOT=(sys.argv[1],os.path.abspath(sys.argv[2])) if len(sys.argv)>2 else ('procv',os.path.join(HERE,'..','.')); ROOT=os.path.abspath(ROOT); OLD=os.path.abspath(sys.argv[3]) if len(sys.argv)>3 else None
_ax=os.environ.get('AXE') or os.path.join(HERE,'..','node_modules/axe-core/axe.min.js'); AXE=open(_ax).read() if os.path.exists(_ax) else ''; PAGES={'sarathi-personal':['/index.html','/assistant/index.html','/backup/index.html','/command/index.html','/directory/index.html','/itr/index.html','/onboarding/index.html','/toolkit/index.html'],'sarathi-engineers':['/index.html','/assistant/index.html','/privacy.html']}.get(APP,['/index.html'])
cur=[ROOT]; down=[False]
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(s,p):
        s.directory=cur[0]; return super().translate_path(p)
    def log_message(s,*a): pass
    def end_headers(s): s.send_header('Cache-Control','no-store'); super().end_headers()
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H); threading.Thread(target=srv.serve_forever,daemon=True).start(); B=f'http://127.0.0.1:{srv.server_port}'
R=[]; 
def rec(t,ok,x=''): R.append({'test':t,'ok':bool(ok),'info':str(x)[:600]}); print(('PASS ' if ok else 'FAIL ')+t+('' if ok and not x else '  '+str(x)[:420]),flush=True)
XSS='"><img src=x onerror=window.__x=1><svg onload=window.__x=1>'
def consent(pg,name='Test User'):
    try:
        if APP=='naam-jap':
            if pg.is_visible('#terms'): pg.click('#tmChk'); pg.click('#tmYes'); pg.wait_for_timeout(300)
            if pg.is_visible('#modal'): pg.fill('#inName',name); pg.click('#btnSave'); pg.wait_for_timeout(400)
        elif APP=='triveni':
            if pg.is_visible('#cOk'):
                for i in ['c1','c2','c3']: pg.check('#'+i)
                pg.click('#cOk'); pg.fill('#fDate','1992-03-14'); pg.fill('#fTime','05:45'); pg.fill('#fPlace','lucknow'); pg.wait_for_timeout(300); pg.click('.place-item'); pg.click('#fGo'); pg.wait_for_timeout(2500)
        elif pg.query_selector('#sc_b'):
            pg.eval_on_selector('#sc_b','e=>{e.scrollTop=e.scrollHeight}'); pg.wait_for_timeout(200); pg.fill('#sc_n',name); pg.check('#sc_c'); pg.click('#sc_ok'); pg.wait_for_timeout(700)
    except Exception as e: return str(e)[:200]
def dlg(d):
    try: d.accept(XSS) if d.type=='prompt' else d.dismiss()
    except Exception: pass
def shut(c):   # चल रही calls छोड़कर बंद करे, वरना browser अटक सकता है
    try: c.unroute_all(behavior='ignoreErrors')
    except Exception: pass
    c.close()
def page(b,w=390,h=844,**k):
    c=b.new_context(viewport={'width':w,'height':h},bypass_csp=k.pop('csp',False),service_workers=k.pop('sw','block'),**k); pg=c.new_page(); pg.set_default_timeout(6000); pg.E=[]; pg.X=[]
    c.add_init_script('window.alert=()=>{};window.confirm=()=>false;window.print=()=>{};window.open=()=>null;window.prompt=()=>'+json.dumps(XSS)+';addEventListener("beforeunload",e=>e.stopImmediatePropagation(),true)')
    pg.on('pageerror',lambda e:pg.E.append(str(e)[:220])); pg.on('dialog',lambda d:dlg(d))
    c.route('**/*',lambda r:(r.continue_() if r.request.url.startswith((B,'data:','blob:')) else (pg.X.append(r.request.method+' '+r.request.url[:110]),r.abort())))
    return c,pg
def go(pg,p='/index.html',w=1200): pg.goto(B+p,wait_until='load',timeout=30000); pg.wait_for_timeout(w)
AX="""async()=>{const r=await axe.run(document,{resultTypes:['violations'],runOnly:['wcag2a','wcag2aa','wcag21a','wcag21aa']});return r.violations.map(v=>[v.impact,v.id,v.nodes.length,v.nodes.slice(0,3).map(n=>n.target.join(' ').slice(0,70)+' '+(n.any[0]?.message||'').slice(0,110))])}"""
TAP="""()=>{const o=[];for(const e of document.querySelectorAll('button,a[href],input:not([type=hidden]),select,[role=button],[onclick]')){const r=e.getBoundingClientRect(),s=getComputedStyle(e);if(!r.width||!r.height||s.visibility=='hidden'||s.pointerEvents=='none'||r.bottom<0||s.display=='inline')continue;if(Math.min(r.width,r.height)<40&&!(e.type=='checkbox'||e.type=='radio'))o.push((e.id||e.className||e.tagName).toString().slice(0,28)+' '+Math.round(r.width)+'x'+Math.round(r.height))}return[o.length,[...new Set(o)].slice(0,8)]}"""
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-sandbox'])
    for P in PAGES:
        T='' if len(PAGES)==1 else P.replace('/index.html','')+' '
        c,pg=page(b); go(pg,P); rec(T+'पहली बार खुलना, कोई JS गड़बड़ी नहीं',not pg.E,pg.E[:3]); rec(T+'सहमति से पहले बाहर कोई call नहीं',not pg.X,pg.X[:5])
        if P=='/index.html': rec(T+'शर्तें सबसे पहले',bool(pg.query_selector('#sc_b') or (pg.query_selector('#terms') and pg.is_visible('#terms')) or (pg.query_selector('#cOk') and pg.is_visible('#cOk')) or 'शर्त' in pg.inner_text('body')[:120]) )
        e=consent(pg); 
        if e: rec(T+'सहमति पूरी हो',0,e)
        n=len(pg.X); 
        rec(T+'सहमति के बाद भी चुपचाप बाहर call नहीं',n==0,pg.X[:5]); shut(c)
        c,pg=page(b,csp=True); go(pg,P); consent(pg); AXE and pg.evaluate(AXE); v=pg.evaluate(AX) if AXE else []; bad=[x for x in v if x[0] in('critical','serious')]; rec(T+'सुगमता (axe WCAG AA)',not bad,bad) if AXE else print('SKIP सुगमता: axe-core नहीं मिला'); t=pg.evaluate(TAP); rec(T+'छूने की जगह 40px+',t[0]==0,t); shut(c)
        ov=[]
        for w,h in((320,568),(360,640),(412,915),(844,390),(1280,800)):
            c,pg=page(b,w,h); go(pg,P,500); a=pg.evaluate('document.documentElement.scrollWidth'); consent(pg); z=pg.evaluate('document.documentElement.scrollWidth'); (a>w+1 or z>w+1) and ov.append((w,a,z)); shut(c)
        rec(T+'320 से 1280 तक चौड़ाई में न फटे',not ov,ov)
        # खराब storage
        c,pg=page(b); go(pg,P); consent(pg); ks=pg.evaluate('Object.keys(localStorage)'); er=[]
        for bad in ('{{{','null','[]','"x"','{"a":null}'):
            pg.evaluate('b=>{for(const k of Object.keys(localStorage))localStorage.setItem(k,b)}',bad); pg.E.clear()
            try: pg.reload(wait_until='load'); pg.wait_for_timeout(700)
            except Exception as x: er.append((bad,str(x)[:80])); continue
            tx=pg.evaluate('document.body.innerText.trim().length'); (pg.E or tx<20) and er.append((bad,pg.E[:2],'text',tx))
        rec(T+f'खराब सहेजा data ({len(ks)} keys) पर भी खुले',not er,er); shut(c)
        # storage बंद
        c,pg=page(b); pg.add_init_script("Storage.prototype.setItem=function(){throw new DOMException('full','QuotaExceededError')}"); go(pg,P); consent(pg); rec(T+'storage भरी हो तब भी चले',not pg.E,pg.E[:3]); shut(c)
        c,pg=page(b); pg.add_init_script("for(const k of ['localStorage','indexedDB'])Object.defineProperty(window,k,{configurable:true,get(){throw new DOMException('denied','SecurityError')}})"); go(pg,P); rec(T+'storage बंद हो तब भी चले',not pg.E,pg.E[:3]); shut(c)
        # XSS
        c,pg=page(b); go(pg,P); consent(pg,XSS); hit=set()
        def fill():
            for i in pg.query_selector_all('input:not([type]),input[type=text],input[type=search],input[type=url],textarea,[contenteditable=true]'):
                try:
                    if i.is_visible(): i.fill(XSS); i.press('Enter',timeout=500)
                except Exception: pass
        fill(); btns=pg.evaluate('document.querySelectorAll("button,[role=button],[onclick],nav a").length')
        for k in range(min(btns,60)):
            try:
                L=pg.query_selector_all('button,[role=button],[onclick],nav a')
                if k<len(L) and L[k].is_visible(): L[k].click(timeout=500); pg.wait_for_timeout(40); fill() if k%4==0 else 0
                if pg.evaluate('window.__x'): hit.add(pg.evaluate('k=>{const e=document.querySelectorAll("button,[role=button],[onclick],nav a")[k];return e?(e.id||e.innerText||"").slice(0,30):""}',k)); break
            except Exception: pass
        try: 
            if not hit: go(pg,P,900); pg.evaluate('window.__x') and hit.add('दोबारा खोलने पर')
        except Exception: pass
        rec(T+'खाने में script लिखने पर न चले (XSS)',not hit,hit); shut(c)
        # बंदर टेस्ट
        rnd=random.Random(7); er=set(); steps=0
        for seed in range(3):
            c,pg=page(b); go(pg,P); consent(pg); pg.add_init_script('window.print=()=>{}'); pg.evaluate('window.print=()=>{}'); t0=time.time()
            for k in range(160):
                if time.time()-t0>70: break
                steps+=1
                try:
                    a=rnd.random()
                    if a<.72:
                        x=pg.evaluate_handle('''r=>{const L=[...document.querySelectorAll('button,[role=button],[onclick],a[href^="#"],summary,select,input')].filter(e=>{const b=e.getBoundingClientRect();return b.width&&b.height});return L[Math.floor(r*L.length)]||null}''',rnd.random()).as_element()
                        if x: x.click(timeout=350,no_wait_after=True)
                    elif a<.84: pg.mouse.click(rnd.randint(5,380),rnd.randint(5,830))
                    elif a<.92: pg.keyboard.press(rnd.choice(['Escape','Enter','Tab','Backspace','ArrowDown']))
                    else: pg.keyboard.type(rnd.choice(['क्षितिज','😀'*20,'-1','9'*40,'<b>']))
                    if not pg.url.startswith(B): go(pg,P,300)
                except Exception: pass
            er|=set(pg.E); 
            try: tx=pg.evaluate('document.body.innerText.trim().length'); tx<15 and er.add('पन्ना खाली हो गया')
            except Exception as x: er.add('अटका '+str(x)[:60])
            shut(c)
        rec(T+'अनियमित tap/टाइप (monkey)',not er,list(er)[:6]); print(f'     ({steps} कदम)')
        # अजीब समय
        er=[]
        for tz,t in(('Asia/Kolkata','2028-02-29T00:00:05'),('Pacific/Kiritimati','2026-12-31T23:59:58'),('America/St_Johns','2027-03-14T02:30:00'),('Asia/Kathmandu','2027-01-01T00:00:00')):
            c,pg=page(b,timezone_id=tz); pg.clock.install(time=time.mktime(time.strptime(t,'%Y-%m-%dT%H:%M:%S'))); 
            try:
                pg.goto(B+P,wait_until='load'); pg.clock.run_for(2500); consent(pg) if APP not in('triveni','naam-jap') else 0; pg.clock.run_for(3000); x=pg.inner_text('body'); (pg.E or 'NaN' in x or 'Invalid Date' in x or 'undefined' in x) and er.append((tz,t,pg.E[:2],[w for w in('NaN','Invalid Date','undefined') if w in x]))
            except Exception as x: er.append((tz,str(x)[:90]))
            shut(c)
        rec(T+'29 फ़रवरी, साल बदलना, अलग देश की घड़ी',not er,er)
        # धीमा फ़ोन
        c,pg=page(b); cd=c.new_cdp_session(pg); cd.send('Emulation.setCPUThrottlingRate',{'rate':6}); t0=time.time(); pg.goto(B+P,wait_until='load',timeout=60000); dt=time.time()-t0; m=pg.evaluate('performance.getEntriesByType("navigation")[0].domContentLoadedEventEnd'); rec(T+'6 गुना धीमे फ़ोन पर 3 सेकंड में खुले',m<3000,f'{m/1000:.1f}s'); shut(c)
    html=open(ROOT+PAGES[0],encoding='utf8').read(); rec('CSP सुरक्षा-नियम','Content-Security-Policy' in html)
    for P in PAGES[1:]: 'Content-Security-Policy' in open(ROOT+P,encoding='utf8').read() or rec('CSP '+P,0)
    if 'sw.js' in html or os.path.exists(ROOT+'/sw.js'):
        c=b.new_context(viewport={'width':390,'height':844}); pg=c.new_page(); E=[]; pg.on('pageerror',lambda e:E.append(str(e)[:150])); pg.goto(B+PAGES[0]); pg.wait_for_timeout(1500); consent(pg); pg.wait_for_timeout(2500); s=pg.evaluate('navigator.serviceWorker.getRegistration().then(r=>!!(r&&r.active))'); c.set_offline(True)
        try: pg.reload(wait_until='load',timeout=9000); pg.wait_for_timeout(800); ok=pg.evaluate('document.body.innerText.trim().length')>20 and not E
        except Exception as x: ok=False; E.append(str(x)[:100])
        rec('हवाई जहाज़ मोड में दोबारा खुले',ok,E[:2] or f'sw={s}'); shut(c)
    if OLD:
        c,pg=page(b); cur[0]=OLD
        try:
            go(pg); consent(pg,'पुराना यूज़र'); k0=pg.evaluate('JSON.stringify(localStorage)'); 
            if APP=='naam-jap':
                for _ in range(7): pg.click('#orb')
                pg.wait_for_timeout(600)
            k0=pg.evaluate('JSON.parse(JSON.stringify(localStorage))'); cur[0]=ROOT; pg.E.clear(); go(pg,w=1500); consent(pg); pg.wait_for_timeout(500); k1=pg.evaluate('JSON.parse(JSON.stringify(localStorage))'); lost=[k for k in k0 if k not in k1]
            rec('पुराने वर्ज़न से update: गड़बड़ी नहीं, data बचे',not pg.E and not lost,(pg.E[:3],'गायब',lost,'keys',len(k0),len(k1)))
        except Exception as x: rec('पुराने वर्ज़न से update',0,str(x)[:200])
        cur[0]=ROOT; shut(c)
    b.close()
f=sum(not r['ok'] for r in R); print(f'== {APP}: {len(R)-f} पास, {f} फ़ेल'); sys.exit(1 if f else 0)
