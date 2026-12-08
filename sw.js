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
    // 8 ธ.ค.: เปลี่ยนเป็น network-first — โหลดตัวล่าสุดเสมอ (รอได้ 3.5 วิ) · เน็ตช้า/ไม่มีเน็ต → ใช้ตัวที่เก็บไว้
    e.respondWith(caches.open(CACHE).then(function(c){
      var net=fetch(r.url.split('#')[0],{cache:'no-cache'}).then(function(res){if(res&&res.ok)c.put('./index.html',res.clone());return res;});
      var slow=new Promise(function(ok){setTimeout(ok,3500);}).then(function(){return c.match('./index.html');});
      return Promise.race([net.catch(function(){return c.match('./index.html');}),slow.then(function(x){return x||net;})]).then(function(x){return x||net;});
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
