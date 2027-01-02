"""Digital Valley H1 refined articulated exterior (visual study, not mechanical CAD).
Run after detail_visual.py, using a copy of its precision GLB:
blender -b --python exterior_v2.py -- BASE_GLB OUTPUT_DIR [--render]
All curves and housings are anchored to the existing sculpted external surface.
"""
import bpy,math,json,sys
from mathutils import Vector
from pathlib import Path
from math import sin,cos,pi
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
if len(args)<2:raise SystemExit('Provide BASE_GLB OUTPUT_DIR')
src,out=Path(args[0]),Path(args[1]);out.mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=str(src))
base=[o for o in bpy.context.scene.objects if o.type=='MESH']
body=next(o for o in base if o.name.startswith('H1 ivory'))
head=next(o for o in base if o.name.startswith('H1 adult'))
inv=body.matrix_world.inverted();norm=body.matrix_world.to_3x3().inverted().transposed()
def mat(name,color,metal,rough):
 m=bpy.data.materials.new(name);m.use_nodes=True;b=m.node_tree.nodes.get('Principled BSDF');b.inputs['Base Color'].default_value=(*color,1);b.inputs['Metallic'].default_value=metal;b.inputs['Roughness'].default_value=rough;return m
champ=mat('DV precision brushed champagne',(.67,.36,.095),.77,.26)
deep=mat('DV antique gold recess',(.095,.055,.028),.64,.39)
lightgold=mat('DV polished gold chamfer',(.82,.48,.135),.86,.23)
ceramic=mat('DV high-gloss ivory ceramic',(.94,.92,.85),.20,.24)
details=[]
def hit(x,z,back=False):
 origin=Vector((x,2 if back else -2,z));direction=Vector((0,-1 if back else 1,0))
 ok,v,n,_=body.ray_cast(inv@origin,(inv.to_3x3()@direction).normalized())
 if not ok:return None
 return body.matrix_world@v,(norm@n).normalized()
def line(name,points,radius,material,offset=.00015,back=False):
 arr=[];prev=None;groups=[]
 for a,b in zip(points,points[1:]):
  d=math.hypot(b[0]-a[0],b[1]-a[1]);steps=max(2,int(d/.005))
  for k in range(steps+1):
   u=k/steps;x=a[0]+(b[0]-a[0])*u;z=a[1]+(b[1]-a[1])*u;h=hit(x,z,back)
   if not h:
    if len(arr)>1:groups.append(arr)
    arr=[];prev=None;continue
   p=h[0]+h[1]*offset
   if prev and (p-prev).length>.030:
    if len(arr)>1:groups.append(arr)
    arr=[]
   arr.append(p);prev=p
 if len(arr)>1:groups.append(arr)
 if not groups:return
 c=bpy.data.curves.new(name,'CURVE');c.dimensions='3D';c.bevel_depth=radius;c.bevel_resolution=2;c.resolution_u=6
 for ps in groups:
  s=c.splines.new('POLY');s.points.add(len(ps)-1)
  for p,co in zip(s.points,ps):p.co=(*co,1)
 o=bpy.data.objects.new(name,c);bpy.context.collection.objects.link(o);o.data.materials.append(material);bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.object.convert(target='MESH');details.append(bpy.context.object)
def cylinder(name,p,n,r,depth,material,bevel=.00045):
 bpy.ops.mesh.primitive_cylinder_add(vertices=48,radius=r,depth=depth,location=p);o=bpy.context.object;o.name=name
 o.rotation_euler=n.to_track_quat('Z','Y').to_euler();o.data.materials.append(material)
 m=o.modifiers.new('Precision bevel','BEVEL');m.width=min(bevel,depth*.32);m.segments=3
 for poly in o.data.polygons:poly.use_smooth=True
 details.append(o);return o
def screw(name,x,z,r=.0035,back=False):
 h=hit(x,z,back)
 if not h:return
 p,n=h
 cylinder(name+' ring',p+n*.0007,n,r,.0018,champ)
 cylinder(name+' inset',p+n*.0017,n,r*.58,.0012,deep,bevel=.00018)
def bearing(name,x,z,r):
 h=hit(x,z)
 if not h:return
 p,n=h
 # Low-profile visual actuator cap, layered chamfers and concentric machined
 # retaining rings; no actual actuator/payload claim.
 cylinder(name+' outer surround',p+n*.001,n,r,.006,deep,.001)
 cylinder(name+' gold retaining face',p+n*.004,n,r*.88,.004,lightgold,.0007)
 cylinder(name+' inner relief',p+n*.006,n,r*.71,.003,deep,.0006)
 cylinder(name+' brushed face',p+n*.008,n,r*.58,.003,champ,.0005)
 cylinder(name+' ceramic centre',p+n*.010,n,r*.28,.002,ceramic,.0004)
 # 6 small rim fasteners arranged around local tangent axes
 q=n.to_track_quat('Z','Y');a=q@Vector((1,0,0));b=q@Vector((0,1,0))
 for i in range(6):
  t=i*pi/3;pos=p+n*.006+(a*cos(t)+b*sin(t))*r*.79
  cylinder(name+' retention screw',pos,n,r*.038,.0015,deep,.00012)
