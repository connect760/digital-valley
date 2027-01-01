import * as T from '../lib/three/three.module.js';
/* Original, game-ready procedural art pass. No third-party character likenesses. */
const PI=Math.PI;
export const palette=[
 {shell:0xfff0d5,trim:0xe7a323,base:0x303848,light:0x7df4ff},
 {shell:0xe74044,trim:0xf8a138,base:0x2b233b,light:0xff8040},
 {shell:0x90def9,trim:0xf7fcff,base:0x42769c,light:0xa2f4ff},
 {shell:0x481278,trim:0x332444,base:0x170f24,light:0xbc32ff},
 {shell:0x2b9c79,trim:0xfff0c5,base:0x24534a,light:0x80ffd4},
 {shell:0xff927b,trim:0xfff0df,base:0x855568,light:0xffc0a5},
 {shell:0x244a90,trim:0xe1e7f1,base:0x1c2c51,light:0x66b8ff}
];
const skin=[0xffd5ac,0xe5b07d,0xa97555,0x70412e],hair=[0x784425,0x100c19,0xdb4879,0x9bbce9,0x255d50,0xc66b2d,0x25448a];
export const ceramic=(color,extra={})=>new T.MeshPhysicalMaterial({color,roughness:.29,metalness:.14,clearcoat:.6,clearcoatRoughness:.22,...extra});
export const lightMat=(color,intensity=1.4)=>new T.MeshStandardMaterial({color,roughness:.3,emissive:color,emissiveIntensity:intensity});
export function mesh(parent,geometry,material,x=0,y=0,z=0){let m=new T.Mesh(geometry,material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
export function roundedGeometry(w,h,d,r=.06){r=Math.min(r,w/2,h/2,d/2);const geo=new T.BoxGeometry(w,h,d,5,5,5),p=geo.attributes.position,v=new T.Vector3(),q=new T.Vector3(),half=[w/2-r,h/2-r,d/2-r];for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);q.set(T.MathUtils.clamp(v.x,-half[0],half[0]),T.MathUtils.clamp(v.y,-half[1],half[1]),T.MathUtils.clamp(v.z,-half[2],half[2]));v.sub(q).normalize().multiplyScalar(r).add(q);p.setXYZ(i,v.x,v.y,v.z)}geo.computeVertexNormals();return geo}
export function round(parent,w,h,d,m,x=0,y=0,z=0,r=.06){return mesh(parent,roundedGeometry(w,h,d,r),m,x,y,z)}
export function ellipsoid(parent,rx,ry,rz,m,x=0,y=0,z=0){let b=mesh(parent,new T.SphereGeometry(1,28,20),m,x,y,z);b.scale.set(rx,ry,rz);return b}
export function torus(parent,r,t,m,x=0,y=0,z=0,arc=PI*2){return mesh(parent,new T.TorusGeometry(r,t,12,48,arc),m,x,y,z)}
export function tube(parent,points,r,m){let path=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)));return mesh(parent,new T.TubeGeometry(path,16,r,8,false),m)}
function visor(g,r,x,y,z){const glass=new T.MeshPhysicalMaterial({color:0xc2eeff,transparent:true,opacity:.12,depthWrite:false,roughness:.06,metalness:.05,clearcoat:1,clearcoatRoughness:.02,side:T.FrontSide});let v=ellipsoid(g,r,r,r,glass,x,y,z);v.renderOrder=9;
 // Delicate curved highlights live on the glass, leaving eyes unobstructed.
 const shine=new T.MeshBasicMaterial({color:0xeafcff,transparent:true,opacity:.63,depthWrite:false});let h=torus(g,r*.90,.009,shine,x+.008,y+.012,z+.16,PI*.40);h.rotation.z=.52;h.renderOrder=10;return v}
