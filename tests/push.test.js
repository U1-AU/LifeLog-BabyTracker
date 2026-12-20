import test from 'node:test';
import assert from 'node:assert/strict';
import {createECDH,randomBytes,randomUUID} from 'node:crypto';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createApp} from '../server/main.js';
import {stamp} from '../src/domain.js';

test('push requires consent and access, honours quiet hours, and stops at lock',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'lifelog-push-'));
  const deliveries=[];
  const {server,store,push}=createApp(dir,undefined,{
    pushConfig:{publicKey:'test-public-key',deliver:async (device,probe)=>deliveries.push({device,probe})},
  });
  t.after(async()=>{
    await new Promise(resolve=>server.close(resolve));
    rmSync(dir,{recursive:true,force:true});
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base='http://127.0.0.1:'+server.address().port;
  async function call(path,{cookie,csrf}={},body){
    const response=await fetch(base+'/api/'+path,{
      method:body===undefined?'GET':'POST',
      headers:{origin:base,'content-type':'application/json',cookie:cookie||'','x-csrf-token':csrf||''},
      body:body===undefined?undefined:JSON.stringify(body),
    });
    return {status:response.status,cookie:response.headers.get('set-cookie')?.split(';')[0],body:await response.json()};
  }

  const ecdh=createECDH('prime256v1');
  const subscription={endpoint:'https://fcm.googleapis.com/fcm/send/test-device',keys:{
    auth:randomBytes(16).toString('base64url'),p256dh:ecdh.generateKeys().toString('base64url'),
  }};
  const quiet={enabled:false,start:'22:00',end:'07:00'};
  const registration={subscription,quiet};
  assert.equal((await call('push',{},registration)).status,401);
  const {cookie}=await call('demo',{},{});
  const {body:state}=await call('state',{cookie});
  const ctx={cookie,csrf:state.csrf};
  assert.equal((await call('push',{cookie},registration)).status,403);
  assert.equal((await call('push',ctx,{...registration,subscription:{...subscription,endpoint:'https://localhost/example'}})).status,400);
  assert.equal((await call('push',ctx,registration)).status,200);
  assert.deepEqual((await call('push',ctx)).body,{publicKey:'test-public-key',active:true});
  const blob=store.db.prepare('SELECT blob FROM push_device').get().blob;
  assert.ok(!Buffer.from(blob).includes(subscription.endpoint));

  const {family}=store.db.prepare('SELECT family FROM member WHERE id=?').get(state.me.id);
  const profile=state.profiles[0].id;
  const start=Date.now()+30_000;
  const due=at=>new Date(at).toISOString();
  const reminder=(id,at,assignment={})=>({id,profile,title:'Fictional private care',due:due(at),done:false,...assignment});
  store.mutate(family,s=>{s.reminders=[reminder('assigned-away',start,{assigneeId:state.members.find(m=>m.role==='editor').id})];});
  await push.deliverDue(start+1);
  assert.equal(deliveries.length,0);

  const quietHour=stamp(start,{hour:'2-digit',hourCycle:'h23'});
  const followingHour=String((Number(quietHour)+1)%24).padStart(2,'0');
  assert.equal((await call('push/quiet',ctx,{quiet:{enabled:true,start:quietHour+':00',end:followingHour+':00'}})).status,200);
  store.mutate(family,s=>{s.reminders=[reminder('quiet',start+2)];});
  await push.deliverDue(start+3);
  assert.equal(deliveries.length,0);

  assert.equal((await call('push/quiet',ctx,{quiet})).status,200);
  store.mutate(family,s=>{s.reminders=[reminder('shared',start+4)];});
  await push.deliverDue(start+5);
  await push.deliverDue(start+6);
  assert.deepEqual(deliveries,[{device:subscription,probe:false}]);
  assert.equal((await call('push/test',ctx,{})).status,200);
  assert.equal(deliveries.at(-1).probe,true);

  const scheduled=await call('push/test',ctx,{background:true,receipt:randomUUID()});
  assert.equal(scheduled.body.state,'scheduled');
  await push.deliverDue(scheduled.body.due-1);
  assert.equal(deliveries.length,2);
  await push.deliverDue(scheduled.body.due);
  await push.deliverDue(scheduled.body.due+1);
  assert.equal(deliveries.length,3);
  assert.equal((await call('push',ctx)).body.testRun.state,'accepted');
  const pending=await call('push/test',ctx,{background:true,receipt:randomUUID()});

  assert.equal((await call('logout',ctx,{})).status,200);
  assert.equal(store.db.prepare('SELECT count(*) AS total FROM push_device').get().total,0);
  await push.deliverDue(pending.body.due);
  assert.equal(deliveries.length,3);
});

test('push can provision a private signing key and reuse it after restart',async t=>{
  const {configuredPush}=await import('../server/reminderPush.js');
  const {statSync}=await import('node:fs');
  const dir=mkdtempSync(join(tmpdir(),'lifelog-vapid-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const env={LIFELOG_PUSH_SUBJECT:'https://example.org/lifelog-contact'};
  const first=configuredPush(env,{dir});
  const second=configuredPush(env,{dir});
  assert.equal(first.publicKey,second.publicKey);
  assert.equal(Buffer.from(first.publicKey,'base64url').length,65);
  assert.equal(statSync(join(dir,'web-push.key')).mode&0o077,0);
  assert.throws(()=>configuredPush({LIFELOG_PUSH_SUBJECT:'mailto:dev@localhost'},{dir}));
});

test('private declarative push contains only generic content and the installed app route',async()=>{
  const {pushPayload}=await import('../server/reminderPush.js');
  const origin='https://192.168.4.53:8443';
  const receipt=randomUUID();
  const message=JSON.parse(pushPayload(origin,true,receipt,true));
  assert.deepEqual(message,{
    web_push:8030,notification:{
      title:'LifeLog test notification',
      body:'Push delivery is working on this device.',
      navigate:origin+'/mobile/#Care%20planner',tag:'lifelog-test',data:{receipt},
    },
  });
  const reminder=JSON.parse(pushPayload(origin,false,undefined,false));
  assert.equal(reminder.notification.navigate,origin+'/#Care%20planner');
  assert.equal(reminder.notification.data,undefined);
});
