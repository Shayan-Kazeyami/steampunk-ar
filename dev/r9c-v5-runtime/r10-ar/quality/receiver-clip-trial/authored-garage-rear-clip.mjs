import {
  AUTHORED_GARAGE_BORDER_ASSET_SHA,
  AUTHORED_GARAGE_BORDER_PINS,
} from '../authored-garage-border-pins.mjs';

const SCOPES = new Set(['camera-compositor', 'detached-review']);
const ACTIVE = new WeakSet();
const REAR_EDGE_INDICES = [[1,3], [7,6], [9,11], [14,12]];
const OUTLINES = [[0,1,3,2], [4,5,7,6], [8,9,11,10], [12,13,15,14]];
const HISTORICAL_REAR_LOCAL_Z = {'garage-left':-.000100149, 'garage-right':-.000100};
const PROTECTED_TRIM = {
  'garage-left': [[788,'r8-inside-fill-garage-left-1'],[789,'r8-inside-fill-garage-left-2'],
    [790,'r8-inside-fill-garage-left-0'],[792,'n472'],[793,'n473'],[794,'n474'],[795,'n475'],
    [797,'R6-C44-Rear-Sleeve']],
  'garage-right': [[4131,'n30'],[4231,'n246'],[4233,'r8-inside-fill-garage-right-13'],
    [4626,'STAGED-R7-N431-6851'],[4995,'n0'],[4996,'n1'],[4997,'n2'],[4998,'n3']],
};
const DEPTH_ORDER = -10020;
const LEFT_FRONT_CORE = [
  {view:228, sha:'d449d4881112304d580d863fb853d52eb42938cc4afbf7c90c4b4da8e3eb2005',
    faces:[2,3,4,5,14,15,16,17,18,19,20,21,22,23,30,31,34,35,36,37,38,39,50,51],indexCount:168},
  {view:229, sha:'19e49f05d7acfaf9fbe5db2e32a73787fa7039e2b0a8a1af65ff8bd444da9be2',
    faces:[8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23],indexCount:72},
];
const RIGHT_TARGETS = Object.freeze([
  {node:4964, source:'n441', mesh:320, slot:0, primitiveCount:1, vertices:4, triangles:2, view:401,
    sha:'8da5e6e2606282b42f1f2d10602357a395c4f28368e25eb7c24fa89f94dac57d'},
  {node:4968, source:'n445', mesh:324, slot:2, primitiveCount:3, vertices:122, triangles:64, view:412,
    sha:'e0f4682df3cfcb8b10d7e4aea002960d3ac3138e87f8ee04d201c976226fc656'},
  {node:4969, source:'n446', mesh:325, slot:0, primitiveCount:1, vertices:48, triangles:24, view:413,
    sha:'c4d8b235f9e3995de969f3ffd2cb76f76b80352876008c0d5cfc6ca47c108ea3'},
].map(Object.freeze));
const LEFT_TARGET = Object.freeze({
  node:782, source:'n689', mesh:215, slot:0, primitiveCount:3, vertices:8,
  triangles:4, view:272,
  sha:'7e5fd1ce117fbb6914717f519eaad1071caeef6f3b01ee4760b4cb1e23a40c26',
});
const PROFILES = Object.freeze({
  'garage-right': Object.freeze({
    material:32, materialName:'Metal plates old', maxReceiverWallY:1e4, targets:RIGHT_TARGETS,
  }),
  'garage-left': Object.freeze({
    material:23, materialName:'GL | V79 Metal plates old',
    // The lower backing ends at Y .092985. The upper plate starts at Y .256567.
    maxReceiverWallY:.174776, targets:Object.freeze([LEFT_TARGET]),
  }),
});

const STOCK = Object.freeze({
  state: 'stock',
  report: () => ({state:'stock', globalDepthWritesAdded:0}),
  dispose() {},
});
const fail = (condition, message) => {
  if (!condition) throw Error('Authored V5 garage rear clip: ' + message);
};
const equal = (a, b) => a?.length === b.length && b.every((value,i) => a[i] === value);
const owns = (root, mesh) => mesh === root || (mesh?.parent && owns(root, mesh.parent));
const once = (source, marker) => typeof source === 'string' && source.split(marker).length === 2;
const sha256 = async bytes => Array.from(
  new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256', bytes)),
  n => n.toString(16).padStart(2,'0')
).join('');

