/* Node-only scene and mission integration test. It deliberately mocks WebGL rendering / DOM,
   while using the repository's real Three.js geometries, materials and game logic. */
import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {LEVELS} from './levels.js';
import {EXPLORERS} from './inventory.js';
import {createAstronaut,createZylo} from './visuals.js';

const dir=await mkdtemp(join(tmpdir(),'dv-ga-runtime-'));
try {
 const elements=new Map();
 function makeElement(){return {value:'0',hidden:false,style:{setProperty(){}},dataset:{},children:[],classList:{add(){},remove(){},toggle(){}},setAttribute(){},addEventListener(){},append(...items){this.children.push(...items)},replaceChildren(){this.children=[]},querySelectorAll(){return this.children},requestPointerLock(){},pause(){},play(){return Promise.resolve()},get paused(){return true}}}
 globalThis.document={getElementById(id){if(!elements.has(id))elements.set(id,makeElement());return elements.get(id)},createElement:makeElement,createTextNode(s){return s},querySelectorAll(){return []},addEventListener(){},exitPointerLock(){},head:{append(){}}};
 globalThis.addEventListener=()=>{};globalThis.matchMedia=()=>({matches:false});globalThis.innerWidth=1366;globalThis.innerHeight=768;globalThis.devicePixelRatio=1;
 globalThis.localStorage={getItem(){return null},setItem(){},removeItem(){}};globalThis.window=globalThis;
 const rendererURL=pathToFileURL(join(dir,'mock-three.mjs')).href,threeURL=new URL('../lib/three/three.module.js',import.meta.url).href;
 await writeFile(join(dir,'mock-three.mjs'),`export * from '${threeURL}'; export class WebGLRenderer {shadowMap={};setPixelRatio(){}setSize(){}setAnimationLoop(f){this.loop=f}render(){}}`);
 let source=await readFile(new URL('./game.js',import.meta.url),'utf8');source=source.replace("'../lib/three/three.module.js'",JSON.stringify(rendererURL));
 source=source.replace(/from\s+'(\.\/[^']+)'/g,(_,p)=>'from '+JSON.stringify(new URL(p,import.meta.url).href));
 source+='\nexport {lockOn,hit,begin,mutate,run,actor,crystals,aliens,complete,playing,ended,pet,world,scans,pickups,gear,endOpening,collectGear,step,previewActor};';
 const testURL=pathToFileURL(join(dir,'game-test.mjs'));await writeFile(testURL,source);
 for(const e of EXPLORERS){const avatar=createAstronaut(e.look,null,Array(8).fill(e.look[0]));assert.ok(avatar.children.length>30);assert.equal(avatar.userData.joints.length,4)}
 assert.equal(createZylo().userData.particles.children.length,16);
 const g=await import(testURL.href);
 assert.ok(g.world&&g.actor&&g.previewActor,'3D world and individual preview initialized');
 g.begin();g.endOpening();assert.equal(g.scans.length,3);
 assert.equal(g.aliens.length,6);g.actor.position.set(-6,.1,1);let foe=g.aliens[0];let startX=foe.x;g.step(.04,1);assert.ok(foe.x>startX);g.lockOn();g.hit();await new Promise(resolve=>setTimeout(resolve,255));g.hit();assert.equal(foe.mesh.visible,false);g.begin();g.endOpening();
 const item=g.pickups[0];g.actor.position.set(item.x,item.y,item.z);g.collectGear();assert.ok(g.gear.owned.includes(item.item.id));assert.equal(item.group.visible,false);
 for(let i=0;i<10;i++){
   assert.equal(g.run.level,i);const l=LEVELS[i];
   if(i===0){assert.equal(g.mutate({kind:'walk',level:0},{x:0,z:4}),true);assert.equal(g.mutate({kind:'scan',level:0,id:0},{x:-6,z:3}),true);assert.equal(g.mutate({kind:'jump',level:0},{x:0,z:-9}),true);assert.equal(g.mutate({kind:'scan',level:0,id:1},{x:7,z:-28}),true)}
   for(const c of g.crystals.slice(0,l.ore))assert.equal(g.mutate({kind:'mine',level:i,id:c.id},{x:c.x,z:c.z}),true);
   if(i===0)assert.equal(g.mutate({kind:'scan',level:0,id:2},{x:0,z:-41}),true);
   for(let k=0;k<l.build;k++){const p=i===0?[-2.3+k*4.6,.58,-40.4]:[-6+k*1.15,.58,3];assert.equal(g.mutate({kind:'build',level:i,p},{x:p[0],z:p[2]+3}),true)}
   for(const f of g.aliens){for(let k=1;k<=Math.min(5,2+Math.floor(i/3));k++)assert.equal(g.mutate({kind:'fight',level:i,id:f.id},{x:f.x,z:f.z}),k===Math.min(5,2+Math.floor(i/3)))}
   if(i===4){assert.ok(g.pet);assert.equal(g.complete(g.run),false);assert.equal(g.mutate({kind:'rescue',level:i},{x:0,z:-34}),true)}
   if(i===0){assert.equal(g.complete(g.run),false);assert.equal(g.mutate({kind:'view',level:0},{x:0,z:-70}),true)}
   assert.ok(g.complete(g.run),'stage '+i);assert.equal(g.mutate({kind:'gate',level:i},{x:0,z:i===0?-76:-45}),true);
 }
 assert.ok(g.ended&&g.run.finished&&!g.playing);
 console.log('Seven astronaut builds, ZYLO particle rig, Level 1 scan/repair route, inventory pickup, ten transitions and ending passed (mock renderer).');
}finally{await rm(dir,{recursive:true,force:true})}
