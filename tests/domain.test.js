import test from 'node:test';import assert from 'node:assert/strict';import {profileInfo,localDay,nextDue,DAY,sleepMinutesOnDay} from '../src/domain.js';import {answer,classify} from '../src/assistant.js';import {seed} from '../server/seed.js';import {privateAddress} from '../server/transport.js';
import {weekReference,australianAntenatalWeek} from '../src/pregnancyReference.js';
import {inQuietHours} from '../src/reminderAlerts.js';
import * as T from 'three';
import {buildModel,disposeModel} from '../src/fetalModel.js';
import {lowestKnownPrice,searchAustralianCatalogue} from '../src/australianCatalogue.js';
import {stores} from '../src/retail.js';
import {searchAustralianClinics} from '../src/australianDoctors.js';
test('Hazel is one week old at demo creation in Melbourne',()=>{const now=Date.parse('2026-12-10T14:00:00Z'),p=seed(now).profiles[0];assert.equal(p.name,'Hazel Bennett');assert.equal(p.date,'2026-12-04');assert.equal(profileInfo(p,localDay(now)).age,'1 week old');});
test('calendar birthdays across childhood to adulthood',()=>{for(const [today,stage] of [['2020-04-29','Newborn'],['2020-05-01','Baby'],['2021-04-01','Toddler'],['2024-04-01','Child'],['2033-04-01','Teen'],['2038-04-01','Adult']])assert.equal(profileInfo({date:'2020-04-01',kind:'born'},today).stage,stage);});
test('pregnancy week uses estimated due date',()=>assert.equal(profileInfo({date:'2027-04-02',kind:'pregnancy'},'2026-12-11').week,24));
test('repeated reminder skips missed intervals',()=>{const due='2026-12-01T00:00:00.000Z';assert.equal(nextDue({due,repeat:'daily'},Date.parse(due)+3.5*DAY),'2026-12-05T00:00:00.000Z');});
test('assistant answers from selected entries and routes support',()=>{const p=seed().profiles[0];assert.equal(classify('I feel overwhelmed and anxious'),'anxiety');assert.match(answer('summarise today’s log',p,[]).text,/0 entries/);assert.match(answer('not breathing',p,[]).text,/000/);assert.match(answer('medicine dosage',p,[]).text,/pharmacist/);});
test('trusted transport cannot bind a public or wildcard address',()=>{for(const h of ['0.0.0.0','8.8.8.8','::','localhost','192.168.300.1'])assert.equal(privateAddress(h),false);for(const h of ['127.0.0.1','10.1.1.3','172.31.1.1','192.168.1.20'])assert.equal(privateAddress(h),true);});
test('pregnancy references match sourced week, units and supported bounds',()=>{
  assert.equal(weekReference(13).weight,undefined);
  assert.equal(weekReference(24).weight,665);
  assert.equal(weekReference(24).length,30);
  assert.deepEqual(
    [weekReference(24).head,weekReference(24).femur,weekReference(25).length,weekReference(25).weight],
    [222,43,34.6,778]
  );
  for(let week=5;week<=40;week++)assert.ok(weekReference(week).lengthSource);
  for(let week=14;week<=40;week++){
    const {head,femur,weight}=weekReference(week);
    assert.ok(head>0&&femur>0&&weight>0);
  }
  assert.equal(weekReference(18).lengthBasis,'head to bottom');
  assert.equal(weekReference(20).lengthBasis,'head to heel');
  assert.equal(weekReference(40).weight,3617);
  assert.equal(weekReference(41).weight,undefined);
  assert.equal(weekReference(41).length,undefined);
});
test('assistant uses dated records, labels provenance and avoids recommending a feeding dose',()=>{
  const p=seed().profiles[0],at=new Date().toISOString();
  const rows=[{id:'feed-demo',type:'feed',value:42,at},{id:'sleep-demo',type:'sleep',value:66,at}];
  assert.match(answer('When was the last feed?',p,rows).text,/42 mL/);
  assert.deepEqual(answer('When was the last feed?',p,rows).recordIds,['feed-demo']);
  assert.match(answer('Summarise sleep in the last 7 days',p,rows).text,/1h 6m/);
  assert.match(answer('How much should I feed today?',p,rows).text,/instructions on the tin/);
});
test('quiet hours use Melbourne time and cross midnight',()=>{
  const quiet={enabled:true,start:'22:00',end:'07:00'};
  assert.equal(inQuietHours('2026-12-14T11:00:00.000Z',quiet),true);
  assert.equal(inQuietHours('2026-12-14T17:30:00.000Z',quiet),true);
  assert.equal(inQuietHours('2026-12-14T20:00:00.000Z',quiet),false);
  assert.equal(inQuietHours('2026-12-14T11:00:00.000Z',{...quiet,enabled:false}),false);
});
test('3D fetal model progresses visibly in scale and proportions from second to third trimester',()=>{
  const m24=buildModel(24), m32=buildModel(32);
  try {
    const b24=new T.Box3().setFromObject(m24).getSize(new T.Vector3());
    const b32=new T.Box3().setFromObject(m32).getSize(new T.Vector3());
    assert.ok(b32.x>b24.x*1.04,'Expected noticeable 3D width/fullness progression from week 24 to week 32');
    assert.ok(b32.y>b24.y*1.04,'Expected noticeable 3D vertical scale progression from week 24 to week 32');
  } finally {
    disposeModel(m24);
    disposeModel(m32);
  }
});
test('overnight sleep splits across Melbourne midnight and DST transitions accurately',()=>{
  // 2026-12-14 22:00 AEDT (+11:00) = 2026-12-14T11:00:00.000Z
  // 2026-12-15 06:30 AEDT (+11:00) = 2026-12-14T19:30:00.000Z (8h30m = 510m total: 120m on Dec 14, 390m on Dec 15)
  const overnight={
    type:'sleep',
    startedAt:'2026-12-14T11:00:00.000Z',
    at:'2026-12-14T19:30:00.000Z',
    value:510,
    sleepKind:'night',
  };
  assert.equal(sleepMinutesOnDay(overnight,'2026-12-14'),120);
  assert.equal(sleepMinutesOnDay(overnight,'2026-12-15'),390);
  assert.equal(sleepMinutesOnDay(overnight,'2026-12-16'),0);
});
test('Australian antenatal guidance returns sourced milestones by gestational week',()=>{
  const w24=australianAntenatalWeek(24);
  assert.ok(w24.title.length>0);
  assert.ok(w24.checks.length>=2);
  assert.match(w24.sourceUrl,/pregnancybirthbaby\.org\.au|health\.gov\.au/);
});
test('Australian catalogue auto-detects listed baby formulas and pharmacy products across multi-token queries',()=>{
  for(const [q,expected] of [
    ['a2 platinum',/a2 Platinum/i],
    ['karicare goat 2',/Karicare Goat.*Stage 2/i],
    ['oli6',/Oli6/i],
    ['novalac reflux',/Novalac Reflux/i],
    ['panadol',/Children's Panadol/i],
    ['love to dream',/Love To Dream/i],
    ['nan comfort 3',/NAN Comfort 3/i],
    ['alula gentle',/Alula Gentle/i],
    ['pepti junior',/Pepti-Junior/i],
    ['bubs organic stage 1',/Bubs Organic.*Stage 1/i],
  ]){
    const hits=searchAustralianCatalogue(q,{limit:50});
    assert.ok(hits.length>=1,`Expected hits for ${q}`);
    assert.ok(hits.some(item=>expected.test(item.name)),`Expected match ${expected} for ${q}`);
  }
  assert.equal(stores.chemistwarehouse.mainShop,true);
  assert.equal(stores.woolworths.mainShop,true);
  assert.equal(stores.coles.mainShop,true);
  const aptamil=searchAustralianCatalogue('aptamil gold 1',{limit:5})[0];
  assert.equal(aptamil.refPrices?.chemistwarehouse,29.99);
  assert.equal(lowestKnownPrice(aptamil),27.95);
  const a2=searchAustralianCatalogue('a2 platinum stage 1',{limit:5})[0];
  assert.equal(a2.refPrices?.chemistwarehouse,42.99);
  assert.equal(lowestKnownPrice(a2),42.99);
});

test('Australian clinics search finds major children hospitals, MCH lines and telehealth directories',()=>{
  const rch=searchAustralianClinics('Royal Children');
  assert.ok(rch.some(c=>/Royal Children.*Melbourne/i.test(c.name)));
  const mch=searchAustralianClinics('mch',{suburb:'victoria'});
  assert.ok(mch.some(c=>c.phone==='13 22 29'));
  const hd=searchAustralianClinics('healthdirect');
  assert.ok(hd.some(c=>c.phone==='1800 022 222'));
});

