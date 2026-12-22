// Офлайн-кэш: сайт открывается даже без интернета
const V='listok-v2',SHARE='listok-share';
const FILES=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./icon-maskable.png','./apple-touch-icon.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V&&k!==SHARE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});

// Фото из галереи: «Поделиться» -> «Листок». Складываем их в кэш и открываем сайт
async function takeShare(req){
  try{
    const files=(await req.formData()).getAll('photos').filter(f=>f&&f.size),c=await caches.open(SHARE);
    for(const k of await c.keys())await c.delete(k);
    let i=0;
    for(const f of files)await c.put('./shared-'+String(i++).padStart(4,'0'),new Response(f,{headers:{'Content-Type':f.type||'image/jpeg','X-Name':encodeURIComponent(f.name||'фото.jpg')}}));
  }catch(e){}
  return Response.redirect('./?shared=1',303);
}
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url),own=u.origin===location.origin;
  if(r.method==='POST'&&own&&u.pathname.endsWith('/share')){e.respondWith(takeShare(r));return}
  if(r.method!=='GET'||!own)return;
  const page=r.mode==='navigate';
  e.respondWith(fetch(page?r.url:r,{cache:'no-cache'}).then(x=>{
    if(x.ok&&!u.search){const c=x.clone();e.waitUntil(caches.open(V).then(k=>k.put(r.url,c)))}
    return x;
  }).catch(()=>caches.match(r.url,{ignoreSearch:true}).then(x=>x||(page?caches.match('./index.html'):Response.error()))));
});
