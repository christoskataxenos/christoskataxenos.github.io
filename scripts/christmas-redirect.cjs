const fs=require('node:fs')
if(process.platform==='linux'&&!fs.existsSync('out/Christmas-travel')){
 fs.mkdirSync('out/Christmas-travel')
 fs.writeFileSync('out/Christmas-travel/index.html',"<!doctype html><meta charset=\"utf-8\"><meta http-equiv=\"refresh\" content=\"0;url=/christmas-travel/\"><a href=\"/christmas-travel/\">Συνέχεια</a>")
 fs.writeFileSync('out/Christmas-travel/sw.js',"self.oninstall=()=>self.skipWaiting();self.onactivate=e=>e.waitUntil((async()=>{for(const key of await caches.keys())if(key.startsWith('austria-christmas-'))await caches.delete(key);await self.registration.unregister();for(const t of await self.clients.matchAll({includeUncontrolled:true}))if(t.url.startsWith(self.registration.scope))await t.navigate('/christmas-travel/')})())")
}

require('esbuild').buildSync({stdin:{contents:"import {createClient} from '@supabase/supabase-js';window.supabase={createClient}",resolveDir:process.cwd()},platform:'browser',bundle:true,minify:true,outfile:'out/christmas-travel/auth-lib.js'})
