/* Level 1: an original retro-futuristic valley, assembled as interactive 3D geometry. */
import * as T from '../lib/three/three.module.js';
import {ceramic, lightMat, mesh, round, ellipsoid, torus, neonHalo} from './visuals.js';
export const AMERICA={spawn:[0,.10,13],gate:[0,2.2,-76],view:[0,2.2,-70],repair:[0,.12,-41],scans:[{id:0,x:-6,z:3,y:0,title:'Rescue transmitter',detail:'The escape pod is offline. An old rescue signal points deeper into the valley.'},{id:1,x:7,z:-28,y:0,title:'Navigation crystal',detail:'These crystals can power a navigation relay. Collect three with your multi-tool.'},{id:2,x:0,z:-41,y:.12,title:'Starway relay',detail:'The relay needs two construction modules. Place them near the illuminated repair deck.'}],crystals:[[-7,-26],[-4,-33],[5,-25],[8,-34],[-10,-29],[9,-22]]};
const pink=0xff9fbf,teal=0x51e9cf,sun=0xffce71,deep=0x324a76,white=0xfff1d9,lilac=0xb993f3;
const rnd=i=>{let x=Math.sin(i*171.7+3.12)*43758.5453;return x-Math.floor(x)};
function pathTile(parent,x,z,y,c=teal){let m=round(parent,1.1,.045,.34,lightMat(c,.5),x,y+.075,z,.025);m.castShadow=false;return m}
function beacon(parent,x,y,z,color,id){let g=new T.Group();g.position.set(x,y,z);parent.add(g);round(g,1.55,.16,1.55,ceramic(deep),0,.06,0,.12);round(g,.42,.82,.42,ceramic(white),0,.58,0,.10);round(g,.5,.10,.48,ceramic(0xd3a76c,{metalness:.5}),0,.90,0,.04);const core=ellipsoid(g,.28,.28,.28,lightMat(color,1.65),0,1.13,0);const r=torus(g,.44,.045,lightMat(color,1.3),0,1.13,0);r.rotation.x=Math.PI/2;let halo=neonHalo(g,color,0,1.13,0,.49);halo.rotation.x=Math.PI/2;const stem=mesh(g,new T.CylinderGeometry(.035,.035,3.5,8),new T.MeshBasicMaterial({color,transparent:true,opacity:.28,depthWrite:false}),0,2.85,0);stem.castShadow=false;g.userData={scanId:id,core,halo};return g}
function pod(parent){let g=new T.Group();g.position.set(0,0,13);parent.add(g);let shell=ceramic(0xffecd3,{metalness:.22}),trim=ceramic(0xf5ad65,{metalness:.30}),dark=ceramic(0x283e61),glass=new T.MeshPhysicalMaterial({color:0x85def0,transparent:true,opacity:.28,depthWrite:false,roughness:.04,metalness:.15,clearcoat:1});
 // An open capsule, not a cutscene image; no wall blocking the path.
 round(g,5.9,.35,5.6,dark,0,.07,.45,.15);round(g,5.1,.16,4.9,shell,0,.27,.45,.09);
 for(let s of [-1,1]){round(g,.30,2.05,5.5,shell,s*2.55,1.13,.5,.13);round(g,.34,.12,5.05,trim,s*2.4,2.1,.45,.04);round(g,.15,1.07,2.35,glass,s*2.35,1.65,.45,.06);round(g,.20,.08,4.7,lightMat(teal,1),s*2.30,.42,.40,.03);for(let i=0;i<4;i++)round(g,.35,.22,.50,trim,s*2.45,.52,-1.2+i*1.05,.06)}
 round(g,5.0,2.18,.33,shell,0,1.1,3.0,.12);round(g,3.15,1.25,.16,dark,0,1.40,2.75,.10);round(g,2.8,.76,.13,lightMat(0x388eaa,.65),0,1.45,2.65,.06);for(let i=0;i<5;i++){round(g,.30,.055,.04,lightMat(i%2?teal:sun,1),-1+i*.48,1.38,2.56,.015);round(g,.17,.16,.06,ceramic(0xd1edee),-1+i*.48,1.06,2.54,.02)}
 // Rounded escape canopy frame with open front and transparent arched top.
 for(let i=0;i<4;i++){let ring=torus(g,2.44,.13,trim,0,.45,2.65-i*1.28,Math.PI);ring.rotation.z=0;let edge=torus(g,2.25,.035,lightMat(teal,.8),0,.49,2.65-i*1.28,Math.PI);edge.rotation.z=0}
 for(let s of [-1,1]){round(g,.95,.55,1.18,dark,s*1.62,.58,1.93,.12);round(g,.83,1.05,.28,shell,s*1.62,1.06,2.40,.10);round(g,.67,.59,.15,trim,s*1.62,1.06,2.19,.08)}
 // Exterior retro thrusters, warning stripes, open gangway.
 for(let s of [-1,1]){let engine=mesh(g,new T.CylinderGeometry(.40,.62,1.1,16),ceramic(0x777f94,{metalness:.72}),s*2.85,.50,2.22);engine.rotation.x=Math.PI/2;let ring=torus(g,.38,.069,lightMat(0xff7f59,1.4),s*2.85,.5,2.79);}
 for(let i=0;i<5;i++)round(g,.50,.035,.16,lightMat(i%2?sun:teal,.7),-1+i*.50,.13,-2.8,.02);return g}
