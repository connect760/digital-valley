import bpy,bmesh,math
from mathutils import Vector
from pathlib import Path
import sys
# blender -b --python adapt_visual.py -- SOURCE_DIRECTORY OUTPUT_DIRECTORY [--render]
# Download the CC0 GLB sources listed in ASSET-NOTICE.txt.
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
if len(args)<2: raise SystemExit('Provide SOURCE_DIRECTORY and OUTPUT_DIRECTORY after --')
root,out=map(Path,args[:2]);out.mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def load(n):
 bpy.ops.import_scene.gltf(filepath=str(root/(n+'.glb')))
 o=next(o for o in bpy.context.selected_objects if o.type=='MESH')
 bpy.context.view_layer.objects.active=o
 bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
 return o
def cut(o,z):
 bm=bmesh.new();bm.from_mesh(o.data)
 bmesh.ops.bisect_plane(bm,geom=list(bm.verts)+list(bm.edges)+list(bm.faces),dist=0.00001,plane_co=(0,0,z),plane_no=(0,0,1),clear_outer=True)
 bm.to_mesh(o.data);bm.free();o.data.update()
def mat(name,color,metal=0,rough=.4):
 m=bpy.data.materials.new(name);m.use_nodes=True;b=m.node_tree.nodes.get('Principled BSDF');b.inputs['Base Color'].default_value=(*color,1);b.inputs['Metallic'].default_value=metal;b.inputs['Roughness'].default_value=rough;return m
body=load('female-android-robot');body.name='H1 sculpted armor | Mint CC0'
head=load('european-woman-head');head.name='H1 fictional adult blonde face | Mint CC0'
cut(body,.685)
# Fit an adult human portrait to the existing robotic neck without changing the armor.
for v in head.data.vertices:v.co=v.co*.170+Vector((0,-.003,.795))
for o in (body,head):
 for v in o.data.vertices:v.co=(v.co+Vector((0,0,.959423)))*(1.76/1.908901)
 for p in o.data.polygons:p.use_smooth=True
# Embossed physical-looking chest badge, part of the actual exported mesh.
gold=mat('Digital Valley | satin gold',(.84,.55,.15),.78,.27)
dark=mat('Digital Valley | graphite enamel',(.032,.038,.042),.32,.29)
badge=[]
def disc(name,r,depth,y,material):
 bpy.ops.mesh.primitive_cylinder_add(vertices=96,radius=r,depth=depth,location=(0,y,1.328),rotation=(math.pi/2,0,0))
 o=bpy.context.object;o.name=name;o.data.materials.append(material);be=o.modifiers.new('Machined rounded rim','BEVEL');be.width=.0018;be.segments=3;return o
badge.append(disc('DV gold rim',.052,.010,-.134,gold))
badge.append(disc('DV graphite inlay',.045,.004,-.141,dark))
bpy.ops.object.text_add(location=(0,-.145,1.328),rotation=(math.pi/2,0,0));o=bpy.context.object;o.name='DV raised gold monogram';o.data.body='DV';o.data.align_x='CENTER';o.data.align_y='CENTER';o.data.size=.052;o.data.extrude=.0013;o.data.bevel_depth=.0007;o.data.bevel_resolution=3
font=Path('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf')
if font.exists():o.data.font=bpy.data.fonts.load(str(font))
o.data.materials.append(gold);bpy.ops.object.convert(target='MESH');badge.append(bpy.context.object)
bpy.ops.object.select_all(action='DESELECT')
for o in [body,head,*badge]:o.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(out/'dv-h1-default.glb'),export_format='GLB',use_selection=True,export_apply=True)
if '--render' not in args:sys.exit(0)
# Render the actual combined model, not an independent concept picture.
bpy.ops.mesh.primitive_cylinder_add(vertices=96,radius=.51,depth=.055,location=(0,0,-.032));o=bpy.context.object;o.data.materials.append(mat('champagne plinth',(.42,.30,.14),.65,.28));be=o.modifiers.new('Bevel','BEVEL');be.width=.012;be.segments=3
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.062));bpy.context.object.data.materials.append(mat('ivory stage',(.76,.72,.65),.05,.5))
world=bpy.context.scene.world;world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.75,.78,.82,1);world.node_tree.nodes['Background'].inputs[1].default_value=.5
def area(n,loc,power,size,color):
 bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.name=n;o.data.energy=power;o.data.shape='DISK';o.data.size=size;o.data.color=color;o.rotation_euler=(Vector((0,0,.9))-o.location).to_track_quat('-Z','Y').to_euler()
area('Key',(3,-4,4),450,3,(1,.92,.79));area('Fill',(-3,-2,2.7),420,3,(.85,.93,1));area('Rim',(1,3,3),600,2.5,(1,.86,.66))
bpy.ops.object.camera_add();cam=bpy.context.object;cam.data.type='ORTHO';cam.data.ortho_scale=2.02
sc=bpy.context.scene;sc.camera=cam;sc.render.engine='CYCLES';sc.cycles.samples=28;sc.cycles.use_denoising=False;sc.render.resolution_x=700;sc.render.resolution_y=850;sc.render.resolution_percentage=100;sc.render.image_settings.file_format='PNG';sc.view_settings.view_transform='AgX'
for i in [1,0,2,3,4,5,6,7]:
 a=i*math.pi/4;cam.location=(math.sin(a)*5,-math.cos(a)*5,1.62);cam.rotation_euler=(Vector((0,0,.88))-cam.location).to_track_quat('-Z','Y').to_euler()
 sc.render.filepath=str(root/f'view-{i}.png');bpy.ops.render.render(write_still=True)
# Additional portrait, useful to inspect the actual face and badge.
cam.data.ortho_scale=.63;cam.location=(.52,-3,1.69);cam.rotation_euler=(Vector((0,0,1.53))-cam.location).to_track_quat('-Z','Y').to_euler();sc.cycles.samples=40;sc.render.filepath=str(root/'portrait.png');bpy.ops.render.render(write_still=True)
