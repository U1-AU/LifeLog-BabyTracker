import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Vector3} from 'three';
import {buildModel,disposeModel} from '../src/fetalModel.js';

test('weekly sculptures have depth, change size and release geometry',()=>{
  let previous=0;
  for(const week of [12,20,21,30,40]){
    const model=buildModel(week);
    const size=new Box3().setFromObject(model).getSize(new Vector3());
    assert.ok(size.z>size.x*.25);
    assert.ok(size.y>previous);
    previous=size.y;
    const pending=new Set();
    model.traverse(({geometry,material})=>{
      for(const asset of [geometry,material].filter(Boolean)){
        pending.add(asset);
        asset.addEventListener('dispose',()=>pending.delete(asset));
      }
    });
    disposeModel(model);
    assert.equal(pending.size,0);
  }
});