function eyes(g,headY,faceZ,irisColor,scale=1){const black=ceramic(0x20172c,{roughness:.16}),iris=ceramic(irisColor,{roughness:.21}),white=ceramic(0xfffbf3,{roughness:.25}),spark=new T.MeshBasicMaterial({color:0xffffff});for(let s of [-1,1]){
 const x=s*.143*scale,y=headY+.038*scale;
 ellipsoid(g,.101*scale,.126*scale,.050*scale,white,x,y,faceZ);
 ellipsoid(g,.083*scale,.108*scale,.048*scale,iris,x,y-.006*scale,faceZ+.040*scale);
 ellipsoid(g,.064*scale,.091*scale,.030*scale,black,x,y-.005*scale,faceZ+.077*scale);
 ellipsoid(g,.025*scale,.030*scale,.012*scale,spark,x-.029*scale,y+.036*scale,faceZ+.105*scale);
 ellipsoid(g,.011*scale,.012*scale,.009*scale,spark,x+.030*scale,y-.034*scale,faceZ+.103*scale);
 const brow=tube(g,[[x-.070*scale,y+.143*scale,faceZ-.015*scale],[x,y+.161*scale,faceZ+.005*scale],[x+.066*scale,y+.142*scale,faceZ-.012*scale]],.012*scale,ceramic(0x52333a));brow.castShadow=false;
}}
export function createAstronaut(a=[0,0,0,0],reward=null,equipped=[]){const g=new T.Group(),p=palette[a[0]]??palette[0],shell=ceramic(reward??p.shell),trim=ceramic(p.trim,{metalness:.37}),dark=ceramic(p.base,{roughness:.45}),glow=lightMat(p.light,1.5),face=ceramic(skin[a[2]]??skin[0],{roughness:.46,metalness:0,clearcoat:.1}),hairMat=ceramic(hair[a[1]]??hair[0],{roughness:.4,metalness:0,clearcoat:.2});
 const part=(slot)=>{let q=palette[equipped[slot]]??p;return {shell:ceramic(q.shell),trim:ceramic(q.trim,{metalness:.35}),base:ceramic(q.base,{roughness:.44}),light:lightMat(q.light,1.4)}},helmet=part(0),body=part(1),glove=part(2),boot=part(3),pack=part(4),watch=part(5),legs=part(6),tool=part(7);
 const chest=equipped[1]>=0?body.shell:shell;
 // Short chibi proportions, broad boots, sculpted armour shells.
 round(g,.72,.56,.48,chest,0,1.08,0,.13);round(g,.59,.26,.50,dark,0,.85,.02,.09);round(g,.63,.12,.54,trim,0,.86,.01,.04);
 round(g,.46,.30,.11,body.base,0,1.16,.279,.055);round(g,.34,.17,.08,body.trim,0,1.17,.345,.038);
 let icon=torus(g,.067,.014,glow,0,1.18,.394);icon.rotation.z=-.4;ellipsoid(g,.027,.027,.014,glow,0,1.18,.4);
 for(let s of [-1,1]){round(g,.045,.27,.10,glow,s*.28,1.07,.26,.015);round(g,.17,.16,.11,trim,s*.25,.86,.33,.05)}
 const joints=[];
 for(let s of [-1,1]){
  let leg=new T.Group();leg.position.set(s*.205,.80,0);g.add(leg);
  round(leg,.34,.38,.38,legs.base,0,-.16,0,.09);round(leg,.36,.27,.41,legs.shell,0,-.34,.025,.09);round(leg,.37,.24,.53,boot.shell,0,-.55,.07,.09);round(leg,.39,.07,.54,boot.trim,0,-.69,.07,.025);round(leg,.29,.065,.07,boot.light,0,-.50,.338,.02);round(leg,.25,.14,.055,trim,0,-.25,.24,.045);joints.push(leg);
  let arm=new T.Group();arm.position.set(s*.49,1.30,0);g.add(arm);ellipsoid(arm,.18,.17,.18,shell,0,0,0);round(arm,.30,.29,.33,shell,0,-.15,.006,.085);round(arm,.28,.13,.32,trim,0,-.30,0,.04);round(arm,.28,.19,.31,glove.shell,0,-.44,.02,.08);round(arm,.21,.08,.06,glow,0,-.32,.18,.02);round(arm,.13,.16,.14,glove.trim,-s*.10,-.42,.08,.04);if(s===-1){round(arm,.20,.18,.075,watch.trim,0,-.31,.197,.045);round(arm,.151,.128,.035,watch.light,0,-.31,.244,.025)}if(s===1){round(arm,.12,.23,.27,tool.base,.10,-.45,.13,.04);round(arm,.29,.15,.38,tool.shell,.10,-.43,.30,.06);round(arm,.18,.09,.045,tool.light,.10,-.43,.51,.02)}joints.push(arm)
 }
 let collar=torus(g,.34,.076,helmet.trim,0,1.39,.012);collar.rotation.x=PI/2;let inner=torus(g,.31,.024,helmet.light,0,1.43,.012);inner.rotation.x=PI/2;
 // Full face stays clearly visible inside visor.
 ellipsoid(g,.365,.39,.335,face,0,1.81,.022);
 eyes(g,1.81,.313,0x483155,1);
 ellipsoid(g,.048,.037,.040,face,0,1.79,.350);
 for(let s of [-1,1])ellipsoid(g,.062,.032,.015,ceramic(0xf0a7aa,{transparent:true,opacity:.48}),s*.244,1.725,.268);
 tube(g,[[-.085,1.695,.311],[0,1.666,.342],[.085,1.695,.311]],.012,ceramic(0x85454d,{roughness:.5}));
 ellipsoid(g,.374,.19,.346,hairMat,0,2.045,-.033);
 for(let i=0;i<6;i++){let x=(i-2.5)*.104,h=ellipsoid(g,.10,.155,.12,hairMat,x,2.02-Math.abs(x)*.09,.237);h.rotation.z=(i-3)*.22;if(a[0]===3){h.position.y+=.092;h.rotation.z=-.72+i*.05;h.scale.y=.139}}
 if(a[3]===1){for(let s of [-1,1])ellipsoid(g,.14,.29,.13,hairMat,s*.285,1.83,-.085);ellipsoid(g,.30,.25,.19,hairMat,0,1.76,-.21)}else if(a[3]===2){for(let i=0;i<8;i++)ellipsoid(g,.105,.105,.10,hairMat,Math.sin(i*1.7)*.29,2.10+Math.cos(i*2)*.06,Math.cos(i*1.7)*.23)}
 visor(g,.49,0,1.86,.012);
 for(let s of [-1,1]){ellipsoid(g,.13,.15,.14,helmet.trim,s*.475,1.84,0);ellipsoid(g,.066,.088,.09,dark,s*.572,1.84,0);ellipsoid(g,.027,.067,.071,helmet.light,s*.613,1.84,0)}
 // Back-mounted oxygen/jet unit with layered casings and exhaust rings.
 round(g,.54,.55,.24,pack.shell,0,1.10,-.34,.09);round(g,.38,.33,.10,pack.base,0,1.14,-.49,.06);round(g,.23,.07,.06,pack.light,0,1.22,-.551,.018);
 for(let s of [-1,1]){round(g,.18,.48,.27,pack.trim,s*.306,1.06,-.36,.06);round(g,.12,.30,.08,dark,s*.306,1.10,-.52,.04);let port=torus(g,.072,.024,pack.light,s*.306,.83,-.37);port.rotation.x=PI/2}
 if(a[0]===3)violetExplorer(g,joints,dark,glow,trim);
 g.userData.joints=joints;g.userData.palette=p;return g;
}
function heart(parent,m,x,y,z){const shp=new T.Shape();shp.moveTo(0,-.032);shp.bezierCurveTo(-.07,.02,-.03,.06,0,.025);shp.bezierCurveTo(.03,.06,.07,.02,0,-.032);const h=mesh(parent,new T.ShapeGeometry(shp),m,x,y,z);h.renderOrder=2;return h}
export function createZylo(){let g=new T.Group();const pearl=ceramic(0xcaffed,{iridescence:1,iridescenceIOR:1.35,iridescenceThicknessMinimum:120,iridescenceThicknessMaximum:430,metalness:.18,roughness:.19,clearcoat:1}),pink=ceramic(0xf4bbec),mint=ceramic(0xbef6d9),skinMat=ceramic(0xdaf5e7,{metalness:0,roughness:.34}),glow=lightMat(0xb9ffe8,1.3);
 ellipsoid(g,.26,.25,.23,pearl,0,.24,0);ellipsoid(g,.36,.34,.31,skinMat,0,.61,.015);eyes(g,.62,.28,0xa15c93,1.12);
 for(let s of [-1,1]){ellipsoid(g,.062,.025,.012,pink,s*.245,.535,.257);ellipsoid(g,.11,.16,.105,pearl,s*.275,.25,.01);ellipsoid(g,.145,.12,.165,pearl,s*.14,.09,.065);heart(g,pink,s*.14,.10,.228)}
 tube(g,[[-.045,.53,.311],[0,.51,.335],[.045,.53,.311]],.009,ceramic(0x985a7c));
 let collar=torus(g,.245,.036,glow,0,.38,0);collar.rotation.x=PI/2;
 visor(g,.47,0,.64,0);
 const antenna=tube(g,[[.18,1.04,-.02],[.22,1.15,-.02],[.27,1.21,-.02]],.022,pearl);ellipsoid(g,.065,.07,.065,pink,.27,1.22,-.02);ellipsoid(g,.038,.038,.038,lightMat(0xffb2ec,1.6),.27,1.25,-.02);
 for(let s of [-1,1]){ellipsoid(g,.078,.10,.10,mint,s*.445,.64,0);ellipsoid(g,.03,.052,.06,lightMat(0xf7caff,1.6),s*.51,.64,0)}
 const particles=new T.Group();g.add(particles);
 for(let i=0;i<16;i++){const c=[0xaefbf2,0xf6c5ff,0xffc4da,0xc8ffbd][i%4];let orb=ellipsoid(particles,.018+(i%3)*.007,.018+(i%3)*.007,.018+(i%3)*.007,new T.MeshBasicMaterial({color:c,transparent:true,opacity:.8,depthWrite:false,blending:T.AdditiveBlending}));orb.userData.phase=i*2.399;orb.castShadow=false;}
 g.userData.particles=particles;return g;
}
export function animateZylo(g,t){if(!g?.userData.particles)return;g.userData.particles.children.forEach((o,i)=>{const a=t*.8+o.userData.phase,r=.52+.14*Math.sin(t*1.3+i);o.position.set(Math.cos(a)*r,.33+.42*Math.sin(a*.7+i),Math.sin(a)*r);o.material.opacity=.36+.54*(1+Math.sin(t*2+i))/2})}

