import {assetFor} from "./component-map.mjs";
import {componentManifest} from "./component-manifest.mjs";
import {zipStore} from "./mesh.mjs";
const $=id=>document.getElementById(id),base="./assets/components/";
const cache=new Map();let current=null,serial=0,angle=0,tilt=.28,zoom=1,urls=[],scene,renderer,camera,THREE,loader,model,env,webgl=false,webglAttempt;
const enc=new TextDecoder();
function unzipStored(ab){const d=new DataView(ab),bytes=new Uint8Array(ab),map=new Map();let o=0;while(o+30<=d.byteLength&&d.getUint32(o,true)===0x04034b50){const flags=d.getUint16(o+6,true),method=d.getUint16(o+8,true),size=d.getUint32(o+18,true),names=d.getUint16(o+26,true),extra=d.getUint16(o+28,true),start=o+30+names+extra;if(flags&8||method!==0||start+size>d.byteLength)throw Error("Invalid study archive");let name=enc.decode(bytes.subarray(o+30,o+30+names));map.set(name,bytes.subarray(start,start+size));o=start+size}if(!map.has("model.glb"))throw Error("Model missing");return map}
function file(entries,name){const x=entries.get(name);if(!x)throw Error("Study resource missing: "+name);return x}
function blob(entries,name,type){return new Blob([file(entries,name)],{type})}
function requestPack(key){if(cache.has(key)){let v=cache.get(key);cache.delete(key);cache.set(key,v);return v}let p=fetch(base+key+".zip").then(r=>{if(!r.ok)throw Error("Component download unavailable");return r.arrayBuffer()}).then(unzipStored).catch(e=>{cache.delete(key);throw e});cache.set(key,p);while(cache.size>4)cache.delete(cache.keys().next().value);return p}
function safeName(p){return "DV-H1-"+String(p.id).padStart(3,"0")+"-"+p.name.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")}
function download(b,name){const u=URL.createObjectURL(b),a=document.createElement("a");a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1200)}
async function stl(entries){const g=file(entries,"study.stl.gz");if(typeof DecompressionStream==="undefined")return null;return new Uint8Array(await new Response(new Blob([g]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer())}
function disable(on){for(const id of ["componentGLB","componentSTL","componentZIP"])$(id).disabled=on}
function status(s){$("componentStatus").textContent=s}
function clearModel(){if(!model)return;scene.remove(model);model.traverse(o=>{if(o.geometry)o.geometry.dispose();let m=o.material;if(m)for(const a of Array.isArray(m)?m:[m]){for(const v of Object.values(a))if(v?.isTexture)v.dispose();a.dispose()}});model=null}
function selectAngle(i){angle=[Math.PI/4,0,Math.PI/2,Math.PI][i]??0;tilt=i===0?.33:.10;draw();for(const b of document.querySelectorAll("[data-component-angle]"))b.setAttribute("aria-pressed",String(+b.dataset.componentAngle===i))}
function draw(){
 if(webgl&&model&&renderer){
  const c=$("componentCanvas"),w=c.clientWidth,h=c.clientHeight;if(!w||!h)return;
  renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
  const dist=.27/zoom*Math.max(1,.72/camera.aspect);camera.position.set(Math.sin(angle)*Math.cos(tilt)*dist,Math.sin(tilt)*dist,Math.cos(angle)*Math.cos(tilt)*dist);camera.lookAt(0,0,0);renderer.render(scene,camera);
 }else if(urls.length){
  const a=((angle%(Math.PI*2))+Math.PI*2)%(Math.PI*2),values=[Math.PI/4,0,Math.PI/2,Math.PI];let nearest=0,min=Infinity;for(let i=0;i<4;i++){const d=Math.min(Math.abs(a-values[i]),Math.PI*2-Math.abs(a-values[i]));if(d<min){min=d;nearest=i}}
  $("componentRender").src=urls[nearest];$("componentRender").style.transform="scale("+zoom+")";
 }
}
async function launch3D(){
 if(webglAttempt)return webglAttempt;
 webglAttempt=(async()=>{try{
  THREE=await import("three");const {GLTFLoader}=await import("/museum/lib/GLTFLoader.js");const {RoomEnvironment}=await import("/lib/three/addons/environments/RoomEnvironment.js");loader=new GLTFLoader();const c=$("componentCanvas");
  renderer=new THREE.WebGLRenderer({canvas:c,antialias:true,alpha:false});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
  scene=new THREE.Scene();scene.background=new THREE.Color(0x66696d);const room=new RoomEnvironment(),pmrem=new THREE.PMREMGenerator(renderer);env=pmrem.fromScene(room,.04).texture;scene.environment=env;room.dispose();pmrem.dispose();
  camera=new THREE.PerspectiveCamera(34,1,.001,10);scene.add(new THREE.HemisphereLight(0xfff8ed,0x8b847a,1.5));
  for(const [p,power] of [[[-.18,-.1,.24],2.7],[[.22,.18,.2],2.4],[[.05,.2,-.22],1.8]]){const l=new THREE.DirectionalLight(0xffffff,power);l.position.set(...p);scene.add(l)}
  new ResizeObserver(draw).observe(c);webgl=true;return true
 }catch(e){webgl=false;return false}})();return webglAttempt
}
async function showMesh(entries,token){
 const available=await launch3D();if(token!==serial||!available)return;
 try{
  const bytes=file(entries,"model.glb");const ab=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);
  const gltf=await new Promise((resolve,reject)=>loader.parse(ab,"",resolve,reject));if(token!==serial){gltf.scene.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose?.()});return}
  clearModel();model=gltf.scene;scene.add(model);const box=new THREE.Box3().setFromObject(model),center=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3()),factor=.1/Math.max(size.x,size.y,size.z);model.scale.setScalar(factor);model.position.set(-center.x*factor,-center.y*factor,-center.z*factor);
  $("componentCanvas").hidden=false;$("componentRender").hidden=true;$("componentMode").textContent="LIVE 3D · ROTATE & ZOOM";status("Actual downloadable 3D study mesh loaded. Drag to orbit.");draw();
 }catch(e){$("componentCanvas").hidden=true;$("componentRender").hidden=false;$("componentMode").textContent="ACTUAL MODEL · RENDERED VIEWS";status("This device uses rendered views of the same GLB; all downloads remain available.")}
}
export async function openComponent(p){
 const key=assetFor(p),m=componentManifest[key];if(!m){status("No study geometry available for this position.");return}
 const token=++serial;clearModel();current={p,key,m,entries:null};angle=Math.PI/4;tilt=.33;zoom=1;for(const x of urls)URL.revokeObjectURL(x);urls=[];
 $("componentRender").hidden=false;$("componentCanvas").hidden=true;$("componentRender").style.transform="none";$("componentRender").removeAttribute("src");
 $("componentName").textContent=p.name;$("componentNumber").textContent=String(p.id).padStart(3,"0");$("componentRegion").textContent=p.regionLabel;
 $("componentReferenceLabel").textContent=m.label;$("componentKind").textContent=m.kind;$("componentDescription").textContent=m.description;
 $("componentScale").textContent="Independent 100 mm maximum-dimension display study";$("componentGeometry").textContent=m.triangles.toLocaleString()+" triangles";$("componentLink").textContent=m.source;$("componentLink").hidden=!m.source.startsWith("https://");$("componentAttribution").hidden=m.source.startsWith("https://");$("componentAttribution").textContent=m.source;if(m.source.startsWith("https://"))$("componentLink").href=m.source;
 $("componentMode").textContent="LOADING ACTUAL MODEL";status("Loading the selected 3D reference. Other conceptual positions can share the same reference geometry.");disable(true);
 try{
  const entries=await requestPack(key);if(token!==serial)return;current.entries=entries;
  urls=[0,1,2,3].map(i=>URL.createObjectURL(blob(entries,"angle-"+i+".webp","image/webp")));$("componentRender").src=urls[0];
  $("componentMode").textContent="ACTUAL MODEL · FOUR RENDERED VIEWS";status("Rendered views of the downloadable 3D geometry. Try front, side or rear.");disable(false);selectAngle(0);showMesh(entries,token)
 }catch(e){if(token===serial){status("The component could not load: "+e.message);disable(true)}}
}
export function initComponents(){
 disable(true);
 for(const b of document.querySelectorAll("[data-component-angle]"))b.onclick=()=>selectAngle(+b.dataset.componentAngle);
 for(const id of ["componentPlus","componentMinus"])$(id).onclick=()=>{zoom=Math.max(.65,Math.min(2.4,zoom+(id==="componentPlus"?.22:-.22)));draw()};
 $("componentReset").onclick=()=>{zoom=1;selectAngle(0)};
 for(const id of ["componentCanvas","componentRender"]){const el=$(id);let last;
  el.onpointerdown=e=>{last=[e.clientX,e.clientY];el.setPointerCapture(e.pointerId)};el.onpointermove=e=>{if(!last)return;angle+=(e.clientX-last[0])*.012;if(webgl&&model)tilt=Math.max(-1.15,Math.min(1.15,tilt+(e.clientY-last[1])*.006));last=[e.clientX,e.clientY];draw()};el.onpointerup=el.onpointercancel=()=>last=null;
 }
 $("componentGLB").onclick=()=>{if(current?.entries)download(blob(current.entries,"model.glb","model/gltf-binary"),safeName(current.p)+".glb")};
 $("componentSTL").onclick=async()=>{let c=current;if(!c?.entries)return;try{let data=await stl(c.entries);if(data)download(new Blob([data],{type:"model/stl"}),safeName(c.p)+"-display-study.stl");else download(blob(c.entries,"study.stl.gz","application/gzip"),safeName(c.p)+"-display-study.stl.gz")}catch(e){status("STL download unavailable: "+e.message)}};
 $("componentZIP").onclick=async()=>{let c=current;if(!c?.entries)return;try{const data=await stl(c.entries),files={"model.glb":file(c.entries,"model.glb"),"NOTICE.txt":file(c.entries,"NOTICE.txt"),"position.json":JSON.stringify({position:c.p,reference:c.m},null,2),"render.webp":file(c.entries,"angle-0.webp")};if(data)files["display-study.stl"]=data;else files["display-study.stl.gz"]=file(c.entries,"study.stl.gz");download(zipStore(files),safeName(c.p)+"-study-package.zip")}catch(e){status("Study package unavailable: "+e.message)}};
}