def mirror(name,seq,r=.00062,material=deep,offset=.0001,back=False):
 for sign in (-1,1):line(name+(' L' if sign<0 else ' R'),[(sign*x,z) for x,z in seq],r,material,offset,back)
# Visual relief is sculpted over the actual underlying CC0 model. Every panel
# is radially subdivided and projected to the curved body; no primitive body replacement.
def panel(name,poly,height=.0038,material=champ,back=False):
 cx=sum(p[0] for p in poly)/len(poly);cz=sum(p[1] for p in poly)/len(poly)
 edge=[]
 for a,b in zip(poly,poly[1:]+poly[:1]):
  n=max(2,math.ceil(math.hypot(b[0]-a[0],b[1]-a[1])/.004))
  for k in range(n):edge.append((a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n))
 verts=[];faces=[];mi=[];count=len(edge)
 # Face raised less than 5 mm: wrap the armor panel to local surface normals.
 for t,depth in [(1,-.0004),(1,.0018),(.92,height),(.72,height+.0009),(.43,height+.0015),(.14,height+.0017)]:
  for x,z in edge:
   h=hit(cx+(x-cx)*t,cz+(z-cz)*t,back)
   if not h:return
   verts.append(h[0]+h[1]*depth)
 for k in range(5):
  for i in range(count):
   j=(i+1)%count;faces.append((k*count+i,k*count+j,(k+1)*count+j,(k+1)*count+i));mi.append(0 if k==0 else 1 if k==1 else 2)
 h=hit(cx,cz,back)
 if not h:return
 verts.append(h[0]+h[1]*(height+.0018))
 for i in range(count):faces.append((5*count+i,5*count+(i+1)%count,len(verts)-1));mi.append(2)
 m=bpy.data.meshes.new(name);m.from_pydata(verts,[],faces);m.update()
 o=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(o)
 for matl in [deep,lightgold,material]:m.materials.append(matl)
 for f,idx in zip(m.polygons,mi):f.material_index=idx;f.use_smooth=True
 details.append(o)
def bothpanel(n,poly,h=.0038,m=champ,back=False):
 for s in (-1,1):panel(n+(' L' if s<0 else ' R'),[(s*x,z) for x,z in (poly if s>0 else poly[::-1])],h,m,back)
# Segmented abdomen in rich champagne, scalloped and beveled. Discrete hardware
# gaps rather than flat gold paint, echo the aesthetic of the reference.
for i,(z,w,hh) in enumerate([(1.225,.094,.048),(1.169,.083,.046),(1.113,.091,.044),(1.058,.104,.040)]):
 panel('Abdomen floating lamella %02d'%(i+1),[(-w,z),(-w*.70,z-.029),(-w*.35,z-hh),(0,z-hh-.002),(w*.35,z-hh),(w*.70,z-.029),(w,z),(w*.61,z+.006),(0,z+.001),(-w*.61,z+.006)],.0043,champ)
# Side flanges on the lower torso, distinct original sculptural geometry.
bothpanel('Waist gold hinge cheek',[(.090,1.17),(.106,1.20),(.111,1.178),(.099,1.146),(.107,1.113),(.120,1.080),(.114,1.056),(.096,1.083)],.0032,deep)
# Crowned collar and throat architecture, with five discrete physical bands and
# precision side details. Stay clear of fictional face.
for z,w in [(1.500,.032),(1.492,.039),(1.483,.040),(1.474,.042),(1.465,.043)]:
 line('Collar gold lamella ridge',[(-w,z+.001),(-w*.65,z-.001),(0,z-.002),(w*.65,z-.001),(w,z+.001)],.0021,champ,.0013)
 line('Collar bronze gap',[(-w,z-.003),(0,z-.005),(w,z-.003)],.00085,deep,.0006)
