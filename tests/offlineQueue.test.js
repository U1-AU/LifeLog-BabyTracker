import assert from 'node:assert/strict';
import test from 'node:test';
import {createOfflineQueue} from '../src/offlineQueue.js';

test('a temporary failure and a concurrent entry leave every unsent draft intact',async()=>{
  const queue=createOfflineQueue();
  queue.bind('fictional-member');
  queue.enqueue({requestId:'first'});
  queue.enqueue({requestId:'second'});
  let completeFirst;
  const wait=new Promise(resolve=>{completeFirst=resolve;});
  const sent=[];
  const work=queue.flush(async body=>{
    sent.push(body.requestId);
    if(body.requestId==='first')await wait;
    else throw Object.assign(Error('Rate limited'),{status:429});
  });
  assert.equal(queue.flush(()=>assert.fail('Parallel flush')),work);
  queue.enqueue({requestId:'third'});
  completeFirst();
  assert.equal((await work).error.status,429);
  assert.deepEqual(sent,['first','second']);
  assert.deepEqual(queue.list().map(body=>body.requestId),['second','third']);
  assert.equal((await queue.flush(async()=>{})).flushed,2);
});

test('changing identity drops old drafts and the capacity limit preserves earlier drafts',()=>{
  const queue=createOfflineQueue();
  queue.bind('first-caregiver');
  for(let i=0;i<50;i++)queue.enqueue({requestId:String(i)});
  assert.throws(()=>queue.enqueue({requestId:'overflow'}),/queue is full/);
  assert.equal(queue.list()[0].requestId,'0');
  queue.bind('second-caregiver');
  assert.equal(queue.list().length,0);
});
