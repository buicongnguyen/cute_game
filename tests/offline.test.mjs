import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, mkdir, readFile, writeFile, rm} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
import ts from 'typescript';
import {VI_ONLINE} from '../src/locales/vi-online.ts';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const origin='https://garden.example';

async function buildFixture(t, files, {base='/',error}={}) {
  const directory=await mkdtemp(path.join(tmpdir(),'cute-game-offline-test-'));
  t.after(async()=>{
    // Only remove this test's newly-created, resolved temporary directory.
    assert.equal(path.dirname(path.resolve(directory)),path.resolve(tmpdir()));
    assert.ok(path.basename(directory).startsWith('cute-game-offline-test-'));
    await rm(directory,{recursive:true,force:true});
  });
  for(const [name,value] of Object.entries(files)) {
    const target=path.join(directory,'dist',name);
    await mkdir(path.dirname(target),{recursive:true});
    await writeFile(target,value);
  }
  const result=spawnSync(process.execPath,[path.join(root,'server/build-offline.mjs')],{cwd:directory,encoding:'utf8',env:{...process.env,VITE_BASE_PATH:base}});
  if(error) {assert.notEqual(result.status,0);assert.match(result.stderr,error);return;}
  assert.equal(result.status,0,result.stderr);
  return readFile(path.join(directory,'dist/sw.js'),'utf8');
}

function cacheStorage() {
  const entries=new Map(),requests=[],stats={live:0,peak:0};
  const key=request=>new URL(typeof request==='string'?request:request.url,origin).href;
  return {
    entries,requests,stats,
    async open(name) {
      if(!entries.has(name)) entries.set(name,new Map());
      const data=entries.get(name);
      return {
        async addAll(urls) { for(const url of urls)await this.add(url); },
        async add(request) { stats.live++;stats.peak=Math.max(stats.peak,stats.live);await new Promise(r=>setTimeout(r,1));stats.live--;const url=typeof request==='string'?request:new URL(request.url).pathname+new URL(request.url).search; requests.push(url); data.set(key(request),new Response(`cached:${url}`)); },
        async match(request,{ignoreSearch=false}={}) {const want=key(request),bare=u=>u.split('?')[0];for(const [k,v]of data)if(k===want||ignoreSearch&&bare(k)===bare(want))return v.clone();},
        async put(request,response) {data.set(key(request),response.clone());},
      };
    },
    async keys() {return [...entries.keys()];},
    async delete(name) {return entries.delete(name);},
    async match(request) {for(const data of entries.values()){const response=data.get(key(request));if(response)return response.clone();}},
  };
}

function worker(source, caches=cacheStorage()) {
  const listeners=new Map(),network=[];
  let responder=async request=>new Response(`network:${typeof request==='string'?request:request.url}`),claimed=0,skipped=0;const messages=[];
  vm.runInNewContext(source,{
    URL,caches,Response,Headers,Request:class{constructor(url,init={}){this.url=new URL(url,origin).href;this.cache=init.cache;}},
    fetch:async request=>{network.push(request);return responder(request);},
    self:{location:{origin},skipWaiting:async()=>{skipped++;},clients:{claim:async()=>{claimed++;},matchAll:async()=>[{postMessage:message=>messages.push(message)}]},addEventListener:(name,handler)=>listeners.set(name,handler)},
  });
  return {
    caches,network,messages,get claimed(){return claimed;},get skipped(){return skipped;},setNetwork(fn){responder=fn;},
    async message(data) {let promise;listeners.get('message')({data,waitUntil:value=>{promise=value;}});assert.ok(promise);await promise;},
    async lifecycle(name) {let promise;listeners.get(name)({waitUntil:value=>{promise=value;}});assert.ok(promise);await promise;},
    request(url,{method='GET',mode='cors',headers}={}) {
      let response;
      listeners.get('fetch')({request:{url:new URL(url,origin).href,method,mode,...(headers?{headers:new Headers(headers)}:{})},respondWith:value=>{assert.equal(response,undefined);response=value;}});
      return response;
    },
  };
}

test('generated cache includes complete nested build output, excludes itself, and is repeatable',async t=>{
  const files={'index.html':'<html>Garden</html>','assets/game.js':'game v1','assets/fonts/nunito.woff2':'font','assets/models/cottage.glb':'model','sw.js':'old worker'};
  const source=await buildFixture(t,files),app=worker(source);
  await app.lifecycle('install');
  assert.deepEqual(app.caches.requests.map(url=>url.replace(/\?v=[a-f0-9]{10}$/,'')).sort(),['/assets/fonts/nunito.woff2','/assets/game.js','/assets/models/cottage.glb','/index.html']);
  assert.ok(app.caches.requests.includes('/assets/models/cottage.glb?v='+createHash('sha256').update('model').digest('hex').slice(0,10)),'models install under their content hash');
  assert.equal(source,await buildFixture(t,files));
});