const VERTEX_COMMON = '#include <common>';
const VERTEX_POSITION = '#include <project_vertex>';
const FRAGMENT_COMMON = '#include <common>';
const FRAGMENT_CLIP = '#include <clipping_planes_fragment>';

const FRAGMENT_FUNCTIONS = /* glsl */ `
uniform bool v5RearClipEnabled;
uniform bool v5RearClipOrthographic;
uniform float v5RearClipMaxReceiverWallY;
uniform vec3 v5RearClipCamera;
uniform vec3 v5RearClipDirection;
uniform vec3 v5RearClipTriangles[24];
varying vec3 v5RearClipWallPosition;

bool v5RearClipCrossesOutwardTriangle(
  vec3 rayOrigin, vec3 rayToReceiver, vec3 a, vec3 b, vec3 c
) {
  vec3 edgeAB = b - a;
  vec3 edgeAC = c - a;
  vec3 perp = cross(rayToReceiver, edgeAC);
  float det = dot(edgeAB, perp);
  if (det <= 0.000000001) return false;

  vec3 rel = rayOrigin - a;
  float u = dot(rel, perp) / det;
  if (u < -0.000001 || u > 1.000001) return false;

  vec3 q = cross(rel, edgeAB);
  float v = dot(rayToReceiver, q) / det;
  if (v < -0.000001 || u + v > 1.000001) return false;

  float t = dot(edgeAC, q) / det;
  return t > 0.000001 && t < 0.999999;
}

void v5RearClipReceiver() {
  if (!v5RearClipEnabled || v5RearClipWallPosition.y > v5RearClipMaxReceiverWallY) return;

  vec3 origin = v5RearClipCamera;
  if (v5RearClipOrthographic) {
    float forwardDepth = dot(v5RearClipWallPosition - origin, v5RearClipDirection);
    if (forwardDepth <= 0.0) return;
    origin = v5RearClipWallPosition - v5RearClipDirection * forwardDepth;
  }
  vec3 rayToReceiver = v5RearClipWallPosition - origin;
  for (int i = 0; i < 24; i += 3) {
    if (v5RearClipCrossesOutwardTriangle(origin,
        rayToReceiver, v5RearClipTriangles[i], v5RearClipTriangles[i + 1],
        v5RearClipTriangles[i + 2])) discard;
  }
}
`;

function preflightRoot({ gltf, root, parser, wall, plan }) {
  const rootDef = parser.json.nodes[plan.root];
  fail(gltf.scene.children.length === 1 && gltf.scene.children[0] === root &&
    root?.userData.wall === wall && root.userData.sourceId === plan.rootID &&
    parser.associations.get(root)?.nodes === plan.root && rootDef?.extras?.sourceId === plan.rootID &&
    rootDef.extras.wall === wall && equal(rootDef.translation, plan.rootTranslation) &&
    equal(root.position.toArray(), plan.rootTranslation) && equal(root.scale.toArray(), [1, 1, 1]) &&
    equal(root.quaternion.toArray(), [0, 0, 0, 1]), 'garage root or placement changed');
  fail(!root.children.some(child => child.name.startsWith('V5 authored garage wrap | AR depth only')),
    'global wrapper trial must be off');
  return rootDef;
}

