/* 해킹닥터 서비스워커: 화면 틀만 캐시하고 데이터는 항상 최신으로 받습니다. */
var V='hd-shell-v1',SHELL=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','offline.html'];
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
