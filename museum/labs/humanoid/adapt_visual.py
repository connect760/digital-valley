import bpy,bmesh,math
from mathutils import Vector
from pathlib import Path
import sys,json
# First run recolor_visual.py, then:
# blender -b --python adapt_visual.py -- RECOLORED_DIRECTORY OUTPUT_DIRECTORY [--render]
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
if len(args)<2: raise SystemExit('Provide RECOLORED_DIRECTORY and OUTPUT_DIRECTORY after --')
root,out=map(Path,args[:2]);out.mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def load(n):
 bpy.ops.import_scene.gltf(filepath=str(root/(n+'.glb')))
 o=next(o for o in bpy.context.selected_objects if o.type=='MESH');bpy.context.view_layer.objects.active=o
 bpy.ops.object.transform_apply(location=True,rotation=True,scale=True);return o
def cut(o,z):
 bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.bisect_plane(bm,geom=list(bm.verts)+list(bm.edges)+list(bm.faces),dist=0.00001,plane_co=(0,0,z),plane_no=(0,0,1),clear_outer=True);bm.to_mesh(o.data);bm.free();o.data.update()
def mat(name,color,metal=0,rough=.4):
 m=bpy.data.materials.new(name);m.use_nodes=True;b=m.node_tree.nodes.get('Principled BSDF');b.inputs['Base Color'].default_value=(*color,1);b.inputs['Metallic'].default_value=metal;b.inputs['Roughness'].default_value=rough;return m
body=load('female-android-robot');body.name='H1 ivory and champagne gold armor | adapted CC0'
head=load('european-woman-head');head.name='H1 adult portrait, white hair and golden eyes | adapted CC0'
cut(body,.685)
for v in head.data.vertices:v.co=v.co*.170+Vector((0,-.003,.795))
for o in (body,head):
 for v in o.data.vertices:v.co=(v.co+Vector((0,0,.959423)))*(1.76/1.908901)
 for p in o.data.polygons:p.use_smooth=True
