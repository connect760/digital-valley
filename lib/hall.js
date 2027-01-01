import {district} from './district.js';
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
let frontier,models,fabrics;
const pieces=[],art=[];
const shade=paint(128,128,g=>{
  let gradient=g.createRadialGradient(64,64,0,64,64,64);
  gradient.addColorStop(0,'#27110399');gradient.addColorStop(1,'#27110300');g.fillStyle=gradient;g.fillRect(0,0,128,128);
},false);
shade.transparent=true;shade.depthWrite=false;
function shadow(p,x,y,z,w,d){
  put(p,new T.PlaneGeometry(w,d),shade,x,y+.004,z).rotation.x=-Math.PI/2;
}
function link(o,fn){o.userData.activate=fn;return o;}
const bays=[];
let current=atrium,index=0,focus=-1,yaw=0,pitch=0,drag=null,dirty=true;
const keys=new Set(),buttons=()=>[...$('categories').children];
const districts=[
 ['Technology','62e8ff','AI services','Cloud software','Consumer tech','Automation','Digital studios'],
 ['Fashion','ff90b0','Apparel','Footwear','Jewellery','Bags','Textiles'],
 ['Food & drink','ffac59','Coffee','Bakeries','Specialty foods','Kitchenware','Beverages'],
 ['Home & design','94e1bf','Furniture','Lighting','Interiors','Gardens','Architecture'],
 ['Business','aaadff','Consulting','Marketing','Logistics','Accounting','Recruitment'],
 ['Arts & media','ed9fff','Fine art','Photography','Music','Publishing','Film'],
 ['Travel','56d6ca','Hotels','Destinations','Tours','Luggage','Outdoor gear'],
 ['Wellbeing','ffae91','Fitness','Beauty','Personal care','Sportswear','Leisure'],
 ['Education','ffda76','Courses','Training','Learning tools','Libraries','Career coaching'],
 ['Green living','9adb73','Solar','Electric mobility','Recycling','Smart homes','Sustainable goods']
];
const sectorName=h=>districts[Math.floor((h-1)/50)][2+Math.floor((h-1)%50/10)];
function openHall(h){
 level=activeLevel=Math.floor((h-1)/6);
 aisle((h-1)%6)
}
function venue(){
 const dialog=document.createElement('dialog');dialog.id='venue';tour.append(dialog);
 dialog.innerHTML='<button style="float:right" id="dismissVenue">Close</button><small>PLANET AMERICA　 /　 EXPO DIRECTORY</small><h2>Explore 10 districts</h2><p>50 sectors　 ·　 500 halls　 ·　 10,000 virtual spaces</p><input type="search" placeholder="Find an industry, sector or space number" aria-label="Search the expo"><div class="districts"></div>';
 const grid=dialog.lastChild,query=dialog.querySelector('input');
 $('dismissVenue').onclick=()=>dialog.close();
 const choose=(h)=>{dialog.close();openHall(h)};
 function draw(){
 grid.replaceChildren();
 const term=query.value.trim().toLowerCase();
 if(pearls&&(!term||'pearls luxury handbags clutches'.includes(term))){const b=document.createElement('button');b.textContent='PEARLS · Luxury Handbags · Hall 81 · B01';b.onclick=()=>{dialog.close();openPearls()};grid.append(b);if(term)return;}
 if(/^\d+$/.test(term)&&+term>=1&&+term<=10000){
 const id=+term;
 const b=document.createElement('button');grid.append(b);
 b.textContent='Enter PA-'+String(id).padStart(5,'0')+' · '+sectorName(Math.ceil(id/20));
 b.onclick=()=>{choose(Math.ceil(id/20));openSpace((id-1)%20)};return
 }
 districts.forEach(([name,tone,...sectors],d)=>{
 if(![name,...sectors].join(' ').toLowerCase().includes(term))return;
 const card=document.createElement('article');grid.append(card);card.style.setProperty('--district','#'+tone);
 const head=document.createElement('button');card.append(head);
 head.innerHTML='<small>D'+String(d+1).padStart(2,'0')+'　 /　 1,000 SPACES</small><strong>'+name+' ↗</strong>';
 head.onclick=()=>{dialog.close();aerial();frontier.district(d,sectors,tone,k=>choose(d*50+k*10+1));$('brand').textContent=name+' · 1,000 spaces';guide.textContent='Choose a sector building ';sectors.forEach((s,k)=>control(s,()=>choose(d*50+k*10+1)));dirty=true};
 sectors.forEach((s,k)=>{
 const b=document.createElement('button');card.append(b);b.textContent=s;b.onclick=()=>choose(d*50+k*10+1)
 })
 });
 if(!grid.childElementCount)grid.textContent='Try a sector such as AI services, or a space number from 1 to 10000.'
 }
 query.oninput=draw;draw();
 const b=document.createElement('button');b.id='browseVenue';b.textContent='Districts';$('design3').before(b);b.onclick=()=>dialog.showModal();
 if(location.hash==='#districts')b.click()
}

