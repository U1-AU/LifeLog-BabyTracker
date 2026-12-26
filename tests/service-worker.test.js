import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const origin='http://127.0.0.1:4198';
const code=readFileSync(new URL('../public/sw.js',import.meta.url),'utf8');

function worker(){
  const listeners=new Map(), entries=new Map(), fetched=[];
  let online=true;
  const key=request=>typeof request==='string'?request:request.url;
  const cache={
    async match(request){return entries.get(key(request));},
    async put(request,response){entries.set(key(request),response);}
  };
  runInNewContext(code,{
    self:{location:{origin},addEventListener:(event,fn)=>listeners.set(event,fn)},
    caches:{open:async()=>cache}, URL, Response,
    fetch:async request=>{
      fetched.push(request.url);
      if(!online)throw Error('offline');
      return new Response(new URL(request.url).pathname);
    }
  });
  function request(path,mode='navigate',method='GET',base=origin){
    let result;
    listeners.get('fetch')({request:{url:base+path,mode,method},respondWith(value){result=value;}});
    return result;
  }
  return {request,entries,fetched,setOffline(){online=false;}};
}

test('offline web and mobile shells remain separate after direct asset navigation',async()=>{
  const w=worker();
  assert.equal(await (await w.request('/')).text(),'/');
  assert.equal(await (await w.request('/mobile/?sim=phone')).text(),'/mobile/');
  assert.equal(w.request('/assets/app.js'),undefined);
  assert.equal(w.request('/mobile/assets/app.js'),undefined);
  assert.equal(w.request('/unknown.html'),undefined);
  assert.deepEqual([...w.entries.keys()],['/','/mobile/']);
  w.setOffline();
  assert.equal(await (await w.request('/index.html')).text(),'/');
  assert.equal(await (await w.request('/mobile/index.html')).text(),'/mobile/');
});

test('worker caches requested build assets but never APIs, writes or foreign resources',async()=>{
  const w=worker();
  assert.equal(await (await w.request('/assets/app.js','cors')).text(),'/assets/app.js');
  assert.equal(await (await w.request('/mobile/assets/app.js','cors')).text(),'/mobile/assets/app.js');
  assert.equal(w.request('/api/state','cors'),undefined);
  assert.equal(w.request('/api/state'),undefined);
  assert.equal(w.request('/assets/app.js','cors','POST'),undefined);
  assert.equal(w.request('/assets/app.js','cors','GET','https://example.invalid'),undefined);
  assert.deepEqual([...w.entries.keys()],[origin+'/assets/app.js',origin+'/mobile/assets/app.js']);
  w.setOffline();
  assert.equal(await (await w.request('/assets/app.js','cors')).text(),'/assets/app.js');
});
