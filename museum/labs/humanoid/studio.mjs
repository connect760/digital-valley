import {inspection} from "./inspection.mjs";
import {profiles,bricks,configFor,sanitizeConfig,ARM,pose,plan,projectPackage} from "./design.mjs";
import {zipStore} from "./mesh.mjs";
const $=id=>document.getElementById(id), e=(tag,text,cls)=>{let n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
let config=configFor("manufacturing"), demos=[], angle=0, activePart="full", neutral=true, working=false, attachObject=false, objectAt=null, right=[15,50], frameView=()=>{};
try{const saved=JSON.parse(localStorage.getItem("dv-h1-studio-v1")||"null");if(saved)config=sanitizeConfig(saved)}catch{}

const rad=Math.PI/180, reduced=globalThis.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches??false;
function profile(){return profiles.find(x=>x.id===config.industry)||profiles[0]}
function name(){return config.industry==="custom"&&config.customIndustry?config.customIndustry:profile().name}
function task(){return config.industry==="custom"&&config.customTask?config.customTask:profile().task}
function selectedTarget(){return [+$("targetX").value/100,+$("targetY").value/100]}
function vals(){return [+$("shoulder").value,+$("elbow").value]}
function metrics(){let [s,el]=vals(),p=pose(config,s,el).tip,t=selectedTarget();return {s,el,p,t,error:Math.hypot(p[0]-t[0],p[1]-t[1])}}
function save(){try{localStorage.setItem("dv-h1-studio-v1",JSON.stringify(config))}catch{}}
function stage(i){for(let j=1;j<=4;j++)$("step"+j).classList.toggle("active",j===i)}
function renderMetrics(){const m=metrics();for(const [id,v] of [["shoulder",m.s],["elbow",m.el]])$(id+"Value").value=v+"°";$("targetXValue").value=Math.round(m.t[0]*100)+" cm";$("targetYValue").value=Math.round(m.t[1]*100)+" cm";$("error").textContent=(m.error*100).toFixed(1)+" cm";$("status").textContent=m.error<=ARM.tolerance?"In target":"Adjust pose";$("examples").textContent=String(demos.length);
 const k=pose(config,m.s,m.el);const xy=p=>[75+p[0]*300,86-p[1]*220], [ex,ey]=xy(k.elbow),[hx,hy]=xy(k.tip),[tx,ty]=xy(m.t),[ox,oy]=xy(attachObject?k.tip:objectAt||m.t);
 for(const [id,attrs] of [["diagA",{x2:ex,y2:ey}],["diagB",{x1:ex,y1:ey,x2:hx,y2:hy}],["diagHand",{cx:hx,cy:hy}],["diagElbow",{cx:ex,cy:ey}],["diagTarget",{cx:tx,cy:ty}],["diagObject",{cx:ox,cy:oy}]]) for(const [a,v] of Object.entries(attrs))$(id).setAttribute(a,v);
}
function draw(){renderMetrics();frameView()}
function updateDesign({resetTask=false}={}){config=sanitizeConfig(config);$("configName").textContent="H1 / "+name();$("configSummary").textContent=name()+" · H1";$("industryDesc").textContent=profile().description;$("taskName").textContent=task();$("taskDesc").textContent=profile().description;$("height").value=config.height;$("heightValue").value=config.height.toFixed(2)+" m";$("heightDisplay").textContent=config.height.toFixed(2)+" m";$("toolDisplay").textContent=bricks.tool.options[config.tool];$("sensorDisplay").textContent=bricks.sensor.options[config.sensor];$("customFields").hidden=config.industry!=="custom";$("customIndustry").value=config.customIndustry;$("customTask").value=config.customTask;
 for(const [id] of Object.entries(bricks))$("brick-"+id).value=config[id];for(const btn of $("industries").children)btn.setAttribute("aria-pressed",String(btn.dataset.industry===config.industry));
 if(resetTask){const t=profile().target;$("targetX").value=Math.round(t[0]*100);$("targetY").value=Math.round(t[1]*100);$("shoulder").value=15;$("elbow").value=50;right=[15,50];neutral=true;attachObject=false;objectAt=null;stage(1);$("feedback").textContent=profile().description+" Use Plan reach or Run industry task to simulate the workcell."}
 save();draw();
}
for(const p of profiles){const b=e("button",undefined,"industry");b.dataset.industry=p.id;b.type="button";b.append(e("span",p.icon),e("span",p.name));b.setAttribute("aria-pressed","false");b.onclick=()=>{if(working)return;config=configFor(p.id);updateDesign({resetTask:true})};$("industries").append(b)}
for(const [id,brick] of Object.entries(bricks)){let div=e("div",undefined,"brick"),label=e("label"),badge=e("span",String(Object.keys(bricks).indexOf(id)+1).padStart(2,"0"));label.htmlFor="brick-"+id;label.append(badge,document.createTextNode(brick.title));const select=e("select");select.id="brick-"+id;for(const [c,text] of Object.entries(brick.options)){let o=e("option",text);o.value=c;select.append(o)}select.onchange=()=>{if(working){select.value=config[id];return}config[id]=select.value;updateDesign()};div.append(label,select);$("brickControls").append(div)}
for(const id of ["customIndustry","customTask"])$(id).onchange=()=>{config[id]=$(id).value;updateDesign()};
$("height").oninput=()=>{if(working)return;config.height=+$("height").value;updateDesign()};
$("restore").onclick=()=>{if(working)return;config=configFor(config.industry);updateDesign({resetTask:true})};
for(const id of ["shoulder","elbow","targetX","targetY"])$(id).oninput=()=>{if(working)return;neutral=false;right=vals();attachObject=false;objectAt=null;stage(1);draw()};
function setPose(s,el){$("shoulder").value=s;$("elbow").value=el;right=[s,el];neutral=false;draw()}
function animateTo(p){if(reduced){setPose(p.s,p.e);return Promise.resolve()}let [s0,e0]=vals(),start=performance.now();return new Promise(resolve=>{let last=0;function tick(t){let u=Math.min(1,(t-start)/(config.behavior==="gentle"?850:510));let q=u*u*(3-2*u);if(t-last>35||u>=1){setPose(Math.round(s0+(p.s-s0)*q),Math.round(e0+(p.e-e0)*q));last=t}if(u<1)requestAnimationFrame(tick);else resolve()}requestAnimationFrame(tick)})}
async function executePlan(){if(working)return;working=true;neutral=false;stage(2);let p=plan(config,selectedTarget());$("feedback").textContent="Calculated bounded joint position. Moving virtual arm…";await animateTo(p);stage(4);$("feedback").textContent=p.error<=ARM.tolerance?"Target reached within "+(p.error*100).toFixed(1)+" cm. Record this observation and action as training data.":"This target is outside the current geometry and joint limits. Adjust the target or design height.";working=false}
$("plan").onclick=executePlan;
$("missionRun").onclick=async()=>{if(working)return;working=true;let p=profile();neutral=false;attachObject=false;objectAt=null;stage(2);let start=selectedTarget(),pick=plan(config,start);$("feedback").textContent="Observing virtual "+p.prop+"; calculating reach…";await animateTo(pick);if(pick.error>ARM.tolerance){stage(4);$("feedback").textContent="Initial target is unreachable with the current dimensions and limits.";working=false;return}
 if(config.behavior==="inspection"||config.tool==="inspection"){stage(4);$("feedback").textContent="Inspection position reached. In this kinematic lesson the sensor is represented visually; no image analysis or physical inspection is claimed.";working=false;return}
 attachObject=true;objectAt=null;stage(3);draw();const dest=p.destination;let finish=plan(config,dest);if(finish.error>ARM.tolerance){attachObject=false;objectAt=start;stage(4);$("feedback").textContent="Destination is unreachable. Virtual item remains at the pickup point.";working=false;draw();return}
 $("targetX").value=Math.round(dest[0]*100);$("targetY").value=Math.round(dest[1]*100);await animateTo(finish);attachObject=false;objectAt=dest;stage(4);draw();$("feedback").textContent="Virtual transfer complete: the object followed the gripper to the destination. Final reach error "+(finish.error*100).toFixed(1)+" cm. This is a kinematic demonstration, not contact dynamics.";working=false;
};
$("record").onclick=()=>{if(working)return;let m=metrics();if(m.error>ARM.tolerance){$("feedback").textContent="Record a reachable pose first (within 2.5 cm).";return}demos.push({industry:config.industry,configuration:{...config},observation:{target_m:m.t},action:{shoulder_deg:m.s,elbow_deg:m.el},result:{error_m:m.error,success:true}});draw();$("feedback").textContent="Demonstration "+demos.length+" recorded. Add varied targets to teach the policy."};
$("learn").onclick=async()=>{if(working)return;let candidates=demos.filter(x=>x.industry===config.industry&&Math.abs(x.configuration.height-config.height)<.005);if(!candidates.length){$("feedback").textContent="Record a successful demonstration for this industry and height first.";return}working=true;let t=selectedTarget(),d=candidates.reduce((a,b)=>Math.hypot(...b.observation.target_m.map((x,i)=>x-t[i]))<Math.hypot(...a.observation.target_m.map((x,i)=>x-t[i]))?b:a);stage(3);await animateTo({s:d.action.shoulder_deg,e:d.action.elbow_deg});let m=metrics();stage(4);$("feedback").textContent="Nearest-neighbour imitation policy replayed the closest learned action. Error: "+(m.error*100).toFixed(1)+" cm. "+(m.error<=ARM.tolerance?"Target reached.":"Collect more diverse demonstrations for this configuration.");working=false};
$("reset").onclick=()=>{if(!working)updateDesign({resetTask:true})};$("neutral").onclick=()=>{if(working)return;neutral=true;attachObject=false;objectAt=null;draw()};
for(const part of inspection){let o=e("option",part.label);o.value=part.id;$("inspectPart").append(o)}
function setPart(id,azimuth){let p=inspection.find(p=>p.id===id)||inspection[0];activePart=p.id;angle=typeof azimuth==="number"?azimuth:p.angle;$("inspectPart").value=p.id;$("partCount").textContent=String(inspection.indexOf(p)+1).padStart(2,"0")+" / "+inspection.length;$("partDescription").textContent=p.description;$("eyeStudy").hidden=p.id!=="eyes";frameView()}
$("inspectPart").onchange=()=>setPart($("inspectPart").value);
$("openRegionComponent").onclick=()=>window.dispatchEvent(new CustomEvent("dv-h1-component-region",{detail:activePart}));
for(const [id,step] of [["prevPart",-1],["nextPart",1]])$(id).onclick=()=>{let i=inspection.findIndex(p=>p.id===activePart);setPart(inspection[(i+step+inspection.length)%inspection.length].id)};
for(const [id,v] of [["front",0],["side",Math.PI/2],["back",Math.PI]])$(id).onclick=()=>setPart("full",v);
$("detail").onclick=()=>setPart("full",Math.PI/4);
$("portrait").onclick=()=>setPart("portrait");
setPart("full");
function download(blob,filename){let url=URL.createObjectURL(blob),a=e("a");a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1200)}
function dataset(){return {schema:"dv-h1-imitation/1.0",scope:"virtual kinematic demo only",config,examples:demos}}
$("downloadModel").onclick=async()=>{try{download(zipStore(await modelFiles()),"DV-H1-"+config.industry+"-model.zip");$("downloadNote").textContent="Textured GLB, your configuration and CC0 asset notice exported. Appearance mesh is not fabrication CAD."}catch(err){$("downloadNote").textContent=err.message}};
$("downloadData").onclick=()=>{download(new Blob([JSON.stringify(dataset(),null,2)],{type:"application/json"}),"DV-H1-training.json");$("downloadNote").textContent="Training dataset exported with "+demos.length+" demonstration(s)."};
$("downloadPack").onclick=async()=>{let b=$("downloadPack");b.disabled=true;b.textContent="Preparing project…";try{let files={...(await modelFiles()),"project.json":JSON.stringify(projectPackage(config,demos),null,2),"training.json":JSON.stringify(dataset(),null,2)};
 for(const f of ["design.mjs","mesh.mjs","adapt_visual.py","recolor_visual.py","detail_visual.py","exterior_v2.py","exploded_shell.py","component_library.py","package_components.py","component-map.mjs","component-manifest.json","component-source-links.json","component-manifest.mjs","component-workbench.mjs","parts_catalog.mjs","parts_catalog.csv","anatomy.mjs","inspection.json","inspection.mjs","MANUAL.md","REFERENCES.md","LICENSE.txt"]){let r=await fetch("./"+f);if(!r.ok)throw Error("Resource unavailable: "+f);files[f]=await r.text()}
 files["GENIE-PROJECT-BRIEF.txt"]=projectPackage(config,demos).geniePrompt;
 download(zipStore(files),"DV-H1-"+config.industry+"-engineering-project.zip");$("downloadNote").textContent="Your textured visual model, industry configuration, solver source, training data, manual and Genie brief have been packaged."}catch(err){$("downloadNote").textContent="Project bundle could not be prepared: "+err.message}finally{b.disabled=false;b.textContent="Download H1 project"}};