let escort,hostess,level=0;
let pearlsModule,pearls,pearlsPrevious=null;
const isPearls=(i,n)=>Boolean(pearls&&hallNumber(i)===pearlsModule.PEARLS_HALL&&n===pearlsModule.PEARLS_UNIT);
function restorePearls(){if(!pearlsPrevious)return;pearls.root.visible=false;for(const [o,v] of pearlsPrevious)o.visible=v;pearlsPrevious=null;}
function openPearls(){openHall(pearlsModule.PEARLS_HALL);openSpace(pearlsModule.PEARLS_UNIT-1);}
function openPearlsShop(id){window.open(id?pearlsModule.productURL(id):pearlsModule.PEARLS_SITE,'_blank','noopener,noreferrer');}
function pearlsCollection(){const d=document.createElement('dialog');d.setAttribute('aria-label','PEARLS collection');d.style.cssText='max-width:min(620px,92vw);max-height:80vh;overflow:auto;background:#fffaf3;color:#402f22;padding:24px;border:1px solid #c0a071;border-radius:10px';const title=document.createElement('h2');title.textContent='PEARLS — The collection';d.append(title);const close=document.createElement('button');close.textContent='Close';close.onclick=()=>d.close();d.append(close);for(const [id,name,color,price] of pearlsModule.PEARLS_PRODUCTS){const a=document.createElement('a');a.href=pearlsModule.productURL(id);a.target='_blank';a.rel='noopener noreferrer';a.style.cssText='display:block;padding:13px 0;border-bottom:1px solid #e1d8c9;color:inherit';a.textContent=name+' · '+color+' · USD '+price;d.append(a)}const note=document.createElement('p');note.textContent='Illustrative products and pricing. The demonstration store requires authorized access; no real orders are processed.';d.append(note);tour.append(d);d.addEventListener('close',()=>d.remove(),{once:true});d.showModal();}
function enterPearls(i){restorePearls();index=i;menu.value=String(i);unitNo=pearlsModule.PEARLS_UNIT;show(shop);pearlsPrevious=shop.children.filter(o=>o!==pearls.root).map(o=>[o,o.visible]);for(const [o] of pearlsPrevious)o.visible=false;pearls.root.visible=true;$('style3').hidden=true;scene.fog.density=.004;$('brand').textContent='PA-01601 · H81 · B01 · PEARLS';pose(0,9.8,0,0);pitch=-.015;guide.textContent='PEARLS · Luxury handbags and evening clutches. Tap a display to open its online product page. ';control('Shop collection',pearlsCollection);control('Visit store',()=>openPearlsShop());control('Ask Emma',hostess);control('Main display',()=>{pose(0,9.8);pitch=-.015;});control('Left collection',()=>{pose(-3.8,0,1.35);pitch=-.015;});control('Right collection',()=>{pose(3.8,0,-1.35);pitch=-.015;});control('Return to Hall 81',()=>aisle(i));dirty=true;}
const totalHalls=500;
const hallNumber=(i)=>level*6+i+1;
const spaceNumber=(i,n)=>(hallNumber(i)-1)*20+n;
const spaceLabel=(i,n)=>'PA-'+String(spaceNumber(i,n)).padStart(5,'0')+' · H'+hallNumber(i)+' · '+boothId(n);
function levels(i){
 const select=$('paHall');select.replaceChildren();
 for(let h=i+1;h<=totalHalls;h+=6)select.add(new Option('Hall '+h+' · '+((h-1)*20+1)+'–'+h*20+' · '+sectorName(h),(h-1-i)/6));
 if(hallNumber(i)>totalHalls)level=0;
 select.value=level;
}
function initDirectory(){
 $('design3').textContent='10,000 spaces';
 $('designer').querySelector('p').innerHTML='500 halls · 20 spaces each · 5,694 ft² per space<br>Virtual previews only. Enquire to confirm availability.<label>Hall <select id="paHall"></select></label><label>Find space 1–10,000 <input type="number" id="paSpace" min="1" max="10000"></label><label>Use as <select id="paUse"><option>Stall</option><option>Shop</option><option>Office</option></select></label>';
 $('paHall').onchange=()=>{level=+$('paHall').value;chooseLot(chosen)};
 $('paSpace').onchange=()=>{
 const id=$('paSpace').valueAsNumber;
 if(!Number.isInteger(id)||id<1||id>10000){$('paSpace').reportValidity();return}
 const h=Math.floor((id-1)/20);level=Math.floor(h/6);$('designHall').value=h%6;levels(h%6);chooseLot((id-1)%20+1)
 };
 $('unit3').options.length=1;
 for(let n=1;n<=20;n++)$('unit3').add(new Option(boothId(n)+' · 5,694 ft²',n));
}
const footprint=n=>frontier?[23,23]:[[3,3],[4,3],[6,4],[6,6],[9,6],[10,8]][(n-1)%6];
const boothId=n=>'B'+String(n).padStart(2,'0');
const studio=$('designer');
let chosen=1;
function designKey(i,n){if(frontier)return 'dv-america:'+spaceNumber(i,n);return 'dv-plan:'+profile.slug+':'+i+':'+n;}
function savedDesign(i,n){
  try{return JSON.parse(localStorage.getItem(designKey(i,n))||'null');}catch{return null;}
}
function chooseLot(n){
  chosen=n;
  const i=+$('designHall').value,[w,d]=footprint(n),saved=savedDesign(i,n);
  $('address').textContent=profile.name+' · Hall '+(i+1)+' · '+boothId(n)+' · '+w+' × '+d+' m · '+w*d+' m²';
  if(frontier){
 $('paSpace').value=spaceNumber(i,n);$('paUse').value=saved?.use||'Stall';
 $('address').textContent=spaceLabel(i,n)+' · 23 × 23 m · 5,694 ft²';
 }
  [...$('lots').children].forEach((b,j)=>b.setAttribute('aria-pressed',String(n===j+1)));
  $('designModel').value=saved?.style??String((n-1)%4);
  $('tint').value=saved?.color||frontier?.config.accents[(n-1)%4]||['#a34a2c','#142632','#d1a97e','#f7e8ce'][(n-1)%4];
  $('service').value=saved?.service||'Self design';
  $('brief').value=saved?.brief||'';
}
function initStudio(){
  for(const o of [...menu.options].filter(o=>o.value!=='9'))$('designHall').add(new Option(o.text,o.value));
  for(const o of $('style3').options)$('designModel').add(new Option(o.text,o.value));
  for(let n=1;n<=20;n++){
    const b=document.createElement('button'),[w,d]=footprint(n);
    b.textContent=boothId(n)+' · '+w+'×'+d+' m';
    b.onclick=()=>chooseLot(n);
    $('lots').append(b);
  }
  $('design3').onclick=()=>{
    $('designHall').value=String(+menu.value===9?0:+menu.value);
    if(frontier)levels(+$("designHall").value);
    chooseLot(unitNo||1);studio.showModal();
  };
  const restore=()=>{if(frontier)level=activeLevel};
  studio.oncancel=restore;
  $('closeDesign').onclick=()=>{restore();studio.close()};
  $('designHall').onchange=()=>{if(frontier)levels(+$('designHall').value);chooseLot(chosen)};
  $('applyDesign').onclick=()=>{
    const i=+$('designHall').value;
    if(frontier&&!$('paSpace').reportValidity())return;
    const design={use:$('paUse')?.value,style:$('designModel').value,color:$('tint').value,service:$('service').value,brief:$('brief').value};
    try{localStorage.setItem(designKey(i,chosen),JSON.stringify(design));}catch{}
    studio.close();activeLevel=level;hallIndex=i;unitNo=chosen;if(frontier&&design.use==='Office'){previewOffice(i,chosen);return}enter(i);boothStyle(+design.style);accentDesign(design.color);
  };
  $('requestDesign').onclick=()=>{
    const body=[$('paUse')?.value,$('address').textContent,$('designHall').selectedOptions[0].text,$('designModel').selectedOptions[0].text,$('tint').value,$('service').value,$('brief').value].join('\n');
    location.href='mailto:connect@globalinstituteofpeople.org?subject='+encodeURIComponent('Design enquiry · '+$('address').textContent)+'&body='+encodeURIComponent(body);
  };
}
function accentDesign(color){
  const model=booths[+$('style3').value];
  model.traverse(o=>{
    if(frontier&&!o.userData.tint)return;
    if(!o.isMesh||!o.material.isMeshStandardMaterial||o.material.map||o.material.transparent)return;
    if(!o.userData.original){o.userData.original=o.material;o.material=o.material.clone();}
    o.material.color.copy(o.userData.original.color);
    if(color)o.material.color.set(color);
  });
  dirty=true;
}

