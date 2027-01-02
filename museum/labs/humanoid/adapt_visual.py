import bpy,bmesh,math
from mathutils import Vector
from pathlib import Path
import sys
# In Blender: blender -b --python adapt_visual.py -- SOURCE_DIRECTORY OUTPUT_DIRECTORY
# Sources must be the two freely downloaded GLBs listed in ASSET-NOTICE.txt.
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
if len(args)!=2: raise SystemExit('Provide SOURCE_DIRECTORY and OUTPUT_DIRECTORY after --')
root,out=map(Path,args);out.mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def load(n):
 bpy.ops.import_scene.gltf(filepath=str(root/(n+'.glb')))
 o=next(o for o in bpy.context.selected_objects if o.type=='MESH');bpy.context.view_layer.objects.active=o
 bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
 return o
def cut(o,z,keep_above):
 bm=bmesh.new();bm.from_mesh(o.data)
 bmesh.ops.bisect_plane(bm,geom=list(bm.verts)+list(bm.edges)+list(bm.faces),dist=0.00001,plane_co=(0,0,z),plane_no=(0,0,1),clear_inner=keep_above,clear_outer=not keep_above)
 bm.to_mesh(o.data);bm.free();o.data.update()
body=load('female-android-robot');body.name='H1 sculpted armor | Mint CC0'
head=load('robot-head-bust');head.name='H1 sculpted face | Mint CC0'
print('bounds',[(o.name,tuple(o.dimensions),tuple(o.location)) for o in (body,head)])
cut(body,.685,False);cut(head,-.70,True)
# Body original height 1.909 normalized to 1.76m; head fit to neck, same axis.
for v in head.data.vertices:v.co=v.co*.195+Vector((0,-.002,.765))
for o in (body,head):
 for v in o.data.vertices:v.co=(v.co+Vector((0,0,.959423)))*(1.76/1.908901)
 for p in o.data.polygons:p.use_smooth=True
bpy.ops.object.select_all(action='DESELECT')
for o in (body,head):o.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(out/'dv-h1-default.glb'),export_format='GLB',use_selection=True,export_apply=True)
