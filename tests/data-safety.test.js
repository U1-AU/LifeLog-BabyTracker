import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {randomBytes,randomUUID,scryptSync,createCipheriv} from 'node:crypto';
import {existsSync,mkdtempSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {promisify} from 'node:util';
import {gunzipSync} from 'node:zlib';
import {createApp} from '../server/main.js';
import {openStore} from '../server/store.js';
import {searchLiveAustralianStores} from '../server/prices.js';

const fixture=JSON.parse(readFileSync(new URL('./fixtures/workspace-v1.json',import.meta.url)));
const passphrase='Fictional passphrase 42';
const recoverScript=new URL('../server/recover.js',import.meta.url).pathname;

function workspace(t){
  const dir=mkdtempSync(join(tmpdir(),'lifelog-safety-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  return dir;
}

function legacyWorkspace(t){
  const dir=workspace(t);
  writeFileSync(join(dir,'record.key'),Buffer.from(fixture.key,'base64'));
  writeFileSync(join(dir,'family.sqlite'),gunzipSync(Buffer.from(fixture.databaseGzip,'base64')));
  return dir;
}

async function serve(t,dir){
  const app=createApp(dir);
  await new Promise(resolve=>app.server.listen(0,'127.0.0.1',resolve));
  t.after(()=>new Promise(resolve=>{app.server.close(resolve);app.server.closeAllConnections();}));
  const base='http://127.0.0.1:'+app.server.address().port;
  async function call(path,body,session={}){
    const response=await fetch(base+'/api/'+path,{
      method:body===undefined?'GET':'POST',
      headers:{origin:base,'content-type':'application/json',cookie:session.cookie||'','x-csrf-token':session.csrf||''},
      body:body===undefined?undefined:JSON.stringify(body),
    });
    return {status:response.status,data:await response.json(),cookie:response.headers.get('set-cookie')?.split(';')[0]};
  }
  async function enter(path='demo',body={}){
    const {status,cookie}=await call(path,body);
    assert.equal(status,200);
    const {data}=await call('state',undefined,{cookie});
    return {cookie,...data};
  }
  const invite=async(owner,name,role,allowedProfiles=null)=>
    enter('login',{code:(await call('member',{name,role,allowedProfiles},owner)).data.code});
  const familyOf=session=>app.store.db.prepare('SELECT family FROM member WHERE id=?').get(session.me.id).family;
  return {app,call,enter,invite,familyOf};
}

function sealLegacyBackup(state){
  const salt=randomBytes(16),iv=randomBytes(12);
  const cipher=createCipheriv('aes-256-gcm',scryptSync(passphrase,salt,32),iv);
  cipher.setAAD(Buffer.from('lifelog-backup-v1'));
  const ciphertext=Buffer.concat([cipher.update(JSON.stringify(state)),cipher.final()]);
  return {version:'lifelog-backup-v1',salt:salt.toString('base64'),iv:iv.toString('base64'),
    tag:cipher.getAuthTag().toString('base64'),ciphertext:ciphertext.toString('base64')};
}

test('a database written before this release opens with its records and owner key',async t=>{
  const {enter}=await serve(t,legacyWorkspace(t));
  const owner=await enter('login',{code:fixture.ownerCode});
  assert.ok(owner.entries.some(row=>row.detail==='Fictional legacy note'));
  assert.equal(owner.feedTimers[owner.profiles[0].id].side,'left');
});

test('a backup file written before this release still restores',async t=>{
  const {call,enter}=await serve(t,workspace(t));
  const owner=await enter();
  assert.equal((await call('backup/restore',{passphrase:fixture.passphrase,backup:fixture.backup},owner)).status,200);
  assert.ok((await call('state',undefined,owner)).data.entries.some(row=>row.detail==='Fictional legacy note'));
});

test('profile changes are audited as readable text without session or credential values',async t=>{
  const {call,enter,invite}=await serve(t,workspace(t));
  const owner=await enter(),[hazel,bump]=owner.profiles;
  const editor=await invite(owner,'Fictional Editor','editor');
  assert.equal((await call('profile-update',{profile:hazel.id,name:'Hazel B'},editor)).status,200);
  assert.equal((await call('profile-delete',{profile:bump.id},owner)).status,200);
  const {events}=(await call('audit',undefined,owner)).data;
  assert.ok(events.every(event=>typeof event.actor==='string'&&typeof event.detail==='string'));
  assert.equal(events.find(event=>event.action==='PROFILE_UPDATED').actor,'Fictional Editor');
  assert.ok(!JSON.stringify(events).includes(editor.csrf));
});

test('session values stored by the old audit log are scrubbed when the database opens',t=>{
  const dir=legacyWorkspace(t);
  const store=openStore(dir);
  try{
    const {id}=store.db.prepare('SELECT id FROM family').get();
    const text=JSON.stringify(store.data(id).audit);
    assert.match(text,/PROFILE_UPDATED/);
    assert.doesNotMatch(text,/csrf|credential/);
    assert.ok(store.data(id).audit.every(event=>event.actor==='Alex Bennett'));
  }finally{store.db.close();}
});

test('a missing key stops startup instead of being replaced',t=>{
  const dir=legacyWorkspace(t),keyPath=join(dir,'record.key');
  rmSync(keyPath);
  assert.throws(()=>openStore(dir),/record\.key/);
  assert.equal(existsSync(keyPath),false);
});

test('the wrong key stops startup before any record is written',t=>{
  const dir=legacyWorkspace(t);
  writeFileSync(join(dir,'record.key'),randomBytes(32));
  assert.throws(()=>openStore(dir),/does not open/);
});

test('creating the first key leaves only the finished private file',t=>{
  const dir=workspace(t);
  openStore(dir).db.close();
  assert.equal(readFileSync(join(dir,'record.key')).length,32);
  assert.deepEqual(readdirSync(dir).sort(),['family.sqlite','record.key']);
});

test('new backups use stronger key stretching, protect their date and omit the audit log',async t=>{
  const {app,call,enter,familyOf}=await serve(t,workspace(t));
  const owner=await enter();
  await call('profile-update',{profile:owner.profiles[0].id,name:'Hazel B'},owner);
  const {backup}=(await call('backup/export',{passphrase},owner)).data;
  assert.equal(backup.version,'lifelog-backup-v2');
  const restore=value=>call('backup/restore',{passphrase,backup:value},owner);
  assert.equal((await restore({...backup,exportedAt:'2020-01-01T00:00:00.000Z'})).status,400);
  assert.equal((await restore({...backup,version:'lifelog-backup-v1'})).status,400);
  const {readBackup}=await import('../server/backup.js');
  assert.equal(readBackup(passphrase,backup).audit,undefined);
  assert.equal((await restore(backup)).status,200);
  assert.ok(app.store.data(familyOf(owner)).audit.some(event=>event.action==='PROFILE_UPDATED'));
});

test('restore refuses records that would break or endanger the workspace',async t=>{
  const {app,call,enter,familyOf}=await serve(t,workspace(t));
  const owner=await enter(),good=app.store.data(familyOf(owner)),profile=good.profiles[0].id;
  const doctor={id:randomUUID(),profile,name:'Dr Fictional',website:'javascript:alert(1)'};
  const [first,...rest]=good.entries;
  for(const [label,state] of Object.entries({
    'script link':{...good,doctors:[doctor]},
    'object author':{...good,entries:[{...first,by:{name:'x'}},...rest]},
    'object history':{...good,entries:[{...first,history:{}},...rest]},
    'object assignee':{...good,reminders:[{...good.reminders[0],assignee:{}}]},
    'unknown repeat':{...good,reminders:[{...good.reminders[0],repeat:'hourly'}]},
    'object avatar':{...good,profiles:[{...good.profiles[0],avatar:{}},good.profiles[1]]},
  })){
    assert.equal((await call('backup/restore',{passphrase,backup:sealLegacyBackup(state)},owner)).status,400,label);
  }
  assert.equal((await call('backup/restore',{passphrase,backup:sealLegacyBackup(good)},owner)).status,200);
});

test('a mistaken restore can be undone once by the owner',async t=>{
  const {call,enter,invite}=await serve(t,workspace(t));
  const owner=await enter(),profile=owner.profiles[0].id;
  const {backup}=(await call('backup/export',{passphrase},owner)).data;
  await call('entry',{profile,type:'note',value:null,detail:'Written after the backup',at:new Date().toISOString()},owner);
  const editor=await invite(owner,'Fictional Editor','editor');
  await call('backup/restore',{passphrase,backup},owner);
  const hasNote=async()=>(await call('state',undefined,owner)).data.entries.some(row=>row.detail==='Written after the backup');
  assert.equal(await hasNote(),false);
  assert.equal((await call('backup/undo-restore',{},editor)).status,403);
  assert.equal((await call('backup/undo-restore',{},owner)).status,200);
  assert.equal(await hasNote(),true);
  const {events}=(await call('audit',undefined,owner)).data;
  assert.equal(events[0].action,'RESTORE_UNDONE');
  assert.ok(events.some(event=>event.action==='BACKUP_RESTORED'));
  assert.equal((await call('backup/undo-restore',{},owner)).status,409);
});

test('deleting a profile also deletes the copy kept for undoing a restore',async t=>{
  const {call,enter}=await serve(t,workspace(t));
  const owner=await enter();
  const {backup}=(await call('backup/export',{passphrase},owner)).data;
  await call('backup/restore',{passphrase,backup},owner);
  assert.equal((await call('profile-delete',{profile:owner.profiles[1].id},owner)).status,200);
  assert.equal((await call('backup/undo-restore',{},owner)).status,409);
});

test('a reminder cannot be assigned to someone who cannot see that profile',async t=>{
  const {call,enter,invite}=await serve(t,workspace(t));
  const owner=await enter(),[hazel,bump]=owner.profiles;
  const scoped=await invite(owner,'Fictional Nanny','editor',[hazel.id]);
  const remind=profile=>call('reminder',{profile,title:'Fictional medicine',category:'Medication',repeat:'none',
    assignee:scoped.me.id,due:new Date(Date.now()+3600000).toISOString()},owner);
  assert.equal((await remind(bump.id)).status,400);
  assert.equal((await remind(hazel.id)).status,200);
});

test('a scoped caregiver does not learn which hidden profiles others can see',async t=>{
  const {call,enter,invite}=await serve(t,workspace(t));
  const owner=await enter(),[hazel,bump]=owner.profiles;
  await invite(owner,'Bump Carer','viewer',[bump.id]);
  const scoped=await invite(owner,'Hazel Carer','viewer',[hazel.id]);
  assert.ok(!JSON.stringify(scoped).includes(bump.id));
  const roster=(await call('state',undefined,owner)).data.members;
  assert.deepEqual(roster.find(person=>person.name==='Bump Carer').allowedProfiles,[bump.id]);
});

test('a pumped volume outside the field limit is refused and keeps the timer',async t=>{
  const {call,enter}=await serve(t,workspace(t));
  const owner=await enter(),profile=owner.profiles[0].id;
  await call('feed-start',{profile,kind:'pump',side:'both'},owner);
  const {id}=(await call('state',undefined,owner)).data.feedTimers[profile];
  for(const value of [500000,-5,'120'])assert.equal((await call('feed-end',{profile,id,value},owner)).status,400);
  assert.equal((await call('feed-end',{profile,id,value:120},owner)).status,200);
});

test('sign-ins, new profiles and births reach the audit log',async t=>{
  const {call,enter,invite}=await serve(t,workspace(t));
  const owner=await enter();
  await invite(owner,'Fictional Viewer','viewer');
  await call('profile',{name:'Fictional Sibling',kind:'born',date:owner.profiles[0].date},owner);
  await call('birth',{profile:owner.profiles[1].id,name:'Fictional Newborn',date:owner.profiles[0].date},owner);
  const {events}=(await call('audit',undefined,owner)).data;
  assert.equal(events.find(event=>event.action==='SIGNED_IN').actor,'Fictional Viewer');
  assert.ok(events.some(event=>event.action==='PROFILE_CREATED'));
  assert.ok(events.some(event=>event.action==='BIRTH_RECORDED'));
});

test('revoking a caregiver and recording it succeed or fail together',async t=>{
  const {app,call,enter,invite,familyOf}=await serve(t,workspace(t));
  const owner=await enter(),editor=await invite(owner,'Fictional Editor','editor'),family=familyOf(owner);
  app.store.db.exec("CREATE TRIGGER full BEFORE UPDATE ON family BEGIN SELECT RAISE(ABORT,'disk full'); END");
  assert.equal((await call('revoke',{id:editor.me.id},owner)).status,500);
  assert.equal((await call('member',{name:'Unrecorded',role:'viewer'},owner)).status,500);
  app.store.db.exec('DROP TRIGGER full');
  const names=app.store.members(family).map(person=>person.name);
  assert.ok(names.includes('Fictional Editor')&&!names.includes('Unrecorded'));
});

test('the workspace reports whether the owner has ever saved a key',async t=>{
  const {call,enter,invite}=await serve(t,workspace(t));
  const owner=await enter();
  assert.equal(owner.me.keyIssued,false);
  const {backup}=(await call('backup/export',{passphrase},owner)).data;
  const {cookie}=await call('key',{},owner);
  const renewed=(await call('state',undefined,{cookie})).data;
  assert.equal(renewed.me.keyIssued,true);
  await call('backup/restore',{passphrase,backup},{cookie,csrf:renewed.csrf});
  assert.equal((await call('state',undefined,{cookie})).data.me.keyIssued,true);
  assert.equal((await invite({cookie,csrf:renewed.csrf},'Fictional Viewer','viewer')).me.keyIssued,undefined);
});

test('an owner locked out without a key can recover the family on its own computer',async t=>{
  const dir=workspace(t),run=(...args)=>promisify(execFile)(process.execPath,[recoverScript,...args]);
  const {call,enter}=await serve(t,dir);
  const owner=await enter();
  const list=await run(dir);
  assert.match(list.stdout,/Hazel Bennett/);
  assert.equal((await call('state',undefined,owner)).status,200);
  const {stdout}=await run(dir,'1');
  const [,code]=/Owner key: (\S+)/.exec(stdout);
  assert.equal((await call('state',undefined,owner)).status,401);
  const again=await enter('login',{code});
  assert.equal(again.me.id,owner.me.id);
  assert.ok((await call('audit',undefined,again)).data.events.some(event=>event.action==='KEY_RECOVERED'));
});

test('recovery never creates a workspace in the wrong folder',async t=>{
  const dir=workspace(t);
  await assert.rejects(promisify(execFile)(process.execPath,[recoverScript,dir]),/No LifeLog workspace/);
  assert.deepEqual(readdirSync(dir),[]);
});

test('a shop result cannot supply a link outside its own website',async()=>{
  const products=['javascript:alert(1)','https://elsewhere.invalid/x','products/safe'].map((url,id)=>({id,title:'Item '+id,url}));
  const results=await searchLiveAustralianStores('nappies',async()=>new Response(JSON.stringify({resources:{results:{products}}})));
  assert.ok(results.length);
  for(const {url} of results)assert.match(url,/^https:\/\/www\.(cutpricepharmacy|babykingdom)\.com\.au\//);
});