async function readAuthoredPlanes(parser, readBufferView, plan, endZ) {
  const json = parser.json;
  const def = json.nodes[plan.donor];
  const prim = json.meshes[plan.mesh]?.primitives[0];
  fail(def?.name === plan.name && def.extras?.sourceId === plan.donorID &&
    def.mesh === plan.mesh && !def.matrix && !def.rotation && !def.children?.length &&
    equal(def.scale, plan.scale) && equal(def.translation, plan.donorTranslation) &&
    prim?.material === plan.material && json.materials[plan.material]?.name === plan.materialName &&
    prim.attributes.POSITION === plan.positionAccess && prim.indices === plan.indexAccess &&
    prim.extensions?.KHR_draco_mesh_compression?.bufferView === plan.dracoView &&
    !json.nodes.some(n => n.children?.includes(plan.donor)) &&
    !json.scenes.some(s => s.nodes?.includes(plan.donor)),
    'authored detached wrapper definition changed');
  const compressed = await readBufferView(plan.dracoView);
  fail(await sha256(compressed) === plan.dracoSHA256, 'authored wrapper buffer changed');
  const donor = await parser.getDependency('node',plan.donor);
  const xyz = donor.geometry?.attributes?.position;
  const idx = donor.geometry?.index;
  fail(donor?.isMesh && !donor.parent && donor.userData.sourceId === plan.donorID &&
    parser.associations.get(donor)?.nodes === plan.donor && equal(donor.scale.toArray(),plan.scale) &&
    equal(donor.position.toArray(), plan.donorTranslation) && equal(donor.quaternion.toArray(),[0,0,0,1]) &&
    xyz?.count === plan.vertices && xyz.itemSize === 3 && xyz.array instanceof Float32Array &&
    !xyz.isInterleavedBufferAttribute && idx?.count === plan.triangles*3 && idx.itemSize === 1 &&
    idx.array.every(i => i >= 0 && i < plan.vertices), 'decoded wrapper changed');
  const indices = Uint16Array.from(idx.array);
  const [positionSHA, indexSHA] = await Promise.all([sha256(xyz.array),sha256(indices)]);
  fail(positionSHA === plan.positionsSHA256 && indexSHA === plan.indicesSHA256,
    'decoded wrapper digest changed');

  const vertices = Array.from({length:plan.vertices}, (_,i) => plan.scale.map((scale,axis) =>
    xyz.array[3*i+axis]*scale + plan.offset[axis]));
  const rearStartZ = Math.min(...vertices.map(point => point[2]));
  const frontZ = Math.max(...vertices.map(point => point[2]));
  const triangles = Array.from(indices, i => vertices[i]);
  const lines = OUTLINES.flatMap(outline => outline.flatMap((a,i) =>
    [vertices[a],vertices[outline[(i+1)%outline.length]]]));
  if (endZ !== undefined) {
    fail(Number.isFinite(endZ) && endZ < rearStartZ, 'invalid measured rear plane');
    for (const [aIndex,bIndex] of REAR_EDGE_INDICES) {
      const a = vertices[aIndex];
      const b = vertices[bIndex];
      fail(a[2] === rearStartZ && b[2] === rearStartZ, 'rear edge moved');
      const farA = [a[0],a[1],endZ];
      const farB = [b[0],b[1],endZ];
      triangles.push(b,a,farA,b,farA,farB);
      lines.push(a,farA,farA,farB,farB,b);
    }
  }
  return {points:new Float32Array(triangles.flat()), lines:new Float32Array(lines.flat()),
    indexedPositions:new Float32Array(vertices.flatMap(point =>
      endZ !== undefined && point[2] === rearStartZ ? [point[0],point[1],endZ] : point)),
    indices,
    frontZ, rearStartZ, rearEndZ:endZ ?? rearStartZ, addedTriangles:endZ === undefined ? 0 : 8};
}

function mountDiagnosticWire(T, root, lines) {
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position',new T.BufferAttribute(lines,3));
  const wire = new T.LineSegments(geometry,new T.LineBasicMaterial({
    color:0xffb54a, depthTest:false, depthWrite:false, toneMapped:false,
  }));
  wire.name = 'Private check | Authored garage holdout planes';
  wire.renderOrder = 20000;
  root.add(wire);
  return wire;
}

async function readLeftFrontCore(T,root,parser,readBufferView) {
  const node = parser.json.nodes[735];
  const owner = await parser.getDependency('node',735);
  const parent = await parser.getDependency('node',782);
  fail(node?.extras?.sourceId === 'n643' && node.mesh === 172 && owner?.parent === parent &&
    parent?.parent === root && parser.associations.get(owner)?.nodes === 735 &&
    parser.associations.get(parent)?.nodes === 782, 'Garage Left authored front core changed');
  root.updateWorldMatrix(true,true);
  const inverse = new T.Matrix4().copy(root.matrixWorld).invert();
  const vertices = [];
  const point = new T.Vector3();
  for (const [slot,pin] of LEFT_FRONT_CORE.entries()) {
    const def = parser.json.meshes[172]?.primitives?.[slot];
    const draw = owner.children.find(child => parser.associations.get(child)?.meshes === 172 &&
      parser.associations.get(child)?.primitives === slot);
    const position = draw?.geometry?.attributes?.position;
    const index = draw?.geometry?.index;
    fail(draw?.isMesh && def?.extensions?.KHR_draco_mesh_compression?.bufferView === pin.view &&
      index?.count === pin.indexCount && position?.itemSize === 3 && position.count > 0 &&
      await sha256(await readBufferView(pin.view)) === pin.sha, 'Garage Left core draw changed');
    const toWall = new T.Matrix4().multiplyMatrices(inverse,draw.matrixWorld);
    for (const face of pin.faces) {
      for (let i = 0; i < 3; i++) {
        point.fromBufferAttribute(position,index.getX(3*face+i)).applyMatrix4(toWall);
        vertices.push(point.x,point.y,point.z);
      }
    }
  }
  return Float32Array.from(vertices);
}

