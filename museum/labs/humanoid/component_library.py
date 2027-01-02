"""Digital Valley H1 learning component library: CC0 reference, original concept
geometry and separated H1 exterior study shapes. No physical BOM, loads, tolerances,
electrical specs, or hardware assembly instructions are claimed. GLB is a
normalized visual model; STL is a 100 mm maximum-dimension display study.
blender -b --python component_library.py -- SOURCE_DIR OUTPUT_DIR [EXTERIOR_GLB]
"""
import bpy,bmesh,math,sys,json,struct
from pathlib import Path
from mathutils import Vector,Matrix
from math import sin,cos,pi
args=sys.argv[sys.argv.index('--')+1:];src,out=map(Path,args[:2]);out.mkdir(parents=True,exist_ok=True)
source_info=json.loads((src/'sources.json').read_text()) if (src/'sources.json').exists() else {}
manifest={}
def clear():
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 for me in list(bpy.data.meshes):
  if not me.users:bpy.data.meshes.remove(me)
def mat(n,c,m=.45,r=.3):
 q=bpy.data.materials.get(n)
 if q:return q
 q=bpy.data.materials.new(n);q.use_nodes=True;b=q.node_tree.nodes.get('Principled BSDF');b.inputs['Base Color'].default_value=(*c,1);b.inputs['Metallic'].default_value=m;b.inputs['Roughness'].default_value=r;return q
gold=mat('DV champagne gold',(.64,.39,.105),.81,.26);bronze=mat('DV golden bronze',(.22,.125,.032),.73,.33);white=mat('DV ivory ceramic',(.87,.84,.73),.18,.27);steel=mat('DV brushed steel',(.39,.42,.45),.8,.28);dark=mat('DV internal graphite',(.055,.063,.073),.54,.35);amber=mat('DV optical amber',(.55,.24,.038),.28,.17);green=mat('DV PCB',(.035,.18,.105),.14,.38);copper=mat('DV copper contact',(.61,.29,.095),.77,.28)
def bevel(o,w=.012):
 m=o.modifiers.new('Machined edge','BEVEL');m.width=w;m.segments=3
 o.modifiers.new('Weighted shading','WEIGHTED_NORMAL')
def box(n,loc,dimensions,ma,be=.012):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.name=n;o.scale=dimensions;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(ma);bevel(o,be);return o
def cyl(n,loc,r,h,ma,rot=(0,0,0),v=64,be=.008):
 bpy.ops.mesh.primitive_cylinder_add(vertices=v,radius=r,depth=h,location=loc,rotation=rot);o=bpy.context.object;o.name=n;o.data.materials.append(ma);bevel(o,be)
 for f in o.data.polygons:f.use_smooth=True
 return o
def sphere(n,loc,scale,ma):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=12,location=loc);o=bpy.context.object;o.name=n;o.scale=scale;o.data.materials.append(ma)
 for p in o.data.polygons:p.use_smooth=True
 return o
def ring(n,loc,outer,inner,h,ma,rot=(0,0,0),N=64):
 vs=[];fs=[]
 for z in (-h/2,h/2):
  for r in (outer,inner):
   vs.extend([(r*cos(i*2*pi/N),r*sin(i*2*pi/N),z) for i in range(N)])
 for i in range(N):
  j=(i+1)%N;fs.extend([(i,j,j+2*N,i+2*N),(i+N,i+3*N,j+3*N,j+N),(i,i+N,j+N,j),(i+2*N,j+2*N,j+3*N,i+3*N)])
 me=bpy.data.meshes.new(n);me.from_pydata(vs,[],fs);me.update();o=bpy.data.objects.new(n,me);bpy.context.collection.objects.link(o);o.location=loc;o.rotation_euler=rot;o.data.materials.append(ma);bevel(o,.006)
 for p in me.polygons:p.use_smooth=True
 return o
