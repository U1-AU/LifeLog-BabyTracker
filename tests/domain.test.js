import test from 'node:test';import assert from 'node:assert/strict';import {profileInfo,localDay,nextDue,DAY,sleepMinutesOnDay} from '../src/domain.js';import {answer,classify} from '../src/assistant.js';import {seed} from '../server/seed.js';import {privateAddress} from '../server/transport.js';
import {weekReference,australianAntenatalWeek} from '../src/pregnancyReference.js';
import {inQuietHours} from '../src/reminderAlerts.js';
import * as T from 'three';
import {buildModel,disposeModel} from '../src/fetalModel.js';
import {lowestKnownPrice,searchAustralianCatalogue} from '../src/australianCatalogue.js';
import {stores} from '../src/retail.js';
import {searchAustralianClinics} from '../src/australianDoctors.js';
import {loadStoryPrefs,saveReadingPosition,saveStoryPrefs,toggleFavourite} from '../src/storyPrefs.js';
import {compareSleepWindows,latestCompletedSleep} from '../src/sleepSummary.js';
import {formatLocalPrice,formatTemp,REGIONS} from '../src/regionConfig.js';
import {tr} from '../src/i18n.js';
import {linkLocalAccount,loadAccountPlan} from '../src/accountPlans.js';
import {computeWidgetStats} from '../src/widgetStats.js';
import {correctedAgeDays,whoReferenceForMeasurement} from '../src/whoGrowth.js';
import {parseNutritionTable} from '../src/nutritionParser.js';
import {evaluateSafetyRisk} from '../src/safetyAlerts.js';
import {computeParentStats} from '../src/careStats.js';
import {computeSleepFeedSync} from '../src/sleepSync.js';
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
test('assistant answers newer care record types and sorts upcoming tasks',()=>{
  const p=seed().profiles[0],at=new Date().toISOString();
  const rows=[{id:'med',type:'medication',at,detail:'Recorded by caregiver'},
    {id:'symptom',type:'symptom',at,detail:'Observation only'},
    {id:'old',type:'milestone',at:'2020-01-01T00:00:00.000Z',detail:'Rolled over'}];
  const medication=answer('When was the last medication?',p,rows);
  assert.deepEqual(medication.recordIds,['med']);
  assert.match(medication.text,/Recorded by caregiver/);
  assert.match(answer('How many symptoms today?',p,rows).text,/Symptom · 1 entries/);
  const due=new Date(Date.now()+3600000).toISOString(),later=new Date(Date.now()+7200000).toISOString();
  const upcoming=answer('What is the next task?',p,rows,[
    {id:'later',category:'Task',title:'Later task',due:later},
    {id:'soon',category:'Task',title:'Soon task',due},
  ]);
  assert.equal(upcoming.reminderId,'soon');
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

test('story preferences store favourites, calm view, large text and clamped resume positions locally',()=>{
  const mem=new Map();
  const storage={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v)};
  let prefs=loadStoryPrefs(storage);
  assert.deepEqual(prefs,{favourites:[],positions:{},calmView:false,largeText:false});
  prefs=toggleFavourite(prefs,'frog-and-snail');
  prefs=saveReadingPosition(prefs,'frog-and-snail',3.8);
  prefs=saveReadingPosition(prefs,'koala-hum',-2);
  prefs={...prefs,calmView:true,largeText:true};
  saveStoryPrefs(prefs,storage);
  const loaded=loadStoryPrefs(storage);
  assert.deepEqual(loaded.favourites,['frog-and-snail']);
  assert.deepEqual(loaded.positions,{'frog-and-snail':3});
  assert.equal(loaded.calmView,true);
  assert.equal(loaded.largeText,true);
  assert.deepEqual(toggleFavourite(loaded,'frog-and-snail').favourites,[]);
  assert.deepEqual(saveReadingPosition(loaded,'frog-and-snail',0).positions,{});
});

test('sleep summary computes time since last logged sleep and compares 7-day windows with nap/night split',()=>{
  const now=Date.parse('2026-12-20T03:00:00.000Z'); // 2:00 pm AEDT
  const entries=[
    {type:'sleep',sleepKind:'nap',value:60,at:'2026-12-20T01:30:00.000Z',startedAt:'2026-12-20T00:30:00.000Z'},
    {type:'sleep',sleepKind:'night',value:120,at:'2026-12-19T14:00:00.000Z',startedAt:'2026-12-19T12:00:00.000Z'},
    {type:'sleep',sleepKind:'nap',value:45,at:'2026-12-11T02:00:00.000Z',startedAt:'2026-12-11T01:15:00.000Z'},
    {type:'sleep',sleepKind:'nap',value:90,archived:true,at:'2026-12-20T02:45:00.000Z',startedAt:'2026-12-20T01:15:00.000Z'},
  ];
  const latest=latestCompletedSleep(entries,now);
  assert.equal(latest.awakeMinutes,90);
  assert.equal(latest.entry.at,'2026-12-20T01:30:00.000Z');
  const cmp=compareSleepWindows(entries,'2026-12-20');
  assert.equal(cmp.currentTotal,180);
  assert.equal(cmp.previousTotal,45);
  assert.equal(cmp.deltaMinutes,135);
  assert.equal(cmp.napTotal,60);
  assert.equal(cmp.nightTotal,120);
});

test('multi-country region defaults to Australia and converts currencies, temperatures and UI translations cleanly',()=>{
  assert.equal(REGIONS.AU.currency,'AUD');
  assert.equal(formatLocalPrice(10,'AU'),'$10.00');
  assert.equal(formatTemp(20,'US'),'68°F');
  assert.equal(formatTemp(20,'AU'),'20°C');
  assert.equal(tr('Repeat bottle','fr'),'Répéter biberon');
  assert.equal(tr('Repeat bottle','es'),'Repetir biberón');
  assert.equal(tr('Repeat bottle','en'),'Repeat bottle');
});

test('assistant session memory recalls earlier anxiety concern and links local account cleanly',()=>{
  const p=seed().profiles[0];
  const reply=answer('How can I help my baby sleep?',p,[],[],[{q:'I feel exhausted and anxious'}]);
  assert.match(reply.text,/Holding what you shared earlier in mind/);
  assert.equal(reply.basis,'Session-memory & guidance');
  const linked=linkLocalAccount(loadAccountPlan(),{provider:'apple',email:'Parent@Example.COM',name:'Parent'});
  assert.equal(linked.linkedAccount.provider,'apple');
  assert.equal(linked.linkedAccount.email,'parent@example.com');
  const pDemo=seed().profiles[0];
  const wStats=computeWidgetStats(pDemo,[{type:'feed',value:60,at:new Date().toISOString()}],[],{},Date.now());
  assert.equal(wStats.todayMl,60);
});

test('WHO reference percentile, corrected age, nutrition parser, safety risk, stats & sync work deterministically',()=>{
  assert.equal(correctedAgeDays(70,36),42);
  assert.equal(correctedAgeDays(70,40),70);
  const who=whoReferenceForMeasurement({metric:'weight',value:3.23,chronologicalDays:0,sex:'female',gestationalWeeks:40});
  assert.ok(who&&who.percentile>=45&&who.percentile<=55);
  const parsed=parseNutritionTable('Per 100 mL prepared: Energy 285 kJ Protein 1.45 g Fat, total 3.5 g Carbohydrate 7.3 g');
  assert.deepEqual(parsed,{energy:285,protein:1.45,fat:3.5,carbs:7.3});
  assert.equal(evaluateSafetyRisk('baby is turning blue')?.severity,'critical');
  assert.equal(evaluateSafetyRisk('high fever 39.2')?.severity,'urgent');
  assert.equal(evaluateSafetyRisk('I feel overwhelmed')?.severity,'support');
  const today=localDay();
  const pStats=computeParentStats([{type:'feed',value:120,at:today+'T08:00:00'}],today);
  assert.equal(pStats.totalMl7,120);
  assert.equal(pStats.lowestFeedDay.feedMl,120);
  const sync=computeSleepFeedSync(seed().profiles[0],[],{});
  assert.ok(sync&&sync.guide.minAwakeMin>=40);
});

