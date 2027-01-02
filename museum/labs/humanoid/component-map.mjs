// The 254 positions use actual H1 exterior pieces or a shared educational
// component reference. A shared reference is never presented as exact hardware.
const sideOf=p=>p.region.startsWith("left-")?"left":p.region.startsWith("right-")?"right":null;
export function assetFor(p){
 const name=p.name.toLowerCase(),side=sideOf(p),type=p.type;
 if(type==="crest")return "crest";
 if(type==="shell"){
  if(p.region==="head")return "head-shell";
  if(p.region==="neck")return "neck-shell";
  if(p.region==="thorax")return "chest-shell";
  if(p.region==="power")return "enclosure";
  if(p.region==="pelvis")return name.includes("abdominal")?"waist-shell":"pelvis-shell";
  if(side){
   if(p.region.endsWith("arm"))return side+"-"+(name.includes("shoulder")?"shoulder":name.includes("upper-arm")?"upper-arm":"forearm");
   if(p.region.endsWith("hand"))return side+"-hand";
   if(p.region.endsWith("leg"))return side+"-"+(name.includes("knee")?"knee":name.includes("thigh")?"thigh":"shin");
   if(p.region.endsWith("foot"))return side+"-foot";
  }
 }
 if(type==="link"){
  if(name.includes("thumb"))return name.includes("distal")?"thumb-distal":"thumb-proximal";
  if(name.includes("finger segment set"))return "finger";
  if(name.includes("proximal segment"))return "finger-proximal";
  if(name.includes("middle segment"))return "finger-middle";
  if(name.includes("distal segment"))return "finger-distal";
  if(p.region.endsWith("foot")&&name.includes("frame"))return "foot-frame";
 }
 if(type==="bolt"&&name.includes("joint pin"))return "hinge-pin";
 if(type==="housing"&&name.includes("knee"))return "knee-joint";
 if(type==="housing"&&(p.region==="neck"||name.includes("neck")))return "neck-joint";
 if(type==="motor"&&p.region==="neck")return "neck-joint";
 if(type==="motor"&&name.includes("knee"))return "knee-joint";
 if(type==="motor"&&name.includes("thumb"))return "thumb";
 if(type==="shell")return "enclosure";
 return type;
}
export const regionSelections={full:37,portrait:1,eyes:5,neck:25,chest:37,shoulders:101,elbows:111,hands:147,waist:85,hips:94,knees:209,feet:239,back:38};
