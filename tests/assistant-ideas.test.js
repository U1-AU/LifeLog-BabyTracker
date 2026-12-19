import test from 'node:test';
import assert from 'node:assert/strict';
import {assistantIdea,assistantIdeasModel} from '../server/assistantIdeas.js';
import {answer} from '../src/assistant.js';
import {localDay} from '../src/domain.js';

test('local creative adapter sends only a fixed template to the loopback model',async()=>{
  const model=assistantIdeasModel({LIFELOG_LOCAL_IDEAS_MODEL:'qwen2.5:1.5b'});
  const output=await assistantIdea(model,'story',async(url,options)=>{
    assert.equal(url,'http://127.0.0.1:11434/api/generate');
    assert.equal(options.redirect,'error');
    assert.match(JSON.parse(options.body).prompt,/moon and a garden/);
    return Response.json({response:' A moonlit garden. '});
  });
  assert.equal(output,'A moonlit garden.');
  assert.equal(assistantIdeasModel({LIFELOG_LOCAL_IDEAS_MODEL:'fabricated:cloud'}),null);
  await assert.rejects(()=>assistantIdea(model,'my private notes'),{status:400});
});

test('assistant cites weight guidance and excludes archived records from latest weight',()=>{
  const profile={name:'Fictional child',kind:'born',date:localDay()};
  const live={id:'visible',type:'weight',value:3.5,at:new Date(Date.now()-60_000).toISOString()};
  const archived={...live,id:'removed',value:5,at:new Date().toISOString(),archived:true};
  assert.deepEqual(answer('What was the latest weight?',profile,[archived,live]).recordIds,['visible']);
  assert.match(answer('What is the required weight?',profile,[live]).url,/pregnancybirthbaby/);
  assert.match(answer('My baby cannot breathe',profile,[]).text,/000/);
});
