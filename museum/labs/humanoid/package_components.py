"""Package the actual H1 study GLBs, binary STL display studies and ground-truth
model renders. Uses ZIP store for browser compatibility; STL is gzip-compressed.
Usage: python package_components.py OUTPUT_ASSET_DIR RAW_MODEL_DIR [RAW_MODEL_DIR...]
"""
import sys,struct,json,gzip,zipfile,io,re
from pathlib import Path
from PIL import Image
out=Path(sys.argv[1]);out.mkdir(parents=True,exist_ok=True)
dirs=list(map(Path,sys.argv[2:]));manifest={};files={}
for d in dirs:
 for key,m in json.loads((d/'manifest.json').read_text()).items():manifest[key]=m;files[key]=d
def compact_glb(raw):
 n=struct.unpack_from('<I',raw,12)[0];j=json.loads(raw[20:20+n]);data=raw[28+n:];repl={}
 # JPEG-compress only opaque images; keep texture dimensions and geometry.
 for image in j.get('images',[]):
  if 'bufferView' not in image or image.get('mimeType')!='image/png':continue
  i=image['bufferView'];v=j['bufferViews'][i];o=v.get('byteOffset',0);original=data[o:o+v['byteLength']];im=Image.open(io.BytesIO(original))
  if im.mode=='RGBA' and im.getchannel('A').getextrema()!=(255,255):continue
  dest=io.BytesIO();im.convert('RGB').save(dest,format='JPEG',quality=95,subsampling=0,optimize=True)
  if len(dest.getvalue())<len(original):repl[i]=dest.getvalue();image['mimeType']='image/jpeg'
 if not repl:return raw
 chunks=[];pos=0
 for i,v in enumerate(j['bufferViews']):
  a=repl.get(i,data[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]);v['byteOffset']=pos;v['byteLength']=len(a);chunks.append(a);pad=(-len(a))%4
  if pad:chunks.append(b'\0'*pad)
  pos+=len(a)+pad
 j['buffers'][0]['byteLength']=pos
 js=json.dumps(j,separators=(',',':')).encode();js+=b' '*((-len(js))%4);b=b''.join(chunks)
 return struct.pack('<4sII',b'glTF',2,12+8+len(js)+8+len(b))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(b),b'BIN\0')+b
keys=sorted(manifest);tile=144;cols=8;rows=(len(keys)+cols-1)//cols
sprite=Image.new('RGBA',(tile*cols,tile*rows),(0,0,0,0));total=0
for i,key in enumerate(keys):
 d=files[key];m=manifest[key];glb=compact_glb((d/(key+'.glb')).read_bytes());stl=(d/(key+'.stl')).read_bytes()
 assert glb[:4]==b'glTF' and struct.unpack_from('<I',glb,8)[0]==len(glb)
 assert len(stl)==84+struct.unpack_from('<I',stl,80)[0]*50
 m['thumb']=[i%cols*tile,i//cols*tile];m['modelBytes']=len(glb);m['stlBytes']=len(stl)
 target=out/(key+'.zip')
 with zipfile.ZipFile(target,'w',compression=zipfile.ZIP_STORED) as z:
  z.writestr('model.glb',glb);z.writestr('study.stl.gz',gzip.compress(stl,compresslevel=6,mtime=0))
  for a in range(4):
   img=Image.open(d/(key+'-'+str(a)+'.png')).convert('RGBA');buf=io.BytesIO();img.save(buf,format='WEBP',quality=92,method=4);z.writestr('angle-'+str(a)+'.webp',buf.getvalue())
   if a==0:
    img.thumbnail((tile-8,tile-8));sprite.alpha_composite(img,(m['thumb'][0]+(tile-img.width)//2,m['thumb'][1]+(tile-img.height)//2))
  z.writestr('NOTICE.txt',f"Digital Valley H1 educational component reference\n{m['label']}\nSource: {m['source']}\n{m['description']}\n{m['scale']}\nThis is not a production design, real H1 bill of materials, sized mechanical part, verified printable file, operational hardware, or safety-certified robot assembly.\nThe STL is an independent visual study, scaled to approximately 100 mm maximum dimension. Check for manifold surfaces and printability before using a slicer. Do not use it in a powered or load-bearing robot.\nCC0 source reference assets are credited when present. Original Digital Valley concept geometry is supplied for study and adaptation.\n")
  z.writestr('meta.json',json.dumps(m,indent=2))
 m['packBytes']=target.stat().st_size;total+=m['packBytes'];print(key,len(glb),m['packBytes'])
sprite.save(out/'component-thumbs.webp',quality=92,method=5)
root=out.parents[1];(root/'component-manifest.mjs').write_text('export const componentManifest='+json.dumps(manifest,separators=(',',':'))+';\nexport const thumbSheet='+json.dumps({'tile':tile,'width':sprite.width,'height':sprite.height})+';\n')
(root/'component-manifest.json').write_text(json.dumps(manifest,indent=2))
print('Component packages',len(keys),'total bytes',total)
