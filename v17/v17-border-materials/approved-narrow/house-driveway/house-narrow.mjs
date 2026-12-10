import {prepareHouseBorderFinish, HOUSE_BORDER_SCOPE as S} from './house-border-finish.mjs';

const need=(v,m)=>{if(!v)throw Error('House Narrow border match: '+m)};
const ACTIVE=new WeakSet();

/** dark/bronze must be the verified Narrow material donors (incl factors, texture identity, and sampler). */
export async function stageHouseNarrow({dark,bronze,...args}={}){
 const guard=await prepareHouseBorderFinish(args);
 if(!guard)return null;
 guard.dispose();
 const {T,assembly,isCurrent}=args;
 const carrier=assembly.nodes.get(S.node);
 const p=assembly.resolvePrimitive(S.asset,1,195), old=p.geometry, stock=p.material;
 const draws=carrier.children.filter(o=>o.isMesh&&o.geometry===old&&o.material===stock);
 const m=draws[0];
 need(draws.length===1&&!ACTIVE.has(m)&&isCurrent()&&dark?.isMeshPhysicalMaterial&&bronze?.isMeshStandardMaterial&&[dark,bronze].every(u=>u.map&&u.normalMap&&u.roughnessMap),'receiver/donor unavailable');
 const geo=old.clone(), uv=new Float32Array(old.getAttribute('uv').array), pos=old.getAttribute('position'), posn=old.getAttribute('normal'), ix=old.index.array;
 const sets=[new Set(ix.slice(0,84)),new Set(ix.slice(84))];
 need(![...sets[0]].some(i=>sets[1].has(i)),'rim and center share vertices');
 for(const [r,set] of sets.entries()){
  for(const i of set){
   need(Math.abs(pos.getY(i)+0.005193233489990234)<1e-7&&posn.getY(i)<-.999,'triangle is not on the verified front');
   const d=r===0?1.043:6.477;
   uv[2*i]=pos.getX(i)*carrier.scale.x*d;
   uv[2*i+1]=1+pos.getZ(i)*carrier.scale.z*d;
  }
 }
 for(let j=0;j<ix.length;j+=3){
  const [a,b,c]=ix.slice(j,j+3).map(i=>2*i);
  // TypedArray map above returns integral stream offsets.
  const area=(uv[b]-uv[a])*(uv[c+1]-uv[a+1])-(uv[b+1]-uv[a+1])*(uv[c]-uv[a]);
  need(Number.isFinite(area)&&Math.abs(area)>1e-8,'projected UV collapsed');
 }
 geo.setAttribute('uv',new T.BufferAttribute(uv,2));
 geo.clearGroups(); geo.addGroup(0,84,0); geo.addGroup(84,48,1);
 const mats=[bronze.clone(),dark.clone()];
 for(const mat of mats){
  for(const key of ['side','depthTest','depthWrite','depthFunc','colorWrite','transparent','opacity','alphaTest','alphaToCoverage','blending','polygonOffset','polygonOffsetFactor','polygonOffsetUnits','stencilWrite','toneMapped'])mat[key]=stock[key];
  mat.alphaMap=null;mat.needsUpdate=true;
 }
 ACTIVE.add(m);
 let on=false,closed=false;
 const set=value=>{
  need(!closed&&typeof value==='boolean'&&(!value||isCurrent()),'inactive, invalid, or stale lease');
  need(m.parent===carrier&&m.geometry===(on?geo:old)&&m.material===(on?mats:stock),'draw changed after staging');
  m.geometry=value?geo:old;m.material=value?mats:stock;on=value;
 };
 return {set,report:()=>({on,rim:28,center:16,unchangedRecessReturns:96,drawDelta:on?1:0,triangleDelta:0}),
  dispose(){if(closed)return;if(m.geometry===geo&&m.material===mats){m.geometry=old;m.material=stock;}closed=true;ACTIVE.delete(m);geo.dispose();mats.forEach(x=>x.dispose());}};
}