function preserveLeftCore(T,mesh,root,triangles) {
  const vertexCount = triangles.length / 3;
  const uniforms = {
    garageDepthWorldToWall:{value:new T.Matrix4()},
    garageDepthCamera:{value:new T.Vector3()},
    garageDepthDirection:{value:new T.Vector3()},
    garageDepthIsOrtho:{value:false},
    garageDepthFrontCore:{value:triangles},
  };
  mesh.material.customProgramCacheKey = () => 'Garage Left depth preserve stock n643 front v1';
  mesh.material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader = shader.vertexShader.replace(VERTEX_COMMON,VERTEX_COMMON + `
      uniform mat4 garageDepthWorldToWall;
      varying vec3 garageDepthWallPoint;`)
      .replace(VERTEX_POSITION,VERTEX_POSITION + `
      garageDepthWallPoint = (garageDepthWorldToWall * modelMatrix * vec4(transformed,1.0)).xyz;`);
    shader.fragmentShader = shader.fragmentShader.replace(FRAGMENT_COMMON,FRAGMENT_COMMON + `
      uniform vec3 garageDepthCamera, garageDepthDirection;
      uniform bool garageDepthIsOrtho;
      uniform vec3 garageDepthFrontCore[${vertexCount}];
      varying vec3 garageDepthWallPoint;
      bool garageDepthCoversFront(vec3 origin, vec3 ray, vec3 a, vec3 b, vec3 c) {
        vec3 ab = b - a;
        vec3 ac = c - a;
        vec3 perp = cross(ray, ac);
        float det = dot(ab, perp);
        if (det <= .0000000001) return false;
        vec3 rel = origin - a;
        float u = dot(rel, perp) / det;
        if (u < -.000002 || u > 1.000002) return false;
        vec3 q = cross(rel, ab);
        float v = dot(ray, q) / det;
        if (v < -.000002 || u + v > 1.000002) return false;
        return dot(ac, q) / det > 1.0000002;
      }
      void skipDepthOverProtectedFront() {
        vec3 origin = garageDepthCamera;
        if (garageDepthIsOrtho) {
          float z = dot(garageDepthWallPoint - origin, garageDepthDirection);
          origin = garageDepthWallPoint - garageDepthDirection * z;
        }
        vec3 ray = garageDepthWallPoint - origin;
        // A ray moving deeper from below this band cannot meet the protected front.
        if (ray.z <= 0.0 && garageDepthWallPoint.z < .1595) return;
        for (int i = 0; i < ${vertexCount}; i += 3) {
          if (garageDepthCoversFront(origin,ray,garageDepthFrontCore[i],
              garageDepthFrontCore[i+1],garageDepthFrontCore[i+2])) discard;
        }
      }`)
      .replace(FRAGMENT_CLIP,FRAGMENT_CLIP + '\nskipDepthOverProtectedFront();');
  };
  mesh.onBeforeRender = (renderer,scene,camera) => {
    const inverse = uniforms.garageDepthWorldToWall.value.copy(root.matrixWorld).invert();
    uniforms.garageDepthCamera.value.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(inverse);
    camera.getWorldDirection(uniforms.garageDepthDirection.value).transformDirection(inverse);
    uniforms.garageDepthIsOrtho.value = camera.isOrthographicCamera === true;
  };
}

