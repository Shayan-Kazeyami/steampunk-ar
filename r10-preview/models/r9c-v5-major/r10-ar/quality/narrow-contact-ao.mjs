import {r12Asset} from '../r10-asset-pin.mjs?v=r12-assets';
const ROOT_ID = 'n4190';
const RECEIVER_ID = 'n4190/signed-v80-12t-inner-liner';
const MATERIAL_NAME = 'Driveway | V80 Dark Metal Marked center';
const WIDTH = 256;
const HEIGHT = 1024;
const ROW_BYTES = WIDTH * 2 + 1;
const DIGEST = /^[a-f0-9]{64}$/;

export const NARROW_AO_DEFAULT_STRENGTH = 0.35;
export const NARROW_AO_ASSET = Object.freeze({
  url: r12Asset('narrow-contact-ao-gray16.deflate').href,
  bytes: 214065,
  sha256: 'f6665eb0299ae33b132f3d5568278b8c1370ec2fbbe020802693f00be171f97c',
  pixelSHA256: 'dfd891b0be8f0cb03a4482c0b57f07bddb4c060f2a2d4b7ea1a4903e9b14f99e',
});

const GEOMETRY = Object.freeze({
  position: 'f2b478682da4af318984bc2d40c42f34040cc0affcef967e42f509d5e6c2afe7',
  normal: 'dddbdd07d59c0bc4501b8136dc216e791d7274bb6786fb47f8927150dfc95aca',
  uv: 'c47922d0a94e22191cbe62dd36b8ed5e6aa8693e383089a19957bb3fbd3c8dcd',
  uv1: 'c47922d0a94e22191cbe62dd36b8ed5e6aa8693e383089a19957bb3fbd3c8dcd',
  index: '08c1ee2065b2ef462c4b69326262782f00d7043e5c997fcd599e042a9bbe5805',
});
const UV_SCALE = [1.0002609128805855, -0.20979004572381196];
const UV_OFFSET = [0.5000995657264959, 0.49999349768029744];
const ROOT_POSITION = [1.399999976158142, 1.149999976158142, 0];
const ROOT_SCALE = [0.20000000298023224, 0.20000000298023224, 0.20000000298023224];
const IDENTITY_ROTATION = [0, 0, 0, 1];
const leases = new WeakSet();

function need(ok, message) {
  if (!ok) throw new Error('Narrow AO held: ' + message);
}

function matches(actual, expected) {
  return actual.length === expected.length &&
    actual.every((value, index) => Math.abs(value - expected[index]) <= 1e-12);
}

function checkStrength(value) {
  need(Number.isFinite(value) && value >= 0 && value <= 1, 'AO strength outside [0, 1]');
}

async function sha256(bytes) {
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(hash), v => v.toString(16).padStart(2, '0')).join('');
}

async function verifyReceiver(T, gltf, root) {
  need(T?.REVISION === '158' && gltf?.scene?.children?.length === 1 &&
    gltf.scene.children[0] === root && root?.userData?.wall === 'narrow' &&
    root.userData.sourceId === ROOT_ID, 'invalid renderer or wall root');
  need(root.matrixAutoUpdate && matches(root.position.toArray(), ROOT_POSITION) &&
    matches(root.scale.toArray(), ROOT_SCALE) && matches(root.quaternion.toArray(), IDENTITY_ROTATION),
    'Narrow root is outside its source frame');

  const receivers = [];
  root.traverse(object => {
    if (object.userData?.sourceId === RECEIVER_ID) receivers.push(object);
  });
  const mesh = receivers[0];
  need(receivers.length === 1 && mesh.parent === root && mesh.isMesh && !mesh.isInstancedMesh &&
    !mesh.isSkinnedMesh && mesh.matrixAutoUpdate && matches(mesh.position.toArray(), [0, 0, 0]) &&
    matches(mesh.quaternion.toArray(), IDENTITY_ROTATION) && matches(mesh.scale.toArray(), [1, 1, 1]),
    'liner is missing, shared, or moved');
  const { geometry, material } = mesh;
  need(material?.isMeshStandardMaterial && material.side === T.DoubleSide &&
    material.name === MATERIAL_NAME && material.transparent === false &&
    material.depthWrite === true && material.colorWrite === true &&
    material.map && material.normalMap && material.aoMap == null,
    'liner material differs from the source');
  need(geometry?.index?.count === 36 && geometry.groups.length === 0 &&
    geometry.drawRange.start === 0 && geometry.drawRange.count >= 36 &&
    Object.keys(geometry.morphAttributes).length === 0, 'liner topology differs');

  const buffers = [];
  for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2], ['uv1', 2]]) {
    const attribute = geometry.getAttribute(name);
    need(attribute?.count === 8 && attribute.itemSize === size && !attribute.normalized &&
      attribute.array instanceof Float32Array, 'unexpected liner ' + name + ' attribute');
    const bytes = new ArrayBuffer(attribute.array.length * 4);
    const view = new DataView(bytes);
    attribute.array.forEach((value, index) => view.setFloat32(index * 4, value, true));
    buffers.push([name, bytes]);
  }
  const index = new ArrayBuffer(36 * 2);
  const indexView = new DataView(index);
  for (let i = 0; i < 36; i++) {
    const value = geometry.index.getX(i);
    need(Number.isInteger(value) && value >= 0 && value < 8, 'invalid liner index');
    indexView.setUint16(i * 2, value, true);
  }
  buffers.push(['index', index]);
  await Promise.all(buffers.map(async ([name, bytes]) =>
    need(await sha256(bytes) === GEOMETRY[name], 'liner ' + name + ' checksum changed')));
  return { mesh, geometry, material };
}