test('API, sockets, writes, cross-origin and unknown resources are never intercepted or cached',async t=>{
  const app=worker(await buildFixture(t,{'index.html':'v1','assets/game.js':'game'}));
  await app.lifecycle('install');const requests=app.caches.requests.length;
  for(const [url,options]of[
    ['/api/me',{}],['/api/save?revision=2',{}],['/api/accounts',{mode:'navigate'}],['/socket',{}],['/socket?token=test',{}],
    ['/assets/game.js',{method:'POST'}],['/api/save',{method:'PUT'}],['https://other.example/assets/game.js',{}],['/unknown.js',{}],
  ])assert.equal(app.request(url,options),undefined,`${options.method||'GET'} ${url}`);
  assert.equal(app.caches.requests.length,requests);assert.equal(app.network.length,0);
});

test('navigation is network-first with an offline shell fallback; cached assets work without network',async t=>{
  const app=worker(await buildFixture(t,{'index.html':'v1','assets/game-AbCd12_x.js':'game'}));
  await app.lifecycle('install');
  assert.equal(await(await app.request('/adventure',{mode:'navigate'})).text(),`network:${origin}/adventure`);
  app.setNetwork(async()=>{throw new Error('offline');});
  assert.equal(await(await app.request('/adventure',{mode:'navigate'})).text(),'cached:/index.html');
  const calls=app.network.length;
  assert.equal(await(await app.request('/assets/game-AbCd12_x.js')).text(),'cached:/assets/game-AbCd12_x.js','hashed build files are cache-first');
  assert.equal(app.network.length,calls);
  const active=await app.caches.open((await app.caches.keys())[0]);
  app.caches.entries.values().next().value.delete(`${origin}/assets/game-AbCd12_x.js`);
  app.setNetwork(async()=>new Response('restored asset'));
  assert.equal(await(await app.request('/assets/game-AbCd12_x.js')).text(),'restored asset');
  assert.equal(await active.match('/missing'),undefined);
});

test('activation removes obsolete game builds, preserves other caches and claims clients',async t=>{
  const storage=cacheStorage(),old=worker(await buildFixture(t,{'index.html':'old','assets/old.js':'old'}),storage);
  await old.lifecycle('install');const oldName=(await storage.keys())[0];
  await(await storage.open('unrelated-app')).put('/other.html',new Response('retained'));
  const next=worker(await buildFixture(t,{'index.html':'new','assets/new.js':'new'}),storage);
  await next.lifecycle('install');assert.equal((await storage.keys()).length,3);
  await next.lifecycle('activate');
  assert.equal(next.claimed,1);assert.equal((await storage.keys()).includes(oldName),false);
  assert.equal((await storage.keys()).length,2);assert.equal(await(await storage.match('/other.html')).text(),'retained');
});

test('offline navigation uses this build shell even when another app cached index.html first',async t=>{
  const storage=cacheStorage();await(await storage.open('other-app')).put('/index.html',new Response('unrelated app'));
  const app=worker(await buildFixture(t,{'index.html':'Garden','assets/game.js':'game'}),storage);
  await app.lifecycle('install');await app.lifecycle('activate');app.setNetwork(async()=>{throw new Error('offline');});
  assert.equal(await(await app.request('/adventure',{mode:'navigate'})).text(),'cached:/index.html');
});

class EventTargetStub {
  listeners=new Map();children=[];hidden=false;attributes=new Map();
  addEventListener(name,handler){const handlers=this.listeners.get(name)||[];handlers.push(handler);this.listeners.set(name,handlers);}
  append(...children){this.children.push(...children);}
  setAttribute(key,value){this.attributes.set(key,value);}
  async dispatch(name,event={}){for(const handler of this.listeners.get(name)||[])await handler(event);}
}

