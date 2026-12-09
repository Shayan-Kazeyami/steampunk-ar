const isUInt=n=>Number.isSafeInteger(n)&&n>=0;
const bytesOf=a=>a?.array?.byteLength??null;
const ownerOf=a=>a.isInterleavedBufferAttribute?a.data:a;
const MAP_FORMATS={
 R8:1,RG8:2,RGBA8:4,SRGB8_ALPHA8:4, RGB8:3,SRGB8:3,
 R8I:1,RG8I:2,RGBA8I:4,R8UI:1,RG8UI:2,RGBA8UI:4,
 R16F:2,RG16F:4,RGBA16F:8,R32F:4,RG32F:8,RGBA32F:16,
 R16I:2,RG16I:4,RGBA16I:8,R16UI:2,RG16UI:4,RGBA16UI:8,
 R32I:4,RG32I:8,RGBA32I:16,R32UI:4,RG32UI:8,RGBA32UI:16,
 RGBA4:2,RGB5_A1:2,RGB565:2,RGB10_A2:4,R11F_G11F_B10F:4,RGB9_E5:4,
 ALPHA:1,LUMINANCE:1,LUMINANCE_ALPHA:2
};
function uploadFormat(T,tex,isWebGL2){
 if(tex.internalFormat){const name=tex.internalFormat;return MAP_FORMATS[name]?{name,bpp:MAP_FORMATS[name]}:null;}
 const f=tex.format,y=tex.type;
 if(y===T.UnsignedByteType){
  if(f===T.RGBAFormat)return isWebGL2?{name:tex.colorSpace===T.SRGBColorSpace?'SRGB8_ALPHA8':'RGBA8',bpp:4}:{name:'RGBA / UBYTE',bpp:4};
  if(f===T.RedFormat&&isWebGL2)return {name:'R8',bpp:1};
  if(f===T.RGFormat&&isWebGL2)return {name:'RG8',bpp:2};
  if(f===T.AlphaFormat)return {name:'ALPHA / UBYTE',bpp:1};
  if(f===T.LuminanceFormat)return {name:'LUMINANCE / UBYTE',bpp:1};
  if(f===T.LuminanceAlphaFormat)return {name:'LUMINANCE_ALPHA / UBYTE',bpp:2};
 }
 const c=f===T.RGBAFormat?'RGBA':f===T.RedFormat?'R':f===T.RGFormat?'RG':null;
 if(c&&isWebGL2&&(y===T.FloatType||y===T.HalfFloatType)){
  const name=c+(y===T.FloatType?'32F':'16F');return {name,bpp:MAP_FORMATS[name]};
 }
 if(f===T.RGBAFormat&&y===T.UnsignedShort4444Type)return {name:'RGBA4',bpp:2};
 if(f===T.RGBAFormat&&y===T.UnsignedShort5551Type)return {name:'RGB5_A1',bpp:2};
 return null;
}
function keyOf(tex){
 // Same source + upload settings share one allocation in the pinned Three.js r158 WebGLTextures cache.
 return [tex.wrapS,tex.wrapT,tex.wrapR||0,tex.magFilter,tex.minFilter,tex.anisotropy,tex.internalFormat,
    tex.format,tex.type,tex.generateMipmaps,tex.premultiplyAlpha,tex.flipY,tex.unpackAlignment,tex.colorSpace].join();
}
function sizeOf(im){
 const w=Number(im?.naturalWidth||im?.videoWidth||im?.width),h=Number(im?.naturalHeight||im?.videoHeight||im?.height);
 return isUInt(w)&&isUInt(h)&&w>0&&h>0?[w,h]:null;
}
export function estimateTexture2D(T,tex,caps,getHandle=()=>null){
 if(tex.isRenderTargetTexture||tex.isFramebufferTexture||tex.isDepthTexture)return {excluded:true};
 if(tex.isCompressedTexture||tex.isCubeTexture||tex.isData3DTexture||tex.isDataArrayTexture||tex.isVideoTexture)
  return {unsupported:true};
 const f=uploadFormat(T,tex,caps.isWebGL2);
 const original=sizeOf(tex.image??tex.source?.data),max=caps.maxTextureSize;
 if(!f||!original||!isUInt(max)||!max)return {unsupported:true};
 let [w,h]=original;
 if(Math.max(w,h)>max){
  if(tex.isDataTexture)return {unsupported:true};
  const f=max/Math.max(w,h);w=Math.max(1,Math.floor(w*f));h=Math.max(1,Math.floor(h*f));
 }
 const direct=Array.from(tex.mipmaps??[]);
 const levels=[];
 if(direct.length){
   for(const image of direct){
    const s=sizeOf(image);if(!s)return {unsupported:true};
    levels.push(s);
   }
 }else{
  levels.push([w,h]);
  const chain=tex.generateMipmaps&&tex.minFilter!==T.LinearFilter&&tex.minFilter!==T.NearestFilter&&
    (caps.isWebGL2||((w&(w-1))===0&&(h&(h-1))===0));
  if(chain)while(w>1||h>1){w=Math.max(1,Math.floor(w/2));h=Math.max(1,Math.floor(h/2));levels.push([w,h]);}
 }
 return {width:levels[0][0],height:levels[0][1],levels:levels.length,
     originalWidth:original[0],originalHeight:original[1],format:f.name,bytesPerTexel:f.bpp,
     bytes:levels.reduce((n,[x,y])=>n+x*y*f.bpp,0),hasRendererUpload:Boolean(getHandle(tex))};
}
export function measureWallResources(T,renderer,anchor){
 const geometries=new Set(), attributes=new Set(),positions=new Map(),materials=new Set(),textures=new Set();
 const textureSources=new Map(), skeletons=new Set();
 let hasTexture=0,geometryBytes=0,textureBytes=0,unsupportedTextureUnits=0,excludedTextureUnits=0,unsupportedGeometryUnits=0;
 const textureDetails=[];
 function addAttribute(a,position){
  if(!a)return;
  const owner=ownerOf(a),b=bytesOf(owner);
  if(position&&isUInt(a.count))positions.set(owner,Math.max(positions.get(owner)??0,a.count));
  if(attributes.has(owner))return;
  attributes.add(owner);
  if(isUInt(b))geometryBytes+=b;else unsupportedGeometryUnits++;
 }
 anchor.traverseVisible(o=>{
  const g=o.geometry;
  if(g&&o.material){
   if(!geometries.has(g)){
    geometries.add(g);addAttribute(g.index,false);
    for(const [k,a] of Object.entries(g.attributes??{})) addAttribute(a,k==='position');
    // Three's morph-target texture is renderer-owned, not a normal vertex VBO.
    if(Object.values(g.morphAttributes??{}).some(a=>a?.length))unsupportedGeometryUnits++;
   }
   if(o.isInstancedMesh){addAttribute(o.instanceMatrix,false);addAttribute(o.instanceColor,false);}
   for(const m of Array.isArray(o.material)?o.material:[o.material])if(m)materials.add(m);
   if(o.isSkinnedMesh&&o.skeleton)skeletons.add(o.skeleton);
  }
 });
 function readValue(v,depth=0){
  if(v?.isTexture)textures.add(v);
  else if(depth<2&&Array.isArray(v))for(const item of v)readValue(item,depth+1);
 }
 for(const m of materials){
  for(const value of Object.values(m))readValue(value);
  if(m.isShaderMaterial)for(const uni of Object.values(m.uniforms??{}))readValue(uni?.value);
 }
 for(const s of skeletons)readValue(s.boneTexture);
 for(const tex of textures){
  const src=tex.source??tex,key=keyOf(tex),configs=textureSources.get(src)??new Set();
  if(configs.has(key))continue;configs.add(key);textureSources.set(src,configs);
  const d=estimateTexture2D(T,tex,renderer.capabilities,x=>renderer.properties.get(x).__webglTexture);
  if(d.excluded){excludedTextureUnits++;continue;}
  if(d.unsupported){unsupportedTextureUnits++;continue;}
  hasTexture++;textureBytes+=d.bytes;
  textureDetails.push(d);
 }
 const bytes=geometryBytes+textureBytes;
 return {verticesStored:[...positions.values()].reduce((s,n)=>s+n,0),geometryCount:geometries.size,
  geometryBufferCount:attributes.size,geometryBytes,textureCount:hasTexture,textureBytes,estimatedWallResourceBytes:bytes,
  excludedTextureUnits,unsupportedTextureUnits,unsupportedGeometryUnits,textureDetails};
}
export function currentSubmission(renderer){
 const {frame,calls,triangles,lines,points}=renderer.info.render;
 return {frame,calls,triangles,lines,points,vertexReferences:triangles*3+lines*2+points};
}
