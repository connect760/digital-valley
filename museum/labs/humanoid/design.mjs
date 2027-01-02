// Digital Valley H1 — original parametric virtual geometry and configuration.
// This is an educational concept, not fabrication-ready precision CAD or a controller.
export const VERSION = "DV-H1/1.0";
export const profiles = [
 {id:"manufacturing",name:"Manufacturing",icon:"⚙",task:"Precision assembly",description:"Align a lightweight component with a virtual assembly fixture.",shell:"standard",tool:"precision",sensor:"stereo",power:"extended",behavior:"precision",target:[.44,.19],destination:[.39,.34],prop:"component"},
 {id:"agriculture",name:"Agriculture",icon:"✳",task:"Produce handling",description:"Approach a simulated ripe fruit and move it to a sorting tray.",shell:"weather",tool:"soft",sensor:"crop",power:"extended",behavior:"gentle",target:[.49,.07],destination:[.35,.27],prop:"fruit"},
 {id:"mining",name:"Mining & inspection",icon:"◇",task:"Remote visual inspection",description:"Position a virtual inspection sensor near a sample marker in a safe digital workcell.",shell:"rugged",tool:"inspection",sensor:"depth",power:"extended",behavior:"inspection",target:[.52,.04],destination:[.36,.28],prop:"marker"},
 {id:"logistics",name:"Logistics",icon:"▣",task:"Parcel sorting",description:"Reach a virtual parcel and transfer it to a marked staging position.",shell:"standard",tool:"gripper",sensor:"barcode",power:"extended",behavior:"precision",target:[.48,.13],destination:[.38,.31],prop:"parcel"},
 {id:"retail",name:"Retail & hospitality",icon:"◈",task:"Customer-service assistance",description:"Move a lightweight demonstration item to a service counter.",shell:"standard",tool:"dexterous",sensor:"stereo",power:"standard",behavior:"gentle",target:[.43,.18],destination:[.38,.31],prop:"parcel"},
 {id:"workplace",name:"Human resources",icon:"◎",task:"Workplace orientation",description:"Present a virtual orientation prop at a welcome desk. No hiring or employee-evaluation decisions.",shell:"standard",tool:"dexterous",sensor:"stereo",power:"standard",behavior:"gentle",target:[.39,.23],destination:[.36,.34],prop:"tablet"},
 {id:"science",name:"Scientific research",icon:"✧",task:"Nonhazardous sample handling",description:"Position a virtual sample holder at a laboratory station.",shell:"standard",tool:"precision",sensor:"depth",power:"standard",behavior:"precision",target:[.46,.16],destination:[.37,.30],prop:"sample"},
 {id:"healthcare",name:"Healthcare support",icon:"+",task:"Supply assistance",description:"Transfer a simulated supply item without patient contact or medical decision-making.",shell:"clean",tool:"soft",sensor:"stereo",power:"standard",behavior:"gentle",target:[.48,.10],destination:[.36,.29],prop:"parcel"},
 {id:"construction",name:"Construction & facilities",icon:"▧",task:"Visual site inspection",description:"Reach a virtual inspection point on an inert panel; no machine operation.",shell:"rugged",tool:"inspection",sensor:"depth",power:"extended",behavior:"inspection",target:[.50,.08],destination:[.38,.29],prop:"marker"},
 {id:"environment",name:"Environmental services",icon:"◉",task:"Recyclable-object sorting",description:"Practice sorting a simulated recyclable object into a staging area.",shell:"weather",tool:"gripper",sensor:"barcode",power:"extended",behavior:"precision",target:[.46,.13],destination:[.37,.33],prop:"parcel"},
 {id:"custom",name:"Custom industry",icon:"＋",task:"Custom workcell",description:"Select the body, tool, perception and behavior bricks; set your own safe digital reach task.",shell:"standard",tool:"dexterous",sensor:"stereo",power:"standard",behavior:"precision",target:[.46,.14],destination:[.36,.30],prop:"parcel"}
];
export const bricks = {
 shell:{title:"Body Brick",options:{standard:"Ceramic alloy concept",weather:"Weather-resistant concept",rugged:"Rugged protective concept",clean:"Clean-surface concept"}},
 tool:{title:"Hand Brick",options:{dexterous:"Five-finger hand",precision:"Precision pinch gripper",soft:"Soft two-finger tool",gripper:"Parcel gripper",inspection:"Inspection sensor tool"}},
 sensor:{title:"Perception Brick",options:{stereo:"Stereo vision",crop:"Optical crop sensor",depth:"Depth inspection",barcode:"Barcode / visual reader"}},
 power:{title:"Power Brick",options:{standard:"Standard module",extended:"Extended module"}},
 behavior:{title:"Intelligence Brick",options:{precision:"Bounded precision",gentle:"Gentle motion",inspection:"Observe and report"}},
 finish:{title:"Finish Brick",options:{pearl:"Pearl + champagne",graphite:"Graphite + champagne",silver:"Silver + teal"}}
};
export function configFor(id){const p=profiles.find(x=>x.id===id)||profiles[0];return {industry:p.id,shell:p.shell,tool:p.tool,sensor:p.sensor,power:p.power,behavior:p.behavior,finish:"pearl",height:1.76,customIndustry:"",customTask:""}}
export function sanitizeConfig(obj={}){const c=configFor(obj.industry);for(const [k,b] of Object.entries(bricks))if(Object.hasOwn(b.options,obj[k]))c[k]=obj[k];let h=Number(obj.height);if(Number.isFinite(h))c.height=Math.min(1.9,Math.max(1.5,h));c.customIndustry=typeof obj.customIndustry==="string"?obj.customIndustry.slice(0,80):"";c.customTask=typeof obj.customTask==="string"?obj.customTask.slice(0,160):"";return c}
export function materials(c){
 const shell=c.finish==="graphite"?"#383c41":c.finish==="silver"?"#bec8ca":c.shell==="rugged"?"#d2cfbf":c.shell==="weather"?"#e6e6d4":"#f4f3ec";
 return {shell:{color:shell,metal:.24,rough:.31},trim:{color:c.finish==="silver"?"#459d9a":"#bd9450",metal:.8,rough:.2},joint:{color:"#2a3032",metal:.55,rough:.26},dark:{color:"#101619",metal:.22,rough:.33},glass:{color:"#071015",metal:.12,rough:.18},light:{color:"#54d9e6",metal:.18,rough:.2,emission:.6},steel:{color:"#9ba9ab",metal:.88,rough:.26},soft:{color:"#738c78",metal:.08,rough:.76}}
}
export const pivots={rightUpper:[.255,1.38,0],leftUpper:[-.255,1.38,0],rightLower:[0,-.285,0],leftLower:[0,-.285,0]};
export const ARM={upper:.285,lower:.305,shoulderX:.255,shoulderY:1.38,shoulderMin:-75,shoulderMax:75,elbowMin:0,elbowMax:135,tolerance:.025};
export function geometry(input={}){
 const c=sanitizeConfig(input);const parts=[];
 const add=(id,shape,p,s,mat="shell",group="root",rot=[0,0,0])=>parts.push({id,shape,p,s,mat,group,rot});
 const b=(id,p,s,mat,group,rot)=>add(id,"box",p,s,mat,group,rot);
 const armor=(id,p,s,mat,group,rot)=>add(id,"armor",p,s,mat,group,rot);
 const e=(id,p,s,mat,group,rot)=>add(id,"ellipsoid",p,s,mat,group,rot);
 const y=(id,p,s,mat,group,rot)=>add(id,"cylinder",p,s,mat,group,rot);
 const ring=(id,p,s,mat,group,rot)=>add(id,"torus",p,s,mat,group,rot);
 // Deliberately distinctive full-shell head with sculpted crown, black inset visor, gold central detail.
 e("cranial-shell",[0,1.61,0],[.245,.272,.235],"shell");
 e("faceplate",[0,1.617,.084],[.211,.204,.107],"glass");
 b("visor-light",[0,1.607,.139],[.052,.005,.008],"trim");
 e("chin",[0,1.518,.047],[.162,.049,.155],"shell");
 for(const sign of [-1,1]){
  y("ear-"+sign,[sign*.121,1.61,0],[.072,.026,.072],"trim","root",[0,0,Math.PI/2]);
  y("ear-inset-"+sign,[sign*.141,1.61,0],[.036,.014,.036],"dark","root",[0,0,Math.PI/2]);
 }
 y("neck",[0,1.477,0],[.097,.095,.097],"joint");ring("neck-gold",[0,1.492,0],[.102,.011,.102],"trim","root",[Math.PI/2,0,0]);
 // Tapered chest/waist enclosure; visible central service spine and split chest armor.
 e("torso-core",[0,1.29,0],[.412,.376,.212],"joint");
 armor("chest-shell",[0,1.335,.028],[.407,.285,.221],"shell");
 armor("lower-torso",[0,1.135,.005],[.285,.195,.185],"shell");
 b("chest-inset",[0,1.323,.137],[.216,.094,.024],"dark");
 b("chest-signature",[0,1.35,.155],[.132,.011,.012],"trim");
 b("chest-signal",[0,1.321,.155],[.047,.01,.01],"light");
 for(const sign of [-1,1]){
  e("clavicle-"+sign,[sign*.132,1.4,.014],[.17,.14,.18],"shell");
  e("waist-side-"+sign,[sign*.112,1.115,-.005],[.095,.145,.155],"joint");
 }
 y("waist-drive",[0,1.038,0],[.155,.11,.155],"joint");ring("waist-trim",[0,1.058,0],[.167,.016,.167],"trim","root",[Math.PI/2,0,0]);
 armor("pelvis",[0,.977,0],[.295,.164,.192],"shell");
 e("pelvis-insert",[0,.963,.068],[.157,.116,.081],"dark");
 // Back-mounted interchangeable battery enclosure and sensing module.
 b("battery-pack",[0,1.263,-.122],[.166,c.power==="extended"?.266:.18,.09],"shell");
 b("battery-trim",[0,1.275,-.18],[.106,.031,.014],"trim");
 if(c.sensor==="depth")b("depth-array",[0,1.77,.012],[.146,.032,.067],"dark");
 if(c.sensor==="crop"){b("crop-optics",[0,1.76,.038],[.11,.035,.07],"dark");for(const sign of [-1,1])e("crop-lens-"+sign,[sign*.029,1.764,.076],[.036,.028,.016],"light")}
 if(c.sensor==="barcode")b("reader",[0,1.606,.146],[.084,.02,.015],"trim");
 if(c.sensor==="stereo")for(const sign of [-1,1])e("stereo-"+sign,[sign*.052,1.624,.133],[.012,.012,.009],"glass");
 // Articulated forearms and modular hands; these are independent assembly groups.
 for(const side of ["right","left"]){
  const upper=side+"Upper",lower=side+"Lower";
  e(side+"-shoulder-core",[0,0,0],[.146,.146,.145],"joint",upper);
  e(side+"-shoulder-guard",[0,-.022,0],[.16,.133,.165],"shell",upper);
  armor(side+"-upper-arm",[0,-.155,0],[.103,.216,.107],"shell",upper);
  y(side+"-upper-drive",[0,-.239,0],[.083,.055,.083],"steel",upper);
  e(side+"-elbow",[0,0,0],[.099,.099,.102],"joint",lower);
  y(side+"-elbow-ring",[0,0,.048],[.068,.018,.068],"trim",lower,[Math.PI/2,0,0]);
  armor(side+"-forearm",[0,-.132,0],[.115,.204,.114],"shell",lower);
  b(side+"-forearm-panel",[0,-.119,.059],[.043,.117,.016],"dark",lower);
  y(side+"-wrist",[0,-.264,0],[.07,.055,.07],"trim",lower);
  const tool=side==="right"?c.tool:"dexterous";
  if(tool==="dexterous"){
   b(side+"-palm",[0,-.31,0],[.077,.081,.047],"dark",lower);
   for(let k=0;k<4;k++){const x=(k-1.5)*.019; b(side+"-finger-"+k,[x,-.361,0],[.015,.049,.023],"shell",lower); e(side+"-tip-"+k,[x,-.391,.006],[.013,.028,.02],"joint",lower)}
   b(side+"-thumb",[.05,-.335,.008],[.024,.051,.026],"shell",lower,[0,0,-.48]);
  }else if(tool==="inspection"){
   b(side+"-sensor-tool",[0,-.317,0],[.09,.08,.072],"dark",lower);e(side+"-probe-lens",[0,-.359,0],[.06,.023,.06],"light",lower)
  }else{
   b(side+"-grip-base",[0,-.31,0],[.092,.06,.066],"dark",lower);
   const gap=tool==="gripper"?.048:tool==="soft"?.036:.026;
   for(const sign of [-1,1]){b(side+"-jaw-"+sign,[sign*gap,-.365,0],[.023,.07,.043],tool==="soft"?"soft":"shell",lower,[0,0,sign*.16]);b(side+"-jaw-tip-"+sign,[sign*(gap-.009),-.399,0],[.027,.026,.042],"joint",lower)}
  }
 }
 // Biped stance with original continuous thigh and shin guards, feet and visible joint housings.
 for(const sign of [-1,1]){
  const x=sign*.105;
  e("hip-"+sign,[x,.9,0],[.136,.137,.153],"joint");
  armor("thigh-"+sign,[x,.72,.01],[.146,.323,.156],"shell");
  b("thigh-insert-"+sign,[x,.72,.087],[.053,.171,.017],"dark");
  e("knee-"+sign,[x,.512,0],[.126,.132,.129],"joint");
  e("knee-shell-"+sign,[x,.517,.061],[.125,.105,.07],"shell");
  b("knee-signature-"+sign,[x,.524,.102],[.056,.013,.01],"trim");
  armor("shin-"+sign,[x,.321,.005],[.12,.318,.135],"shell");
  b("shin-panel-"+sign,[x,.333,.073],[.036,.174,.014],"joint");
  y("ankle-"+sign,[x,.142,0],[.085,.096,.085],"joint");
  b("foot-"+sign,[x,.075,.054],[.132,.10,.236],"shell");
  b("sole-"+sign,[x,.027,.055],[.133,.042,.243],"dark");
  b("foot-trim-"+sign,[x,.054,.166],[.1,.015,.018],"trim");
 }
 if(c.shell==="rugged"||c.shell==="weather"){
  for(const sign of [-1,1]){b("shoulder-protective-"+sign,[sign*.21,1.34,-.022],[.073,.12,.18],"trim");b("shin-protective-"+sign,[sign*.105,.335,.088],[.087,.197,.04],c.shell==="rugged"?"joint":"soft")}
 }
 return {version:VERSION,config:c,pivots,parts,materials:materials(c)};
}
export function pose(config,s,e){const k=sanitizeConfig(config).height/1.76, a=ARM.upper*k,b=ARM.lower*k,rad=Math.PI/180,sr=s*rad,er=e*rad;const elbow=[a*Math.cos(sr),a*Math.sin(sr)];return {elbow,tip:[elbow[0]+b*Math.cos(sr+er),elbow[1]+b*Math.sin(sr+er)],lengths:[a,b]}}
export function plan(config,target){let best={error:Infinity,s:0,e:0};for(let s=ARM.shoulderMin;s<=ARM.shoulderMax;s++)for(let e=ARM.elbowMin;e<=ARM.elbowMax;e++){const p=pose(config,s,e).tip;const error=Math.hypot(p[0]-target[0],p[1]-target[1]);if(error<best.error)best={s,e,error}}return best}
export function projectPackage(config,examples=[]){let c=sanitizeConfig(config),p=profiles.find(x=>x.id===c.industry);return {schema:"digital-valley-h1-design/1.0",name:"Digital Valley H1",status:"educational virtual prototype; not certified physical CAD",industry:c.industry==="custom"&&c.customIndustry?c.customIndustry:p.name,configuration:c,bricks:Object.entries(bricks).map(([id,b])=>({id,title:b.title,selected:c[id],label:b.options[c[id]]})),simulationGeometry:geometry(c),appearance:{file:"DV-H1-visual.glb",license:"CC0 1.0",source:"Mint; static visual study mesh, not rigged or fabrication CAD"},training:{task:c.industry==="custom"&&c.customTask?c.customTask:p.task,description:p.description,waypoints_m:[p.target,p.destination],examples},geniePrompt:"Help me study and improve my Digital Valley H1 virtual "+(c.industry==="custom"&&c.customIndustry?c.customIndustry:p.name)+" design. Configuration: "+JSON.stringify(c)+". Explain component tradeoffs, source permissible research resources, and create a supervised simulation and learning plan. Do not claim manufacturability or enable real robot control without independently validated safety engineering.",notice:"Original parametric educational workcell geometry; separate CC0 visual model. No manufacturing tolerances, certified actuators, firmware, wiring or physical robot-control functionality is supplied."}}