async function platform({production=true,framed=false,basePath='/',supportFullscreen=true,register=async()=>({}),language='en'}={}) {
  const source=(await readFile(path.join(root,'src/platform.ts'),'utf8')).replace(/import '\.\/platform\.css';/,'').replace(/import '\.\/open-outside\.css';/,'').replaceAll('import.meta.env.PROD',String(production)).replaceAll('import.meta.env.VITE_FRAMED',JSON.stringify(framed?'true':undefined)??'undefined').replaceAll('import.meta.env.BASE_URL',JSON.stringify(basePath));
  const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  const window=new EventTargetStub(),slot=new EventTargetStub(),document={createElement:()=>new EventTargetStub(),querySelector:()=>slot,body:new EventTargetStub(),documentElement:{},fullscreenElement:null};
  let entered=0,exited=0;const registered=[],notices=[];
  if(supportFullscreen) document.documentElement.requestFullscreen=async()=>{entered++;document.fullscreenElement=document.documentElement;};
  document.exitFullscreen=async()=>{exited++;document.fullscreenElement=null;};
  const languageListeners=[],i18n={t:source=>language==='vi'?VI_ONLINE[source]||source:source,onLanguageChange:handler=>{languageListeners.push(handler);return()=>{};}};
  // Registration lives in art-status.ts (update prompt); stand in for it with a plain register call.
  const serviceWorker={register:async url=>{registered.push(url);return register(url);}},artStatus={registerWorker:url=>{void serviceWorker.register(url).catch(()=>{});}};
  const exports={};vm.runInNewContext(js,{exports,window,document,require:name=>{if(name==='./art-status.ts')return artStatus;if(name==='./open-outside.ts')return {initOpenOutside(){}};assert.equal(name,'./i18n.ts');return i18n;},navigator:{serviceWorker}});
  exports.initPlatform(message=>notices.push(message));
  return {window,document,registered,notices,fullscreen:slot.children[0].children[0],install:slot.children[0].children[1],get entered(){return entered;},get exited(){return exited;},setLanguage:value=>{language=value;for(const handler of languageListeners)handler();}};
}

test('platform language changes preserve an available install invitation and localize feedback',async()=>{
  const app=await platform({supportFullscreen:false});let prompted=0;
  await app.window.dispatch('beforeinstallprompt',{preventDefault(){},prompt:async()=>{prompted++;},userChoice:Promise.resolve({outcome:'accepted'})});
  app.setLanguage('vi');assert.equal(app.fullscreen.title,'Toàn màn hình');assert.equal(app.fullscreen.attributes.get('aria-label'),'Bật/tắt toàn màn hình');
  assert.equal(app.install.textContent,'Cài đặt trò chơi');assert.equal(app.install.hidden,false);
  await app.fullscreen.dispatch('click');assert.equal(app.notices.at(-1),'Hãy dùng tùy chọn toàn màn hình của trình duyệt trên thiết bị này.');
  await app.install.dispatch('click');assert.equal(prompted,1);assert.equal(app.install.hidden,true);
  app.setLanguage('en');assert.equal(app.install.textContent,'Install game');assert.equal(app.fullscreen.title,'Fullscreen');
  assert.deepEqual(app.registered,['/sw.js'],'changing language must not register another worker');
});

test('platform registers offline support only in production; registration errors do not stop play',async()=>{
  assert.deepEqual((await platform({production:false})).registered,[]);
  assert.deepEqual((await platform({framed:true})).registered,[],'the edition inside a store page keeps no offline copy');
  assert.deepEqual((await platform()).registered,['/sw.js']);
  assert.deepEqual((await platform({basePath:'/cute_game/'})).registered,['/cute_game/sw.js']);
  const app=await platform({register:async()=>{throw new Error('unavailable');}});
  await Promise.resolve();assert.deepEqual(app.registered,['/sw.js']);assert.equal(app.fullscreen.type,'button');
});

test('fullscreen enters and exits, and unsupported devices receive usable feedback',async()=>{
  const supported=await platform();await supported.fullscreen.dispatch('click');await supported.fullscreen.dispatch('click');
  assert.equal(supported.entered,1);assert.equal(supported.exited,1);
  const unsupported=await platform({supportFullscreen:false});await unsupported.fullscreen.dispatch('click');assert.equal(unsupported.notices.length,1);
});

test('install prompts are one-use and dismissed prompts do not leave an inert visible button',async()=>{
  const app=await platform();assert.equal(app.install.hidden,true);let prevented=0,prompted=0;
  await app.window.dispatch('beforeinstallprompt',{preventDefault(){prevented++;},prompt:async()=>{prompted++;},userChoice:Promise.resolve({outcome:'dismissed'})});
  assert.equal(app.install.hidden,false);await app.install.dispatch('click');assert.equal(prompted,1);assert.equal(prevented,1);assert.equal(app.install.hidden,true);
  await app.window.dispatch('beforeinstallprompt',{preventDefault(){},prompt:async()=>{prompted++;},userChoice:Promise.resolve({outcome:'accepted'})});
  assert.equal(app.install.hidden,false);await app.install.dispatch('click');assert.equal(prompted,2);assert.equal(app.install.hidden,true);
  await app.window.dispatch('appinstalled');assert.equal(app.install.hidden,true);assert.ok(app.notices.some(message=>message.includes('installed')));
});

