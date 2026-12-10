import {r12Asset} from '../r10-asset-pin.mjs?v=r12-assets';
import {R10_PIN} from '../r10-asset-pin.mjs?v=r12-assets';

const BAKE = Object.freeze({
 url:r12Asset('left-side-contact-ao.png').href,
 bytes:43750, width:640, height:252,
 sha:'f3e3621119d5874e5846a1cb29b58c1610c038f041fd3ba311fa7fb57e040d4c',
});
const NODE = 6909;
const TEXTURE_UV = [1,0,0,0,1,1,0,1];
const active = new WeakSet();

async function readBake(signal) {
 const response = await fetch(BAKE.url,{signal,credentials:'same-origin',redirect:'error'});
 if (!response.ok) throw Error('Left Side AO bake unavailable');
 const bytes = await response.arrayBuffer();
 if (bytes.byteLength !== BAKE.bytes) throw Error('Left Side AO bake size changed');
 const digest = [...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))]
  .map(byte => byte.toString(16).padStart(2,'0')).join('');
 if (digest !== BAKE.sha) throw Error('Left Side AO bake checksum changed');
 const bitmap = await createImageBitmap(new Blob([bytes],{type:'image/png'}),{
  colorSpaceConversion:'none',premultiplyAlpha:'none',imageOrientation:'none',
 });
 if (bitmap.width !== BAKE.width || bitmap.height !== BAKE.height) {
  bitmap.close();
  throw Error('Left Side AO bake dimensions changed');
 }
 return bitmap;
}

export async function mountLeftSideContactAO({
 T,gltf,root,scope,assetSHA256,isCurrent,signal,strength=.82,enabled=true,
}) {
 const live = () => isCurrent?.() && !signal?.aborted;
 if (T?.REVISION !== '158' || assetSHA256 !== R10_PIN.sha256 || !live() ||
     root?.userData?.wall !== 'left-side' || root.userData.sourceId !== 'n11194' ||
     gltf?.scene.children[0] !== root || active.has(root) ||
     !['detached-review','camera-compositor'].includes(scope)) return null;
 if (!(strength >= 0 && strength <= 1)) throw Error('Left Side AO strength outside [0, 1]');
 active.add(root);
 let bitmap,texture,material;
 let mounted = false;
 try {
  const parser = gltf.parser;
  const node = parser.json.nodes[NODE];
  const prims = parser.json.meshes[394]?.primitives;
  const mesh = await parser.getDependency('node',NODE);
  const uv = mesh.geometry?.getAttribute('uv1');
  const stock = mesh.material;
  if (node?.extras?.sourceId !== 'n11193' || node.mesh !== 394 ||
      mesh.parent !== root || !mesh.isMesh || mesh.isInstancedMesh || prims?.length !== 1 ||
      prims[0].material !== 48 || mesh.geometry.index?.count !== 6 ||
      uv?.itemSize !== 2 || uv.count !== 4 || uv.array.some((v,i) => v !== TEXTURE_UV[i]) ||
      !stock?.isMeshPhysicalMaterial || stock.name !== 'Brick02 | Left Side 1.12x repeat' ||
      stock.aoMap || !stock.map || stock.map.repeat.x !== 1.12 || stock.map.repeat.y !== 1.12 ||
      stock.sheen !== .06) throw Error('Exact V5 Left Side brick/AO receiver changed');
  bitmap = await readBake(signal);
  if (!live() || mesh.material !== stock) return null;
  texture = new T.Texture(bitmap);
  texture.name = 'Left Side brick contact AO';
  texture.channel = 1;
  texture.flipY = false;
  texture.colorSpace = T.NoColorSpace;
  texture.wrapS = texture.wrapT = T.ClampToEdgeWrapping;
  texture.needsUpdate = true;
  material = stock.clone();
  material.aoMap = texture;
  material.aoMapIntensity = strength;
  material.needsUpdate = true;
  let disposed = false;
  function setEnabled(value) {
   if (!disposed && live() && (mesh.material === stock || mesh.material === material)) {
    mesh.material = value ? material : stock;
   }
  }
  const lease = Object.freeze({
   setEnabled,
   report:() => ({sourceId:'n11193',sha256:BAKE.sha,width:BAKE.width,height:BAKE.height,
    channel:1,strength,enabled:mesh.material===material}),
   dispose() {
    if (disposed) return;
    disposed = true;
    if (mesh.material === material) mesh.material = stock;
    material.dispose();
    texture.dispose();
    bitmap.close();
    active.delete(root);
   },
  });
  setEnabled(enabled);
  mounted = true;
  return lease;
 } finally {
  if (!mounted) {
   material?.dispose();
   texture?.dispose();
   bitmap?.close();
   active.delete(root);
  }
 }
}