const wing=new T.Group(),unitSigns=[],units=[];
scene.add(wing);wing.visible=false;
let hallIndex=0,unitNo=0,activeLevel=0;
function previewOffice(i,n){
 enter(9);unitNo=n;menu.value=i;
 $('brand').textContent=spaceLabel(i,n)+' · Office · 5,694 ft²';
 guide.textContent='Office layout preview ';
 control('Aisle',()=>aisle(i));control('Design',()=>$('design3').click());
 control('Enquire',()=>location.href='mailto:connect@globalinstituteofpeople.org?subject='+encodeURIComponent($('brand').textContent))
}
function openSpace(n){
 unitNo=n+1;
 if(isPearls(hallIndex,unitNo)){enterPearls(hallIndex);return}
 if(savedDesign(hallIndex,n+1)?.use==='Office')previewOffice(hallIndex,n+1);
 else enter(hallIndex)
}
const wingLabels=[];
function aisle(i){
  if(frontier&&hallNumber(i)>totalHalls)level=activeLevel=0;
  hallIndex=i;unitNo=0;show(wing);scene.fog.density=.006;menu.value=String(i);
  frontier?.populateWing(i,frontier?sectorName(hallNumber(i)):'');
 if(pearls)pearls.showFacade(hallNumber(i)===pearlsModule.PEARLS_HALL);
  const label=frontier?sectorName(hallNumber(i)):buttons()[i].textContent;
  $('brand').textContent='Hall '+(frontier?hallNumber(i):i+1)+' · '+label;
  $('action').textContent='Atrium';
  $('unit3').hidden=false;$('unit3').value='';
  pose(0,frontier?140:61,0,.08);
  guide.textContent=frontier?'20 spaces · 5,694 ft² each. ':'126 m aisle · 20 demo stalls. Tap a stand or select a booth. ';
  if(frontier){
 const h=hallNumber(i);
 if(h>1)control('Previous hall',()=>openHall(h-1));
 if(h<500)control('Next hall',()=>openHall(h+1));
 if(pearls&&h===pearlsModule.PEARLS_HALL){control('Enter PEARLS · B01',()=>openSpace(0));$('unit3').options[1].textContent='B01 · PEARLS · 5,694 ft²';}else $('unit3').options[1].textContent='B01 · 5,694 ft²';
 }
  control('Midpoint',()=>pose(0,2));
  control('Far end',()=>pose(0,frontier?-140:-61,Math.PI));
  control('Start',()=>pose(0,frontier?140:61));
  for(const [j,title] of wingLabels.entries())title.visible=j===i;
}
for(let n=1;n<=20;n++)$('unit3').add(new Option(boothId(n)+' · '+footprint(n).join('×')+' m',n));
$('unit3').onchange=()=>{if(+$('unit3').value)units[+$('unit3').value-1].userData.activate();};

let campus,profile,orbit=.32,lift=.57,distance=460,auto=true;

