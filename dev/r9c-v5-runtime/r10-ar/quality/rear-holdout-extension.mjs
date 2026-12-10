const REAR = Object.freeze({
  driveway:{stock:-.002108613960444927,target:-.03260454982657363,edgeCount:4},
  house:{stock:-.007492762058973312,target:-.05539886252401332,edgeCount:8},
});

// Continue the verified shell from its rear outline only. The existing front and side triangles retain their buffers.
export function extendAuthoredRearHoldout(T,geometry,wall) {
  const fit = REAR[wall];
  const source = geometry.attributes.position;
  const index = geometry.index?.array;
  if (!fit || source.itemSize !== 3 || !index || geometry.groups.length ||
      Object.keys(geometry.morphAttributes).length) throw Error('Unsupported authored rear shell');

  const onRear = i => Math.abs(source.getZ(i)-fit.stock) < 2e-7;
  const edges = [];
  for (let i=0; i<index.length; i+=3) {
    for (let j=0; j<3; j++) {
      const a=index[i+j],b=index[i+(j+1)%3];
      if (onRear(a) && onRear(b)) edges.push([a,b]);
    }
  }
  const rearList=[...new Set(edges.flat())];
  if (edges.length !== fit.edgeCount || rearList.length !== 2*fit.edgeCount ||
      edges.some(([a,b]) => Math.hypot(source.getX(a)-source.getX(b),source.getY(a)-source.getY(b)) < 1e-6) ||
      [...Object.values(geometry.attributes)].some(a => a.count !== source.count || a.isInterleavedBufferAttribute)) {
    throw Error('Authored shell rear boundary changed');
  }

  const next=geometry.clone();
  try {
    const rearMap=new Map(rearList.map((i,n)=>[i,source.count+n]));
    for (const [name,attr] of Object.entries(geometry.attributes)) {
      const components=attr.itemSize;
      const values=new attr.array.constructor(attr.array.length+components*rearList.length);
      values.set(attr.array);
      rearList.forEach((i,n)=>values.set(attr.array.subarray(components*i,components*(i+1)),attr.array.length+components*n));
      if (name==='position') rearList.forEach((_,n)=>{values[attr.array.length+3*n+2]=fit.target;});
      const expanded=new T.BufferAttribute(values,components,attr.normalized).setUsage(attr.usage);
      expanded.name=attr.name;
      next.setAttribute(name,expanded);
    }
    const expandedIndex=new index.constructor(index.length+edges.length*6);
    expandedIndex.set(index);
    edges.forEach(([a,b],j)=>{
      const farA=rearMap.get(a),farB=rearMap.get(b);
      expandedIndex.set([b,a,farA,b,farA,farB],index.length+6*j);
    });
    next.setIndex(new T.BufferAttribute(expandedIndex,1));
    next.setDrawRange(0,expandedIndex.length);
    next.computeBoundingBox();
    next.computeBoundingSphere();
    return {geometry:next,sourceRearZ:fit.stock,extendedRearZ:fit.target,addedTriangles:2*edges.length};
  } catch (error) {
    next.dispose();
    throw error;
  }
}
