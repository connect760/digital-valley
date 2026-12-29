'use strict';
const el = id => document.getElementById(id);
const galleries = {
  'Visual art':'Paintings, illustrations, photography and comics',
  'Traditional crafts':'Ceramics, weaving, textiles, woodwork and metalwork',
  'Music and sound':'Folk sets, instrument demonstrations, field recordings and oral epics',
  'Dance and movement':'Traditional dance, fusion, puppetry and shadow theatre',
  'Storytelling and language':'Poetry, fables, dialects, calligraphy and zines',
  'Culinary heritage':'Recipes, ingredient stories, tea and spice traditions',
  'Dress and adornment':'Regional garments, embroidery and sustainable heritage wear',
  'Architecture and ecology':'Building models, gardens and seasonal calendars',
  'Digital fusion':'3D scans, augmented reality and clearly labelled AI-assisted works'
};
function add(parent,tag,text){
  const node=document.createElement(tag);
  node.textContent=text;
  parent.append(node);
  return node;
}
function email(subject){
  return 'mailto:connect@globalinstituteofpeople.org?subject='+encodeURIComponent(subject);
}
function openGallery(p,category,works){
  const box=el('booth');
  box.hidden=false;
  box.replaceChildren();
  for(const button of el('categories').children)
    button.setAttribute('aria-pressed',String(button.textContent===category));
  add(box,'h3',category);
  add(box,'p',galleries[category]);
  if(!works.length) add(box,'p','No exhibits yet. Your community can propose the first one.');
  for(const work of works.slice(0,24)){
    const figure=add(box,'figure','');
    add(figure,'strong',work.title+(work.aiAssisted?' · AI-assisted':''));
    if(work.src && /^\/img\/exhibitions\/[\w./-]+$/.test(work.src)){
      const media=add(figure,['audio','video'].includes(work.type)?work.type:'img','');
      media.src=work.src;
      if(media.tagName==='IMG') media.alt=work.alt||work.title;
      else { media.controls=true; media.preload='none'; }
    }
    add(figure,'figcaption',work.credit+' — '+work.context);
    const shop=work.shop;
    if(!el('stories').checked && shop?.enabled===true && shop.verified===true &&
       shop.origin && shop.delivery && shop.returns && shop.currency){
      let url;
      try { url=new URL(shop.url); } catch { continue; }
      if(url.protocol!=='https:' || url.username || url.password || url.hostname!==shop.verifiedHost) continue;
      add(figure,'p',[shop.currency,shop.origin,shop.delivery,shop.returns].join(' · '));
      const outbound=add(figure,'a','Visit creator’s shop at '+url.hostname+' ↗');
      outbound.href=url.href;
      outbound.rel='noopener noreferrer';
      outbound.target='_blank';
    }
  }
  if(works.length>24) add(box,'button','Next exhibits').onclick=()=>openGallery(p,category,works.slice(24));
  const link=add(box,'a','Ask about exhibiting by email');
  link.className='action';
  link.href=email([p.name,category,'Exhibition proposal'].join(' · '));
}
async function hall(){
  const all=await DVPlanets.load();
  const p=all.find1(new URLSearchParams(location.search).get('id'));
  if(!p || p.status==='former'){
    el('status').textContent='Choose a current Planet from the atlas to visit its galleries.';
    return;
  }
  window.exhibitionPlanet=p;
  document.title=p.name+' · Cultural exhibition · Digital Valley';
  el('back').href='/planet/'+p.slug;
  el('back').textContent='← '+p.name;
  el('planet').textContent='Digital Valley · '+p.name+(p.no?' · № '+String(p.no).padStart(4,'0'):'');
  if(p.image){
    const img=new Image();
    img.alt='';
    img.id='orb';
    img.style.aspectRatio='1';
    img.style.objectFit='cover';
    img.src=p.image;
    el('orb').replaceWith(img);
  } else PlanetArt.paint(el('orb'),p.name,{px:180,look:p.look});
  el('welcome').textContent=p.name+' exhibition hall';
  el('report').href=email('Report / Withdrawal · '+p.name+' · '+p.slug);
  const response=await fetch('/data/exhibitions.json');
  if(!response.ok) throw Error('Catalogue unavailable');
  const catalogue=await response.json();
  const published = planetSlug => (catalogue[planetSlug] || []).filter(w=>w.status==='published' && w.credit && w.context && w.title);
  const works=published(p.slug);
  const district=el('district');
  for(let i=1;i<=20;i++) district.add(new Option('District '+i,String(i)));
  district.value=String(works[0]?.district||1);
  function directory(){
    const list=el('directory');
    list.replaceChildren();
    const entries=all.flatMap(planet=>published(planet.slug)
      .filter(w=>w.district===Number(district.value))
      .map(work=>({planet,work})));
    let offset=0;
    function page(){
      for(const {planet,work} of entries.slice(offset,offset+24)){
        const link=add(list,'a',work.title+' · '+work.credit+' · '+planet.name);
        link.href='/exhibition.html?id='+encodeURIComponent(planet.slug)+'&gallery='+encodeURIComponent(work.category)+'&item='+encodeURIComponent(work.id)+'#galleries';
        add(list,'br','');
      }
      offset+=24;
      el('more').hidden=offset>=entries.length;
    }
    if(!entries.length) list.textContent='No published stalls in this district yet.';
    el('more').onclick=page;
    page();
  }
  district.onchange=directory;
  directory();
  const params=new URLSearchParams(location.search);
  works.sort((a,b)=>Number(b.id===params.get('item'))-Number(a.id===params.get('item')));
  let selected;
  el('status').textContent=(p.community?DVPlanets.dedication(p.community)+'. ':'')+'Select a gallery to explore or propose a contribution.';
  for(const category of Object.keys(galleries)){
    const button=add(el('categories'),'button',category);
    if(category===params.get('gallery')) selected=button;
    button.onclick=()=>openGallery(p,category,works.filter(w=>w.category===category));
  }
  (selected||el('categories').firstChild).click();
  el('stories').onchange=()=>document.querySelector('#categories [aria-pressed=true]').click();
  document.addEventListener('play',event=>{
    document.querySelectorAll('audio,video').forEach(m=>{if(m!==event.target) m.pause();});
  },true);
}
hall().catch(()=>{el('status').textContent='The galleries could not load. Refresh to try again.';});

