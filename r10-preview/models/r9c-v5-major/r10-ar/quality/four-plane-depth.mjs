export const HOLDOUT_DEPTH_ORDER = -10020;

export function makeFourPlaneDepth(T,positions,indices,side=T.FrontSide) {
  if (positions.length !== 48 || indices.length !== 24) throw Error('Expected four holdout planes');
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position',new T.BufferAttribute(positions,3));
  geometry.setIndex(new T.BufferAttribute(indices,1));
  geometry.computeBoundingSphere();
  const material = new T.MeshBasicMaterial({
    colorWrite:false,depthWrite:true,depthTest:true,side,toneMapped:false,
  });
  const mesh = new T.Mesh(geometry,material);
  mesh.name = 'Authored wall | Four plane depth only';
  mesh.userData.holdoutPlanes = 4;
  mesh.renderOrder = HOLDOUT_DEPTH_ORDER;
  mesh.raycast = () => {};
  return mesh;
}

export function mountHoldoutWire(T,root,positions) {
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position',new T.BufferAttribute(positions,3));
  const wire = new T.LineSegments(geometry,new T.LineBasicMaterial({
    color:0xffb54a,depthTest:false,depthWrite:false,toneMapped:false,
  }));
  wire.name = 'Authored four-plane holdout outline';
  wire.renderOrder = 20000;
  root.add(wire);
  return wire;
}

export function disposeHoldoutObject(object) {
  if (!object) return;
  object.removeFromParent();
  object.geometry.dispose();
  object.material.dispose();
}
