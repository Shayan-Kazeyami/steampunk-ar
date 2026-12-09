// V15 private assembly: browser-safe, dependency-free. JSON uses glTF local XYZW.
// Source clips remain the authority: no default wheel speed, automatic looping or synthetic keys.
const TAU=2*Math.PI, TOL=1e-6;
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const norm=q=>{const n=Math.hypot(...q);if(!n||!Number.isFinite(n))throw Error("Invalid quaternion");return q.map(x=>x/n)};
const inv=q=>[-q[0],-q[1],-q[2],q[3]];
const mul=([x,y,z,w],[a,b,c,d])=>[w*a+x*d+y*c-z*b,w*b+y*d+z*a-x*c,w*c+z*d+x*b-y*a,w*d-x*a-y*b-z*c];
const axisQ=(a,t)=>[...a.map(x=>x*Math.sin(t/2)),Math.cos(t/2)];
export const rotationError=(a,b)=>{const r=mul(inv(norm(a)),norm(b));return 2*Math.atan2(Math.hypot(...r.slice(0,3)),Math.abs(r[3]))};
const slerp=(a,b,t)=>{a=norm(a);b=norm(b);let d=dot(a,b);if(d<0){b=b.map(x=>-x);d=-d}d=Math.min(1,d);
 if(d>1-1e-12)return norm(a.map((x,i)=>x+(b[i]-x)*t));const h=Math.acos(d),sn=Math.sin(h);return a.map((x,i)=>(x*Math.sin((1-t)*h)+b[i]*Math.sin(t*h))/sn)};