def cable(n,points,r,ma):
 c=bpy.data.curves.new(n,'CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=3;s=c.splines.new('BEZIER');s.bezier_points.add(len(points)-1)
 for p,co in zip(s.bezier_points,points):p.co=co;p.handle_left_type='AUTO';p.handle_right_type='AUTO'
 o=bpy.data.objects.new(n,c);bpy.context.collection.objects.link(o);o.data.materials.append(ma);bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.object.convert(target='MESH');return bpy.context.object
def screw(n,loc,r=.035,rot=(0,0,0)):
 o=cyl(n,loc,r,.025,steel,rot,v=24,be=.004)
 # slot impression
 return o
def bearing(n,z=0,R=.42):
 ring(n+' outer', (0,0,z),R,R*.78,.14,steel);ring(n+' inner',(0,0,z),R*.53,R*.34,.14,gold)
 for k in range(10):sphere(n+' rolling element',(R*.655*cos(k*2*pi/10),R*.655*sin(k*2*pi/10),z),(.060,.060,.060),steel)
def flange(n,loc,r=.35,rot=(0,0,0)):
 return ring(n,loc,r,r*.63,.1,gold,rot)
def gear(n,loc,r=.26,N=18):
 # Generic visual teeth, no ratio or manufacturing involute claims.
 vs=[];fs=[]
 for z in (-.04,.04):
  for i in range(N*4):
   a=i*2*pi/(N*4);rad=r if i%4 in (1,2) else r*.84;vs.append((rad*cos(a),rad*sin(a),z))
 n0=N*4
 for i in range(n0):j=(i+1)%n0;fs.append((i,j,n0+j,n0+i))
 fs.extend([tuple(reversed(range(n0))),tuple(range(n0,n0*2))])
 me=bpy.data.meshes.new(n);me.from_pydata(vs,[],fs);me.update();o=bpy.data.objects.new(n,me);bpy.context.collection.objects.link(o);o.location=loc;o.data.materials.append(gold);bevel(o,.005)
 return o
def optical():
 ring('Optical assembly front bezel',(0,0,.19),.43,.32,.10,gold);ring('Optical internal barrel',(0,0,-.02),.37,.29,.34,bronze);ring('Rear mount',(0,0,-.23),.44,.32,.09,white)
 sphere('Curved amber study lens',(0,0,.14),(.31,.31,.08),amber)
 ring('Iris surround',(0,0,.22),.32,.23,.04,steel)
 for i in range(8):screw('Bezel retention detail',(.395*cos(i*pi/4),.395*sin(i*pi/4),.25),.024)
 box('Rear optical sensor interface',(0,0,-.31),(.65,.55,.055),green);box('Sensor package',(0,0,-.36),(.27,.27,.065),dark)
def sensor():
 box('Sensor circuit substrate',(0,0,0),(.75,.55,.055),green)
 cyl('Optical transmitter',(-.18,0,.10),.16,.18,steel);cyl('Receiver',(.18,0,.10),.16,.18,gold)
 cyl('Transmitter face',(-.18,0,.20),.12,.025,amber);cyl('Receiver face',(.18,0,.20),.115,.025,dark)
 for i in (-1,1):
  for j in (-1,1):screw('Board fixing point',(i*.32,j*.23,.047),.035)
 for i in range(6):box('Contact pin',(-.14+i*.055,-.31,-.02),(.025,.12,.025),gold,.004)
def connector():
 box('Keyed ceramic connector',(0,0,.0),(.7,.43,.36),white)
 box('Inner connector mold',(0,-.03,.21),(.56,.33,.12),dark)
 for i in range(6):cyl('Contact',(-.24+i*.096,0,.28),.035,.16,copper,v=32)
 box('Positive retention latch',(0,.22,.10),(.35,.10,.21),gold)
def wire():
 for i in range(5):
  o=(i-2)*.07
  cable('Bundled harness strand',[(o,0,-.52),(o+.16,.08,-.17),(o-.04,.17,.15),(o,.0,.54)],.026,gold if i%2 else bronze)
 for z in (-.53,.54):box('Harness strain relief',(0,0,z),(.49,.22,.16),white);box('Keyed harness face',(0,0,z+(.10 if z>0 else -.10)),(.43,.17,.08),dark)
 for z in (-.22,.13):ring('Harness restraint',(0,.05,z),.18,.145,.04,steel,rot=(0,pi/2,0))
def seal():
 ring('Schematic elastomer seal',(0,0,0),.50,.37,.085,dark);ring('Retaining support washer',(0,0,-.105),.53,.40,.06,gold);ring('Polished backing ring',(0,0,.103),.46,.39,.05,steel)
def housing():
 ring('Protective joint shell',(0,0,0),.47,.32,.41,white);flange('Flange rim',(0,0,.24),.48);flange('Rear flange',(0,0,-.24),.48)
 ring('Bearing seat',(0,0,.15),.35,.26,.12,gold)
 for z in (-.29,.29):
  for k in range(8):screw('Flange fastening',(.42*cos(k*pi/4),.42*sin(k*pi/4),z),.035)
 for i in range(8):
  a=i*pi/4;box('External stiffening rib',(.44*cos(a),.44*sin(a),0),(.09,.09,.35),gold,.012)
def link():
 for x in (-.4,.4):
  ring('Precision mounting eye',(x,0,0),.24,.12,.14,steel)
  ring('Mounting bushing',(x,0,.095),.14,.105,.05,gold)
 for y in (-.125,.125):box('Structural rail',(0,y,0),(.78,.15,.13),white,.035)
 for x in (-.17,.17):box('Cross stiffener',(x,0,-.035),(.11,.28,.12),gold,.018)
def pad():
 box('Contact pad molded exterior',(0,0,0),(.84,.56,.10),dark,.065);box('Mount interface',(0,0,.07),(.71,.43,.06),white,.04)
 for i in range(7):
  for j in range(4):sphere('Tactile contact cell',((i-3)*.102,(j-1.5)*.11,-.077),(.044,.044,.023),bronze)
def speaker():
 ring('Speaker basket',(0,0,0),.45,.32,.25,gold);cyl('Magnet study body',(0,0,-.18),.28,.14,dark)
 sphere('Curved diaphragm',(0,0,.10),(.34,.34,.09),steel);sphere('Central dust cap',(0,0,.19),(.115,.115,.055),bronze);ring('Resilient surround',(0,0,.14),.405,.33,.04,dark)
 for k in range(8):screw('Mount detail',(.42*cos(k*pi/4),.42*sin(k*pi/4),.17),.025)
def switch():
 box('Switch housing',(0,0,-.04),(.61,.45,.34),dark,.04);ring('Gold bezel',(0,0,.18),.29,.21,.10,gold);cyl('Amber control cap',(0,0,.23),.205,.10,amber);box('Contact interface',(0,0,-.24),(.45,.27,.10),white)
 for i in range(3):box('Terminal',((i-1)*.14,0,-.34),(.045,.11,.14),copper,.008)
def fuse():
 box('Translucent-style fuse enclosure',(0,0,.06),(.54,.25,.35),amber,.035)
 for s in (-1,1):box('Contact blade',(s*.13,0,-.25),(.11,.055,.35),steel,.007)
 cable('Concept fusible element',[(-.13,0,.11),(-.055,0,.18),(.055,0,.18),(.13,0,.11)],.02,copper)
def digit(thumb=False):
 # Three articulated exterior study segments with actual pin-and-clevis
 # visual detail. A two-segment thumb retains the distinctive thumb pose.
 n=2 if thumb else 3
 for i in range(n):
  z=-.43+i*(.43 if thumb else .30);x=(.06*i if thumb else .025*i)
  length=(.31 if thumb else .23);width=(.19 if thumb and i==0 else .14)
  box('Sculpted ceramic phalanx',(x,0,z+length/2),(width,.115,length),white,.045)
  box('Gold rear tendon guide',(x,.05,z+length/2),(width*.65,.055,length*.8),gold,.015)
  if i<n-1:
   center=(x,0,z+length+.04)
   cyl('Joint hinge pin',center,.063,.20,steel,rot=(0,pi/2,0),be=.005)
   for s in (-1,1):ring('Hinge cap',(center[0]+s*.112,center[1],center[2]),.075,.035,.02,gold,rot=(0,pi/2,0))
  else:
   sphere('Ivory distal fingertip',(x,0,z+length),(.07,.058,.045),white)
   box('Tactile contact insert',(x,-.058,z+length*.81),(.095,.023,.08),gold,.012)
 cable('Visible conceptual tendon',[(0,.075,-.45),(.02,.085,-.1),(.07,.075,.20)],.012,bronze)
def neck_joint():
 for i in range(5):
  z=(i-2)*.18;ring('Contoured vertebral collar',(0,0,z),.31,.22,.13,gold)
  ring('Bearing separator',(0,0,z+.072),.27,.205,.032,steel)
 cyl('Central column study',(0,0,0),.15,.95,bronze)
 for s in (-1,1):cable('Routing conduit',[(s*.22,.05,-.49),(s*.31,.05,-.19),(s*.29,.05,.22),(s*.22,.05,.50)],.035,steel)
 for z in (-.48,.48):flange('End mount',(0,0,z),.39)
def knee_joint():
 # Detailed exterior module: illustrative layered bearings and knee shell.
 for s in (-1,1):
  box('Upper link clevis',(s*.19,0,.30),(.16,.28,.54),white,.05)
  box('Lower link clevis',(s*.19,0,-.29),(.16,.28,.49),gold,.035)
  center=(s*.29,0,0);cyl('Joint face',center,.245,.095,bronze,rot=(0,pi/2,0))
  ring('Polished bearing ring',(s*.35,0,0),.20,.11,.055,steel,rot=(0,pi/2,0))
  cyl('Axle cap',(s*.39,0,0),.085,.045,gold,rot=(0,pi/2,0))
 box('Protective ivory kneecap',(0,-.18,.012),(.34,.14,.37),white,.07)
 for x in (-.10,.10):screw('Upper shell attachment',(x,-.264,.12),.027,rot=(pi/2,0,0))
def make_original(key):
 {'lens':optical,'sensor':sensor,'connector':connector,'wire':wire,'seal':seal,'housing':housing,'link':link,'pad':pad,'speaker':speaker,'switch':switch,'fuse':fuse,'thumb':lambda:digit(True),'finger':lambda:digit(False),'neck-joint':neck_joint,'knee-joint':knee_joint}[key]()
def mesh_objects():return [o for o in bpy.context.scene.objects if o.type=='MESH']
def load_file(path):
 bpy.ops.import_scene.gltf(filepath=str(path));return mesh_objects()
def bounds(objs):
 pts=[o.matrix_world@Vector(c) for o in objs for c in o.bound_box];return Vector([min(v[i] for v in pts) for i in range(3)]),Vector([max(v[i] for v in pts) for i in range(3)])
def normalize(objs):
 bpy.context.view_layer.update();mn,mx=bounds(objs);center=(mn+mx)/2;factor=.10/max(mx-mn)
 mats={o:o.matrix_world.copy() for o in objs};T=Matrix.Scale(factor,4)@Matrix.Translation(-center)
 for o in objs:o.parent=None;o.matrix_world=T@mats[o]
 bpy.context.view_layer.update()
def reduce_images():
 # Limit visual texture payload; actual geometry is unchanged.
 for im in bpy.data.images:
  if im.users and im.size[0]>1024:
   try:im.scale(1024,round(im.size[1]*1024/im.size[0]));im.pack()
   except:pass
def export_stl(objs,filename):
 deps=bpy.context.evaluated_depsgraph_get();tri=[]
 for o in objs:
  ev=o.evaluated_get(deps);m=ev.to_mesh();m.calc_loop_triangles()
  for t in m.loop_triangles:
   p=[ev.matrix_world@m.vertices[i].co*1000 for i in t.vertices];n=(p[1]-p[0]).cross(p[2]-p[0]);n.normalize()
   if n.length>.00001:tri.append(struct.pack('<12fH',*n,*p[0],*p[1],*p[2],0))
  ev.to_mesh_clear()
 filename.write_bytes(b'DV H1 illustrative display geometry, millimetres'.ljust(80,b' ')+struct.pack('<I',len(tri))+b''.join(tri));return len(tri)
def render_product(key):
 # Actual same 3D geometry. The transparent product views are a fallback
 # for devices without WebGL and thumbnails for the component diagram.
 s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=14;s.cycles.use_denoising=False;s.cycles.use_adaptive_sampling=True;s.cycles.adaptive_threshold=.08;s.cycles.adaptive_min_samples=5
 s.render.resolution_x=360;s.render.resolution_y=340;s.render.resolution_percentage=100;s.render.film_transparent=True;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA';s.view_settings.view_transform='AgX'
 world=s.world or bpy.data.worlds.new('Studio environment');s.world=world;world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.84,.87,.92,1);world.node_tree.nodes['Background'].inputs[1].default_value=.65
 for name,loc,pow,size in [('Key',(.18,-.22,.22),9,.16),('Fill',(-.18,-.12,.13),5,.13),('Rim',(.04,.20,.18),8,.13)]:
  bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.name=name;o.data.energy=pow;o.data.shape='DISK';o.data.size=size;o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
 bpy.ops.object.camera_add();cam=bpy.context.object;cam.data.type='ORTHO';cam.data.ortho_scale=.143;s.camera=cam
 for i,a in enumerate((pi/4,0,pi/2,pi)):
  cam.location=(sin(a)*.35,-cos(a)*.35,.13 if i==0 else .035);cam.rotation_euler=(-cam.location).to_track_quat('-Z','Y').to_euler();s.render.filepath=str(out/(key+'-'+str(i)+'.png'));bpy.ops.render.render(write_still=True)
