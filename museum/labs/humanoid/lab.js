const $ = id => document.getElementById(id);
const menagerie = "https://github.com/google-deepmind/mujoco_menagerie/tree/75baad4273c9baa79bbafd158a96098831a96b3a/";
const live = "https://live.mujoco.org/?model=github:";
const mm = "google-deepmind/mujoco_menagerie/75baad4273c9baa79bbafd158a96098831a96b3a/";
const lite = "https://github.com/HybridRobotics/Berkeley-Humanoid-Lite-Assets/tree/fc90fedd008b1e56a22e3c5221548d6b24f49707/data/robots/berkeley_humanoid/berkeley_humanoid_lite";
const hope = "https://github.com/TheRobotStudio/HOPEJr/tree/0a60df1e326b092436edfb011b833fb9a3bc397b/Humanoid";
const models = [
 {name:"Generic Humanoid",by:"MuJoCo / DeepMind",kind:"Simulation only",license:"Apache 2.0",image:"generic.webp",desc:"A generic articulated model for studying joints, balance and simulated movement without a proprietary robot body. It does not include a printable hardware design.",source:"https://github.com/google-deepmind/mujoco/tree/7cc70c801112f1403d0f6bf2c833f93d506524c7/model/humanoid",viewer:live+"google-deepmind/mujoco/7cc70c801112f1403d0f6bf2c833f93d506524c7/model/humanoid/humanoid.xml",links:[["Robot model XML","https://github.com/google-deepmind/mujoco/blob/7cc70c801112f1403d0f6bf2c833f93d506524c7/model/humanoid/humanoid.xml"],["Simulator documentation","https://mujoco.readthedocs.io/"]],credit:"MuJoCo contributors; source render created by Digital Valley from the example model."},
 {name:"Berkeley Humanoid",by:"UC Berkeley Hybrid Robotics",kind:"Simulation only",license:"BSD-3-Clause",image:"berkeley.webp",desc:"A simplified 12-degree-of-freedom humanoid model, useful for studying biped locomotion and balance. The Menagerie package is a simulation description, not a manufacturing kit.",source:menagerie+"berkeley_humanoid",viewer:live+mm+"berkeley_humanoid/scene.xml",links:[["Simulation files",menagerie+"berkeley_humanoid"],["Research project","https://berkeley-humanoid.com/"]],credit:"Hybrid Robotics / UC Berkeley; MuJoCo Menagerie source render, resized."},
 {name:"Berkeley Humanoid Lite",by:"UC Berkeley Hybrid Robotics",kind:"DIY open hardware",license:"CC BY-SA 4.0 assets · MIT code",image:"lite.webp",desc:"A modular, 3D-printable research humanoid. Learn assembly, actuator concepts, robot descriptions and simulation. Printable CAD and the bill of materials are supplied through the original project.",source:"https://github.com/HybridRobotics/berkeley-humanoid-lite",links:[["CAD/print releases","https://berkeley-humanoid-lite.gitbook.io/docs/releases"],["Build guide & parts list","https://berkeley-humanoid-lite.gitbook.io/docs"],["URDF/MJCF model files",lite]],credit:"Berkeley Humanoid Lite Project Developers; adapted render distributed under CC BY-SA 4.0."},
 {name:"HOPE Jr",by:"The Robot Studio · Hugging Face collaboration",kind:"Experimental open hardware",license:"Apache 2.0 · Humanoid directory",image:"hope.webp",desc:"A DIY humanoid research project with published arm, hand, torso and leg design resources. The checked release has a right-leg URDF; the preview shows that actual partial right-leg assembly, not an assembled humanoid. Follow the original instructions for the individual modules.",source:hope,links:[["Printable parts",hope+"/3dprint%20files"],["STEP files",hope+"/STEP"],["Right-leg URDF",hope+"/URDF/Right_Leg"],["Project instructions / BOM",hope+"/README.md"]],credit:"The Robot Studio (Rob Knight); render of published right-leg visual geometry, with package paths resolved and zero-size placeholder geometry omitted."},
 {name:"Apollo",by:"Apptronik",kind:"Simulation only",license:"Apache 2.0",image:"apollo.webp",desc:"A published simulation description of an industrial humanoid. Explore movement and simulated handling; the package does not grant access to the company's complete physical manufacturing design.",source:menagerie+"apptronik_apollo",viewer:live+mm+"apptronik_apollo/scene.xml",links:[["Simulation model",menagerie+"apptronik_apollo"],["Source license","https://github.com/google-deepmind/mujoco_menagerie/blob/75baad4273c9baa79bbafd158a96098831a96b3a/apptronik_apollo/LICENSE"]],credit:"Apptronik and MuJoCo Menagerie contributors; source simulation image resized."}
];
function elt(tag, text, cls){const n=document.createElement(tag); if(text)n.textContent=text;if(cls)n.className=cls;return n}
function link(label,url){const a=elt("a",label);a.href=url;a.target="_blank";a.rel="noopener";return a}
let disposePreview=()=>{}; let previewVersion=0;
function selectModel(i){
 disposePreview(); const version=++previewVersion;
 const m=models[i], s=$("station");s.replaceChildren();
 document.querySelectorAll(".card").forEach((b,j)=>b.setAttribute("aria-pressed",String(i===j)));
 const left=elt("div"),right=elt("div",null,"station-preview");let img=elt("img");img.src="./assets/"+m.image;img.alt=m.name+" source preview";right.append(img);
 left.append(elt("span",m.kind,"badge"),elt("h3",m.name),elt("p",m.by),elt("p",m.desc),elt("p","Licence: "+m.license),elt("p","Source credit: "+m.credit));
 const row=elt("div",null,"source-links");row.append(link("Official source ↗",m.source));m.links.forEach(([label,url])=>row.append(link(label+" ↗",url)));left.append(row);
 const inspect=elt("button","Inspect source geometry in 3D","primary");
 inspect.onclick=async()=>{
  inspect.disabled=true;inspect.textContent="Loading 3D model…";
  try{
   const [THREE,{GLTFLoader}]=await Promise.all([import("three"),import("/museum/lib/GLTFLoader.js")]);
   const gltf=await new GLTFLoader().loadAsync("./assets/"+m.image.replace(".webp",".glb"));
   if(version!==previewVersion)return;
   const c=elt("canvas");c.style.width="100%";c.style.height="330px";c.style.touchAction="pan-y";c.setAttribute("aria-label",m.name+" static source model, drag to rotate");
   const r=new THREE.WebGLRenderer({canvas:c,antialias:true});r.setPixelRatio(Math.min(devicePixelRatio,1.5));r.outputColorSpace=THREE.SRGBColorSpace;
   const sc=new THREE.Scene();sc.background=new THREE.Color(0xeee4ce);const group=gltf.scene;
   const bb=new THREE.Box3().setFromObject(group);const center=bb.getCenter(new THREE.Vector3());const size=bb.getSize(new THREE.Vector3());group.position.sub(center);sc.add(group);
   sc.add(new THREE.HemisphereLight(0xfffaf0,0xa5977d,2.5));const light=new THREE.DirectionalLight(0xffffff,3);light.position.set(3,4,4);sc.add(light);
   const cam=new THREE.PerspectiveCamera(38,1,.001,100);const dist=Math.max(size.x,size.y,size.z)*2.1;let az=0.8,z=.18,drag=null;
   function draw(){const w=c.clientWidth,h=c.clientHeight;if(!w||!h)return;r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();cam.position.set(Math.sin(az)*dist,z*dist,Math.cos(az)*dist);cam.lookAt(0,0,0);r.render(sc,cam)}
   c.addEventListener("pointerdown",e=>{drag=e.clientX;c.setPointerCapture(e.pointerId)});c.addEventListener("pointermove",e=>{if(drag===null)return;az+=(e.clientX-drag)*.012;drag=e.clientX;draw()});for(const ev of ["pointerup","pointercancel"])c.addEventListener(ev,()=>drag=null);
   const cap=elt("p","Static, simplified mesh from the licensed source. Drag horizontally to rotate; not a rigged physics model.","caption");
   right.replaceChildren(c,cap);const ro=new ResizeObserver(draw);ro.observe(c);draw();disposePreview=()=>{ro.disconnect();group.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)for(const mat of [].concat(o.material))mat.dispose()});r.dispose();disposePreview=()=>{};};
   inspect.textContent="3D geometry loaded";
  }catch(e){if(version===previewVersion){inspect.disabled=false;inspect.textContent="Retry 3D inspection";right.replaceChildren(img,elt("p","3D failed to load on this device. Source render and links are still available.","caption"))}}
 };
 left.append(inspect);
 if(m.viewer){const a=link("Open physics simulator ↗",m.viewer);a.className="secondary";left.append(a,elt("p","External open-source MuJoCo viewer opens only on request. Requires a compatible browser.","caption"));}
 else{left.append(elt("p","Source files are linked above. Use the local static 3D inspection view; the actual project files and build documentation remain separate.","caption"))}
 s.append(left,right);
}
models.forEach((m,i)=>{const b=elt("button",null,"card");b.type="button";const art=elt("span",null,"art");const im=elt("img");im.src="./assets/"+m.image;im.alt="";im.loading="lazy";art.append(im);const inner=elt("span",null,"inner");inner.append(elt("span",String(i+1).padStart(2,"0")+" · "+m.kind,"code"),elt("b",m.name),elt("small",m.by));b.append(art,inner);b.setAttribute("aria-pressed","false");b.onclick=()=>selectModel(i);$("cards").append(b)});selectModel(0);