function interval(s,t){if(!Number.isFinite(t))throw Error("Invalid clip time");let lo=0,hi=s.length-1;if(t<=s[0])return[0,0,0];if(t>=s[hi])return[hi,hi,0];while(hi-lo>1){const m=(lo+hi)>>1;if(t<s[m])hi=m;else lo=m}return[lo,hi,(t-s[lo])/(s[hi]-s[lo])]}
export function sampleChannel(ch,t){
 if(ch.rule)return sampleProceduralRotation(ch.rule,t);
 const [a,b,f]=interval(ch.seconds,t);
 if(ch.interpolation==="STEP"||a===b)return ch.values[a].slice();
 if(ch.interpolation!=="LINEAR")throw Error("Unknown source interpolation: "+ch.interpolation);
 if(ch.path==="rotation")return slerp(ch.values[a],ch.values[b],f);
 return ch.values[a].map((x,i)=>x+(ch.values[b][i]-x)*f)
}
export function sampleProceduralRotation(r,t){if(!Number.isFinite(t))throw Error("Invalid clip time");
 let angle;
 if(r.type==="boundedAxisSweep"){const clamped=Math.min(r.endSeconds,Math.max(r.startSeconds,t)); angle=r.angleRadians*(clamped-r.startSeconds)/(r.endSeconds-r.startSeconds)}
 else if(r.type==="axisAngleTrack"){const [a,b,f]=interval(r.seconds,t);angle=r.anglesRadians[a]+(r.interpolation==="STEP"?0:f)*(r.anglesRadians[b]-r.anglesRadians[a])}
 else throw Error("Unknown rotation rule: "+r.type);
 return norm(mul(r.baseRotation,axisQ(r.localAxis,angle)))
}
function certify(ch,rule){let max=0,samples=0;
 for(let i=0;i<ch.seconds.length;i++){const t=ch.seconds[i],end=ch.seconds[i+1];for(const f of (end===undefined?[0]:[0,.25,.5,.75])){const stamp=f===0?t:t+f*(end-t);max=Math.max(max,rotationError(sampleChannel(ch,stamp),sampleProceduralRotation(rule,stamp)));samples++}}
 return {maxErrorRadians:max,samples,limitRadians:TOL}
}
function derive(ch){if(ch.path!=="rotation"||!["LINEAR","STEP"].includes(ch.interpolation)||ch.seconds.length<2)return null;
 const base=norm(ch.values[0]), rels=ch.values.map(q=>mul(inv(base),norm(q)));
 let best=rels[0],m=0;for(const q of rels){const n=Math.hypot(...q.slice(0,3));if(n>m){best=q;m=n}}
 if(m<1e-7)return null;
 const ax=best.slice(0,3).map(x=>x/m);const ix=ax.map(Math.abs).indexOf(Math.max(...ax.map(Math.abs)));if(ax[ix]<0)for(let k=0;k<3;k++)ax[k]*=-1;
 let prev=0;const angles=rels.map((q,i)=>{if(!i)return 0;let a=2*Math.atan2(dot(ax,q.slice(0,3)),q[3]);a-=TAU*Math.round((a-prev)/TAU);prev=a;return a});
 const start=ch.seconds[0],end=ch.seconds.at(-1),total=angles.at(-1);
 const candidates=[];if(ch.interpolation==="LINEAR")candidates.push({type:"boundedAxisSweep",baseRotation:base,localAxis:ax,startSeconds:start,endSeconds:end,angleRadians:total});
 candidates.push({type:"axisAngleTrack",baseRotation:base,localAxis:ax,seconds:ch.seconds,anglesRadians:angles,interpolation:ch.interpolation});
 for(const rule of candidates){const gate=certify(ch,rule);if(gate.maxErrorRadians<=TOL)return{rule,gate}}
 return null
}
export function buildAnimationJSON(scene){
 const objects=new Map();for(const [wall,w] of Object.entries(scene.walls))for(const o of w.objects){const key=wall+"/"+o.id;if(objects.has(key))throw Error("Duplicate node "+key);objects.set(key,o)}
 const stats={clips:0,channels:0,boundedAxisSweep:0,axisAngleTrack:0,originalKeys:0,byWall:{}};
 for(const w of Object.keys(scene.walls))stats.byWall[w]={clips:0,channels:0,procedural:0,originalKeys:0};
 const clips=scene.clips.map((clip,clipIndex)=>{stats.clips++;const used=new Set();const channels=clip.channels.map((ch,channelIndex)=>{
  const node=objects.get(ch.wall+"/"+ch.target);if(!node?.name)throw Error("No named source target "+ch.wall+"/"+ch.target);
  if(!ch.seconds.length||ch.seconds.length!==ch.values.length||ch.seconds.some((v,i)=>!Number.isFinite(v)||(i>0&&v<=ch.seconds[i-1])))throw Error("Invalid source keys at "+clip.id+"/"+channelIndex);
  const x=derive(ch),wall=stats.byWall[ch.wall];used.add(ch.wall);wall.channels++;stats.channels++;
  const source={clipId:clip.id,clipIndex,channelIndex,targetName:node.name,parent:node.parent,space:"node-local",pivot:"unchanged-node-origin",authoredInterpolation:ch.interpolation,samples:ch.seconds.length};
  if(!x){stats.originalKeys++;wall.originalKeys++;return {...ch,source}}
  stats[x.rule.type]++;wall.procedural++;return{target:ch.target,wall:ch.wall,path:ch.path,rule:x.rule,verification:x.gate,source}
 });for(const wall of used)stats.byWall[wall].clips++;return {...clip,channels}});
 return{schemaVersion:1,format:"steampunk-authored-motion-v1",sourceManifestSHA256:scene.sourceManifestSHA256,quaternionOrder:"xyzw",timeUnit:"seconds",clock:"authored clip local, clamp; no implicit loop",stats,clips}
}


// Optional bridge for actual Three.js Object3D nodes assembled from JSON, not baked GLB clips.
// The caller owns play/stop/loop timing; sample times clamp at source clip endpoints.
export function createAuthoredAnimationPlayer(assembly,document,wallId){
 const bindings=new Map(),saved=new Map();
 const properties={translation:"position",rotation:"quaternion",scale:"scale"};
 for(const clip of document.clips){const rows=[];for(const ch of clip.channels){if(ch.wall!==wallId)continue;
  const node=assembly.nodes.get(ch.target),key=properties[ch.path],prop=node?.[key];if(!prop?.fromArray||node.matrixAutoUpdate===false)throw Error("Missing TRS binding "+ch.target+"/"+ch.path);
  const k=ch.target+"/"+key;if(!saved.has(k))saved.set(k,[node,key,prop.toArray()]);
  rows.push([node,key,ch])
 }if(rows.length)bindings.set(clip.id,rows)}
 function applyClip(id,t){const rows=bindings.get(id);if(!rows)throw Error("Clip not available on "+wallId+": "+id);
  for(const [node,key,ch] of rows){const prop=node[key];prop.fromArray(sampleChannel(ch,t));if(key==="quaternion")prop.normalize();node.updateMatrix()}
 }
 function reset(){for(const [node,key,v] of saved.values()){node[key].fromArray(v);node.updateMatrix()}}
 return{clipIds:[...bindings.keys()],applyClip,reset}
}

