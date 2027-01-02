/* KHUMTONE WORK service worker
   หน้าเว็บ (index.html): network-first (ได้ตัวล่าสุดเสมอ) · ถ้าเน็ตไม่ตอบใน 3.5 วิ หรือออฟไลน์ → ใช้ตัวที่เก็บไว้
   รูป/ไอคอน/ฟอนต์ Google: เก็บไว้ใช้ซ้ำ (cache-first) · ข้อมูล (script.google.com ฯลฯ) ไม่แตะ */
var CACHE='khum-v2',RT='khum-rt-v1';
var SHELL=['./','./index.html','./manifest.json','./img/app/icon-180.png','./img/app/icon-192.png'];
self.addEventListener('install',function(e){e.waitUntil(caches.open(CACHE).then(function(c){return c.addAll(SHELL);}).catch(function(){}).then(function(){return self.skipWaiting();}));});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return k!==CACHE&&k!==RT;}).map(function(k){return caches.delete(k);}));}).then(function(){return self.clients.claim();}));});
function notify(){self.clients.matchAll({type:'window'}).then(function(cs){cs.forEach(function(c){c.postMessage('sw-updated');});});}
self.addEventListener('fetch',function(e){
  var r=e.request;if(r.method!=='GET')return;
  var u=new URL(r.url);
  if(r.mode==='navigate'&&u.origin===location.origin&&/\/(index\.html)?$/.test(u.pathname)){
    // 8 ธ.ค.: network-first · 2 ม.ค. 2027: ถ้ามีตัวเก็บไว้ รอเน็ตแค่ 1.5 วิ (เดิม 3.5) แล้วเปิดตัวเก็บไว้ก่อน
    // ถ้าเน็ตตอบทีหลังและไฟล์เปลี่ยน (ETag/Last-Modified ต่าง) → เก็บตัวใหม่ + ส่ง 'sw-updated' ให้หน้าเว็บขึ้นปุ่ม "มีเวอร์ชันใหม่ · แตะเพื่อโหลด"
    var served='';
    var work=caches.open(CACHE).then(function(c){return c.match('./index.html').then(function(old){
      var tag=function(x){return x?(x.headers.get('etag')||x.headers.get('last-modified')||''):'';};
      var net=fetch(r.url.split('#')[0],{cache:'no-cache'}).then(function(res){
        if(res&&res.ok){var ch=old&&tag(res)&&tag(res)!==tag(old);c.put('./index.html',res.clone());if(ch&&served==='cache')setTimeout(notify,2500);}
        return res;});
      if(!old)return {res:net,net:net};
      var slow=new Promise(function(ok){setTimeout(ok,1500);}).then(function(){if(!served)served='cache';return old;});
      return {res:Promise.race([net.then(function(x){if(!served)served='net';return x;},function(){served='cache';return old;}),slow]),net:net};
    });});
    e.respondWith(work.then(function(w){return w.res;}));
    e.waitUntil(work.then(function(w){return w.net.catch(function(){}).then(function(){return new Promise(function(ok){setTimeout(ok,3000);});});}));
    return;
  }
  var same=u.origin===location.origin&&/\.(png|jpg|jpeg|svg|webp|json)$/.test(u.pathname)&&!/manifest\.json$/.test(u.pathname);
  var font=/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if(same||font){
    e.respondWith(caches.open(RT).then(function(c){return c.match(r).then(function(hit){
      var net=fetch(r).then(function(res){if(res&&(res.ok||res.type==='opaque'))c.put(r,res.clone());return res;});
      if(hit){if(font&&/googleapis/.test(u.hostname))e.waitUntil(net.catch(function(){}));return hit;}
      return net;});}));
  }
});