export function neonHalo(parent,color,x,y,z,r=1){const h=new T.Group();parent.add(h);h.position.set(x,y,z);for(let i=0;i<3;i++){let m=new T.MeshBasicMaterial({color,transparent:true,opacity:.10/(i+1),blending:T.AdditiveBlending,depthWrite:false});let t=torus(h,r+(i+1)*.07,.035+(i+1)*.04,m);t.castShadow=false;t.renderOrder=2}return h}

export function createPickup(item){const p=palette[item.set],g=new T.Group(),shell=ceramic(p.shell),trim=ceramic(p.trim),dark=ceramic(p.base),gl=lightMat(p.light,1.5);switch(item.slot){
 case 0: visor(g,.27,0,.25,0);{let r=torus(g,.23,.052,trim,0,.09,0);r.rotation.x=PI/2;}for(let i of [-1,1])ellipsoid(g,.06,.09,.09,gl,i*.27,.25,0);break;
 case 1: round(g,.49,.42,.27,shell,0,.26,0,.085);round(g,.28,.14,.06,gl,0,.29,.16,.035);break;
 case 2: for(let i of [-1,1]){round(g,.18,.27,.18,shell,i*.15,.23,0,.07);round(g,.12,.06,.16,gl,i*.15,.10,0,.025)}break;
 case 3: for(let i of [-1,1]){round(g,.21,.18,.34,shell,i*.14,.14,.05,.06);round(g,.22,.05,.35,trim,i*.14,.055,.05,.02)}break;
 case 4: round(g,.36,.44,.22,shell,0,.27,0,.08);for(let i of [-1,1])round(g,.11,.36,.20,gl,i*.21,.25,0,.035);break;
 case 5: round(g,.20,.30,.10,trim,0,.24,0,.035);round(g,.16,.15,.05,gl,0,.26,.075,.025);break;
 case 6: for(let i of [-1,1]){round(g,.18,.40,.21,shell,i*.12,.25,0,.06);round(g,.14,.10,.05,gl,i*.12,.22,.115,.02)}break;
 case 7: round(g,.34,.18,.34,shell,0,.29,.06,.055);round(g,.13,.22,.16,dark,0,.13,-.02,.04);round(g,.18,.07,.05,gl,0,.29,.25,.02);break;
 }return g}
