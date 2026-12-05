import assert from 'node:assert/strict';
import {compareStage} from './comparative_ai.mjs';
import {launchSystem,LAUNCH_SYSTEM_EN,LAUNCH_SYSTEM,launchPrompt} from './launch_ai.mjs';

assert.equal(launchSystem({language:'en'}),LAUNCH_SYSTEM_EN);
assert.equal(launchSystem({language:'pl'}),LAUNCH_SYSTEM);
assert.match(launchSystem({language:'en'}),/British English/);
assert.doesNotMatch(launchSystem({language:'en'}),/JSON po polsku/i);
assert.match(launchPrompt({language:'en'}),/^Build a coherent/);
console.log('PASS B017: English Launch uses native English system and user prompts');

let calls=0;
const context={language:'en',project:{answers:{starting_budget:{value:'12000 GBP',informationStatus:'confirmed'}}},market:{region:'Brighton, United Kingdom'},brand:{name:'Brighton Bike Repair'},product:{draft:{name:'Bike repairs'}},finance:{plan:{currency:'GBP'}}};
const result=await compareStage({stage:'launch',context,apiKey:'mock',primaryModel:'mock-primary',secondaryModel:'mock-secondary',reserve:()=>true,
  queryOverrides:{launch:{system:launchSystem,prompt:launchPrompt,query:async()=>{
    calls++;
    if(calls===1)throw Error('Gemini returned invalid weeks[0].dependency');
    if(calls===2)throw Error('HTTP 402: insufficient credits');
    if(calls>3)throw Error('HTTP 402: insufficient credits');
    return {report:{name:'Brighton launch',language:'en',weeks:[{week:1,dependency:'No prerequisites'}]}};
  }}}
});
assert.equal(calls,4); // 2 failed candidates, one automatic rescue, then bounded attempt at second copy
assert.equal(result.report.name,'Brighton launch');
assert.equal(result.review.mode,'single');
assert.equal(result.review.judgeVerified,false);
console.log('PASS B019: failed candidates automatically rescued without client retry, independent judge status remains false');
