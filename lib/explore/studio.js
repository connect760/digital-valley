import * as T from './three.min.js';
import {custom,choices,clean,imported,moves} from './avatar.js';

export function studio(profile,apply){
  const dialog=document.createElement('dialog');
  dialog.id='dvStudio';
  dialog.innerHTML=`<div class="dvGrid"><section><canvas width="400" height="480"></canvas>
  <button id="turn">↻ Turn around</button></section><section><button id="cancel" aria-label="Close">×</button>
  <small>DIGITAL VALLEY</small><h2>Your explorer</h2>
  <div id="photos"><label>Take a selfie<input type="file" accept="image/*" capture="user"></label>
  <label>Upload photo<input type="file" accept="image/*"></label>
  <button id="removePhoto">Remove photo</button></div>
  <p>Use a centered face photo. Only you see the photo on your 3D character. Saved in this browser.</p>
  <div id="options"></div>
  <label>Import 3D avatar<input type="file" accept=".glb"></label>
  <p>Local preview and play with a self-contained GLB up to 8 MB. Imports use their own clothes and animations for this visit. Others see your custom character.</p>
  <button id="resetModel" hidden>Use custom character</button>
  <p role="status"></p><button id="use">Save & explore</button></section></div>`;
  document.body.append(dialog);
  const $=s=>dialog.querySelector(s),canvas=$('canvas'),status=$('[role=status]');
  let a,photo,bytes,renderer,model,version=0;
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(36,400/480,.1,20);
  cam.position.set(0,1,3.35);cam.lookAt(0,.95,0);
  const fill=new T.DirectionalLight(0xdaccff,1.8);fill.position.set(-3,1,3);scene.add(fill);
  const sun=new T.DirectionalLight(0xfff5ed,2.3);sun.position.set(3,5,4);scene.add(sun);
  function render(){renderer.render(scene,cam)}
  async function update(){
    const id=++version;
    $('#use').disabled=true;status.textContent='';
    $('#removePhoto').hidden=!photo;
    $('#options').hidden=$('#photos').hidden=!!bytes;
    $('#resetModel').hidden=!bytes;
    $('#use').textContent=bytes?'Use for this visit':'Save & explore';
    for(const b of dialog.querySelectorAll('[data-slot]')) b.setAttribute('aria-pressed',a[b.dataset.slot]===+b.value);
    try{
      const next=await (bytes?imported(bytes):custom(a,photo));
      if(id!==version)return next.free();
      next.node.rotation.y=model?.node.rotation.y||0;
      model?.free();model=next;scene.add(model.node);render();$('#use').disabled=false;
    }catch(e){status.textContent='Cannot display this avatar. Try a different file.'}
  }
  Object.entries(choices).forEach(([name,list],i)=>{
    const row=document.createElement('div');row.innerHTML='<strong>'+name+'</strong>';
    list.forEach((v,j)=>{
      const b=document.createElement('button');b.dataset.slot=i;b.value=j;
      if(v.startsWith('#')){b.style.background=v;b.setAttribute('aria-label',name+' '+(j+1))}
      else b.textContent=v;
      b.onclick=()=>{a[i]=j;update()};row.append(b);
    });$('#options').append(row);
  });
  for(const input of dialog.querySelectorAll('input'))input.onchange=async()=>{
    const file=input.files[0];input.value='';if(!file)return;
    const id=++version;
    try{
      if(file.size>8*1024*1024)throw Error();
      if(input.accept==='.glb'){
        const data=await file.arrayBuffer();if(version!==id)return;bytes=data;
      }else{
        const img=await createImageBitmap(file);
        if(version!==id){img.close();return}
        const c=document.createElement('canvas');c.width=c.height=256;
        const w=Math.min(img.width,img.height);
        c.getContext('2d').drawImage(img,(img.width-w)/2,(img.height-w)/2,w,w,0,0,256,256);
        img.close();photo=c.toDataURL('image/jpeg',.85);
      }
      update();
    }catch{status.textContent='Choose a valid file under 8 MB.'}
  };
  $('#removePhoto').onclick=()=>{photo=null;update()};
  $('#resetModel').onclick=()=>{bytes=null;update()};
  $('#turn').onclick=()=>{if(model){model.node.rotation.y+=Math.PI;render()}};
  $('#cancel').onclick=()=>dialog.close();
  dialog.onclose=()=>{version++;model?.free();model=null;bytes=null;photo=null};
  $('#use').onclick=async()=>{
    $('#use').disabled=true;
    try{await apply({a,photo},bytes);dialog.close()}
    catch{status.textContent='Could not save. Check browser storage or try a different model.';$('#use').disabled=false}
  };
  return ()=>{
    renderer ||= new T.WebGLRenderer({canvas,alpha:true,antialias:true});
    const cfg=profile();a=clean(cfg.a||[0,1,0,2]);photo=cfg.photo;
    dialog.showModal();update();
  };
}

export function wheel(me,send){
  const d=document.createElement('dialog');d.id='dvWheel';
  document.body.append(d);
  let list=moves.map((_,i)=>i), editing=false, selected=-1;
  try{
    const saved=JSON.parse(localStorage.getItem('dv-moves'));
    if(Array.isArray(saved)&&saved.length===moves.length&&list.every(i=>saved.includes(i))) list=saved;
  }catch{}
  function draw(){
    d.replaceChildren();
    list.forEach((n,i)=>{
      const b=document.createElement('button'),angle=i*Math.PI/5;
      b.style.left=50+38*Math.sin(angle)+'%';b.style.top=50-38*Math.cos(angle)+'%';
      b.textContent=moves[n];b.setAttribute('aria-pressed',selected===i);
      b.onclick=()=>{
        if(!editing){me.body?.emote?.(n);send(n);d.close();return}
        if(selected===-1)selected=i;
        else{
          [list[i],list[selected]]=[list[selected],list[i]];selected=-1;
          try{localStorage.setItem('dv-moves',JSON.stringify(list))}catch{}
        }
        draw();
      };d.append(b);
    });
    const center=document.createElement('button');center.textContent=editing?'Done':'Reorder';
    center.onclick=()=>{editing=!editing;selected=-1;draw()};
    d.append(center);
    if(editing){
      const tip=document.createElement('div');tip.textContent='Tap two to swap';
      tip.style='position:absolute;top:59%;width:100%;text-align:center;font-size:12px';
      d.append(tip);
    }
  }
  draw();d.onclick=e=>{if(e.target===d)d.close()};
  return ()=>{if(me.body?.emote)d.showModal()};
}
