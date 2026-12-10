// Runtime-only continuation; source GLB animation data stays unchanged.
export function endpointClosed(T,clip){
 return clip.tracks.length>0&&clip.tracks.every(t=>{
  const k=t.getValueSize(),v=t.values,e=v.length-k;
  if(k<1||e<k||!Number.isFinite(t.times[0])||t.times[0]>.01||Math.abs(t.times.at(-1)-clip.duration)>.002)return false;
  if(t instanceof T.QuaternionKeyframeTrack){
   const a=new T.Quaternion().fromArray(v,0).normalize(),b=new T.Quaternion().fromArray(v,e).normalize();
   return 1-Math.abs(a.dot(b))<1e-6;
  }
  return Array.from(v.slice(0,k)).every((f,i)=>Math.abs(f-v[e+i])<1e-5);
 });
}
const ease=x=>x*x*(3-2*x);
export function continueClip(T,authored){
 if(endpointClosed(T,authored))return {clip:authored,repeat:true,method:'authored-loop',tailSeconds:0};
 if(!Number.isFinite(authored.duration)||authored.duration<.01||!authored.tracks.length)return {clip:authored,repeat:false,method:'authored-once',tailSeconds:0};
 const rotor=/inner ring|steam parks|spoked/i.test(authored.name);
 const held=t=>[T.InterpolateDiscrete,T.InterpolateLinear].includes(t.getInterpolation());
 if(!authored.tracks.every(t=>held(t)&&t.times.length&&t.times[0]>=0&&Array.from(t.values).every(Number.isFinite)&&
  ((t instanceof T.QuaternionKeyframeTrack&&t.getValueSize()===4)||(t instanceof T.VectorKeyframeTrack&&t.getValueSize()===3)||(t instanceof T.NumberKeyframeTrack&&t.getValueSize()===1))))
  return {clip:authored,repeat:false,method:'authored-once',tailSeconds:0};
 let tail=.65;
 const plans=authored.tracks.map(t=>{
  const k=t.getValueSize(),a=Array.from(t.values.slice(-k)),b=Array.from(t.values.slice(0,k));let path=null;
  if(t instanceof T.QuaternionKeyframeTrack){
   const A=new T.Quaternion().fromArray(a).normalize(),B=new T.Quaternion().fromArray(b).normalize();
   const Q=A.clone().invert().multiply(B).normalize();
   if(Q.w<0)Q.set(-Q.x,-Q.y,-Q.z,-Q.w);
   let angle=2*Math.acos(T.MathUtils.clamp(Q.w,-1,1));
   const axis=new T.Vector3(Q.x,Q.y,Q.z);
   if(rotor&&axis.lengthSq()>1e-10&&t.times.length>2){
    axis.normalize();const v=new T.Vector3();let speed=0;
    // Estimate signed local axis/speed from the last distinct authored increments.
    for(let i=t.times.length-1;i>=Math.max(1,t.times.length-26);i--){
     const dt=t.times[i]-t.times[i-1];if(dt<=0)continue;
     const qa=new T.Quaternion().fromArray(t.values,(i-1)*4).normalize(),qb=new T.Quaternion().fromArray(t.values,i*4).normalize();
     const dq=qa.invert().multiply(qb).normalize();if(dq.w<0)dq.set(-dq.x,-dq.y,-dq.z,-dq.w);
     const step=new T.Vector3(dq.x,dq.y,dq.z);const stepLen=step.length();
     if(stepLen<1e-6)continue;
     v.add(step.multiplyScalar(1/stepLen));speed=Math.max(speed,2*Math.asin(Math.min(stepLen,1))/dt);
    }
    const alignment=v.lengthSq()?axis.dot(v.normalize()):0;
    if(Math.abs(alignment)>.98){
     if(alignment<0){angle=2*Math.PI-angle;axis.negate();}
     tail=Math.max(tail, Math.min(2.8,angle/Math.max(1.9,Math.min(5,speed||2.5))));
     path={axis,angle};
    }
   }
   return {track:t,a,b,A,B,path};
  }
  return {track:t,a,b};
 });
 const targetDuration=Math.fround(authored.duration+tail),num=Math.max(18,Math.ceil(tail*48));
 const tracks=plans.map(({track,a,b,A,B,path})=>{
  const times=Array.from(track.times),values=Array.from(track.values);
  if(times.at(-1)<authored.duration-1e-6){times.push(authored.duration);values.push(...a);}
  const scratch=new T.Quaternion();
  for(let i=1;i<=num;i++){
   const p=i/num,f=ease(p);times.push(i===num?targetDuration:authored.duration+(targetDuration-authored.duration)*p);
   if(A){
    if(path)A.clone().multiply(scratch.setFromAxisAngle(path.axis,path.angle*f)).normalize().toArray(values,values.length);
    else A.clone().slerp(B,f).normalize().toArray(values,values.length);
   }else values.push(...a.map((v,k)=>v+(b[k]-v)*f));
  }
  return new track.constructor(track.name,times,values,track.getInterpolation());
 });
 return {clip:new T.AnimationClip(authored.name,targetDuration,tracks,authored.blendMode),repeat:true,method:'closed-runtime-continuation',tailSeconds:targetDuration-authored.duration};
}

