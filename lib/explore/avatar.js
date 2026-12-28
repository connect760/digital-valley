import {atelier} from './atelier.js';
import * as T from './three.min.js';

export const choices = {
  Character:['Human','Robot','Alien','Fae'],
  Outfit:['Casual','Valley jacket','Space suit'],
  Accent:['#65f5d3','#b28cff','#ff914d','#ff78ae','#66b6ff','#f4a213','#0099ab','#f73b77','#995aff'],
  Skin:['#ffdcbd','#e7ac7c','#b4714b','#80442e','#492820'],
  Hair:['Curls','Buns','Crop','Bald'],
  Helmet:['Off','On'],
  Portrait:['Aria','Celeste','Idris','Leo'],
  Frames:['None','Azure','Gold']
};
export const moves = ['Wave','Jump','Spin','Dance','Bow','Cheer','Float','Stretch','Nod','Twirl'];
// Only bounded wardrobe indices travel over presence. Photos stay local.
export function clean(a){
  return Object.values(choices).map((list,i)=>Number.isInteger(a?.[i]) && list[a[i]] ? a[i] : 0);
}
function free(node){
  node.removeFromParent();
  node.traverse(o=>{
    if(!o.isMesh) return;
    o.geometry.dispose();
    for(const m of [].concat(o.material)){
      for(const v of Object.values(m)) if(v?.isTexture) v.dispose();
      m.dispose();
    }
  });
}
export async function custom(a,photo){
  const [kind,out,color,tone,hair,helmet]=clean(a), accent=choices.Accent[color];
  if(!kind && !photo)return atelier(clean(a),accent);
  const skin=[choices.Skin[tone],'#d7deff','#69ddc4','#b78ee9'][kind];
  const dark='#241c40', white='#f4efff', purple='#57269b', fabric=[accent,purple,white][out];
  const node=new T.Group();
  function add(parent,obj,x,y,z){
    obj.position.set(x,y,z); parent.add(obj); return obj;
  }
  function oval(p,c,x,y,z,w,h,d){
    const obj=add(p,new T.Mesh(new T.SphereGeometry(1,18,14),new T.MeshStandardMaterial({color:c})),x,y,z);
    obj.scale.set(w,h,d);return obj;
  }
  const body=add(node,new T.Group(),0,.79,0), head=add(body,new T.Group(),0,.72,0);
  oval(body,fabric,0,.27,0,.263,.386,.176);
  oval(body,dark,0,.015,0,.23,.09,.158);
  oval(body,accent,0,.556,0,.186,.063,.155);
  if(out){
    const c=document.createElement('canvas');c.width=512;c.height=256;
    const g=c.getContext('2d');g.fillStyle=dark;g.fillRect(0,0,512,256);
    g.fillStyle='white';g.textAlign='center';g.font='900 104px sans-serif';
    g.fillText('DIGITAL',256,110);g.fillText('VALLEY',256,222);
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
    for(const s of [-1,1]){
      const tag=add(body,new T.Mesh(new T.PlaneGeometry(.32,.16),new T.MeshBasicMaterial({map})),0,.29,s*.18);
      tag.rotation.y=s<0?Math.PI:0;
    }
    if(out===2) oval(body,purple,0,.27,-.12,.21,.29,.1);
  }
  oval(head,skin,0,.07,0,.248,.273,.239);
  if(kind===1) oval(head,dark,0,.07,.13,.244,.15,.134);
  const limbs=[];
  for(const s of [-1,1]){
    const arm=add(body,new T.Group(),s*.257,.46,0), leg=add(body,new T.Group(),s*.117,0,0);
    limbs.push({s,arm,leg});arm.rotation.z=s*.16;
    oval(arm,out?white:fabric,0,-.18,0,.094,.285,.104);
    oval(arm,accent,0,-.408,0,.088,.055,.096);
    oval(arm,out===2?purple:skin,0,-.486,0,.081,.097,.085);
    oval(leg,out===2?white:dark,0,-.313,0,.113,.405,.123);
    oval(leg,accent,0,-.69,.04,.119,.099,.169);
    oval(leg,dark,0,-.745,.043,.122,.045,.17);
    if(!photo){
      oval(head,kind===1?accent:dark,s*.091,.08,kind===1?.256:.222,.032,.048,.016);
      oval(head,white,s*.091-.006,.095,kind===1?.27:.237,.01,.012,.006);
    }
    if(kind===2) oval(head,accent,s*.14,.34,0,.042,.13,.04).rotation.z=-s*.4;
    if(kind===3){
      oval(head,skin,s*.248,.088,0,.048,.13,.055).rotation.z=-s*.85;
      oval(body,accent,s*.32,.39,-.238,.15,.4,.04).rotation.z=-s*.58;
    }
    if(hair===1) oval(head,dark,s*.186,.285,0,.124,.124,.124);
  }
  if(hair!==3 && kind!==1) oval(head,dark,0,.245,-.03,.255,.134,.241);
  if(!hair && kind!==1) for(let i=-2;i<=2;i++) oval(head,dark,i*.084,.268-i*i*.013,.119,.091,.086,.092);
  if(photo){
    const map=await new T.TextureLoader().loadAsync(photo);map.colorSpace=T.SRGBColorSpace;
    const face=add(head,new T.Mesh(new T.CircleGeometry(1,48),new T.MeshBasicMaterial({map})),0,.07,.244);
    face.scale.set(.204,.221,1);
  } else if(kind!==1){
    add(head,new T.Mesh(new T.TorusGeometry(.048,.008,6,20,Math.PI),new T.MeshBasicMaterial({color:dark})),0,-.004,.231).rotation.z=Math.PI;
  }
  if(helmet){
    const glass=oval(head,'#a5efff',0,.08,0,.36,.38,.36);
    Object.assign(glass.material,{transparent:true,opacity:.23,depthWrite:false});
    oval(head,white,0,-.17,0,.29,.061,.29);
  }
  let t=0,start=-10,move='';
  return {node,free:()=>free(node),wave(){this.emote(0)},emote(i){move=moves[i]; start=t},
    step(dt,speed){
      t+=dt;
      const u=Math.min(1,(t-start)/2),f=Math.sin(u*Math.PI),swing=Math.sin(t*(speed>3?12:8))*Math.min(.77,speed*.34);
      const fx=n=>move===n?f:0;
      body.position.y=.79+Math.abs(swing)*.05+.46*fx('Jump')+.26*fx('Float');
      body.rotation.set(.78*fx('Bow'),(move==='Spin'||move==='Twirl')?u*Math.PI*2:0,.24*fx('Dance')*Math.sin(t*10));
      head.rotation.x=fx('Nod')*.42*Math.sin(t*11);
      for(const {arm,leg,s} of limbs){
        leg.rotation.x=s*swing;arm.rotation.x=-s*swing;
        arm.rotation.z=s*(.16+(s===1?fx('Wave')*(2.33+.39*Math.sin(t*13)):0)+2.54*fx('Cheer')+1.4*(fx('Twirl')+fx('Stretch')+fx('Float'))+fx('Dance')*(1.5+s*Math.sin(t*10)));
      }
    }};
}

