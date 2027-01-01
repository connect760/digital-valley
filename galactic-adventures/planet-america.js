/* Level 1: an original retro-futuristic valley, assembled as interactive 3D geometry. */
import * as T from '../lib/three/three.module.js';
import {ceramic, lightMat, mesh, round, ellipsoid, torus, neonHalo} from './visuals.js';
export const AMERICA={spawn:[0,.10,13],gate:[0,2.2,-76],view:[0,2.2,-70],repair:[0,.12,-41],scans:[{id:0,x:-6,z:3,y:0,title:'Rescue transmitter',detail:'The escape pod is offline. An old rescue signal points deeper into the valley.'},{id:1,x:7,z:-28,y:0,title:'Navigation crystal',detail:'These crystals can power a navigation relay. Collect three with your multi-tool.'},{id:2,x:0,z:-41,y:.12,title:'Starway relay',detail:'The relay needs two construction modules. Place them near the illuminated repair deck.'}],crystals:[[-7,-26],[-4,-33],[5,-25],[8,-34],[-10,-29],[9,-22]]};
const pink=0xff9fbf,teal=0x51e9cf,sun=0xffce71,deep=0x324a76,white=0xfff1d9,lilac=0xb993f3;
const rnd=i=>{let x=Math.sin(i*171.7+3.12)*43758.5453;return x-Math.floor(x)};
function rock(parent,x,z,y,s,i){const m=mesh(parent,new T.DodecahedronGeometry(s,0),ceramic([0x866291,0x5c739f,0x7d92ab,0x426e77][i%4],{roughness:.69,metalness:.04}),x,y+s*.14,z);m.scale.set(1,.85+rnd(i)*.7,.75);m.rotation.set(rnd(i+1),rnd(i+2)*6,0);return m}
function plant(parent,x,y,z,i){let g=new T.Group();g.position.set(x,y,z);g.rotation.y=rnd(i)*6.28;parent.add(g);let c=[teal,pink,0x98e2ff,0xffd17b][i%4],stem=ceramic(0x438f87),leaf=ceramic(c,{emissive:c,emissiveIntensity:.18,roughness:.37});let h=.45+rnd(i+11)*.45;
 mesh(g,new T.CylinderGeometry(.035,.07,h,8),stem,0,h/2,0);
 for(let j=0;j<3;j++){let a=j*2.4,s=.20+rnd(i+j)*.10;let m=ellipsoid(g,s,.10,.09,leaf,Math.sin(a)*.13,h*.50+j*.10,Math.cos(a)*.13);m.rotation.y=a;m.rotation.z=.38}
 ellipsoid(g,.13,.12,.13,lightMat(c,.8),0,h+.06,0);return g}

/* Terrain and foliage are real geometry, not billboards of the concept artwork.
   The main traversal surface stays nearly flat for responsive collision; visible cliffs and valley floor sit below it. */
