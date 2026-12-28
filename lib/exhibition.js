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
  for(const work of works){
    const figure=add(box,'figure','');
    add(figure,'strong',work.title+(work.aiAssisted?' · AI-assisted':''));
    if(work.src && /^\/img\/exhibitions\/[\w./-]+$/.test(work.src)){
      const media=add(figure,['audio','video'].includes(work.type)?work.type:'img','');
      media.src=work.src;
      if(media.tagName==='IMG') media.alt=work.alt||work.title;
      else { media.controls=true; media.preload='none'; }
    }
    add(figure,'figcaption',work.credit+' — '+work.context);
  }
  const link=add(box,'a','Propose an exhibit by email');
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
  document.title=p.name+' · Cultural exhibition · Digital Valley';
  el('back').href='/planet/'+p.slug;
  el('back').textContent='← '+p.name;
  el('planet').textContent='Digital Valley · '+p.name;
  el('welcome').textContent=p.name+' exhibition hall';
  el('report').href=email('Report / Withdrawal · '+p.name+' · '+p.slug);
  const response=await fetch('/data/exhibitions.json');
  if(!response.ok) throw Error('Catalogue unavailable');
  const catalogue=await response.json();
  const works=catalogue[p.slug]||[];
  el('status').textContent=(p.community?DVPlanets.dedication(p.community)+'. ':'')+'Select a gallery to explore or propose a contribution.';
  for(const category of Object.keys(galleries)){
    const button=add(el('categories'),'button',category);
    button.onclick=()=>openGallery(p,category,works.filter(w=>w.category===category));
  }
  el('categories').firstChild.click();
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
    add(row,'small',(active?'Current shift · ':'')+['00:00 – 06:00','06:00 – 12:00','12:00 – 18:00','18:00 – 24:00'][i]+' UTC · '+(i<2?'4–6':'6–8')+' rooms');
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
  const rows=['Start UTC,End UTC,Room,Creator,Lead 1,Lead 2,Consent checked,Captions checked,Backup approved'];
  const rooms=['Craft Table','Music Stage','Story Circle','Kitchen Counter','Language Lounge','Art Studio','Design Lab','Movement Stage'];
  for(let day=0;day<7;day++) for(let shift=0;shift<4;shift++)
    for(const room of rooms.slice(0,shift<2?6:8)) for(let slot=0;slot<8;slot++){
      const start=monday+(day*24+shift*6)*hour+slot*45*60000;
      rows.push([new Date(start).toISOString(),new Date(start+35*60000).toISOString(),room,'','','','','',''].join(','));
    }
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([rows.join('\r\n')],{type:'text/csv'}));
  a.download='exhibition-'+new Date(monday).toISOString().slice(0,10)+'.csv';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),10000);
};