test('failed install prompts are handled and do not prevent a later browser invitation',async()=>{
  const app=await platform();
  await app.window.dispatch('beforeinstallprompt',{preventDefault(){},prompt:async()=>{throw new Error('prompt rejected');},userChoice:Promise.resolve({outcome:'dismissed'})});
  await app.install.dispatch('click');assert.equal(app.install.hidden,true);assert.equal(app.notices.length,1);
  await app.window.dispatch('beforeinstallprompt',{preventDefault(){},prompt:async()=>{},userChoice:Promise.resolve({outcome:'accepted'})});
  assert.equal(app.install.hidden,false);await app.install.dispatch('click');assert.equal(app.install.hidden,true);
});


test('project Pages cache uses its base for every asset and offline navigation',async t=>{
  const app=worker(await buildFixture(t,{'index.html':'Garden','assets/game.js':'game','icon-192.png':'icon'},{base:'/cute_game/'}));
  await app.lifecycle('install');
  assert.deepEqual(app.caches.requests.slice().sort(),['/cute_game/assets/game.js','/cute_game/icon-192.png','/cute_game/index.html']);
  app.setNetwork(async()=>{throw new Error('offline');});
  assert.equal(await(await app.request('/cute_game/',{mode:'navigate'})).text(),'cached:/cute_game/index.html');
  assert.equal(await(await app.request('/cute_game/assets/game.js?v=1')).text(),'cached:/cute_game/assets/game.js');
  for(const url of ['/api/me','/socket','/cute_game/api','/cute_game/api/me','/cute_game/socket','/cute_game/socket/path','/cute_game-other/','/index.html']) {
    assert.equal(app.request(url,{mode:'navigate'}),undefined,url);
  }
});

test('activation preserves other project Pages caches on the same origin',async t=>{
  const storage=cacheStorage();
  const rootApp=worker(await buildFixture(t,{'index.html':'root'}),storage);
  const sibling=worker(await buildFixture(t,{'index.html':'sibling'},{base:'/other_game/'}),storage);
  const old=worker(await buildFixture(t,{'index.html':'old'},{base:'/cute_game/'}),storage);
  for(const app of [rootApp,sibling,old])await app.lifecycle('install');
  const initial=await storage.keys(),oldName=initial[2];
  assert.equal(new Set(initial).size,3);
  const next=worker(await buildFixture(t,{'index.html':'new'},{base:'/cute_game/'}),storage);
  await next.lifecycle('install');await next.lifecycle('activate');
  const remaining=await storage.keys();
  assert.equal(remaining.length,3);assert.equal(remaining.includes(oldName),false);
  assert.ok(remaining.includes(initial[0]));assert.ok(remaining.includes(initial[1]));
  assert.equal(await(await storage.match('/other_game/index.html')).text(),'cached:/other_game/index.html');
});

test('cache version changes when a file moves without changing its content',async t=>{
  const before=worker(await buildFixture(t,{'index.html':'shell','assets/old.js':'same bytes'}));
  const after=worker(await buildFixture(t,{'index.html':'shell','assets/new.js':'same bytes'}));
  await before.lifecycle('install');await after.lifecycle('install');
  assert.notEqual((await before.caches.keys())[0],(await after.caches.keys())[0]);
});

test('build accepts repository paths and rejects unsafe deployment base values',async t=>{
  assert.equal(await buildFixture(t,{'index.html':'shell'},{base:'/cute_game'}),await buildFixture(t,{'index.html':'shell'},{base:'/cute_game/'}));
  for(const base of ['https://example.com/game/','game/','//other.example/game/','/foo/../bar/','/./game/','/game?x=1','/game#fragment','/game%2fother/','/foo\\bar/']) {
    await buildFixture(t,{'index.html':'shell'},{base,error:/VITE_BASE_PATH/});
  }
});

