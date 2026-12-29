import * as T from './three/three.module.js';

const $=id=>document.getElementById(id);
const tour=$('tour'),canvas=$('view3d'),menu=$('space'),guide=$('guide');
const tau=Math.PI*2, {sin,cos}=Math;
function createRenderer(){
  try{return new T.WebGLRenderer({canvas,antialias:true});}
  catch(error){
    const notice=document.createElement('p');
    notice.textContent='The 3D walkthrough requires WebGL 2. Enable hardware acceleration or try another browser. The galleries and charter are available below.';
    tour.before(notice);
    throw error;
  }
}
const renderer=createRenderer();
renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
const camera=new T.PerspectiveCamera(68,1,.04,120);
camera.rotation.order='YXZ';
const scene=new T.Scene();
scene.background=new T.Color(0xbbe4f5);
scene.fog=new T.FogExp2(0xfff6e0,.022);
scene.add(new T.HemisphereLight(0xfffaff,0xffdec6,1.65));
const sun=new T.DirectionalLight(0xffedcd,2.1);
sun.position.set(-7,12,6);
scene.add(sun);
const atrium=new T.Group(),shop=new T.Group(),office=new T.Group();
scene.add(atrium,shop,office);
const cream=0xe7d2ac,gold=0xb67b30,wood=0x75432b,ink=0x163f45;
const mats=new Map();
function material(c){
  if(c.isMaterial)return c;
  if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:c===gold?.29:.68,metalness:c===gold?.38:0}));
  return mats.get(c);
}
function put(parent,geo,c,x,y,z){
  const m=new T.Mesh(geo,material(c));
  m.position.set(x,y,z);parent.add(m);return m;
}
const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(1,32,20);
function box(p,c,x,y,z,w,h,d){
  const m=put(p,cube,c,x,y,z);m.scale.set(w,h,d);return m;
}
function cyl(p,c,x,y,z,r,h,top=r){
  return put(p,new T.CylinderGeometry(top,r,h,40),c,x,y,z);
}
function ring(p,x,y,z,r,t,c=gold,arc=tau){
  return put(p,new T.TorusGeometry(r,t,8,64,arc),c,x,y,z);
}
function paint(w,h,draw,lit=true){
  const a=document.createElement('canvas');a.width=w;a.height=h;
  draw(a.getContext('2d'),w,h);
  const map=new T.CanvasTexture(a);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return lit?new T.MeshStandardMaterial({map,roughness:.4}):new T.MeshBasicMaterial({map});
}
function sign(p,label,x,y,z,width){
  const mat=paint(1024,160,(g,w,h)=>{
    g.fillStyle='#113c40';g.fillRect(0,0,w,h);g.strokeStyle='#e6b765';g.lineWidth=5;g.strokeRect(10,10,w-20,h-20);
    g.fillStyle='#fff0cc';g.textAlign='center';g.font='64px Georgia';g.fillText(label,512,101,945);
  },false);
  return put(p,new T.PlaneGeometry(width,width/6.4),mat,x,y,z);
}
const colors=['#217579','#ab4729','#304b83','#954353','#3e6457','#ac6c24','#5a3867','#326077','#8d382a','#15424e'];
function textile(i){
  return paint(512,512,(g,w,h)=>{
    g.fillStyle=colors[i];g.fillRect(0,0,w,h);
    for(let a=-1;a<6;a++)for(let b=-1;b<6;b++){
      g.save();g.translate(128*a+64*(b&1),128*b);g.rotate(Math.PI/4);
      for(let j=0;j<5;j++){
        g.rotate(i%3*.19);g.strokeStyle=['#e9b95d','#fff2d2','#161f34'][j%3];
        g.lineWidth=5;let r=44-j*9;g.strokeRect(-r,-r,r*2,r*2);
      }g.restore();
    }
    for(let j=0;j<512;j+=2){g.fillStyle='#0002';g.fillRect(0,j,512,1);g.fillStyle='#fff2';g.fillRect(j,0,1,512);}
  });
}
const fabrics=colors.map((_,i)=>textile(i));
const floor=paint(1024,1024,(g,w,h)=>{
  g.fillStyle='#e7d7bf';g.fillRect(0,0,w,h);
  for(let j=0;j<16;j++)for(let k=0;k<16;k++){
    g.fillStyle=(j+k)%2?'#d7c6ad':'#f2e6d0';g.fillRect(j*64,k*64,63,63);
  }
  for(let r of [75,81,181,187,351,356,417]){
    g.strokeStyle='#936531';g.lineWidth=3;g.beginPath();g.arc(512,512,r,0,tau);g.stroke();
  }
});
function ground(p,m,size){
  put(p,new T.PlaneGeometry(size,size),m,0,0,0).rotation.x=-Math.PI/2;
}
ground(atrium,floor,32);
const shade=paint(128,128,g=>{
  let gradient=g.createRadialGradient(64,64,0,64,64,64);
  gradient.addColorStop(0,'#27110399');gradient.addColorStop(1,'#27110300');g.fillStyle=gradient;g.fillRect(0,0,128,128);
},false);
shade.transparent=true;shade.depthWrite=false;
function shadow(p,x,y,z,w,d){
  put(p,new T.PlaneGeometry(w,d),shade,x,y+.004,z).rotation.x=-Math.PI/2;
}
function vase(p,x,y,z,s,i){
  const v=new T.Group();p.add(v);v.position.set(x,y,z);v.scale.setScalar(s);
  const points=[[0,0],[.23,0],[.24,.06],[.32,.18],[.38,.39],[.36,.55],[.29,.67],[.16,.77],[.14,.93],[.18,.98],[.18,1],[.13,1],[.11,.85],[.08,.7],[0,.69]];
  const m=put(v,new T.LatheGeometry(points.map(a=>new T.Vector2(...a)),48),fabrics[i],0,0,0);
  for(let [r,h] of [[.18,.99],[.24,.05],[.36,.54]])ring(v,0,h,0,r,.017).rotation.x=Math.PI/2;
  return v;
}
function plant(p,x,z){
  cyl(p,cream,x,.4,z,.32,.8,.48);cyl(p,gold,x,.8,z,.49,.06);
  for(let i=0;i<11;i++){
    const a=i*2.4,h=.5+.24*cos(i*4);
    const leaf=put(p,ball,i%2?0x397341:0x24533b,x+.29*sin(a),1.15+h*.45,z+.29*cos(a));
    leaf.scale.set(.13,h,.055);leaf.rotation.order='YXZ';leaf.rotation.y=a;leaf.rotation.x=.4+i%3*.32;
  }
}
// A stained timber finish shared across counters, beams and display frames.
const timber=paint(512,512,(g,w,h)=>{
  g.fillStyle='#805037';g.fillRect(0,0,w,h);
  for(let j=0;j<680;j++){
    g.strokeStyle=j%3?'#361a0d24':'#ffc88635';
    g.beginPath();
    for(let x=0;x<=512;x+=6)g.lineTo(x,j*.76+sin(j*.03+x*.018)*3+sin(j+x*.032)*.72);
    g.stroke();
  }
});
mats.set(wood,timber);
function link(o,fn){o.userData.activate=fn;return o;}
const bays=[];
function build(names){
  for(let i=0;i<10;i++){
    const a=(i+.5)*tau/10,b=new T.Group();atrium.add(b);bays.push(b);
    b.position.set(-11*sin(a),0,-11*cos(a));b.rotation.y=a;
    const label=(i===9?'Office 01':'S0'+(i+1)+' · '+names[i]);
    menu.add(new Option(label,i));
    const go=()=>enter(i);
    box(b,cream,0,2,-.6,6.94,4,.45);
    box(b,wood,0,.22,-.3,6.92,.44,.25);
    for(const x of [-2,0,2]){
      box(b,gold,x,2.05,-.31,1.65,2.45,.2);
      link(box(b,fabrics[(i+x+10)%10],x,2.05,-.18,1.53,2.32,.08),go);
    }
    link(sign(b,label,0,3.84,.2,5.35),go);
    shadow(b,0,0,1.35,6,3);
    link(box(b,wood,0,.47,1.1,4.5,.94,1.15),go);
    box(b,gold,0,.89,1.1,4.65,.08,1.25);
    box(b,cream,0,.99,1.1,4.7,.13,1.3);
    for(let j=-1;j<=1;j++)link(vase(b,j*1.3,1.06,1.1,j?.75:1.14,(i+j+10)%10),go);
    const x=3.574;
    cyl(b,cream,x,3,-.0,.35,6,.28);
    for(const y of [.15,.4,5.6,5.85])cyl(b,y===.4||y===5.6?gold:cream,x,y,0,.49,.2);
    ring(b,0,6,0,x,.31,cream,Math.PI);
    ring(b,0,6,.28,x,.055,gold,Math.PI);
    plant(b,2.85,1.5);
    const rib=ring(atrium,0,9.55,0,11.1,.085,cream,Math.PI);
    rib.rotation.y=a;
    for(let j=0;j<4;j++){
      const angle=a+j*.157;
      const hill=put(atrium,ball,j%2?0x66885c:0x4e7770,36*sin(angle),-5,36*cos(angle));
      hill.scale.set(10,10+4*sin(i*7+j),9);
    }
  }
}
for(const y of [9.5,9.8,13,16,19]){
  ring(atrium,0,y,0,Math.sqrt(124-(y-9.5)**2),.15,y===9.8?gold:cream).rotation.x=Math.PI/2;
}
shadow(atrium,0,0,0,6,6);
for(const [y,r,c] of [[.1,2.1,cream],[.3,1.85,gold],[.5,1.7,cream],[.7,1.45,ink]])cyl(atrium,c,0,y,0,r,.2);
const globe=put(atrium,ball,fabrics[2],0,2.8,0);globe.scale.setScalar(1.37);
for(let i=0;i<4;i++){const hoop=ring(atrium,0,2.8,0,1.6+i*.11,.035);hoop.rotation.set(i*.5,i*.8,.4);}
for(const room of [shop,office]){
  ground(room,floor,14);
  box(room,cream,0,3,-6.5,14,6,.3);
  box(room,cream,0,3,6.5,14,6,.3);
  for(const side of [-1,1]){
    box(room,wood,side*6.7,3,0,.3,6,14);
    for(let z=-4;z<=4;z+=4){
      box(room,gold,side*6.45,2.9,z,.2,4.2,3.2);
      box(room,fabrics[z+5],side*6.31,2.9,z,.14,4,3);
    }
    plant(room,side*5,-4);
    plant(room,side*5,4);
  }
  box(room,cream,0,6,0,14,.25,14);
  for(let x=-5;x<=5;x+=2)box(room,wood,x,5.8,0,.18,.35,14);
  for(const x of [-3,0,3]){
    const light=new T.PointLight(0xffdfaa,8,6);
    light.position.set(x,3.75,-1);
    room.add(light);
    cyl(room,gold,x,5,0,.025,1.65);
    const lamp=put(room,ball,new T.MeshBasicMaterial({color:0xffefbe}),x,4.25,0);
    lamp.scale.setScalar(.32);
  }
  box(room,fabrics[1],0,.01,1,7,.015,7);
}
function table(p,x,z,w){
  shadow(p,x,.02,z,w+1,3);
  for(const dx of [-1,1])for(const dz of [-1,1])box(p,wood,x+dx*(w/2-.13),.52,z+dz*.61,.16,1,.16);
  box(p,gold,x,.98,z,w,.08,1.5);
  box(p,wood,x,1.08,z,w+.08,.15,1.6);
}
table(office,0,-1,4);
sign(office,'01   /   Private studio',0,3.8,-6.3,6);
box(office,ink,0,1.68,-1,1.5,.93,.09);
sign(office,'DIGITAL VALLEY',0,1.68,-.94,1.35);
box(office,ink,0,1.17,-.58,1.48,.05,.72);
vase(office,1.52,1.16,-1,.64,2);
for(const [x,z,d] of [[0,-2.4,-1],[-1,1,1],[1,1,1]]){
  cyl(office,gold,x,.29,z,.32,.55,.09);
  box(office,ink,x,.59,z,1,.22,.94);
  box(office,ink,x,1.06,z+d*.43,1,1,.18);
}
// Reception seating and a pendant chandelier in the office.
for(const side of [-1,1]){
  const sofa=new T.Group();office.add(sofa);
  sofa.position.set(side*4.55,0,1.65);sofa.rotation.y=-side*Math.PI/2;
  shadow(sofa,0,.02,0,5,2.2);
  box(sofa,wood,0,.24,0,3.65,.33,1.28);
  box(sofa,0xc0a789,0,.83,-.52,3.65,1.02,.32);
  for(const j of [-1,0,1]){
    box(sofa,0xe2ceb0,j*1.07,.52,.12,1.05,.27,1.02);
    box(sofa,0xd7bc96,j*1.07,1,-.22,1.04,.74,.26).rotation.x=-.19;
    if(j)box(sofa,fabrics[side===1?3:4],j*1.2,.96,.1,.57,.56,.18).rotation.z=j*.26;
  }
  for(const j of [-1,1])box(sofa,0xc0a789,j*1.73,.66,0,.25,.74,1.26);
  cyl(office,gold,side*3,.29,1.6,.33,.55,.18);
  cyl(office,cream,side*3,.59,1.6,.56,.07);
  vase(office,side*3,.63,1.6,.47,5);
}
for(let j=0;j<3;j++){
  const r=1.35-.34*j;
  ring(office,0,4.38-j*.27,0,r,.045).rotation.x=Math.PI/2;
  for(let k=0;k<18;k++){
    const a=k*tau/18;
    cyl(office,cream,r*sin(a),4.27-j*.27,r*cos(a),.025,.26);
  }
}

