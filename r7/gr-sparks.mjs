import {mountSignedSparkCore} from '../garage-right-v16/gr-signed-sparks-only.mjs';
import {signedCompact} from '../r5/gr-r38-pins.mjs';
const legacyScene='0c52112d16cee56e50e499d2bd65fa1ca12b19eb3e3c90ea51b9f0ef332ecaf1';
const modelSha='64b6cece0bf956eea9f3290a26896d4321872484781810476cb0b7a259a21f35';
const sparkName='Gear contact hot metal particles';
const pins=Object.freeze({"n15/keeper-mesh": [474, 57], "n21/keeper-mesh": [480, 57], "n246": [247, 623], "n441": [454, 681]});
const active = new WeakSet();
const need=(test,label)=>{if(!test)throw Error('[Garage Right signed sparks] '+label)};
export function bindR5GarageSparks({T,gltf,json,wall,verifiedSha}) {
 if(wall!=='garage-right')return null;
 const root=gltf.scene.children[0];
 const a=gltf.parser.associations;
 need(verifiedSha===modelSha&&T.REVISION==='158'&&root?.userData?.wall===wall&&root.userData.sourceId==='n470'&&a.get(root)?.nodes===0,'model or root identity changed');
 need(!active.has(root)&&!root.getObjectByName(sparkName),'duplicate effect owner');
 const actual=new Map();
 root.traverse(o=>{if(Object.hasOwn(pins,o.userData.sourceId)){need(!actual.has(o.userData.sourceId),'duplicate receiver');actual.set(o.userData.sourceId,o);}});
 root.updateWorldMatrix(true,true);
 const inverse=root.matrixWorld.clone().invert();
 const samples=[];
 for(const c of signedCompact.matches) {
  const obj=actual.get(c.id);
  const [node,mesh]=pins[c.id];
  need(obj&&(c.id.includes('/keeper-mesh')?obj.parent?.userData.sourceId===c.id.split('/')[0]:a.get(obj)?.nodes===node)&&json.nodes[node]?.extras?.sourceId===c.id&&json.nodes[node]?.mesh===mesh,'receiver identity changed: '+c.id);
  const data=obj.isMesh?obj:obj.children.find(q=>q.isMesh&&a.get(q)?.primitives===c.primitive);
  need(data?.isMesh&&data.geometry&&data.material&&a.get(data)?.meshes===mesh&&a.get(data)?.primitives===c.primitive,'receiver is not a render primitive: '+c.id);
  const local=inverse.clone().multiply(data.matrixWorld),g=data.geometry,pts=g.getAttribute('position'),idx=g.getIndex();
  need(pts&&idx,'indexed donor geometry required');
  const ref=c.vertices.map(x=>new T.Vector3().fromArray(x));
  const triangle=[new T.Vector3(),new T.Vector3(),new T.Vector3()];
  const permutations=[[0,1,2],[1,2,0],[2,0,1],[2,1,0],[0,2,1],[1,0,2]];
  let maxErr=Infinity,face=-1;
  // The signed corner positions survive packing; triangle order is not assumed.
  for(let j=0;j<idx.count;j+=3){
   for(let i=0;i<3;i++)triangle[i].fromBufferAttribute(pts,idx.getX(j+i)).applyMatrix4(local);
   for(const perm of permutations){
    const err=Math.max(...perm.map((v,i)=>triangle[v].distanceToSquared(ref[i])));
    if(err<maxErr){maxErr=err;face=j/3;}
   }
   if(maxErr<1e-14)break;
  }
  need(maxErr<4e-12,'signed receiver pose mismatch: '+c.name+' '+Math.sqrt(maxErr));
  samples.push(Object.freeze({emitter:c.name,sourceId:c.id,node,mesh,face,error:Math.sqrt(maxErr)}));
 }
 active.add(root);
 let closed=false,lease=null;
 const stop=()=>{lease?.dispose();lease=null;};
 return Object.freeze({
  bindings:Object.freeze(samples),
  frame(t){if(closed)return null;lease??=mountSignedSparkCore({T,modelRoot:root,sceneSHA:legacyScene});return lease.step(t);},
  reset:stop,
  dispose(){if(closed)return;closed=true;stop();active.delete(root);},
 });
}