test('install manifest resolves its identity, launch URL, scope and icons within any deployment',async()=>{
  const manifest=JSON.parse(await readFile(path.join(root,'public/manifest.webmanifest'),'utf8'));
  for(const base of ['/','/cute_game/']) {
    const manifestUrl=`${origin}${base}manifest.webmanifest`;
    for(const field of ['id','start_url','scope'])assert.equal(new URL(manifest[field],manifestUrl).href,`${origin}${base}`);
    for(const icon of manifest.icons) {
      const url=new URL(icon.src,manifestUrl);
      assert.equal(url.origin,origin);assert.ok(url.pathname.startsWith(base));
      assert.match(url.pathname,/icon-(192|512)\.png$/);
    }
  }
});

test('gear, planet scenery, the farm pen and the creatures are kept the first time they are needed instead of downloading at install',async t=>{
  const app=worker(await buildFixture(t,{'index.html':'shell','assets/models/cottage.glb':'cottage','assets/models/gear-wear.glb':'hats','assets/models/pets.glb':'pets','assets/models/worlds-harsh.glb':'ice','assets/models/farm.glb':'farm','assets/models/creatures.glb':'creatures'},{base:'/cute_game/'}));
  await app.lifecycle('install');
  assert.deepEqual(app.caches.requests.map(url=>url.replace(/\?v=[a-f0-9]{10}$/,'')).sort(),['/cute_game/assets/models/cottage.glb','/cute_game/index.html']);
  assert.equal(await(await app.request('/cute_game/assets/models/gear-wear.glb')).text(),`network:${origin}/cute_game/assets/models/gear-wear.glb`);
  app.setNetwork(async()=>{throw new Error('offline');});
  assert.equal(await(await app.request('/cute_game/assets/models/gear-wear.glb')).text(),`network:${origin}/cute_game/assets/models/gear-wear.glb`,'the first download is kept for offline play');
  await assert.rejects(async()=>app.request('/cute_game/assets/models/pets.glb'),/offline/,'unworn gear needs the network; the game shows simple shapes instead');
  await assert.rejects(async()=>app.request('/cute_game/assets/models/creatures.glb'),/offline/,'creatures never seen online keep their simple shapes offline');
});

const glbHash=bytes=>createHash('sha256').update(bytes).digest('hex').slice(0,10);
test('models are cache-first only under this build\'s content hash; any other copy comes from the network first',async t=>{
  const app=worker(await buildFixture(t,{'index.html':'shell','assets/models/cottage.glb':'cottage v2','assets/models/farm.glb':'farm v2'}));
  await app.lifecycle('install');
  const mine=`/assets/models/cottage.glb?v=${glbHash('cottage v2')}`;
  let calls=app.network.length;
  assert.equal(await(await app.request(mine)).text(),`cached:${mine}`);assert.equal(app.network.length,calls,'matching hash: no network');
  assert.equal(await(await app.request('/assets/models/cottage.glb?v=0123456789')).text(),`network:${origin}/assets/models/cottage.glb?v=0123456789`,'another build asked for its own copy');
  assert.equal(await(await app.request('/assets/models/cottage.glb')).text(),`network:${origin}/assets/models/cottage.glb`,'unversioned: network first');
  // An on-demand model with this build's hash is kept on first use and then served offline.
  const farm=`/assets/models/farm.glb?v=${glbHash('farm v2')}`;
  assert.equal(await(await app.request(farm)).text(),`network:${origin}${farm}`);
  app.setNetwork(async()=>{throw new Error('offline');});calls=app.network.length;
  assert.equal(await(await app.request(farm)).text(),`network:${origin}${farm}`);assert.equal(app.network.length,calls);
  assert.equal(await(await app.request('/assets/models/cottage.glb?v=0123456789')).text(),`cached:${mine}`,'offline, any copy beats a stand-in');
});

test('a new build never gets the previous build\'s cached models (the stale-worker mix seen after deploys)',async t=>{
  const storage=cacheStorage(),old=worker(await buildFixture(t,{'index.html':'old','assets/models/cottage.glb':'cottage v1'}),storage);
  await old.lifecycle('install');await old.lifecycle('activate');
  // The old worker still controls the tab when the new index.html and scripts arrive from the network.
  const fresh=`/assets/models/cottage.glb?v=${glbHash('cottage v2')}`;
  assert.equal(await(await old.request(fresh)).text(),`network:${origin}${fresh}`);
  assert.equal(await(await old.request('/adventure',{mode:'navigate'})).text(),`network:${origin}/adventure`);
});