// Interpretive prompts, not attributed works or official representations.
const themes={
  Greek:'Explore the meander in ancient Greek ceramics and the rhythm of a repeating border.',
  Baloch:'Explore geometric embroidery and the use of colour in Baloch needlework.',
  Akan:'Look at the way narrow woven strips come together in Asante kente cloth.',
  Georgian:'Listen for the independent vocal parts in Georgian polyphonic singing.',
  Punjabi:'Explore the play of light on silk thread in phulkari embroidery.',
  Azerbaijani:'Compare the borders and central fields of Azerbaijani carpets.',
  Somali:'Explore the role of alliteration in Somali poetry.',
  'Quechua (Runa)':'Explore the preparation of wool and the work of Andean weavers.',
  Hausa:'Explore indigo dyeing in Kano and the work of the dyers.',
  Kurdish:'Explore the storytelling tradition of dengbêj singers.',
  Tamil:'Explore repetition and symmetry in kolam floor drawings.',
  Uyghur:'Discover the poetry, instruments and dance of muqam.',
  'Sámi':'Explore the materials and practical knowledge of duodji makers.',
  Tibetan:'Explore the weaving of wool rugs on upright looms.',
  Bengali:'Explore the fine cotton weaving of Jamdani makers.',
  Gujarati:'Explore the tied threads and double ikat weaving of Patan patola.',
  Javanese:'Discover the sounds of the gamelan ensemble.',
  Telugu:'Explore the storytelling and hand-painted textiles of Srikalahasti kalamkari.',
  Malay:'Explore the metallic threads of songket weaving.',
  Sindhi:'Explore the successive printing and dyeing stages of ajrak cloth.',
  Persian:'Explore the relationship between garden design, water and shade.',
  Turkish:'Explore the floating colours of ebru paper marbling.',
  'Han Chinese':'Explore the historical relationship between brush calligraphy and painting.',
  'Diné (Navajo)':'Explore the work of wool preparation and weaving on upright looms.',
  Igbo:'Explore the clay building and firing techniques of pottery makers in Ishiagu.',
  Mongol:'Explore the structure of a portable ger and its felt coverings.',
  'Māori':'Explore the preparation of harakeke fibres in raranga weaving.',
  Zulu:'Explore the coiling techniques of ilala palm basket makers.',
  Yoruba:'Explore the resist-dye techniques of adire cloth.',
  Palestinian:'Explore the stitch patterns of tatreez embroidery.',
  Vietnamese:'Explore the materials and layered surfaces of lacquer painting.',
  Portuguese:'Explore the modular patterns and narrative scenes of azulejo tiles.',
  'Afro-Peruvian':'Explore the changing rhythms of the cajón.',
  'Puerto Rican':'Explore the dialogue between dancers and drummers in bomba.'
};
function contextCard(){
  const name=profile.community||profile.name;
  guide.replaceChildren();
  const title=document.createElement('strong');
  title.textContent=profile.community?name+' · '+profile.name:name;
  guide.append(title);
  const note=document.createElement('p');
  note.textContent=[profile.why,profile.value,themes[profile.community]||'What would makers here choose to share? This space awaits community curation.'].filter(Boolean).join(' ');
  guide.append(note);
  guide.append('Original demo architecture. ');
  control('Close',()=>current===campus?aerial():home());
}

function aerial(){
  if(!campus)return;
  show(campus);campus.visible=true;
  camera.far=2500;camera.updateProjectionMatrix();
  if(!frontier){scene.background.set(0x95b1c3);scene.fog.density=.00105;}
  orbit=.4;lift=.67;distance=camera.aspect<1?610:510;auto=false;if(!frontier)sun.intensity=1.15;
  if(frontier){
    orbit=.19;lift=.74;distance=camera.aspect<1?545:416;
  }
  $('brand').textContent=frontier?.config.title||(profile.community||profile.name)+' · Exhibition district';
  $('action').textContent='Enter hall';
  guide.textContent=frontier?'6 wings · Drag to orbit. ':'9 halls · Central dome · Drag to orbit. ';
  control('Atrium',home);
  if(!frontier)control('Community',contextCard);
  control('Closer',()=>{distance=Math.max(145,distance-90);dirty=true;});
  control('Wider',()=>{distance=Math.min(750,distance+90);dirty=true;});
  const orbitButton=control('Orbit',()=>{auto=!auto;orbitButton.textContent=auto?'Pause':'Orbit';dirty=true;});
}
function fly(dt){
  if(auto){orbit+=dt*.09;dirty=true;}
  if(!dirty)return;
  camera.position.set(distance*sin(orbit)*cos(lift),distance*sin(lift),distance*cos(orbit)*cos(lift));
  camera.lookAt(0,14,0);
  frontier?.prepare(camera,current,false);renderer.render(scene,camera);frontier?.positionTags(camera);
  dirty=false;
}
$('city').onclick=aerial;
const booths=[];
const glass=new T.MeshPhysicalMaterial({color:0xddeeff,transparent:true,opacity:.085,depthWrite:false});
function boothStyle(i){
  booths.forEach((group,j)=>group.visible=i===j);
  $('style3').value=String(i);dirty=true;
}
$('style3').onchange=()=>boothStyle(+$('style3').value);

