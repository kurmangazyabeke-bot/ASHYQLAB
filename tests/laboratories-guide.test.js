import test from 'node:test';
import assert from 'node:assert/strict';
import { labs } from '../src/features/laboratories/catalog.js';
import { models } from '../src/features/laboratories/models.js';
import { guideContent } from '../src/features/laboratories/guide-content.js';
import { lessonGuide,nextAction,predictions } from '../src/features/laboratories/guide.js';
const languages=['kk','ru','en'];
test('Every mechanism explains what it is for and why it is done this way in three languages',()=>{
  assert.deepEqual(Object.keys(guideContent).sort(),Object.keys(models).sort());
  for(const [model,copy] of Object.entries(guideContent))for(const field of ['use','why']){
    assert.equal(copy[field].length,3,model);assert.equal(new Set(copy[field]).size,3,model);
    for(const line of copy[field])assert.ok(line.length>25,model+': '+line);
  }
});
test('Every experiment has a complete guide and a first step',()=>{
  const state={hypothesis:'',conclusion:'',quiz:{passed:false},samples:[],parameters:{},time:0};
  for(const lab of labs.filter(lab=>lab.model!=='language'))for(const lang of languages){
    const guide=lessonGuide(lab,lang);for(const field of ['question','use','why','change'])assert.ok(guide[field]?.length>10,lab.id+' '+field);
    assert.equal(nextAction(lab,state,{},lang).step,1);assert.ok([0,3].includes(predictions(lab,lang).length));
  }
});