test('a new worker installs past the HTTP cache, takes over at once, drops old caches and tells pages its scripts',async t=>{
  const storage=cacheStorage(),old=worker(await buildFixture(t,{'index.html':'old','assets/index-AAAAAAAA.js':'old'}),storage);
  await old.lifecycle('install');await old.lifecycle('activate');const oldName=(await storage.keys())[0];
  const source=await buildFixture(t,{'index.html':'new','assets/index-BBBBBBBB.js':'new'}),next=worker(source,storage);
  await next.lifecycle('install');assert.equal(next.skipped,1);
  assert.match(source,/cache:'reload'/);
  await next.lifecycle('activate');
  assert.equal((await storage.keys()).includes(oldName),false);
  assert.deepEqual(JSON.parse(JSON.stringify(next.messages.map(m=>({...m,version:typeof m.version})))),[{type:'zoo-sw-ready',version:'string',scripts:['/assets/index-BBBBBBBB.js']}]);
});

const shortHash=bytes=>createHash('sha256').update(bytes).digest('hex').slice(0,8);
test('install fetches at most 5 files at once; on-demand models come in later, 4 at a time, and survive an update without the network',async t=>{
  const files={'index.html':'shell','assets/index-AAAAAAAA.js':'js','assets/models/farm.glb':'farm','assets/models/creatures.glb':'creatures','assets/models/titans.glb':'titans','assets/models/worlds-ice.glb':'ice','assets/models/worlds-sand.glb':'sand','assets/models/cottage.glb':'cottage'};
  for(let i=0;i<14;i++)files['assets/icons/items/i'+i+'.webp']='icon'+i;
  const storage=cacheStorage(),app=worker(await buildFixture(t,files),storage);
  await app.lifecycle('install');
  const stats=app.caches.stats;assert.ok(stats.peak>1&&stats.peak<=5,'install concurrency '+stats.peak);
  const later=['farm','creatures','titans','worlds-ice','worlds-sand'];
  const key=name=>`/assets/models/${name}.glb?v=${glbHash(files['assets/models/'+name+'.glb'])}`;
  for(const name of later)assert.equal(app.caches.requests.includes(key(name)),false,name+' is not part of the install');
  stats.peak=0;await app.message({type:'zoo-fill'});
  assert.ok(stats.peak>1&&stats.peak<=4,'background concurrency '+stats.peak);
  for(const name of later)assert.ok(app.caches.requests.includes(key(name)),name+' stored by the background fill');
  // Offline now: every file, models included, answers from the cache.
  app.setNetwork(async()=>{throw new Error('offline');});
  for(const name of [...later,'cottage'])assert.equal(await(await app.request(key(name))).text(),`cached:${key(name)}`);
  // An update that left a model alone copies it from the old cache at install, with no download.
  const old0=app.caches.requests.length;
  const next=worker(await buildFixture(t,{...files,'assets/index-BBBBBBBB.js':'js2'}),storage);
  await next.lifecycle('install');
  assert.deepEqual(next.caches.requests.slice(old0).filter(u=>/models/.test(u)),[],'unchanged models are not downloaded again');
  await next.lifecycle('activate');
  assert.equal(await(await next.request(key('farm'))).text(),`cached:${key('farm')}`);
});

test('icons and audio are pinned by content hash: unchanged ones are copied from the old cache, changed ones are downloaded',async t=>{
  const base={'index.html':'shell','assets/index-AAAAAAAA.js':'js','assets/icons/items/a.webp':'icon a','assets/icons/items/b.webp':'icon b','assets/audio/theme.mp3':'tune'};
  const storage=cacheStorage(),old=worker(await buildFixture(t,base),storage);
  await old.lifecycle('install');
  const key=(name,body)=>`/assets/${name}?v=${shortHash(body)}`;
  assert.ok(old.caches.requests.includes(key('icons/items/a.webp','icon a')));
  // Music is on demand (WP7): not in the install, kept on first play (cache-first under its hash), and carried over by an update.
  assert.equal(old.caches.requests.some(u=>/audio/.test(u)),false,'the install downloads no music');
  assert.equal(await(await old.request(key('audio/theme.mp3','tune'))).text(),`network:${origin}${key('audio/theme.mp3','tune')}`);
  const played=old.network.length;
  assert.equal(await(await old.request(key('audio/theme.mp3','tune'))).text(),`network:${origin}${key('audio/theme.mp3','tune')}`);assert.equal(old.network.length,played,'the second play comes from the cache');
  const seen=old.caches.requests.length;
  const next=worker(await buildFixture(t,{...base,'assets/icons/items/b.webp':'icon b v2','assets/index-BBBBBBBB.js':'js2'}),storage);
  await next.lifecycle('install');
  const fetched=next.caches.requests.slice(seen);
  assert.deepEqual(fetched.filter(u=>/icons|audio/.test(u)),[key('icons/items/b.webp','icon b v2')],'only the changed icon is fetched');
  const calls=next.network.length;
  assert.equal(await(await next.request(key('icons/items/a.webp','icon a'))).text(),`cached:${key('icons/items/a.webp','icon a')}`);assert.equal(next.network.length,calls,'a hashed icon is cache-first');
  next.setNetwork(async()=>{throw new Error('offline');});
  assert.equal(await(await next.request(key('audio/theme.mp3','tune'))).text(),`network:${origin}${key('audio/theme.mp3','tune')}`,'the update kept the tune that was played: the radio works offline');
});