const shifts=[
  ['East Asia, Oceania and the Pacific','Tea and craft demonstrations, folk music and dawn listening rooms'],
  ['South and Southeast Asia, Middle East and East Africa','Artisan workshops, calligraphy circles and culinary stories'],
  ['Africa, Europe, Middle East and early Americas','Cross-regional panels, textile and architecture tours and youth showcases'],
  ['Americas, Caribbean, West Africa and late Europe','Evening performances, storytelling and diaspora gatherings']
];
const hour=3600000;
function midnight(now){return Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),now.getUTCDate());}
function programme(){
  const now=new Date();
  const local=new Intl.DateTimeFormat(undefined,{weekday:'short',hour:'numeric',minute:'2-digit',timeZoneName:'short'});
  el('shifts').replaceChildren();
  shifts.forEach(([region,topic],i)=>{
    const start=midnight(now)+i*6*hour;
    const row=add(el('shifts'),'div','');
    row.className='shift';
    const active=now>=start && now<start+6*hour;
    if(active) row.setAttribute('aria-current','time');
    add(row,'small',(active?'Current shift · ':'')+['00:00 – 06:00','06:00 – 12:00','12:00 – 18:00','18:00 – 24:00'][i]+' UTC · '+[120,140,180,160][i]+' planned rooms');
    add(row,'h3',region);
    add(row,'div',topic);
    add(row,'div',local.format(start)+' – '+local.format(start+6*hour));
  });
}
programme();
setInterval(programme,60000);
el('csv').onclick=()=>{
  const now=new Date();
  const monday=midnight(now)+(7-(now.getUTCDay()+6)%7)*24*hour;
  const rows=['Start UTC,End UTC,District,Room,Creator,Lead 1,Lead 2,Consent checked,Captions checked,Backup approved,Newcomer reserve'];
  const rooms=['Craft A','Stage A','Story A','Kitchen A','Craft B','Stage B','Story B','Kitchen B','Craft C'];
  for(let day=0;day<7;day++) for(let shift=0;shift<4;shift++)
    for(let district=1;district<=20;district++)
      for(const room of rooms.slice(0,[6,7,9,8][shift])) for(let slot=0;slot<12;slot++){
        const start=monday+(day*24+shift*6)*hour+slot*30*60000;
        const reserve=((day*12+slot+district)%10)<3;
        rows.push([new Date(start).toISOString(),new Date(start+25*60000).toISOString(),district,room,'','','','','','',reserve?'Yes':''].join(','));
      }
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([rows.join('\r\n')],{type:'text/csv'}));
  a.download='exhibition-'+new Date(monday).toISOString().slice(0,10)+'.csv';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),10000);
};
