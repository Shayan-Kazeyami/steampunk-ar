/** Two owner-requested Driveway tee body P1s only. Uses the existing active 42-tube solid bronze. No texture or geometry allocations. */
const P = {
 scene:'0c52112d16cee56e50e499d2bd65fa1ca12b19eb3e3c90ea51b9f0ef332ecaf1',
 bank:'798fbba4afbdee43e54fecb4800521b744c5b402adfe9eaa62bc058a66408a89',
 materials:[206,204], counts:[4320,8112],
 accessors:[
  {position:'a914d4ebc55a9da4ccaaf9762b1fe17df746709bcbee8927afca007908505ae0',normal:'b7a7a8fc0aed95b6912203709a196319f2a8082e99cec40cc3f5b946aee23037',uv:'c7988b40aad4a7a5cb59ed11513a9d87a67fbcd0234c21aba55a20d3f2e0c5c6',index:'20c316ee3c8e581c27c051cc90b08d3358251c9cbcb77afc64fd30dd11e5ab31'},
  {position:'6026603b8fb46f07933ebd21bce30492a637594f73f21ae6d2201d47d7dd8dc7',normal:'a43488e3c54e7e8111ed2dca4ba0a03523c23937c1af34e2b81509576d97be55',uv:'bc127ec8383f52b75ea0e6af290ce62ef53e4c4353d004b0ba0c4874dd570ef2',index:'bdbcddd0c8e1720f7ec6030189f1d14e2e074cb9fc173183a5ecfdc89499aad8'}
 ],
 seats:[
  {id:'n18714',mesh:'m3412',suffix:'007',t:[-0.32544490694999695,0.031617943197488785,0.025485415011644363],q:[1,0,0,1.9470718370939721e-7]},
  {id:'n18715',mesh:'m3413',suffix:'008',t:[0.4513774514198303,0.007900955155491829,0.025485463440418243],q:[0,-1,0,4.371131723246435e-8]}
 ],
 scale:[0.11630600690841675,0.11630596965551376,0.11630596965551376],
 tube:[0.4515545070171356,0.23780769109725952,0.04432166367769241,0.6800000071525574,0.550000011920929,1.4500000476837158],
 maps:['map','normalMap','metalnessMap','roughnessMap','bumpMap','emissiveMap','envMap','aoMap','alphaMap','lightMap','clearcoatMap','transmissionMap']
};
const holds=new WeakSet();
const check=(is,s)=>{if(!is)throw new Error('Driveway two exact white Tee P1 bodies: '+s);};
const same=(a,b)=>Array.isArray(a)&&a.length===b.length&&a.every((x,i)=>Math.abs(x-b[i])<1e-9);
const sha=async(bb)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bb)),b=>b.toString(16).padStart(2,'0')).join('');
const documentedTube=id=>'n'+(id+18724);
export async function prepareDrivewayTwoTeeBronze({T,assembly,manifest,sceneSHA,bankPins,cameraOff,isCurrent}){
 const root=assembly?.nodes?.get('n18656');
 check(T?.REVISION==='158'&&root&&assembly.stats?.wallId==='driveway'&&cameraOff===true&&sceneSHA===P.scene&&
   bankPins?.fallback?.sha256===P.bank&&typeof isCurrent==='function'&&isCurrent()&&!holds.has(root),'wrong scene, bank, active viewer or duplicate');
 const tubeNodes=Array.from({length:42},(_,i)=>assembly.nodes.get(documentedTube(i)));
 const tubeMat=tubeNodes[0]?.children[0]?.material;
 check(tubeNodes.every(o=>o?.parent===root&&o.children.length===1&&o.children[0].isMesh&&o.children[0].material===tubeMat)
  &&tubeMat?.name==='V15 | Shared Bronze - Driveway tubes'&&tubeMat.isMeshPhysicalMaterial&&tubeMat.side===T.DoubleSide&&
  !tubeMat.transparent&&tubeMat.opacity===1&&tubeMat.transmission===0&&tubeMat.clearcoat===0&&P.maps.every(k=>!tubeMat[k])&&
  same([...tubeMat.color.toArray(),tubeMat.metalness,tubeMat.roughness,tubeMat.ior],P.tube),'actual tube bronze not currently available');
 const manifestRows=manifest.walls.driveway.objects;
 const seats=P.seats.map(x=>{
  const r=manifestRows.find(v=>v.id===x.id), a=manifest.assets[x.mesh], host=assembly.nodes.get(x.id);
  check(r?.name==='DW V80 | modular_industrial_pipes_01_pipe06.'+x.suffix&&r.parent==='n18656'&&r.mesh===x.mesh&&
   same(r.pose.translation,x.t)&&same(r.pose.rotation,x.q)&&same(r.pose.scale,P.scale)&&
   a?.bank==='fallback'&&a.name==='Mesh.004'&&a.sourceMeshIndex===+x.mesh.slice(1)&&a.primitives.length===2&&
   a.primitives.every((v,i)=>v.mode===4&&v.material===P.materials[i]&&v.index===i)&&
   host?.parent===root&&host.children.length===2&&same(host.position.toArray(),x.t)&&same(host.scale.toArray(),P.scale)&&
   same(host.quaternion.toArray(),new T.Quaternion().fromArray(x.q).normalize().toArray()),'wrong source or geometry host '+x.id);
  const [collar,body]=host.children;
  const stock=body.material,p0=collar.material;
  check(p0?.name==='modular_industrial_pipes_01_group02.002'&&p0.map?.name==='d3e00a5b22502236bd9edc58f4f9990497534f50bdbad67a927d3f5ba4644fc2'&&
   stock?.isMeshPhysicalMaterial&&stock.name==='Bronze procedural.021'&&stock.side===T.DoubleSide&&stock.depthWrite&&
   same(stock.color.toArray(),[1,1,1])&&stock.metalness===1&&stock.roughness===1&&stock.opacity===1&&!stock.transparent&&P.maps.every(k=>!stock[k]),'original tee finishes drifted');
  const geo=host.children.map((o,i)=>{
   const g=o.geometry;
   check(o.isMesh&&!o.isInstancedMesh&&!o.isSkinnedMesh&&o.visible&&g.index?.count===P.counts[i]&&g.groups.length===0&&
    g.drawRange.start===0&&g.drawRange.count===Infinity&&Object.keys(g.attributes).sort().join('|')==='normal|position|uv','changed indexed tee draw '+x.id+':'+i);
   return g;
  });
  return {id:x.id,host,collar,body,p0,stock,geo,pose:host.matrix.clone(),childPose:host.children.map(v=>v.matrix.clone())};
 });
 for(const s of seats)for(const [i,g] of s.geo.entries()){
  const a={...g.attributes,index:g.index};for(const [k,v] of Object.entries(a))
   check(await sha(v.array)===P.accessors[i][k],'signed geometry/UV mismatch: '+s.id+' p'+i+' '+k);
 }
 let active=false,closed=false;
 const linked=()=>tubeNodes.every(o=>o.children[0]?.material===tubeMat);
 const valid=()=>isCurrent()&&linked()&&seats.every(s=>s.host.matrix.equals(s.pose)&&s.host.parent===root&&s.host.children[0]===s.collar&&s.host.children[1]===s.body&&s.collar.material===s.p0&&s.body.material===(active?tubeMat:s.stock)&&s.host.children.every((o,i)=>o.geometry===s.geo[i]&&o.matrix.equals(s.childPose[i])));
 check(valid()&&!holds.has(root),'receivers changed during decode verification');
 holds.add(root);
 const restore=()=>{if(!active)return;for(const s of seats)if(s.body.material===tubeMat)s.body.material=s.stock;active=false;};
 return {
  set(value){check(!closed&&typeof value==='boolean','closed or invalid');if(value){check(valid(),'tee, tube material or view changed');if(!active){for(const s of seats)s.body.material=tubeMat;active=true;}}
   else restore();return this.status();},
  status(){return {active,receivers:seats.map(x=>x.id+':p1'),role:'white 2704T body only',existingMaterial:tubeMat.name,exactSameTubeMaterial:true,
    retainedP0CollarTriangleCountEach:1440,textureBytesAdded:0,materialCountAdded:0,drawDelta:0,triangleDelta:0,nativeMatch:'authored Shared Bronze color/BRDF; no claim of recovered .021 procedural wear'};},
  dispose(){if(closed)return;restore();closed=true;holds.delete(root);}
 };
}