test('music is on demand: no audio in the install list or in the background fill; the first play keeps it',async t=>{
  const {onDemand,backgroundFill,isHashedBuildFile}=await import('../server/sw-logic.mjs');
  assert.equal(backgroundFill('/x/assets/audio/a.mp3'),false);assert.equal(backgroundFill('/x/assets/models/farm.glb'),true);assert.equal(backgroundFill('/x/assets/models/cottage.glb'),false);
  assert.equal(onDemand('/x/assets/audio/a.mp3'),true);assert.equal(onDemand('/cute_game/assets/audio/zoo-garden-theme.mp3'),true);
  assert.equal(onDemand('/x/assets/models/farm.glb'),true);assert.equal(onDemand('/x/assets/models/cottage.glb'),false,'the start models still install');
  for(const file of ['creatures-lava','creatures-guards'])assert.ok(onDemand(`/x/assets/models/${file}.glb`)&&backgroundFill(`/x/assets/models/${file}.glb`),'creatures of the other planets come with the background fill');
  const spare='/x/assets/nunito-cyrillic-ext-wght-normal-D4X5GqEv.woff2';assert.ok(onDemand(spare)&&!backgroundFill(spare));assert.equal(onDemand('/x/assets/nunito-vietnamese-wght-normal-U01xdrZh.woff2'),false);
  assert.equal(onDemand('/x/assets/icons/items/a.webp'),false);assert.equal(onDemand('/x/assets/audio-AAAAAAAA.js'),false);assert.equal(isHashedBuildFile('/x/assets/audio/a.mp3'),false);
  const files={'index.html':'shell','assets/index-AAAAAAAA.js':'js','assets/audio/zoo-garden-theme.mp3':'theme','assets/models/farm.glb':'farm','assets/models/worlds-ice.glb':'ice','assets/models/cottage.glb':'cottage'};
  const source=await buildFixture(t,files,{base:'/x/'});
  const list=name=>JSON.parse(source.match(new RegExp(`^const ${name}=(\\[.*\\]);$`,'m'))[1]);
  assert.deepEqual([...list('CORE'),...list('EXTRA')].filter(u=>u.includes('/assets/audio/')),[],'the theme is not in the install list');
  const theme=`/x/assets/audio/zoo-garden-theme.mp3?v=${shortHash('theme')}`;
  assert.ok(list('LATER').includes(theme),'on demand');assert.equal(list('LATER').length,3);
  assert.deepEqual(list('FILL'),list('LATER').filter(u=>u!==theme),'the background fill is the models only');
  assert.ok(list('PINNED').includes(theme),'still cache-first under its content hash');assert.ok(list('KNOWN').includes('/x/assets/audio/zoo-garden-theme.mp3'));
  const app=worker(source);
  await app.lifecycle('install');
  assert.equal(app.caches.requests.some(u=>u.includes('/assets/audio/')),false,'installing fetches no audio');
  await app.message({type:'zoo-fill'});
  assert.equal(app.caches.requests.some(u=>u.includes('/assets/audio/')),false,'nor does the background fill');assert.equal(app.caches.requests.filter(u=>u.includes('/assets/models/')).length,3);
  assert.equal(app.network.some(r=>String(r.url??r).includes('/assets/audio/')),false,'no request for music until it plays');
  // The radio plays: fetched once, kept, and there offline from then on.
  assert.equal(await(await app.request(theme)).text(),`network:${origin}${theme}`);
  app.setNetwork(async()=>{throw new Error('offline');});
  assert.equal(await(await app.request(theme)).text(),`network:${origin}${theme}`,'the played theme answers offline from the cache');
  const fresh=worker(source);await fresh.lifecycle('install');await fresh.message({type:'zoo-fill'});fresh.setNetwork(async()=>{throw new Error('offline');});
  await assert.rejects(async()=>fresh.request(theme),/offline/,'never played: no theme offline (the radio plays its stand-in tune)');
  // The real tree: every file under public/assets/audio is on demand.
  const {readdirSync}=await import('node:fs');
  for(const name of readdirSync(path.join(root,'public/assets/audio')))assert.equal(onDemand(`/cute_game/assets/audio/${name}`),true,name);
});

