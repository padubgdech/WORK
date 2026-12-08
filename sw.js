/* KHUMTONE WORK service worker — เปิดเร็วบนมือถือ
   หน้าเว็บ (index.html): ใช้ตัวที่เก็บไว้ทันที แล้วโหลดตัวใหม่เบื้องหลัง → ถ้ามีเวอร์ชันใหม่ แจ้งหน้าเว็บ ('sw-updated')
   รูป/ไอคอน/ฟอนต์ Google: เก็บไว้ใช้ซ้ำ (cache-first) · ข้อมูล (script.google.com ฯลฯ) ไม่แตะ */
var CACHE='khum-v1',RT='khum-rt-v1';
var SHELL=['./','./index.html','./manifest.json','./img/app/icon-180.png','./img/app/icon-192.png'];
self.addEventListener('install',function(e){e.waitUntil(caches.open(CACHE).then(function(c){return c.addAll(SHELL);}).catch(function(){}).then(function(){return self.skipWaiting();}));});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return k!==CACHE&&k!==RT;}).map(function(k){return caches.delete(k);}));}).then(function(){return self.clients.claim();}));});
function notify(){self.clients.matchAll({type:'window'}).then(function(cs){cs.forEach(function(c){c.postMessage('sw-updated');});});}
self.addEventListener('fetch',function(e){
  var r=e.request;if(r.method!=='GET')return;
  var u=new URL(r.url);
  if(r.mode==='navigate'||(u.origin===location.origin&&/\/(index\.html)?$/.test(u.pathname))){
    e.respondWith(caches.open(CACHE).then(function(c){
      return c.match('./index.html').then(function(old){
        var net=fetch(r.url.split('#')[0],{cache:'no-cache'}).then(function(res){
          if(res&&res.ok){var cp=res.clone();cp.text().then(function(nt){
            (old?old.clone().text():Promise.resolve(null)).then(function(ot){c.put('./index.html',new Response(nt,{headers:{'Content-Type':'text/html; charset=utf-8'}}));if(ot!==null&&ot!==nt)notify();});});}
          return res;});
        if(old){e.waitUntil(net.catch(function(){}));return old;}
        return net;
      });
    }));return;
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
