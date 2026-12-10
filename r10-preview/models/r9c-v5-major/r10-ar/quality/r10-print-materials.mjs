import {R10_LINEAGE} from '../r10-asset-pin.mjs?v=r12-assets';

const brick = {
  driveway: [184, 30, 'n18770'], house: [6748, 375, 'n5116'],
  'left-side': [6909, 394, 'n11193'], 'right-side': [7985, 589, 'n16903'],
};
const lenses = {
  driveway: [[253,36,'n18838/i0'],[254,36,'n18838/i1'],[255,36,'n18838/i2'],[256,36,'n18838/i3']],
  'left-side': [[6753,379,'n5123'],[6754,379,'n5124'],[6755,379,'n5125'],[6756,379,'n5126']],
  'right-side': [[7967,583,'n11222'],[7968,583,'n11223'],[7969,583,'n11224']],
};
const lowerRight = [[4964,320,'n441',0,32], [4965,321,'n442',0,5],
  [4968,324,'n445',0,5], [4968,324,'n445',2,32]];

function fail(ok, message) {
  if (!ok) throw Error(message);
}

export async function mountPrintMaterials({T, gltf, wall, assetSHA256, isCurrent}) {
  fail(T.REVISION === '158' && assetSHA256 === R10_LINEAGE.assetSHA256 &&
    gltf.scene.children[0]?.userData.wall === wall, 'Print comparison model admission changed.');
  const parser = gltf.parser;
  const changes = [];
  const shared = new Map();
  const stock = (index) => parser.json.materials[index]?.name;
  const tint = (red, green, blue) => new T.Color().setRGB(red, green, blue, T.LinearSRGBColorSpace);

  async function receiver(row) {
    const [node, mesh, source, slot, expected] = row;
    const def = parser.json.nodes[node];
    const primitives = parser.json.meshes[mesh]?.primitives;
    fail(def?.mesh === mesh && def.extras?.sourceId === source && primitives?.[slot]?.material === expected,
      'Print material source placement changed.');
    const object = await parser.getDependency('node', node);
    const draw = primitives.length === 1 ? object : object.children.find(child =>
      parser.associations.get(child)?.primitives === slot);
    fail(draw?.isMesh && draw.material?.name === stock(expected),
      'Print material could not resolve its Three.js primitive.');
    return draw;
  }

  function amend(draw, role, update) {
    let map = shared.get(draw.material);
    if (!map) shared.set(draw.material, map = new Map());
    let replacement = map.get(role);
    if (!replacement) {
      replacement = draw.material.clone();
      update(replacement);
      map.set(role, replacement);
    }
    changes.push({draw, original: draw.material, replacement, role});
  }

  try {
    if (brick[wall]) {
      let expected = 15;
      if (wall === 'left-side') {
        expected = 48;
        const selected = parser.json.materials[expected];
        const pbr = selected?.pbrMetallicRoughness;
        const textureDefs = [pbr?.baseColorTexture,pbr?.metallicRoughnessTexture,selected?.normalTexture];
        fail(selected?.name === 'Brick02 | Left Side 1.12x repeat' &&
          textureDefs.every((texture,i) => texture?.index === [29,30,28][i] &&
            texture.extensions?.KHR_texture_transform?.scale?.length === 2 &&
            texture.extensions.KHR_texture_transform.scale.every(v => v === 1.12)),
          'V5 Left Side brick source maps or repeat changed.');
      }
      const draw = await receiver([...brick[wall], 0, expected]);
      fail(draw.material.isMeshPhysicalMaterial && draw.material.map?.colorSpace === T.SRGBColorSpace &&
        draw.material.normalMap?.colorSpace === T.NoColorSpace, 'Brick02 texture color space changed.');
      amend(draw, 'brick', material => {
        material.color.multiply(tint(.55, .39, .30));
        material.sheen = .06;
      });
    }
    for (const row of lenses[wall] ?? []) {
      const slot = wall === 'right-side' ? 0 : 1;
      const draw = await receiver([...row, slot, 19]);
      fail(draw.material.transparent && draw.material.emissive?.isColor, 'Lamp lens is no longer blended.');
      amend(draw, 'lamp lenses', material => {
        material.emissive.setRGB(1, .48, .10, T.LinearSRGBColorSpace);
        material.emissiveIntensity = .67;
      });
    }
    if (wall === 'right-side') {
      const bell = await receiver([7964,580,'n16901',0,44]);
      amend(bell, 'dark doorbell core', material => {
        material.color.copy(tint(.021,.013,.008));
        material.metalness=.65;
        material.roughness=.55;
      });
      const returns = await receiver([7986,590,'n11195',0,4]);
      amend(returns, 'dark perimeter return', material => {
        material.color.copy(tint(.017292,.01033,.006808));
        material.metalness=.78;
        material.roughness=.68;
      });
    }
    if (wall === 'garage-right') {
      const upper = await receiver([4231,272,'n246',0,32]);
      fail(upper.material.map?.colorSpace === T.SRGBColorSpace, 'Garage top-plate color map changed.');
      amend(upper, 'garage upper plate', material => {
        material.color.multiply(tint(.57,.50,.46));
        material.specularColor?.multiplyScalar(.75);
        material.normalScale?.multiplyScalar(.72);
      });
      for (const row of lowerRight) {
        const draw = await receiver(row);
        fail(draw.material.map?.colorSpace === T.SRGBColorSpace, 'Garage backing color map changed.');
        amend(draw, 'garage backing fill', material => {
          material.emissiveMap = material.map;
          material.emissive.setRGB(.76,.91,1.10,T.LinearSRGBColorSpace);
          material.emissiveIntensity = 1;
        });
      }
    }
    if (!isCurrent()) return null;
    for (const row of changes) row.draw.material = row.replacement;
  } finally {
    if (!changes.every(row => row.draw.material === row.replacement)) {
      for (const map of shared.values()) for (const material of map.values()) material.dispose();
    }
  }
  let active = true;
  return Object.freeze({
    report: () => ({scopedMaterials: changes.map(row => row.role)}),
    dispose() {
      if (!active) return;
      active = false;
      for (const row of changes) if (row.draw.material === row.replacement) row.draw.material = row.original;
      for (const map of shared.values()) for (const material of map.values()) material.dispose();
    },
  });
}

