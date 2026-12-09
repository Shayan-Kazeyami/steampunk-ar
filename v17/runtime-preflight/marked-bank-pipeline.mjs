/**
 * Marked-only bank routing. New module; copy next to asset-bank.mjs, assemble-wall.mjs,
 * animation-json.mjs in the review workspace. It does not change either live viewer.
 */
import {createAssetBank} from './asset-bank.mjs';
import {createGarageRightApprovedImagePool} from './gr-exact-image-pool.mjs';
import {buildWall} from './assemble-wall.mjs';
import {createAuthoredAnimationPlayer} from './animation-json.mjs';

const fail=m=>{throw Error('marked banks: '+m);};
const need=(b,m)=>{if(!b)fail(m);};
const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const digest=v=>typeof v==='string'&&/^[0-9a-f]{64}$/i.test(v);
const nonneg=v=>Number.isSafeInteger(v)&&v>=0;
const text=v=>typeof v==='string'&&v.length>0;
const name=v=>text(v)&&/^[a-z0-9][a-z0-9_-]*$/i.test(v)&&!['__proto__','constructor','prototype'].includes(v);
const entries=(v,m)=>{need(record(v),m);return Object.entries(v);};
const preparedState=new WeakMap();
const originalKinds=new Set(['optimized','approved-original']);

function validateAssets(manifest,registrations){
  const sourceBanks=new Map(),seenPins=new Set();
  for(const [key,cfg] of entries(registrations,'missing bank registry')){
    need(name(key)&&record(cfg)&&originalKinds.has(cfg.kind)&&text(cfg.url)&&digest(cfg.expectedSHA256),'invalid bank registration '+key);
    const bank={kind:cfg.kind,url:cfg.url,expectedSHA256:cfg.expectedSHA256.toLowerCase()};
    need(!seenPins.has(bank.expectedSHA256),'one pinned vault registered under multiple bank keys '+key);
    seenPins.add(bank.expectedSHA256);
    if(cfg.fetchImpl!==undefined){
      need(typeof cfg.fetchImpl==='function','invalid fetch override for '+key);
      bank.fetchImpl=cfg.fetchImpl;
    }
    sourceBanks.set(key,Object.freeze(bank));
  }
  const assets=new Map(), indices=new Set();
  for(const [id,a] of entries(manifest.assets,'missing asset table')){
    need(name(id)&&record(a)&&name(a.bank)&&nonneg(a.sourceMeshIndex)&&Array.isArray(a.primitives)&&a.primitives.length>0,'invalid asset descriptor '+id);
    need(sourceBanks.has(a.bank),'missing bank registration '+a.bank+' (asset '+id+')');
    const identity=a.bank+'/'+a.sourceMeshIndex;
    need(!indices.has(identity),'duplicate source mesh descriptor '+identity);
    indices.add(identity);
    for(const [idx,p] of a.primitives.entries()){
      need(record(p)&&p.index===idx&&p.mode===4&&(p.material===null||nonneg(p.material)),'invalid primitive descriptor '+id+'/'+idx);
    }
    assets.set(id,a);
  }
  return {assets,sourceBanks};
}

function normalizeApproval(authority,manifest){
  need(record(authority)&&digest(authority.sourceManifestSHA256)&&authority.sourceManifestSHA256===manifest.sourceManifestSHA256,
    'approval/source identity mismatch');
  const approved=new Map(entries(authority.byPlacement,'missing owner-approved placement list'));
  const count=authority.expectedOriginalAttachmentCount;
  need(nonneg(count)&&approved.size===count,
    'approval list cardinality mismatch (expected '+count+', got '+approved.size+')');
  for(const [id,r] of approved){
    need(text(id)&&record(r)&&text(r.wall)&&name(r.assetId)&&name(r.bank)&&nonneg(r.sourceMeshIndex),
      'invalid approval entry '+id);
    need(r.triangles===undefined||nonneg(r.triangles),'invalid approved triangle count '+id);
  }
  return {approved,count};
}

/**
 * Verify all walls and build a private snapshot. "authority" must come from the
 * project owner's separately checked receipt, not be inferred from the manifest.
 * Each asset.bank is explicit; the module never guesses from an asset prefix.
 */