// Accept only self-contained binary glTF. Never resolve user-controlled network URLs.
export async function imported(bytes){
  const view=new DataView(bytes);
  if(view.getUint32(0,true)!==0x46546c67 || bytes.byteLength>8*1024*1024) throw Error('Use a GLB up to 8 MB.');
  const json=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,view.getUint32(12,true))));
  if(json.buffers?.length!==1 || json.buffers[0].uri!=null || json.buffers[0].byteLength>bytes.byteLength ||
    (json.images||[]).some(i=>i.uri!=null || !['image/png','image/jpeg','image/webp'].includes(i.mimeType)) ||
    json.nodes.length>500 || json.accessors.some(a=>a.sparse || a.count>500000) ||
    json.extensionsUsed?.some(n=>!/^KHR_(materials_[a-z_]+|texture_transform|mesh_quantization)$/.test(n))) throw Error('Use a simple GLB with embedded textures and standard materials.');
  const manager=new T.LoadingManager();
  manager.setURLModifier(url=>{if(!url.startsWith('blob:')) throw Error('External files blocked');return url});
  const {scene,animations}=await new T.GLTFLoader(manager).parseAsync(bytes,'');
  const box=new T.Box3().setFromObject(scene),h=box.max.y-box.min.y;
  if(!Number.isFinite(h)||h<=0) throw Error('Empty model');
  const node=new T.Group(),pivot=addPivot(scene);
  function addPivot(model){const p=new T.Group();p.add(model);return p}
  pivot.scale.setScalar(1.8/h);
  pivot.position.set(-(box.max.x+box.min.x)/2,-box.min.y,-(box.max.z+box.min.z)/2).multiplyScalar(1.8/h);
  node.add(pivot);
  const mix=new T.AnimationMixer(scene);
  let last,t=0;
  return {node,free(){mix.stopAllAction();free(node)},wave(){},step(dt,v){
    t+=dt;
    const clip=animations.find(c=>(v>.2?/walk|run/i:/idle/i).test(c.name));
    if(last!==clip){mix.stopAllAction();if(clip)mix.clipAction(clip).play();last=clip}
    node.position.y+=!clip&&v>.2?.043*Math.abs(Math.sin(t*8)):0;
    mix.update(dt);
  }};
}
