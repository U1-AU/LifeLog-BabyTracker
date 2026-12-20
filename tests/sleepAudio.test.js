import test from 'node:test';
import assert from 'node:assert/strict';
import {createLoop,volumeGain} from '../src/sleepAudio.js';

test('all ten loops have audible energy, headroom and quiet seams',()=>{
  const context={sampleRate:44100,createBuffer(_,n){
    const samples=new Float32Array(n);
    return {getChannelData:()=>samples};
  }};
  for(const id of ['white','pink','brown','shush','rain','ocean','forest','heartbeat','breath','lullaby']){
    const data=createLoop(context,id).getChannelData(0);
    let peak=0,power=0;
    for(const value of data){peak=Math.max(peak,Math.abs(value));power+=value*value;}
    assert.ok(peak<.81&&Math.sqrt(power/data.length)*volumeGain(15)>.005,id);
    assert.ok(data[0]===0&&data.at(-1)===0);
  }
  assert.equal(volumeGain(0),0);
});
