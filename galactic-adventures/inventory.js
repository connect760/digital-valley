export const EXPLORERS=[
 {name:'Sol',set:'Ivory & gold',look:[0,0,0,0],hex:'#f4c879'},
 {name:'Ember',set:'Crimson & black',look:[1,2,1,1],hex:'#f3534f'},
 {name:'Glacier',set:'Glacier & white',look:[2,3,0,1],hex:'#86dfff'},
 {name:'Nova',set:'Violet & black',look:[3,1,1,0],hex:'#bd8bff'},
 {name:'Verdant',set:'Emerald & cream',look:[4,4,2,1],hex:'#65e9aa'},
 {name:'Aurora',set:'Coral & white',look:[5,5,1,0],hex:'#ff927d'},
 {name:'Orion',set:'Navy & silver',look:[6,6,2,0],hex:'#5aaaff'}
];
export const SLOTS=['Helmet','Body armour','Gloves','Boots','Jetpack','Wrist computer','Leg armour','Multi-tool'];
export const ITEMS=EXPLORERS.flatMap((e,set)=>SLOTS.map((slot,index)=>({id:set*SLOTS.length+index,set,slot:index,name:e.set+' '+slot.toLowerCase(),hex:e.hex})));
export const freshInventory=()=>({owned:[],equipped:Array(SLOTS.length).fill(-1)});
export function cleanInventory(value){let out=freshInventory();if(!value)return out;out.owned=[...new Set(Array.isArray(value.owned)?value.owned.filter(v=>Number.isInteger(v)&&v>=0&&v<ITEMS.length):[])];if(Array.isArray(value.equipped))out.equipped=out.equipped.map((_,i)=>{const set=value.equipped[i],id=set*SLOTS.length+i;return Number.isInteger(set)&&set>=0&&set<EXPLORERS.length&&out.owned.includes(id)?set:-1});return out}
export function pick(inv,id){if(!Number.isInteger(id)||!ITEMS[id]||inv.owned.includes(id))return false;inv.owned.push(id);inv.equipped[ITEMS[id].slot]=ITEMS[id].set;return true}
export function equip(inv,slot,set){if(!Number.isInteger(slot)||slot<0||slot>=SLOTS.length||!Number.isInteger(set)||set< -1||set>=EXPLORERS.length)return false;if(set!==-1&&!inv.owned.includes(set*SLOTS.length+slot))return false;inv.equipped[slot]=set;return true}
export function levelItems(level){return ITEMS.filter((_,i)=>i%10===level)}
