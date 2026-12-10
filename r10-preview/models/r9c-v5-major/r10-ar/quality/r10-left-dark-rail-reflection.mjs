const MODEL_SHA = 'e008ff30c7e81ecb0948d2bdef673899c550c25c95031b37fb361caa0d42c389';
const WALL = 'left-side';
const WALL_ID = 'n11194';
const RAIL = Object.freeze({node:6786, sourceId:'n5151', mesh:380, primitive:1, material:5, triangles:72});
const MATERIAL = 'Driveway | V80 Dark Metal Marked center';
const RADIANCE = 'vec4 envMapColor = textureCubeUV( envMap, reflectVec, roughness );';
const ENV_CHUNK = '#include <envmap_physical_pars_fragment>';
const activeFrame = new WeakSet();


export const LEFT_ANGLE_EXPERIMENT = Object.freeze({sha256:MODEL_SHA, rail:RAIL, broadening:0.50});

function need(ok, message) {
  if (!ok) throw Error('Left angle experiment held: ' + message);
}

function guard(T, root, signal, isCurrent) {
  need(T?.REVISION === '158' && root?.isObject3D && root.userData?.wall === WALL &&
    root.userData.sourceId === WALL_ID && isCurrent?.(), 'invalid renderer or inactive Left Side root');
  signal?.throwIfAborted();
}

function exactlyOnce(source, token) {
  return typeof source === 'string' && source.split(token).length === 2;
}

function verifyBroadening(value) {
  need(Number.isFinite(value) && value >= 0 && value <= 0.65, 'broadening outside [0, 0.65]');
}

function isolateRadiance(T, stock, uniform) {
  const original = T.ShaderChunk.envmap_physical_pars_fragment;
  need(exactlyOnce(original, RADIANCE), 'Three r158 IBL shader changed');
  const softened = original.replace(RADIANCE, [
    'float railProbeRoughness = leftRailProbeSpread > 0.0 ?',
    '  min(1.0, sqrt(roughness * roughness + leftRailProbeSpread * leftRailProbeSpread)) : roughness;',
    'vec4 envMapColor = textureCubeUV( envMap, reflectVec, railProbeRoughness );',
  ].join('\n'));
  const treatment = stock.clone();
  const stockKey = stock.customProgramCacheKey();
  treatment.customProgramCacheKey = () => stockKey + '|left-rail-ibl-lod-r158-v1';
  treatment.onBeforeCompile = function (shader, renderer) {
    stock.onBeforeCompile.call(this, shader, renderer);
    need(exactlyOnce(shader.fragmentShader, ENV_CHUNK), 'material IBL shader changed');
    shader.uniforms.leftRailProbeSpread = uniform;
    shader.fragmentShader = shader.fragmentShader.replace(ENV_CHUNK,
      'uniform float leftRailProbeSpread;\n' + softened);
  };
  return treatment;
}

// Diagnostic A. Supply the already verified V5 dark-lining and scoped-brick candidate pin and the actual render scene.
export async function mountLeftDarkRailReflection({
  T, gltf, root, scene, assetSHA256, signal, isCurrent,
  broadening = LEFT_ANGLE_EXPERIMENT.broadening, enabled = true,
} = {}) {
  guard(T, root, signal, isCurrent);
  verifyBroadening(broadening);
  need(assetSHA256 === MODEL_SHA && gltf?.scene?.children?.length === 1 &&
    gltf.scene.children[0] === root && !activeFrame.has(root), 'V5 dark-lining and scoped-brick candidate pin or lease mismatch');
  need(scene?.isScene && scene.environment?.mapping === T.CubeUVReflectionMapping,
    'the mounted view has no stock CubeUV room probe');
  const parser = gltf.parser;
  const j = parser?.json;
  const node = j?.nodes?.[RAIL.node];
  const mesh = j?.meshes?.[RAIL.mesh];
  const dark = mesh?.primitives?.[1];
  need(node?.mesh === RAIL.mesh && node.extras?.sourceId === RAIL.sourceId &&
    mesh?.primitives?.length === 2 && mesh.primitives[0].material === 1 &&
    dark.material === RAIL.material && j.accessors?.[dark.indices]?.count === RAIL.triangles * 3 &&
    dark.extensions?.KHR_draco_mesh_compression?.bufferView === 476 &&
    j.materials?.[5]?.name === MATERIAL && j.materials[5].normalTexture?.index === 6 &&
    j.materials[5].pbrMetallicRoughness?.metallicRoughnessTexture?.index === 8,
    'Boundary.031 source receiver changed');
  const pmrem = scene.environment;
  activeFrame.add(root);
  try {
    const object = await parser.getDependency('node', RAIL.node);
    guard(T, root, signal, isCurrent);
    need(scene.environment === pmrem && object?.parent === root && object.userData?.sourceId === RAIL.sourceId,
      'Boundary.031 was removed or replaced');
    const slots = object.children.filter(child => child.isMesh);
    const rail = slots.find(child => parser.associations.get(child)?.primitives === 1);
    const bronze = slots.find(child => parser.associations.get(child)?.primitives === 0);
    const stock = rail?.material;
    need(slots.length === 2 && bronze?.material?.name === j.materials[1].name &&
      rail?.geometry.index?.count === 216 && stock?.isMeshStandardMaterial && stock.name === MATERIAL &&
      stock.transparent === false && stock.envMap == null && stock.metalness > 0.84 &&
      stock.normalMap?.colorSpace === T.NoColorSpace &&
      stock.roughnessMap?.colorSpace === T.NoColorSpace && stock.roughnessMap === stock.metalnessMap,
      'runtime dark and companion material bindings changed');
    const uniform = { value: broadening };
    const treated = isolateRadiance(T, stock, uniform);
    let disposed = false;
    function setEnabled(on) {
      need(!disposed && isCurrent() && !signal?.aborted && scene.environment === pmrem &&
        (rail.material === stock || rail.material === treated), 'lost material ownership');
      rail.material = on ? treated : stock;
    }
    function dispose() {
      if (disposed) return;
      disposed = true;
      signal?.removeEventListener('abort', dispose);
      if (rail.material === treated) rail.material = stock;
      treated.dispose();
      activeFrame.delete(root);
    }
    setEnabled(enabled);
    signal?.addEventListener('abort', dispose, { once:true });
    return Object.freeze({
      setEnabled,
      setBroadening(value) {
        need(!disposed, 'disposed frame lease');
        verifyBroadening(value);
        uniform.value = value;
      },
      report() {
        return {receiver:RAIL, broadening:uniform.value, enabled:rail.material === treated, disposed};
      },
      dispose,
    });
  } catch (error) {
    activeFrame.delete(root);
    throw error;
  }
}