/** Use just the four indexed planes as a colorless depth draw, after exact visible trim. */
export async function mountAuthoredV5GarageRearDepth({
  T,gltf,wall,scope,verifiedAssetSHA,readBufferView,signal,isCurrent = () => true,
  extendRear = false,showWire = false,
} = {}) {
  const plan = AUTHORED_GARAGE_BORDER_PINS[wall];
  const live = () => !signal?.aborted && isCurrent();
  if (!plan || !SCOPES.has(scope) || !live()) return STOCK;
  fail(verifiedAssetSHA === AUTHORED_GARAGE_BORDER_ASSET_SHA && T?.REVISION === '158' &&
    typeof readBufferView === 'function', 'unexpected asset or renderer');
  const root = gltf.scene.children[0];
  const parser = gltf.parser;
  const rootDef = preflightRoot({gltf,root,parser,wall,plan});
  fail(!ACTIVE.has(root), 'duplicate depth lease');
  const planes = await readAuthoredPlanes(parser,readBufferView,plan,
    extendRear ? HISTORICAL_REAR_LOCAL_Z[wall] : undefined);
  const protectedFront = wall === 'garage-left' ? await readLeftFrontCore(T,root,parser,readBufferView) : null;
  const protectedOwners = PROTECTED_TRIM[wall];
  const protectedGroups = await Promise.all(protectedOwners.map(async ([node,id]) => {
    const owner = await parser.getDependency('node',node);
    fail(rootDef.children.includes(node) && owner.parent === root &&
      owner.userData.sourceId === id && parser.associations.get(owner)?.nodes === node,
      'protected trim changed for ' + id);
    const draws = [];
    owner.traverse(draw => {
      if (draw.isMesh) draws.push([draw,draw.renderOrder]);
    });
    fail(draws.length > 0, 'protected trim has no draw for ' + id);
    return draws;
  }));
  const protectedTrim = protectedGroups.flat();
  if (!live()) return STOCK;
  preflightRoot({gltf,root,parser,wall,plan});
  fail(!ACTIVE.has(root), 'duplicate depth lease');
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position',new T.BufferAttribute(planes.indexedPositions,3));
  geometry.setIndex(new T.BufferAttribute(planes.indices,1));
  geometry.computeBoundingSphere();
  const material = new T.MeshBasicMaterial({
    colorWrite:false, depthWrite:true, depthTest:true, side:T.FrontSide, toneMapped:false,
  });
  const mesh = new T.Mesh(geometry,material);
  mesh.name = 'Authored V5 Garage | Four plane depth only';
  mesh.renderOrder = DEPTH_ORDER;
  mesh.raycast = () => {};
  if (protectedFront) preserveLeftCore(T,mesh,root,protectedFront);
  let wire,disposed = false;
  const trimOrder = DEPTH_ORDER - 1;
  function dispose() {
    if (disposed) return;
    disposed = true;
    signal?.removeEventListener('abort',dispose);
    for (const [draw,order] of protectedTrim) {
      if (draw.renderOrder === trimOrder) draw.renderOrder = order;
    }
    mesh.removeFromParent();
    geometry.dispose();
    material.dispose();
    if (wire) {
      wire.removeFromParent();
      wire.geometry.dispose();
      wire.material.dispose();
    }
    ACTIVE.delete(root);
  }
  ACTIVE.add(root);
  try {
    for (const [draw] of protectedTrim) draw.renderOrder = trimOrder;
    root.add(mesh);
    if (showWire && scope === 'detached-review') wire = mountDiagnosticWire(T,root,planes.lines);
    signal?.addEventListener('abort',dispose,{once:true});
  } catch (error) {
    dispose();
    throw error;
  }
  return {dispose,report:() => ({state:disposed?'disposed':'active', scope,wall,
    donorNode:plan.donor,authoredTriangles:plan.triangles,vertices:plan.vertices,
    colorWrite:false,depthWrite:true,globalDepthWritesAdded:1,frontZ:planes.frontZ,
    rearStartZ:planes.rearStartZ,rearEndZ:planes.rearEndZ,diagnosticWire:Boolean(wire),
    protectedFrontTriangles:protectedFront ? protectedFront.length / 9 : 0,
    protectedIDs:protectedOwners.map(([,id]) => id)})};
}