$("copyPrompt").onclick=async()=>{const t=projectPackage(config,demos).geniePrompt;try{await navigator.clipboard.writeText(t);$("genieStatus").textContent="Project brief copied. Open Digital Bricks Studio and paste it into Genie to continue learning."}catch{download(new Blob([t],{type:"text/plain"}),"DV-H1-Genie-Brief.txt");$("genieStatus").textContent="Project brief downloaded. Paste it into Genie in Digital Bricks Studio."}};
// High-detail, externally sourced CC0 model. The arm lesson is intentionally
// separate from this static appearance mesh; no unvalidated motion is implied.
const asset="./assets/dv-h1-default.glb";
async function modelFiles(){
 const r=await fetch(asset);if(!r.ok)throw Error("3D model unavailable");
 const notice=await fetch("./ASSET-NOTICE.txt");if(!notice.ok)throw Error("Asset notice unavailable");return {"DV-H1-visual.glb":new Uint8Array(await r.arrayBuffer()),"configuration.json":JSON.stringify(config,null,2),"ASSET-NOTICE.txt":await notice.text()};
}
function attachOrbit(element){let last=null;element.onpointerdown=x=>{last=x.clientX;element.setPointerCapture(x.pointerId)};element.onpointermove=x=>{if(last===null)return;angle+=(x.clientX-last)*.012;last=x.clientX;frameView()};element.onpointerup=element.onpointercancel=()=>{last=null}}
function photoView(){
 const c=$("canvas"),img=$("heroFallback");c.hidden=true;img.hidden=false;
 $("renderer").textContent="Rendered model · 360° views";
 $("viewNote").textContent="Explore the full-body orbit or select a body part for a real-model close-up. This device uses renders of the downloadable mesh. Drag to rotate the complete body; select a part to inspect its actual surface.";
 frameView=()=>{const i=((Math.round(angle/(Math.PI/4))%8)+8)%8;const src=activePart==="portrait"?"./assets/h1-portrait.webp":activePart==="full"?"./assets/h1-view-"+i+".webp":"./assets/h1-part-"+activePart+".webp";if(img.getAttribute("src")!==src)img.src=src};
 attachOrbit(img);frameView();
}
async function webglView(){
 try{
  const THREE=await import("three"),{GLTFLoader}=await import("/museum/lib/GLTFLoader.js"),{RoomEnvironment}=await import("/lib/three/addons/environments/RoomEnvironment.js");
  const c=$("canvas"),renderer=new THREE.WebGLRenderer({canvas:c,antialias:true,alpha:false});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.6));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
  const scene=new THREE.Scene();scene.background=new THREE.Color(0x64656a);const env=new RoomEnvironment(),pmrem=new THREE.PMREMGenerator(renderer);scene.environment=pmrem.fromScene(env,.04).texture;env.dispose();pmrem.dispose();
  const cam=new THREE.PerspectiveCamera(34,1,.01,30);
  scene.add(new THREE.HemisphereLight(0xfffaf0,0x9d937d,1.3));
  for(const [p,intensity] of [[[3,5,4],2.5],[[-3,2,2],1.2],[[0,3,-4],1.6]]){let l=new THREE.DirectionalLight(0xffffff,intensity);l.position.set(...p);scene.add(l)}
  const base=new THREE.Mesh(new THREE.CylinderGeometry(.51,.53,.055,96),new THREE.MeshStandardMaterial({color:0xc4a978,metalness:.6,roughness:.28}));base.position.y=-.033;scene.add(base);
  const gltf=await new GLTFLoader().loadAsync(asset),robot=gltf.scene;scene.add(robot);
  const box=new THREE.Box3().setFromObject(robot),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());robot.position.set(-center.x,-box.min.y,-center.z);
  frameView=()=>{const w=c.clientWidth,h=c.clientHeight;if(!w||!h)return;const factor=config.height/size.y;robot.scale.setScalar(factor);robot.position.set(-center.x*factor,-box.min.y*factor,-center.z*factor);renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();const p=inspection.find(p=>p.id===activePart)||inspection[0],k=config.height/1.76,focus=new THREE.Vector3(p.target[0]*k,p.target[2]*k,-p.target[1]*k),dist=p.scale*k/(2*Math.tan(Math.PI*34/360))*Math.max(1,.7/cam.aspect);cam.position.set(focus.x+Math.sin(angle)*dist,focus.y+(p.elev??.12)*dist,focus.z+Math.cos(angle)*dist);cam.lookAt(focus);renderer.render(scene,cam)};
  $("heroFallback").hidden=true;c.hidden=false;$("renderer").textContent="Textured 3D · WebGL";
  $("viewNote").textContent="Rotate the actual textured model and inspect its visible body regions. Industry modules and motion controls configure the separate educational workcell; the appearance mesh is not yet rigged.";
  attachOrbit(c);new ResizeObserver(frameView).observe(c);frameView();
 }catch(err){photoView()}
}
updateDesign({resetTask:true});webglView();
