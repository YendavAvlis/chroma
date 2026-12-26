import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
function walk(dir){ return readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(join(dir,e.name)):[join(dir,e.name)]) }
const files=walk('dist').filter(f=>!f.endsWith('/sw.js')&&!f.endsWith('/.nojekyll')).sort();
const hash=createHash('sha256'); for(const file of files)hash.update(readFileSync(file)); const version=hash.digest('hex').slice(0,12);
const paths=files.map(f=>'./'+f.slice(5).replaceAll('\\','/'));paths.push('./');
const code=`const SCOPE=self.registration.scope;
const PREFIX='chroma-'+SCOPE+'-';
const CACHE=PREFIX+${JSON.stringify(version)};
const URLS=${JSON.stringify(paths)}.map(path=>new URL(path,SCOPE).href);
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(URLS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||!e.request.url.startsWith(SCOPE))return;
if(e.request.mode==='navigate'){e.respondWith(fetch(e.request).catch(()=>caches.match(new URL('./index.html',SCOPE).href)));return;}
e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)));});`;
writeFileSync('dist/sw.js',code);writeFileSync('dist/.nojekyll','');
console.log('Service worker: '+paths.length+' precached URLs');