sign(shop,'ATELIER   /   DISPLAY COLLECTION',0,4.5,-6.3,8);
const pieces=[],art=[];
for(let i=0;i<3;i++){
  const x=(i-1)*3.5;
  box(shop,gold,x,2.54,-6.28,2.7,3.1,.12);
  art.push(box(shop,fabrics[i],x,2.54,-6.19,2.55,2.95,.1));
  table(shop,x,-1.5,2.65);
  shadow(shop,x,1.16,-1.5,1.8,1.45);
  let piece;
  if(i===0)piece=vase(shop,x,1.16,-1.5,1.32,1);
  if(i===1){
    piece=new T.Group();shop.add(piece);piece.position.set(x,1.16,-1.5);
    box(piece,wood,0,.8,0,1.53,1.6,.14);
    box(piece,gold,0,.8,.08,1.48,1.55,.05);
    box(piece,fabrics[3],0,.8,.12,1.32,1.4,.04);
  }
  if(i===2){
    piece=new T.Group();shop.add(piece);piece.position.set(x,1.16,-1.5);
    cyl(piece,gold,0,.06,0,.46,.12);
    cyl(piece,wood,0,.5,0,.08,.95);
    cyl(piece,fabrics[5],0,1.02,0,.65,.73,.42);
    for(const [y,r] of [[.66,.65],[1.38,.42]])ring(piece,0,y,0,r,.025).rotation.x=Math.PI/2;
  }
  pieces.push(piece);
  if(i===0)piece.children[0].material.roughness=.22;
  link(piece,()=>inspect(i));
  link(sign(shop,['01 · Ceramic vessel','02 · Woven panel','03 · Table lamp'][i],x,.88,-.68,2.38),()=>inspect(i));
}
let current=atrium,index=0,focus=-1,yaw=0,pitch=0,drag=null,dirty=true;
const keys=new Set(),buttons=()=>[...$('categories').children];
function pose(x,z,angle=0,tilt=0){
  camera.position.set(x,1.83,z);yaw=angle;pitch=tilt;dirty=true;
}
function show(room){
  mapMode(false);current=room;focus=-1;keys.clear();
  for(const r of [shop,atrium,office])r.visible=r===room;
  guide.replaceChildren();
  $('action').textContent=room===atrium?'Enter':'Exit';
}
function control(text,fn){
  const b=document.createElement('button');b.textContent=text;b.onclick=fn;guide.append(b);
}
const plan=$('plan'),panel=$('facts'),pins=$('pins');
let mapping=false;
const overhead=new T.OrthographicCamera(-16,16,16,-16,.1,90);
overhead.position.set(0,40,0);overhead.up.set(0,0,-1);overhead.lookAt(0,0,0);
const markers=[];
function layout(){
  const w=tour.clientWidth,h=tour.clientHeight;
  const narrow=w<750,area=narrow?w:w-245;
  const size=Math.min(area,h-(narrow?268:105));
  const scale=Math.max(3,size/27),cx=narrow?w/2:w/2+115,cy=narrow?(h-95)/2:h/2+25;
  overhead.left=-cx/scale;overhead.right=(w-cx)/scale;
  overhead.top=cy/scale;overhead.bottom=(cy-h)/scale;
  overhead.updateProjectionMatrix();
  markers.forEach((m,i)=>{
    const a=(i+.5)*tau/10;
    m.button.style.left=cx-10*sin(a)*scale+'px';
    m.button.style.top=cy-10*cos(a)*scale+'px';
  });
}
function choose(i){
  index=i;menu.value=String(i);
  for(const [j,m] of markers.entries()){
    m.tile.material=material(i===j?0x144cae:0xc7a377);
    m.button.setAttribute('aria-pressed',String(i===j));
  }
  panel.replaceChildren();
  const title=document.createElement('strong');
  title.textContent=menu.options[i].text;panel.append(title);
  const note=document.createElement('div');
  note.textContent='Virtual interior · 14 × 14 m · 6 m high';
  panel.append(note);
  const info=document.createElement('div');
  info.textContent=i===9?'Office demo · 1 desk and 3 seats':'Stall demo · 3 product displays';
  panel.append(info);
  const open=document.createElement('button');open.textContent=i===9?'Enter office':'Enter stall';
  open.onclick=()=>enter(i);panel.append(open);
  const enquiry=document.createElement('a');
  enquiry.href='mailto:connect@globalinstituteofpeople.org?subject='+encodeURIComponent($('welcome').textContent+' · '+title.textContent);
  enquiry.textContent='Enquire';panel.append(enquiry);
  dirty=true;
}
function mapMode(enabled){
  mapping=enabled;scene.fog.density=enabled?0:.022;scene.background.set(enabled?0x253f40:0xbbe4f5);for(const child of atrium.children)if(child.position.y===-5)child.visible=!enabled;
  panel.hidden=pins.hidden=!enabled;
  tour.classList.toggle('mapping',enabled);
  for(const item of markers)item.tile.visible=enabled;
  for(const obj of atrium.children)if(obj.geometry?.type==='TorusGeometry'&&obj.position.y>8)obj.visible=!enabled;
  plan.textContent=enabled?'Walk':'Plan';
  if(enabled){layout();choose(+menu.value);}
  dirty=true;
}
function initMap(){
  bays.forEach((bay,i)=>{
    const tile=box(bay,cream,0,4.55,1,5.8,.12,3.6);tile.visible=false;
    const button=document.createElement('button');
    button.textContent=i===9?'O01':'S0'+(i+1);
    button.title=menu.options[i].text;button.onclick=()=>choose(i);
    pins.append(button);link(tile,()=>choose(i));markers.push({tile,button});
  });
  plan.onclick=()=>{if(mapping)home();else{home();mapMode(true);}};
}