function pose(x,z,angle=0,tilt=0,following=false){
  if(!following&&escort)escort.place(current,x,z);
  if(frontier&&!following&&current!==atrium&&focus<0)tilt=-.19;
  camera.position.set(x,1.83,z);yaw=angle;pitch=tilt;dirty=true;
}
function show(room){
 restorePearls();
  if(room===campus)escort?.place(null);
  if(campus)campus.visible=false;
  wing.visible=false;$('unit3').hidden=true;
  if(room!==shop)unitNo=0;
  sun.intensity=2.1;camera.far=180;camera.updateProjectionMatrix();
  $('style3').hidden=room!==shop;
  mapMode(false);current=room;focus=-1;keys.clear();
  for(const r of [shop,atrium,office,wing])r.visible=r===room;
  frontier?.change(room);
  guide.replaceChildren();
  $('action').textContent=room===atrium?'Enter':'Exit';
}
function control(text,fn){
  const b=document.createElement('button');b.textContent=text;b.onclick=fn;guide.append(b);return b;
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
    const a=(i+.5)*tau/markers.length;
    m.button.style.left=cx-10*sin(a)*scale+'px';
    m.button.style.top=cy-10*cos(a)*scale+'px';
  });
}
function choose(i){
  index=i;menu.value=String(i);
  for(const m of markers){
    const j=m.id;
    m.tile.material=material(frontier?(i===j?0x149fc1:0x2a4c66):(i===j?0x144cae:0xc7a377));
    m.button.setAttribute('aria-pressed',String(i===j));
  }
  panel.replaceChildren();
  const title=document.createElement('strong');
  title.textContent=menu.selectedOptions[0].text;panel.append(title);
  const note=document.createElement('div');
  note.textContent=frontier?'23 × 23 m · 5,694 ft² · Preview':'Virtual interior · 14 × 14 m · 6 m high';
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
  if(frontier)frontier.roof.visible=!enabled;
  panel.hidden=pins.hidden=!enabled;
  tour.classList.toggle('mapping',enabled);
  for(const item of markers){item.tile.visible=enabled;if(frontier)item.tile.position.y=7;}
  for(const obj of atrium.children)if(obj.geometry?.type==='TorusGeometry'&&obj.position.y>8)obj.visible=!enabled;
  plan.textContent=enabled?'Walk':'Plan';
  if(enabled){layout();choose(+menu.value);}
  dirty=true;
}
function initMap(){
  bays.forEach((bay,k)=>{
    const i=frontier&&k===6?9:k;
    const tile=box(bay,cream,0,4.55,1,5.8,.12,3.6);tile.visible=false;
    const button=document.createElement('button');
    button.textContent=i===9?'O01':'S0'+(i+1);
    button.title=menu.options[k].text;button.onclick=()=>choose(i);
    pins.append(button);link(tile,()=>choose(i));markers.push({tile,button,id:i});
  });
  plan.onclick=()=>{if(current===wing){$('design3').click();}else if(mapping)home();else{home();mapMode(true);}};
}