def finish(key,objs,label,source,kind,description):
 if not objs:raise Exception('Empty '+key)
 normalize(objs);reduce_images();bpy.ops.object.select_all(action='DESELECT')
 for o in objs:o.select_set(True)
 bpy.ops.export_scene.gltf(filepath=str(out/(key+'.glb')),export_format='GLB',use_selection=True,export_apply=True)
 tri=export_stl(objs,out/(key+'.stl'))
 manifest[key]={'key':key,'label':label,'source':source,'kind':kind,'description':description,'triangles':tri,'scale':'Illustrative 100 mm maximum-dimension study model, not a common-scale build kit. STL is unverified for printability.'}
 (out/'manifest.json').write_text(json.dumps(manifest,indent=2));render_product(key);print('FINISHED',key,tri,flush=True)
if len(args)==3 and args[2]=="--extras":
 def single_digit(length,wide,distal=False):
  box('Contoured ivory phalanx shell',(0,0,.04),(wide,.14,length),white,.047)
  box('Rear tendon guide',(0,.067,.035),(wide*.62,.05,length*.78),gold,.018)
  cyl('Base hinge pin',(0,0,-length/2-.04),.065,wide+.05,steel,rot=(0,pi/2,0),be=.005)
  for sign in (-1,1):ring('Gold retaining eye',(sign*(wide+.065)/2,0,-length/2-.04),.077,.035,.026,gold,rot=(0,pi/2,0))
  if distal:
   sphere('Rounded sensing tip',(0,0,length/2),(.07,.065,.058),white)
   box('Tactile pad',(0,-.071,length*.37),(.098,.023,.095),bronze,.016)
  else:
   cyl('Next hinge pin',(0,0,length/2+.025),.06,wide+.04,steel,rot=(0,pi/2,0))
 def enclosure():
  box('Recessed study enclosure',(0,0,-.02),(.84,.55,.34),white,.035)
  box('Top cover plate',(0,0,.20),(.85,.56,.055),gold,.023)
  box('Raised interface area',(0,-.29,.04),(.46,.045,.18),dark,.015)
  for x in (-.40,.40):
   for y in (-.20,.20):ring('Tabbed mounting eye',(x,y,-.16),.072,.032,.055,gold)
  for x in (-.26,-.13,0,.13,.26):box('Visible cooling rib',(x,.28,.01),(.045,.037,.24),steel,.008)
 def foot_frame():
  box('Heel support plate',(0,-.22,.03),(.39,.38,.11),white,.04)
  box('Forefoot support plate',(0,.20,.03),(.48,.43,.11),white,.045)
  for x in (-.15,.15):box('Concept connecting rail',(x,0,.08),(.085,.55,.07),gold,.016)
  ring('Ankle attachment study',(0,-.17,.15),.18,.09,.10,gold)
  for y in (-.24,.11,.28):box('Contact region',(0,y,-.06),(.32,.12,.075),dark,.035)
 def pin():
  cyl('Sculpted retaining pin',(0,0,0),.10,.70,steel)
  cyl('Flanged pin head',(0,0,.355),.165,.07,gold)
  ring('Retaining collar',(0,0,-.29),.153,.10,.06,gold)
 for key,label,fn in [
  ('thumb-proximal','Thumb proximal shell and hinge',lambda:single_digit(.36,.20)),
  ('thumb-distal','Thumb distal shell and tactile tip',lambda:single_digit(.29,.17,True)),
  ('finger-proximal','Finger proximal segment',lambda:single_digit(.37,.15)),
  ('finger-middle','Finger middle segment',lambda:single_digit(.28,.14)),
  ('finger-distal','Finger distal tactile segment',lambda:single_digit(.23,.13,True)),
  ('enclosure','Enclosure and service cover concept',enclosure),
  ('foot-frame','Foot chassis and contact study',foot_frame),
  ('hinge-pin','Retention pin study',pin)
 ]:
  clear();fn();finish(key,mesh_objects(),label,'Digital Valley original visual concept','Original concept','Original detailed study geometry. Not engineered to fit the other models or carry real robot loads.')
