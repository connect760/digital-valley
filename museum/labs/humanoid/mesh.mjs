// Original DV-H1 surface tessellation. Exported meshes are visual study geometry.
import {geometry} from "./design.mjs";
const TAU=2*Math.PI;
function rings(profile,n=32){let v=[],f=[];for(const [y,r] of profile)for(let i=0;i<n;i++){let a=TAU*i/n;v.push([Math.cos(a)*r,y,Math.sin(a)*r])}for(let j=0;j<profile.length-1;j++)for(let i=0;i<n;i++){const k=(i+1)%n,a=j*n+i,b=j*n+k,c=(j+1)*n+i,d=(j+1)*n+k;f.push([a,c,d],[a,d,b])}let bot=v.length;v.push([0,profile[0][0],0]);let top=v.length;v.push([0,profile.at(-1)[0],0]);for(let i=0;i<n;i++){let j=(i+1)%n;f.push([bot,i,j],[top,(profile.length-1)*n+j,(profile.length-1)*n+i])}return {v,f}}
function torus(n=32,k=12){let v=[],f=[];for(let i=0;i<n;i++){let a=TAU*i/n;for(let j=0;j<k;j++){let b=TAU*j/k;v.push([(0.42+.08*Math.cos(b))*Math.cos(a),(0.42+.08*Math.cos(b))*Math.sin(a),.08*Math.sin(b)])}}for(let i=0;i<n;i++)for(let j=0;j<k;j++){let a=i*k+j,b=((i+1)%n)*k+j,c=((i+1)%n)*k+(j+1)%k,d=i*k+(j+1)%k;f.push([a,b,c],[a,c,d])}return {v,f}}
function box(s,n=6){let v=[],f=[],h=s.map(x=>x/2),r=Math.min(...s)*.16,inner=h.map(x=>Math.max(1e-5,x-r));
 for(let axis=0;axis<3;axis++)for(let sign of [-1,1]){let u=(axis+1)%3,w=(axis+2)%3,start=v.length;
  for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){let p=[0,0,0];p[axis]=sign*h[axis];p[u]=(i/n*2-1)*h[u];p[w]=(j/n*2-1)*h[w];let q=p.map((x,k)=>Math.max(-inner[k],Math.min(inner[k],x))),d=p.map((x,k)=>x-q[k]),norm=Math.hypot(...d)||1;v.push(q.map((x,k)=>x+r*d[k]/norm))}
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){let a=start+j*(n+1)+i,b=a+1,c=a+n+1,d=c+1;f.push(...(sign===1?[[a,b,d],[a,d,c]]:[[a,d,b],[a,c,d]]))}
 }
 return {v,f}
}
export function surface(part,detail=32){let {shape,s}=part;if(shape==="box")return box(s,detail<20?3:6);let raw;
 if(shape==="ellipsoid"){let p=[],n=detail<20?9:20;for(let j=0;j<=n;j++){let a=-Math.PI/2+Math.PI*j/n;p.push([.5*Math.sin(a),.5*Math.cos(a)])}raw=rings(p,detail)}
 else if(shape==="armor")raw=rings([[-.5,.27],[-.45,.39],[-.30,.465],[.14,.5],[.36,.47],[.47,.385],[.5,.29]],detail);
 else if(shape==="cylinder")raw=rings([[-.5,.46],[-.44,.5],[.44,.5],[.5,.46]],detail);
 else raw=torus(detail,detail<20?6:12);
 // Torus radius uses size.x for plane diameter; depth from size.y.
 raw.v=raw.v.map(p=>shape==="torus"?[p[0]*s[0],p[1]*s[2],p[2]*s[1]*6.25]:p.map((x,i)=>x*s[i]));return raw
}
export function rotate(p,r){let [x,y,z]=p,[a,b,c]=r;let x1=x*Math.cos(c)-y*Math.sin(c),y1=x*Math.sin(c)+y*Math.cos(c);x=x1;y=y1;let z1=z*Math.cos(b)-x*Math.sin(b);x=x*Math.cos(b)+z*Math.sin(b);z=z1;y1=y*Math.cos(a)-z*Math.sin(a);z=y*Math.sin(a)+z*Math.cos(a);return [x,y1,z]}
export function exportOBJ(config){let data=geometry(config),scale=data.config.height/1.76,lines=["# Digital Valley H1: visual educational design. NOT manufacturing CAD.","mtllib h1-materials.mtl"],offset=1;
 for(const part of data.parts){let m=surface(part),t=part.p.slice();if(part.group.endsWith("Upper"))t=t.map((x,i)=>x+data.pivots[part.group][i]);if(part.group.endsWith("Lower"))t=t.map((x,i)=>x+data.pivots[part.group][i]+data.pivots[part.group.replace("Lower","Upper")][i]);lines.push("o "+part.id,"usemtl "+part.mat);for(let v of m.v){v=rotate(v,part.rot).map((x,i)=>(x+t[i])*scale);lines.push("v "+v.map(x=>x.toFixed(6)).join(" "))}for(let f of m.f)lines.push("f "+f.map(i=>i+offset).join(" "));offset+=m.v.length}
 let mtl="# DV H1 original materials\n";for(const [id,v] of Object.entries(data.materials)){let col=[1,3,5].map(i=>parseInt(v.color.slice(i,i+2),16)/255);mtl+=`newmtl ${id}\nKd ${col.join(" ")}\nKs .35 .35 .35\nNs ${Math.round((1-v.rough)*200)}\n\n`}
 return {obj:lines.join("\n")+"\n",mtl}
}
const CRC_TABLE=Array.from({length:256},(_,i)=>{let c=i;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0});
function crc32(buf){let c=0xffffffff;for(let x of buf)c=CRC_TABLE[(c^x)&255]^(c>>>8);return (c^0xffffffff)>>>0}
export function zipStore(files){const enc=new TextEncoder(),chunks=[],central=[];let pos=0;for(const [filename,value] of Object.entries(files)){const name=enc.encode(filename),data=typeof value==="string"?enc.encode(value):value,crc=crc32(data),lh=new Uint8Array(30+name.length),dv=new DataView(lh.buffer);dv.setUint32(0,0x04034b50,true);dv.setUint16(4,20,true);dv.setUint32(14,crc,true);dv.setUint32(18,data.length,true);dv.setUint32(22,data.length,true);dv.setUint16(26,name.length,true);lh.set(name,30);chunks.push(lh,data);const ch=new Uint8Array(46+name.length),cv=new DataView(ch.buffer);cv.setUint32(0,0x02014b50,true);cv.setUint16(4,20,true);cv.setUint16(6,20,true);cv.setUint32(16,crc,true);cv.setUint32(20,data.length,true);cv.setUint32(24,data.length,true);cv.setUint16(28,name.length,true);cv.setUint32(42,pos,true);ch.set(name,46);central.push(ch);pos+=lh.length+data.length}let end=new Uint8Array(22),v=new DataView(end.buffer);v.setUint32(0,0x06054b50,true);v.setUint16(8,central.length,true);v.setUint16(10,central.length,true);v.setUint32(12,central.reduce((s,x)=>s+x.length,0),true);v.setUint32(16,pos,true);return new Blob([...chunks,...central,end],{type:"application/zip"})}
