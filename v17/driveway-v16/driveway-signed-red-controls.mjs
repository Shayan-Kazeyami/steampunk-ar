// Four explicitly marked, signed V79 Red plastic paint receivers; no global material-slot mutation.
const pins={scene:'0c52112d16cee56e50e499d2bd65fa1ca12b19eb3e3c90ea51b9f0ef332ecaf1',
 fallback:'798fbba4afbdee43e54fecb4800521b744c5b402adfe9eaa62bc058a66408a89',
 keeper:'85210d1f1642d2d84c0893e392311102cdec08de9853b4ca43b7ee1f5867771b'};
const specs=[
 ['n18702/keeper-mesh/moving','n18700','v07-g018-moving',0,3,4466,1,4,1530,'Bronze procedural.005'],
 ['n18710/keeper-mesh/moving','n18708','v07-g018-moving',0,3,4466,1,4,1530,'Bronze procedural.005'],
 ['n18712','n18656','m3410',1,203,310,0,205,3098,'modular_pipes_plastic_01.002'],
 ['n18713','n18656','m3411',1,203,310,0,205,3098,'modular_pipes_plastic_01.002']
];
const role=[0.0850677341222763,0.0058672865852713585,0.0049468036741018295];
const active=new WeakSet();
const need=(v,s)=>{if(!v)throw Error('Driveway signed red controls: '+s);};
export function mountDrivewaySignedRedControls({T,assembly,manifest,map,cameraOff,still=()=>true}){
 const root=assembly.nodes.get('n18656'),bank=map.byWall.driveway;
 need(T.REVISION==='158'&&assembly.stats.wallId==='driveway'&&root&&root.parent===assembly.anchor&&!active.has(assembly)&&
  cameraOff===true&&map.variant==='compact'&&map.sceneSHA256===pins.scene&&bank.fallback.sha256===pins.fallback&&bank.v07_sources.sha256===pins.keeper&&still(),
  'wrong review or already owned');
 const rows=new Map(manifest.walls.driveway.objects.map(r=>[r.id,r]));
 const draw=(host,mesh,primitive,material,count)=>{
  const p=manifest.assets[mesh]?.primitives.find(x=>x.index===primitive);
  need(p?.material===material&&p.mode===4,'changed signed primitive '+mesh);
  const b=assembly.resolvePrimitive(mesh,primitive,material),matches=host.children.filter(o=>o.isMesh&&!o.isInstancedMesh&&
   o.geometry===b.geometry&&o.material===b.material&&o.geometry.index?.count===3*count);
  need(matches.length===1,'expected unique draw '+mesh+':'+primitive);return matches[0];
 };
 const targets=specs.map(([id,parent,mesh,slot,key,count,pSlot,pKey,pCount,pName])=>{
  const host=assembly.nodes.get(id),row=rows.get(id);
  need(row?.mesh===mesh&&row?.parent===parent&&host?.parent===assembly.nodes.get(parent),'owner drift '+id);
  const chosen=draw(host,mesh,slot,key,count),safe=draw(host,mesh,pSlot,pKey,pCount),orig=chosen.material;
  need(orig?.name==='Red plastic'&&orig.color.toArray().every(x=>x===1)&&!orig.map&&!orig.normalMap&&orig.metalness===1&&
   orig.roughness===1&&orig.depthWrite&&orig.colorWrite&&!orig.transparent&&safe.material.name===pName&&
   (pSlot!==0||!!safe.material.map),'source paint or protected silver/bronze finish changed '+id);
  return {id,slot,host,chosen,orig,g:chosen.geometry,safe,safeOrig:safe.material,safeG:safe.geometry};
 });
 const red=new T.MeshPhysicalMaterial({name:'V79 | Shared authored red paint', color:new T.Color().setRGB(...role,T.LinearSRGBColorSpace),
  metalness:0,roughness:1,ior:1.4500000476837158,side:T.DoubleSide,clearcoat:0,transparent:false,opacity:1,depthWrite:true});
 const valid=()=>still()&&targets.every(r=>r.chosen.parent===r.host&&r.chosen.geometry===r.g&&r.chosen.material===r.orig&&
  r.safe.parent===r.host&&r.safe.geometry===r.safeG&&r.safe.material===r.safeOrig);
 if(!valid()){red.dispose();throw Error('Driveway signed red controls changed before install');}
 for(const r of targets)r.chosen.material=red;
 active.add(assembly);
 let dead=false;
 return {proof:{ids:targets.map(r=>r.id+':p'+r.slot),addedDraws:0,addedTextures:0,addedMaterials:1,
  samePaintOnAllFour:true,shader:'flat authored paint input; not the native procedural weathering',authoredBaseLinear:role.slice()},
  dispose(){if(dead)return;dead=true;for(const r of targets)if(r.chosen.material===red)r.chosen.material=r.orig;active.delete(assembly);red.dispose();}
 };
}