function home(){
  $('brand').textContent=(profile?.community||$('welcome').textContent)+' · 3D';
  show(atrium);pose(0,8.5,0,frontier ? .18 : .09);
  if(frontier)$('brand').textContent='Planet America · Atrium';
  guide.textContent='Drag to look · Walk with arrows or WASD · Tap a display. ';
  if(!frontier)control('Community',contextCard);
  else{control('Ask Emma',hostess);if(pearls)control('Visit PEARLS',openPearls);control('The 20 trees',()=>window.dvGrove?.list());}
}
function enter(i){
 if(isPearls(i,unitNo)){enterPearls(i);return}
 restorePearls();index=i;menu.value=String(i);
  const design=unitNo?savedDesign(i,unitNo):null;
  boothStyle(design?+design.style:unitNo?(unitNo-1)%4:(i+(profile?.no||0))%3);
  accentDesign(design?.color);
  for(const piece of pieces)piece.rotation.y=0;
  show(i===9?office:shop);pose(0,5.1,0,.015);
  $('brand').textContent=(profile?.community||profile?.name)+' · '+menu.selectedOptions[0].text;
  if(i===9){
    if(frontier)control('Ask Emma',hostess);
    else guide.textContent='Office 01 · Furnished preview only. ';
  }else if(frontier){
    models=frontier.select(i,unitNo?sectorName(hallNumber(i)):null);
    guide.textContent='Inspect ';
    models.forEach(([name],j)=>control(name,()=>inspect(j)));
    if(!unitNo){
 control('Sound studio',()=>pose(-13,5.3));
 control('Home collection',()=>pose(13,5.3));
 control('Main display',()=>pose(0,5.1));
 control('Wing',()=>aisle(i));
}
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
  if(unitNo){
    $('brand').textContent+=' · '+boothId(unitNo)+' · '+footprint(unitNo).join('×')+' m';
    if(frontier)$('brand').textContent=spaceLabel(i,unitNo)+' · '+sectorName(hallNumber(i))+' · '+(design?.use||'Stall')+' · 5,694 ft²';
    control('Aisle',()=>aisle(i));
  }
  if(!frontier||i!==9)control('Enquire',()=>location.href='mailto:connect@globalinstituteofpeople.org?subject='+encodeURIComponent($('welcome').textContent+' · '+$('brand').textContent));
}
function inspect(i){
  const style=+$('style3').value;
  enter(index);boothStyle(style);focus=i;
  pose((i-1)*(frontier?.config.booth.spacing??3.5),camera.aspect<1?(frontier?1.65:1.25):1.04);
  if(frontier){
    const [name,code,spec]=models[i];
    guide.textContent='';
    const heading=document.createElement('strong');heading.className='spec';
    heading.textContent=code+' / '+name;
    guide.append(heading,spec+' · Drag to rotate. ');
    control('Ask Emma',hostess);
  }else guide.textContent=['Glazed ceramic vessel','Framed woven textile','Patterned table lamp'][i]+' · Demo model · Drag to rotate. ';
  control('Return to stall',()=>{const n=+$('style3').value;enter(index);boothStyle(n);});
}
async function leave(id){
  if(document.fullscreenElement)await document.exitFullscreen();
  $(id).scrollIntoView({block:'center'});
}

$('home3').onclick=home;
$('action').onclick=()=>current===campus&&+menu.value<9?aisle(+menu.value):current===atrium?enter(+menu.value):home();
menu.onchange=()=>{unitNo=0;const i=+menu.value;if(mapping)choose(i);else if(i<9&&(current===campus||current===wing))aisle(i);else enter(i);};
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
  if(current===campus){orbit-=x*.007;lift=T.MathUtils.clamp(lift+y*.005,.12,1.49);auto=false;}
  else if(focus>=0)pieces[focus].rotation.y+=x*.014;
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
  let node=current===campus ? ray.intersectObjects(frontier?.worldHits||campus.children.filter(o=>o.userData.activate),false)[0]?.object : ray.intersectObject(current,true).find(hit=>{let o=hit.object;while(o){if(!o.visible||o.material?.visible===false||o.material===glass)return false;o=o.parent;}return true;})?.object;
  while(node&&!node.userData.activate)node=node.parent;
  node?.userData.activate();
};
let stop=0;
const stops=[
  ()=>{home();pose(-5,5,-.58,.09);},
  ()=>{home();mapMode(true);choose(1);},()=>aisle(1),
  ()=>enter(1),()=>inspect(0),()=>enter(9),()=>{enter(9);pose(0,2.8,-1.33,-.13);},
  ()=>home()
];
$('tourNext').onclick=()=>{
  stops[stop]();stop=(stop+1)%stops.length;
  $('tourNext').textContent=stop?'Next '+(stop+1)+'/'+stops.length:'Tour';
};
const arrows={ArrowUp:'w',ArrowDown:'s',ArrowLeft:'a',ArrowRight:'d'};
window.addEventListener('keydown',e=>{
  if(tour.querySelector('dialog[open]')||e.target.matches('select,input,textarea')||tour.getBoundingClientRect().bottom<100)return;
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
  if(current===campus){
    if(keys.size){
      orbit+=dt*(keys.has('d')-keys.has('a'));
      distance=T.MathUtils.clamp(distance+dt*170*(keys.has('s')-keys.has('w')),145,750);
      auto=false;dirty=true;
    }
    fly(dt);requestAnimationFrame(frame);return;
  }
  if(keys.size&&focus>=0){
    pieces[focus].rotation.y+=dt*2*(keys.has('a')||keys.has('w')?1:-1);
    dirty=true;
  }
  if(keys.size&&focus<0&&!mapping){
    escort?.stop();
    const forward=Number(keys.has('w'))-Number(keys.has('s')),side=Number(keys.has('d'))-Number(keys.has('a'));
    const v=camera.position,step=dt*(current===wing?(frontier?18:8):4);
    const valid=(x,z)=>current===wing?Math.abs(x)<5.7&&Math.abs(z)<(frontier?143:62):current===atrium?Math.hypot(x,z)<8.75&&Math.hypot(x,z)>2.25&&!frontier?.blocked?.(x,z):
      Math.abs(x)<(frontier?(current===shop&&!unitNo?22:10.7):5.87)&&Math.abs(z)<(frontier?10.7:5.87) && (current===office?((Math.abs(x)>2.4||z>1.95||z< -3.25)&&!(Math.abs(x)>3.55&&z>-.5&&z<3.9)&&Math.hypot(Math.abs(x)-3,z-1.6)>.87):
        pearlsPrevious?!(Math.abs(x)<2.1&&Math.abs(z-5.8)<.9):Math.abs(z+1.5)>1.24||(Math.abs(x)>5.24&&(!frontier||unitNo||Math.abs(Math.abs(x)-13)>4.2)));
    const x=v.x+step*(side*cos(yaw)-forward*sin(yaw)),z=v.z-step*(forward*cos(yaw)+side*sin(yaw));
    if(valid(x,v.z))v.x=x;
    if(valid(v.x,z))v.z=z;
    dirty=true;
  }
  if(escort?.tick(dt,mapping||focus>=0))dirty=true;
  if(dirty){
    camera.rotation.set(pitch,yaw,0,'YXZ');
    const saved=escort?camera.position.clone():null;
    escort?.closeUp();
    frontier?.prepare(camera,current,mapping);
    renderer.render(scene,mapping?overhead:camera);if(saved)camera.position.copy(saved);dirty=false;
  }
  requestAnimationFrame(frame);
}
function resize(){
  if(mapping)layout();
  camera.aspect=tour.clientWidth/tour.clientHeight;
  camera.fov=camera.aspect<1?88:65;
  camera.updateProjectionMatrix();renderer.setSize(tour.clientWidth,tour.clientHeight,false);dirty=true;
}
function classic(){

  fabrics=colors.map((_,i)=>textile(i));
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
  const hallFloor=paint(512,512,(g,w,h)=>{
    g.fillStyle='#c2b39e';g.fillRect(0,0,w,h);
    g.strokeStyle='#84715a';g.strokeRect(0,0,w,h);
    for(let j=0;j<4000;j++){
      g.fillStyle=j%2?'#ffefd917':'#2b1a0612';g.fillRect(Math.random()*512,Math.random()*512,2,2);
    }
  });
  hallFloor.map.wrapS=hallFloor.map.wrapT=T.RepeatWrapping;
  hallFloor.map.repeat.set(29,42);
  put(wing,new T.PlaneGeometry(87,126),hallFloor,0,0,0).rotation.x=-Math.PI/2;
  box(wing,ink,0,.015,0,8,.022,125);
  for(const x of [-4,4])box(wing,gold,x,.035,0,.1,.02,125);
  box(wing,0x25313b,0,14,0,87,.3,126);
  for(const side of [-1,1]){
    box(wing,cream,side*43,7,0,.4,14,126);
    box(wing,cream,0,7,side*63,87,14,.4);
    for(let j=0;j<10;j++){
      const z=54-12*j,n=j*2+(side===1?1:0);
      const unit=new T.Group();wing.add(unit);
      const [width,depth]=footprint(n+1);
      unit.position.set(side*(6+depth/2),0,z);unit.rotation.y=-side*Math.PI/2;
      unit.scale.set(width/9.6,Math.min(1,.6+width*.045),depth/4.8);
      box(wing,0xdebf88,side*(6+depth/2),.04,z,depth,.08,width);
      const style=n%4,c=[0xa34a2c,0x10202f,0xd2ac78,0xf7e8ce][style];
      const light=new T.MeshBasicMaterial({color:[0xffb063,0x97e2ff,0xffefc0,0xffedbd][style]});
      const visit=()=>{unitNo=n+1;enter(hallIndex);};
      unit.userData.activate=visit;
      box(unit,c,0,2.7,-2,9.5,5.4,.32);
      for(const s of [-1,1]){
        box(unit,c,s*4.4,2.65,1.7,.25,5.3,.32);
        box(unit,light,s*4.4,2.65,1.9,.07,5.3,.08);
        box(unit,fabrics[(n+1+(s+1))%10],s*2.25,2.48,-1.76,3.45,4,.16);
      }
      if(style===0){
        for(const x of [-2.2,2.2]){
          ring(unit,x,2.86,1.7,2.2,.22,c,Math.PI);
          ring(unit,x,2.86,1.95,2.2,.05,light,Math.PI);
        }
      }else if(style===1){
        box(unit,c,0,5,0,9.6,.8,4.6);
        box(unit,light,0,4.6,2.3,9.6,.08,.09);
      }else{
        cyl(unit,c,0,4.85,0,3.7,.55);
        ring(unit,0,4.56,0,3.7,.08,light).rotation.x=Math.PI/2;
      }
      box(unit,style===3?0xf7e8ce:wood,0,.64,.7,6,1.28,1.4);
      box(unit,cream,0,1.31,.7,6.1,.12,1.5);
      for(const x of [-1.8,0,1.8])vase(unit,x,1.37,.7,x?1:1.45,(n+3)%10);
      sign(unit,'B'+String(n+1).padStart(2,'0'),0,3.55,2.38,3.6);
      units[n]=unit;
      box(wing,c,side*28,2.55,z,22,5.1,9.5);
      box(wing,cream,side*28,5.3,z,22.5,.4,10);
      if(side===1){
        box(wing,0x413a36,0,13.2,z,87,.55,.55);
        for(let k=-4;k<=4;k++)box(wing,light,k*9,12.87,z,6,.09,.55);
      }
    }
  }
  for(let i=0;i<3;i++){
    const group=new T.Group();shop.add(group);booths.push(group);
    const finish=[0xbf5b39,0x142632,0xe5cca4][i];
    const lit=new T.MeshBasicMaterial({color:i===1?0x9bedff:0xffefbf});
    for(const side of [-1,1]){
      box(group,finish,side*5.65,2.35,-1.4,.48,4.7,.62);
      box(group,lit,side*5.65,2.35,-1.06,.08,4.65,.05);
    }
    if(i===0){
      for(let j=-1;j<=1;j++){
        ring(group,j*3.6,2.76,-1.4,1.77,.18,finish,Math.PI);
        ring(group,j*3.6,2.76,-1.19,1.77,.028,lit,Math.PI);
      }
      for(let x of [-1.8,1.8])cyl(group,finish,x,1.39,-1.4,.16,2.78);
    }else if(i===1){
      box(group,finish,0,4.06,-1.4,11.8,.97,2.2);
      box(group,lit,0,3.6,-.26,11.72,.06,.06);
    }else{
      for(const x of [-3.5,0,3.5]){
        cyl(group,finish,x,3.92,-1.5,1.53,.54);
        for(const y of [3.64,4.2])ring(group,x,y,-1.5,1.54,.058,lit).rotation.x=Math.PI/2;
      }
    }
  }
  const ivory=new T.Group();shop.add(ivory);booths.push(ivory);
  const porcelain=0xf7e8ce,glow=new T.MeshBasicMaterial({color:0xffedbd});
  const lattice=paint(256,512,(g,w,h)=>{
    g.fillStyle='#fff3da';g.fillRect(0,0,w,h);
    g.strokeStyle='#b28845';g.lineWidth=3;
    for(let x=0;x<=w;x+=32)for(let y=0;y<=h;y+=32){
      g.beginPath();g.arc(x,y,22,0,tau);g.stroke();
    }
  });
  for(const side of [-1,1]){
    box(ivory,porcelain,side*5.8,2.64,-2.4,.68,5.28,1.45);
    box(ivory,lattice,side*5.8,2.66,-1.65,.58,5.18,.04);
    box(ivory,glow,side*5.39,2.65,-1.62,.06,5.26,.05);
    const seat=new T.Group();ivory.add(seat);
    seat.position.set(side*1.8,0,-4.42);seat.rotation.y=-side*.48;
    cyl(seat,gold,0,.14,0,.84,.25);
    cyl(seat,porcelain,0,.45,0,.88,.48);
    put(seat,new T.CylinderGeometry(.9,.9,.86,40,1,true,1.7,2.9),new T.MeshStandardMaterial({color:porcelain,side:T.DoubleSide}),0,.98,0);
    box(seat,porcelain,0,1,-.6,1.1,.82,.3);
    box(seat,gold,0,.99,-.38,.53,.53,.15).rotation.z=.6;
    plant(ivory,side*3.6,-4.55);
    for(let j=0;j<3;j++){
      const x=side*(1.65+j*1.64);
      box(ivory,lattice,x,2.55,-5.96,1.49,4.93,.15);
      box(ivory,glow,x+.76,2.55,-5.84,.055,4.94,.1);
    }
  }
  for(const x of [-3.5,0,3.5]){
    box(ivory,porcelain,x,.55,-1.5,2.75,1.1,1.67);
    box(ivory,gold,x,1.09,-1.5,2.82,.11,1.75);
    box(ivory,glow,x,.09,-1.5,2.81,.075,1.74);
    box(ivory,glass,x,2.12,-1.5,2.18,1.92,1.54);
    for(const side of [-1,1])box(ivory,gold,x+side*1.1,2.12,-.74,.023,1.92,.023);
    box(ivory,glow,x,3.08,-1.5,2.24,.035,1.58);
  }
  cyl(ivory,gold,0,.41,-4,.51,.8);
  cyl(ivory,porcelain,0,.84,-4,.86,.09);
  for(let j=0;j<5;j++){
    const halo=ring(ivory,0,2.65,-5.58,.75,.055,j%2?glow:gold);
    halo.scale.y=1.9;halo.rotation.z=(j-2)*.24;
  }

  link(globe,()=>leave('charter'));
    build(buttons().map(b=>b.textContent));
    initMap();initStudio();
    for(const b of buttons())wingLabels.push(sign(wing,b.textContent,0,7.2,-62.5,28));
    campus=district(profile,buttons().map(b=>b.textContent),i=>i<0?home():aisle(i));
    scene.add(campus);
    const seed=[...profile.slug+(profile.community||'')].reduce((a,c)=>Math.imul(a^c.charCodeAt(0),16777619)>>>0,2166136261);
    fabrics.forEach((m,i)=>m.color.setHSL(((seed%360)+i*35)/360,.23,.81));
    for(const [j,bay] of bays.entries()){
      const n=4+(seed+j)%7;
      for(let k=0;k<n;k++){
        const x=(k-(n-1)/2)*.45;
        cyl(bay,gold,x,5.5,.03,.03,.3+1.2*Math.abs(cos((seed%9+k)*.62)));
      }
    }
    const dedication=profile.community||profile.name;
    sign(office,dedication,0,2.95,-6.29,4);
    const about=document.createElement('p');
    about.textContent=(profile.why||profile.value||'')+' The architecture, patterns and products are demonstration designs by Digital Valley. Community contributions are welcome by enquiry.';
    $('status').after(about);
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
}

async function start(){
  if(buttons().length!==9)return;
  watcher.disconnect();
  profile=window.exhibitionPlanet;
  if(profile.slug==='america'){
    const {create,config}=await import('./frontier.js?v=grove2');
    const sheet=document.createElement('link');
    sheet.rel='stylesheet';sheet.href='/lib/frontier.css?v=badge4';
    const styled=new Promise(resolve=>{sheet.onload=sheet.onerror=resolve});
    document.body.append(sheet);
    document.title=config.title;
    $('welcome').textContent=config.title;
    $('space').setAttribute('aria-label','Select a retail or technology wing or office');
    menu.replaceChildren(...config.wings.map((s,i)=>new Option(s,i)),new Option('Office preview',9));
    $('style3').replaceChildren(...config.styles.map((s,i)=>new Option(s,i)));
    frontier=create({scene,sun,atrium,shop,wing,office,put,box,cyl,ring,paint,shadow,link,aisle,home,inspect,leave,enter,
      officeActive:()=>current===office,openUnit:openSpace,footprint,units,bays,pieces,booths,wingLabels,tour,refresh:()=>dirty=true});
    campus=frontier.campus;scene.add(campus);
 try{pearlsModule=await import('./pearls.js?v=1');pearls=pearlsModule.createPearls({shop,unit:units[0],refresh:()=>dirty=true,activate:openPearlsShop});}catch(error){console.warn('PEARLS showroom unavailable',error);}
    await styled;
    initMap();initStudio();initDirectory();
    const {welcome}=await import('./hostess.js?v=badge4');
    hostess=welcome({walk:()=>{if(!escort||current===campus||focus>=0||mapping)enter(0);escort?.start()},tour,districts,openHall,openSpace,home,showroom:()=>{enter(0);boothStyle(0)},office:()=>enter(9)});
    venue();
  }else classic();
  tour.hidden=false;document.querySelector('header').hidden=true;
  home();resize();new ResizeObserver(resize).observe(tour);
  canvas.addEventListener('webglcontextlost',()=>{tour.hidden=true;document.querySelector('header').hidden=false;});
  if((!frontier&&!location.hash)||location.hash==='#district')aerial();
  if(location.hash==='#atrium')tour.scrollIntoView();
  if(frontier&&location.hash==='#grove'){tour.scrollIntoView();window.dvGrove?.list();}
  if(location.hash==='#charter')$('charter').scrollIntoView();
  if(location.hash==='#plan'){mapMode(true);tour.scrollIntoView();}
  if(location.hash==='#showroom'||(frontier&&(!location.hash||location.hash==='#walk'))){enter(frontier?0:1);boothStyle(frontier?0:3);tour.scrollIntoView();}
  if(location.hash==='#aisle'){aisle(1);tour.scrollIntoView();}
 if(pearls&&location.hash==='#pearls'){openPearls();tour.scrollIntoView();}
 if(pearls&&location.hash==='#pearls-hall'){openHall(pearlsModule.PEARLS_HALL);tour.scrollIntoView();}
  if(frontier)import('./walk-emma.js?v=badge4').then(({walkEmma})=>walkEmma({shop,wing,office,atrium,camera,shadow,open:hostess,pose,tour})).then(e=>{
    escort=e;e.place(current,camera.position.x,camera.position.z);dirty=true;
  }).catch(error=>console.warn('Walking guide unavailable',error));
  if(frontier&&location.hash==='#spaces'){$('design3').click();tour.scrollIntoView()}
  if(frontier){
 if(['#meet','#emma','#fellows'].includes(location.hash))hostess();
 if(location.hash==='#office')enter(9);
 }
  else if(location.hash==='#office'){enter(9);tour.scrollIntoView();}
  frame(0);
}
const watcher=new MutationObserver(start);
watcher.observe($('categories'),{childList:true});start();