async function readReceiver({ pin, parser, readBufferView, root, rootDef, profile }) {
  const json = parser.json;
  const node = json.nodes[pin.node];
  const slots = json.meshes[pin.mesh]?.primitives;
  const primitive = slots?.[pin.slot];
  fail(rootDef.children.includes(pin.node) && node?.mesh === pin.mesh &&
    node.extras?.sourceId === pin.source && slots?.length === pin.primitiveCount &&
    primitive?.material === profile.material && json.materials[profile.material]?.name === profile.materialName &&
    primitive.extensions?.KHR_draco_mesh_compression?.bufferView === pin.view &&
    json.accessors[primitive.indices]?.count === pin.triangles*3 &&
    json.accessors[primitive.attributes.POSITION]?.count === pin.vertices &&
    !json.animations?.some(animation => animation.channels.some(channel => channel.target.node === pin.node)),
    'rear receiver definition changed for ' + pin.source);
  fail(await sha256(await readBufferView(pin.view)) === pin.sha, 'rear receiver buffer changed for ' + pin.source);
  const owner = await parser.getDependency('node',pin.node);
  const draw = pin.primitiveCount === 1 ? owner : owner.children.find(child =>
    parser.associations.get(child)?.meshes === pin.mesh &&
    parser.associations.get(child)?.primitives === pin.slot);
  const association = parser.associations.get(draw);
  const material = draw?.material;
  fail(owner?.parent === root && owner.userData.sourceId === pin.source &&
    parser.associations.get(owner)?.nodes === pin.node && association?.meshes === pin.mesh &&
    association.primitives === pin.slot && draw.isMesh && !draw.isSkinnedMesh && !draw.isInstancedMesh &&
    draw.geometry.attributes.position?.count === pin.vertices && draw.geometry.index?.count === pin.triangles*3 &&
    !Object.keys(draw.geometry.morphAttributes).length && draw.visible &&
    material?.isMeshStandardMaterial && material.name === profile.materialName &&
    material.transparent === false && material.depthTest && material.depthWrite && !(material.transmission > 0),
    'live rear material or draw changed for ' + pin.source);
  return {pin, draw, geometry:draw.geometry, sourceMaterial:material, sourceBeforeRender:draw.onBeforeRender};
}

