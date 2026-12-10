import {R10_PIN} from '../r10-asset-pin.mjs?v=r12-assets';

// Calibrated from the decoded original blades and printed XII at each mounted axle.
const GARAGES = {
 'garage-left':{
  frame:['gl-host','n647'],pivot:[-.0021257069643765077,.01869293904304189,.8877383471464996],
  hands:[
   ['n645','minute',308.496195,230,'46a62f3b6bc40a9784b11d32b3eda13763c4eb0e30408e0845ec80371142b1f3'],
   ['n646','hour',349.623393,231,'f08b2a3cce0b22aa41ad319952481763a216312507b7d2dd5443cfae561e3a3d'],
   ['n648','second',212.267120,233,'ab137c8531aa56f2cc35eeff19ba312a49628d6961d09d4fb759f2bf86d6ade6'],
  ],
 },
 'garage-right':{
  frame:['n335','n306','n333'],pivot:null,
  hands:[
   ['n303','second',212.254247,316,'2e2ad6aee2b26b904f4c92eaa3dc3cabf0523ba02320cd92eaa9b1829b46c475'],
   ['n304','minute',308.650849,317,'b5af67202c5a4bed7f53c0e69640f5b51ac35e26fc78a93ca0a16af9ff196b17'],
   ['n305','hour',349.619699,318,'2d688932e3dbc45640f2e4a5b1a144bf4387b625961730b63d9e4edcc51c4d61'],
  ],
 },
};

export function localHandAngles(date) {
 const seconds = date.getSeconds()+date.getMilliseconds()/1000;
 const minutes = date.getMinutes()+seconds/60;
 const hours = date.getHours()%12+minutes/60;
 return {second:6*seconds,minute:6*minutes,hour:30*hours};
}

export async function bindRealtimeGarageClock({
 T,wall,node,verifiedAssetSHA256,readBufferView,occupied,isCurrent,signal,clockNow=()=>new Date(),
}) {
 const pin=GARAGES[wall];
 if(!pin||verifiedAssetSHA256!==R10_PIN.sha256||typeof readBufferView!=='function'||
    signal?.aborted||!isCurrent()||[...pin.frame,...pin.hands.map(hand=>hand[0])].some(id=>occupied.has(id)))return null;
 const [parent]=await Promise.all(pin.frame.map(id=>node(id)));
 const bindings=await Promise.all(pin.hands.map(async ([id,role,phase,view,expectedSHA])=>{
  const hand=await node(id);
  if(hand.parent!==parent||!hand.visible||!hand.matrixAutoUpdate||!hand.isMesh||hand.isInstancedMesh||
     !hand.geometry.index||!hand.geometry.attributes.position)throw Error('Clock hand receiver changed '+id);
  const buffer=await readBufferView(view);
  const digest=[...new Uint8Array(await crypto.subtle.digest('SHA-256',buffer))]
   .map(byte=>byte.toString(16).padStart(2,'0')).join('');
  if(digest!==expectedSHA)throw Error('Clock hand geometry changed '+id);
  return {id,role,phase,hand,restP:hand.position.clone(),restQ:hand.quaternion.clone()};
 }));
 if(signal?.aborted||!isCurrent())return null;
 const pivot=pin.pivot?new T.Vector3().fromArray(pin.pivot):null;
 const axis=new T.Vector3(0,1,0);
 const rotation=new T.Quaternion();
 let last=null,angles=null,closed=false;
 function update() {
  if(closed||signal?.aborted||!isCurrent())return;
  const now=clockNow();
  const millis=now?.getTime();
  if(!Number.isFinite(millis)||millis===last)return;
  last=millis;
  angles=localHandAngles(now);
  for(const b of bindings){
   rotation.setFromAxisAngle(axis,T.MathUtils.degToRad(b.phase-angles[b.role]));
   b.hand.quaternion.copy(b.restQ).premultiply(rotation).normalize();
   if(pivot)b.hand.position.copy(b.restP).sub(pivot).applyQuaternion(rotation).add(pivot);
  }
 }
 update();
 return Object.freeze({
  owners:Object.freeze(bindings.map(b=>b.id)),
  update,
  report:()=>({source:'local-device-time',hands:bindings.map(({id,role})=>({id,role})),angles}),
  dispose(){
   if(closed)return;
   closed=true;
   for(const b of bindings){b.hand.position.copy(b.restP);b.hand.quaternion.copy(b.restQ);}
  },
 });
}
