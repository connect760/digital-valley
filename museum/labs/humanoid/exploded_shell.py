"""Render a conceptual separated view of H1's actual visible exterior mesh.
Not production part boundaries: the source surface is divided spatially for
educational inspection. No internal mechanical or validated CAD is fabricated.
blender -b --python exploded_shell.py -- PRECISION_GLB OUTPUT_PNG
"""
import bpy,bmesh,sys,math
from mathutils import Vector
from pathlib import Path
args=sys.argv[sys.argv.index('--')+1:];src,out=map(Path,args[:2])
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=str(src))
objects=[o for o in bpy.context.scene.objects if o.type=='MESH']
body=next(o for o in objects if o.name.startswith('H1 ivory'))
head=next(o for o in objects if o.name.startswith('H1 adult'))
base_matrix=body.matrix_world.copy()
# Plane-cut surface sections, welded at UV seams and capped with a distinct
# study material. This produces clean illustrative sections rather than
# arbitrary jagged triangle boundaries.
cap=bpy.data.materials.new("Conceptual champagne-gold cut surface");cap.use_nodes=True
bs=cap.node_tree.nodes.get("Principled BSDF");bs.inputs["Base Color"].default_value=(.50,.28,.08,1);bs.inputs["Metallic"].default_value=.55;bs.inputs["Roughness"].default_value=.34
boxes=[
 ("neck",-.18,.18,1.467,1.54,(0,0,.12)),
 ("chest",-.179,.179,1.225,1.467,(0,0,.04)),
 ("waist",-.215,.215,1.055,1.225,(0,0,-.055)),
 ("pelvis",-.24,.24,.89,1.055,(0,0,-.15))
]
for sign in (-1,1):
 side="L" if sign<0 else "R"
 for label,xlo,xhi,zlo,zhi,dx,dz in [
  ("shoulder",.179,.39,1.31,1.467,.12,.05),
  ("upper arm",.20,.39,1.15,1.31,.16,0),
  ("forearm",.235,.40,.94,1.15,.21,-.055),
  ("hand",.255,.41,.65,.94,.27,-.12),
  ("thigh",0,.255,.485,.89,.065,-.22),
  ("shin",0,.29,.15,.485,.10,-.29),
  ("foot",0,.32,-.03,.15,.12,-.36)
 ]:
  xl,xh=(xlo,xhi) if sign>0 else (-xhi,-xlo)
  boxes.append((side+" "+label,xl,xh,zlo,zhi,(sign*dx,0,dz)))
regions=[]
for name,xlo,xhi,zlo,zhi,off in boxes:
 bm=bmesh.new();bm.from_mesh(body.data);bm.transform(base_matrix)
 bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.000025)
 for pos,norm,inner,outer in [((xlo,0,0),(1,0,0),True,False),((xhi,0,0),(1,0,0),False,True),((0,0,zlo),(0,0,1),True,False),((0,0,zhi),(0,0,1),False,True)]:
  if not bm.faces:break
  bmesh.ops.bisect_plane(bm,geom=list(bm.verts)+list(bm.edges)+list(bm.faces),dist=.00001,plane_co=pos,plane_no=norm,clear_inner=inner,clear_outer=outer)
 if not bm.faces:bm.free();continue
 # Remove tiny disconnected islands, which do not belong to the main panel.
 unseen=set(bm.faces);clusters=[]
 while unseen:
  seed=unseen.pop();group=[seed];queue=[seed]
  while queue:
   f=queue.pop()
   for e in f.edges:
    for q in e.link_faces:
     if q in unseen:unseen.remove(q);group.append(q);queue.append(q)
  clusters.append(group)
 biggest=max(clusters,key=lambda c:sum(f.calc_area() for f in c))
 stray=[f for c in clusters if c is not biggest and sum(f.calc_area() for f in c)<.001 for f in c]
 if stray:bmesh.ops.delete(bm,geom=stray,context="FACES")
 edge=[e for e in bm.edges if e.is_boundary]
 if edge:
  try:
   caps=bmesh.ops.holes_fill(bm,edges=edge,sides=0)["faces"]
   for face in caps:face.material_index=len(body.data.materials);face.smooth=False
  except Exception:pass
 mesh=bpy.data.meshes.new(name);bm.to_mesh(mesh);bm.free();mesh.update()
 for m in body.data.materials:mesh.materials.append(m)
 mesh.materials.append(cap)
 o=bpy.data.objects.new("Concept exterior region "+name,mesh);bpy.context.collection.objects.link(o);o.location=Vector(off);regions.append(name)
head.location+=Vector((0,0,.19))
for o in objects:
 if o==head:continue
 if o.name.startswith('DV '):o.location+=Vector((0,0,.04));continue
 bpy.data.objects.remove(o,do_unlink=True)
# Actual sculpted sections floating on transparent background, for atlas.
world=bpy.context.scene.world;world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.85,.87,.91,1);world.node_tree.nodes['Background'].inputs[1].default_value=.55
def light(loc,power,size):
 bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.data.energy=power;o.data.shape='DISK';o.data.size=size;o.rotation_euler=(Vector((0,0,.80))-o.location).to_track_quat('-Z','Y').to_euler()
light((3,-4,4),450,3);light((-3,-3,2),330,2.8);light((1,3,3),550,2.5)
bpy.ops.object.camera_add(location=(0,-5,1.04));cam=bpy.context.object;cam.data.type='ORTHO';cam.data.ortho_scale=2.55;cam.rotation_euler=(Vector((0,0,.79))-cam.location).to_track_quat('-Z','Y').to_euler()
s=bpy.context.scene;s.camera=cam;s.render.engine='CYCLES';s.cycles.samples=28;s.cycles.use_denoising=False;s.cycles.use_adaptive_sampling=True;s.cycles.adaptive_threshold=.04;s.cycles.adaptive_min_samples=8;s.render.resolution_x=850;s.render.resolution_y=1200;s.render.resolution_percentage=100;s.render.film_transparent=True;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA';s.render.filepath=str(out);s.view_settings.view_transform='AgX'
bpy.ops.render.render(write_still=True)
print('Conceptual outer shell regions',len(regions),regions)
