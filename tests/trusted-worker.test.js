import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import https from 'node:https';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {trustedTransport} from '../server/transport.js';
import {requestUrl} from '../server/http.js';

test('private HTTPS worker bootstrap cannot authorize workspace requests',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'lifelog-worker-tls-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  for(const [action,value] of [['init','127.0.0.1'],['enrol','web-test']]){
    execFileSync(process.execPath,['scripts/private-https.mjs',action,dir,value],{stdio:'ignore'});
  }
  const host='127.0.0.1',port=8443;
  const options={host,port,cert:join(dir,'server.pem'),key:join(dir,'server.key'),ca:join(dir,'root.pem'),allowlist:join(dir,'device-allowlist.txt')};
  assert.throws(()=>trustedTransport({...options,host:'127.0.0.2'}),/match the private IPv4 address/);
  const transport=trustedTransport({...options,workerBootstrap:true});
  const server=transport.create((req,res)=>{
    try{requestUrl(req,transport);res.writeHead(200);}
    catch(error){res.writeHead(error.status||500);}
    res.end();
  });
  await new Promise(resolve=>server.listen(0,host,resolve));
  t.after(()=>new Promise(resolve=>server.close(resolve)));

  function call(route,method='GET',enrolled=false){
    return new Promise((resolve,reject)=>{
      const request=https.request({host,port:server.address().port,path:route,method,
        headers:{host:host+':'+port},ca:readFileSync(options.ca),agent:false,
        ...(enrolled?{cert:readFileSync(join(dir,'web-test.pem')),key:readFileSync(join(dir,'web-test.key'))}:{}),
      },response=>{response.resume();response.on('end',()=>resolve(response.statusCode));});
      request.on('error',reject);
      request.end();
    });
  }
  assert.deepEqual(await Promise.all([call('/sw.js'),call('/sw.js','HEAD'),call('/sw.js','POST'),call('/sw.js?other'),call('/'),call('/api/push'),call('/api/push','GET',true)]),[200,200,403,403,403,403,200]);
});
