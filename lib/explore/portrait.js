import * as T from './three.min.js';
export function portrait(root,head,base,style,tone,frames,accent,parts){
  const group=new T.Group();root.add(group);
  group.position.copy(base);group.position.y+=.096;group.position.z+=.041;
  group.scale.setScalar(.132);head.attach(group);
  const femme=style<2,skin=['#ffd2ae','#ef9f73','#c47851','#9d5239','#673529'][tone],
    hair=['#271444','#60153c','#291627','#321a12'][style],dark='#230f24',gold='#ffc262';
  function mesh(geo,color,x,y,z,shine=.45){
    const m=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:shine}));
    m.position.set(x,y,z);group.add(m);parts.push(geo);return m;
  }
  function oval(c,x,y,z,w,h,d,r=0){
    const g=new T.SphereGeometry(1,40,28);g.scale(w,h,d);
    const m=mesh(g,c,x,y,z);m.rotation.z=r;return m;
  }
  function line(c,points,width){
    const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    return mesh(new T.TubeGeometry(path,32,width,10,false),c,0,0,0,.32);
  }
  const skull=new T.SphereGeometry(1,80,64),p=skull.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const nose=.15*Math.exp(-x*x*90-(y+.18)**2*21);
    p.setXYZ(i,x*(.9+Math.min(0,y)*(femme?.22:.08)),y*1.04,z*.85+Math.max(0,z)*(nose+.11*Math.max(0,-y)));
  }
  skull.computeVertexNormals();mesh(skull,skin,0,0,0);
  oval(skin,0,-.95,-.23,.393,.81,.38);
  oval(skin,0,-.238,.931,.093,.071,.089);
  oval(hair,0,.23,-.24,.99,1.04,.89);
  if(style===0)oval(hair,0,.7,-.95,.68,.66,.68);
  for(const s of [-1,1]){
    oval(skin,s*.827,-.17,-.025,.164,.192,.135,s*-.34);
    if(femme){
      mesh(new T.TorusGeometry(.144,.019,10,44),gold,.934*s,-.428,.062);
      oval(accent,.934*s,-.56,.074,.047,.084,.045);
    }
    const x=s*.356;
    oval('#fff5ed',x,0,.758,.237,.167,.135,.09*s);
    oval('#301628',x,0,.882,.124,.137,.04);
    oval('#945028',x,-.007,.91,.102,.112,.022);
    oval('#120d21',x,.009,.926,.078,.091,.013);
    oval('#ffffff',x-.038,.056,.949,.034,.035,.009);
    oval('#ffffff',x+.042,-.03,.943,.015,.015,.009);
    line(dark,[[s*.143,.025,.82],[s*.26,.141,.822],[s*.43,.168,.79],[s*.578,.091,.742],[s*.65,.13,.693]],.018);
    line(hair,[[s*.167,.285,.795],[s*.385,.345,.742],[s*.58,.287,.61]],femme?.034:.054);
    if(style===1){
      for(let j=0;j<4;j++)oval(hair,s*(.872+j*.043),.02-j*.1,-.23-j*.03,.276,.95-j*.04,.43,s*.16);
    }
    if(frames){
      const c=frames===1?accent:gold;
      const ring=new T.TorusGeometry(.358,frames===1?.042:.023,12,64);ring.scale(1.14,.91,1);ring.rotateZ(s*.18);
      mesh(ring,c,s*.454,.024,1.018,.18);
      const lens=oval('#160f30',s*.454,.024,1.018,.407,.323,.06,s*.18);
      Object.assign(lens.material,{transparent:true,opacity:.96,roughness:.14});
      line(c,[[s*.848,.106,1.02],[s*.922,.103,.54],[s*.904,.02,-.035]],.026);
      oval('#746f91',s*.46-.108,.196,1.067,.118,.024,.012,.24);
    }
  }
  if(frames)line(frames===1?accent:gold,[[-.075,.068,1.024],[0,.092,1.032],[.075,.068,1.024]],.027);
  for(let i=0;i<7;i++){
    const t=i/6;
    oval(hair,-.52+.46*t,.715+.325*t,.595-.44*t,.548+.15*t,.285,.257,.59-.26*t);
    oval(hair,.585+.04*t,.751+.194*t,.478-.404*t,.474,.26,.232,-.82);
  }
  if(style===2)for(let i=0;i<32;i++){
    const a=i*2.4,r=.85*Math.sqrt(i/32);
    oval(hair,r*Math.cos(a),1.142-r*r*.46,.14+r*Math.sin(a),.257,.27,.255);
  }
  // A curved lip silhouette and separate enamel and tongue surfaces.
  function band(c,top,bottom,depth){
    const points=[],idx=[];
    for(let i=0;i<=40;i++){
      const t=i/20-1,x=t*.289;
      for(const y of [top(t),bottom(t)])points.push(x,y,.852-.113*t*t+depth);
      const j=2*i;if(i)idx.push(j-2,j-1,j,j,j-1,j+1);
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));
    g.setIndex(idx);g.computeVertexNormals();mesh(g,c,0,0,0);
  }
  const smile=t=>-.463+.057*t*t;
  band(femme?'#be2946':'#8d3e39',t=>smile(t)+.048*(1-t*t),t=>smile(t)-.141*(1-t*t),0);
  band('#501025',smile,t=>smile(t)-.104*(1-t*t),.006);
  band('#fff9ed',smile,t=>smile(t)-.053*(1-t*t),.012);
}
