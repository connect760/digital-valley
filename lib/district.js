import * as T from './three/three.module.js';

// An original, deterministic campus. Dimensions use virtual metres.
export function district(p,names,onVisit){
  const root=new T.Group(), landmarks=[],groups=new Map();
  let state=2166136261;
  for(const c of p.slug+'|'+p.community)state=Math.imul(state^c.charCodeAt(0),16777619);
  const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  const hue=random(),style=Math.floor(random()*4),height=30+random()*23;
  const accent=new T.Color().setHSL(hue,.48,.4),gold=0xd9ac64;
  const tau=Math.PI*2,{sin,cos}=Math;
  const cube=new T.BoxGeometry(),disc=new T.CylinderGeometry(1,1,1,40),sphere=new T.SphereGeometry(1,6,4);
  const temp=new T.Object3D();
  function add(geometry,color,x,y,z,w,h,d,angle=0,glow=false){
    const key=geometry.id+'|'+color+'|'+glow;
    if(!groups.has(key))groups.set(key,{geometry,color,glow,matrices:[]});
    temp.position.set(x,y,z);temp.rotation.set(0,angle,0);temp.scale.set(w,h,d);temp.updateMatrix();
    groups.get(key).matrices.push(temp.matrix.clone());
  }
  const block=(...args)=>add(cube,...args);
  function mesh(geo,mat,x,y,z,id){
    const m=new T.Mesh(geo,mat);m.position.set(x,y,z);root.add(m);
    if(id!==undefined)m.userData.activate=()=>onVisit(id);
    return m;
  }
  const basic=c=>new T.MeshBasicMaterial({color:c});
  const solid=c=>new T.MeshStandardMaterial({color:c,roughness:.57});
  block(0x425f50,0,-1,0,1600,2,1600);
  for(let n=-3;n<=3;n++){
    const a=n*156;
    for(const side of [-1,1]){
      block(0xc7ad88,a+side*10,.14,0,3,.18,1200);
      block(0xc7ad88,0,.14,a+side*10,1200,.18,3);
      for(let k=-41;k<42;k++){
        const t=k*13;
        if(Math.abs(t%156)<15)continue;
        for(const [x,z] of [[a+side*14,t],[t,a+side*14]]){
          add(sphere,0x1e4534,x,3.2,z,2.65,3.8+random()*2,2.65);
          block(0xffdb95,x,1,z+4,.65,2,.65,0,true);
        }
      }
    }
    block(0x303c48,a,.08,0,17,.13,1200);
    block(0x303c48,0,.08,a,1200,.13,17);
    for(let k=-65;k<66;k++){
      block(0xd2c6ae,a,.17,k*9,.25,.01,4);
      block(0xd2c6ae,k*9,.17,a,4,.01,.25);
    }
  }
  // Distant blocks and lit windows.
  for(let i=-4;i<4;i++)for(let j=-4;j<4;j++){
    const x=156*i+78,z=156*j+78;
    if(Math.hypot(x,z)<325)continue;
    for(const u of [-31,31])for(const v of [-31,31]){
      const h=9+Math.pow(random(),2)*79,w=31+random()*18;
      block(0x293d4d,x+u,h/2,z+v,w,h,38);
      block(0xccc6b3,x+u,h,z+v,w+2,1,40);
      for(let y=4;y<h;y+=5){
        block(0x7f98a0,x+u,y,z+v,w+.5,.85,38.5);
        if(random()<.7)block(0xffdda0,x+u,y+1,z+v,w+.6,.45,38.6,0,true);
      }
    }
  }
  add(disc,0xc8bda4,0,.44,0,305,.5,305);
  add(disc,0x476b56,0,.8,0,285,.25,285);
  for(const r of [75,109,119,264,276]){
    const band=mesh(new T.RingGeometry(r,r+6,128),solid(0xe0cdaf),0,1.1,0);
    band.rotation.x=-Math.PI/2;
  }
  for(let i=0;i<9;i++){
    const a=i*tau/9,x=188*sin(a),z=188*cos(a);
    const h=17+random()*10;
    landmarks.push(new T.Vector3(x,h+12,z));
    block(0xe3d6bf,x/2,1,z/2,27,.5,376,a);
    for(const side of [-1,1])for(let k=65;k<283;k+=10){
      const dx=k*sin(a)+side*17*cos(a),dz=k*cos(a)-side*17*sin(a);
      add(sphere,0x24523b,dx,4,dz,3,4.7,3);
      block(0xffda90,dx,1.9,dz+4,.8,2,.8,0,true);
    }
    const hall=mesh(new T.BoxGeometry(87,h,126),solid(0x2d5061),x,h/2+1,z,i);
    hall.rotation.y=a;
    for(const y of [3,h*.6,h+1])block(0xf0e4cb,x,y,z,90,1.7,129,a);
    for(const side of [-1,1])for(let k=-61;k<=62;k+=7){
      block(0xffd58a,x+side*44*cos(a)+k*sin(a),h*.48,z-side*44*sin(a)+k*cos(a),1,h*.85,1,a,true);
    }
    for(let k=-4;k<=4;k++){
      const dx=x+k*9.6*cos(a),dz=z-k*9.6*sin(a);
      block(k%2?accent:0xe1d5b3,dx,h+2+Math.cos(k*.65)*style,z-k*9.6*sin(a),9.55,4,126,a);
      block(gold,dx,h+4.2+Math.cos(k*.65)*style,dz,.42,.32,126,a);
    }
    const tag=document.createElement('canvas');tag.width=768;tag.height=128;
    const g=tag.getContext('2d');g.fillStyle='#0c2637';g.fillRect(0,0,768,128);
    g.fillStyle='#ffe6b3';g.font='bold 54px sans-serif';g.textAlign='center';
    g.fillText('0'+(i+1)+'  '+names[i],384,82,720);
    const map=new T.CanvasTexture(tag);map.colorSpace=T.SRGBColorSpace;
    const plate=mesh(new T.PlaneGeometry(112,18),new T.MeshBasicMaterial({map}),x,h+15,z,i);
    plate.rotation.x=-Math.PI/2;
    const roof=mesh(new T.BoxGeometry(91,.3,130),new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}),x,h+8,z,i);
    roof.rotation.y=a;
    const b=a+tau/18;
    for(let k=0;k<10;k++){
      const r=90+17*k;
      add(sphere,0x153f33,r*sin(b),2,r*cos(b),6,7,6);
    }
    add(disc,0x4b9ca6,109*sin(b),1.22,109*cos(b),12,.5,12);
  }
  add(disc,0xccbea0,0,1,0,69,1,69);
  mesh(new T.CylinderGeometry(49,53,19,64),solid(0x193f50),0,10,0,-1);
  const dome=mesh(new T.SphereGeometry(50,64,32,0,tau,0,Math.PI/2),solid(accent),0,20,0,-1);
  dome.scale.y=height/50;
  for(let i=0;i<32;i++){
    const a=i*tau/32;
    add(disc,0xf2d6a0,54*sin(a),10,54*cos(a),1.2,21,1.2);
    const arc=mesh(new T.TorusGeometry(50.3,.52,6,36,Math.PI),solid(gold),0,20,0);
    arc.rotation.y=a/2;arc.scale.y=height/50;
  }
  for(let i=0;i<8;i++){
    const a=i*.18;
    mesh(new T.TorusGeometry(50.6*cos(a),.55,6,80),basic(0xffd795),0,20+height*sin(a),0).rotation.x=Math.PI/2;
  }
  for(const {geometry,color,glow,matrices} of groups.values()){
    const m=new T.InstancedMesh(geometry,glow?basic(color):solid(color),matrices.length);
    matrices.forEach((matrix,i)=>m.setMatrixAt(i,matrix));root.add(m);
  }
  root.userData.points=landmarks;
  return root;
}
