import packets from './legacy-gear-data.mjs';
const hash='0f96d9f0986cfd4c6c5bc6113f18423a5bf362747015dcad08310de9de34b52c';
export function bindLegacyGears(T,root,key,sha){
 if(sha!==hash||root.userData.wall!==key||!packets[key])throw Error('Wrong R5 wall or model for archive motion');
 const by=new Map,used=new Set;
 root.traverse(n=>{const id=n.userData.sourceId;if(id){const a=by.get(id)||[];a.push(n);by.set(id,a);}});
 const find=id=>{const a=by.get(id);if(a?.length!==1||a[0]===root||!a[0].parent)throw Error('Archive owner not unique: '+id);return a[0];};
 root.updateWorldMatrix(true,true);
 const rootInv=root.matrixWorld.clone().invert(),rots=[],all=[];
 for(const [id,ids,anchorId,off,axis,rate] of packets[key]){
  const anchor=find(anchorId),pivot=new T.Vector3().setFromMatrixPosition(rootInv.clone().multiply(anchor.matrixWorld)).add(new T.Vector3(...off));
  const ax=new T.Vector3(...axis);if(ax.lengthSq()<1e-9||!Number.isFinite(rate)||!rate)throw Error('Invalid archive axis or speed '+id);
  const r={rate,axis:ax.normalize(),pre:new T.Matrix4().makeTranslation(...pivot.toArray()),post:new T.Matrix4().makeTranslation(-pivot.x,-pivot.y,-pivot.z),rot:new T.Matrix4()};
  rots.push(r);
  for(const id of ids){
   const n=find(id);if(used.has(n))throw Error('Repeated owner '+id);
   let batch=false;n.traverse(o=>{batch||=!!o.isInstancedMesh;});if(batch)throw Error('Archive owner contains GPU placements '+id);
   used.add(n);all.push({n,r,rest:rootInv.clone().multiply(n.matrixWorld),wanted:new T.Matrix4(),old:new T.Matrix4(),work:new T.Matrix4(),auto:n.matrixAutoUpdate});
  }
 }
 const changed=new Map(all.map(o=>[o.n,o]));
 for(const entry of all){
   let p=entry.n.parent;while(p!==root&&!changed.has(p)){p=p.parent;if(!p)throw Error('Archive owner left wall');}
   entry.parent=changed.get(p)||null;
   entry.fromAncestor=p.matrixWorld.clone().invert().multiply(entry.n.parent.matrixWorld);
 }
 const inv=new T.Matrix4(),angle=new T.Matrix4();
 return {count:rots.length,bindings:all.length,draw(seconds,callback){
   if(!seconds)return callback();
   root.updateWorldMatrix(true,true);
   for(const r of rots)r.rot.copy(root.matrixWorld).multiply(r.pre).multiply(angle.makeRotationAxis(r.axis,(seconds*r.rate)%(2*Math.PI))).multiply(r.post);
   for(const o of all)o.wanted.copy(o.r.rot).multiply(o.rest);
   for(const o of all){
     inv.copy(o.parent?.wanted??root.matrixWorld).multiply(o.fromAncestor).invert();
     o.work.copy(inv).multiply(o.wanted);o.old.copy(o.n.matrix);
   }
   try{
     for(const o of all){o.n.matrixAutoUpdate=false;o.n.matrix.copy(o.work);o.n.matrixWorldNeedsUpdate=true;}
     return callback();
   }finally{
     for(const o of all){o.n.matrixAutoUpdate=o.auto;o.n.matrix.copy(o.old);o.n.matrixWorldNeedsUpdate=true;}
     root.updateWorldMatrix(true,true);
   }
 }};
}
