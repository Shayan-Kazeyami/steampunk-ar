// Private R5 Driveway port. This owns only the two existing, exact historically
// approved rotor pivots. No fetch, camera, effects, new GLB clips or sign changes.
const OWNER=Symbol.for('steampunk.r5.driveway.two-gears');
const EXACT='64b6cece0bf956eea9f3290a26896d4321872484781810476cb0b7a259a21f35';
const HOLD=(ok,msg)=>{if(!ok)throw new Error('R5 Driveway gears held: '+msg);};
const near=(a,b)=>a?.length===b?.length&&a.every((v,i)=>Math.abs(v-b[i])<1e-9);
export function mountR5DrivewayTwoGears({T,gltf,assetSHA256,manifest}){
 HOLD(T?.REVISION==='158'&&assetSHA256===EXACT&&manifest?.assetSHA256===EXACT,'different decoded package');
 const root=gltf.scene.children[0],json=gltf.parser.json,{rotors}=manifest;
 HOLD(gltf.scene.children.length===1&&root.userData?.wall==='driveway'&&root.userData?.sourceId==='n18656'&&gltf.parser.associations.get(root)?.nodes===6554&&!root[OWNER],'wrong wall or duplicate lease');
 HOLD(Array.isArray(rotors)&&rotors.map(x=>[x.owner,x.id,x.child,x.childId,x.mesh,x.speedRadSec].join(':')).join('|')==='6681:n18788:6682:n18787:471:-1.14|6685:n18792:6686:n18791:471:1.14','wrong scoped receivers');
 const assoc=x=>gltf.parser.associations.get(x)?.nodes;
 const nodes=rotors.map(v=>{
  const matches=root.children.filter(x=>assoc(x)===v.owner);HOLD(matches.length===1,'missing or ambiguous '+v.id);
  const o=matches[0],c=o.children[0],r=json.nodes[v.owner],ch=json.nodes[v.child],p=json.meshes[v.mesh]?.primitives;
  HOLD(o.userData?.sourceId===v.id&&o.children.length===1&&o.matrixAutoUpdate&&!o.isMesh&&c?.isMesh&&!c.isInstancedMesh&&gltf.parser.associations.get(c)?.meshes===v.mesh&&c.userData?.sourceId===v.childId,'wrong exact parent/child '+v.id);
  HOLD(r.children.length===1&&r.children[0]===v.child&&ch.mesh===v.mesh&&p?.length===1&&p[0].attributes.POSITION===v.positionAccessor&&p[0].indices===v.indexAccessor&&c.geometry.index?.count===12282&&c.geometry.getAttribute('position').count===3151,'wrong primitive '+v.id);
  HOLD(!json.animations?.some(a=>a.channels.some(x=>[v.owner,v.child].includes(x.target.node))),'signed action already owns '+v.id);
  HOLD(near(o.position.toArray(),v.ownerTRS.translation)&&near(o.quaternion.toArray(),v.ownerTRS.rotation)&&near(o.scale.toArray(),v.ownerTRS.scale),'owner pose changed '+v.id);
  c.updateMatrix();HOLD(near(c.matrix.elements,v.childMatrix),'child origin, phase, or depth changed '+v.id);
  return {o,base:o.quaternion.clone(),speed:v.speedRadSec};
 });
 const mark={};root[OWNER]=mark;
 const axis=new T.Vector3(0,0,1),spin=new T.Quaternion();
 let t=0,dead=false;
 function reset(){if(dead)return;t=0;for(const {o,base} of nodes){o.quaternion.copy(base);o.updateMatrix();}}
 return Object.freeze({
  step(dt,{tracked=false,visible=true,reducedMotion=false}={}){
   if(dead)return false;
   if(!tracked||!visible||reducedMotion){reset();return false;}
   if(!Number.isFinite(dt)||dt<0)return false;
   t=(t+Math.min(dt,.1))%(2*Math.PI/1.14);
   for(const {o,base,speed} of nodes){o.quaternion.copy(base).multiply(spin.setFromAxisAngle(axis,speed*t));o.updateMatrix();}
   return true;
  },
  reset, dispose(){if(dead)return;reset();dead=true;if(root[OWNER]===mark)delete root[OWNER];}
 });
}