function home(){
  $('brand').textContent=$('welcome').textContent+' · 3D';
  show(atrium);pose(0,8.5,0,.09);
  guide.textContent='3D demo · Drag to look · Walk with arrows or WASD · Tap a display or open Plan to select a space.';
}
function enter(i){
  index=i;menu.value=String(i);
  for(const piece of pieces)piece.rotation.y=0;
  show(i===9?office:shop);pose(0,5.1,0,.015);
  $('brand').textContent=menu.selectedOptions[0].text+' · Demo';
  if(i===9){
    guide.textContent='Office 01 · Furnished preview only. ';
  }else{
    art.forEach((a,j)=>a.material=fabrics[(i+j)%10]);
    pieces[0].children[0].material=fabrics[i];
    pieces[1].children[2].material=fabrics[(i+1)%10];
    pieces[2].children[2].material=fabrics[(i+2)%10];
    guide.textContent='Inspect ';
    ['Vase','Textile','Lamp'].forEach((label,j)=>control(label,()=>inspect(j)));
    control('Gallery',()=>{buttons()[index].click();leave('booth');});
  }
  if(i===9)control('Lounge',()=>pose(0,2.8,-1.33,-.13));
  control('Enquire',()=>location.href='mailto:connect@globalinstituteofpeople.org?subject='+encodeURIComponent($('welcome').textContent+' · '+menu.selectedOptions[0].text));
}
function inspect(i){
  enter(index);focus=i;
  pose((i-1)*3.5,camera.aspect<1?1.25:1.04);
  guide.textContent=['Glazed ceramic vessel','Framed woven textile','Patterned table lamp'][i]+' · Demo model · Drag to rotate. ';
  control('Return to stall',()=>enter(index));
}
async function leave(id){
  if(document.fullscreenElement)await document.exitFullscreen();
  $(id).scrollIntoView({block:'center'});
}
link(globe,()=>leave('charter'));
$('home3').onclick=home;
$('action').onclick=()=>current===atrium?enter(+menu.value):home();
menu.onchange=()=>mapping?choose(+menu.value):enter(+menu.value);
$('expand').onclick=()=>document.fullscreenElement?document.exitFullscreen():tour.requestFullscreen();
if(!tour.requestFullscreen)$('expand').hidden=true;
canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId);canvas.focus({preventScroll:true});
  drag={x:e.clientX,y:e.clientY,move:0};
};
canvas.onpointermove=e=>{
  if(!drag||mapping)return;
  const x=e.clientX-drag.x,y=e.clientY-drag.y;
  drag.x=e.clientX;drag.y=e.clientY;drag.move+=Math.abs(x)+Math.abs(y);
  if(focus>=0)pieces[focus].rotation.y+=x*.014;
  else{yaw-=x*.005;pitch=T.MathUtils.clamp(pitch-y*.005,-1.15,1.3);}
  dirty=true;
};
canvas.onpointercancel=()=>drag=null;
canvas.onpointerup=e=>{
  if(!drag)return;
  const tap=drag.move<7;drag=null;
  if(!tap||focus>=0)return;
  const rect=canvas.getBoundingClientRect(),ray=new T.Raycaster();
  ray.setFromCamera({x:2*(e.clientX-rect.left)/rect.width-1,y:1-2*(e.clientY-rect.top)/rect.height},mapping?overhead:camera);
  let node=ray.intersectObject(current,true)[0]?.object;
  while(node&&!node.userData.activate)node=node.parent;
  node?.userData.activate();
};
let stop=0;
const stops=[
  ()=>{home();pose(-5,5,-.58,.09);},
  ()=>{home();mapMode(true);choose(1);},
  ()=>enter(1),()=>inspect(0),()=>enter(9),()=>{enter(9);pose(0,2.8,-1.33,-.13);},
  ()=>home()
];
$('tourNext').onclick=()=>{
  stops[stop]();stop=(stop+1)%stops.length;
  $('tourNext').textContent=stop?'Next '+(stop+1)+'/7':'Tour';
};
const arrows={ArrowUp:'w',ArrowDown:'s',ArrowLeft:'a',ArrowRight:'d'};
window.addEventListener('keydown',e=>{
  if(e.target.matches('select,input,textarea')||tour.getBoundingClientRect().bottom<100)return;
  const key=arrows[e.key]||e.key.toLowerCase();
  if(['w','a','s','d'].includes(key)){e.preventDefault();keys.add(key);}
  if(e.key==='Escape'&&!document.fullscreenElement)focus>=0?enter(index):home();
});
window.addEventListener('keyup',e=>keys.delete(arrows[e.key]||e.key.toLowerCase()));
window.addEventListener('blur',()=>keys.clear());
for(const b of tour.querySelectorAll('[data-m]')){
  b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys.add(b.dataset.m);};
  b.onlostpointercapture=()=>keys.delete(b.dataset.m);
}
let previous=0;
function frame(t){
  const dt=Math.min(.07,(t-previous)/1000);previous=t;
  if(keys.size&&focus>=0){
    pieces[focus].rotation.y+=dt*2*(keys.has('a')||keys.has('w')?1:-1);
    dirty=true;
  }
  if(keys.size&&focus<0&&!mapping){
    const forward=Number(keys.has('w'))-Number(keys.has('s')),side=Number(keys.has('d'))-Number(keys.has('a'));
    const v=camera.position,step=dt*4;
    const valid=(x,z)=>current===atrium?Math.hypot(x,z)<8.75&&Math.hypot(x,z)>2.25:
      Math.max(Math.abs(x),Math.abs(z))<5.87 && (current===office?((Math.abs(x)>2.4||z>1.95||z< -3.25)&&!(Math.abs(x)>3.55&&z>-.5&&z<3.9)&&Math.hypot(Math.abs(x)-3,z-1.6)>.87):
        Math.abs(z+1.5)>1.24||Math.abs(x)>5.24);
    const x=v.x+step*(side*cos(yaw)-forward*sin(yaw)),z=v.z-step*(forward*cos(yaw)+side*sin(yaw));
    if(valid(x,v.z))v.x=x;
    if(valid(v.x,z))v.z=z;
    dirty=true;
  }
  if(dirty){camera.rotation.set(pitch,yaw,0,'YXZ');renderer.render(scene,mapping?overhead:camera);dirty=false;}
  requestAnimationFrame(frame);
}
function resize(){
  if(mapping)layout();
  camera.aspect=tour.clientWidth/tour.clientHeight;
  camera.fov=camera.aspect<1?88:65;
  camera.updateProjectionMatrix();renderer.setSize(tour.clientWidth,tour.clientHeight,false);dirty=true;
}
function start(){
  if(buttons().length!==9)return;
  watcher.disconnect();
  build(buttons().map(b=>b.textContent));
  initMap();
  const planet=$('orb');
  if(planet){
    const updateGlobe=()=>{
      const map=new T.CanvasTexture(planet);
      map.colorSpace=T.SRGBColorSpace;
      const emblem=put(atrium,new T.CircleGeometry(.76,64),new T.MeshBasicMaterial({map}),0,2.8,1.39);
      link(emblem,()=>leave('charter'));
      ring(atrium,0,2.8,1.39,.78,.04);
      dirty=true;
    };
    if(planet.tagName==='IMG'){
      if(planet.naturalWidth)updateGlobe();
      else planet.addEventListener('load',updateGlobe,{once:true});
    }
  }
  tour.hidden=false;document.querySelector('header').hidden=true;
  home();resize();new ResizeObserver(resize).observe(tour);
  canvas.addEventListener('webglcontextlost',()=>{tour.hidden=true;document.querySelector('header').hidden=false;});
  frame(0);
  if(location.hash==='#charter')$('charter').scrollIntoView();
  if(location.hash==='#plan'){mapMode(true);tour.scrollIntoView();}
  if(location.hash==='#showroom'){enter(1);tour.scrollIntoView();}
  if(location.hash==='#office'){enter(9);tour.scrollIntoView();}
}
const watcher=new MutationObserver(start);
watcher.observe($('categories'),{childList:true});start();