function tower(parent,x,y,z,h,c){let g=new T.Group();g.position.set(x,y,z);parent.add(g);let shell=ceramic(c,{metalness:.28});round(g,1.75,.30,1.75,ceramic(deep),0,.15,0,.06);round(g,.95,h,1.02,shell,0,h/2,0,.16);for(let i=0;i<3;i++)round(g,.75,.09,1.05,lightMat(teal,.45),0,h*.22+i*h*.22,0,.025);let dome=ellipsoid(g,.69,.42,.69,ceramic(white,{metalness:.25}),0,h+.18,0);const ring=torus(g,.75,.07,lightMat(sun,.9),0,h+.1,0);ring.rotation.x=Math.PI/2;mesh(g,new T.CylinderGeometry(.025,.055,.70,8),shell,0,h+.75,0);ellipsoid(g,.10,.10,.10,lightMat(pink,1.2),0,h+1.1,0);return g}
function canopy(parent,x,z){let g=new T.Group();g.position.set(x,0,z);parent.add(g);let c=ceramic(0xffdfb6,{metalness:.25});for(let s of [-1,1])round(g,.22,2.8,.22,c,s*1.8,1.4,0,.05);let r=torus(g,1.8,.13,c,0,2.6,0,Math.PI);torus(g,1.62,.04,lightMat(teal,1.0),0,2.60,0,Math.PI);return g}
export function buildAmerica(world,addPad){
 // Huge bright islands with faceted rock undersides; safe wide land between short training jumps.
 const islands=[[0,19,104,48,0],[0,-29,96,20,0],[0,-41,12,5,.12],[0,-70,80,16,2.2]];for(let a of islands){addPad(...a);if(a[2]>12)portDeck(world,...a)}
 [[0,-8.3,6,5,.18],[.7,-15.1,6,5,.35],[0,-47,6,5,.50],[-.9,-54,6,5,.95],[.5,-60,6,5,1.4]].forEach((a,i)=>{addPad(a[0],a[1],a[2],a[3],a[4],i===3?.55:null);});
 pod(world);
 skyline(world);
 for(let z=9;z>=-4;z-=1.8)pathTile(world,0,z,0);
 for(let z=-22;z>=-38;z-=2.0)pathTile(world,0,z,0);
 for(let z=-64;z>=-76;z-=1.7)pathTile(world,0,z,2.2,sun);
 canopy(world,0,-4);canopy(world,0,-22);
 // A repaired relay deck with two highly visible module sockets.
 for(let s of [-1,1]){round(world,2.15,.14,2.15,ceramic(0x43566c),s*2.3,.16,-40.4,.14);let r=torus(world,.83,.045,lightMat(sun,1.2),s*2.3,.27,-40.4);r.rotation.x=Math.PI/2;neonHalo(world,sun,s*2.3,.29,-40.4,.90).rotation.x=Math.PI/2}
 // Distant city silhouettes across the horizon, glowing lively valley beneath the route.
 // A panoramic crescent overlook, not an image; clear sightline to the skyline.
 for(let s of [-1,1]){round(world,9,.16,.22,ceramic(white),s*6,2.55,-76.5,.055);for(let j=0;j<5;j++)round(world,.14,.37,.14,ceramic(sun),s*(2+j*2.05),2.4,-76.5,.025)}
 const views=new T.Group();world.add(views);let arch=torus(views,2.0,.14,ceramic(white),0,4.2,-76);torus(views,1.80,.065,lightMat(teal,1.8),0,4.2,-76);neonHalo(views,teal,0,4.2,-76,1.85);
 const scans=AMERICA.scans.map((n,i)=>({...n,mesh:beacon(world,n.x,n.y,n.z,[teal,pink,sun][i],n.id)}));
 return scans;
}
export function animateScans(scans,t,scanned){for(let n of scans){let core=n.mesh.userData.core,halo=n.mesh.userData.halo;core.position.y=1.13+Math.sin(t*1.7+n.id)*.075;halo.rotation.z=t*.4+n.id;core.material.emissiveIntensity=scanned.includes(n.id)?.45:1.5+Math.sin(t*2+n.id)*.38}}
function portDeck(world,x,z,w,d,y){
 const steel=ceramic(0x253449,{metalness:.46,roughness:.36}),ice=lightMat(0x67dfff,1.45),gold=lightMat(0xffaa53,1.35);
 const deck=new T.Group();world.add(deck);deck.position.set(x,y,z);
 const tiles=[],rails=[];
 for(let i=-w/2;i<w/2;i+=4)for(let j=-d/2;j<d/2;j+=4)tiles.push([i+2,.058,j+2]);
 for(let s of [-1,1])for(let k=-d/2+1;k<d/2;k+=2)rails.push([s*4,.077,k]);
 for(const [points,size,mat] of [[tiles,[3.962,.026,3.962],steel],[rails,[.055,.01,1.46],ice]]){
  const batch=new T.InstancedMesh(new T.BoxGeometry(...size),mat,points.length);
  points.forEach((p,i)=>batch.setMatrixAt(i,new T.Matrix4().makeTranslation(...p)));
  batch.receiveShadow=true;deck.add(batch);
 }
 for(let s of [-1,1]){
  for(let radius of [5.5,5.8,7]){
   let orbit=torus(deck,radius,.035,radius===5.8?gold:ice,s*w*.30,.079,0);
   orbit.rotation.x=Math.PI/2;
  }
  for(let k of [-1,1]){
   let mast=new T.Group();deck.add(mast);mast.position.set(s*(w/2+3),-9,k*d*.32);
   round(mast,3,21,3,steel,0,0,0,.43);
   round(mast,.21,16,.21,ice,-s*1.5,2,0,.06);
   round(mast,8,.52,4,steel,-s*2,10,0,.21);
   round(mast,5,.12,3,ice,-s*3,9.68,0,.05);
  }
 }
}
function skyline(world){
 const hull=ceramic(0x425376,{metalness:.44}),light=lightMat(0x87eaff,1.6);
 for(let i=0;i<48;i++){
  let s=i%2?1:-1,x=i<28?s*(59+22*rnd(i)):s*(9+3*(i-28)),z=i<28?42-10*Math.floor(i/2):-110-rnd(i)*22;
  const h=14+36*rnd(i+13),w=3+5*rnd(i+20);
  round(world,w,h,w,hull,x,h/2-13,z,.68);
  round(world,w*.55,6,w*.55,hull,x,h-11,z,.42);
  round(world,.17,h,.17,light,x-s*w*.5,h/2-13,z+w*.35,.05);
  for(let j=0;j<3;j++)round(world,w+.15,.16,w+.15,light,x,h-14-j*1.1,z,.05);
 }
 for(let r of [13,14,15]){const ring=torus(world,r,r===14?.4:.11,r===14?hull:light,-27,18,-101);ring.rotation.y=.42}
 mesh(world,new T.PlaneGeometry(340,340),ceramic(0x0c1930,{metalness:.6}),0,-14,-25).rotation.x=-Math.PI/2;
}
