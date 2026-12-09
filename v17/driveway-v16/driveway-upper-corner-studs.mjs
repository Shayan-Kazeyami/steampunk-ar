// V17 Driveway two independently signed upper inner long studs only. Zero maps or new materials.
const pins={"scene":"0c52112d16cee56e50e499d2bd65fa1ca12b19eb3e3c90ea51b9f0ef332ecaf1","fallback":"798fbba4afbdee43e54fecb4800521b744c5b402adfe9eaa62bc058a66408a89","rows":{"n18662":{"id":"n18662","name":"DW | V79 authored upper inside head | DW K5","parent":"n18663","pose":{"translation":[-6.127357482910156e-05,-0.009557398967444897,-9.704246622277424e-06],"rotation":[0.7071065902709961,0,0,0.7071070671081543],"scale":[1.0001293420791626,1.0001288652420044,1.0001288652420044]},"mesh":"m3382"},"n18665":{"id":"n18665","name":"DW | V79 authored upper inside head | DW K8","parent":"n18666","pose":{"translation":[-6.13720912951976e-05,-0.009557688608765602,-9.82318124442827e-06],"rotation":[0.7071068286895752,0,0,0.7071068286895752],"scale":[1.000130534172058,1.0001308917999268,1.000130534172058]},"mesh":"m3382"},"n18724":{"id":"n18724","name":"DW V80 | Tube | V80 Driveway | Pipe-04.8mm.032 | run 01","parent":"n18656","pose":{"translation":[0.003171368036419153,0.038710709661245346,0.012981562875211239],"rotation":[0.7071065902709961,0,0,0.7071069478988647],"scale":[0.13092640042304993,0.13092635571956635,0.13092635571956635]},"mesh":"m3415"},"n18725":{"id":"n18725","name":"DW V80 | Tube | V80 Driveway | Pipe-04.8mm.032 | run 02","parent":"n18656","pose":{"translation":[0.003171368036419153,0.038710709661245346,0.012981562875211239],"rotation":[0.7071065902709961,0,0,0.7071069478988647],"scale":[0.13092640042304993,0.13092635571956635,0.13092635571956635]},"mesh":"m3416"}},"geometry":["2f9d6efd6ac844d41363513427a00aa68afdd9481c6372ab264db06cd00eb9cc","871637bd104452459d48194f0bd18a11bd7813892acc570d34c0c895c4dfcab7","ecf7f3a6cf967c59d24ed952641472a9dd9b50ddccfa20b371c8a81785dd8808","7e7f7c71819300292a94e399178020809132047ec9a2949e4228e5f9a7a56217"],"primitive":{"sourceMeshIndex":3382,"name":"DW | V79 authored shared upper bronze dome 958T","primitives":[{"index":0,"material":198,"mode":4}],"bank":"fallback"}}, owned=new WeakSet(), ids=['n18662','n18665'];
const check=(x,s)=>{if(!x)throw Error('Driveway upper corner stud finish: '+s);};
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const near=(a,b)=>Array.isArray(a)&&a.length===b.length&&a.every((x,i)=>Math.abs(x-b[i])<1e-7);
const hash=async x=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',x))].map(d=>d.toString(16).padStart(2,'0')).join('');
const colors=[0.4515545070171356,0.23780769109725952,0.04432166367769241];
export async function prepareDrivewayUpperCornerFittings({T,assembly,manifest,sceneSHA,bankPins,cameraOff,isCurrent}={}){
 check(T?.REVISION==='158'&&assembly?.stats?.wallId==='driveway'&&sceneSHA===pins.scene&&bankPins?.fallback?.sha256===pins.fallback&&
  cameraOff===true&&typeof isCurrent==='function'&&isCurrent()&&!owned.has(assembly),'not current exact Driveway compact review');
 const ns=assembly.nodes, root=ns.get('n18656'), w=manifest.walls.driveway, rows=new Map(w.objects.map(a=>[a.id,a]));
 check(w.root==='n18656'&&root.parent===assembly.anchor&&eq(manifest.assets.m3382,pins.primitive),'asset/root identity changed');
 for(const [id,row] of Object.entries(pins.rows))check(eq(rows.get(id),row),'manifest '+id);
 const get=id=>ns.get(id)?.children?.filter(a=>a.isMesh&&!a.isInstancedMesh);
 const a=get('n18724'), b=get('n18725'),bronze=a?.[0]?.material;
 check(a?.length===1&&b?.length===1&&bronze===b[0].material&&bronze?.name==='V15 | Shared Bronze - Driveway tubes'&&
  near(bronze.color.toArray(),colors)&&Math.abs(bronze.roughness-.550000011920929)<1e-7&&Math.abs(bronze.metalness-.6800000071525574)<1e-7&&
  bronze.side===T.DoubleSide&&!bronze.map&&!bronze.normalMap&&!bronze.transparent&&bronze.opacity===1&&bronze.depthWrite&&bronze.depthTest,
  'portable native Paint-color bronze donor not active');
 const picked=ids.map(id=>{
  const h=ns.get(id),r=pins.rows[id],gg=get(id);
  check(h?.parent===ns.get(r.parent)&&h.parent.parent===root&&gg?.length===1&&gg[0].visible,'receiver '+id);
  const z=gg[0],m=z.material;
  check(m?.name==='DW | V79 authored upper dome | Bronze procedural'&&m.side===T.DoubleSide&&!m.transparent&&m.opacity===1&&m.depthWrite&&m.depthTest&&
   !m.map&&!m.normalMap&&near(m.color.toArray(),[1,1,1])&&z.geometry.index.count===2874,'white stock receiver '+id);
  return {id,z,m,g:z.geometry};
 });
 check(picked[0].m===picked[1].m&&picked[0].g===picked[1].g,'two detached owners no longer share signed primitive');
 const q=picked[0].g;
 const v=await Promise.all(['position','normal','uv'].map(k=>hash(q.attributes[k].array)).concat(hash(Uint32Array.from(q.index.array))));
 check(eq(v,pins.geometry)&&isCurrent()&&!owned.has(assembly)&&a[0].material===bronze&&b[0].material===bronze,'geometry or live donor changed');
 let closed=false,on=false;owned.add(assembly);
 const report=()=>({on,targets:ids.slice(),asset:'m3382:p0',placedTriangles:1916,donor:'n18724 and n18725 shared bronze',baseLinear:colors.slice(),noNewMaterials:true,noNewTextures:true,addedDraws:0});
 return {report,set(x){check(!closed&&typeof x==='boolean','closed review');
  if(x){check(isCurrent()&&a[0].material===bronze&&b[0].material===bronze&&picked.every(y=>y.g===y.z.geometry&&y.z.material===(on?bronze:y.m)),'stale material owner');for(const p of picked)p.z.material=bronze;}
  else for(const p of picked)if(p.z.material===bronze)p.z.material=p.m;
  on=x;return report();
 },dispose(){if(closed)return;this.set(false);closed=true;owned.delete(assembly);}};
}
