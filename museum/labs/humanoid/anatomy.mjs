import {assetFor,regionSelections} from "./component-map.mjs";
import {componentManifest,thumbSheet} from "./component-manifest.mjs";
import {initComponents,openComponent} from "./component-workbench.mjs";
import {groups,parts,partTypes} from "./parts_catalog.mjs";
const $=id=>document.getElementById(id),NS="http://www.w3.org/2000/svg";
const S=(tag,attrs={},value)=>{let n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));if(value!==undefined)n.textContent=value;return n};
const add=(p,tag,attrs={},v)=>p.appendChild(S(tag,attrs,v));
const code=p=>String(p.id).padStart(3,"0"), gold="#a57a35",cream="#fffdf8",ink="#302b23",soft="#b9a47d",grey="#ededeb";
const icons={
 shell:'<path d="M5 7Q16 0 27 7L29 24Q16 31 3 24Z" fill="#fffdf8"/><path d="M7 10L25 10M8 22L24 22"/>',
 link:'<path d="M5 8L12 5L27 23L20 27Z" fill="#e2c98e"/><circle cx="9" cy="9" r="3" fill="#fffdf8"/><circle cx="23" cy="23" r="3" fill="#fffdf8"/>',
 lens:'<circle cx="16" cy="16" r="13" fill="#e6d8b5"/><circle cx="16" cy="16" r="9" fill="#fffdf8"/><circle cx="16" cy="16" r="5" fill="#c2994f"/>',
 sensor:'<rect x="5" y="5" width="22" height="22" rx="4" fill="#e6d8b5"/><circle cx="16" cy="16" r="6" fill="#fffdf8"/><circle cx="16" cy="16" r="2" fill="#b28b42"/><path d="M2 10h3M2 22h3M27 10h3M27 22h3"/>',
 speaker:'<path d="M5 9h7l9-6v26l-9-6H5z" fill="#f4e7c6"/><path d="M24 10q7 6 0 12M27 6q11 10 0 20"/>',
 board:'<rect x="3" y="5" width="26" height="22" rx="2" fill="#e2d4b3"/><rect x="11" y="10" width="10" height="10" rx="1" fill="#b88b43"/><path d="M5 9h6M5 14h6M5 20h6M21 9h6M21 14h6M21 20h6M15 5v5M15 20v7"/>',
 connector:'<path d="M5 9h21v14H5z" fill="#f2e3be"/><path d="M9 7v-3M14 7v-3M19 7v-3M24 7v-3M9 25v3M14 25v3M19 25v3M24 25v3"/>',
 wire:'<path d="M2 22C9 22 6 7 16 7S24 24 30 24M2 18C9 18 6 3 16 3S24 20 30 20" fill="none" stroke-width="2.5"/><rect x="1" y="17" width="4" height="7" rx="1" fill="#e5cf9d"/><rect x="27" y="19" width="4" height="7" rx="1" fill="#e5cf9d"/>',
 bolt:'<path d="M10 3h12l5 8-5 8H10l-5-8z" fill="#d8b778"/><path d="M13 19h6v11h-6z" fill="#f3e7cc"/><path d="M13 21h6M13 24h6M13 27h6"/>',
 seal:'<ellipse cx="16" cy="16" rx="14" ry="10" fill="#e1c796"/><ellipse cx="16" cy="16" rx="9" ry="5" fill="#fffdf8"/>',
 housing:'<path d="M5 7h22v18H5z" fill="#fffdf8"/><circle cx="16" cy="16" r="11" fill="#d3b37a"/><circle cx="16" cy="16" r="6" fill="#f8f0dc"/>',
 motor:'<path d="M6 8h20v17H6z" fill="#dfc38a"/><ellipse cx="16" cy="8" rx="10" ry="4" fill="#fffdf8"/><path d="M10 11v12M15 12v12M20 11v12M16 4V1" stroke-width="2"/><ellipse cx="16" cy="25" rx="10" ry="3" fill="#d0aa62"/>',
 gear:'<path d="M12 2h8l1 4 4-1 4 5-2 4 4 2-1 6-5 1-1 5-6 2-3-4-5 2-4-5 2-4-5-3 2-6 5-1z" fill="#d0b27c"/><circle cx="16" cy="16" r="6" fill="#fffdf8"/>',
 bearing:'<circle cx="16" cy="16" r="14" fill="#d3b77f"/><circle cx="16" cy="16" r="10" fill="#fffdf8"/><circle cx="16" cy="16" r="6" fill="#d3b77f"/><circle cx="16" cy="16" r="3" fill="#fffdf8"/>',
 pad:'<rect x="4" y="7" width="24" height="18" rx="5" fill="#e7d6b0"/><path d="M8 11h16M8 16h16M8 21h16"/>',
 crest:'<path d="M5 5h22v12q-3 9-11 13Q8 26 5 17Z" fill="#fffdf8"/><path d="M9 8h14v10q-3 5-7 8-5-3-7-8z" fill="#d6b36d"/><path d="M12 13l4 5 4-5"/>',
 switch:'<rect x="4" y="9" width="24" height="15" rx="3" fill="#e4d4ae"/><circle cx="12" cy="16" r="5" fill="#fffdf8"/><path d="M12 16l9-8" stroke-width="2"/>',
 cell:'<path d="M6 6h20v23H6z" fill="#e7d8b5"/><path d="M11 3h11v3H11z" fill="#c8a261"/><path d="M13 13h6M16 10v6M13 23h6"/>',
 fuse:'<rect x="7" y="6" width="18" height="20" rx="4" fill="#fffdf8"/><rect x="7" y="6" width="18" height="5" fill="#d3b87e"/><rect x="7" y="21" width="18" height="5" fill="#d3b87e"/><path d="M12 16h8"/>',
 fan:'<rect x="3" y="3" width="26" height="26" rx="3" fill="#f6eedb"/><circle cx="16" cy="16" r="11"/><path d="M16 16Q23 2 25 11Q27 16 16 16Q29 22 20 26Q14 28 16 16Q3 23 7 13Q9 8 16 16" fill="#bd9953"/><circle cx="16" cy="16" r="3" fill="#fffdf8"/>'
};
let scale=1,revealed=false,selected=1,filter="all",search="";
const W=1500,H=1730,cardW=458,groupEls=new Map(),partEls=new Map();
function build(){
 const svg=$("anatomySvg");svg.setAttribute("viewBox",`0 0 ${W} ${H}`);svg.setAttribute("xmlns",NS);
 const defs=add(svg,"defs");
 add(defs,"image",{id:"component-thumbnail-sheet",href:"./assets/components/component-thumbs.webp",x:0,y:0,width:thumbSheet.width,height:thumbSheet.height,"data-thumbs":"true"});for(const [key,m] of Object.entries(componentManifest)){let sym=add(defs,"symbol",{id:"component-thumb-"+key,viewBox:m.thumb.join(" ")+" "+thumbSheet.tile+" "+thumbSheet.tile,overflow:"hidden"});add(sym,"use",{href:"#component-thumbnail-sheet"})}
 const lg=add(defs,"linearGradient",{id:"atlasBg",x1:0,y1:0,x2:0,y2:1});add(lg,"stop",{"offset":"0%","stop-color":"#f7f6f2"});add(lg,"stop",{"offset":"100%","stop-color":"#e6e2d9"});
 for(const [id,code] of Object.entries(icons)){const sym=add(defs,"symbol",{id:"an-icon-"+id,viewBox:"0 0 32 32",fill:"none",stroke:gold,"stroke-width":"1.25","stroke-linejoin":"round","stroke-linecap":"round"});sym.innerHTML=code}
 add(svg,"rect",{width:W,height:H,rx:24,fill:"url(#atlasBg)"});
 add(svg,"rect",{x:12,y:12,width:W-24,height:H-24,rx:22,fill:"none",stroke:"#c5b28a","stroke-width":2});
 add(svg,"text",{x:W/2,y:48,fill:ink,"font-size":25,"text-anchor":"middle","font-weight":"700","font-family":"Georgia"},"DIGITAL VALLEY H1");
 add(svg,"text",{x:W/2,y:78,fill:gold,"font-size":14,"text-anchor":"middle","letter-spacing":3,"font-family":"Arial"},"PRECISION EDITION · CONCEPTUAL ENGINEERING ANATOMY");
 add(svg,"text",{x:W/2,y:107,fill:"#716650","font-size":13,"text-anchor":"middle","font-family":"Arial"},"254 illustrative component positions · Select a numbered part");
 add(svg,"rect",{x:491,y:136,width:518,height:1450,rx:25,fill:"#66686a",stroke:"#b1a78f"});
 add(svg,"text",{x:750,y:165,fill:"#f7f0dc","font-size":13,"text-anchor":"middle","font-family":"Arial","font-weight":"700"},"SEPARATED EXTERIOR SHELL STUDY");
 const central=add(svg,"image",{x:495,y:200,width:510,height:1120,href:"./assets/h1-exploded.webp",preserveAspectRatio:"xMidYMid meet","aria-label":"Actual separated H1 exterior surface regions"});
 central.setAttribute("id","atlasModelImage");
 for(const [name,id,x,y] of [["HEAD",1,750,430],["EYES",5,790,460],["NECK",25,750,520],["CHEST",37,750,580],["SHOULDER",101,656,568],["ELBOW",111,610,660],["HAND",147,590,750],["THUMB",150,610,778],["WAIST",85,750,674],["HIPS",94,750,735],["KNEE",209,680,875],["FOOT",239,680,1060]]){let g=add(svg,"g",{role:"button",tabindex:0,"aria-label":"Inspect "+name.toLowerCase()+" as a 3D component","data-hotspot":id,style:"cursor:pointer"});add(g,"circle",{cx:x,cy:y,r:8,fill:"#f9e5af",stroke:"#7c5420","stroke-width":2});add(g,"title",{},"Inspect "+name.toLowerCase());g.addEventListener("click",()=>select(id,true));g.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();select(id,true)}})}

 add(svg,"text",{x:750,y:1345,fill:"#fff7e2","font-size":18,"text-anchor":"middle","font-family":"Georgia"},"The Anatomy of H1");
 add(svg,"text",{x:750,y:1374,fill:"#fff5dc","font-size":13,"text-anchor":"middle","font-family":"Arial"},"Exterior shell divisions are illustrative,");
 add(svg,"text",{x:750,y:1394,fill:"#fff5dc","font-size":13,"text-anchor":"middle","font-family":"Arial"},"not verified manufacturing boundaries.");
 add(svg,"text",{x:750,y:1435,fill:"#efd19a","font-size":14,"text-anchor":"middle","font-family":"Arial","font-weight":"700"},"COMPONENT LEGEND");
 add(svg,"text",{x:750,y:1460,fill:"#f5ead4","font-size":12,"text-anchor":"middle","font-family":"Arial"},"Gold outlines = schematic component positions");
 add(svg,"text",{x:750,y:1480,fill:"#f5ead4","font-size":12,"text-anchor":"middle","font-family":"Arial"},"Actual mechanical internals are not yet modeled.");
 // Align subsystem groups around the separated exterior; every position visible.
 const orderL=["head","thorax","left-arm","left-hand","left-leg","left-foot"];
 const orderR=["neck","power","right-arm","pelvis","right-hand","right-leg","right-foot"];
 for(const [side,order] of [["left",orderL],["right",orderR]]){
  let y=136,x=side==="left"?20:1022;
  for(const id of order){
   let g=groups.find(v=>v.id===id),rows=Math.ceil(g.items.length/8),h=42+rows*55+9;
   const anchor=200+g.anchor*.70,from=side==="left"?x+cardW:x,mid=side==="left"?490:1009,tgt=side==="left"?640:860;
   add(svg,"path",{d:`M${from} ${y+26} C${mid} ${y+26} ${mid} ${anchor} ${tgt} ${anchor}`,fill:"none",stroke:"#a48955","stroke-width":1.4,"stroke-dasharray":"4 5",opacity:".65"});
   const box=add(svg,"g",{"data-region":g.id});groupEls.set(g.id,box);add(box,"rect",{x,y,width:cardW,height:h,rx:13,fill:cream,stroke:"#d2c29f","stroke-width":1.2});
   add(box,"text",{x:x+13,y:y+23,fill:ink,"font-family":"Arial","font-size":15,"font-weight":"700"},g.label);
   add(box,"text",{x:x+cardW-13,y:y+23,fill:gold,"font-family":"Arial","font-size":13,"font-weight":"700","text-anchor":"end"},g.items.length);
   g.items.forEach((p,k)=>{
    const tx=x+10+(k%8)*55,ty=y+36+Math.floor(k/8)*55,el=add(box,"g",{tabindex:0,role:"button","aria-label":code(p)+" "+p.name,"data-id":p.id,style:"cursor:pointer;outline:none"});partEls.set(p.id,el);
    const rect=add(el,"rect",{x:tx,y:ty,width:49,height:49,rx:7,fill:"#f9f6ed",stroke:"#d8c49a","stroke-width":1});add(el,"title",{},code(p)+" — "+p.name);
    add(el,"use",{href:"#component-thumb-"+assetFor(p),x:tx+5,y:ty+1,width:39,height:36});
    add(el,"text",{x:tx+24.5,y:ty+42,fill:"#6f552c","font-size":11,"font-weight":"700","font-family":"Arial","text-anchor":"middle"},code(p));
    el.addEventListener("click",()=>select(p.id,true));el.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();select(p.id,true)}});el.addEventListener("focus",()=>{rect.setAttribute("stroke-width","2")});el.addEventListener("blur",()=>{rect.setAttribute("stroke-width",p.id===selected?"2.7":"1")});
   });
   y+=h+11;
  }
 }
 add(svg,"text",{x:750,y:H-45,fill:"#6c6251","font-size":13,"text-anchor":"middle","font-family":"Arial"},"DIGITAL VALLEY H1 · Educational conceptual atlas · Not a validated bill of materials");
}
function select(id,showWorkbench=false){
 const p=parts.find(v=>v.id===Number(id));if(!p)return;selected=p.id;$("atlasPart").value=String(p.id);$("atlasSelectedNumber").textContent=code(p);$("atlasSelectedName").textContent=p.name;$("atlasSelectedRegion").textContent=p.regionLabel;const desc=partTypes[p.type];$("atlasSelectedDetail").textContent=desc[1];$("atlasSelectedType").textContent=desc[0];
 for(const [id,el] of partEls){const r=el.querySelector("rect");r.setAttribute("fill",id===selected?"#e6cf9c":"#f9f6ed");r.setAttribute("stroke",id===selected?"#7a5420":"#d8c49a");r.setAttribute("stroke-width",id===selected?"2.7":"1")}openComponent(p);if(showWorkbench)$("componentWorkbench").scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"start"})
}
function applyFilter(){
 let hits=0;for(const p of parts){const match=(filter==="all"||p.region===filter)&&(!search||code(p).includes(search)||p.name.toLowerCase().includes(search)||p.regionLabel.toLowerCase().includes(search));partEls.get(p.id).setAttribute("opacity",match?"1":".18");if(match)hits++}for(const g of groups)groupEls.get(g.id).setAttribute("opacity",filter==="all"||g.id===filter?"1":".55");$("atlasCount").textContent=hits+" / "+parts.length+" positions";
}
function toggle(){
 revealed=!revealed;$("atlasReveal").setAttribute("aria-expanded",String(revealed));$("atlasReveal").textContent=revealed?"Return to assembled H1":"Reveal all 254 component positions";$("atlasCover").hidden=revealed;$("atlasContent").hidden=!revealed;if(revealed&&!partEls.size){build();select(1);applyFilter()}if(revealed)zoom(1)
}
function download(blob,name){const u=URL.createObjectURL(blob),a=document.createElement("a");a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
function csv(){const q=v=>'"'+String(v).replaceAll('"','""')+'"';return ["Position,Subsystem,Conceptual component,Component category,Educational note,3D reference model,Reference asset class,Asset source",...parts.map(p=>{let m=componentManifest[assetFor(p)];return [code(p),p.regionLabel,p.name,partTypes[p.type][0],partTypes[p.type][1],m.label,m.kind,m.source].map(q).join(",")})].join("\r\n")}
async function exportAtlas(){const btn=$("atlasSVG");btn.disabled=true;try{const copy=$("anatomySvg").cloneNode(true),r=await fetch("./assets/h1-exploded.webp");if(!r.ok)throw Error("diagram image unavailable");const blob=await r.blob(),data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(blob)});copy.querySelector("#atlasModelImage").setAttribute("href",data);const sr=await fetch("./assets/components/component-thumbs.webp");if(!sr.ok)throw Error("model thumbnails unavailable");const sd=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;sr.blob().then(b=>reader.readAsDataURL(b),reject)});copy.querySelectorAll("[data-thumbs]").forEach(i=>i.setAttribute("href",sd));copy.setAttribute("width",W);copy.setAttribute("height",H);copy.removeAttribute("style");copy.querySelectorAll("[opacity]").forEach(e=>{if(e.hasAttribute("data-id")||e.hasAttribute("data-region"))e.setAttribute("opacity","1")});download(new Blob([new XMLSerializer().serializeToString(copy)],{type:"image/svg+xml"}),"Digital_Valley_H1_Conceptual_Anatomy.svg")}catch(e){$("atlasCount").textContent="Atlas download unavailable: "+e.message}finally{btn.disabled=false}}
initComponents();
window.addEventListener("dv-h1-component-region",e=>{if(!revealed)toggle();select(regionSelections[e.detail]||1,true)});
for(const g of groups){const o=document.createElement("option");o.value=g.id;o.textContent=g.label+" ("+g.items.length+")";$("atlasRegion").append(o)}
for(const p of parts){const o=document.createElement("option");o.value=String(p.id);o.textContent=code(p)+" — "+p.name;$("atlasPart").append(o)}
$("atlasReveal").onclick=toggle;$("atlasRegion").onchange=e=>{filter=e.target.value;applyFilter()};$("atlasSearch").oninput=e=>{search=e.target.value.trim().toLowerCase();applyFilter()};$("atlasPart").onchange=e=>select(e.target.value);
$("atlasPrev").onclick=()=>select(selected===1?parts.length:selected-1);$("atlasNext").onclick=()=>select(selected===parts.length?1:selected+1);
function zoom(n){scale=Math.max(1,Math.min(3,n));const maxWidth=$("atlasCanvas").clientWidth||W,viewport=typeof window!=="undefined"?window.innerHeight:900;const fit=Math.min(maxWidth,viewport*.74*W/H);$("anatomySvg").style.width=Math.round(fit*scale)+"px";$("anatomySvg").style.margin="0 auto";$("atlasZoomLevel").textContent=Math.round(scale*100)+"%"}
$("atlasZoomIn").onclick=()=>zoom(scale+.5);$("atlasZoomOut").onclick=()=>zoom(scale-.5);$("atlasZoomFit").onclick=()=>zoom(1);$("atlasCSV").onclick=()=>download(new Blob([csv()],{type:"text/csv;charset=utf-8"}),"Digital_Valley_H1_254_Conceptual_Component_Positions.csv");$("atlasSVG").onclick=exportAtlas;