# Original DV crest: a sculpted heraldic shield, ivory enamel inset, gilt
# serif monogram, coronet and laurel details. Every detail is actual geometry.
gold=mat('DV brushed champagne gold',(.84,.56,.18),.7,.24)
ivory=mat('DV luminous ivory enamel',(.96,.90,.74),.18,.28)
crest=[]
cz=1.345
# smoothly rounded classical shield. local x/z around center.
outline=[(-.058,.053),(-.035,.057),(0,.064),(.035,.057),(.058,.053),(.056,.005),(.050,-.027),(.031,-.049),(0,-.069),(-.031,-.049),(-.050,-.027),(-.056,.005)]
def solid(name,points,yfront,yback,material,bevel=.0014):
 verts=[(x,y,cz+z) for y in (yfront,yback) for x,z in points];n=len(points)
 faces=[tuple(reversed(range(n))),tuple(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update();o=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(o);o.data.materials.append(material)
 be=o.modifiers.new('Polished relief','BEVEL');be.width=bevel;be.segments=3
 crest.append(o);return o
solid('DV raised gold shield',outline,-.145,-.129,gold)
solid('DV ivory enamel inlay',[(x*.87,z*.86) for x,z in outline],-.149,-.144,ivory)
# Fine gold relief trim inside outer medallion.
def curve(name,coords,r,material=gold):
 c=bpy.data.curves.new(name,'CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=3
 s=c.splines.new('POLY');s.points.add(len(coords)-1)
 for p,co in zip(s.points,coords):p.co=(*co,1)
 o=bpy.data.objects.new(name,c);bpy.context.collection.objects.link(o);o.data.materials.append(material);bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.object.convert(target='MESH');crest.append(bpy.context.object);return bpy.context.object
ins=[(x*.77,-.1505,cz+z*.77) for x,z in outline];curve('DV inner filigree edge',ins+[ins[0]],.0007)
bpy.ops.object.text_add(location=(0,-.151,cz+.001),rotation=(math.pi/2,0,0));o=bpy.context.object;o.name='DV bespoke gold monogram';o.data.body='DV';o.data.align_x='CENTER';o.data.align_y='CENTER';o.data.size=.052;o.data.extrude=.0013;o.data.bevel_depth=.00045;o.data.bevel_resolution=3
font=Path('/usr/share/fonts/truetype/artifacts/playfair-display/PlayfairDisplay_700Bold.ttf')
if font.exists():o.data.font=bpy.data.fonts.load(str(font))
o.data.materials.append(gold);bpy.ops.object.convert(target='MESH');crest.append(bpy.context.object)
# Coronet above monogram, gold line with three points.
crown=[(-.019,.028),(-.023,.038),(-.009,.033),(0,.045),(.009,.033),(.023,.038),(.019,.028),(-.019,.028)]
curve('DV coronet',[(x,-.1515,cz+z) for x,z in crown],.0012)
# Stylised laurel relief beneath letters, curved branches and tiny gold leaves.
for sign in (-1,1):
 pts=[(sign*(.004+.028*t),-.1516,cz-.040+.033*t*t) for t in [i/12 for i in range(13)]]
 curve('DV laurel stem',pts,.0008)
 for i in range(1,6):
  t=i/6;x=sign*(.004+.028*t);z=-.040+.033*t*t
  # almond-shaped leaf relief along the branch
  dx=sign*.006;dz=.006
  leaf=[(x,z),(x+dx*.40,z+dz*.85),(x+dx,z+dz),(x+dx*.73,z+dz*.16)]
  solid('DV laurel leaf',leaf,-.153,-.1505,gold,.0004)
bpy.ops.object.select_all(action='DESELECT')
for o in [body,head,*crest]:o.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(out/'dv-h1-default.glb'),export_format='GLB',use_selection=True,export_apply=True)
if '--render' not in args:sys.exit(0)
# Actual model render, bright white-and-gold product studio.
bpy.ops.mesh.primitive_cylinder_add(vertices=96,radius=.51,depth=.055,location=(0,0,-.032));o=bpy.context.object;o.data.materials.append(mat('champagne plinth',(.59,.36,.12),.55,.27));be=o.modifiers.new('Bevel','BEVEL');be.width=.012;be.segments=3
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.062));m=mat('neutral grey studio stage',(.18,.18,.19),.02,.67);bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Emission Color'].default_value=(.18,.18,.19,1);bs.inputs['Emission Strength'].default_value=.10;bpy.context.object.data.materials.append(m)
world=bpy.context.scene.world;world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.86,.87,.89,1);world.node_tree.nodes['Background'].inputs[1].default_value=.48
def area(n,loc,power,size,color):
 bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.name=n;o.data.energy=power;o.data.shape='DISK';o.data.size=size;o.data.color=color;o.rotation_euler=(Vector((0,0,.9))-o.location).to_track_quat('-Z','Y').to_euler()
area('Key',(3,-4,4),450,3,(1,.96,.88));area('Fill',(-3,-2,2.7),290,3,(.95,.98,1));area('Rim',(1,3,3),600,2.5,(1,.87,.62))
bpy.ops.object.camera_add();cam=bpy.context.object;cam.data.type='ORTHO'
sc=bpy.context.scene;sc.camera=cam;sc.render.engine='CYCLES';sc.cycles.samples=30;sc.cycles.use_denoising=False;sc.render.resolution_x=700;sc.render.resolution_y=850;sc.render.resolution_percentage=100;sc.render.image_settings.file_format='PNG';sc.view_settings.view_transform='AgX'
def render(n,target,scale,angle,elev=0.15,res=(700,850),samples=25):
 focus=Vector(target);cam.data.ortho_scale=scale;cam.location=focus+Vector((math.sin(angle)*5,-math.cos(angle)*5,elev*5));cam.rotation_euler=(focus-cam.location).to_track_quat('-Z','Y').to_euler();sc.render.resolution_x,sc.render.resolution_y=res;sc.cycles.samples=samples;sc.render.filepath=str(out/(n+'.png'));bpy.ops.render.render(write_still=True)
# Hero and detail first; every alternate angle uses same exported asset.
render('h1-view-0',(0,0,.88),2.02,0,.12,samples=38)
render('h1-portrait',(0,0,1.53),.63,.15,.055,samples=40)
# Parts correspond to public inspection catalog; all are external surfaces.
parts=json.loads((Path(__file__).parent/'inspection.json').read_text())
for item in parts:
 if item['id']=='full' or item['id']=='portrait':continue
 render('h1-part-'+item['id'],tuple(item['target']),item['scale'],item['angle'],item.get('elev',.03),res=(600,730),samples=24)
for i in [1,2,3,4,5,6,7]:render('h1-view-'+str(i),(0,0,.88),2.02,i*math.pi/4,.12,res=(560,680),samples=20)