for s in (-1,1):
 line('Neck swept support rail',[(s*.034,1.50),(s*.043,1.483),(s*.049,1.468),(s*.056,1.458)],.0021,lightgold,.001)
 line('Chest collar golden bead',[(s*.047,1.462),(s*.078,1.442),(s*.109,1.432),(s*.14,1.448)],.0018,champ,.0016)
 screw('Collar recessed microfastener',s*.080,1.451,.0040)
 # Small lateral thoracic vent under upper chest, no loss of ivory chest.
 for k in range(3):
  line('Rib service slot',[(s*.096,1.301-k*.010),(s*.111,1.312-k*.010),(s*.123,1.326-k*.010)],.0016,deep,.0003)
 # Knee sculpted gold outer rim is physical, with an ivory cap.
 # Map to actual knee x .125 (not the previous .18 seam).
 panel('Patellar armor underlay '+str(s),[(s*x,z) for x,z in ([(.092,.535),(.127,.550),(.161,.529),(.167,.493),(.149,.462),(.117,.462),(.093,.489)] if s>0 else [( .092,.535),(.127,.550),(.161,.529),(.167,.493),(.149,.462),(.117,.462),(.093,.489)][::-1])],.0039,champ)
 panel('Patellar ivory ceramic cover '+str(s),[(s*x,z) for x,z in ([(.106,.528),(.129,.536),(.151,.523),(.154,.497),(.141,.477),(.119,.477),(.106,.497)] if s>0 else [( .106,.528),(.129,.536),(.151,.523),(.154,.497),(.141,.477),(.119,.477),(.106,.497)][::-1])],.0064,ceramic)
 for x,z in [(.100,.502),(.159,.505),(.128,.544)]:screw('Patella trim pin',s*x,z,.0028)
 # Foot vamp and ankle shape follow the pre-existing sculpted foot.
 for zz in [.171,.159,.147]:
  line('Ankle flex gold bellows',[(s*.132,zz+.005),(s*.154,zz),(s*.174,zz+.002)],.0018,champ,.0010)
 line('Ankle curved rear seam',[(s*.128,.170),(s*.147,.152),(s*.174,.147)],.0014,deep,.0005,True)
 panel('Foot instep applique '+str(s),[(s*x,z) for x,z in ([(.141,.134),(.166,.139),(.179,.117),(.184,.094),(.158,.084),(.139,.103)] if s>0 else [( .141,.134),(.166,.139),(.179,.117),(.184,.094),(.158,.084),(.139,.103)][::-1])],.0026,ceramic)
 line('Toe cap gold trim',[(s*.128,.060),(s*.154,.053),(s*.186,.051),(s*.210,.055)],.0018,champ,.0006)
 line('Toe cap bronze seam',[(s*.130,.066),(s*.154,.059),(s*.185,.057),(s*.207,.061)],.0009,deep,.0008)
 # Palm/thumb: precision metal rings and contour panels along the physical
 # finger shapes. The pins are very small; no mocked-up oversized bearings.
 for x,z,r in [(.305,.922,.0045),(.300,.901,.0033),(.292,.878,.0034),(.337,.918,.0044),(.345,.899,.0036),(.349,.876,.0034),(.351,.853,.0034),(.345,.831,.0028)]:
  screw('Finger articulation pin',s*x,z,r)
 line('Thumb root gold joint',[(s*.294,.921),(s*.303,.911),(s*.311,.899)],.00155,champ,.0011)
 line('Thumb digit gold band',[(s*.288,.876),(s*.299,.880),(s*.308,.875)],.0014,lightgold,.001)
 line('Palm knuckle seam',[(s*.328,.926),(s*.342,.919),(s*.356,.915)],.0014,deep,.0006)
 # Gold shoulder and rear waist reinforcement accents.
 panel('Rear blade shell '+str(s),[(s*x,z) for x,z in ([(.033,1.41),(.099,1.419),(.127,1.391),(.115,1.321),(.082,1.285),(.055,1.318)] if s>0 else [( .033,1.41),(.099,1.419),(.127,1.391),(.115,1.321),(.082,1.285),(.055,1.318)][::-1])],.0032,ceramic,True)
 for zz in [1.223,1.164,1.105]:
  line('Rear lumbar machinery seam',[(s*.055,zz+.016),(s*.075,zz),(s*.096,zz+.014)],.0019,champ,.0008,True)
# A richer crest material emphasizes the original heraldry without altering
# the established emblem/monogram.
for name,col,metal,rough in [('DV brushed champagne gold',(.79,.43,.12),.79,.23),('DV luminous ivory enamel',(.92,.88,.77),.33,.24),('DV antique gold recess',(.15,.079,.032),.65,.35),('DV polished gold chamfer',(.82,.46,.12),.83,.22),('DV precision brushed champagne',(.72,.40,.11),.78,.27)]:
 m=bpy.data.materials.get(name)
 if m:
  b=m.node_tree.nodes.get('Principled BSDF')
  if b:b.inputs['Base Color'].default_value=(*col,1);b.inputs['Metallic'].default_value=metal;b.inputs['Roughness'].default_value=rough