function surfaceTexture(seed,repeat){const n=128,data=new Uint8Array(n*n*4);for(let y=0;y<n;y++)for(let x=0;x<n;x++){let i=y*n+x,fine=rnd(i+seed*1231),large=.5+.5*Math.sin(x*.11+Math.sin(y*.21)*2)*Math.cos(y*.15),v=Math.round(158+fine*48+large*44);data.set([v,v,v,255],i*4)}const t=new T.DataTexture(data,n,n,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(repeat,repeat);t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t}
function naturalGround(parent,x,z,w,d,y,seed){const geo=new T.PlaneGeometry(w,d,48,40);geo.rotateX(-Math.PI/2);const p=geo.attributes.position,cols=new Float32Array(p.count*3);const forest=new T.Color(0x4e8461),fern=new T.Color(0x92bb6a),sand=new T.Color(0xcda87c),stone=new T.Color(0x657e83),c=new T.Color();
 for(let i=0;i<p.count;i++){let px=p.getX(i),pz=p.getZ(i),n=Math.sin(px*3.1+pz*2.3+seed)*Math.cos(pz*2.8-px*.7+seed);let path=Math.exp(-Math.pow((px-1.3*Math.sin(pz*.26))/2.25,2));p.setY(i,.055+.018*n);c.copy(forest).lerp(fern,(n+1)*.32).lerp(sand,path*.91).lerp(stone,Math.max(0,Math.abs(px)/w*2-.78)*1.2);cols.set([c.r,c.g,c.b],i*3)}geo.setAttribute('color',new T.BufferAttribute(cols,3));geo.computeVertexNormals();
 let tex=surfaceTexture(seed,7);let land=mesh(parent,geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.87,metalness:0,map:tex,bumpMap:tex,bumpScale:.12}),x,y,z);land.castShadow=false;
 // Repeated instanced blade geometry provides dense, inexpensive grass detail.
 const blade=new T.BufferGeometry();blade.setAttribute('position',new T.Float32BufferAttribute([-.055,0,0,.055,0,0,.021,.23,.037,.021,.23,.037,.055,0,0,.080,.06,.017,-.025,0,-.048,.025,0,.045,.060,.18,0],3));blade.computeVertexNormals();
 const count=2600,grass=new T.InstancedMesh(blade,new T.MeshStandardMaterial({color:0xffffff,roughness:.8,side:T.DoubleSide}),count);const o=new T.Object3D();let filled=0;
 for(let i=0;i<count*2&&filled<count;i++){let px=(rnd(i+seed*73)-.5)*w*.95,pz=(rnd(i+seed*101+530)-.5)*d*.95;if(Math.abs(px-1.3*Math.sin(pz*.26))<1.55)continue;let h=.65+rnd(i+seed)*1.8;o.position.set(x+px,y+.057,z+pz);o.rotation.set(0,rnd(i+18)*6.28,0);o.scale.set(.65+rnd(i+8),h,.8);o.updateMatrix();grass.setMatrixAt(filled,o.matrix);c.set([0x4a8067,0x6d9e65,0x9fbb69,0x3d735e,0x8bbe83][i%5]);grass.setColorAt(filled,c);filled++}grass.count=filled;grass.instanceMatrix.needsUpdate=true;if(grass.instanceColor)grass.instanceColor.needsUpdate=true;grass.castShadow=false;grass.receiveShadow=true;parent.add(grass);
}
function valleyBackdrop(parent){const geo=new T.PlaneGeometry(170,175,100,100);geo.rotateX(-Math.PI/2);const p=geo.attributes.position,cs=new Float32Array(p.count*3),c=new T.Color(),v=new T.Color(0x45695f),r=new T.Color(0x7a7770),ridge=new T.Color(0x819291),river=new T.Color(0x448998);
 for(let i=0;i<p.count;i++){let x=p.getX(i),z=p.getZ(i),edge=Math.min(1,Math.max(0,(Math.abs(x)-14)/25)),y=-12+edge*(7+9*Math.sin(x*.09+z*.08)*Math.cos(z*.07)) +2*Math.sin(x*.24+z*.15)*Math.cos(z*.2);const waterLine=7*Math.sin(z*.07)+2*Math.sin(z*.2);let depth=Math.exp(-Math.pow((x-waterLine)/6,2));y-=depth*1.7;p.setY(i,y);c.copy(v).lerp(r,edge*.55).lerp(ridge,Math.abs(Math.sin(x*.1+z*.1))*edge*.4).lerp(river,depth*.65);cs.set([c.r,c.g,c.b],i*3)}geo.setAttribute('color',new T.BufferAttribute(cs,3));geo.computeVertexNormals();let m=mesh(parent,geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.94}),0,0,-25);m.castShadow=false;
 const flow=new T.PlaneGeometry(6,135,16,80);flow.rotateX(-Math.PI/2);const fp=flow.attributes.position;for(let i=0;i<fp.count;i++){let z=fp.getZ(i);fp.setX(i,fp.getX(i)+7*Math.sin(z*.07)+2*Math.sin(z*.2));fp.setY(i,-12.2+.06*Math.sin(z*.6))}flow.computeVertexNormals();let water=mesh(parent,flow,new T.MeshPhysicalMaterial({color:0x68bad0,metalness:.22,roughness:.22,clearcoat:1,transparent:true,opacity:.77}),0,0,-25);water.castShadow=false;
 // Mountains at varying distances form a continuous planetary horizon.
 for(let i=0;i<24;i++){let side=i%2?1:-1,x=side*(47+rnd(i+29)*26),z=-95+rnd(i+11)*145,h=10+rnd(i+23)*19;let mt=mesh(parent,new T.ConeGeometry(10+rnd(i)*13,h,7),ceramic([0x687d88,0x7e8b94,0x7b8793][i%3],{roughness:1,metalness:0}),x,-4+h*.27,z);mt.rotation.y=rnd(i)*6.3;mt.castShadow=false}
}