function violetExplorer(g,joints,dark,glow,trim){
 const frames=ceramic(0x180e28,{metalness:.45});
 for(const s of [-1,1]){
   const path=[];
   for(let i=0;i<=48;i++){
     const a=i*PI/24,curve=v=>Math.sign(v)*Math.pow(Math.abs(v),.59);
     const x=.145*s+.131*curve(Math.cos(a));
     path.push([x,1.843+.123*curve(Math.sin(a)),.446-.68*x*x]);
   }
   tube(g,path,.012,frames);
   tube(g,[[s*.272,1.87,.391],[s*.331,1.89,.25],[s*.359,1.86,.03]],.011,frames);
   tube(g,[[s*.06,1.978,.345],[s*.146,2.015,.322],[s*.239,1.991,.256]],.016,frames);
   torus(g,.087,.012,glow,s*.598,1.84,0).rotation.y=PI/2;
   tube(g,[[s*.34,1.26,.205],[s*.29,1.17,.255],[s*.29,1.09,.265],[s*.16,.974,.254]],.014,glow);
   let leg=joints[s<0?0:2],arm=joints[s<0?1:3];
   tube(leg,[[s*.135,-.05,.193],[s*.08,-.15,.204],[s*.08,-.23,.242]],.012,glow);
   round(leg,.385,.025,.545,glow,0,-.65,.069,.012);
   round(leg,.30,.10,.16,dark,0,-.577,.276,.042);
   tube(arm,[[s*.14,0,.116],[s*.095,-.075,.17],[s*.095,-.185,.17]],.012,glow);
   ellipsoid(arm,.19,.082,.195,trim,0,.085,0);
 }
 tube(g,[[-.025,1.86,.445],[0,1.872,.45],[.025,1.86,.445]],.011,frames);
 const orbit=torus(g,.125,.009,glow,0,1.18,.414);
 orbit.scale.y=.22;orbit.rotation.z=.42;
 round(g,.16,.101,.063,dark,0,.86,.304,.022);
 round(g,.093,.044,.015,glow,0,.86,.34,.007);
 // Draped cloth fastens behind the jetpack, with more movement at the hem.
 const cloth=new T.PlaneGeometry(1,1,32,24),pos=cloth.attributes.position;
 function fold(t){
   for(let i=0;i<pos.count;i++){
     const u=(i%33)/16-1,v=Math.floor(i/33)/24;
     pos.setXYZ(i,u*(.27+.34*v)-.31*v*v+.09*v*v*Math.sin(t),
       1.36-v*(1.04-.105*u*u+.03*Math.cos(9*u+t)),
       -.59-.35*v*v+v*(.068*Math.cos(11*u+v*2+t)+.12*Math.sin(4*v-t)));
   }
   pos.needsUpdate=true;cloth.computeVertexNormals();
 }
 fold(0);
 const cape=mesh(g,cloth,new T.MeshStandardMaterial({color:0x6615a8,roughness:.55,side:T.DoubleSide}),0,0,0);
 cape.name='Nova cape';
 for(const s of [-1,1])tube(g,[[s*.23,1.34,-.16],[s*.23,1.39,-.40],[s*.22,1.33,-.59]],.042,trim);
 const hand=joints[1],down=new T.Vector3(0,-1,0),reach=new T.Vector3(.19,.56,.43).normalize();
 const pivot=new T.Group();pivot.position.copy(hand.position);g.add(pivot);pivot.add(hand);hand.position.set(0,0,0);
 const salute=new T.Quaternion().setFromUnitVectors(down,reach);
 const fingers=new T.Group();hand.add(fingers);
 for(let i=0;i<2;i++)round(fingers,.059,.23,.075,dark,i*.066-.033,-.625,0,.029);
 let last=-1;
 cape.onBeforeRender=()=>{
   const t=performance.now()*.001;
   if(t-last<.033)return;
   last=t;fold(t*2);
 };
 // Update before Three computes child transforms. Respect the walking animation.
 const update=g.updateMatrixWorld;
 let start;
 g.updateMatrixWorld=function(force){
   const now=performance.now()*.001;start??=now;
   const phase=(now-start)%9;
   const pose=Math.max(0,Math.min(1,(2.4-phase)*2));
   const amount=Math.abs(hand.rotation.x)<.01?pose:0;
   pivot.quaternion.identity().slerp(salute,amount);
   hand.scale.y=1+amount*.09;fingers.visible=amount>.45;
   update.call(this,force);
 };
}