const missions=[
 ["Warehouse","Reach a shelf location to practice moving a virtual parcel.",50,20],
 ["Manufacturing","Reach an assembly position for a lightweight virtual component.",44,29],
 ["Agriculture","Reach a simulated produce bin without damaging the crop.",54,3],
 ["Retail","Reach a sample item on a display shelf.",35,34],
 ["Hospitality","Reach a tray position in a simulated service environment.",49,12],
 ["Scientific laboratory","Reach a virtual sample station in a nonhazardous experiment.",42,25]
];
const A=.34,B=.32, tol=.025, rad=Math.PI/180;const demos=[];
let update3D=()=>{};
missions.forEach(([name],i)=>{const o=elt("option",name);o.value=i;$("mission").append(o)});
function values(){return {s:+$("shoulder").value*rad,e:+$("elbow").value*rad,x:+$("targetX").value/100,y:+$("targetY").value/100}}
function kin(v){const elbow={x:A*Math.cos(v.s),y:A*Math.sin(v.s)};const hand={x:elbow.x+B*Math.cos(v.s+v.e),y:elbow.y+B*Math.sin(v.s+v.e)};return {elbow,hand,error:Math.hypot(hand.x-v.x,hand.y-v.y)}}
function calc(){
 const v=values(),k=kin(v),{elbow,hand,error}=k;
 $("shoulderOut").value=$("shoulder").value+"°";$("elbowOut").value=$("elbow").value+"°";$("targetXOut").value=$("targetX").value+" cm";$("targetYOut").value=$("targetY").value+" cm";$("error").textContent=(error*100).toFixed(1)+" cm";$("status").textContent=error<=tol?"In target":"Adjust pose";$("poses").textContent=demos.length;
 const xy=p=>[130+250*p.x,130-250*p.y], [ex,ey]=xy(elbow),[hx,hy]=xy(hand),[tx,ty]=xy(v);
 for (const [id,attrs] of [["upperLine",{x2:ex,y2:ey}],["lowerLine",{x1:ex,y1:ey,x2:hx,y2:hy}],["armEnd",{cx:hx,cy:hy}],["targetDot",{cx:tx,cy:ty}]]) for(const [name,val] of Object.entries(attrs)) $(id).setAttribute(name,val);
 update3D(v,k);
}
function setMission(){const m=missions[+$("mission").value];$("missionDesc").textContent=m[1];$("targetX").value=m[2];$("targetY").value=m[3];calc()}
$("mission").onchange=setMission;
["shoulder","elbow","targetX","targetY"].forEach(id=>$(id).addEventListener("input",calc));
$("plan").onclick=()=>{
 const v=values();let best={error:Infinity,s:0,e:0};
 // Bounded search of joint positions. This is a reproducible mathematical planner, not trained AI.
 for(let s=-75;s<=75;s++)for(let e=0;e<=135;e++){const err=kin({...v,s:s*rad,e:e*rad}).error;if(err<best.error)best={error:err,s,e}}
 $("shoulder").value=best.s;$("elbow").value=best.e;calc();$("feedback").textContent=best.error<=tol?"Planner found a feasible reach. Observe the sensor feedback, then record the pose as a demonstration.":"The best available joint configuration cannot reach within the tolerance. Move the target closer or adjust the virtual task.";
};
$("record").onclick=()=>{let v=values(),k=kin(v);if(k.error>tol){$("feedback").textContent="Get within 2.5 cm of the target before recording a successful demonstration.";return}demos.push({mission:missions[+$("mission").value][0],observation:{targetX_m:v.x,targetY_m:v.y},action:{shoulder_deg:+$("shoulder").value,elbow_deg:+$("elbow").value},result:{error_m:k.error,success:true}});calc();$("feedback").textContent="Recorded demonstration "+demos.length+". Select another mission or target to build a training set."};
$("policy").onclick=()=>{
 if(!demos.length){$("feedback").textContent="Record a successful demonstration before running the learned policy.";return}
 const v=values();let nearest=demos[0],best=Infinity;
 for(const demo of demos){const e=Math.hypot(v.x-demo.observation.targetX_m,v.y-demo.observation.targetY_m);if(e<best){nearest=demo;best=e}}
 $("shoulder").value=nearest.action.shoulder_deg;$("elbow").value=nearest.action.elbow_deg;calc();
 const outcome=kin(values());
 $("feedback").textContent="Nearest-neighbour imitation policy used the closest recorded observation ("+(best*100).toFixed(1)+" cm away). Result: "+(outcome.error*100).toFixed(1)+" cm error. "+(outcome.error<=tol?"Target reached.":"Generalization failed; collect more varied demonstrations and compare with the planner.");
};
$("reset").onclick=()=>{$("shoulder").value=15;$("elbow").value=50;setMission();$("feedback").textContent="Pose reset; your recorded demonstrations are preserved."};
$("download").onclick=()=>{if(!demos.length){$("feedback").textContent="Record at least one successful pose first.";return}const data={schema:"digital-valley-kinematics-demo-v1",note:"Simulated educational kinematic demonstrations only; not validated hardware actions.",links_m:[A,B],tolerance_m:tol,demonstrations:demos};const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));let a=elt("a");a.href=url;a.download="humanoid-training-data.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);$("feedback").textContent="Training dataset prepared as JSON. It records virtual observations, actions and outcomes."};
setMission();
async function setup3D(){
 try{
  const THREE=await import("three");const canvas=$("scene");
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;
  const scene=new THREE.Scene();scene.background=new THREE.Color(0xf4ecdc);const camera=new THREE.PerspectiveCamera(42,1,.01,20);camera.position.set(2.4,1.55,3.0);camera.lookAt(.25,.93,0);
  scene.add(new THREE.HemisphereLight(0xfffbf2,0x8f8170,2.5));let light=new THREE.DirectionalLight(0xffffff,3);light.position.set(3,4,2);scene.add(light);
  const metal=new THREE.MeshStandardMaterial({color:0xf8f6ed,roughness:.35,metalness:.4}),joint=new THREE.MeshStandardMaterial({color:0xaf8948,roughness:.35,metalness:.72}),dark=new THREE.MeshStandardMaterial({color:0x23383a,roughness:.35}),green=new THREE.MeshStandardMaterial({color:0x168777,emissive:0x074f45,emissiveIntensity:.4});
  const floor=new THREE.Mesh(new THREE.CircleGeometry(2.2,64),new THREE.MeshStandardMaterial({color:0xe6d7b6,roughness:.65}));floor.rotation.x=-Math.PI/2;scene.add(floor);const grid=new THREE.GridHelper(4,20,0xbdaa7f,0xd9c8a7);grid.position.y=.008;scene.add(grid);
  function box(w,h,d,mat,x,y,z){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);scene.add(m);return m}
  function ball(r,mat,x,y,z){const m=new THREE.Mesh(new THREE.SphereGeometry(r,24,16),mat);m.position.set(x,y,z);scene.add(m);return m}
  function segment(radius,length,mat){const m=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,length,24),mat);scene.add(m);return m}
  function align(m,p,q){const delta=new THREE.Vector3().subVectors(q,p);m.position.copy(p).add(q).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.clone().normalize());}
  box(.38,.45,.22,metal,0,1.08,0);box(.29,.16,.21,joint,0,.78,0);box(.25,.27,.22,metal,0,1.50,0);box(.20,.095,.02,dark,0,1.53,.122);ball(.06,joint,0,1.325,0);
  for(const x of [-.11,.11]){ball(.087,joint,x,.7,0);box(.13,.30,.15,metal,x,.51,0);ball(.075,joint,x,.33,0);box(.11,.27,.14,metal,x,.185,0);box(.15,.07,.26,metal,x,.044,.04)}
  ball(.095,joint,-.26,1.27,0);box(.11,.31,.13,metal,-.27,1.06,0);ball(.075,joint,-.27,.88,0);box(.1,.26,.11,metal,-.27,.71,0);box(.1,.1,.11,dark,-.27,.52,0);
  let upper=segment(.075,A,metal),lower=segment(.065,B,metal),shoulder=ball(.095,joint,.26,1.27,0),eb=ball(.075,joint,0,0,0),hand=ball(.065,dark,0,0,0),target=ball(.055,green,0,0,0);
  let ring=new THREE.Mesh(new THREE.TorusGeometry(.082,.008,10,40),green);scene.add(ring);
  // Permit visual orbit without changing the kinematic model and label the simplified learning scene.
  let angle=0,start=null;canvas.addEventListener("pointerdown",e=>{start=e.clientX;canvas.setPointerCapture(e.pointerId)});canvas.addEventListener("pointermove",e=>{if(start===null)return;angle+=(e.clientX-start)*.008;start=e.clientX;camera.position.set(2.4*Math.cos(angle)+3*Math.sin(angle),1.55,3*Math.cos(angle)-2.4*Math.sin(angle));camera.lookAt(.25,.93,0);renderer.render(scene,camera)});canvas.addEventListener("pointerup",()=>{start=null});canvas.addEventListener("pointercancel",()=>{start=null});
  update3D=(v,k)=>{const p=shoulder.position, q=new THREE.Vector3(.26+k.elbow.x,1.27+k.elbow.y,0), r=new THREE.Vector3(.26+k.hand.x,1.27+k.hand.y,0);align(upper,p,q);align(lower,q,r);eb.position.copy(q);hand.position.copy(r);target.position.set(.26+v.x,1.27+v.y,0);ring.position.copy(target.position);renderer.render(scene,camera)};
  function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();calc()}new ResizeObserver(resize).observe(canvas);$("renderer").textContent="Interactive 3D · drag to orbit";resize();
 }catch(e){$("scene").style.display="none";$("fallback").style.display="block";$("renderer").textContent="2D fallback · all controls work";calc()}
}
setup3D();