export function prepareMarkedScene({manifest,registrations,authority}={}){
  need(record(manifest)&&manifest.schemaVersion===1,'unsupported scene schema');
  const scene=structuredClone(manifest);
  const checked=normalizeApproval(structuredClone(authority),scene);
  const {assets,sourceBanks}=validateAssets(scene,registrations);
  const originalByWall=new Map(), usedOriginal=new Set(), graphIDs=new Set(), walls=new Map();
  const approvedMeshContract=new Map(), usedOriginalAssets=new Set();
  for(const [w,def] of entries(scene.walls,'missing walls')){
    need(record(def)&&def.id===w&&Array.isArray(def.objects),'invalid wall '+w);
    const usedByBank=new Map();let physical=0,original=0;
    const ids=new Set();
    for(const row of def.objects){
      need(record(row)&&text(row.id)&&!graphIDs.has(row.id),'duplicate/invalid scene node '+row?.id);
      graphIDs.add(row.id);
      if(row.mesh===undefined){
        need(!row.instances&&!row.skin&&!row.weights,'orphan draw metadata '+row.id);
        continue;
      }
      const a=assets.get(row.mesh);
      need(a,'unknown scene asset '+row.mesh+' at '+row.id);
      const reg=sourceBanks.get(a.bank);
      if(!usedByBank.has(a.bank))usedByBank.set(a.bank,new Set());
      usedByBank.get(a.bank).add(row.mesh);
      if(row.instances!==undefined){
        need(Array.isArray(row.instances)&&row.instances.length>0,'empty/invalid instance batch '+row.id);
        for(const seat of row.instances){
          need(record(seat)&&text(seat.id)&&!graphIDs.has(seat.id),'duplicate/invalid seat '+seat?.id);
          graphIDs.add(seat.id);
        }
      }
      physical+=row.instances?.length??1;
      if(reg.kind!=='approved-original')continue;
      const pin=checked.approved.get(row.id);
      need(pin&&pin.wall===w&&pin.assetId===row.mesh&&pin.bank===a.bank&&pin.sourceMeshIndex===a.sourceMeshIndex,
        'unapproved original '+w+'/'+row.id+' ('+row.mesh+' at index '+a.sourceMeshIndex+')');
      need(row.instances===undefined&&row.skin===undefined&&row.weights===undefined&&row.camera===undefined&&row.light===undefined,
        'original approval requires one ordinary rigid placement '+row.id);
      usedOriginal.add(row.id);usedOriginalAssets.add(row.mesh);original++;
      const old=approvedMeshContract.get(row.mesh);
      need(!old||old.triangles===pin.triangles,'inconsistent owner triangle count '+row.mesh);
      approvedMeshContract.set(row.mesh,pin);
      ids.add(row.id);
    }
    originalByWall.set(w,original);
    walls.set(w,{usedByBank,physical,original,ids});
  }
  need(walls.size>0,'no walls found');
  const missing=[...checked.approved.keys()].filter(id=>!usedOriginal.has(id));
  need(usedOriginal.size===checked.count&&missing.length===0,
    'original placement cardinality mismatch (expected '+checked.count+', got '+usedOriginal.size+
    (missing.length?', missing '+missing.slice(0,4).join(', '):'')+')');
  for(const [id,a] of assets){
    need(sourceBanks.get(a.bank).kind!=='approved-original'||usedOriginalAssets.has(id),'unreferenced original asset '+id);
  }
  const handle=Object.freeze({sourceManifestSHA256:scene.sourceManifestSHA256,
    originalAttachmentCount:usedOriginal.size,originalAttachmentCountByWall:Object.freeze(Object.fromEntries(originalByWall)),
    wallIds:Object.freeze([...walls.keys()])});
  preparedState.set(handle,{scene,walls,assets,sourceBanks,approvedMeshContract});
  return handle;
}