test('a media element\'s range request: the host answers 206, the worker keeps the whole file and serves ranges from it, offline too',async t=>{
  const {byteRange}=await import('../server/sw-logic.mjs');
  assert.deepEqual(byteRange('bytes=0-',10),[0,9]);assert.deepEqual(byteRange('bytes=2-5',10),[2,5]);assert.deepEqual(byteRange('bytes=4-99',10),[4,9]);assert.deepEqual(byteRange('bytes=-3',10),[7,9]);assert.deepEqual(byteRange(' bytes=9-9 ',10),[9,9]);
  for(const bad of ['bytes=10-','bytes=5-2','bytes=-','bytes=-0','items=0-1','bytes=0-1,4-5','',null])assert.equal(byteRange(bad,10),null,String(bad));
  assert.equal(byteRange('bytes=0-',0),null);
  const tune='0123456789abcdefghij',files={'index.html':'shell','assets/index-AAAAAAAA.js':'js','assets/audio/zoo-garden-theme.mp3':tune};
  const theme=`/assets/audio/zoo-garden-theme.mp3?v=${shortHash(tune)}`;
  const app=worker(await buildFixture(t,files));
  await app.lifecycle('install');
  // The host as GitHub Pages behaves: a request with a Range header gets 206 (which a cache refuses), one without gets 200.
  const asked=[];
  app.setNetwork(async request=>{
    const range=typeof request==='string'?null:request.headers?.get?.('range');asked.push(range??'whole');
    if(!range)return new Response(tune,{status:200,headers:{'Content-Type':'audio/mpeg'}});
    return new Response(tune.slice(0),{status:206,headers:{'Content-Range':`bytes 0-${tune.length-1}/${tune.length}`}});
  });
  const first=await app.request(theme,{headers:{Range:'bytes=0-'}});
  assert.deepEqual(asked,['whole'],'fetched once, without the Range header');
  assert.equal(first.status,206);assert.equal(first.headers.get('content-range'),`bytes 0-19/20`);assert.equal(first.headers.get('content-length'),'20');assert.equal(first.headers.get('content-type'),'audio/mpeg');assert.equal(await first.text(),tune);
  const kept=await(await app.caches.open([...app.caches.entries.keys()][0])).match(theme);
  assert.ok(kept,'the whole file is in the cache');assert.equal(kept.status,200);assert.equal(await kept.text(),tune);
  // A seek: cut from the kept file, no network.
  const seek=await app.request(theme,{headers:{Range:'bytes=10-14'}});
  assert.equal(seek.status,206);assert.equal(seek.headers.get('content-range'),'bytes 10-14/20');assert.equal(await seek.text(),'abcde');assert.deepEqual(asked,['whole']);
  // Offline: the real theme still plays, by ranges or whole; a range past the end is refused properly.
  app.setNetwork(async()=>{throw new Error('offline');});
  const off=await app.request(theme,{headers:{Range:'bytes=0-'}});assert.equal(off.status,206);assert.equal(await off.text(),tune);
  const tail=await app.request(theme,{headers:{Range:'bytes=-4'}});assert.equal(tail.headers.get('content-range'),'bytes 16-19/20');assert.equal(await tail.text(),'ghij');
  const past=await app.request(theme,{headers:{Range:'bytes=50-'}});assert.equal(past.status,416);assert.equal(past.headers.get('content-range'),'bytes */20');
  const whole=await app.request(theme);assert.equal(whole.status,200);assert.equal(await whole.text(),tune);
  // Never played and offline: the range request fails (the radio then plays its stand-in tune); an error answer is passed on, not cut.
  const fresh=worker(await buildFixture(t,files));await fresh.lifecycle('install');
  fresh.setNetwork(async()=>new Response('gone',{status:404}));
  const missing=await fresh.request(theme,{headers:{Range:'bytes=0-'}});assert.equal(missing.status,404);
  fresh.setNetwork(async()=>{throw new Error('offline');});
  await assert.rejects(async()=>fresh.request(theme,{headers:{Range:'bytes=0-'}}),/offline/);
});