elif len(args)==2:
 for key,label in [('motor','Compact servo actuator reference'),('gear','Planetary reduction reference'),('bearing','Open ball bearing reference'),('board','Microcontroller board reference'),('bolt','Threaded fastener reference'),('fan','Cooling fan reference'),('cell','Energy-cell exterior reference')]:
  clear();assert key in source_info
  finish(key,load_file(src/(key+'.glb')),label,source_info[key]['url'],'CC0 reference','An actual CC0 source model adapted to a common educational display scale. It is not a specified H1 hardware part.')
 for key,label in [('lens','Optical lens and imaging stack'),('sensor','Dual-sensor teaching module'),('connector','Keyed multi-contact interface'),('wire','Bundled harness and strain relief'),('seal','Seal and retaining rings'),('housing','Machined joint housing study'),('link','Structural mounting link study'),('pad','Contact and tactile pad study'),('speaker','Audio driver study'),('switch','Control input study'),('fuse','Electrical protection enclosure study'),('thumb','Articulated thumb study'),('finger','Articulated finger study'),('neck-joint','Layered neck joint study'),('knee-joint','Layered knee joint study')]:
  clear();make_original(key);finish(key,mesh_objects(),label,'Digital Valley original visual concept','Original concept','Illustrative exterior/mechanical geometry for discussing this component type. No internal mechanism, performance, tolerances, safety or fit are validated.')
