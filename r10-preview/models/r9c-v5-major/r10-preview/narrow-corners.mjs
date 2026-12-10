import {R7_PIN} from "./r7-asset-pin.mjs?v=r12-assets";
// Detached R5 Narrow restore; caller must pin and validate source bytes before mounting.
export const R5_BYTES=R7_PIN.bytes,R5_SHA256=R7_PIN.sha256;
export const targets=[{"id":"n4178","child":"n4178/keeper-mesh","pivot":[0.0000013274594146869998,-2.624670743941736,9.960195311138998e-7,0,-2.6246716976160522,-0.0000013274595184946536,9.960203967670035e-7,0,-9.960195311138998e-7,-9.960200348630473e-7,-2.624670743941882,0,0.27298545837402344,2.156498908996582,0.4322652518749237,1],"holder":[0.43486023099176824,0,0,0,0,-0.43486023099176824,0,0,0,0,-0.43486023099176824,0,0.000026940302542805312,0.000004216965558725737,0.00494793423600248,1],"axis":[-3.7948361081583765e-7,-3.7948380274434855e-7,-0.999999999999856],"center":[0.27304481460383945,2.1562365800438528,0.39567836068940454],"rate":-0.30000000000000004,"hash":"f8452d244f74f7871393275ba4b104d4001a054dba8538985b6f29754f68f927"},{"id":"n4181","child":"n4181/keeper-mesh","pivot":[2.6246721744537354,0,0,0,0,-2.6246714591970446,0.0000022373222620401458,0,0,-0.0000022373222620401458,-2.6246714591970446,0,-0.2731637954711914,2.156498908996582,0.4322652518749237,1],"holder":[0.43486023099176824,0,0,0,0,-0.43486023099176824,0,0,0,0,-0.43486023099176824,0,0.000026940302542805312,0.000004216965558725737,0.00494793423600248,1],"axis":[0,-8.524199301972019e-7,-0.9999999999996367],"center":[-0.2729014802534273,2.1565582477796674,0.39567835391486583],"rate":0.30000000000000004,"hash":"f8452d244f74f7871393275ba4b104d4001a054dba8538985b6f29754f68f927"},{"id":"n4184","child":"n4184/keeper-mesh","pivot":[0.000001769946101273569,2.624671459197267,-8.395772356417074e-7,0,2.6246724128715835,-0.000001769946476298045,8.39578106870989e-7,0,8.395775407020774e-7,-8.39578106870989e-7,-2.6246724128720462,0,-0.2731647491455078,-2.15655779838562,0.4322682023048401,1],"holder":[0.43486023099176824,0,0,0,0,-0.43486023099176824,0,0,0,0,-0.43486023099176824,0,0.000026940302542805312,0.000004216965558725737,0.00494793423600248,1],"axis":[3.19878982453008e-7,-3.1987919816332244e-7,-0.9999999999998976],"center":[-0.27322410725190055,-2.1562954949265207,0.3956813009690183],"rate":-0.30000000000000004,"hash":"f8452d244f74f7871393275ba4b104d4001a054dba8538985b6f29754f68f927"},{"id":"n4187","child":"n4187/keeper-mesh","pivot":[-2.6246719360349813,0,-9.604881046670492e-7,0,0,2.62467098236084,0,0,9.604877556737811e-7,0,-2.624670982360665,0,0.2729835510253906,-2.15655779838562,0.4322682023048401,1],"holder":[0.43486023099176824,0,0,0,0,-0.43486023099176824,0,0,0,0,-0.43486023099176824,0,0.000026940302542805312,0.000004216965558725737,0.00494793423600248,1],"axis":[3.65945993507909e-7,0,-0.9999999999999329],"center":[0.27272124922028085,-2.1566171683453206,0.3956813109463106],"rate":0.30000000000000004,"hash":"f8452d244f74f7871393275ba4b104d4001a054dba8538985b6f29754f68f927"}];
const active=new WeakSet(), near=(a,b)=>a.length===b.length&&a.every((v,i)=>Math.abs(v-b[i])<3e-8);
export function stageNarrowCorners(T,root,verifiedR5SHA){
 if(verifiedR5SHA!==R5_SHA256||root?.userData?.wall!=='narrow'||active.has(root))throw Error('signed Narrow R5 geometry/ownership required');
 const rows=targets.map(s=>{
  const piv=root.children.filter(x=>x.userData?.sourceId===s.id),pp=piv[0];
  const child=pp?.children[0];
  pp?.updateMatrix();
  if(piv.length!==1||pp.children.length!==1||child?.userData?.sourceId!==s.child||!child.isMesh||child.isInstancedMesh||child.geometry.index?.count!==16503||!near(pp.matrix.elements,s.pivot)||!near(child.matrix.elements,s.holder))throw Error('Narrow signed slot mismatch: '+s.id);
  const base=child.matrix.clone(), pmat=pp.matrix.clone(), center=new T.Vector3(...s.center);
  const pre=pmat.clone().invert().multiply(new T.Matrix4().makeTranslation(...s.center));
  const post=new T.Matrix4().makeTranslation(-center.x,-center.y,-center.z).multiply(pmat).multiply(base);
  return {s,child,base,auto:child.matrixAutoUpdate,pre,post,axis:new T.Vector3(...s.axis).normalize()};
 });
 active.add(root);let dead=false;const tmp=new T.Matrix4();
 return {
  sample(t){
   if(dead||!Number.isFinite(t)||t<0)throw Error('invalid Narrow signed time');
   for(const x of rows){
    x.child.matrixAutoUpdate=false;
    if(t===0)x.child.matrix.copy(x.base);
    else x.child.matrix.copy(x.pre).multiply(tmp.makeRotationAxis(x.axis,(t*x.s.rate)%(2*Math.PI))).multiply(x.post);
    x.child.matrixWorldNeedsUpdate=true;
   }
  },
  dispose(){
   if(dead)return; dead=true;active.delete(root);
   for(const x of rows){x.child.matrix.copy(x.base);x.child.matrixAutoUpdate=x.auto;x.child.matrixWorldNeedsUpdate=true;}
  }
 };
}
