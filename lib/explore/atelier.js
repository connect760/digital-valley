import {portrait} from './portrait.js';
import * as T from './three.min.js';
import {person} from './people.js';

const ids=['business_female_01','business_female_02','business_male_02','business_male_05','female_adult_07','male_adult_05','medical_female_01','male_adult_08'];
const logo=document.createElement('canvas');
logo.width=1024;logo.height=512;
const ctx=logo.getContext('2d');
ctx.fillStyle='white';ctx.textAlign='center';ctx.font='bold 112px sans-serif';
ctx.fillText('DIGITAL VALLEY',512,435);
ctx.lineWidth=14;
ctx.beginPath();ctx.arc(512,165,119,0,7);ctx.stroke();
ctx.beginPath();ctx.ellipse(512,165,216,53,-.35,0,7);ctx.stroke();
const mark=new T.CanvasTexture(logo);
// Tile center, eye line, eye separation and eye-to-mouth distance in atlas pixels.
const landmarks=[
  [666,651,111,112],[665,205,112,119],[222,648,117,124],[1553,638,122,130],
  [221,212,118,119],[1108,633,120,132],[1551,212,117,108],[1109,205,119,121]
];
let atlasPromise;
function loadAtlas(){
  return atlasPromise ||= new T.TextureLoader().loadAsync(new URL('./faces/atlas.webp',import.meta.url).href)
    .then(map=>{map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map})
    .catch(()=>{atlasPromise=null;return null});
}
export async function atelier(a,accent,photo){
  const [,out,,tone,,helmet,style,frames,face]=a;
  const female=style<2||style===4||style===6;
  const avatar=await person(0,[ids[style],female?'f':'m']);
  const {node}=avatar,model=node.children[0];
  model.updateMatrixWorld(true);
  const parts=[];
  function jewel(parent,geo,mat,x,y,z){
    const mesh=new T.Mesh(geo,mat);mesh.position.set(x,y,z);node.add(mesh);parent.attach(mesh);parts.push(geo);return mesh;
  }
  const head=model.getObjectByName('Bip01_Head'),base=head.getWorldPosition(new T.Vector3());
  const h=base.y,z=base.z;
  const image=face===2&&photo?.startsWith('data:image/jpeg;base64,')?await new T.TextureLoader().loadAsync(photo):null;
  const atlas=face&&!image?await loadAtlas():null;
  if(image)image.colorSpace=T.SRGBColorSpace;
  if(!face)portrait(node,head,base,style,tone,frames,accent,parts);
  if(out>=4){
    const spine=model.getObjectByName('Bip01_Spine2');
    const trim=new T.MeshStandardMaterial({color:[0xe86423,0x286ab5,0x242136][out-4],roughness:.54});
    const brass=new T.MeshStandardMaterial({color:0xe9b16d,metalness:.35,roughness:.32});
    const glow=new T.MeshBasicMaterial({color:accent});
    const y=female?1.406:1.481;
    if(out===4){
      const hood=new T.SphereGeometry(1,32,18);hood.scale(.157,.169,.103);
      jewel(spine,hood,trim,0,y-.04,-.142);
      const collar=new T.TorusGeometry(.129,.032,14,42);
      collar.scale(1,.83,.88);collar.rotateX(1.26);
      jewel(spine,collar,trim,0,y,-.033);
    }
    if(out===5){
      const band=new T.TorusGeometry(.104,.011,10,48,Math.PI);
      jewel(head,band,trim,0,h+.057,z);
      for(const side of [-1,1]){
        for(const [size,x,m] of [[.047,.092,trim],[.033,.111,brass],[.021,.119,glow]]){
          const cup=new T.CylinderGeometry(size,size,.017,32);cup.rotateZ(Math.PI/2);
          jewel(head,cup,m,x*side,h+.058,z);
        }
      }
    }
    if(out===6){
      for(const side of [-1,1]){
        for(let j=0;j<3;j++){
          const fin=new T.CylinderGeometry(.002,.046,.43-j*.044,5);
          fin.rotateZ(-side*(.68+j*.27));
          jewel(spine,fin,trim,side*(.203+j*.027),y+.016-j*.08,-.17);
          const lit=new T.CylinderGeometry(.001,.009,.425-j*.044,5);
          lit.rotateZ(-side*(.68+j*.27));
          jewel(spine,lit,glow,side*(.203+j*.027),y+.016-j*.08,-.14);
        }
      }
    }
  }
  if(helmet){
    const glass=new T.MeshPhysicalMaterial({color:0x89dbff,transparent:true,opacity:.22,roughness:.1,depthWrite:false});
    jewel(head,new T.SphereGeometry(.254,40,32),glass,0,h+.081,z+.04);
    const rim=new T.TorusGeometry(.147,.006,8,56);rim.rotateX(Math.PI/2);
    jewel(head,rim,gold,0,h-.034,z);
  }
  model.traverse(o=>{
    if(!o.isSkinnedMesh)return;
    const m=o.material,body=m.name.includes('body');
    if(!body){
      o.visible=!!face&&/head|opacity/.test(m.name);
      if(!o.visible)return;
      if(m.name.includes('opacity')){m.side=T.DoubleSide;m.alphaTest=.3;return}

    }
    if(m.map)m.map.anisotropy=8;
    m.roughness=body?(out===3?.34:.54):.65;
    if(!o.geometry.attributes.tailor){
      const attr=o.geometry.attributes.position,values=new Float32Array(attr.count*3),v=new T.Vector3();
      for(let i=0;i<attr.count;i++){
        o.getVertexPosition(i,v).applyMatrix4(o.matrixWorld).toArray(values,i*3);
      }
      o.geometry.setAttribute('tailor',new T.BufferAttribute(values,3));
    }
    if(!body){
      if(!image){
        // Match skin in linear light while retaining the source texture's highlights and pores.
        const target=['#ffd6bd','#edaf8d','#c48260','#935235','#633523'][tone];
        const source=['#b47a57','#efbca3','#e3aa87','#925334','#efb39a','#d19d7c','#eeb497','#e8ac86'][style];
        const ratio=new T.Color(target),baseColor=new T.Color(source);
        for(const k of ['r','g','b'])ratio[k]=Math.min(3.1,Math.pow(ratio[k]/baseColor[k],.72));
        const lift=new T.Vector3(0,1,0).transformDirection(o.matrixWorld.clone().invert());
        const corner=model.getObjectByName('Bip01_LMouthCorner').getWorldPosition(new T.Vector3());
        const eye=model.getObjectByName('Bip01_LEye').getWorldPosition(new T.Vector3());
        const [cx,cy,span,drop]=landmarks[style];
        const fit=new T.Vector4(cx/1774,1-cy/887,span/(3548*eye.x),drop/(887*(eye.y-corner.y)));
        m.customProgramCacheKey=()=> 'natural-v2';
        m.onBeforeCompile=s=>{
          Object.assign(s.uniforms,{ratio:{value:ratio},lift:{value:lift},corner:{value:corner},headZ:{value:z},eyeY:{value:eye.y},faceFit:{value:fit},sheet:{value:atlas},weight:{value:atlas?1:0}});
          s.vertexShader='attribute vec3 tailor; varying vec3 surface; uniform vec3 lift,corner;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
            surface=tailor;
            vec3 d=(vec3(abs(tailor.x),tailor.yz)-corner)/vec3(.017,.013,.025);
            transformed+=lift*.0012*exp(-dot(d,d));`);
          s.fragmentShader='varying vec3 surface; uniform vec3 ratio; uniform float headZ,eyeY,weight; uniform sampler2D sheet; uniform vec4 faceFit;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
            vec3 tex=diffuseColor.rgb;
            float skin=smoothstep(.86,1.09,tex.r/max(.001,tex.g))*smoothstep(.004,.027,tex.r);
            skin*=smoothstep(-.05,.023,surface.z-headZ);
            vec3 adjusted=tex*ratio;
            adjusted/=1.+max(adjusted.r-.65,0.)*.86;
            diffuseColor.rgb=mix(tex,adjusted,skin);
            vec2 delta=surface.xy-vec2(0.,eyeY);
            vec2 st=faceFit.xy+delta*faceFit.zw;
            vec3 detail=texture2D(sheet,clamp(st,faceFit.xy-vec2(.106,.203),faceFit.xy+vec2(.106,.203))).rgb;
            float radius=length((delta+vec2(0.,.016))/vec2(.078,.109));
            float blend=weight*(1.-smoothstep(.55,.93,radius))*smoothstep(.052,.091,surface.z-headZ);
            vec3 portrait=detail*ratio; portrait=mix(portrait,tex*ratio,.16*smoothstep(.24,.69,radius));
            portrait/=1.+max(portrait.r-.67,0.)*.9;
            diffuseColor.rgb=mix(diffuseColor.rgb,portrait*.69,blend);
            totalEmissiveRadiance+=mix(diffuseColor.rgb*.12,portrait*.36,blend);`);
        };
        return;
      }
      m.customProgramCacheKey=()=> 'portrait-v1';
      m.onBeforeCompile=s=>{
        Object.assign(s.uniforms,{portraitMap:{value:image},anchor:{value:new T.Vector3(0,h+(female?.09:.099),z)}});
        s.vertexShader='attribute vec3 tailor;varying vec3 surface;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsurface=tailor;');
        s.fragmentShader='varying vec3 surface; uniform sampler2D portraitMap; uniform vec3 anchor;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
          vec3 p=surface-anchor;
          vec2 uv=vec2(.5+p.x/.177,.621+p.y/(anchor.y>1.65?.2:.181));
          float mask=1.-smoothstep(.71,1.,length(vec2(p.x/.073,(p.y+.014)/.094)));
          mask*=smoothstep(.048,.081,p.z);
          vec3 portraitColor=texture2D(portraitMap,clamp(uv,0.,1.)).rgb;
          diffuseColor.rgb=mix(diffuseColor.rgb,portraitColor*.64,mask);totalEmissiveRadiance+=portraitColor*mask*.38;
        `);
      };
      return;
    }
    m.customProgramCacheKey=()=> 'atelier'+body;
    m.onBeforeCompile=s=>{
      Object.assign(s.uniforms,{tint:{value:new T.Color(accent)},logoMap:{value:mark},fit:{value:female?1:0},mode:{value:out}});
      s.vertexShader='attribute vec3 tailor; varying vec3 cut;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncut=tailor;');
      s.fragmentShader='varying vec3 cut; uniform vec3 tint; uniform float fit,mode;uniform sampler2D logoMap;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
        float x=abs(cut.x), y=cut.y+fit*.057, z=cut.z+fit*.06;
        vec3 src=diffuseColor.rgb;
        float warm=smoothstep(1.,1.24,src.r/max(.001,src.g))*smoothstep(1.,1.2,src.r/max(.001,src.b));


        if((x>mix(.53,.47,fit) && warm>.5)|| (y>1.48 && x<.067 && warm>.5)){
          diffuseColor.rgb=vec3(.024,.016,.042);
        }else{
          float lightness=dot(src,vec3(.3,.5,.2));
          float fold=.62+.55*smoothstep(.002,.13,lightness);
          vec3 ink=vec3(.012,.016,.036), champagne=vec3(1.,.66,.28);
          float sleeve=step(.24,x);
          float panel=x+.34*(1.48-y);
          float waist=abs(y-1.098-.26*x);
          float stripe=abs(x-.128-.042*sin(y*5.));
          float edge=min(abs(panel-.148),abs(panel-.161));
          float line=1.;
          vec3 cloth=ink;
          if(y>1.10){
            cloth=mode>1.5?vec3(.74,.76,.81):mode>.5?mix(vec3(.032,.018,.063),tint,.82):vec3(.026,.055,.075);
            if(panel<.148||sleeve>.5)cloth=ink;
            line=min(edge,abs(x-.003));
            if(z<0. && x<.154 && y>1.21){
              line=1.;
              vec2 uv=vec2(.5-cut.x/.282,.5+(y-1.362)/.141);
              if(all(greaterThan(uv,vec2(0.)))&&all(lessThan(uv,vec2(1.))))cloth=mix(cloth,champagne,texture2D(logoMap,uv).a);
            }
            if(sleeve>.5){
              float d=x+.3*(1.52-y);
              line=min(abs(d-.397),min(abs(d-.422),abs(d-.587)));
              if(d>.4&&d<.42)cloth=tint*.44;
            }
          }else{
            line=min(stripe,abs(y-.207));
            if(y<.2)cloth=vec3(.045,.035,.055);
            if(mode>1.5&&y>.57)cloth=vec3(.56,.59,.64);
          }
          if(x<.23)line=min(line,min(waist,abs(waist-.022)));
          if(mode>2.5&&mode<3.5){
            cloth=vec3(.95,.93,.88);fold=.89+.21*fold;
            champagne=vec3(1.,.56,.104);
            if(y<.14 || (x<.22 && waist<.025) || (x>.42 && x<.485))cloth=champagne;
            if(y>1.12 && x<.135 && panel<.145 && z>.012)cloth=vec3(.93,.82,.61);
            if(y>1.12 && x<.24 && abs(panel-.165)<.012)cloth=champagne;
            if(y<1.08 && stripe<.009)cloth=champagne;
            if(y>1.21 && y<1.51 && z<0. && x<.154){
              vec2 badge=vec2(.5-cut.x/.282,.5+(y-1.362)/.141);
              if(all(greaterThan(badge,vec2(0.)))&&all(lessThan(badge,vec2(1.))))cloth=mix(cloth,vec3(.46,.19,.015),texture2D(logoMap,badge).a);
            }
          }
          if(mode>3.5){
            vec3 shell=mode<4.5?vec3(.96,.134,.018):mode<5.5?vec3(.038,.158,.352):vec3(.055,.027,.118);
            vec3 shirt=mode<4.5?vec3(.084,.09,.107):mode<5.5?vec3(.71,.77,.82):ink;
            float opening=.044+max(y-1.23,0.)*.22;
            line=1.;
            cloth=vec3(.025,.039,.067);
            if(y>1.03){
              cloth=x<opening&&z>.015?shirt:shell;
              if(x>.235 && mode<4.5)cloth=shirt;
              if(z>.015&&x<.2)line=abs(x-opening);
              if(x>.235){
                float cuff=x+.3*(1.52-y);
                if(cuff>.574)cloth=ink;
                if(abs(cuff-.57)<.008)cloth=champagne;
              }
              if(y<1.072)cloth=ink;
              if(x>.092&&x<.17&&y>1.254&&y<1.337&&z>.02){
                cloth*=.58;
                if(y>1.319)cloth=mode>5.5?tint:ink;
              }
            }else{
              if(y<.17)cloth=mode<4.5?vec3(.255,.098,.036):ink;
              if(y>.58&&y<.77&&x>.105)cloth*=1.8;
              if(y>.747&&y<.76&&x>.105)cloth=ink;
              if(y>.98)cloth=ink;
              if(y>.98&&x<.038&&z>.04)cloth=champagne;
            }
            if(mode>5.5){
              champagne=tint;
              line=min(line,abs(y-1.254-.81*x));
              if(y<1.&&y>.18)line=abs(x-.162);
            }
          }
          if(mode==1.){
            // Indigo wool with fine metallic piping, woven chevrons and a dark inset shirt.
            vec3 wool=vec3(.074,.025,.152);
            champagne=vec3(.94,.53,.16);
            float lapel=x-.255*(y-1.135);
            float edging=abs(lapel-.013);
            float shoulder=x+.085*(y-1.36);
            if(y>1.03){
              cloth=wool;
              if(z>-.022 && x<.235){
                if(lapel<.008)cloth=vec3(.017,.022,.046);
                if(lapel<.008 && x<.016)cloth=vec3(.008,.009,.024);
                if(lapel>.008&&lapel<.061)cloth=wool*1.48;
                line=min(edging,abs(lapel-.06))+.0015;
                float leaf=abs(lapel-.036)-.009*(.5+.5*sin(188.*y+175.*abs(lapel-.036)));
                if(abs(lapel-.036)<.014&&y>1.22&&y<1.487)line=min(line,abs(leaf)+.0026);
                if(abs(shoulder-.18)<.006)cloth=champagne;
                line=min(line,abs(shoulder-.192)+.0018);
              }else if(x>.23){
                line=abs(x+.3*(1.52-y)-.573);
                if(x+.3*(1.52-y)>.58)cloth=ink;
              }else{
                line=abs(x-.166);
                vec2 uv=vec2(.5-cut.x/.282,.5+(y-1.362)/.141);
                if(all(greaterThan(uv,vec2(0.)))&&all(lessThan(uv,vec2(1.))))cloth=mix(wool,champagne,texture2D(logoMap,uv).a);
              }
            }
          }
          float seam=1.-smoothstep(.002,.0035+fwidth(line),line);
          float weave=.984+.016*sin(y*1500.)*cos(x*1500.);
          diffuseColor.rgb=mix(cloth*weave,champagne,seam)*fold;
          totalEmissiveRadiance+=champagne*seam*.14;
        }
      `);
    };
  });
  const step=avatar.step,free=avatar.free;
  let event=-1,elapsed=0;
  avatar.emote=i=>{event=i;elapsed=0;if(i===0||i===5)avatar.wave()};
  avatar.step=(dt,v)=>{
    step(dt,v);elapsed+=dt;
    const u=Math.min(1,elapsed/2),f=Math.sin(Math.PI*u);
    model.rotation.y=event===2||event===9?u*2*Math.PI:0;
    model.position.y=f*(event===1?.36:event===6?.22:0);
    model.rotation.z=event===3?.14*f*Math.sin(elapsed*10):0;
    if(event===4||event===8)model.getObjectByName(event===4?'Bip01_Spine2':'Bip01_Head').rotateZ(-.32*f);
    if(event===7||event===5)for(const side of ['L','R'])model.getObjectByName('Bip01_'+side+'_UpperArm')?.rotateZ(f);
  };
  avatar.free=()=>{free();image?.dispose();parts.forEach(g=>g.dispose());};
  avatar.step(.12,0);
  return avatar;
}
