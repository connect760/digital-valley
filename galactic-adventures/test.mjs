import assert from 'node:assert/strict';
import {LEVELS,fresh,complete,americaObjective} from './levels.js';
import {EXPLORERS,SLOTS,ITEMS,freshInventory,cleanInventory,pick,equip,levelItems} from './inventory.js';
import {MAX_CREW,accepted,makeCode,safeCode,validMove} from './crew.js';
assert.equal(LEVELS.length,10);
for(let i=0;i<10;i++){
 const l=LEVELS[i],r=fresh(i);
 assert.equal(complete(r),false);
 r.mined=Array.from({length:l.ore},(_,k)=>k);
 r.placed=Array.from({length:l.build},(_,k)=>[k*1.15,.58,3]);
 r.defeated=Array.from({length:l.foes},(_,k)=>k);
 if(i===0){assert.equal(complete(r),false);assert.match(americaObjective(r),/escape pod/);r.walked=true;r.jumped=true;r.scanned=[0,1,2];r.viewed=true}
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
assert.equal(EXPLORERS.length,7);assert.equal(SLOTS.length,8);assert.equal(ITEMS.length,56);assert.equal(LEVELS.flatMap((_,i)=>levelItems(i)).length,56);const inv=freshInventory();assert.equal(equip(inv,0,4),false);assert.ok(pick(inv,32));assert.equal(inv.equipped[0],4);assert.equal(pick(inv,32),false);assert.ok(equip(inv,0,-1));assert.deepEqual(cleanInventory({owned:[32,32,99],equipped:[4,6]}).owned,[32]);assert.ok(validMove([0,0,-45,2,1,[6,3,3,2,...Array(8).fill(-1)]]));assert.equal(validMove([0,0,-45,2,1,[7,3,3,2,...Array(8).fill(-1)]]),false);
console.log('Campaign progression, ZYLO gate, unlock metadata and bounded crew messages: passed.');
