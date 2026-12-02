import {cp,mkdir,readFile,writeFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
await mkdir('dist',{recursive:true});await cp('public','dist',{recursive:true});
async function walk(dir){const out=[];for(const e of await readdir(dir,{withFileTypes:true})){if(e.isDirectory())out.push(...await walk(dir+'/'+e.name));else out.push(dir+'/'+e.name)}return out}
const files=(await walk('public')).filter(p=>!p.endsWith('/sw.js')).map(p=>p.slice(7));
const hash=createHash('sha256');for(const f of files)hash.update(await readFile('public/'+f));
const version=hash.digest('hex').slice(0,16);
await writeFile('dist/sw.js',`const CACHE='morse-${version}';
const FILES=${JSON.stringify(files.map(f=>'./'+f))};
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('morse-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||new URL(e.request.url).origin!==self.location.origin)return;
 e.respondWith(caches.open(CACHE).then(async c=>{
  const hit=await c.match(e.request);if(hit)return hit;
  if(e.request.mode==='navigate')return (await c.match('./index.html'))||fetch(e.request);
  return fetch(e.request);
 }));
});`);
await writeFile('dist/.nojekyll','');
console.log('Built '+files.length+' local assets. Cache '+version);

