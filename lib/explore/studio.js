import {align} from './fit.js';
import * as T from './three.min.js';
import {custom,choices,clean,defaultLook,imported,moves} from './avatar.js';

export function studio(profile,apply){
  const dialog=document.createElement('dialog');
  dialog.id='dvStudio';
  dialog.innerHTML=`<div class="dvGrid"><section><canvas aria-label="Avatar preview. Drag horizontally to rotate." width="800" height="960"></canvas>
  <button id="turn">↻ Turn around</button><button id="zoom">Details</button></section><section><button id="cancel" aria-label="Close">×</button>
  <small>DIGITAL VALLEY</small><h2>Your explorer</h2>
  <div id="photos"><button id="selfie">Take a selfie</button><input hidden type="file" accept="image/*" capture="user">
  <div id="camera" hidden><video muted autoplay playsinline style="width:100%;max-height:24vh;transform:scaleX(-1)"></video>
  <button id="snap">Capture</button><button id="stop">Cancel camera</button></div>
  <label>Upload photo<input type="file" accept="image/*"></label>
  <button id="removePhoto">Remove photo</button></div>
  <p>Use your own clear, front-facing portrait. Your fitted photo stays in this browser. Other players see a preset face.</p>
  <div id="options"></div>
  <label>Import 3D avatar<input type="file" accept=".glb"></label>
  <p>Local preview and play with a self-contained GLB up to 8 MB. Imports use their own clothes and animations for this visit. Others see your custom character.</p>
  <button id="resetModel" hidden>Use custom character</button>
  <p role="status" style="position:sticky;bottom:0;background:#171035;z-index:2"></p><button id="use">Save & explore</button></section></div>`;
  document.body.append(dialog);
  const $=s=>dialog.querySelector(s),canvas=$('canvas'),status=$('[role=status]');
  const tones=[3,0,1,4,0,2,1,0];
  let a,photo,bytes,renderer,model,version=0;
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(36,400/480,.1,20);
  cam.position.set(0,1,3.35);cam.lookAt(0,.95,0);
  const fill=new T.DirectionalLight(0xdfe8ff,1.52);fill.position.set(3,1,4);scene.add(fill);
  const sun=new T.DirectionalLight(0xffebd9,2.68);sun.position.set(-3,3,5);scene.add(sun);
  function focusFace(near){
    const male=[2,3,5,7].includes(a[6]);
    const y=near?(a[0]?1.58:male?1.65:1.565):.95;
    cam.position.set(near?.195:0,y,near?.814:3.35);cam.lookAt(0,y,0);
    $('#zoom').textContent=near?'Full outfit':'Details';
  }
  $('#zoom').onclick=()=>{focusFace(cam.position.z>2);render()};
  function render(){renderer.render(scene,cam)}
  const rim=new T.DirectionalLight(0x96baff,3.55);rim.position.set(2,2,-3);scene.add(rim);
  async function update(){
    const id=++version;
    for(const row of dialog.querySelectorAll('[data-index]')){
      const i=+row.dataset.index;
      row.hidden=i===4?!a[0]:i>=6?!!a[0]||(i===7&&!!a[8]):i===3&&!a[0]&&a[8]===2;
    }
    for(const b of dialog.querySelectorAll('[data-slot="6"]'))b.hidden=!a[8]&&+b.value>3;
    dialog.classList.toggle('natural',!a[0]&&!!a[8]);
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
      model?.free();model=next;scene.add(model.node);focusFace(!bytes&&cam.position.z<2);render();$('#use').disabled=false;
    }catch(e){console.error(e.stack);status.textContent='Cannot display this avatar. Try a different file.'}
  }
  Object.entries(choices).forEach(([name,list],i)=>{
    const row=document.createElement('div');row.dataset.index=i;row.innerHTML='<strong>'+name+'</strong>';
    list.forEach((v,j)=>{
      const b=document.createElement('button');b.dataset.slot=i;b.value=j;
      if(v.startsWith('#')){b.style.background=v;b.setAttribute('aria-label',name+' '+(j+1))}
      else b.textContent=v;
      if(i===3){b.title=['Fair','Light','Medium','Brown','Deep'][j];b.setAttribute('aria-label',b.title);b.textContent=b.title}
      if(i===6){
        b.style.order=[5,1,4,7,0,6,3,2][j];
        const img=document.createElement('img');img.alt='';
        img.src=new URL('./faces/'+j+'.webp',import.meta.url);b.prepend(img);
      }
      b.onclick=()=>{
        if(i===8&&j===2&&!photo){$('#photos input:not([capture])').click();return}
        if(i===6&&a[8])a[3]=tones[j];
        if(i===8&&j===0&&a[6]>3)a[6]=a[6]%2?2:1;
        if(i===8&&j===1)a[3]=tones[a[6]];
        a[i]=j;
        if([6,8,3,7].includes(i))focusFace(true);
        if([0,1,2].includes(i))focusFace(false);
        update()
      };row.append(b);
    });if(i===8)$('#options').prepend(row);else $('#options').append(row);
  });
  const controls=$('#options');
  for(const index of [8,6,3,1,2,5,7,4,0])controls.append(controls.querySelector('[data-index="'+index+'"]'));
  const video=$('video');
  let cameraId=0;
  function stop(){
    cameraId++;
    video.srcObject?.getTracks().forEach(track=>track.stop());
    video.srcObject=null;$('#camera').hidden=true;
  }
  $('#stop').onclick=stop;
  $('#selfie').onclick=async()=>{
    stop();
    if(!navigator.mediaDevices?.getUserMedia)return $('input[capture]').click();
    const request=cameraId;
    try{
      const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user'},audio:false});
      if(request!==cameraId)return stream.getTracks().forEach(t=>t.stop());
      video.srcObject=stream;$('#camera').hidden=false;
      $('#snap').disabled=true;video.onloadeddata=()=>$('#snap').disabled=false;
    }catch{status.textContent='Camera unavailable. Allow camera access or choose Upload photo.'}
  };
  $('#snap').onclick=()=>{
    const c=document.createElement('canvas');c.width=video.videoWidth;c.height=video.videoHeight;
    c.getContext('2d').drawImage(video,0,0);stop();
    const id=version;
    c.toBlob(blob=>{if(blob&&dialog.open&&id===version)loadFile(blob,false)},'image/jpeg',.94);
  };
  for(const input of dialog.querySelectorAll('input'))input.onchange=()=>{
    const file=input.files[0];input.value='';if(file)loadFile(file,input.accept==='.glb');
  };
  async function loadFile(file,isModel){
    stop();
    const id=++version;
    try{
      if(file.size>8*1024*1024)throw Error('Choose a file under 8 MB.');
      if(isModel){
        const data=await file.arrayBuffer();if(version!==id)return;bytes=data;
      }else{
        const img=await createImageBitmap(file);
        if(version!==id){img.close();return}
        $('#use').disabled=true;
        status.textContent='Fitting your portrait on this device…';
        let fitted;
        try{fitted=await align(img)}finally{img.close()}
        if(version!==id)return;
        photo=fitted;if(model)model.node.rotation.y=0;a[0]=0;a[8]=2;a[5]=0;
        if(cam.position.z>2)$('#zoom').click();
      }
      update();
    }catch(e){if(version===id){
      $('#use').disabled=!model;
      status.textContent=/^(Choose|Move)/.test(e.message)?e.message:'Could not fit image. Try a clear JPG or PNG under 8 MB.';
    }}
  };
  $('#removePhoto').onclick=()=>{photo=null;if(a[8]===2)a[8]=1;update()};
  $('#resetModel').onclick=()=>{bytes=null;update()};
  $('#turn').onclick=()=>{if(model){model.node.rotation.y+=Math.PI;render()}};
  $('#cancel').onclick=()=>dialog.close();
  dialog.onclose=()=>{stop();version++;model?.free();model=null;bytes=null;photo=null};
  $('#use').onclick=async()=>{
    $('#use').disabled=true;
    try{await apply({a,photo},bytes);dialog.close()}
    catch{status.textContent='Could not save. Check browser storage or try a different model.';$('#use').disabled=false}
  };
  // Rotate the real preview without changing the walking direction in the world.
  let drag;
  canvas.onpointerdown=e=>{
    if(!model)return;
    canvas.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,yaw:model.node.rotation.y};
  };
  canvas.onpointermove=e=>{
    if(!model||drag?.id!==e.pointerId)return;
    model.node.rotation.y=drag.yaw+(e.clientX-drag.x)*Math.PI*2/canvas.clientWidth;
    render();
  };
  canvas.onlostpointercapture=()=>{drag=null};
  return (preview=false)=>{
    renderer ||= new T.WebGLRenderer({canvas,alpha:true,antialias:true});
    const cfg=profile();a=clean(preview?[0,1,5,1,0,0,2,0,1]:cfg.a||defaultLook);photo=cfg.photo;
    dialog.showModal();focusFace(!a[0]&&!!a[8]);update();if(photo&&cfg.a?.length<9)status.textContent='Upload your earlier photo again for automatic alignment.';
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
