import test from 'node:test';
import assert from 'node:assert/strict';
import {answer} from '../src/assistant.js';
import {localDay,melbourneMidnightMs} from '../src/domain.js';
import {localRecognition,speakLocal} from '../src/privateVoice.js';

test('assistant splits overnight sleep and excludes other profiles from care totals',()=>{
 const p={id:'a',name:'Sample',kind:'born',date:'2025-01-01'};
 const at=new Date(melbourneMidnightMs(localDay())+15*60000).toISOString();
 const rows=[{id:'nap',type:'sleep',profile:'a',at,value:60},{id:'other',type:'sleep',profile:'b',at,value:50}];
 const yesterday=answer('Summarise sleep yesterday',p,rows);
 assert.match(yesterday.text,/45m/);
 assert.deepEqual(yesterday.recordIds,['nap']);
 assert.match(answer('Summarise sleep today',p,rows).text,/15m/);
});
test('assistant refuses nonlocal dictation and remote voices',()=>{
 assert.equal(localRecognition({SpeechRecognition:class {}}),null);
 assert.equal(localRecognition({SpeechRecognition:class {processLocally=false}}).processLocally,true);
 let sent=false;
 assert.equal(speakLocal('sample',{speechSynthesis:{getVoices:()=>[{lang:'en-AU',localService:false}],speak(){sent=true}}}),false);
 assert.equal(sent,false);
});

test('handoff answer uses the caregiver checkpoint and does not draft uncertain quantities',()=>{
 const p={id:'a',name:'Sample',kind:'born',date:'2025-01-01'};
 const rows=[{id:'old',type:'feed',at:'2026-02-01T00:00:00Z'},{id:'update',type:'feed',at:'2026-02-01T00:01:00Z',recordedAt:'2026-02-01T03:00:00Z'}];
 assert.deepEqual(answer('What changed since my shift?',p,rows,[],[],'2026-02-01T01:00:00Z').recordIds,['update']);
 assert.equal(answer('Should I log 30 or 50 mL?',p,rows).draft,undefined);
});
