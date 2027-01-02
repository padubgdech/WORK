"""KHUMTONE WORK — smoke test ก่อนขึ้นเว็บ (รันทุกครั้งก่อน push และใน GitHub Actions)
python3 tests/smoke.py            → ทดสอบทุกแท็บที่ 390px (มือถือ) และ 1440px (เว็บ)
ตรวจ: JS error · syntax ของ <script> · ล้นจอแนวนอน · ปุ่ม/แท็บล่าง/เมนูเพิ่มเติม · ปัดการ์ดงาน · ป้ายออฟไลน์
ใช้ GAS จำลอง (ไม่แตะข้อมูลจริง) · ภาพหน้าจออยู่ที่ tests/out/  · exit code 1 = มีปัญหา"""
import json,urllib.parse,datetime,random,sys,os,re,subprocess,pathlib
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parent.parent;OUT=ROOT/'tests'/'out';OUT.mkdir(exist_ok=True)
URL=(ROOT/'index.html').as_uri()
T=(datetime.datetime.now(datetime.timezone.utc)+datetime.timedelta(hours=7)).date();D=lambda n:str(T-datetime.timedelta(days=n))
random.seed(3)
def day(n):
    dp,rem,lt=random.randint(40,100),random.randint(60,130),random.randint(150,260)
    return {"steps":random.randint(3000,12000),"km":3.2,"kcal":2300,"akcal":500,"floors":8,"sed":560,"am":{"l":150,"m":20,"v":10},"azm":{"t":40},"hr":random.randint(62,67),
     "hrv":round(random.uniform(28,38),1),"spo2":{"a":95.6},"br":13.4,"temp":{"dv":0.3},"sleep":round((dp+rem+lt)/60,1),"sl":{"m":dp+rem+lt,"aw":20,"dp":dp,"rem":rem,"lt":lt,"fa":5,"st":"23:10","en":"07:40"}}
FB={"src":"fitbit","ts":3000,"at":"2026-12-04T13:00:00Z","last":D(1),"days":{D(n):day(n) for n in range(1,41)},"err":[]}
MAIN={"mainData":True,"tasks":[{"id":"a1","name":"TEST TASK","priority":"High","actionDate":D(0),"endDate":D(-5),"note":""}],
      "overdue":[{"id":"a2","name":"OVERDUE TASK","priority":"Medium","actionDate":D(6),"endDate":D(1),"note":"<p>note</p>"}],
      "events":[{"title":"นัดทดสอบ","start":"09:00","end":"10:00"}],"pinned":[],"subtasks":{"a2":[{"id":"s1","name":"sub","done":False}]}}
def gas(route):
    q=urllib.parse.parse_qs(urllib.parse.urlparse(route.request.url).query);a=q.get('action',[''])[0];cb=q.get('callback',['cb'])[0];d={"ok":True}
    if a=='getMainData':d=MAIN
    if a=='getCompletedTasks':
        import datetime as _dt
        T=_dt.date.today();ds=lambda n:(T-_dt.timedelta(days=n)).isoformat()
        d={"tasks":[{"id":"h%d"%i,"name":["ทำใบขน GCL","ถ่ายรูป STILL FOREST","ตอบแชท PETZATO","จ่ายภาษี"][i%4],"priority":["High","Medium","Low","High"][i%4],"completedDate":ds(i%9),"actionDate":ds(i%9+(1 if i%3 else -1)),"endDate":"","note":""} for i in range(14)]}
    if a=='lifeSum':
        b=json.loads(route.request.post_data or '{}');cid=(b.get('ctx',{}).get('chapters') or [{}])[0].get('id','')
        route.fulfill(status=200,content_type='application/json',body=json.dumps({"ok":True,"summary":"สรุปทดสอบ","ops":[{"op":"add_bullet","chapter_id":cid,"text":"ฝึกงานทดสอบ (2019)"},{"op":"add_event","y":2021,"m":3,"t":"ย้ายบ้านทดสอบ"},{"op":"add_award","t":"รางวัลทดสอบ","y":"2020","ic":"medal"},{"op":"new_chapter","t":"New Chapter","a":"26–27","dt":"2026","bl":["x"],"ic":"rocket"}]}));return
    if a=='askRudy':d={"reply":"ทดสอบ"}
    if a=='ntfCount':d={"ok":True,"unread":2}
    if a=='ntfQuota':d={"ok":True,"quota":{"type":"limited","limit":300,"used":42,"reply":{"m":"2026-12","reply":10,"fail":1}}}
    if a=='ntfGet':d={"ok":True,"unread":2,"settings":{"ev":{"on":True,"lead":30,"travel":True},"task":{"on":True,"time":"16:00"},"rem":{"on":True},"trip":{"on":True,"checkin":True,"pack":True},"alarm":{"on":True},"wo":{"on":True,"time":"18:00","sync":True},"quiet":{"on":True,"from":"22:00","to":"07:00"}},
      "log":[{"id":"l1","k":"ev","t":"นัดทดสอบ 13:30 (อีก 30 นาที)","s":"ที่ทำงาน","ts":1797060000000,"read":False},{"id":"l2","k":"task","t":"งานครบกำหนดวันนี้ยังไม่เสร็จ 2 งาน","s":"A, B","ts":1797000000000,"read":True}],
      "today":[{"k":"ev","hm":"09:00","t":"ประชุมทดสอบ","s":"นัด 09:30","past":True},{"k":"rem","hm":"15:00","t":"โทรหาทดสอบ","s":"ครั้งเดียว","id":"r1","past":False},{"k":"task","hm":"16:00","t":"เช็กงานครบกำหนดวันนี้","s":"","past":False},{"k":"alarm","hm":"21:00","t":"ปลุก 21:00 · ทดสอบ","s":"รอส่งเข้า iPhone","id":"a1","past":False}],
      "tomorrow":[],"rems":[],"alarms":[{"id":"a1","d":D(-1),"hm":"05:30","label":"ไฟลท์ทดสอบ","rep":"","on":True,"sent":False},{"id":"a2","d":"","hm":"07:00","label":"ทุกเช้า","rep":"weekdays","on":False,"sent":True}],"hasKey":False}
    if a=='rudyAgent':d={"agent":1,"ok":True,"reply":"เรียบร้อยค่ะ AGENTOK","acts":[{"ok":True,"label":"เพิ่มงาน: ทดสอบ (พรุ่งนี้)"},{"ok":False,"label":"ย้ายงาน X"}],"model":"gemini-4-hydrogen","wrote":True}
    if a=='getNoteHtml':
        ids=q.get('ids',[''])[0].split(',');d={"ok":True,"noteHtml":True,"notes":{"health__fitbit":{"html":json.dumps(FB),"ts":3000}} if 'health__fitbit' in ids else {}}
        if 'workout__sess' in ids and SESS.get('v'):d["notes"]["workout__sess"]={"html":SESS['v'],"ts":json.loads(SESS['v'])['ts']}
    route.fulfill(status=200,content_type='application/javascript',body=cb+'('+json.dumps(d)+')')
SESS={}
fails=[]
def bad(m):fails.append(m);print('  ✗',m)
# 1) syntax
src=(ROOT/'index.html').read_text()
for i,s in enumerate(re.findall(r'<script>([\s\S]*?)</script>',src)):
    f=OUT/('_s%d.js'%i);f.write_text(s);r=subprocess.run(['node','--check',str(f)],capture_output=True,text=True)
    if r.returncode:bad('syntax error in <script> #%d: %s'%(i,r.stderr.strip()[:300]))
if (ROOT/'sw.js').exists():
    r=subprocess.run(['node','--check',str(ROOT/'sw.js')],capture_output=True,text=True)
    if r.returncode:bad('sw.js syntax: '+r.stderr[:200])