async function fetchBake(signal) {
  const response = await fetch(NARROW_AO_ASSET.url, {
    signal, credentials: 'same-origin', redirect: 'error',
  });
  need(response.ok, 'bake unavailable');
  return response.arrayBuffer();
}

async function readBake(bytes) {
  need(bytes?.byteLength === NARROW_AO_ASSET.bytes &&
    await sha256(bytes) === NARROW_AO_ASSET.sha256, 'bake checksum changed');
  const inflated = await new Response(
    new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate')),
  ).arrayBuffer();
  need(inflated.byteLength === ROW_BYTES * HEIGHT, 'invalid baked row layout');
  const data = new Uint8Array(inflated);
  const packed = new Uint8Array(WIDTH * HEIGHT * 2);
  for (let y = 0; y < HEIGHT; y++) {
    const start = y * ROW_BYTES;
    need(data[start] === 0, 'unsupported bake row filter');
    packed.set(data.subarray(start + 1, start + ROW_BYTES), y * WIDTH * 2);
  }
  need(await sha256(packed) === NARROW_AO_ASSET.pixelSHA256, 'baked pixel checksum changed');
  const pixels = new Uint16Array(WIDTH * HEIGHT);
  const view = new DataView(packed.buffer);
  pixels.forEach((_, index) => { pixels[index] = view.getUint16(index * 2); });
  return pixels;
}

function makeTexture(T, basePixels) {
  const mipmaps = [];
  let width = WIDTH;
  let height = HEIGHT;
  let pixels = basePixels;
  while (true) {
    const data = new Uint8Array(width * height * 4);
    pixels.forEach((value, index) => {
      const start = 4 * index;
      data[start] = value >>> 8;
      data[start + 1] = value & 255;
      data[start + 3] = 255;
    });
    mipmaps.push({ data, width, height });
    if (width === 1 && height === 1) break;
    const nextWidth = Math.max(1, width / 2);
    const nextHeight = Math.max(1, height / 2);
    const nextPixels = new Uint16Array(nextWidth * nextHeight);
    for (let y = 0; y < nextHeight; y++) {
      for (let x = 0; x < nextWidth; x++) {
        const x0 = 2 * x;
        const y0 = 2 * y;
        const x1 = Math.min(x0 + 1, width - 1);
        const y1 = Math.min(y0 + 1, height - 1);
        nextPixels[y * nextWidth + x] = Math.round((
          pixels[y0 * width + x0] + pixels[y0 * width + x1] +
          pixels[y1 * width + x0] + pixels[y1 * width + x1]
        ) / 4);
      }
    }
    pixels = nextPixels;
    width = nextWidth;
    height = nextHeight;
  }
  const texture = new T.DataTexture(mipmaps[0].data, WIDTH, HEIGHT, T.RGBAFormat, T.UnsignedByteType);
  texture.flipY = false;
  texture.colorSpace = T.NoColorSpace;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.magFilter = T.LinearFilter;
  texture.mipmaps = mipmaps;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  return texture;
}