function mesa(parent,x,z,w,d,y,depth=6){const m=mesh(parent,new T.CylinderGeometry(1,.63,depth,9,1),ceramic(0x617290,{roughness:.85,metalness:0,bumpMap:surfaceTexture(11,4),bumpScale:.28}),x,y-depth/2-.35,z);m.scale.set(w*.50,1,d*.50);m.rotation.y=.38;return m}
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
 const islands=[[0,7,32,24,0],[0,-29,32,20,0],[0,-41,12,5,.12],[0,-70,27,16,2.2]];
 valleyBackdrop(world);for(let [i,a] of islands.entries()){addPad(a[0],a[1],a[2],a[3],a[4]);mesa(world,...a,6);if(i!==2)naturalGround(world,...a,i+4)}
 [[0,-8.3,6,5,.18],[.7,-15.1,6,5,.35],[0,-47,6,5,.50],[-.9,-54,6,5,.95],[.5,-60,6,5,1.4]].forEach((a,i)=>{addPad(a[0],a[1],a[2],a[3],a[4],i===3?.55:null);mesa(world,...a,2.8)});
 pod(world);
 for(let z=9;z>=-4;z-=1.8)pathTile(world,0,z,0);
 for(let z=-22;z>=-38;z-=2.0)pathTile(world,0,z,0);
 for(let z=-64;z>=-76;z-=1.7)pathTile(world,0,z,2.2,sun);
 for(let i=0;i<24;i++){let x=(i%2?1:-1)*(5+rnd(i)*8),z=17-rnd(i+30)*19;plant(world,x,0,z,i)}
 for(let i=0;i<22;i++){let x=(i%2?1:-1)*(4+rnd(i+55)*9),z=-20-rnd(i+50)*17;plant(world,x,0,z,i+50)}
 for(let i=0;i<12;i++){let x=(i%2?1:-1)*(6+rnd(i+70)*6),z=-64-rnd(i+91)*12;plant(world,x,2.2,z,i+90)}
 for(let i=0;i<16;i++){let x=(i%2?1:-1)*(11+rnd(i+7)*3),z=i<8?15-rnd(i)*18:-20-rnd(i)*18;rock(world,x,z,0,.6+rnd(i+8)*.74,i)}
 for(let s of [-1,1]){tower(world,s*13,0,-4,4.6,white);tower(world,s*14,0,-36,5.8,lilac);tower(world,s*10,2.2,-73,6.0,white)}
 canopy(world,0,-4);canopy(world,0,-22);
 // A repaired relay deck with two highly visible module sockets.
 for(let s of [-1,1]){round(world,2.15,.14,2.15,ceramic(0x43566c),s*2.3,.16,-40.4,.14);let r=torus(world,.83,.045,lightMat(sun,1.2),s*2.3,.27,-40.4);r.rotation.x=Math.PI/2;neonHalo(world,sun,s*2.3,.29,-40.4,.90).rotation.x=Math.PI/2}
 // Distant city silhouettes across the horizon, glowing lively valley beneath the route.
 for(let i=0;i<22;i++){let s=i%2?1:-1,x=s*(24+rnd(i)*26),z=-18-rnd(i+8)*66,y=-5,h=3+rnd(i+2)*12;tower(world,x,y,z,h,i%3?0x798bad:0xffd29e)}
 for(let i=0;i<11;i++){let x=(i%2?1:-1)*(18+rnd(i+20)*22),z=-6-rnd(i+11)*70;rock(world,x,z,-7,4+rnd(i+20)*4,i)}
 // A panoramic crescent overlook, not an image; clear sightline to the skyline.
 for(let s of [-1,1]){round(world,9,.16,.22,ceramic(white),s*6,2.55,-76.5,.055);for(let j=0;j<5;j++)round(world,.14,.37,.14,ceramic(sun),s*(2+j*2.05),2.4,-76.5,.025)}
 const views=new T.Group();world.add(views);let arch=torus(views,2.0,.14,ceramic(white),0,4.2,-76);torus(views,1.80,.065,lightMat(teal,1.8),0,4.2,-76);neonHalo(views,teal,0,4.2,-76,1.85);
 const scans=AMERICA.scans.map((n,i)=>({...n,mesh:beacon(world,n.x,n.y,n.z,[teal,pink,sun][i],n.id)}));
 return scans;
}
export function animateScans(scans,t,scanned){for(let n of scans){let core=n.mesh.userData.core,halo=n.mesh.userData.halo;core.position.y=1.13+Math.sin(t*1.7+n.id)*.075;halo.rotation.z=t*.4+n.id;core.material.emissiveIntensity=scanned.includes(n.id)?.45:1.5+Math.sin(t*2+n.id)*.38}}
