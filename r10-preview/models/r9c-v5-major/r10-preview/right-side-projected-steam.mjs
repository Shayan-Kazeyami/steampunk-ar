import {R10_PIN} from '../r10-ar/r10-asset-pin.mjs?v=r12-assets';
import {steam} from '../r5/side-fx/r5-side-steam.mjs';

const CONTACT_Z = .05491685516027;
const X = -.2835105658076157;
const Y = -.15204677671142966;
const VIEW = 680;
const CAP_SHA = '369ec94860c332b712658db2af82392390e7d5438ba811ae78845c9d6a2712df';
const FRAME = {
 origin:[X,Y,CONTACT_Z+.0025],scale:1,
 basis:[[.8084412266474038,-.44612582269782214,-.3839199569949871],
  [.5306862600407338,.8346072376475199,.14765788929263118],
  [.2545483774468417,-.32311377127657026,.9114837433276649]],
};
const leased = new WeakSet();
const near = (a,b) => a.length===b.length && a.every((v,i) => Math.abs(v-b[i])<2e-7);

// Private camera-off projection above the V5 opaque cap, with the older signed visual cue.
export async function mountRightSideProjectedSteam({T,gltf,root,assetSHA256,readBufferView,signal,isCurrent}) {
 const live = () => isCurrent?.() && !signal?.aborted;
 if (!live() || T?.REVISION!=='158' || assetSHA256!==R10_PIN.sha256 ||
     root?.userData?.wall!=='right-side' || root.userData.sourceId!=='n16905' ||
     gltf?.scene.children[0]!==root || leased.has(root)) return null;
 if (!gltf.parser || typeof readBufferView!=='function') throw Error('Right Side projected cap reader missing');
 leased.add(root);
 let mounted=false;
 try {
  const parser = gltf.parser;
  const cap = await parser.getDependency('node',7938);
  const node = parser.json.nodes[7938];
  const primitive = parser.json.meshes[574]?.primitives?.[0];
  if (cap.parent!==root || !cap.isMesh || cap.isInstancedMesh || cap.userData.sourceId!=='n11274' ||
      node.mesh!==574 || primitive?.material!==5 || cap.material.transparent ||
      cap.geometry.attributes.position.count!==7834 || cap.geometry.index?.count!==21114 ||
      primitive.extensions?.KHR_draco_mesh_compression?.bufferView!==VIEW ||
      !near(cap.position.toArray(),[-.28351056575775146,-.15204676985740662,.005483204033225775]) ||
      !near(cap.scale.toArray(),[.07449223101139069,.0744922012090683,.0744922012090683]) ||
      !near(cap.quaternion.toArray(),[0,0,0,1])) throw Error('Right Side projected cap changed');
  cap.updateMatrix();
  const indices = [434,422,492];
  const vertices = indices.map((index,i) => {
   if (cap.geometry.index.getX(3*650+i)!==index) throw Error('Right Side directed cap triangle changed');
   return new T.Vector3().fromBufferAttribute(cap.geometry.attributes.position,index).applyMatrix4(cap.matrix);
  });
  const [a,b,c] = vertices;
  const normal = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
  const hit = new T.Vector3();
  const ray = new T.Ray(new T.Vector3(...FRAME.origin),new T.Vector3(0,0,-1));
  if (!ray.intersectTriangle(a,b,c,true,hit) || Math.abs(hit.z-CONTACT_Z)>2e-7 ||
      normal.dot(new T.Vector3(-.101911919,-.338446596,.935450620))<.99999) {
   throw Error('Right Side projected cap contact changed');
  }
  const bytes=await readBufferView(VIEW);
  const digest=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))]
   .map(byte=>byte.toString(16).padStart(2,'0')).join('');
  if (digest!==CAP_SHA) throw Error('Right Side projected cap checksum changed');
  if (!live()) return null;
  const plume=steam(T,root,[null,FRAME]);
  mounted=true;
  let closed=false,armed=true;
  return Object.freeze({
   step(t){
    if(closed)return;
    if(armed&&t>0){plume.update(0,true);plume.turn('left',0);armed=false;}
    plume.update(t,true);
   },
   reset(){if(!closed){plume.reset();armed=true;}},
   report:()=>({perValve:[0,plume.count()],receiver:'n11274'}),
   dispose(){
    if(closed)return;
    closed=true;plume.dispose();leased.delete(root);
   },
  });
 } finally {
  if(!mounted) leased.delete(root);
 }
}