else:
 # Extract actual visible shell areas from the final sculpted H1 mesh.
 # Plane clipping produces clean educational shell boundaries, not engineering cuts.
 source=Path(args[2]);clear();original=load_file(source);body=next(o for o in original if o.name.startswith('H1 ivory'));head=next(o for o in original if o.name.startswith('H1 adult'))
 # Preserve imported source data in Blender while creating each study part.
 bpy.context.view_layer.update();bodyM=body.matrix_world.copy();headM=head.matrix_world.copy()
 cap=mat('Concept cut surface',(.48,.29,.09),.48,.36)
 boxes=[('neck-shell','Neck & collar',-.18,.18,1.467,1.54),('chest-shell','Chest and torso armor',-.179,.179,1.225,1.467),('waist-shell','Waist exterior',-.215,.215,1.055,1.225),('pelvis-shell','Pelvis exterior',-.24,.24,.89,1.055)]
 for sign,side in [(-1,'left'),(1,'right')]:
  for id,name,xlo,xhi,zlo,zhi in [('shoulder','shoulder',.179,.39,1.31,1.467),('upper-arm','upper arm',.20,.39,1.15,1.31),('forearm','forearm',.235,.40,.94,1.15),('hand','hand and fingers',.255,.41,.65,.94),('thigh','thigh',0,.255,.485,.89),('shin','lower leg',0,.29,.15,.485),('foot','foot and ankle',0,.32,-.03,.15),('knee','kneecap region',.075,.285,.38,.55)]:
   xl,xh=(xlo,xhi) if sign>0 else (-xhi,-xlo);boxes.append((side+'-'+id,side.title()+' '+name,xl,xh,zlo,zhi))
 if (out/'manifest.json').exists():manifest.update(json.loads((out/'manifest.json').read_text()))
 # Keep the source imported object data accessible, hidden in render;
 # exported selected children are independent meshes.
 for o in original:o.hide_render=True;o.hide_set(True)
 def clear_study():
  for o in list(bpy.context.scene.objects):
   if o not in original:bpy.data.objects.remove(o,do_unlink=True)
 def clip(name,ob,xlo,xhi,zlo,zhi):
  bm=bmesh.new();bm.from_mesh(ob.data);bm.transform(ob.matrix_world)
  bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.00002)
  for pos,norm,inner,outer in [((xlo,0,0),(1,0,0),True,False),((xhi,0,0),(1,0,0),False,True),((0,0,zlo),(0,0,1),True,False),((0,0,zhi),(0,0,1),False,True)]:
   if not bm.faces:break
   bmesh.ops.bisect_plane(bm,geom=list(bm.verts)+list(bm.edges)+list(bm.faces),dist=.00001,plane_co=pos,plane_no=norm,clear_inner=inner,clear_outer=outer)
  if not bm.faces:bm.free();return None
  # Remove disconnected tiny fragments on shell only.
  if ob==body:
   unseen=set(bm.faces);clusters=[]
   while unseen:
    seed=unseen.pop();g=[seed];q=[seed]
    while q:
     for e in q.pop().edges:
      for f in e.link_faces:
       if f in unseen:unseen.remove(f);g.append(f);q.append(f)
    clusters.append(g)
   if clusters:
    best=max(clusters,key=lambda g:sum(f.calc_area() for f in g));stray=[f for g in clusters if g is not best and sum(f.calc_area() for f in g)<.0008 for f in g]
    if stray:bmesh.ops.delete(bm,geom=stray,context='FACES')
   edge=[e for e in bm.edges if e.is_boundary]
   try:
    if edge:
     for f in bmesh.ops.holes_fill(bm,edges=edge,sides=0)['faces']:f.material_index=len(ob.data.materials);f.smooth=False
   except:pass
  me=bpy.data.meshes.new(name);bm.to_mesh(me);bm.free();me.update()
  for m in ob.data.materials:me.materials.append(m)
  if ob==body:me.materials.append(cap)
  o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o);return o
 for key,label,xl,xh,zl,zh in boxes:
  clear_study();piece=clip(label,body,xl,xh,zl,zh);parts=[piece] if piece else []
  # Apply actual precision and later authored exterior detail meshes to their
  # matching visible area rather than showing an unrelated generic body part.
  # Clip only intersecting objects; position labels remain conceptual.
  for o in original:
   if o in (body,head):continue
   mn,mx=bounds([o])
   if mx.x<xl or mn.x>xh or mx.z<zl or mn.z>zh:continue
   if key!='chest-shell' and o.name.startswith('DV '):continue
   q=clip(o.name+' '+key,o,xl,xh,zl,zh)
   if q:parts.append(q)
  finish(key,label and parts,label+' study','H1 adapted CC0 exterior mesh + original detail','H1 exterior','Actual sculpted H1 exterior region separated by approximate educational plane cuts. The cut surface is not a real manufacturing boundary.')
 clear_study();q=head.copy();q.data=head.data.copy();bpy.context.collection.objects.link(q);q.matrix_world=headM;q.hide_render=False;q.hide_set(False);finish('head-shell',[q],'Detailed H1 head and white hair','H1 adapted Mint CC0 portrait','H1 exterior','Actual H1 external head and hair study; face and hair are shared surface geometry, not independently manufacturable.')
 clear_study();crest=[]
 for o in original:
  if o.name.startswith('DV '):
   q=o.copy();q.data=o.data.copy();bpy.context.collection.objects.link(q);q.matrix_world=o.matrix_world.copy();q.hide_render=False;q.hide_set(False);crest.append(q)
 if crest:finish('crest',crest,'Digital Valley original gold crest','Digital Valley original visual crest','H1 exterior','Original decorative shield, crown, monogram and laurel geometry. Study object, not functional mechanical hardware.')
