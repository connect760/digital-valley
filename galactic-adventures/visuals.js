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
// Cross-sections follow the silhouette from the lower edge to the upper edge.
function forge(parent,mat,sections,x=0,z=0){
 const vertices=[],indices=[],n=32;
 sections.forEach(([y,w,d,offset=0],i)=>{
  for(let k=0;k<n;k++){
   let angle=2*PI*k/n,curve=t=>Math.sign(t)*Math.pow(Math.abs(t),.78);
   vertices.push(w*curve(Math.sin(angle)),y,offset+d*curve(Math.cos(angle)));
   if(i){let a=(i-1)*n+k,b=(i-1)*n+(k+1)%n;indices.push(a,b,a+n,b,b+n,a+n)}
  }
 });
 let end=(sections.length-1)*n;
 for(let i=1;i<n-1;i++)indices.push(0,i+1,i,end,end+i,end+i+1);
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setIndex(indices);geo.computeVertexNormals();
 return mesh(parent,geo,mat,x,0,z);
}
export function createAstronaut(a=[0,0,0,0],reward=null,equipped=[]){
 const g=new T.Group(),p=palette[a[0]]??palette[0],nova=a[0]===3;
 const metal=color=>ceramic(color,{metalness:.48,roughness:.235,clearcoat:.83});
 const part=i=>{let q=palette[equipped[i]]??p;return {shell:metal(q.shell),trim:metal(q.trim),light:lightMat(q.light,2)}};
 const [helmet,body,glove,boot,pack,watch,legs,tool]=Array.from({length:8},(_,i)=>part(i));
 const chest=reward&&!(equipped[1]>=0)?metal(reward):body.shell,trim=body.trim,glow=body.light,dark=ceramic(p.base,{roughness:.62,clearcoat:.09}),steel=metal(0x73677c),joints=[];
 forge(g,dark,[[.94,.13,.095],[1.02,.186,.13],[1.18,.146,.112],[1.38,.203,.142],[1.49,.242,.124],[1.55,.11,.09]]);
 forge(g,chest,[[1.29,.124,.127],[1.32,.184,.148],[1.426,.246,.169],[1.49,.218,.146],[1.536,.125,.116]]);
 for(let i=0;i<3;i++){let y=1.125+i*.058;forge(g,i===2?chest:trim,[[y,.135,.114],[y+.038,.15,.125],[y+.05,.146,.12]])}
 forge(g,trim,[[1.043,.181,.133],[1.053,.19,.14],[1.112,.18,.136],[1.12,.17,.13]]);
 round(g,.108,.068,.036,steel,0,1.08,.144,.012);round(g,.064,.022,.012,glow,0,1.08,.166,.005);
 torus(g,.047,.006,glow,0,1.419,.171);
 let logo=torus(g,.089,.005,glow,0,1.42,.18);logo.scale.y=.21;logo.rotation.z=.42;
 for(let s of [-1,1]){
  tube(g,[[s*.213,1.398,.111],[s*.15,1.348,.154],[s*.109,1.30,.145],[s*.093,1.16,.117]],.007,glow);
  round(g,.073,.093,.067,trim,s*.155,1.079,.09,.012);
  tube(g,[[s*.127,1.515,.105],[s*.183,1.46,.137],[s*.222,1.38,.079]],.017,trim);
  ellipsoid(g,.029,.029,.012,steel,s*.158,1.482,.14);
  ellipsoid(g,.013,.013,.009,glow,s*.158,1.482,.153);
  for(let k=0;k<3;k++)round(g,.039,.013,.024,trim,s*(.148+k*.007),1.18+k*.035,.063,.005);
  round(g,.089,.024,.067,pack.light,s*.133,1.183,-.19,.01);
  let leg=new T.Group();leg.position.set(.098*s,.985,0);leg.rotation.z=s*.105;g.add(leg);
  forge(leg,dark,[[-.87,.062,.068],[-.72,.076,.078],[-.61,.087,.095,-.014],[-.48,.072,.071],[-.405,.083,.089],[-.16,.104,.104],[-.055,.107,.11],[.044,.082,.09]]);
  forge(leg,legs.shell,[[-.334,.048,.032],[-.27,.073,.05],[-.112,.069,.05],[-.075,.051,.038]],s*.052,.052);
  tube(leg,[[s*.078,-.088,.101],[s*.068,-.18,.105],[s*.022,-.24,.104],[s*.021,-.35,.086]],.007,legs.light);
  forge(leg,legs.trim,[[-.48,.05,.031],[-.443,.085,.05],[-.37,.079,.046],[-.352,.05,.026]],0,.076);
  forge(leg,steel,[[-.457,.035,.012],[-.42,.057,.022],[-.381,.051,.018]],0,.111);
  forge(leg,boot.shell,[[-.858,.079,.088],[-.76,.072,.087],[-.56,.094,.102],[-.516,.075,.084]]);
  tube(leg,[[s*.059,-.54,.086],[s*.025,-.62,.102],[s*.025,-.769,.088]],.008,boot.light);
  for(const [y,m] of [[-.98,boot.trim],[-.957,boot.light],[-.94,boot.trim]])forge(leg,m,[[y,.097,.158,.053],[y+.022,.1,.16,.053]]);
  forge(leg,boot.shell,[[-.92,.1,.159,.05],[-.875,.099,.15,.049],[-.835,.085,.105,.018],[-.78,.077,.083]]);
  joints.push(leg);
  let arm=new T.Group();g.add(arm);arm.position.set(.256*s,1.456,0);arm.rotation.z=.19*s;
  forge(arm,dark,[[-.583,.048,.053,.055],[-.43,.068,.073,.031],[-.313,.061,.061],[-.17,.081,.079],[-.041,.086,.086],[.055,.054,.057]]);
  forge(arm,chest,[[-.106,.094,.105],[-.081,.108,.113],[.015,.096,.104],[.062,.061,.072],[.072,.029,.046]]);
  forge(arm,trim,[[-.095,.109,.118],[-.077,.111,.119]]);
  tube(arm,[[s*.085,-.11,.066],[s*.01,-.161,.083],[s*.01,-.25,.073]],.007,glow);
  forge(arm,glove.shell,[[-.552,.061,.066,.05],[-.412,.089,.092,.028],[-.35,.072,.076,.01]]);
  tube(arm,[[s*.053,-.383,.092],[0,-.423,.123],[0,-.521,.119]],.007,glove.light);
  round(arm,.112,.118,.11,dark,0,-.602,.065,.047);
  for(let f=0;f<4;f++)ellipsoid(arm,.015,.044,.027,glove.trim,(f-1.5)*.026,-.657,.087);
  ellipsoid(arm,.027,.046,.031,glove.shell,-s*.048,-.604,.108);
  let device=s<0?watch:tool;
  round(arm,.105,.055,.039,device.trim,0,-.521,.123,.014);round(arm,.075,.026,.013,device.light,0,-.521,.145,.006);
  joints.push(arm);
 }
 round(g,.295,.34,.136,pack.shell,0,1.335,-.17,.054);
 for(let s of [-1,1]){round(g,.096,.31,.127,pack.trim,s*.154,1.335,-.159,.041);round(g,.036,.219,.034,pack.light,s*.154,1.335,-.223,.014)}
 let head=new T.Group();g.add(head);head.scale.setScalar(nova?.46:.78);head.position.y=nova?.91:.46;
 if(nova){
  forge(g,trim,[[1.5,.12,.12],[1.55,.155,.15],[1.59,.15,.14]]);
  for(const sign of [-1,1]){
   const thigh=joints[sign<0?0:2];
   forge(thigh,trim,[[-.263,.11,.114],[-.225,.115,.118]]);
   round(thigh,.058,.052,.027,steel,sign*.076,-.24,.096,.006);
  }
 }
 const gun=new T.Group();joints[3].add(gun);gun.position.set(.014,-.596,.139);
 round(gun,.096,.115,.33,tool.base||dark,0,0,.054,.019);
 round(gun,.109,.066,.235,tool.shell,0,.039,.06,.015);
 for(let sign of [-1,1])round(gun,.008,.013,.18,tool.light,.056*sign,.032,.066,.003);
 torus(gun,.037,.009,tool.light,0,0,.227);
 g.userData.muzzle=gun;
 buildHead(head,a,helmet,dark);
 if(nova)violetExplorer(g,joints,dark,glow,trim,head);
 g.userData.joints=joints;g.userData.palette=p;return g;
}
function buildHead(g,a,helmet,dark){
 const face=ceramic(skin[a[2]]??skin[0],{roughness:.49,metalness:0,clearcoat:.08}),hairMat=ceramic(hair[a[1]]??hair[0],{roughness:.34});
 let collar=torus(g,.34,.076,helmet.trim,0,1.39,.012);collar.rotation.x=PI/2;let inner=torus(g,.31,.024,helmet.light,0,1.43,.012);inner.rotation.x=PI/2;
 // Full face stays clearly visible inside visor.
 ellipsoid(g,.365,.39,.335,face,0,1.81,.022);
 if(a[0]===3){
 for(const sign of [-1,1]){
  const x=sign*.137;
  ellipsoid(g,.075,.039,.024,ceramic(0xffefe1),x,1.84,.335);
  ellipsoid(g,.031,.036,.015,ceramic(0x512819),x,1.84,.354);
  ellipsoid(g,.018,.024,.012,dark,x,1.84,.365);
  ellipsoid(g,.008,.008,.006,lightMat(0xffffff),x-.008,1.852,.375);
  tube(g,[[x-.074,1.837,.35],[x,1.88,.36],[x+.074,1.837,.35]],.006,hairMat);
 }
 ellipsoid(g,.04,.086,.041,face,0,1.806,.35);
 }else eyes(g,1.81,.313,0x483155,1);
 ellipsoid(g,.048,.037,.040,face,0,1.79,.350);
 for(let s of [-1,1])ellipsoid(g,.062,.032,.015,ceramic(0xf0a7aa,{transparent:true,opacity:.48}),s*.244,1.725,.268);
 tube(g,[[-.085,1.695,.311],[0,1.666,.342],[.085,1.695,.311]],.012,ceramic(0x85454d,{roughness:.5}));
 ellipsoid(g,.374,.19,.346,hairMat,0,2.045,-.033);
 for(let i=0;i<6;i++){let x=(i-2.5)*.104,h=ellipsoid(g,.10,.155,.12,hairMat,x,2.02-Math.abs(x)*.09,.237);h.rotation.z=(i-3)*.22;if(a[0]===3){h.position.y+=.092;h.rotation.z=-.72+i*.05;h.scale.y=.139}}
 if(a[3]===1){for(let s of [-1,1])ellipsoid(g,.14,.29,.13,hairMat,s*.285,1.83,-.085);ellipsoid(g,.30,.25,.19,hairMat,0,1.76,-.21)}else if(a[3]===2){for(let i=0;i<8;i++)ellipsoid(g,.105,.105,.10,hairMat,Math.sin(i*1.7)*.29,2.10+Math.cos(i*2)*.06,Math.cos(i*1.7)*.23)}
 if(a[0]===3){
 const canopy=ceramic(0xbd94ee,{transparent:true,opacity:.34,depthWrite:false,side:T.DoubleSide});
 mesh(g,new T.SphereGeometry(.534,48,32,Math.PI,Math.PI),canopy,0,1.86,0);
 mesh(g,new T.SphereGeometry(.536,48,20,0,Math.PI,0,1.11),canopy,0,1.86,0);
 torus(g,.534,.012,helmet.trim,0,1.86,0);
 const lip=torus(g,.48,.009,helmet.trim,0,2.098,0,Math.PI);lip.rotation.x=Math.PI/2;
 }else visor(g,.49,0,1.86,.012);
 for(let s of [-1,1]){ellipsoid(g,.13,.15,.14,helmet.trim,s*.475,1.84,0);ellipsoid(g,.066,.088,.09,dark,s*.572,1.84,0);ellipsoid(g,.027,.067,.071,helmet.light,s*.613,1.84,0)}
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
function violetExplorer(g,joints,dark,glow,trim,head){
 const frames=ceramic(0x180e28,{metalness:.45});
 for(const s of [-1,1]){
   const path=[];
   for(let i=0;i<=48;i++){
     const a=i*PI/24,curve=v=>Math.sign(v)*Math.pow(Math.abs(v),.59);
     const x=.145*s+.131*curve(Math.cos(a));
     path.push([x,1.843+.123*curve(Math.sin(a)),.446-.68*x*x]);
   }
   tube(head,path,.012,frames);
   tube(head,[[s*.272,1.87,.391],[s*.331,1.89,.25],[s*.359,1.86,.03]],.011,frames);
   tube(head,[[s*.06,1.978,.345],[s*.146,2.015,.322],[s*.239,1.991,.256]],.016,frames);
   torus(head,.087,.012,glow,s*.598,1.84,0).rotation.y=PI/2;
 }
 tube(head,[[-.025,1.86,.445],[0,1.872,.45],[.025,1.86,.445]],.011,frames);
 // Draped cloth fastens behind the jetpack, with more movement at the hem.
 const cloth=new T.PlaneGeometry(1,1,32,24),pos=cloth.attributes.position;
 function fold(t){
   for(let i=0;i<pos.count;i++){
     const u=(i%33)/16-1,v=Math.floor(i/33)/24;
     pos.setXYZ(i,u*(.27+.34*v)-.31*v*v+.09*v*v*Math.sin(t),
       1.49-v*(1.04-.105*u*u+.03*Math.cos(9*u+t)),
       -.26-.35*v*v+v*(.068*Math.cos(11*u+v*2+t)+.12*Math.sin(4*v-t)));
   }
   pos.needsUpdate=true;cloth.computeVertexNormals();
 }
 fold(0);
 const cape=mesh(g,cloth,new T.MeshPhysicalMaterial({color:0x570d87,sheen:1,sheenColor:0xd479ff,roughness:.48,side:T.DoubleSide}),0,0,0);
 cape.name='Nova cape';
 for(const s of [-1,1])tube(g,[[s*.18,1.48,-.07],[s*.19,1.51,-.19],[s*.22,1.48,-.26]],.023,trim);
 const hand=joints[1],down=new T.Vector3(0,-1,0),reach=new T.Vector3(.13,.30,.18).normalize();
 const pivot=new T.Group();pivot.position.copy(hand.position);g.add(pivot);hand.rotation.z=0;pivot.add(hand);hand.position.set(0,0,0);
 const salute=new T.Quaternion().setFromUnitVectors(down,reach);
 const fingers=new T.Group();hand.add(fingers);
 for(let i=0;i<2;i++)round(fingers,.028,.117,.034,dark,i*.031-.015,-.708,.082,.029);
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
   hand.scale.y=1-amount*.48;fingers.visible=amount>.45;
   update.call(this,force);
 };
}