# Merge visual additions to one mesh preserving individual material indices.
bpy.ops.object.select_all(action='DESELECT')
for o in details:
 o.select_set(True);bpy.context.view_layer.objects.active=o
 for mod in list(o.modifiers):bpy.ops.object.modifier_apply(modifier=mod.name)
bpy.context.view_layer.objects.active=details[0];bpy.ops.object.join();refined=bpy.context.object;refined.name='H1 sculpted articulated exterior plates and retaining pins V2'
bpy.ops.object.select_all(action='DESELECT')
for o in base+[refined]:o.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(out/'dv-h1-default.glb'),export_format='GLB',use_selection=True,export_apply=True)
print('V2 actual GLB exported',len(refined.data.vertices),len(refined.data.polygons),flush=True)
# Higher-quality product stage. Physically-based area lighting, no photo
# substitution or generative redraw. Subtle face light transmission used
# only for the cinematic render; the same head geometry and textures export.
for m in head.data.materials:
 if m and m.use_nodes:
  b=m.node_tree.nodes.get('Principled BSDF')
  if b and 'Subsurface Weight' in b.inputs:
   b.inputs['Subsurface Weight'].default_value=.055
   b.inputs['Subsurface Radius'].default_value=(1.0,.38,.21)
   b.inputs['Subsurface Scale'].default_value=.006
bpy.ops.mesh.primitive_cylinder_add(vertices=160,radius=.49,depth=.064,location=(0,0,-.036));o=bpy.context.object;o.data.materials.append(mat('Brushed champagne presentation platform',(.52,.35,.16),.75,.29));be=o.modifiers.new('Machined polished edge','BEVEL');be.width=.012;be.segments=5
for f in o.data.polygons:f.use_smooth=True
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.071));m=mat('neutral grey cyclorama',(.18,.18,.19),.03,.65);bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Emission Color'].default_value=(.18,.18,.19,1);bs.inputs['Emission Strength'].default_value=.07;bpy.context.object.data.materials.append(m)
world=bpy.context.scene.world;world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.84,.87,.93,1);world.node_tree.nodes['Background'].inputs[1].default_value=.29
def area(n,loc,power,size,color,target=(0,0,.9)):
 bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.name=n;o.data.energy=power;o.data.shape='RECTANGLE';o.data.size=size;o.data.size_y=size*1.4;o.data.color=color;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
area('Large key softbox',(2.8,-4,3.5),400,2.2,(1,.94,.86));area('Fill strip',(-2.8,-3,2.1),140,2.0,(.91,.96,1));area('Rim',(.8,3,3),380,2.2,(1,.91,.76));area('Portrait catchlight',(0,-4,2),45,1.7,(1,.98,.95),(0,0,1.62))
bpy.ops.object.camera_add();cam=bpy.context.object;cam.data.type='ORTHO'
sc=bpy.context.scene;sc.camera=cam;sc.render.engine='CYCLES';sc.cycles.use_denoising=False;sc.cycles.use_adaptive_sampling=True;sc.cycles.adaptive_threshold=.025;sc.cycles.adaptive_min_samples=4;sc.render.resolution_percentage=100;sc.render.image_settings.file_format='PNG';sc.view_settings.view_transform='AgX'
try:sc.view_settings.look='AgX - Medium High Contrast'
except:pass
sc.view_settings.exposure=-.20
def render(n,target,scale,angle,elev,res,samples,threshold=.025):
 focus=Vector(target);cam.data.ortho_scale=scale;cam.location=focus+Vector((sin(angle)*5,-cos(angle)*5,elev*5));cam.rotation_euler=(focus-cam.location).to_track_quat('-Z','Y').to_euler();sc.render.resolution_x,sc.render.resolution_y=res;sc.cycles.samples=samples;sc.cycles.adaptive_threshold=threshold;sc.render.filepath=str(out/(n+'.png'));bpy.ops.render.render(write_still=True)

render('h1-view-0',(0,0,.88),2.02,0,.035,(850,1050),24,.045)
render('h1-portrait',(0,0,1.52),.58,.13,.025,(840,1020),24,.045)
parts=json.loads((Path(__file__).parent/'inspection.json').read_text())
for part in parts:
 if part['id'] in ('full','portrait'):continue
 render('h1-part-'+part['id'],tuple(part['target']),part['scale'],part['angle'],part.get('elev',.03),(590,720),16,.055)
render('h1-4k',(0,0,.88),2.02,0,.035,(2160,3840),32,.045)
for i in range(1,8):render('h1-view-'+str(i),(0,0,.88),2.02,i*pi/4,.045,(600,740),16,.055)
