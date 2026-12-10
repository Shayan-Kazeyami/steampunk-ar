import PIN from './exact-r5-cue-pins.mjs';
import DEPTH from './r6b-right-review-pin.mjs';
import {mountOriginalRightSparkKernel} from './right-original-spark-kernel.mjs';
import {mountR38DraftEffects} from './narrow-original-steam-kernel.mjs';

const key=Symbol.for('steampunk.r5.original-five-effects');
const fail=(ok,m)=>{if(!ok)throw Error('Original R5 FX held: '+m);};
const near=(a,b,t)=>a.length===b.length&&a.every((x,i)=>Math.abs(x-b[i])<=t);
const source=x=>x?.userData?.sourceId;
function find(root,id){const xs=[];root.traverse(o=>{if(source(o)===id)xs.push(o);});fail(xs.length===1,'ambiguous visible ID '+id);return xs[0];}
function matrix(T,root,o){
 root.updateWorldMatrix(true,true);
 const e=new T.Matrix4().multiplyMatrices(root.matrixWorld.clone().invert(),o.matrixWorld).transpose().elements;
 return e;
}
/** Host must verify pinned asset bytes and deliberately enable this private, distinct FX lease. */
export function mountReviewFiveFX({T,gltf,assetSHA256,authorized=false,layout="stock"}={}){
 fail(authorized===true&&assetSHA256===PIN.assetSHA256&&T?.REVISION==='158','asset or host authority');
 const root=gltf.scene.children[0],data=gltf.parser.json,w=root?.userData?.wall;
 fail(gltf.scene.children.length===1&&(w==='right-side'||w==='narrow')&&!root[key],'wall/duplicate lease');
 let right=null,narrow=null,clock=0,done=false,closed=false,held=false;
 const group=new T.Group();group.name='Exact R5 original Right sparks only';group.visible=true;
 if(w==='right-side'){
   fail(source(root)==='n16905','Right root');
   const frames=Array(6).fill(null);
   fail(layout==="stock"||layout==="r6b","unsupported staged layout");
   for(const q of PIN.right){
     const obj=find(root,q.sourceId),j=data.nodes[q.node];
     fail(obj.parent===root&&obj.isMesh&&!obj.isInstancedMesh&&j.extras.sourceId===q.sourceId&&j.mesh===q.mesh,'Right signed receiver '+q.id);
     const depth=DEPTH.find(r=>r.node===q.node&&r.sourceId===q.sourceId);
     fail(depth&&near(obj.position.toArray(),layout==='r6b'?depth.after:depth.before,1e-8),'Right signed depth '+q.id);
     const expected=q.matrix.flat(); const dz=layout==='r6b'?depth.after[2]-depth.before[2]:0;
     expected[11]+=dz;
     fail(near(matrix(T,root,obj),expected,1e-7),'Right root-local matrix '+q.id);
     for(const [i,k] of q.indices.entries()){
       fail(obj.geometry.index.getX(q.face*3+i)===k,'Right directed triangle '+q.id);
       fail(near(new T.Vector3().fromBufferAttribute(obj.geometry.attributes.position,k).toArray(),q.positions[i],1e-8),'Right triangle coordinate '+q.id);
     }
     if(layout==='stock'||q.id==='spark-1'||q.id==='spark-3'){
        const origin=[q.origin[0],q.origin[1],q.origin[2]+dz];
        frames[Number(q.id.slice(-1))-1]={origin,basis:q.basis,scale:1};
     }
   }
   root.add(group); right=mountOriginalRightSparkKernel(T,group,frames);
 }else{
   const q=PIN.narrow,h=find(root,'n4174'),o=find(root,q.fixedOwner),needle=find(root,'n4172');
   fail(source(root)==='n4190'&&h.parent===root&&h.children.length===1&&h.children[0]===o&&o.isMesh&&!o.isInstancedMesh&&needle.parent!==h,'Narrow fixed outlet parent');
   fail(data.nodes[q.node].mesh===q.mesh&&data.nodes[q.node].extras.sourceId===q.fixedOwner&&data.nodes[q.parent].children.includes(q.node),'Narrow signed outlet identity');
   fail(o.geometry.attributes.position.count===q.positions&&o.geometry.index.count===q.indices&&near(matrix(T,root,o),q.fixedMatrix.flat(),1e-7),'Narrow outlet geometry/rest');
   fail(!data.animations?.some(a=>a.channels.some(c=>[q.parent,q.node].includes(c.target.node))),'Narrow outlet must remain fixed');
 }
 root[key]=group;
 function reset(){
   if(closed)return;
   clock=0;done=false;held=false;
   right?.update(0,false);narrow?.dispose();narrow=null;
 }
 function tick({dt=0,tracked=false,visible=true,reducedMotion=false,handwheelSeconds,handwheelPlaying=false}={}){
   if(closed){return false;}
   if(!tracked||!visible||reducedMotion){if(!held)reset();held=true;return false;}
   held=false;
   if(w==='right-side'){
     if(!Number.isFinite(dt)||dt<0)return false;
     right.update(clock,true);
     clock+=Math.min(.1,dt);
     return true;
   }
   // Original NW-T1 is one puff synchronized to the first authored 3 s
   // handwheel play, not reevaluated at each modulo loop.
   if(!Number.isFinite(handwheelSeconds)||handwheelSeconds<0)return false;
   if(handwheelSeconds>=3){
     narrow?.dispose();narrow=null;done=true;return false;
   }
   if(done||!handwheelPlaying)return false;
   if(!narrow){
     const q=PIN.narrow;
     narrow=mountR38DraftEffects({THREE:T,modelRoot:root,rows:[{wallId:'narrow',id:'NW-T1',type:'Steam',assetHash:assetSHA256,space:'model-root-local',point:q.originRootLocal,direction:q.directionRootLocal}],assetHash:assetSHA256,wallId:'narrow'});
     fail(narrow.count===1,'Narrow original plume setup');
     narrow.tick(0);
   }
   narrow.tick(1000*handwheelSeconds);return true;
 }
 function report(){
   return {wall:w,cues:w==='right-side'?PIN.right.map(x=>x.id).filter(x=>layout==='stock'||x==='spark-1'||x==='spark-3'):['NW-T1'],rightParticles:right?.count()??0,narrowPuffAllocated:!!narrow,done,closed};
 }
 return Object.freeze({tick,reset,report,dispose(){
   if(closed)return;
   reset();right?.cleanup();right=null;group.removeFromParent();if(root[key]===group)delete root[key];closed=true;
 }});
}
