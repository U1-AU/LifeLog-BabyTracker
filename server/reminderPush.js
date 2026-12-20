import {randomUUID,createECDH} from 'node:crypto';
import {chmodSync,linkSync,mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import webPush from 'web-push';
import {digest} from './store.js';
import {fields,fail} from './validation.js';
import {inQuietHours,isClockTime,receivesReminder} from '../src/notificationRules.js';

const providers=new Map([
  ['fcm.googleapis.com',/^\/(fcm\/send|wp)\/[\w:.-]+$/],
  ['updates.push.services.mozilla.com',/^\/wpush\/v2\/[\w.-]+$/],
  ['web.push.apple.com',/^\/[\w./-]+$/],
]);
const maximumDelay=5*60_000;
const idleLimit=60*60_000;
const testDelay=35_000;

export function pushPayload(origin,test,receipt,mobile=false){
  if(!origin)return test?'test:'+receipt:'reminder';
  return JSON.stringify({
    web_push:8030,
    notification:{
      title:test?'LifeLog test notification':'LifeLog reminder',
      body:test?'Push delivery is working on this device.':'Open your private care planner for details.',
      navigate:new URL((mobile?'/mobile/':'/')+'#Care%20planner',origin).href,
      tag:test?'lifelog-test':'lifelog-care',
      ...(test?{data:{receipt}}:{}),
    },
  });
}

function decodeKey(value,bytes){
  if(typeof value!=='string'||!/^[-\w]+$/.test(value))fail(400,'Invalid device subscription.');
  const key=Buffer.from(value,'base64url');
  if(key.length!==bytes)fail(400,'Invalid device subscription.');
  return key;
}

function validateSubscription(input){
  fields(input,['endpoint','keys']);
  fields(input.keys,['auth','p256dh']);
  if(typeof input.endpoint!=='string'||input.endpoint.length>2048)fail(400,'Invalid push endpoint.');
  let url;
  try{url=new URL(input.endpoint);}catch{fail(400,'Invalid push endpoint.');}
  if(url.origin!=='https://'+url.hostname||url.username||url.password||url.search||url.hash||
     !(providers.get(url.hostname)?.test(url.pathname)||
       /^[a-z0-9-]+\.push\.apple\.com$/.test(url.hostname)&&/^\/[\w./-]+$/.test(url.pathname)))fail(400,'This browser push provider is unsupported.');
  decodeKey(input.keys.auth,16);
  if(decodeKey(input.keys.p256dh,65)[0]!==4)fail(400,'Invalid device subscription.');
  return {endpoint:url.href,keys:input.keys};
}

function validateQuiet(input){
  fields(input,['enabled','start','end']);
  if(typeof input.enabled!=='boolean'||!isClockTime(input.start)||!isClockTime(input.end))fail(400,'Invalid quiet hours.');
  return input;
}

function persistentKeys(dir){
  const path=join(dir,'web-push.key');
  function readKeys(){
    chmodSync(path,0o600);
    return JSON.parse(readFileSync(path,'utf8'));
  }
  try{return readKeys();}catch(error){if(error.code!=='ENOENT')throw error;}
  mkdirSync(dir,{recursive:true,mode:0o700});
  const scratch=mkdtempSync(join(dir,'.push-'));
  const pending=join(scratch,'key');
  try{
    writeFileSync(pending,JSON.stringify(webPush.generateVAPIDKeys()),{mode:0o600,flag:'wx'});
    try{linkSync(pending,path);}catch(error){if(error.code!=='EEXIST')throw error;}
    return readKeys();
  }finally{
    rmSync(scratch,{recursive:true,force:true});
  }
}

function validContact(subject){
  if(typeof subject!=='string')return false;
  if(/^mailto:[^@\s]+@[^@.\s]+(?:\.[^@.\s]+)+$/.test(subject))return true;
  try{
    const url=new URL(subject);
    return url.protocol==='https:'&&!url.username&&!url.password&&
      /^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(url.hostname)&&/[a-z]$/i.test(url.hostname)&&
      !url.hostname.endsWith('.localhost');
  }catch{return false;}
}

export function configuredPush(env=process.env,{dir,origin}={}){
  const {LIFELOG_PUSH_PUBLIC_KEY:publicKey,LIFELOG_PUSH_PRIVATE_KEY:privateKey,LIFELOG_PUSH_SUBJECT:subject}=env;
  if(!publicKey&&!privateKey&&!subject)return null;
  if(!validContact(subject))throw Error('Set LIFELOG_PUSH_SUBJECT to a public HTTPS contact page or a monitored email address.');
  const keys=publicKey||privateKey?{publicKey,privateKey}:persistentKeys(dir);
  const keyPair=createECDH('prime256v1');
  keyPair.setPrivateKey(decodeKey(keys.privateKey,32));
  if(!keyPair.getPublicKey().equals(decodeKey(keys.publicKey,65)))throw Error('Web Push keys do not match.');
  const vapidDetails={subject,...keys};
  return {publicKey:keys.publicKey,deliver:(subscription,test,receipt,mobile)=>webPush.sendNotification(
    subscription,pushPayload(origin,test,receipt,mobile),{
      vapidDetails,TTL:test?60:180,urgency:test?'high':'normal',topic:test?'lifelog-test':'lifelog-care',timeout:8000,
    },
  )};
}

export function createReminderPush(store,config){
  const {db}=store;
  let running=false;

  function remove(tokenHash){
    db.prepare('DELETE FROM push_device WHERE token=?').run(tokenHash);
  }

  function getStatus(token){
    const device=config&&store.readPush(digest(token));
    return {publicKey:config?.publicKey||null,active:Boolean(device),...(device?.testRun?{testRun:device.testRun}:{})};
  }

  function save(token,body){
    if(!config)fail(503,'Push is not configured on this LifeLog server.');
    fields(body,['subscription','quiet','mobile']);
    if(body.mobile!==undefined&&typeof body.mobile!=='boolean')fail(400,'Invalid app entry point.');
    const tokenHash=digest(token);
    const subscription=validateSubscription(body.subscription);
    const quiet=validateQuiet(body.quiet);
    const endpointHash=digest(subscription.endpoint);
    const existing=db.prepare('SELECT token FROM push_device WHERE endpoint_hash=?').get(endpointHash);
    if(existing&&existing.token!==tokenHash){
      const prior=db.prepare('SELECT expiry FROM session WHERE token=?').get(existing.token);
      if(prior?.expiry>Date.now())fail(409,'This browser is already registered to another LifeLog session.');
      remove(existing.token);
    }
    const previous=store.readPush(tokenHash);
    store.savePush(tokenHash,endpointHash,{subscription,quiet,after:previous?.after??Date.now(),mobile:body.mobile===true,revision:randomUUID()});
  }

  async function send(tokenHash,device,test,receipt){
    try{
      await config.deliver(device.subscription,test,receipt,device.mobile);
      return true;
    }catch(error){
      if(error.statusCode===404||error.statusCode===410){
        if(store.readPush(tokenHash)?.revision===device.revision)remove(tokenHash);
      }
      return false;
    }
  }

  function updateQuiet(token,body){
    fields(body,['quiet']);
    const tokenHash=digest(token),device=store.readPush(tokenHash);
    if(!device)fail(409,'Enable push on this device first.');
    store.savePushProgress(tokenHash,device.revision,{...device,quiet:validateQuiet(body.quiet),revision:randomUUID()});
  }

  async function test(token,receipt=randomUUID(),background=false){
    const tokenHash=digest(token),device=store.readPush(tokenHash);
    if(!config||!device)fail(409,'Enable push on this device first.');
    if(typeof receipt!=='string'||!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(receipt))fail(400,'Invalid test receipt ID.');
    if(typeof background!=='boolean')fail(400,'Invalid test delivery mode.');
    if(background){
      const testRun={receipt,due:Date.now()+testDelay,state:'scheduled'};
      store.savePushProgress(tokenHash,device.revision,{...device,testRun,revision:randomUUID()});
      return testRun;
    }
    if(!await send(tokenHash,device,true,receipt)){
      if(!store.readPush(tokenHash))fail(410,'The subscription expired. Enable push again on this device.');
      fail(502,'The push provider did not accept the test. Check the server’s push credentials and connection.');
    }
    return {receipt};
  }

  async function deliverDue(now=Date.now()){
    if(!config||running)return;
    running=true;
    try{
      db.prepare('DELETE FROM push_device WHERE token IN (SELECT token FROM session WHERE expiry<=? OR seen<=?)').run(now,now-idleLimit);
      const devices=db.prepare(`SELECT p.token,m.id,m.family FROM push_device p
        JOIN session s ON s.token=p.token JOIN member m ON m.id=s.member WHERE s.expiry>? AND s.seen>?`).all(now,now-idleLimit);
      const families=new Map();
      await Promise.allSettled(devices.map(async({token,id,family})=>{
        let device=store.readPush(token);
        if(!device)return;
        const testRun=device.testRun;
        if(testRun?.state==='scheduled'&&testRun.due<=now){
          const accepted=now-testRun.due<=maximumDelay&&await send(token,device,true,testRun.receipt);
          device=store.readPush(token);
          if(!device)return;
          if(device.testRun?.receipt===testRun.receipt&&device.testRun.state==='scheduled'){
            const next={...device,testRun:{...testRun,state:accepted?'accepted':'failed'},revision:randomUUID()};
            store.savePushProgress(token,device.revision,next);
            device=next;
          }
        }
        if(!families.has(family))families.set(family,{data:store.data(family),members:store.members(family)});
        const {data,members}=families.get(family);
        const me=members.find(member=>member.id===id);
        const visible=me?.allowedProfiles?new Set(me.allowedProfiles):null;
        const active=new Set(members.map(member=>member.id));
        const due=!inQuietHours(now,device.quiet)&&data.reminders.some(item=>{
          const at=Date.parse(item.due);
          if(item.done||at<=Math.max(device.after,now-maximumDelay)||at>now||
             visible&&!visible.has(item.profile)||inQuietHours(at,device.quiet))return false;
          return receivesReminder({...item,
            claimedBy:active.has(item.claimedBy)?item.claimedBy:null,
            ...(item.assigneeId&&!active.has(item.assigneeId)?{assigneeId:null,assignee:'Shared'}:{}),
          },me);
        });
        if(!due||await send(token,device,false))store.savePushProgress(token,device.revision,{...device,after:now});
      }));
    }finally{
      running=false;
    }
  }

  return {getStatus,save,updateQuiet,test,deliverDue,remove:token=>remove(digest(token))};
}