function makeMaterial(stock, texture, amount) {
  const material = stock.clone();
  const stockKey = stock.customProgramCacheKey();
  material.customProgramCacheKey = () => stockKey + '|narrow-contact-ao-front-v1';
  material.onBeforeCompile = function (shader, renderer) {
    stock.onBeforeCompile.call(this, shader, renderer);
    need(shader.vertexShader.includes('#include <begin_vertex>') &&
      shader.fragmentShader.includes('#include <aomap_fragment>'), 'unsupported liner shader');
    shader.uniforms.narrowAoTex = { value: texture };
    shader.uniforms.narrowAoStrength = amount;
    shader.vertexShader = [
      'attribute float narrowAoReceiver;',
      'varying float vNarrowAoReceiver;',
      'varying vec2 vNarrowAoTopUV;',
      shader.vertexShader.replace('#include <begin_vertex>', [
        '#include <begin_vertex>',
        'vNarrowAoReceiver = narrowAoReceiver;',
        'vNarrowAoTopUV = position.xy * vec2(' + UV_SCALE.join(', ') + ') + vec2(' + UV_OFFSET.join(', ') + ');',
      ].join('\n')),
    ].join('\n');
    shader.fragmentShader = [
      'uniform sampler2D narrowAoTex;',
      'uniform float narrowAoStrength;',
      'varying float vNarrowAoReceiver;',
      'varying vec2 vNarrowAoTopUV;',
      shader.fragmentShader.replace('#include <aomap_fragment>', [
        '#include <aomap_fragment>',
        'if (gl_FrontFacing && vNarrowAoReceiver > 0.5 && narrowAoStrength > 0.0) {',
        '  vec2 packedAo = texture2D(narrowAoTex, vNarrowAoTopUV).rg;',
        '  float bakedAo = dot(packedAo, vec2(256.0 / 257.0, 1.0 / 257.0));',
        '  float narrowAo = mix(1.0, bakedAo, narrowAoStrength);',
        '  reflectedLight.indirectDiffuse *= narrowAo;',
        '  #if defined(USE_ENVMAP) && defined(STANDARD)',
        '    float narrowDotNV = saturate(dot(geometryNormal, geometryViewDir));',
        '    reflectedLight.indirectSpecular *= computeSpecularOcclusion(narrowDotNV, narrowAo, material.roughness);',
        '  #endif',
        '}',
      ].join('\n')),
    ].join('\n');
  };
  return material;
}

// The caller must have validated the exact mounted GLB against its external pin.
// Mount before reparenting or moving the source scene. Dispose before liquidating that scene.
export async function mountNarrowContactAo({
  T, gltf, root, assetSHA256, expectedAssetSHA256, isCurrent,
  signal, bytes, strength = NARROW_AO_DEFAULT_STRENGTH,
} = {}) {
  checkStrength(strength);
  need(DIGEST.test(assetSHA256 ?? '') && assetSHA256 === expectedAssetSHA256,
    'validated model pin required');
  need(root?.isObject3D && isCurrent?.() && !leases.has(root), 'stale or duplicate lease');
  signal?.throwIfAborted();
  leases.add(root);
  let privateGeometry, privateMaterial, texture;
  try {
    const { mesh, geometry, material } = await verifyReceiver(T, gltf, root);
    need(isCurrent(), 'wall switched during geometry verification');
    signal?.throwIfAborted();
    const pixels = await readBake(bytes ?? await fetchBake(signal));
    need(isCurrent() && mesh.geometry === geometry && mesh.material === material &&
      mesh.parent === root, 'wall or receiver changed during bake verification');
    signal?.throwIfAborted();

    texture = makeTexture(T, pixels);
    privateGeometry = geometry.toNonIndexed();
    const mask = new Float32Array(36);
    mask.fill(1, 0, 6);
    privateGeometry.setAttribute('narrowAoReceiver', new T.Float32BufferAttribute(mask, 1));
    const amount = { value: strength };
    privateMaterial = makeMaterial(material, texture, amount);
    mesh.geometry = privateGeometry;
    mesh.material = privateMaterial;

    let disposed = false;
    return Object.freeze({
      setStrength(value) {
        need(!disposed, 'disposed AO lease');
        checkStrength(value);
        amount.value = value;
      },
      report() {
        return { sourceId: RECEIVER_ID, frontTriangles: 2, stockTriangles: 10,
          width: WIDTH, height: HEIGHT, strength: amount.value, disposed };
      },
      dispose() {
        if (disposed) return;
        disposed = true;
        if (mesh.geometry === privateGeometry) mesh.geometry = geometry;
        if (mesh.material === privateMaterial) mesh.material = material;
        privateGeometry.dispose();
        privateMaterial.dispose();
        texture.dispose();
        leases.delete(root);
      },
    });
  } catch (error) {
    privateGeometry?.dispose();
    privateMaterial?.dispose();
    texture?.dispose();
    leases.delete(root);
    throw error;
  }
}

