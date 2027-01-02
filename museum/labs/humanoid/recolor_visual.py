"""Recolor the two CC0 GLB source materials for the ivory & gold H1 edition.
Usage: python recolor_visual.py SOURCE_DIRECTORY OUTPUT_DIRECTORY
Dependencies: Pillow and NumPy. No external model calls or API keys.
"""
import sys,struct,json
from io import BytesIO
from pathlib import Path
import numpy as np
from PIL import Image,ImageFilter
root,out=map(Path,sys.argv[1:3]);out.mkdir(parents=True,exist_ok=True)
def extract(d,j,i):
 v=j['bufferViews'][j['images'][i]['bufferView']];o=v.get('byteOffset',0);return np.array(Image.open(BytesIO(d[o:o+v['byteLength']])).convert('RGB'),dtype=np.float32)
def smooth(a,b,x):
 q=np.clip((x-a)/(b-a),0,1);return q*q*(3-2*q)
def pack(a,quality=93):
 f=BytesIO();Image.fromarray(np.uint8(np.clip(a,0,255))).save(f,format='JPEG',quality=quality,subsampling=0,optimize=True);return f.getvalue()
def rewrite(name,body):
 raw=(root/(name+'.glb')).read_bytes();n=struct.unpack_from('<I',raw,12)[0];j=json.loads(raw[20:20+n]);d=raw[28+n:]
 tex=j['materials'][0]['pbrMetallicRoughness'];idx=j['textures'][tex['baseColorTexture']['index']]['source'];mi=j['textures'][tex['metallicRoughnessTexture']['index']]['source']
 a=extract(d,j,idx);r,g,b=a[:,:,0],a[:,:,1],a[:,:,2];l=.2126*r+.7152*g+.0722*b
 if body:
  gold=1-smooth(107,190,l)
  # Eliminate the blue indicator pigment, and preserve its shape as gold.
  cyan=smooth(8,40,b-r)*smooth(5,25,g-r)
  gold=np.maximum(gold,cyan*.80)
  # Pearl and warm gold replace both dark/grey and cyan materials; texture detail stays.
  detail=np.clip((l-50)/170,0,1)
  pearl=np.stack([233+20*detail,228+21*detail,215+25*detail],-1)
  metal=np.stack([193+39*detail,138+48*detail,56+57*detail],-1)
  color=pearl*(1-gold[:,:,None])+metal*gold[:,:,None]
  m=extract(d,j,mi)
  m[:,:,0]=255;m[:,:,1]=np.clip(80+18*(1-gold),0,255);m[:,:,2]=35+158*gold
  repl={j['images'][idx]['bufferView']:pack(color),j['images'][mi]['bufferView']:pack(m)}
 else:
  # Iris and blue-grey eye pigments become honey gold. Dark pupil/limbal
  # pixels adjacent to the original blue iris become deep bronze, not black.
  blue=(b-r>7)&(b>g-7)&(r<182)&(g<195)
  expanded=np.asarray(Image.fromarray(np.uint8(blue)*255).filter(ImageFilter.MaxFilter(13)))>0
  mask=blue|(expanded&(l<112)&(r-g<23))
  light=np.clip(l/200,0,1)
  amber=np.stack([136+105*light,85+102*light,29+64*light],-1)
  # The portrait's blonde hair uses beige low-red chroma, unlike pink skin.
  # Preserve strand texture while making the hair white rather than blonde.
  hair=(r-g<29)&(r-g>-11)&(g-b>7)&(r-b>11)&(r>95)&(~mask)
  strength=smooth(8,19,g-b)*(1-smooth(23,31,r-g))*smooth(95,135,r)
  strength=np.where(hair,strength,0)
  white=np.clip(196+59*light,0,255)
  a=a*(1-strength[:,:,None])+white[:,:,None]*strength[:,:,None]
  color=np.where(mask[:,:,None],amber,a)
  repl={j['images'][idx]['bufferView']:pack(color,96)}
 # Rebuild the binary buffer and preserve every accessor/mesh and texture.
 chunks=[];pos=0
 for k,v in enumerate(j['bufferViews']):
  q=repl.get(k,d[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]);v['byteOffset']=pos;v['byteLength']=len(q);chunks.append(q);pad=(-len(q))%4
  if pad:chunks.append(b'\x00'*pad)
  pos+=len(q)+pad
 for im in j['images']:
  if im['bufferView'] in repl:im['mimeType']='image/jpeg'
 j['buffers'][0]['byteLength']=pos
 js=json.dumps(j,separators=(',',':')).encode();js+=b' '*((-len(js))%4);bin=b''.join(chunks)
 result=struct.pack('<4sII',b'glTF',2,12+8+len(js)+8+len(bin))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(bin),b'BIN\x00')+bin
 (out/(name+'.glb')).write_bytes(result)
 print(name,len(result))
rewrite('female-android-robot',True);rewrite('european-woman-head',False)
