import assert from 'node:assert/strict';
import {LEVELS,fresh,complete} from './levels.js';
import {MAX_CREW,accepted,makeCode,safeCode,validMove} from './crew.js';
assert.equal(LEVELS.length,10);
for(let i=0;i<10;i++){
 const l=LEVELS[i],r=fresh(i);
 assert.equal(complete(r),false);
 r.mined=Array.from({length:l.ore},(_,k)=>k);
 r.placed=Array.from({length:l.build},(_,k)=>[k*1.15,.58,3]);
 r.defeated=Array.from({length:l.foes},(_,k)=>k);
 if(i===4){assert.equal(complete(r),false);r.rescued=true}
 assert.equal(complete(r),true);
 assert.ok(l.reward&&l.tool);
}
assert.equal(MAX_CREW,7);
const st=Object.fromEntries(Array.from({length:9},(_,i)=>['00000000-0000-0000-0000-'+String(i).padStart(12,'0'),[{at:i}]]));
assert.equal(accepted(st).length,7);
assert.ok(safeCode(makeCode()));
assert.equal(safeCode('bad-code'),false);
assert.ok(validMove([0,0,-40,2,9]));
assert.equal(validMove([0,0,-40,2,10]),false);
assert.equal(validMove([Infinity,0,0,0,0]),false);
console.log('Campaign progression, ZYLO gate, unlock metadata and bounded crew messages: passed.');
