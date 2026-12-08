/* 해킹닥터 서비스워커: 화면 틀만 캐시하고 데이터는 항상 최신으로 받습니다. */
var V='hd-shell-v3',SHELL=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','offline.html'];
self.addEventListener('install',function(e){e.waitUntil(caches.open(V).then(function(c){return c.addAll(SHELL)}).then(function(){return self.skipWaiting()}))});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(k){return Promise.all(k.filter(function(x){return x!==V}).map(function(x){return caches.delete(x)}))}).then(function(){return self.clients.claim()}))});
self.addEventListener('fetch',function(e){
  var r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==location.origin)return;           /* 서버·로그인·외부 요청은 건드리지 않음 */
  if(/\.(json|xml)$/.test(u.pathname)){                              /* 사고 데이터: 네트워크 우선, 실패 시 마지막 사본 */
    e.respondWith(fetch(r).then(function(res){var c=res.clone();caches.open(V).then(function(h){h.put(r,c)});return res}).catch(function(){return caches.match(r)}));return}
  if(r.mode==='navigate'){                                           /* 페이지: 네트워크 우선, 오프라인이면 저장본 */
    e.respondWith(fetch(r).then(function(res){var c=res.clone();caches.open(V).then(function(h){h.put(r,c)});return res}).catch(function(){return caches.match(r).then(function(m){return m||caches.match('index.html')||caches.match('offline.html')})}));return}
  e.respondWith(caches.match(r).then(function(m){return m||fetch(r).then(function(res){if(res.ok&&/\.(png|svg|webmanifest)$/.test(u.pathname)){var c=res.clone();caches.open(V).then(function(h){h.put(r,c)})}return res})}));
});

/* ---- 폰 알림(웹 푸시) ---- 거래처·서비스 목록은 이 기기 안에서만 비교한다(서버로 보내지 않음). */
function kvOpen(){return new Promise(function(res,rej){var q=indexedDB.open('hd-push',1);q.onupgradeneeded=function(){q.result.createObjectStore('kv')};q.onsuccess=function(){res(q.result)};q.onerror=function(){rej(q.error)}})}
function kvGet(k){return kvOpen().then(function(d){return new Promise(function(res){var r=d.transaction('kv').objectStore('kv').get(k);r.onsuccess=function(){res(r.result)};r.onerror=function(){res(undefined)}})}).catch(function(){return undefined})}
function pnorm(s){return String(s||'').toLowerCase().replace(/[\s\(\)\[\]·\-_.]/g,'')}
function pshow(t,b,u,tag){return self.registration.showNotification(t,{body:b,tag:tag||'hd-new',renotify:true,icon:'icon-192.png',badge:'icon-192.png',data:{u:u||'#home'}})}
function pquiet(){return self.registration.showNotification('해킹닥터',{tag:'hd-quiet',silent:true}).then(function(){return self.registration.getNotifications({tag:'hd-quiet'})}).then(function(l){l.forEach(function(n){n.close()})})}
self.addEventListener('push',function(e){
  var p={};try{p=e.data?e.data.json():{}}catch(x){}
  e.waitUntil(Promise.all([kvGet('names'),kvGet('mode')]).then(function(r){
    if(p.k==='test')return pshow('해킹닥터 알림 테스트','알림이 잘 도착했어요.','#home','hd-test');
    if(p.k==='upd')return kvGet('gnames').then(function(g){var gn=(g||[]).map(pnorm).filter(function(x){return x.length>=2}),it=(p.items||[]).filter(function(i){var n=pnorm(i.n);return n.length>=2&&gn.some(function(m){return n.indexOf(m)>=0||m.indexOf(n)>=0})});if(!it.length)return pquiet();return pshow('참여한 집단분쟁 새 소식: '+it[0].n+(it.length>1?' 외 '+(it.length-1)+'건':''),it[0].t||'공식 절차에 변동이 있어요.','#home','hd-upd')});
    var names=(r[0]||[]).map(pnorm).filter(function(x){return x.length>=2}),all=(r[1]||'mine')==='all',items=p.items||[];
    var use=all?items:items.filter(function(i){var n=pnorm(i.n);return n.length>=2&&names.some(function(m){return n.indexOf(m)>=0||m.indexOf(n)>=0})});
    if(!use.length)return pquiet();
    var one=use.length===1;
    return pshow(one?'새 해킹 사고: '+use[0].n:'새 해킹 사고 '+use.length+'건',(one?'':use.slice(0,3).map(function(i){return i.n}).join(', ')+' · ')+'눌러서 출처와 해야 할 일을 확인하세요.',one?'#room-'+use[0].id:'#home')
  }))
});
self.addEventListener('notificationclick',function(e){
  e.notification.close();var u=(e.notification.data&&e.notification.data.u)||'#home',full=new URL('./'+u,self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(function(l){
    for(var i=0;i<l.length;i++){if(l[i].url.indexOf(self.registration.scope)===0){return l[i].focus().then(function(c){try{return c.navigate(full)}catch(x){}})}}
    return self.clients.openWindow(full)}))
});
