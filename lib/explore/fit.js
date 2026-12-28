// Lazy-load the detector only when a visitor opts into a local photo.
let ready;
async function load(){
  const url=new URL('./fit/',import.meta.url);
  if(!window.faceapi)await new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src=new URL('dist/face-api.js',url);
    script.onload=resolve;script.onerror=reject;document.head.append(script);
  });
  const api=window.faceapi;
  await api.tf.setBackend('cpu');
  await Promise.all([api.nets.tinyFaceDetector,api.nets.faceLandmark68TinyNet].map(net=>net.loadFromUri(new URL('model',url).href)));
  return api;
}
export async function align(img){
  const api=await (ready ||= load().catch(e=>{ready=null;throw e}));
  const src=document.createElement('canvas'),scale=Math.min(1,1280/Math.max(img.width,img.height));
  src.width=img.width*scale;src.height=img.height*scale;
  src.getContext('2d').drawImage(img,0,0,src.width,src.height);
  const hits=await api.detectAllFaces(src,new api.TinyFaceDetectorOptions({inputSize:416,scoreThreshold:.35})).withFaceLandmarks(true);
  if(hits.length!==1)throw Error('Choose a clear front-facing photo of just one person.');
  const pts=hits[0].landmarks.positions;
  const mean=(i,j)=>({x:(pts[i].x+pts[j].x)/2,y:(pts[i].y+pts[j].y)/2});
  const l=mean(36,39),r=mean(42,45),m=mean(48,54);
  // Affine fit to fixed eye and mouth anchors, including head tilt.
  const x=r.x-l.x,y=r.y-l.y,u=m.x-l.x,v=m.y-l.y,det=x*v-y*u;
  if(det<200)throw Error('Move closer and face the camera.');
  const a=(184*v-92*y)/det,c=(92*x-184*u)/det,b=-188*y/det,d=188*x/det;
  const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
  const g=canvas.getContext('2d');
  g.setTransform(a,b,c,d,164-a*l.x-c*l.y,194-b*l.x-d*l.y);
  g.filter='brightness(1.06) saturate(1.05)';
  g.drawImage(src,0,0);
  return canvas.toDataURL('image/jpeg',.93);
}