TABS=['main','cal','trip','tasks','note','workout','training','summary']
OVER=r"""()=>{var W=innerWidth,o=[];(document.querySelector('.page.show')||document.body).querySelectorAll('*').forEach(function(e){var r=e.getBoundingClientRect();if(!r.width||r.right<=W+2)return;var p=e.parentElement;while(p){var ox=getComputedStyle(p).overflowX;if(ox!=='visible')return;p=p.parentElement;}o.push((typeof e.className==='string'?e.className:e.tagName).slice(0,40));});return {sw:document.documentElement.scrollWidth,o:o.slice(0,5)};}"""
with sync_playwright() as p:
    b=p.chromium.launch()
    for W,H in ((390,844),(430,932),(1440,900)):
        print('== %dpx'%W)
        c=b.new_context(viewport={"width":W,"height":H},has_touch=W<760,is_mobile=W<760);pg=c.new_page();errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)[:200]))
        pg.route('**/script.google.com/**',gas);pg.route('**/static.line-scdn.net/**',lambda r:r.abort());pg.route('**/unpkg.com/**',lambda r:r.abort())
        pg.add_init_script("localStorage.setItem('khum_sess_v1',JSON.stringify({key:'x'.repeat(64),exp:Date.now()+9e8}));if(localStorage.getItem('khum_tlx')===null)localStorage.setItem('khum_tlx','0');if(localStorage.getItem('wo_hg')===null)localStorage.setItem('wo_hg','all')")
        pg.goto(URL);pg.wait_for_timeout(2500)
        if 'TEST TASK' not in pg.inner_text('body'):bad('%d: main tasks not rendered'%W)
        if W<760:
            # ติ๊ก to-do ใน note ปักหมุดด้วยนิ้ว (มือถือ) ขณะช่องชื่อ note ยังโฟกัสอยู่ — iOS แตะปุ่มไม่ย้ายโฟกัส
            pg.evaluate("""(()=>{var ns=notesLoad();ns.push({id:'qtd1',title:'TD',main:true,todo:true,body:'',html:'',updatedAt:new Date().toISOString()});notesSave(ns);var n=notesLoad().find(x=>x.id==='qtd1');pinTdSave(n,[{id:'i1',t:'งาน A',done:false}]);var all=notesLoad().map(x=>x.id==='qtd1'?n:x);notesSave(all);renderPinned();})()""")
            pg.wait_for_timeout(200)
            pg.evaluate("(()=>{var t=document.querySelector('#main-pinned [data-nid=\"qtd1\"]')?null:null;var ttl=[...document.querySelectorAll('#main-pinned .pin-qn-ttl')].pop();if(ttl)ttl.focus();})()")
            ck=pg.query_selector('#main-pinned .pin-td-row[data-nid=qtd1] .pin-td-ck')
            if not ck:bad('%d: pinned todo not rendered'%W)
            else:
                ck.tap();pg.wait_for_timeout(300)
                # iOS: แตะปุ่มแล้วโฟกัสยังค้างที่ช่องชื่อ → จำลองด้วยคลิกที่ไม่ย้ายโฟกัส
                pg.evaluate("(()=>{var ttl=[...document.querySelectorAll('#main-pinned .pin-qn-ttl')].pop();if(ttl)ttl.focus();document.querySelector('#main-pinned .pin-td-row[data-nid=qtd1] .pin-td-ck').dispatchEvent(new MouseEvent('click',{bubbles:true}));})()");pg.wait_for_timeout(300)
                r=pg.evaluate("(()=>{var n=notesLoad().find(x=>x.id==='qtd1');var d=pinTdItems(n)[0].done;var b=document.querySelector('#main-pinned .pin-td-row[data-nid=\"qtd1\"] .pin-td-ck');return {d:d,ui:b&&b.getAttribute('aria-pressed')};})()")
                if not((not r['d']) and r['ui']=='false'):bad('%d: tap pinned todo failed %s'%(W,r))
            pg.evaluate("(()=>{notesSave(notesLoad().filter(x=>x.id!=='qtd1'));renderPinned();})()")
        pg.wait_for_timeout(2500)  # calPrefetch runs ~2.5 s after main data
        pg.evaluate("goTab('cal',document.querySelector('.tab[data-tab=cal]'))");pg.wait_for_timeout(150)
        if pg.evaluate("!!document.querySelector('#cv-body .ld')"):bad('%d: calendar not prefetched (shows loading)'%W)
        if not pg.evaluate("!!localStorage.getItem('cal_ev_v1')"):bad('%d: calendar events not cached'%W)
        for t in TABS:
            pg.evaluate("t=>{var b=document.querySelector('.tab[data-tab='+t+']');goTab(t,b);scrollTo(0,0)}",t);pg.wait_for_timeout(1200)
            r=pg.evaluate(OVER)
            if r['sw']>W+1 or r['o']:bad('%d %s: horizontal overflow %s'%(W,t,r))
            if not pg.evaluate("!!document.querySelector('#page-'+arguments[0]+'.show')".replace('arguments[0]',repr(t))):bad('%d %s: page not shown'%(W,t))
            if t=='workout' and pg.evaluate("!!document.querySelector('.woi-ovr svg')"):
                dx=pg.evaluate("(()=>{var r=document.querySelector('.woi-ovr svg').getBoundingClientRect(),n=document.querySelector('.woi-ovr>div').getBoundingClientRect();return Math.abs((r.left+r.width/2)-(n.left+n.width/2))})()")
                if dx>3:bad('%d: readiness number not centred in ring (%dpx off)'%(W,dx))
            if t=='workout':
                # ผลตรวจตา: ใช้ข้อมูลสมมติ (ห้ามใส่ข้อมูลจริงในไฟล์ทดสอบ)
                r=pg.evaluate("""(()=>{window.nxPutKey0=window.nxPutKey;window.nxPutKey=function(){};
                  woEyeMerge({d:'2026-01-01',y:'TEST',place:'TEST',plan:'TEST PLAN',v:{ucva_r:'20/40',ucva_l:'20/20',sph_r:'-1.00 D',iop_r:14,pachy_r:550,ect:'ปกติ',pupil_r:6},summary:['a'],advice:[['target','o2','x','y']]});woEyeView('a');
                  var c=document.querySelector('.woey'),n=c?c.querySelectorAll('.wock-r').length:0,fl=c?c.querySelectorAll('.wock-fl .wock-r').length:0;woEyeView('b');var tl=document.querySelectorAll('.woey .wo-wm').length;woEyeView('a');
                  document.querySelector('.woey .wock-r[data-k=iop_r]').click();var md=document.querySelectorAll('#overlay.open .wcki-s').length;var hl=!!document.querySelector('#overlay.open .wcki-top');closeModal();document.querySelector('.woey .wock-fl .wock-r[data-k=ucva_r]').click();var hl2=!!document.querySelector('#overlay.open .wcki-s.hl');closeModal();
                  return n>=6&&fl===2&&tl>=5&&md>=3&&hl&&hl2?'ok':'rows='+n+' flag='+fl+' tiles='+tl+' modal='+md+' hl2='+hl2;})()""")
                if r!='ok':bad('%d: eye exam card: %s'%(W,r))
                if W in(390,1440):
                    pg.query_selector('.woey').screenshot(path=str(OUT/('%d_eye.png'%W)))
                    pg.evaluate("document.querySelector('.woey .wock-fl .wock-r[data-k=ucva_r]').click()");pg.wait_for_timeout(400);pg.screenshot(path=str(OUT/('%d_eye_info.png'%W)));pg.evaluate('closeModal()')
                pg.evaluate("(()=>{localStorage.removeItem('wo_eye_v1');window.nxPutKey=window.nxPutKey0;renderWorkout();})()")
            if t=='training' and not pg.evaluate("!!document.querySelector('.wr-hero')&&!!document.querySelector('.wb-today')&&document.querySelectorAll('.wp-day').length===7&&document.querySelectorAll('.wr-exc img').length>=31"):bad('%d: Workout coach / 7-day plan missing'%W)
            if t=='training':
                r=pg.evaluate("(()=>{var o=woLoad(),p=o.progs.filter(x=>x.name==='หลัง + อก')[0];if(!p)return 'no program';var P=wpLoad();if(!P.tpl||!P.tpl[3])return 'no template';wrSess(p.id);var n=document.querySelectorAll('.wf-stp').length;_wrS.ex[0].sets[0].w=40;_wrS.ex[0].sets[0].r=10;_wrS.ex[0].sets[0].dn=1;wrSessSave();var L=woLoad().lifts.length;wrExView(o.ex[0].id);var g=!!document.querySelector('.wrx-care');closeModal();return n>0&&L===1&&g?'ok':'n='+n+' L='+L+' guide='+g;})()")
                if r!='ok':bad('%d: weekly template / weight log / exercise guide: %s'%(W,r))
                r=pg.evaluate("(async()=>{var o=woLoad(),x=o.ex.filter(e=>e.name==='Push-up')[0];if(!x)return 'no push-up';wrSess(null,x.id);var p=document.querySelectorAll('.wf-pair .wst-an img').length;wrExView(x.id,1);var im=[...document.querySelectorAll('.wst-an img')];await Promise.all(im.map(i=>i.decode().catch(()=>0)));var okc=im.filter(i=>i.naturalWidth>0).length;closeModal();var miss=WO_STEPS.trim().split(' ').length;return p===2&&im.length===2&&okc===2&&miss>=34?'ok':'pair='+p+' imgs='+im.length+' loaded='+okc+' n='+miss;})()")
                if r!='ok':bad('%d: start/end model images: %s'%(W,r))
                r=pg.evaluate("(()=>{var el=document.getElementById('wmm');if(!el)return 'no muscle map';var g=el.querySelectorAll('.wmm-m[data-m=lats]');if(g.length<1)return 'lats paths='+g.length;wmmPick('lats');var on=el.querySelectorAll('.wmm-m.on').length,n=el.querySelectorAll('.wmm-ex').length,t=el.querySelector('.wmm-hd b').textContent;return on===1&&n>=3&&/ปีก/.test(t)?'ok':'on='+on+' ex='+n+' t='+t;})()")
                if r!='ok':bad('%d: muscle map: %s'%(W,r))
                r=pg.evaluate("""(()=>{goTab('main',document.querySelector('.tab[data-tab=main]'));var b=document.querySelector('.act-drop');if(!b)return 'no drop button';var id=b.getAttribute('data-dropid'),sent=null,o=window.apiS;window.apiS=function(p){sent=p;};b.click();window.apiS=o;
                  var still=[].concat(todayTasks,overdueTasks).some(function(x){return x.id===id;}),nd=noDateTasks.some(function(x){return x.id===id&&!x.actionDate;});goTab('training',document.querySelector('.tab[data-tab=training]'));
                  return sent&&sent.action==='dropTaskDate'&&sent.id===id&&!still&&nd?'ok':'sent='+JSON.stringify(sent)+' still='+still+' nd='+nd;})()""")
                if r!='ok':bad('%d: task drop: %s'%(W,r))
                r=pg.evaluate("""(async()=>{rcClear();var i=document.getElementById('rc-input');if(!i){rcOpen();i=document.getElementById('rc-input');}if(!i)return 'no rc-input';
                  var rf=0,o=window.rcAgentRefresh;window.rcAgentRefresh=function(){rf++;};i.value='เพิ่มงานทดสอบพรุ่งนี้';rcSend();
                  for(var k=0;k<40&&!document.querySelector('.rc-act');k++)await new Promise(r=>setTimeout(r,100));window.rcAgentRefresh=o;
                  var a=document.querySelectorAll('.rc-act').length,b=document.querySelectorAll('.rc-act.bad').length,t=(document.getElementById('rc-log')||{}).textContent||'';
                  var ok=a==2&&b==1&&t.indexOf('AGENTOK')>=0&&t.indexOf('Hydrogen')>=0&&rf==1;rcClear();return ok?'ok':'acts='+a+' bad='+b+' rf='+rf+' txt='+t.slice(-120);})()""")
                if r!='ok':bad('%d: rudy agent chat: %s'%(W,r))
                r=pg.evaluate("""(async()=>{var b=document.querySelector('.ntf-bell');if(!b||!b.offsetWidth)return 'no bell';var bd=document.getElementById('ntf-badge');if(bd.hidden||bd.textContent!=='2')return 'badge='+bd.textContent+' hidden='+bd.hidden;
                  b.click();for(var k=0;k<30&&!document.querySelector('.ntf-li');k++)await new Promise(r=>setTimeout(r,100));
                  var li=document.querySelectorAll('.ntf-li').length,un=document.querySelectorAll('.ntf-li.un').length;ntfView('today');var tl=document.querySelectorAll('.ntf-tl').length,nx=document.querySelectorAll('.ntf-tl.nx').length,ps=document.querySelectorAll('.ntf-tl.past').length;
                  ntfView('alarm');var al=document.querySelectorAll('.ntf-al').length,off=document.querySelectorAll('.ntf-al.off').length;ntfView('set');await new Promise(r=>setTimeout(r,400));var cards=document.querySelectorAll('.ntf-card').length,chips=document.querySelectorAll('.ntf-chips button').length,qt=(document.getElementById('ntf-quota')||{}).textContent||'';
                  var pn=document.querySelector('.ntf-pn').getBoundingClientRect(),over=pn.right>innerWidth+1||pn.left<-1;ntfClose();
                  return li==2&&un==1&&tl==4&&nx==1&&ps==1&&al==2&&off==1&&cards==8&&chips>=14&&qt.indexOf('42')>=0&&!over?'ok':JSON.stringify({li,un,tl,nx,ps,al,off,cards,chips,over,qt});})()""")
                if r!='ok':bad('%d: notifications: %s'%(W,r))
                r=pg.evaluate("""(async()=>{goTab('training',document.querySelector('.tab[data-tab=training]'));await new Promise(r=>setTimeout(r,700));
                  var sl=document.querySelector('.wb-slim'),r1=document.querySelector('#wo .wb-r1'),td=document.querySelector('.wb-today');if(!td)return 'no today';
                  var mob=innerWidth<761;if(mob&&(!sl||!sl.offsetHeight||r1.offsetHeight))return 'slim/r1 '+(sl&&sl.offsetHeight)+'/'+(r1&&r1.offsetHeight);
                  if(!mob&&sl.offsetHeight)return 'slim on desktop';
                  if(mob&&td.getBoundingClientRect().top>sl.getBoundingClientRect().bottom+40)return 'today not right under slim';
                  var o=woLoad(),nm=td.querySelector('.wb-h b').textContent,P=o.progs.filter(function(p){return p.name===nm;})[0];if(!P)return 'no prog '+nm;
                  var rev=P.items.map(function(it){return it.ex;}).reverse();o.ordLog=[{pg:P.id,d:'2026-01-01',ids:rev},{pg:P.id,d:'2026-01-02',ids:rev}];localStorage.setItem(WO_KEY,JSON.stringify(o));localStorage.removeItem('wo_ord_mode');renderWorkout();await new Promise(r=>setTimeout(r,300));
                  var first=document.querySelector('.wb-today .wb-ex b').textContent,lastEx=wrExObj(o,rev[0]).name,tag=!!document.querySelector('.wb-today .wb-tag:not(.off)'),f=!!document.querySelector('.wb-no.f');
                  wrOrdToggle();await new Promise(r=>setTimeout(r,300));var first2=document.querySelector('.wb-today .wb-ex b').textContent,prog0=wrExObj(o,P.items[0].ex).name;
                  if(mob){wrHeroTg();var vis=document.querySelector('#wo .wb-r1').offsetHeight>0;wrHeroTg();if(!vis)return 'hero toggle';}
                  localStorage.removeItem('wo_ord_mode');o.ordLog=[];localStorage.setItem(WO_KEY,JSON.stringify(o));goTab('main',document.querySelector('.tab[data-tab=main]'));
                  return first===lastEx&&tag&&f&&first2===prog0?'ok':JSON.stringify({first,lastEx,tag,f,first2,prog0});})()""")
                if r!='ok':bad('%d: workout bodyweight-first/order: %s'%(W,r))
                r=pg.evaluate("""(async()=>{var a=psAge('2000-01-15','2026-12-12');if(!a||a.y!==26||a.m!==10||a.d!==27||a.toNext!==34)return 'age '+JSON.stringify(a);
                  localStorage.removeItem('ps_v1');goTab('personal',document.querySelector('.tab[data-tab=personal]'));await new Promise(r=>setTimeout(r,300));if(!document.querySelector('#page-personal .ps-empty'))return 'no empty';
                  psMerge({birth:'2000-01-15',quote:'ทดสอบ',chapters:[{t:'บท A',a:'18–20',dt:'2018',bl:['x','y'],ic:'cap',col:'#3d7be0'},{t:'บท B',a:'20–22',cur:true,mind:'m'}],paths:[{n:'ที่ 1',from:'2018-01',to:'2020-01'},{n:'ที่ 2',from:'2020-01',to:''}],awards:[{e:'🏆',t:'รางวัลทดสอบ',y:'2020'}]});
                  psRender();await new Promise(r=>setTimeout(r,200));var ch=document.querySelectorAll('.ps-ch').length,cur=document.querySelectorAll('.ps-ch.cur').length,du=document.querySelectorAll('.ps-du').length,on=document.querySelectorAll('.ps-du.on').length,aw=document.querySelectorAll('.ps-aw').length,dt=(document.querySelector('.ps-du b')||{}).textContent;
                  var n=document.querySelector('.ps-age .n').textContent;if(innerWidth<761){psView('dur');if(document.querySelector('.ps-main').offsetHeight||!document.querySelector('.ps-dub').offsetHeight)return 'mobile dur view';psView('tl');}
                  var over=document.documentElement.scrollWidth>innerWidth+1;document.querySelector('.ps-card').click();await new Promise(r=>setTimeout(r,200));var dlg=!!document.getElementById('ps-t');closeModal();localStorage.removeItem('ps_v1');goTab('main',document.querySelector('.tab[data-tab=main]'));
                  return ch==2&&cur==1&&du==2&&on==1&&aw==1&&dt==='2 ปี'&&n.indexOf('26')===0&&dlg&&!over?'ok':JSON.stringify({ch,cur,du,on,aw,dt,n,dlg,over});})()""")
                if r!='ok':bad('%d: personal tab: %s'%(W,r))
                r=pg.evaluate("""(async()=>{localStorage.removeItem('ps_v1');goTab('personal',document.querySelector('.tab[data-tab=personal]'));
                  psMerge({birth:'2000-01-15',chapters:[{t:'บท A',a:'18–20',dt:'2018–2020',bl:['ฝึกงาน (เม.ย. 2019)','ไม่มีปี'],col:'#3d7be0'},{t:'บท B',a:'22–24',dt:'ก.ค. 2022 – ต.ค. 2023'},{t:'บท C',dt:'พ.ย. 2025',cur:true}],paths:[{n:'งาน 1',from:'2022-07',to:'2023-10'}],awards:[{t:'TOEIC 725',y:'2567'}],events:[{t:'ย้ายบ้าน',y:2021,m:3}]});
                  psTm('yr');await new Promise(r=>setTimeout(r,200));var Y={};document.querySelectorAll('.ps-yr:not(.gap)').forEach(function(e){Y[e.querySelector('.ag').firstChild.textContent]=e.textContent;});
                  var g=document.querySelectorAll('.ps-yr.gap').length,cur=document.querySelector('.ps-yr.cur .ag'),over=document.documentElement.scrollWidth>innerWidth+1;
                  var ok=Y['2000']&&Y['2000'].indexOf('เกิด')>=0&&Y['2019']&&Y['2019'].indexOf('ฝึกงาน')>=0&&Y['2019'].indexOf('บท A')>=0&&Y['2021'].indexOf('ย้ายบ้าน')>=0&&Y['2021'].indexOf('เม.ย.')>=0
                    &&Y['2022'].indexOf('เริ่ม งาน 1')>=0&&Y['2022'].indexOf('อายุ 21–22')>=0&&Y['2023'].indexOf('จบ งาน 1')>=0&&Y['2024'].indexOf('TOEIC')>=0&&Y['2026']&&Y['2026'].indexOf('บท C')>=0&&cur&&cur.textContent.indexOf(TODAY_STR.slice(0,4))===0&&g>=1&&JSON.stringify(Y).indexOf('ไม่มีปี')<0;
                  document.querySelector('.ps-yr .add').click();await new Promise(r=>setTimeout(r,200));document.querySelector('#overlay.open .ps-pick button').click();await new Promise(r=>setTimeout(r,100));document.getElementById('ps-et').value='ซื้อรถ';document.getElementById('ps-em').value='5';psEvSave(document.querySelector('.ps-btns .p').dataset.id);await new Promise(r=>setTimeout(r,200));
                  var added=psLoad().events.length===2&&document.querySelector('.ps-yrs').textContent.indexOf('ซื้อรถ')>=0;psTm('age');var back=document.querySelectorAll('.ps-ch').length===3;
                  localStorage.removeItem('ps_v1');localStorage.removeItem('ps_tm');goTab('main',document.querySelector('.tab[data-tab=main]'));
                  return ok&&added&&back&&!over?'ok':JSON.stringify({ok:!!ok,added,back,over,g,keys:Object.keys(Y)});})()""")
                if r!='ok':bad('%d: personal year view: %s'%(W,r))
                r=pg.evaluate("""(async()=>{var w=ms=>new Promise(r=>setTimeout(r,ms));localStorage.removeItem('ps_v1');localStorage.setItem('ps_tm','yr');_psTm='yr';goTab('personal',document.querySelector('.tab[data-tab=personal]'));
                  psMerge({birth:'2000-01-15',chapters:[{t:'บท A',a:'18–20',dt:'2018–2020',bl:['เดิม']}]});await w(200);var ny=+TODAY_STR.slice(0,4)+1;
                  var fut=[].slice.call(document.querySelectorAll('.ps-yr.fut')).filter(function(r){return r.querySelector('.ag').textContent.indexOf(String(ny))===0;})[0];if(!fut)return 'no next-year row';
                  var b=fut.querySelector('.ps-gadd');if(!b)return 'no goal button';b.click();await w(150);if(!document.getElementById('ps-gt'))return 'no goal dialog';document.getElementById('ps-gt').value='เป้าทดสอบ';document.getElementById('ps-gn').value='วัดผลทดสอบ';document.querySelector('#overlay.open .ps-btns .p').click();await w(150);
                  var o=psLoad();if(o.goals.length!==1||o.goals[0].y!==ny||o.goals[0].done)return 'save '+JSON.stringify(o.goals);
                  var row=document.querySelector('.ps-yr.fut li.k-go');if(!row||row.textContent.indexOf('เป้าทดสอบ')<0||document.querySelector('.ps-yr.fut .gh').textContent.indexOf('0/1')<0)return 'render';
                  row.querySelector('.ck').click();await w(150);o=psLoad();var dn=o.goals[0].done===1&&!!document.querySelector('.ps-yr.fut li.k-go.ok')&&document.querySelector('.ps-yr.fut .gh').textContent.indexOf('1/1')>=0;
                  var cy=+TODAY_STR.slice(0,4),curAdd=document.querySelector('.ps-yr.cur .add');curAdd&&curAdd.click();await w(150);var pick=document.querySelectorAll('#overlay.open .ps-pick button').length===2;closeModal();
                  localStorage.removeItem('ps_v1');localStorage.removeItem('ps_tm');_psTm='age';goTab('main',document.querySelector('.tab[data-tab=main]'));
                  return dn&&pick?'ok':JSON.stringify({dn,pick});})()""")
                if r!='ok':bad('%d: personal goals (future years): %s'%(W,r))
                r=pg.evaluate("""(async()=>{var w=ms=>new Promise(r=>setTimeout(r,ms));var T=TODAY_STR,A=addDays,bo=overdueTasks,bt=todayTasks,calls=[],oa=apiS;apiS=function(p){calls.push(p);};
                  try{overdueTasks=[{id:'f1',name:'งานใหญ่ F1',priority:'Medium',actionDate:A(T,-9),endDate:A(T,-5),_subtasks:[{id:'a',name:'ย่อยเสร็จ',done:true},{id:'b',name:'ย่อยถัดไป',done:false},{id:'c',name:'ย่อยล็อก',done:false}]},{id:'f2',name:'งานด่วน F2',priority:'High',actionDate:A(T,-3),endDate:A(T,-1),_subtasks:[]}];
                  todayTasks=[{id:'f3',name:'งาน F3',priority:'Low',actionDate:A(T,1),endDate:A(T,1),_subtasks:[]}];localStorage.removeItem('khum_fplan_v1');goTab('main',document.querySelector('.tab[data-tab=main]'));fcSetView('focus');await w(150);
                  var sl=function(){return [].slice.call(document.querySelectorAll('#main-od .fc-slot:not(.empty)')).map(function(x){return x.dataset.k;}).join(',');};if(sl()!=='f2,f1')return 'auto '+sl();
                  if(!document.querySelector('#main-od .fc-lib [data-k="f3"]')||!document.querySelector('#main-od .fc-lib .fc-ls[data-k="f1:c"]'))return 'library';
                  document.querySelector('#main-od .fc-slot[data-k="f1"] .fc-sx[data-bid="b"]').click();await w(150);if(sl()!=='f2,f1:c')return 'subdel '+sl();
                  document.querySelector('#main-od .fc-lib .fc-ls[data-k="f1:b"] .fc-plus').click();await w(150);if(sl()!=='f2,f1:c+b')return 'merge '+sl();
                  if(document.querySelector('#main-od .fc-slot[data-tid="f1"] .fc-pick').textContent.indexOf('เลือก 2')<0)return 'pick label';
                  document.querySelector('#main-od .fc-slot[data-tid="f1"] .fc-ck2[data-bid="b"]').click();await w(300);var sub=calls.some(function(c){return c.action==='toggleSubtask'&&c.blockId==='b'&&c.done===true;});
                  var si=document.querySelector('#main-od .fc-slot[data-tid="f1"] .fc-sin');si.value='ย่อยใหม่';si.parentNode.querySelector('.fc-sinb').click();await w(150);
                  var add=calls.some(function(c){return c.action==='addSubtask'&&c.id==='f1';})&&/^f2,f1:c\+b\+tmp_/.test(sl())&&document.querySelector('#main-od .fc-slot[data-tid="f1"]').textContent.indexOf('ย่อยใหม่')>=0;if(!add)return 'add '+sl();
                  var ok1=fcFindT('f1');ok1._subtasks=ok1._subtasks.filter(function(x){return x.id.indexOf('tmp_')!==0;}).concat([{id:'n1',name:'ย่อยใหม่',done:false}]);fcFocusKeys();if(fcPlan().focus.items[1]!=='f1:c+b+n1')return 'tmp '+fcPlan().focus.items[1];
                  document.querySelector('#main-od .fc-slot[data-k="f2"] .fc-x').click();await w(150);if(sl()!=='f1:c+b+n1')return 'del '+sl();
                  fcDropAt({preventDefault:function(){},dataTransfer:{getData:function(){return 'f3';}}},0);await w(150);if(sl()!=='f3,f1:c+b+n1')return 'drop '+sl();
                  fcDropTmr({preventDefault:function(){},dataTransfer:{getData:function(){return 'f3';}}});await w(150);var mv=fcPlan().mv;var moved=sl()==='f1:c+b+n1'&&mv['f3']&&mv['f3'].b==='tmr';
                  var inp=document.querySelector('#main-od .fc-pin');inp.value='เอกสารทดสอบ';fcPrepAdd(inp);await w(100);var prep=fcPlan().prep.length===1&&document.querySelector('#main-od .fc-prep').textContent.indexOf('เอกสารทดสอบ')>=0;
                  fcSetView('board');await w(150);var cols=document.querySelectorAll('#main-od .fc-col').length,kc=document.querySelectorAll('#main-od .fc-kc').length,over=document.documentElement.scrollWidth>innerWidth+1;
                  fcSetView('topic');await w(100);var back=!document.querySelector('#main-od .fc')&&!!document.querySelector('#main-od .fc-seg')&&localStorage.getItem('khum_mview')==='topic';
                  return sub&&moved&&prep&&cols===4&&kc===4&&!over&&back?'ok':JSON.stringify({sub,moved,prep,cols,kc,over,back});}
                  finally{apiS=oa;overdueTasks=bo;todayTasks=bt;localStorage.removeItem('khum_fplan_v1');localStorage.removeItem('khum_mview');_mView='topic';renderMain();}})()""")
                if r!='ok':bad('%d: main focus/board view: %s'%(W,r))
                r=pg.evaluate("""(async()=>{var w=ms=>new Promise(r=>setTimeout(r,ms));var T=TODAY_STR,A=addDays,bo=overdueTasks,bt=todayTasks,calls=[],oa=apiS;apiS=function(p){calls.push(p);};
                  try{overdueTasks=[{id:'r1',name:'งานแก้วัน',priority:'Medium',actionDate:A(T,-9),endDate:A(T,-3),note:'',_subtasks:[]}];todayTasks=[];_mView='topic';goTab('main',document.querySelector('.tab[data-tab=main]'));renderMain();await w(150);
                  var b=document.querySelector('#tc-r1 .rdate-b[data-rdw=end]');if(!b)return 'no end button';b.click();await w(120);var inp=document.getElementById('rd-in');if(!inp||inp.value!==A(T,-3))return 'dialog '+(inp&&inp.value);
                  inp.value=A(T,5);document.querySelector('#overlay.open .rd-b .p').click();await w(150);
                  var c=calls.filter(function(x){return x.action==='setTaskDate'&&x.id==='r1';})[0];var ok=c&&c.endDate===A(T,5)&&c.date===A(T,-9)&&!overdueTasks.some(function(x){return x.id==='r1';})&&todayTasks.some(function(x){return x.id==='r1';});
                  document.querySelector('#tc-r1 .rdate-b[data-rdw=end]').click();await w(100);document.getElementById('rd-in').value=A(T,-20);document.querySelector('#overlay.open .rd-b .p').click();await w(100);var guard=document.querySelector('#overlay.open')!==null;closeModal();
                  return ok&&guard?'ok':JSON.stringify({c,guard});}finally{apiS=oa;overdueTasks=bo;todayTasks=bt;closeModal();renderMain();}})()""")
                if r!='ok':bad('%d: change start/end date from range bar: %s'%(W,r))
                r=pg.evaluate("""(async()=>{var w=ms=>new Promise(r=>setTimeout(r,ms));var T=TODAY_STR,A=addDays,bo=overdueTasks,bt=todayTasks,oa=apiS;apiS=function(){};
                  try{overdueTasks=[{id:'g1',name:'งาน G1',priority:'Medium',actionDate:A(T,-9),endDate:A(T,-5),_subtasks:[{id:'x',name:'ย่อย X',done:false},{id:'y',name:'ย่อย Y',done:false}]}];todayTasks=[];localStorage.removeItem('khum_fplan_v1');goTab('main',document.querySelector('.tab[data-tab=main]'));fcSetView('focus');await w(150);
                  var tr=document.querySelector('#main-od .tl-tr');if(!tr)return 'no ribbon';var r=tr.getBoundingClientRect(),x=r.left+r.width*((10*60-TL_H0*60)/((TL_H1-TL_H0)*60))+2;
                  tlDrop({preventDefault:function(){},clientX:x,dataTransfer:{getData:function(){return 'g1:x';}}},tr);await w(150);
                  var L=tlList(T);if(L.length!==1||L[0].k!=='g1:x'||L[0].s!==600||L[0].d!==60)return 'drop '+JSON.stringify(L);
                  var b=document.querySelector('#main-od .tl-b');if(!b||b.textContent.indexOf('ย่อย X')<0)return 'block';
                  var chip=document.querySelector('#main-od .fc-sb[data-k="g1:x"] .fc-tm.on');if(!chip||chip.textContent.indexOf('10:00')<0)return 'chip';
                  document.querySelector('#main-od .fc-sb[data-k="g1:y"] .fc-tm').click();await w(200);var dl=document.getElementById('tl-s');if(!dl)return 'quick dialog';
                  dl.value='15:30';document.getElementById('tl-d').value='90';document.querySelector('#overlay.open .rd-b .p').click();await w(150);
                  var y=tlList(T).filter(function(q){return q.k==='g1:y';})[0];if(!y||y.s!==930||y.d!==90)return 'edit '+JSON.stringify(y);
                  _tlDay='tmr';renderMain();await w(100);var tr2=document.querySelector('#main-od .tl-tr');tlDrop({preventDefault:function(){},clientX:tr2.getBoundingClientRect().left+40,dataTransfer:{getData:function(){return 'g1:x';}}},tr2);await w(120);
                  var moved=tlList(A(T,1)).some(function(q){return q.k==='g1:x';})&&!tlList(T).some(function(q){return q.k==='g1:x';});_tlDay='today';renderMain();await w(100);
                  var yb=tlList(T).filter(function(q){return q.k==='g1:y';})[0];tlDlg(T,yb.id);await w(80);document.querySelector('#overlay.open .rd-b .d').click();await w(100);var del=!tlList(T).length;
                  return moved&&del?'ok':JSON.stringify({moved,del});}
                  finally{apiS=oa;overdueTasks=bo;todayTasks=bt;_tlDay='today';localStorage.removeItem('khum_fplan_v1');localStorage.removeItem('khum_mview');_mView='topic';closeModal();renderMain();}})()""")
                if r!='ok':bad('%d: focus timeline ribbon: %s'%(W,r))
                r=pg.evaluate("""(async()=>{var w=ms=>new Promise(r=>setTimeout(r,ms));var T=TODAY_STR;try{localStorage.removeItem('khum_fplan_v1');goTab('main',document.querySelector('.tab[data-tab=main]'));fcSetView('focus');await w(150);
                  var TR=document.querySelectorAll('#main-od .tl-tr');if(TR.length!==(innerWidth<760?4:2)||TR[0].dataset.h0!=='0'||TR[TR.length-1].dataset.h1!=='24')return 'rows '+TR.length;var R=document.querySelectorAll('#main-od .tl-rt');if(R.length<4)return 'routine '+R.length;
                  if(!document.querySelector('#main-od .tl-rt.cy')||document.querySelectorAll('#main-od .tl-rt .tl-ic svg').length!==R.length)return 'carry/icon';
                  if(document.querySelector('#main-od .tl-rib').scrollWidth>document.querySelector('#main-od .tl-rib').clientWidth+2)return 'h-scroll';
                  tlRtDlg(T,'ex');await w(80);document.getElementById('rt-s').value='06:00';document.getElementById('rt-e').value='07:00';[...document.querySelectorAll('#overlay.open .rd-b button')].pop().click();await w(120);
                  var a=tlRt(T).filter(x=>x.id==='ex')[0],b=tlRt(addDays(T,1)).filter(x=>x.id==='ex')[0];if(a.s!==360||a.d!==60||b.s!==330)return 'day only '+JSON.stringify([a,b]);
                  var sl=tlRt(T).filter(x=>x.id==='sleep')[0];if(sl.s!==1260||sl.d!==480)return 'sleep';tlRtReset(T);if(tlRt(T).filter(x=>x.id==='ex')[0].s!==330)return 'reset';
                  if(tlFree(T,60)<540)return 'free slot inside routine';return 'ok';}
                  finally{localStorage.removeItem('khum_fplan_v1');localStorage.removeItem('khum_mview');_mView='topic';closeModal();renderMain();}})()""")
                if r!='ok':bad('%d: timeline 24h + daily routine: %s'%(W,r))
                r=pg.evaluate("""(async()=>{var w=ms=>new Promise(r=>setTimeout(r,ms));var bt=todayTasks,pf=pqFlush,q0=localStorage.getItem('khum_pending_v1');try{pqFlush=function(){};pqSave([]);
                  todayTasks=[{id:'m1',name:'งาน M1',priority:'Low',actionDate:TODAY_STR,endDate:TODAY_STR,_subtasks:[]}];addSubtask('m1');await w(150);var ta=document.getElementById('subtask-name-input');if(!ta||ta.tagName!=='TEXTAREA')return 'no textarea';
                  ta.value='- ย่อย A\\n\\n• ย่อย B\\n2. ย่อย C';ta.oninput();if(document.getElementById('subtask-add-btn').textContent.indexOf('3')<0)return 'counter';submitAddSubtask('m1');
                  var q=pqLoad().filter(o=>o.p.action==='addSubtask').map(o=>decodeURIComponent(o.p.name));if(q.join('|')!=='ย่อย A|ย่อย B|ย่อย C')return 'queue '+q.join('|');
                  return getTask('m1')._subtasks.length===3?'ok':'optimistic';}
                  finally{pqFlush=pf;pqSave([]);if(q0)localStorage.setItem('khum_pending_v1',q0);todayTasks=bt;closeModal();}})()""")
                if r!='ok':bad('%d: add many subtasks at once: %s'%(W,r))
                r=pg.evaluate("""(async()=>{var w=ms=>new Promise(r=>setTimeout(r,ms));try{goTab('main',document.querySelector('.tab[data-tab=main]'));fcSetView('focus');localStorage.removeItem('khum_tlx');_tlOff=0;renderMain();await w(120);
                  var n=document.querySelectorAll('#main-od .tl-tr').length,mob=innerWidth<760;if(n!==(mob?1:2))return 'default '+n;
                  document.querySelector('#main-od .tl-xb').click();await w(120);n=document.querySelectorAll('#main-od .tl-tr').length;if(n!==(mob?4:1))return 'toggle '+n;
                  if(localStorage.getItem('khum_tlx')!==(mob?'0':'1'))return 'saved';if(!mob){var h0=document.querySelector('#main-od .tl-tr').dataset.h0;var nx=[...document.querySelectorAll('#main-od .tl-nv')].find(b=>!b.disabled);if(!nx)return 'nav';nx.click();await w(120);if(document.querySelector('#main-od .tl-tr').dataset.h0===h0)return 'nav move';}
                  return 'ok';}finally{localStorage.setItem('khum_tlx','0');_tlOff=0;localStorage.removeItem('khum_mview');_mView='topic';renderMain();}})()""")
                if r!='ok':bad('%d: timeline collapse: %s'%(W,r))
                r=pg.evaluate("""(async()=>{var w=ms=>new Promise(r=>setTimeout(r,ms));var g0=localStorage.getItem('wo_hg');try{goTab('workout',document.querySelector('.tab[data-tab=workout]'));await w(500);
                  var L=document.querySelector('.woi-L'),T=document.querySelectorAll('.woi-L .woi-hg button');if(!L||T.length!==4)return 'tabs '+T.length;var mob=innerWidth<760,vis=g=>[...document.querySelectorAll('.woi-g[data-g='+g+']')].some(e=>[...e.children].some(c=>c.offsetParent));
                  T[2].click();await w(100);if(!L.classList.contains('hg-sleep')||localStorage.getItem('wo_hg')!=='sleep')return 'switch';
                  if(mob){if(vis('act')||!vis('sleep'))return 'mobile filter';if(getComputedStyle(document.querySelector('.woi-hg')).display==='none')return 'bar hidden';}
                  else{if(!vis('act')||!vis('body'))return 'desktop shows all';if(getComputedStyle(document.querySelector('.woi-hg')).display!=='none')return 'bar on desktop';}
                  var fl=document.querySelector('link[rel=stylesheet][href*="IBM+Plex+Sans"]');if(!fl||fl.href.indexOf('Mitr')>=0||fl.href.indexOf('300')>=0)return 'start fonts';if(!nxFontsLoad._d)return 'note fonts not loaded after note tab';return 'ok';}
                  finally{if(g0)localStorage.setItem('wo_hg',g0);else localStorage.removeItem('wo_hg');_woHG=g0||'ov';goTab('main',document.querySelector('.tab[data-tab=main]'));}})()""")
                if r!='ok':bad('%d: health insight sub-tabs: %s'%(W,r))
                r=pg.evaluate("""(async()=>{var w=ms=>new Promise(r=>setTimeout(r,ms));var T=TODAY_STR,Y=addDays(T,-1),x0=localStorage.getItem(WO_EXT),o0=localStorage.getItem(WO_KEY),bt=todayTasks;try{localStorage.removeItem('khum_fplan_v1');
                  var x=woExt();x.fitbit=x.fitbit||{};x.fitbit.days=x.fitbit.days||{};x.fitbit.days[T]={sl:{m:400,st:'21:20',en:'05:10'}};x.fitbit.days[Y]={sl:{m:400,st:'21:10',en:'05:00'}};localStorage.setItem(WO_EXT,JSON.stringify(x));
                  var o=woLoad();o.logs.push({id:'rtx',date:T,kind:'prog',min:30});woSave(o);_tlFx.t=0;_tlStk={};
                  var sl=tlRt(Y).filter(r=>r.id==='sleep')[0],ex=tlRt(T).filter(r=>r.id==='ex')[0],rd=tlRt(T).filter(r=>r.id==='read')[0];
                  if(tlRtSt(Y,sl).st!=='done'||tlRtSt(T,ex).st!=='done'||tlRtSt(T,rd).st!=='wait')return 'status '+[tlRtSt(Y,sl).st,tlRtSt(T,ex).st,tlRtSt(T,rd).st];
                  if(tlRtStreak('sleep')<2)return 'streak '+tlRtStreak('sleep');
                  tlRtDlg(T,'read');await w(80);var tk=document.querySelector('#overlay.open .rt-tk');if(!tk)return 'no tick btn';tk.click();await w(100);if(!tlRtTick(T,'read'))return 'tick';
                  goTab('main',document.querySelector('.tab[data-tab=main]'));fcSetView('focus');await w(150);if(!document.querySelector('#main-od .tl-slp'))return 'sleep bar';if(!document.querySelector('#main-od .tl-rst.done'))return 'badge';
                  todayTasks=[{id:'d1',name:'งาน D1',priority:'Low',actionDate:T,endDate:T,done:false},{id:'d2',name:'งาน D2',priority:'Low',actionDate:T,endDate:T,done:true}];
                  var P=fcPlan();P.sched={};P.sched[T]=[{id:'s1',k:'d1',n:'งาน D1',s:600,d:60},{id:'s2',k:'d2',n:'งาน D2',s:700,d:60}];P.focus={d:T,items:['d1','d2']};fcPlanSave(P);
                  var S=dayStats(T);if(S.b.join()!=='1,2'||S.f.join()!=='1,2')return 'stats '+S.b+' '+S.f;
                  dayCloseDlg();await w(100);if(document.querySelectorAll('#dc-left input').length!==1)return 'left';[...document.querySelectorAll('#overlay.open .ws-cta button')].pop().click();await w(100);
                  var P2=fcPlan();if(!P2.days||!P2.days[T]||P2.days[T].mv!==1)return 'saved';if(!tlList(addDays(T,1)).some(b=>b.k==='d1')||tlList(T).some(b=>b.k==='d1'))return 'moved';if((P2.mv||{}).d1.b!=='tmr')return 'focus mv';
                  goTab('summary',document.querySelector('.tab[data-tab=summary]'));await w(300);if(!document.querySelector('#rv .rvp'))return 'review card';return 'ok';}
                  finally{closeModal();todayTasks=bt;localStorage.removeItem('khum_fplan_v1');if(x0)localStorage.setItem(WO_EXT,x0);else localStorage.removeItem(WO_EXT);if(o0)localStorage.setItem(WO_KEY,o0);_tlFx.t=0;goTab('main',document.querySelector('.tab[data-tab=main]'));localStorage.removeItem('khum_mview');_mView='topic';renderMain();}})()""")
                if r!='ok':bad('%d: routine auto-check + close day: %s'%(W,r))
                r=pg.evaluate("""(async()=>{var w=ms=>new Promise(r=>setTimeout(r,ms));var bk=localStorage.getItem(WR_SESS),o0=localStorage.getItem(WO_KEY);try{wlClose();goTab('training',document.querySelector('.tab[data-tab=training]'));await w(250);
                  var o=woLoad(),p=o.progs.filter(x=>x.name==='หลัง + อก')[0]||o.progs[0],it=p.items.filter(i=>(wrExObj(o,i.ex)||{}).type!=='time')[0],e1=it.ex,tr=+it.reps||+wrExObj(o,e1).reps||10;delete o.next;woSave(o);
                  localStorage.setItem(WR_SESS,JSON.stringify({pid:p.id,date:TODAY_STR,cur:0,t0:Date.now()-1800000,ex:[{id:e1,sets:[1,2,3].map(()=>({w:20,r:tr,dn:1}))}]}));renderWorkout();await w(100);wrEndDay();await w(150);
                  var nx=document.querySelector('#ws-nx input');if(!nx||!nx.checked||nx.dataset.w!=='22.5')return 'sug '+(nx&&nx.dataset.w);
                  [...document.querySelectorAll('#overlay.open .ws-cta button')].pop().click();await w(200);var o2=woLoad();if(!o2.next||!o2.next[e1]||o2.next[e1].w!==22.5)return 'saved next';
                  localStorage.removeItem(WR_SESS);_wrS=null;wrSess(p.id);await w(100);var s0=_wrS.ex.filter(e=>e.id===e1)[0];closeModal();return s0&&s0.sets[0].w===22.5&&s0.sets[2].w===22.5?'ok':'prefill '+JSON.stringify(s0&&s0.sets[0]);}
                  finally{closeModal();wlClose();if(bk)localStorage.setItem(WR_SESS,bk);else localStorage.removeItem(WR_SESS);if(o0)localStorage.setItem(WO_KEY,o0);_wrS=null;goTab('main',document.querySelector('.tab[data-tab=main]'));}})()""")
                if r!='ok':bad('%d: workout next-time plan: %s'%(W,r))
                r=pg.evaluate("""(async()=>{var w=ms=>new Promise(r=>setTimeout(r,ms));var n0=localStorage.getItem('rudy_notes'),ts=window.toggleSubtask,calls=[];try{goTab('main',document.querySelector('.tab[data-tab=main]'));localStorage.setItem('khum_mview','topic');_mView='topic';
                  var t=todayTasks[0]||overdueTasks[0];if(!t)return 'no task';t._subtasks=[{id:'b1',name:'ย่อย P1',done:false},{id:'b2',name:'ย่อย P2',done:false}];renderMain();await w(120);
                  var sp=document.querySelector('.st-item[draggable=true] .st-pin[data-bid=b2]');if(!sp)return 'no pin btn';
                  var nid=psNewNote();var dt=new DataTransfer();dt.setData('text/khsub',t.id+'|b1');psDrop({dataTransfer:dt,preventDefault:function(){}},nid,document.body);
                  sp.click();await w(100);var pk=document.querySelectorAll('#overlay.open .ps-pk button');if(pk.length<2)return 'picker '+pk.length;pk[0].click();await w(100);
                  var n=notesLoad().find(x=>x.id===nid);if(!n||!n.subs||n.subs.length!==2)return 'subs '+JSON.stringify(n&&n.subs);
                  renderPinned();await w(80);if(document.querySelectorAll('#main-pinned .pin-qn[data-qn="'+nid+'"] .psc-r').length!==2)return 'render';
                  var N=notesLoad();N.find(x=>x.id===nid).subs[0].nt='โน้ตย่อย';notesSave(N);if(psNoteOf(t.id,'b1')!=='โน้ตย่อย')return 'note';
                  var P0=localStorage.getItem('khum_fplan_v1');psTime(nid,0);await w(80);var ch=document.querySelector('#overlay.open .ps-chips .tchip[data-m="900"]');if(!ch)return 'time chips';ch.click();[...document.querySelectorAll('#overlay.open .ws-cta button')].pop().click();await w(120);
                  var blk=tlList(TODAY_STR).filter(b=>b.k===t.id+':b1')[0];if(!blk||blk.s!==900)return 'time block '+JSON.stringify(blk);if(!psInFocus(t.id,'b1'))return 'focus link';
                  renderPinned();await w(60);var tb=document.querySelector('#main-pinned .pin-qn[data-qn="'+nid+'"] .psc-tm b');if(!tb||tb.textContent!=='15:00')return 'time shown '+(tb&&tb.textContent);
                  psTime(nid,0);await w(60);[...document.querySelectorAll('#overlay.open .ws-cta button')][0].click();await w(80);if(tlList(TODAY_STR).some(b=>b.k===t.id+':b1'))return 'clear';if(P0)localStorage.setItem('khum_fplan_v1',P0);else localStorage.removeItem('khum_fplan_v1');
                  psHl(nid,0);if(notesLoad().find(x=>x.id===nid).subs[0].hl!=='y')return 'hl';
                  window.toggleSubtask=function(a,b,c){calls.push([a,b,c]);};psToggle(nid,1);if(!calls.length||calls[0][1]!=='b2'||calls[0][2]!=='false')return 'toggle '+JSON.stringify(calls);
                  psDel(nid,0);if(notesLoad().find(x=>x.id===nid).subs.length!==1)return 'del';
                  var nd=notesLoad().length;var dt2=new DataTransfer();dt2.setData('text/khsub',t.id+'|b1');psDrop({dataTransfer:dt2,preventDefault:function(){}},'',document.body);if(notesLoad().length!==nd+1)return 'drop new note';
                  return 'ok';}finally{window.toggleSubtask=ts;closeModal();if(n0)localStorage.setItem('rudy_notes',n0);else localStorage.removeItem('rudy_notes');localStorage.removeItem('khum_mview');renderPinned();}})()""")
                if r!='ok':bad('%d: pinned notes with subtasks: %s'%(W,r))
                r=pg.evaluate("""(async()=>{var w=ms=>new Promise(r=>setTimeout(r,ms));var bk=localStorage.getItem(WP_KEY),bo=localStorage.getItem(WO_KEY);
                  try{goTab('training',document.querySelector('.tab[data-tab=training]'));await w(400);var b=document.querySelector('#page-training .wb-sw');if(!b)return 'no switch button';b.click();await w(150);
                  if(!document.querySelector('#overlay.open .wr-swl'))return 'no dialog';var part=document.querySelector('#overlay.open .wr-swp[data-c=chest]');
                  if(part){part.click();}else{var o0=woLoad(),pc=o0.progs.filter(function(x){return x.name==='อก';})[0];if(!pc)return 'no chest option';wrSwSet(pc.id);}await w(250);
                  var o=woLoad(),pg=o.progs.filter(function(x){return x.name==='อก';})[0],P=wpLoad(),it=(P.d[TODAY_STR]||[]).filter(function(x){return x.k==='prog';});
                  var ok=pg&&it.length===1&&it[0].pid===pg.id&&document.querySelector('#page-training .wb-today b').textContent==='อก'&&pg.items.length>0;
                  wrSwSet('rest');await w(150);var rest=(wpLoad().d[TODAY_STR]||[]).some(function(x){return x.k==='rest';})&&!(wpLoad().d[TODAY_STR]||[]).some(function(x){return x.k==='prog';});
                  return ok&&rest?'ok':JSON.stringify({ok:!!ok,rest,it:it});}
                  finally{if(bk)localStorage.setItem(WP_KEY,bk);else localStorage.removeItem(WP_KEY);if(bo)localStorage.setItem(WO_KEY,bo);closeModal();goTab('main',document.querySelector('.tab[data-tab=main]'));}})()""")
                if r!='ok':bad('%d: workout switch today program: %s'%(W,r))
                r=pg.evaluate("""(async()=>{var w=ms=>new Promise(r=>setTimeout(r,ms));scrollTo(0,300);await w(50);var y0=scrollY;showModal('<div style=\"height:2000px\">ยาว</div>');await w(80);
                  var fx=document.body.style.position==='fixed'&&document.documentElement.classList.contains('modal-lock');closeModal();await w(80);var back=document.body.style.position===''&&Math.abs(scrollY-y0)<2;scrollTo(0,0);
                  return fx&&back?'ok':JSON.stringify({fx,back,y0,y:scrollY});})()""")
                if r!='ok':bad('%d: modal locks background scroll: %s'%(W,r))
                r=pg.evaluate("""(()=>{var bk=_wrS,ok0=wrSessKeep,ok1=wrSessRender;try{wrSessKeep=function(){};wrSessRender=function(){};
                  _wrS={pid:null,cur:0,ex:[{id:'e1',sets:[{w:23,r:15,s:0,dn:0,f:0,ed:1},{w:0,r:12,s:0,dn:0,f:0},{w:0,r:12,s:0,dn:0,f:0,ed:1}]}]};var e=_wrS.ex[0];wrSetDone();
                  return e.sets[1].w===23&&e.sets[1].r===15&&e.sets[2].w===0?'ok':JSON.stringify(e.sets);}finally{_wrS=bk;wrSessKeep=ok0;wrSessRender=ok1;}})()""")
                if r!='ok':bad('%d: next set copies previous weight: %s'%(W,r))
                r=pg.evaluate("""(()=>{var bk=_wrS,a=wrSessKeep,b=wrSessRender;try{wrSessKeep=function(){};wrSessRender=function(){};var t=Date.now();
                  _wrS={pid:null,cur:0,t0:t-600000,date:TODAY_STR,ex:[{id:'e1',t1:t-300000,t0:t-600000,sets:[{w:20,r:10,dn:1,t:t-300000}]},{id:'e2',sets:[{w:10,r:10,dn:0,f:0},{w:10,r:10,dn:0,f:0}]}]};_wrS.cur=1;wrSetDone();var e=_wrS.ex[1];
                  var ok=e.t0===t-300000&&e.t1>=t&&e.sets[0].t>=t&&/เริ่ม \\d\\d:\\d\\d · กำลังเล่น/.test(wrSpan(e.t0,e.t1,true))&&/เสร็จ/.test(wrSpan(e.t0,e.t1,false));return ok?'ok':JSON.stringify({t0:e.t0-t,t1:e.t1-t});}finally{_wrS=bk;wrSessKeep=a;wrSessRender=b;}})()""")
                if r!='ok':bad('%d: exercise start/end times: %s'%(W,r))
                r=pg.evaluate("""(()=>{var bk=localStorage.getItem(WR_SESS);try{var o=woLoad(),ex=o.ex[0];localStorage.setItem(WR_SESS,JSON.stringify({date:TODAY_STR,cur:0,t0:Date.now(),ex:[{id:ex.id,sets:[{w:10,r:10,dn:1},{w:10,r:10,dn:0}]}],rest:{end:Date.now()+75000,tot:90}}));
                  var h=wrLiveHtml(o);return /พักอีก 1:1[45]/.test(h)?'ok':h.slice(0,300);}finally{if(bk)localStorage.setItem(WR_SESS,bk);else localStorage.removeItem(WR_SESS);}})()""")
                if r!='ok':bad('%d: live bar shows rest left: %s'%(W,r))
                r=pg.evaluate("""(async()=>{var w=ms=>new Promise(r=>setTimeout(r,ms));var bk=localStorage.getItem(WR_SESS);try{goTab('training',document.querySelector('.tab[data-tab=training]'));await w(300);var had=!!document.querySelector('#page-training .wr-live');
                  var o=woLoad(),ex=o.ex[0];localStorage.setItem(WR_SESS,JSON.stringify({date:TODAY_STR,cur:0,t0:Date.now(),ex:[{id:ex.id,sets:[{w:10,r:10,dn:1,t:Date.now()},{w:10,r:10,dn:0}]}],rest:{end:Date.now()+60000,tot:90}}));
                  showModal('x');await w(50);closeModal();await w(200);var bar=document.querySelector('#page-training .wr-live');return !had&&bar&&bar.textContent.indexOf('พักอีก')>=0?'ok':JSON.stringify({had,bar:!!bar});}
                  finally{if(bk)localStorage.setItem(WR_SESS,bk);else localStorage.removeItem(WR_SESS);goTab('main',document.querySelector('.tab[data-tab=main]'));}})()""")
                if r!='ok':bad('%d: live bar appears after closing session: %s'%(W,r))
                r=pg.evaluate("""(()=>{var bk=localStorage.getItem(WR_SESS),b2=_wrS;localStorage.removeItem(WR_SESS);_wrS=null;var t=Date.now();var o={lifts:[{ex:'zz',date:TODAY_STR,t0:t-120000,t1:t-60000,sets:[{w:30,r:15}]}]};
                  var a=wrTodaySpan(o,'zz',3);o.lifts[0].sets=[{w:30,r:15},{w:30,r:15},{w:30,r:15}];var b=wrTodaySpan(o,'zz',3);if(bk)localStorage.setItem(WR_SESS,bk);_wrS=b2;
                  return a.indexOf('ทำแล้ว 1/3')>=0&&a.indexOf('เสร็จ')<0&&b.indexOf('เสร็จ')>=0?'ok':a+' | '+b;})()""")
                if r!='ok':bad('%d: finish time only after last set: %s'%(W,r))
                r=pg.evaluate("""(async()=>{var w=ms=>new Promise(r=>setTimeout(r,ms));try{goTab('training',document.querySelector('.tab[data-tab=training]'));await w(300);var B=document.querySelectorAll('#page-training .wr-b1');if(B.length!==6)return 'badges '+B.length;var ok=0;
                  for(var i=0;i<6;i++){document.querySelectorAll('#page-training .wr-b1')[i].click();await w(80);var m=document.querySelector('#overlay.open .wbd');if(m&&m.textContent.length>10)ok++;closeModal();await w(80);}
                  return ok===6?'ok':'opened '+ok;}finally{closeModal();goTab('main',document.querySelector('.tab[data-tab=main]'));}})()""")
                if r!='ok':bad('%d: achievement detail dialogs: %s'%(W,r))
                r=pg.evaluate("""(async()=>{var w=ms=>new Promise(r=>setTimeout(r,ms));try{goTab('training',document.querySelector('.tab[data-tab=training]'));await w(300);
                  var b=document.querySelector('#page-training .wb-today .wb-mb'),n=document.querySelector('#page-training .wb-today .wb-mn');if(!b||!n)return 'no badge/name';b.click();await w(120);
                  var m=document.querySelector('#overlay.open .wmb-l');var ok=m&&m.textContent.indexOf('มัดหลัก')>=0&&document.querySelectorAll('#overlay.open .wmm-svg path').length>0;return ok?'ok':'dialog';}
                  finally{closeModal();goTab('main',document.querySelector('.tab[data-tab=main]'));}})()""")
                if r!='ok':bad('%d: muscle mini badge: %s'%(W,r))
                r=pg.evaluate("""(async()=>{var w=ms=>new Promise(r=>setTimeout(r,ms));var bk=localStorage.getItem(WR_SESS),o0=localStorage.getItem(WO_KEY);try{wlClose();goTab('training',document.querySelector('.tab[data-tab=training]'));await w(300);
                  var o=woLoad(),p=o.progs.filter(x=>x.name==='หลัง + อก')[0]||o.progs[0];var P=o.progs.filter(x=>x===p)[0];var e1=p.items[0].ex,e2=p.items[1].ex,y=addDays(TODAY_STR,-7);
                  o.lifts=(o.lifts||[]).filter(l=>l.date!==TODAY_STR).concat([{id:'t1',date:y,ex:e1,pg:p.id,sets:[{w:20,r:10},{w:20,r:10}]},{id:'t2',date:y,ex:e2,pg:p.id,sets:[{w:30,r:12}]}]);o.logs.push({id:'tl',date:y,kind:'prog',progId:p.id,name:p.name,min:50});woSave(o);
                  localStorage.setItem(WR_SESS,JSON.stringify({pid:p.id,date:TODAY_STR,cur:0,t0:Date.now()-3600000,ex:[{id:e1,sets:[{w:22.5,r:10,dn:1,t:Date.now()},{w:22.5,r:10,dn:1}]},{id:e2,sets:[{w:30,r:10,dn:1},{w:30,r:10,dn:0}]}]}));
                  renderWorkout();await w(150);var b=document.querySelector('#page-training .wr-end');if(!b)return 'no end button';b.click();await w(150);
                  var m=document.querySelector('#overlay.open .ws-kp'),rs=document.querySelectorAll('#overlay.open .ws-r');if(!m||rs.length!==2)return 'summary '+!!m+' '+rs.length;var t=document.querySelector('#overlay.open .modal').textContent;
                  if(t.indexOf('+2.5 กก.')<0||t.indexOf('-2 ครั้ง')<0||t.indexOf('3/4')<0||t.indexOf('+10 นาที')<0||t.indexOf('PR')<0)return 'text '+t.slice(0,300);
                  [...document.querySelectorAll('#overlay.open .ws-cta button')].pop().click();await w(200);var o2=woLoad();if(o2.lifts.filter(l=>l.date===TODAY_STR).length!==2||localStorage.getItem(WR_SESS)||document.getElementById('wl-ov'))return 'save';
                  renderWorkout();await w(100);var v=[...document.querySelectorAll('#page-training .wr-gh')].find(x=>x.textContent.indexOf('ดูสรุปวันนี้')>=0);if(!v)return 'no view btn';v.click();await w(120);
                  return document.querySelectorAll('#overlay.open .ws-r').length===2?'ok':'saved view';}
                  finally{closeModal();if(bk)localStorage.setItem(WR_SESS,bk);else localStorage.removeItem(WR_SESS);if(o0)localStorage.setItem(WO_KEY,o0);_wrS=null;goTab('main',document.querySelector('.tab[data-tab=main]'));}})()""")
                if r!='ok':bad('%d: end workout summary vs last time: %s'%(W,r))
                r=pg.evaluate("""(async()=>{localStorage.removeItem('ps_v1');goTab('personal',document.querySelector('.tab[data-tab=personal]'));
                  psMerge({birth:'2000-01-15',chapters:[{t:'บท A',a:'18–20',dt:'2018–2020',bl:['เดิม']}]});await new Promise(r=>setTimeout(r,200));
                  if(innerWidth<761){psView('st');if(!document.querySelector('.ps-stb').offsetHeight||document.querySelector('.ps-main').offsetHeight||document.querySelector('.ps-awb').offsetHeight)return 'mobile st view';}
                  var ta=document.getElementById('ps-st');if(!ta)return 'no story box';ta.value='เล่าเรื่องยาวๆ ทดสอบระบบสรุป ตอนปี 2019 ไปฝึกงาน';psStDraft(ta);psStGo();await new Promise(r=>setTimeout(r,900));
                  var ops=document.querySelectorAll('.ps-stp .op').length;if(ops!==4)return 'ops '+ops;document.querySelectorAll('.ps-stp input[type=checkbox]')[2].checked=false;
                  var ed=document.querySelectorAll('.ps-stp .tx')[1];ed.textContent='ย้ายบ้าน (แก้แล้ว)';psStApply();await new Promise(r=>setTimeout(r,200));
                  var o=psLoad(),c=o.chapters[0];var ok=c.bl.length===2&&c.bl[1]==='ฝึกงานทดสอบ (2019)'&&o.events.length===1&&o.events[0].t==='ย้ายบ้าน (แก้แล้ว)'&&o.events[0].m===3&&o.awards.length===0&&o.chapters.length===2&&o.chapters[1].ic==='rocket'&&o.stories.length===1&&o.stories[0].n===3&&!localStorage.getItem('ps_st_draft');
                  var hist=!!document.querySelector('.ps-stl');psView('tl');localStorage.removeItem('ps_v1');goTab('main',document.querySelector('.tab[data-tab=main]'));
                  return ok&&hist?'ok':JSON.stringify({bl:c.bl,ev:o.events,aw:o.awards.length,ch:o.chapters.length,st:o.stories,hist});})()""")
                if r!='ok':bad('%d: personal story → Rudy: %s'%(W,r))
                r=pg.evaluate("""(()=>{var F={},T='2026-06-30';for(var i=1;i<=25;i++)F[addDays(T,-i)]={hrv:i>20?30:50,hr:60,sl:{m:420,dp:80}};var o0=woFb;
                  woFb=function(d){return F[d]||{};};try{F[T]={hrv:60,hr:60,sl:{m:420,dp:80}};var a=woReady0(T);F[T]={hrv:50,hr:62,sl:{m:420,dp:80}};var b=woReady0(T);F[T]={hrv:50,hr:60,sl:{m:180,dp:20}};var c=woReady0(T);F[T]={hr:58};var e=woReady0(T);F[T]={};var n=woReady0(T);}finally{woFb=o0;}
                  return a.score===83&&a.hrv.b===50&&a.hrv.g==='g'&&a.lv===3&&b.score===60&&b.rhr.g==='p'&&b.lv===2&&c.score<63&&c.sleep.g!=='g'&&e.score===66&&e.rhr.g==='g'&&n===null?'ok':JSON.stringify({a:a.score,ab:a.hrv.b,b:b.score,bg:b.rhr.g,c:c.score,cs:c.sleep.g,e:e&&e.score,n});})()""")
                if r!='ok':bad('%d: readiness (Google-style): %s'%(W,r))
                r=pg.evaluate("""(async()=>{var w=ms=>new Promise(r=>setTimeout(r,ms));localStorage.removeItem('sb_hide');goTab('training',document.querySelector('.tab[data-tab=training]'));await w(700);sbBuild();sbPill();scrollTo(0,0);sbScroll();await w(300);
                  var b=document.getElementById('sbar'),p=document.getElementById('sb-pill');var vis=getComputedStyle(b).display!=='none';
                  if(innerWidth<761){goTab('main',document.querySelector('.tab[data-tab=main]'));return !vis&&getComputedStyle(p).display==='none'?'ok':'visible on mobile';}
                  var top=b.classList.contains('show');scrollTo(0,900);await w(250);scrollTo(0,1200);await w(250);var down=b.classList.contains('show');
                  var n=b.querySelectorAll('.sb-s button').length,act=b.querySelectorAll('.sb-s button.on').length;
                  b.querySelector('.sb-hide').click();await w(300);var hid=!b.classList.contains('show')&&p.classList.contains('show')&&localStorage.getItem('sb_hide')==='1';scrollTo(0,700);await w(250);var stay=!b.classList.contains('show');
                  p.click();await w(300);var back=b.classList.contains('show')&&!p.classList.contains('show')&&document.body.classList.contains('sb-on');var r=b.getBoundingClientRect(),inside=r.left>=0&&r.right<=innerWidth;
                  scrollTo(0,0);localStorage.removeItem('sb_hide');goTab('main',document.querySelector('.tab[data-tab=main]'));
                  return top&&down&&n>=3&&act===1&&hid&&stay&&back&&inside?'ok':JSON.stringify({top,down,n,act,hid,stay,back,inside});})()""")
                if r!='ok':bad('%d: bottom bar (always on + hide): %s'%(W,r))
                r=pg.evaluate("""(async()=>{var w=ms=>new Promise(r=>setTimeout(r,ms));var bak=localStorage.getItem(TP_KEY);var s0=TODAY_STR,e0=addDays(TODAY_STR,2); // เริ่มวันนี้ ให้อยู่ในเดือนปัจจุบันเสมอ (วันสิ้นเดือนเคยตกเดือนถัดไป)
                  localStorage.setItem(TP_KEY,JSON.stringify({trips:[{id:'tt1',name:'ทริปทดสอบ',start:s0,end:e0,stops:[{id:'a',name:'เมือง A'}],exp:[],pack:[],book:[{id:'b1',type:'flight',title:'บินทดสอบ',date:s0,time:'08:45'}]}],cur:'tt1',ts:1}));
                  if(typeof _tpPullAt!=='undefined')_tpPullAt=Date.now();goTab('cal',document.querySelector('.tab[data-tab=cal]'));calSetView('month');await w(500);
                  var bars=[].slice.call(document.querySelectorAll('#page-cal .cv-bar')).filter(function(b){return b.textContent.indexOf('ทริปทดสอบ')>=0;});var dot=[].slice.call(document.querySelectorAll('#page-cal .cv-dot')).some(function(b){return b.textContent.indexOf('บินทดสอบ')>=0;});
                  if(!bars.length){localStorage.setItem(TP_KEY,bak||'');goTab('main',document.querySelector('.tab[data-tab=main]'));return 'no trip bar';}
                  bars[0].click();await w(200);var m=document.querySelector('#overlay.open .modal');var ok1=m&&m.textContent.indexOf('เปิดหน้าทริป')>=0&&m.textContent.indexOf('เมือง A')>=0&&m.textContent.indexOf('3 วัน')>=0;closeModal();
                  calSetView('agenda');await w(400);var ag=document.querySelector('#page-cal').textContent.indexOf('ทริปทดสอบ')>=0;calSetView('timeline');await w(400);var tl=document.querySelector('#page-cal').textContent.indexOf('ทริปทดสอบ')>=0;
                  calSetView('month');if(bak)localStorage.setItem(TP_KEY,bak);else localStorage.removeItem(TP_KEY);goTab('main',document.querySelector('.tab[data-tab=main]'));
                  return ok1&&dot&&ag&&tl?'ok':JSON.stringify({ok1,dot,ag,tl});})()""")
                if r!='ok':bad('%d: calendar shows trips: %s'%(W,r))
                r=pg.evaluate("""(async()=>{var w=ms=>new Promise(r=>setTimeout(r,ms));_historyCache=null;localStorage.removeItem('rv_ai_7_'+TODAY_STR);rvSet(7);goTab('history',null);await w(900);
                  var pg=document.getElementById('page-summary');if(!pg.classList.contains('show'))return 'history did not redirect';var c=pg.querySelectorAll('.rv-c').length,big=+(pg.querySelector('.rv-big')||{}).textContent,rows=pg.querySelectorAll('.rv-hr').length,late=pg.querySelectorAll('.rv-tg.late').length,ai=(document.getElementById('rv-ai')||{}).textContent;
                  var tab=!!document.querySelector('.tabs .tab[data-tab=history]');rvSet(30);await w(300);var b30=+pg.querySelector('.rv-big').textContent,bars=pg.querySelectorAll('.rv-bars>div').length;
                  pg.querySelector('.rv-hr').click();await w(200);var md=!!document.querySelector('#overlay.open');closeModal();var over=document.documentElement.scrollWidth>innerWidth+1;rvSet(7);goTab('main',document.querySelector('.tab[data-tab=main]'));
                  return c===9&&big>0&&rows>=4&&late>=1&&ai==='ทดสอบ'&&!tab&&b30===14&&bars===30&&md&&!over?'ok':JSON.stringify({c,big,rows,late,ai,tab,b30,bars,md,over});})()""")
                if r!='ok':bad('%d: review page (ทบทวน): %s'%(W,r))
                r=pg.evaluate("""(async()=>{var w=ms=>new Promise(r=>setTimeout(r,ms));goTab('summary',document.querySelector('.tab[data-tab=summary]'));await w(600);var calls=[];var oa=api;
                  window.api=function(p,cb){calls.push(p.action);return oa(p,cb);};var b=document.getElementById('rv-rf');b.click();var dis=document.getElementById('rv-rf').disabled;b.click();await w(1200);window.api=oa;
                  var m=(document.getElementById('rv-aim')||{}).textContent||'',ai=(document.getElementById('rv-ai')||{}).textContent,en=!document.getElementById('rv-rf').disabled;goTab('main',document.querySelector('.tab[data-tab=main]'));
                  var nt=calls.filter(function(x){return x==='getCompletedTasks';}).length,na=calls.filter(function(x){return x==='askRudy';}).length;
                  return dis&&nt===1&&na===1&&m.indexOf('อัปเดตล่าสุด')>=0&&ai==='ทดสอบ'&&en?'ok':JSON.stringify({dis,calls,m,ai,en});})()""")
                if r!='ok':bad('%d: review refresh ↻: %s'%(W,r))
                r=pg.evaluate("""(async()=>{var w=ms=>new Promise(r=>setTimeout(r,ms));var bak=localStorage.getItem('rudy_notes');var N=JSON.parse(bak||'[]');
                  N.unshift({id:'nqt',title:'ทดสอบ',html:'- บรรทัด 1<br>- บรรทัด 2 ยาว ๆ ยาว ๆ ยาว ๆ ยาว ๆ ยาว ๆ ยาว ๆ ยาว ๆ ยาว ๆ<br>- 3<br>- 4<br>- 5<br>- 6<br>- 7',body:'',main:true,qord:-99,createdAt:'2026-01-01T00:00:00Z',updatedAt:'2026-01-01T00:00:00Z'});localStorage.setItem('rudy_notes',JSON.stringify(N));
                  goTab('main',document.querySelector('.tab[data-tab=main]'));renderPinned();await w(200);var ed=document.getElementById('pqn-nqt');if(!ed)return 'no card';var full=ed.scrollHeight<=ed.clientHeight+2;
                  ed.focus();await w(50);var c=ed.closest('.pin-qn'),sb=document.getElementById('pqb-nqt');var editing=c.classList.contains('editing')&&getComputedStyle(sb).display!=='none';
                  ed.innerHTML+='<br>- ใหม่';pinQnInput(ed);sb.click();await w(100);var n=notesLoad().find(function(x){return x.id==='nqt';});var saved=n.html.indexOf('ใหม่')>=0&&sb.dataset.s==='saved';
                  c.querySelector('.pin-qn-done').click();await w(100);n=notesLoad().find(function(x){return x.id==='nqt';});var done=n.done&&!n.main&&!!c.querySelector('.pin-qn-dov');
                  c.querySelector('.pin-qn-dov button').click();await w(100);n=notesLoad().find(function(x){return x.id==='nqt';});var undo=!n.done&&n.main&&!!document.getElementById('pqn-nqt');
                  document.querySelector('.pin-qn[data-qn=nqt] .pin-qn-done').click();await w(5300);var gone=!document.getElementById('pqn-nqt');
                  localStorage.setItem('rudy_notes',bak||'[]');renderPinned();
                  return full&&editing&&saved&&done&&undo&&gone?'ok':JSON.stringify({full,editing,saved,done,undo,gone});})()""")
                if r!='ok':bad('%d: quick note save/done: %s'%(W,r))
                r=pg.evaluate("""(async()=>{var c=wlCmp(15091);if(c.txt!=='รถเมล์ 1 คัน')return 'cmp '+c.txt;if(wlCmp(5).txt.indexOf('ถังน้ำ')!==0)return 'cmp small';
                  var o=woLoad(),x=o.ex.filter(function(e){return e.type!=='time';})[0],bak=JSON.stringify(o.lifts||[]);o.lifts=(o.lifts||[]).concat([{id:'t1',date:TODAY_STR,ex:x.id,pg:'',sets:[{w:100,r:10},{w:100,r:10}]}]);localStorage.setItem(WO_KEY,JSON.stringify(o));
                  goTab('training',document.querySelector('.tab[data-tab=training]'));await new Promise(r=>setTimeout(r,500));var sum=document.querySelector('.wl-sum');if(!sum)return 'no sum card';var big=sum.querySelector('.big').textContent;
                  wlPer('month');await new Promise(r=>setTimeout(r,200));var bm=document.querySelectorAll('.wl-sum .wl-bars>div').length;wlPer('all');await new Promise(r=>setTimeout(r,200));var ba=document.querySelectorAll('.wl-sum .wl-bars>div').length;wlPer('week');
                  wlDone({kg:15091,min:52,sets:18,reps:214,pr:['Squat'],title:'Test',next:wlNext(15091)});var ov=document.getElementById('wl-ov'),t=ov?ov.textContent:'',w=ov?ov.querySelector('.wl-sh').getBoundingClientRect().width:0;wlClose();
                  o=woLoad();o.lifts=JSON.parse(bak);localStorage.setItem(WO_KEY,JSON.stringify(o));goTab('main',document.querySelector('.tab[data-tab=main]'));
                  return parseInt(big.replace(/,/g,''))>=2000&&bm>=28&&ba===6&&t.indexOf('รถเมล์ 1 คัน')>=0&&t.indexOf('Squat')>=0&&w<=innerWidth?'ok':JSON.stringify({big,bm,ba,t:t.slice(0,80),w});})()""")
                if r!='ok':bad('%d: workout lifted total: %s'%(W,r))
                # เซสชันจาก Rudy (ส่งรูปใน LINE) → แอปเห็นแถบ "กำลังเล่นอยู่" + เซ็ต 📷 · Rudy สั่งจบ → แอปบันทึกให้
                SESS['v']=pg.evaluate("""(()=>{var o=woLoad(),x=o.ex.filter(function(e){return e.type!=='time';})[0];return JSON.stringify({pid:null,one:x.id,date:TODAY_STR,t0:123456,cur:0,rudy:1,ts:4102444800000,ex:[{id:x.id,sets:[{w:50,r:10,dn:1,f:2},{w:50,r:9,dn:1,f:2,rd:1},{w:50,r:9,dn:0,f:0}]}]});})()""")
                r=pg.evaluate("""(async()=>{_nxSync.off=false;goTab('training',document.querySelector('.tab[data-tab=training]'));wrSessPull();await new Promise(r=>setTimeout(r,600));
                  var lv=document.querySelector('.wr-live');if(!lv)return 'no live banner';if(lv.textContent.indexOf('📷')<0)return 'no rudy mark '+lv.textContent;
                  wrSessOpen();await new Promise(r=>setTimeout(r,300));var m=document.querySelector('#overlay.open .wrs-modal');if(!m)return 'no session modal';var ch=m.querySelector('.wf-done');if(!ch||!ch.querySelector('button.rd'))return 'no 📷 chip '+(ch?ch.textContent:m.textContent.slice(0,200));closeModal();return 'ok';})()""")
                if r!='ok':bad('%d: rudy workout session: %s'%(W,r))
                v=json.loads(SESS['v']);v['fin']=1;v['min']=40;v['ts']=4102444900000;SESS['v']=json.dumps(v)
                r=pg.evaluate("""(async()=>{_nxSync.off=false;wrSessPull();await new Promise(r=>setTimeout(r,700));var o=woLoad(),n=(o.lifts||[]).filter(function(l){return l.sid===123456;}).length,ov=!!document.getElementById('wl-ov');wlClose();
                  var live=!!document.querySelector('.wr-live'),ls=localStorage.getItem(WR_SESS);wrSessPull();await new Promise(r=>setTimeout(r,500));var n2=(woLoad().lifts||[]).filter(function(l){return l.sid===123456;}).length;
                  o=woLoad();o.lifts=o.lifts.filter(function(l){return l.sid!==123456;});localStorage.setItem(WO_KEY,JSON.stringify(o));goTab('main',document.querySelector('.tab[data-tab=main]'));
                  return n===1&&n2===1&&ov&&!live&&!ls?'ok':JSON.stringify({n,n2,ov,live,ls:!!ls});})()""")
                SESS.clear()
                if r!='ok':bad('%d: rudy workout finish: %s'%(W,r))
                r=pg.evaluate("""(()=>{var d=tpLoad(),sp=[];for(var k=0;k<7;k++)sp.push({id:'p'+k,name:k==3?'ดูพระอาทิตย์ตก':'ที่ '+k,date:'2027-01-01',time:k==6?'':('1'+k+':00'),lat:7,lng:100});
                  d.trips=[{id:'tt1',name:'T',start:'2027-01-01',end:'2027-01-02',stops:[{id:'s1',name:'A',date:'2027-01-01',days:1,lat:7,lng:100,spots:sp}],exp:[],pack:[],book:[]}];d.cur='tt1';tpStore(d,true);
                  var b=document.querySelector('.tab[data-tab=trip]');goTab('trip',b);var n=document.querySelectorAll('.tp-st .tp-stl-r').length,hl=document.querySelectorAll('.tp-stl-r.hl').length;
                  document.querySelector('.tp-stl-more').click();var n2=document.querySelectorAll('.tp-st .tp-stl-r').length,last=document.querySelectorAll('.tp-stl-r')[6].querySelector('.tp-stl-t').textContent;
                  var d2=tpLoad();d2.trips[0].budget=1000;tpStore(d2,true);renderTrip();document.querySelector('.tp-bud-e').click();var bi=document.querySelector('.tp-bud-in input');bi.value='2500';bi.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter'}));var bud=tpLoad().trips[0].budget;if(bud!==2500)return 'budget='+bud;var ok=n===5&&hl===1&&n2===7&&last==='—';return ok?'ok':'n='+n+' hl='+hl+' n2='+n2+' last='+last;})()""")
                if r!='ok':bad('%d: trip stop timeline: %s'%(W,r))
                if W==1440:
                    r=pg.evaluate("""(()=>{var d=tpLoad(),t=d.trips[0];t.stops[0].desc='โทร 0 7566 1145 ก่อน · สำรอง 07-632-8226 · คุณเอ 087-2680641 · คุณบี 082-2366423';for(var k=7;k<22;k++)t.stops[0].spots.push({id:'q'+k,name:'จุดเพิ่ม '+k,date:'2027-01-01',time:(k<10?'0':'')+k+':30',note:k%3?'โน้ตยาวทดสอบ บรรทัดสอง เพื่อให้ล้นหน้า':''});
                      t.book=[{id:'b1',type:'train',title:'รถตู้ทดสอบ',date:'2027-01-01',time:'08:00',note:'ยังไม่จอง · ~2 ชม.'}];tpStore(d,true);
                      var box=document.createElement('div');box.id='tp-print';box.innerHTML=tpPrintPage(t,'2027-01-01',0,2);document.body.appendChild(box);tpPrFit(box);
                      var n=box.querySelectorAll('.tp-pp').length,todo=box.querySelectorAll('.tp-pr-r.todo').length,ph=box.querySelectorAll('.tp-pr-side b').length;
                      document.body.classList.add('tp-printing');window._prn=n;return n>=2&&todo===1&&ph>=1?'ok':'pages='+n+' todo='+todo+' ph='+ph;})()""")
                    if r!='ok':bad('%d: trip print fit: %s'%(W,r))
                    pg.emulate_media(media='print');pg.wait_for_timeout(400)
                    over=pg.evaluate("[...document.querySelectorAll('#tp-print .tp-pp')].map(p=>{var r=p.getBoundingClientRect(),m=[...p.querySelectorAll('.tp-pr-r,footer,.tp-pr-map,.tp-pr-side')].map(e=>e.getBoundingClientRect().bottom);return Math.max(0,...m)-r.bottom;})")
                    if any(o>-10 for o in over):bad('%d: print page overflow %s'%(W,over))
                    for j,el in enumerate(pg.query_selector_all('#tp-print .tp-pp')[:3]):el.screenshot(path=str(OUT/('trip_print_%d.png'%j)))
                    pg.emulate_media(media='screen');pg.evaluate("(()=>{document.body.classList.remove('tp-printing');document.getElementById('tp-print').remove();})()")
                if W in(390,1440):
                    pg.wait_for_timeout(300);el=pg.query_selector('.tp-st');el.screenshot(path=str(OUT/('%d_trip_stop.png'%W)))
                pg.evaluate("(()=>{localStorage.removeItem('rudy_trips_v1');goTab('training',document.querySelector('.tab[data-tab=training]'));})()")
                if W<760:
                    r=pg.evaluate("(()=>{renderWorkout();var w=document.querySelector('.wp-days'),td=w&&w.querySelector('.wp-day.td');if(!td)return 'ok';var dx=td.getBoundingClientRect().left-w.getBoundingClientRect().left;return (Math.abs(dx)<12||w.scrollLeft>=w.scrollWidth-w.clientWidth-2)?'ok':'today offset '+Math.round(dx);})()")
                    if r!='ok':bad('%d: week plan today first: %s'%(W,r))
                if W in(390,1440):
                    pg.evaluate("document.getElementById('wmm').scrollIntoView()");pg.wait_for_timeout(300);el=pg.query_selector('#wmm');el.screenshot(path=str(OUT/('%d_musclemap.png'%W)))
                    pg.evaluate("wmmPick('')")
                if W==390:
                    pg.evaluate("(()=>{var x=woLoad().ex.filter(e=>e.name==='Lat Pulldown')[0];wrSess(null,x.id);})()");pg.wait_for_timeout(400);pg.screenshot(path=str(OUT/'390_steps_log.png'))
                    pg.evaluate("(()=>{var x=woLoad().ex.filter(e=>e.name==='Lat Pulldown')[0];wrExView(x.id,1);})()");pg.wait_for_timeout(600);pg.screenshot(path=str(OUT/'390_steps_guide.png'));pg.evaluate('closeModal()')
            pg.screenshot(path=str(OUT/('%d_%s.png'%(W,t))),full_page=True)
            print('  ✓',t)
        if W<760:
            pg.evaluate("goTab('main',document.querySelector('.tab[data-tab=main]'))");pg.wait_for_timeout(500)
            vis=pg.evaluate("Array.from(document.querySelectorAll('.tabs .tab,.tabs .tab-more')).filter(b=>getComputedStyle(b).display!='none').length")
            if vis!=5:bad('bottom bar shows %d items (expected 5)'%vis)
            pg.click('.tab-more');pg.wait_for_timeout(300)
            if not pg.evaluate("document.getElementById('tb-sheet').classList.contains('open')"):bad('more sheet did not open')
            pg.evaluate("tabsMore(0)")
            if pg.evaluate("getComputedStyle(document.querySelector('.rc-hdr')).display")=='none':bad('Rudy header button hidden on phone')
            cdp=c.new_cdp_session(pg);bx=pg.evaluate("(()=>{var r=document.querySelector('#page-main .tc').getBoundingClientRect();return [r.left+60,r.top+30]})()")
            cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':bx[0],'y':bx[1]}]})
            for i in range(1,11):cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':bx[0]-20*i,'y':bx[1]+1}]});pg.wait_for_timeout(16)
            pg.wait_for_timeout(100);cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});pg.wait_for_timeout(500)
            if not pg.evaluate("!!document.querySelector('.modal-title')"):bad('swipe left did not open move dialog')
            pg.evaluate("closeModal()")
            c.set_offline(True);pg.evaluate("dispatchEvent(new Event('offline'))");pg.wait_for_timeout(300)
            if 'show' not in (pg.evaluate("(document.getElementById('net-bar')||{}).className")or''):bad('offline bar not shown')
            c.set_offline(False);pg.evaluate("dispatchEvent(new Event('online'))")
            print('  ✓ bottom bar / more / Rudy / swipe / offline')
        for e in errs:bad('%d JS error: %s'%(W,e))
        c.close()
    b.close()
print('\nFAILED (%d)'%len(fails) if fails else '\nALL OK');sys.exit(1 if fails else 0)
