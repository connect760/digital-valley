"""Digital Valley H1 precision surface detail (visual study, not mechanical CAD).
Run after adapt_visual.py, using a copy of its base GLB:
blender -b --python detail_visual.py -- BASE_GLB OUTPUT_DIR [--render]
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
champ=mat('DV precision brushed champagne',(.65,.37,.105),.83,.29)
deep=mat('DV antique gold recess',(.19,.105,.041),.59,.38)
lightgold=mat('DV polished gold chamfer',(.83,.57,.21),.85,.22)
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
# Chest and collar: clear segment boundaries, small seam relief and fasteners.
mirror('Collar plate seam',[(.030,1.485),(.070,1.456),(.095,1.444),(.137,1.461),(.168,1.445)],.00085)
mirror('Thoracic ceramic panel seam',[(.066,1.415),(.114,1.395),(.157,1.360),(.167,1.312),(.139,1.263)],.00058)
mirror('Under chest edge',[(.049,1.260),(.098,1.244),(.136,1.233)],.0007)
for z in (1.207,1.142,1.077):
 line('Ribbed lumbar plate', [(-.099,z+.040),(-.066,z+.012),(-.037,z),(0,z-.004),(.037,z),(.066,z+.012),(.099,z+.040)],.00135,deep,.00045)
 line('Lumbar polished lip',[(-.092,z+.034),(-.063,z+.009),(-.034,z-.002),(0,z-.006),(.034,z-.002),(.063,z+.009),(.092,z+.034)],.00075,lightgold,.0006)
mirror('Rear lumbar seam',[(.090,1.25),(.069,1.17),(.075,1.08),(.105,1.01)],.00072,deep,.0001,True)
mirror('Pelvis shell seam',[(.10,1.02),(.147,.985),(.165,.936),(.139,.888),(.098,.850)],.0007)
mirror('Thigh panel seam',[(.090,.847),(.117,.780),(.128,.688),(.142,.590),(.155,.511)],.00063)
mirror('Lower thigh edge',[(.118,.525),(.163,.490),(.203,.521)],.00062)
mirror('Lower leg shell seam',[(.136,.438),(.155,.365),(.172,.270),(.185,.173),(.190,.112)],.00068)
mirror('Foot panel joint',[(.147,.082),(.192,.071),(.233,.080)],.00075)
# Arm surfaces: service seams follow each existing curved shell.
mirror('Upper-arm service seam',[(.199,1.395),(.217,1.34),(.233,1.29),(.248,1.236)],.00072)
mirror('Upper-arm collar',[(.198,1.297),(.233,1.285),(.265,1.278)],.00058)
mirror('Forearm shell seam',[(.267,1.16),(.289,1.106),(.314,1.05),(.336,.984)],.00072)
mirror('Forearm wrist edge',[(.302,.986),(.333,.972),(.354,.980)],.0007)
# Original swept-gold decorative rails near the DV emblem, visually distinct.
for k in range(3):
 mirror('DV swept wing detail',[(.062,1.365+k*.014),(.083,1.371+k*.014),(.120,1.385+k*.014)],.00155,lightgold,.0007)
# Neck: low profile gold fins add precision without copying any brand.
for z in (1.484,1.499,1.513):
 line('Neck fine machined seam',[(-.037,z+.004),(0,z),(.037,z+.004)],.0009,deep,.0003)
for sign in (-1,1):
 bearing('Shoulder bearing',sign*.190,1.411,.023)
 bearing('Elbow bearing',sign*.265,1.175,.016)
 # Distinct small fasteners on exterior shell; no claims about actual design.
 for x,z,r in [( .112,1.438,.004),(.135,1.270,.003),(.075,1.188,.0027),(.082,1.12,.0027),(.075,1.053,.0027),(.155,.965,.003),(.108,.840,.003),(.150,.55,.003),(.184,.485,.0035),(.185,.184,.003),(.226,1.32,.003),(.252,1.23,.003),(.288,1.112,.003),(.334,1.003,.003),(.340,.927,.0025)]:
  screw('Flush panel fastener',sign*x,z,r)
 for x,z in [( .106,1.414),(.112,1.27),(.10,1.11),(.185,.49)]:screw('Rear service fastener',sign*x,z,.003,True)
# Join precise mechanical details by material, applying the bevels to keep
# the browser GLB lightweight and the additional geometry genuinely 3D.
groups={}
for o in details:
 bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
 for mod in list(o.modifiers):bpy.ops.object.modifier_apply(modifier=mod.name)
 groups.setdefault(o.data.materials[0].name,[]).append(o)
joined=[]
for name,objs in groups.items():
 bpy.ops.object.select_all(action='DESELECT')
 for o in objs:o.select_set(True)
 bpy.context.view_layer.objects.active=objs[0];bpy.ops.object.join();o=bpy.context.object;o.name='H1 engineered surface relief – '+name;joined.append(o)
# Export actual model; render settings below do not contaminate the GLB.
bpy.ops.object.select_all(action='DESELECT')
for o in base+joined:o.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(out/'dv-h1-default.glb'),export_format='GLB',use_selection=True,export_apply=True)
print('H1 exported',len(base),len(joined),'detail groups')
if '--render' not in args:sys.exit(0)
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
world=bpy.context.scene.world;world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.84,.87,.93,1);world.node_tree.nodes['Background'].inputs[1].default_value=.43
def area(n,loc,power,size,color,target=(0,0,.9)):
 bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.name=n;o.data.energy=power;o.data.shape='RECTANGLE';o.data.size=size;o.data.size_y=size*1.4;o.data.color=color;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
area('Large key softbox',(2.8,-4,3.5),490,2.5,(1,.94,.86));area('Fill strip',(-2.8,-3,2.1),270,2.2,(.91,.96,1));area('Rim',(.8,3,3),590,2.2,(1,.91,.76));area('Portrait catchlight',(0,-4,2),70,1.7,(1,.98,.95),(0,0,1.62))
bpy.ops.object.camera_add();cam=bpy.context.object;cam.data.type='ORTHO'
sc=bpy.context.scene;sc.camera=cam;sc.render.engine='CYCLES';sc.cycles.use_denoising=False;sc.cycles.use_adaptive_sampling=True;sc.cycles.adaptive_threshold=.025;sc.cycles.adaptive_min_samples=8;sc.render.resolution_percentage=100;sc.render.image_settings.file_format='PNG';sc.view_settings.view_transform='AgX'
try:sc.view_settings.look='AgX - Medium High Contrast'
except:pass
sc.view_settings.exposure=-.10
def render(n,target,scale,angle,elev,res,samples,threshold=.025):
 focus=Vector(target);cam.data.ortho_scale=scale;cam.location=focus+Vector((sin(angle)*5,-cos(angle)*5,elev*5));cam.rotation_euler=(focus-cam.location).to_track_quat('-Z','Y').to_euler();sc.render.resolution_x,sc.render.resolution_y=res;sc.cycles.samples=samples;sc.cycles.adaptive_threshold=threshold;sc.render.filepath=str(out/(n+'.png'));bpy.ops.render.render(write_still=True)
# Native camera composition first. The 4K output is rendered at 2160x3840,
# rather than scaled up from the website artwork.
render('h1-view-0',(0,0,.88),2.02,0,.065,(900,1100),52)
render('h1-portrait',(0,0,1.53),.63,.15,.03,(900,1100),56)
if '--test' in args:sys.exit(0)
render('h1-4k',(0,0,.88),2.02,0,.065,(2160,3840),48,.035)
parts=json.loads((Path(__file__).parent/'inspection.json').read_text())
for p in parts:
 if p['id'] in ('full','portrait'):continue
 render('h1-part-'+p['id'],tuple(p['target']),p['scale'],p['angle'],p.get('elev',.03),(640,780),28,.035)
for i in range(1,8):render('h1-view-'+str(i),(0,0,.88),2.02,i*pi/4,.065,(650,790),28,.035)
