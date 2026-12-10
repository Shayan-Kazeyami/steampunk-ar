
// Exact archived Side Wall bulb emission and Right Side steam. Runtime only.
import FIX from './r10-side-fixtures.mjs';
import {steam} from '../r5/side-fx/r5-side-steam.mjs';
import {makeLampFlicker,mountFixtureBloom} from '../r10-ar/quality/r10-lamp-flicker-bloom.mjs';
import {registeredLampBloom} from '../r10-ar/quality/optical-trials.mjs?v=r12-assets';
const EXACT_R10="e008ff30c7e81ecb0948d2bdef673899c550c25c95031b37fb361caa0d42c389";

const OWNER=Symbol.for('steampunk.r5.sideFx');
const check=(b,msg)=>{if(!b)throw Error('R5 side effects: '+msg);};
const gain=(wall,t,i)=>{
 if(wall==='right-side'){const x=(t+6.5+.17*i)%9.7;return 1-.44*Math.exp(-((x-.29)**2)/.012)-.2*Math.exp(-((x-.67)**2)/.021);}
 const x=(t+.93*i)%13;return x>=11.30&&x<=11.45?.25:x>=11.58&&x<=11.70?.40:1;
};
const vec=(T,v)=>new T.Vector3(...v);
export function mountR5SideEffects(T,root,{reducedMotion=false,includeSteam=true,validatedAssetSHA=null,cameraOff=false}={}){
 const wall=root?.userData?.wall,rows=FIX[wall];
 if(!rows)return null;
 check(validatedAssetSHA===EXACT_R10&&T.REVISION==='158'&&root.userData.sourceId===(wall==='left-side'?'n11194':'n16905'),'wrong wall identity');
 check(!root[OWNER],'duplicate mount');root.updateWorldMatrix(true,true);
 const inv=root.matrixWorld.clone().invert();const lamps=[],held=[];let contact=null,plume=null;
 for(const r of rows){
   if(r.frame&&!includeSteam)continue;
   try{
    const owners=root.children.filter(x=>x.userData.sourceId===r.sourceId);check(owners.length===1,'owner count '+r.cue);
    const owner=owners[0],mesh=owner.isMesh&&r.primitive===0?owner:owner.children[r.primitive];
    check(mesh?.isMesh&&!mesh.isInstancedMesh&&mesh.visible&&!Array.isArray(mesh.material),'receiver '+r.cue);
    const g=mesh.geometry, m=mesh.material;
    check(g.attributes.position.count===r.verts&&g.index.count===r.indexCount&&m.name===r.material&&m.transparent&&m.opacity===1,'geometry/material '+r.cue);
    const M=inv.clone().multiply(mesh.matrixWorld),current=M.clone().transpose().elements;
    check(current.every((x,i)=>Math.abs(x-r.matrix.flat()[i])<1e-7),'pose '+r.cue);
    if(r.frame){
     const f=r.frame,vs=f.vertexIndices.map((k,i)=>{
      check(g.index.getX(f.triangle*3+i)===k,'steam index');
      const v=new T.Vector3().fromBufferAttribute(g.attributes.position,k);check(v.distanceTo(vec(T,f.nodeLocalTriangle[i]))<1e-8,'steam local contact');
      return v.applyMatrix4(M);
     });
     const N=vs[1].clone().sub(vs[0]).cross(vs[2].clone().sub(vs[0])).normalize().multiplyScalar(Math.sign(M.determinant()));
     const hit=vs.reduce((p,v,i)=>p.addScaledVector(v,f.barycentric[i]),new T.Vector3());
     check(hit.distanceTo(vec(T,f.witnessContact))<1e-7&&N.dot(vec(T,f.witnessNormal))>.999999&&N.dot(vec(T,f.origin).sub(hit))>0,'steam facing');
     contact=f;
    }else{
     check(m.emissiveIntensity===12&&!m.emissiveMap&&m.emissive?.isColor&&m.emissive.toArray().every((x,i)=>Math.abs(x-r.emissive[i])<1e-7),'emissive inputs '+r.cue);
     lamps.push({r,mesh,stock:m,copy:null});
    }
   }catch(e){held.push({cue:r.cue,reason:String(e.message)});}
 }
 const usingBloom=(cameraOff||registeredLampBloom);
 const flickers=usingBloom?lamps.map(({r})=>makeLampFlicker(wall,r.sourceId)):null;
 const bloom=usingBloom?mountFixtureBloom(T,root,lamps.map(({mesh,stock})=>({mesh,material:stock}))):null;
 const key={};root[OWNER]=key;
 let dead=false;
 function stop(){
  for(const h of lamps)if(h.mesh.material===h.copy)h.mesh.material=h.stock;
  bloom?.setVisible(false);
  plume?.dispose();plume=null;
 }
 function update(t,visible=true){
  if(dead)return;
  if(reducedMotion||!visible||!Number.isFinite(t)||t<0){stop();return;}
  bloom?.setVisible(true);
  for(const [i,h] of lamps.entries()){
   if(h.mesh.material!==h.stock&&h.mesh.material!==h.copy)continue;
   const k=Number(h.r.cue.slice(-1))-1,delta=t===0?1:flickers?flickers[i](t):gain(wall,t,k);
   bloom?.setGain(i,delta);
   if(delta===1){h.mesh.material=h.stock;continue;}
   h.copy??=h.stock.clone();h.copy.emissiveIntensity=12*delta;h.mesh.material=h.copy;
  }
  if(contact){plume??=steam(T,root,[null,contact]);plume.update(t,true);}
 }
 function report(){return {wall,cues:lamps.map(h=>h.r.cue).concat(contact?['steam-left']:[]),held:[...held],steamParticles:plume?.count()??0,bloom:!!bloom,lamps:lamps.map(h=>({id:h.r.sourceId,gain:h.mesh.material.emissiveIntensity/12})),disposed:dead};}
 return Object.freeze({
  update, stop, report,
  setReducedMotion(v){if(dead)return;reducedMotion=Boolean(v);if(reducedMotion)stop();},
  dispose(){if(dead)return;stop();dead=true;bloom?.dispose();for(const h of lamps)h.copy?.dispose();if(root[OWNER]===key)delete root[OWNER];}
 });
}