function makePatch({ row, uniforms, compileHolds }) {
  const {sourceMaterial: source, pin} = row;
  const originalCompile = source.onBeforeCompile;
  const originalProgramKey = source.customProgramCacheKey();
  const material = source.clone();
  const vertices = uniforms.v5RearClipTriangles.value.length / 3;
  const fragmentFunctions = FRAGMENT_FUNCTIONS.replace('[24]', `[${vertices}]`)
    .replace('i < 24', `i < ${vertices}`);
  material.customProgramCacheKey = () => originalProgramKey + '|authored-v5-rear-triangle-clip-' + vertices;
  material.onBeforeCompile = function (shader, renderer) {
    originalCompile.call(this,shader,renderer);
    if (!once(shader.vertexShader,VERTEX_COMMON) || !once(shader.vertexShader,VERTEX_POSITION) ||
        !once(shader.fragmentShader,FRAGMENT_COMMON) || !once(shader.fragmentShader,FRAGMENT_CLIP)) {
      compileHolds.add(pin.source);
      uniforms.v5RearClipEnabled.value = false;
      return;
    }

    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(VERTEX_COMMON, VERTEX_COMMON +
        '\nuniform mat4 v5RearClipWorldToWall;\nvarying vec3 v5RearClipWallPosition;')
      .replace(VERTEX_POSITION, VERTEX_POSITION +
        '\nv5RearClipWallPosition = (v5RearClipWorldToWall * modelMatrix * vec4(transformed,1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace(FRAGMENT_COMMON, FRAGMENT_COMMON + '\n' + fragmentFunctions)
      .replace(FRAGMENT_CLIP, FRAGMENT_CLIP + '\nv5RearClipReceiver();');
  };
  return material;
}

/** Clip the verified rear receiver profile for the active garage. Keep the global donor depth pass off. */
export async function mountAuthoredV5GarageRearClip({
  T, gltf, wall, scope, verifiedAssetSHA, readBufferView, signal,
  isCurrent = () => true, enabled = false, extendRear = false, showWire = false,
} = {}) {
  if (enabled !== true || !Object.hasOwn(PROFILES,wall) || !SCOPES.has(scope)) return STOCK;
  const profile = PROFILES[wall];
  const plan = AUTHORED_GARAGE_BORDER_PINS[wall];
  const live = () => !signal?.aborted && isCurrent();
  if (!live()) return STOCK;
  fail(verifiedAssetSHA === AUTHORED_GARAGE_BORDER_ASSET_SHA,
    'wrong verified bare asset SHA-256');
  fail(T?.REVISION === '158' && typeof readBufferView === 'function',
    'expected Three r158 and verified source buffer reader');
  const root = gltf?.scene?.children[0];
  const parser = gltf?.parser;
  fail(root && parser && !ACTIVE.has(root), 'missing garage root or duplicate mount');
  const rootDef = preflightRoot({gltf, root, parser, wall, plan});

  const planes = await readAuthoredPlanes(parser,readBufferView,plan,
    extendRear ? HISTORICAL_REAR_LOCAL_Z[wall] : undefined);
  const rows = await Promise.all(profile.targets.map(pin => readReceiver({pin,parser,readBufferView,root,rootDef,profile})));
  if (!live()) return STOCK;
  preflightRoot({gltf,root,parser,wall,plan});
  fail(!ACTIVE.has(root) && rows.every(row => owns(root,row.draw) &&
    row.draw.material === row.sourceMaterial && row.draw.geometry === row.geometry &&
    row.draw.onBeforeRender === row.sourceBeforeRender), 'receiver ownership changed during admission');

  const compileHolds = new Set();
  const uniforms = {
    v5RearClipEnabled:{value:true},
    v5RearClipWorldToWall:{value:new T.Matrix4()},
    v5RearClipOrthographic:{value:false},
    v5RearClipMaxReceiverWallY:{value:profile.maxReceiverWallY},
    v5RearClipCamera:{value:new T.Vector3()},
    v5RearClipDirection:{value:new T.Vector3()},
    v5RearClipTriangles:{value:planes.points},
  };
  let disposed = false;
  let wire;
  function dispose() {
    if (disposed) return;
    disposed = true;
    uniforms.v5RearClipEnabled.value = false;
    signal?.removeEventListener('abort',dispose);
    for (const row of rows) {
      if (row.replacement && row.draw.material === row.replacement) row.draw.material = row.sourceMaterial;
      if (row.beforeRender && row.draw.onBeforeRender === row.beforeRender) row.draw.onBeforeRender = row.sourceBeforeRender;
      row.replacement?.dispose();
    }
    if (wire) {
      wire.removeFromParent();
      wire.geometry.dispose();
      wire.material.dispose();
    }
    ACTIVE.delete(root);
  }

  ACTIVE.add(root);
  try {
    for (const row of rows) {
      row.replacement = makePatch({row,uniforms,compileHolds});
      row.beforeRender = function (renderer, scene, camera, geometry, material, group) {
        row.sourceBeforeRender.call(this,renderer,scene,camera,geometry,material,group);
        const armed = live() && !disposed && compileHolds.size === 0 &&
          (camera.isPerspectiveCamera || camera.isOrthographicCamera);
        uniforms.v5RearClipEnabled.value = armed;
        if (!armed) return;

        const inverse = uniforms.v5RearClipWorldToWall.value.copy(root.matrixWorld).invert();
        uniforms.v5RearClipOrthographic.value = camera.isOrthographicCamera === true;
        uniforms.v5RearClipCamera.value.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(inverse);
        camera.getWorldDirection(uniforms.v5RearClipDirection.value).transformDirection(inverse);
      };
      row.draw.material = row.replacement;
      row.draw.onBeforeRender = row.beforeRender;
    }
    if (showWire && scope === 'detached-review') {
      wire = mountDiagnosticWire(T,root,planes.lines);
    }
    signal?.addEventListener('abort',dispose,{once:true});
  } catch (error) {
    dispose();
    throw error;
  }
  return Object.freeze({
    state:'active',
    dispose,
    report:() => ({
      state:disposed ? 'disposed' : compileHolds.size ? 'stock-compile-guard' : 'active',
      scope, wall, sourceSHA256:verifiedAssetSHA, globalDepthWritesAdded:0,
      donorNode:plan.donor, authoredTriangles:plan.triangles,
      addedTriangles:planes.addedTriangles, frontZ:planes.frontZ,
      rearStartZ:planes.rearStartZ, rearEndZ:planes.rearEndZ, diagnosticWire:Boolean(wire),
      maxReceiverWallY:profile.maxReceiverWallY, receiverIDs:rows.map(row => row.pin.source), receiverPrimitives:rows.map(row => row.pin.slot),
      compileHolds:[...compileHolds],
    }),
  });
}