function countTriangles(bank,assetId,asset){
  let n=0;
  for(const p of asset.primitives){
    const {geometry}=bank.resolvePrimitive(assetId,p.index,p.material);
    const count=geometry?.index?.count??geometry?.getAttribute?.('position')?.count;
    need(nonneg(count)&&count>0&&count%3===0,'invalid decoded triangles for '+assetId);
    n+=count/3;
  }
  return n;
}

/**
 * Assemble one reviewed wall. Effects stay disabled unless an explicit factory is
 * passed from the caller's separately verified controller. No fallback is allowed
 * for a missing or damaged bank; partial banks are disposed before rejection.
 */
export async function createMarkedWall({prepared,T,loader,animation,wallId,baseURL=globalThis.location?.href,createEffects}={}){
  const p=preparedState.get(prepared);
  need(p,'use a verified prepared scene');
  const w=p.walls.get(wallId);
  need(w,'unknown wall '+wallId);
  need(record(animation)&&Array.isArray(animation.clips)&&animation.sourceManifestSHA256===p.scene.sourceManifestSHA256,
    'animation/source identity mismatch');
  need(T&&loader,'configured Three.js and GLTFLoader required');
  need(createEffects===undefined||typeof createEffects==='function','invalid effects factory');
  const loaded=new Map(),ownership=new Map();let a,motion,fx,closed=false;
  const imagePool=createGarageRightApprovedImagePool(T,wallId,p.sourceBanks);
  const release=()=>{
    if(closed)return;
    closed=true;
    const steps=[()=>fx?.dispose?.(),()=>motion?.reset(),()=>a?.anchor?.removeFromParent(),...Array.from(loaded.values(),b=>()=>b.dispose())];
    let first;
    for(const cb of steps)try{cb();}catch(e){first??=e;}
    imagePool?.dispose();loaded.clear();ownership.clear();
    if(first)throw first;
  };
  try{
    for(const [key,ids] of w.usedByBank){
      const cfg=p.sourceBanks.get(key);
      const selected=Object.fromEntries(Array.from(ids,id=>[id,p.assets.get(id)]));
      const bank=await createAssetBank({T,loader,baseURL,url:cfg.url,expectedSHA256:cfg.expectedSHA256,imagePool,
        ...(cfg.fetchImpl?{fetchImpl:cfg.fetchImpl}:{}),manifest:{assets:selected}});
      loaded.set(key,bank);
      for(const id of ids){
        ownership.set(id,key);
        const approved=p.approvedMeshContract.get(id);
        if(approved?.triangles!==undefined){
          need(countTriangles(bank,id,selected[id])===approved.triangles,'owner triangle count mismatch '+id);
        }
      }
    }
    function resolvePrimitive(id,ix,mat){
      need(!closed,'wall disposed');
      const key=ownership.get(id);
      need(key&&loaded.has(key),'unloaded asset '+id+' for '+wallId);
      return loaded.get(key).resolvePrimitive(id,ix,mat);
    }
    function adaptSpecial(args){
      need(!closed,'wall disposed');
      const key=ownership.get(args.row.mesh);
      need(key&&loaded.has(key),'unloaded special asset '+args.row.id);
      return loaded.get(key).adaptSpecial(args);
    }
    a=buildWall(T,p.scene,wallId,resolvePrimitive,adaptSpecial);
    for(const bank of loaded.values())bank.finalizeWall(a);
    motion=createAuthoredAnimationPlayer(a,animation,wallId);
    fx=createEffects?.({T,wallId,assembly:a});
    if(fx!=null)need(record(fx)&&typeof fx.then!=='function'&&(typeof fx.dispose==='function'||typeof fx.reset==='function'),'effect factory must return a synchronous lifecycle controller');
    const stats=Object.freeze({wallId,banks:Object.freeze([...loaded.keys()]),renderAttachments:w.physical,
      approvedOriginalAttachments:w.original,instanceSeats:a.seats.size});
    function reset(){
      need(!closed,'wall disposed');
      motion.reset();fx?.reset?.();a.anchor.updateMatrixWorld(true);
    }
    return Object.freeze({...a,motion,fx,stats,resolvePrimitive,reset,dispose:release});
  }catch(err){
    try{release();}catch{/* The original failure remains the useful cause. */}
    throw err;
  }
}
