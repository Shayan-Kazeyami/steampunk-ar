// Original retained V17 steam shader/kernel, without unused spark allocation.
function transformRun(vertices,start,n,frame,x0,y0,z0){
  const [x,y,z]=frame.origin,[a,b,c]=frame.basis,k=frame.scale;
  for(let i=start;i<start+n*3;i+=3){
    const dx=(vertices[i]-x0)*k,dy=(vertices[i+1]-y0)*k,dz=(vertices[i+2]-z0)*k;
    vertices[i]=x+dx*a[0]+dy*b[0]+dz*c[0];
    vertices[i+1]=y+dx*a[1]+dy*b[1]+dz*c[1];
    vertices[i+2]=z+dx*a[2]+dy*b[2]+dz*c[2];
  }
}
const X=[["right",[.30932679772377014,-.017052168026566505,.23791805654764175],[[77301,78828],[79660,79664],[79672,79723],[229944,231442],[232309,232318],[232326,232383]],1],["left",[-.3791047930717468,-.2655700147151947,.24272846430540085],[[82981,84528],[85353,85359],[85369,85420],[235736,237216],[238082,238090],[238094,238150]],-1]];

function steam(e,r,frames){
var _=new Float32Array(192),v=new Float32Array(64),y=new Float32Array(64),w=new e.BufferGeometry;w.setAttribute("position",new e.BufferAttribute(_,3).setUsage(e.DynamicDrawUsage)),w.setAttribute("puffFade",new e.BufferAttribute(v,1).setUsage(e.DynamicDrawUsage)),w.setAttribute("puffSize",new e.BufferAttribute(y,1).setUsage(e.DynamicDrawUsage));var x=new e.ShaderMaterial({transparent:!0,depthTest:!0,depthWrite:!1,uniforms:{viewportHeight:{value:720}},vertexShader:"attribute float puffFade; attribute float puffSize; uniform float viewportHeight; varying float a;\n    void main(){a=puffFade;vec4 mv=modelViewMatrix*vec4(position,1.0);gl_Position=projectionMatrix*mv;\n    float modelScale=length(modelViewMatrix[0].xyz);gl_PointSize=clamp(puffSize*viewportHeight*projectionMatrix[1][1]*modelScale/max(.06,-2.0*mv.z),2.0,54.0);}",fragmentShader:"varying float a;void main(){vec2 q=gl_PointCoord*2.0-1.0;\n    float r=dot(q,q);float alpha=a*exp(-3.9*r)*(1.0-smoothstep(.5,1.0,r));if(alpha<.004)discard;\n    gl_FragColor=vec4(.87,.88,.87,alpha);}"}),S=new e.Points(w,x);S.name="Valve 020 seam steam simulation",S.frustumCulled=!1,S.visible=!1,S.renderOrder=6,r.add(S),S.onBeforeRender=function(e){return x.uniforms.viewportHeight.value=e.domElement.height};
 const updatePoints=function(e,r){for(var t=r.map(function(r,t){return r>=0&&r<2.95?r:0===t?e%5.1:(e+2.9)%7.3}),n=!1,a=0;a<64;a++){var o=a<38;if(!frames[o?0:1]){v[a]=0;continue;}var i=o?a:a-38,s=t[o?0:1]-.033*i,l=s/(o?1.84:1.64),u=2.39996*i,c=1-Math.exp(3.7*-s);if(l<=0||l>=1)v[a]=0;else{n=!0;var d=.024*l,f=l*l*(3-2*l),g=f*(.014*Math.sin(6.2*s+u)+.007*Math.sin(13.4*s-.75*u)),p=f*(.009*Math.sin(5.5*s-u)+.004*Math.cos(11.1*s+.54*u)),m=f*(.012*Math.cos(5.1*s+u)+.005*Math.sin(14.2*s+u));_.set([(o?.324:-.3654)+(o?.069:-.048)*c+Math.cos(u)*d+g,(o?-.0168:-.2653)+.092*l*l+Math.sin(u)*d+p,(o?.183:.185)+.037*c+Math.sin(1.41*u)*d+m],3*a),transformRun(_,3*a,1,frames[o?0:1],o?.324:-.3654,o?-.0168:-.2653,o?.183:.185),v[a]=(r[o?0:1]<2.65?.72:.29)*Math.min(1,14*l)*Math.pow(1-l,1.55),y[a]=(.014+.108*l)*frames[o?0:1].scale}}S.visible=n;for(var h=0,b=Object.values(w.attributes);h<b.length;h++)b[h].needsUpdate=!0};
 let start=null;let A=[-Infinity,-Infinity], E=[3.4,7.5], last=-Infinity, turns=[0,0], angles=[0,0], lift=[0,0];
 function reset(){start=null;last=-Infinity;A=[-Infinity,-Infinity];E=[3.4,7.5];angles=[0,0];lift=[0,0];S.visible=false;v.fill(0);}
 function turn(name,now){
  if(start===null||!Number.isFinite(now))return false;
  let fired=false;X.forEach(([id],i)=>{if(frames[i]&&(!name||name===id)&&now-A[i]>2.4){A[i]=now;turns[i]++;fired=true;}});return fired;
 }
 function update(now,tracked=true){
  if(!tracked||!Number.isFinite(now)){reset();return;}
  if(start===null||now<last){reset();start=now;}last=now;
  const u=now-start;for(let i=0;i<2;i++)if(u>=E[i]){if(now-A[i]>5){A[i]=now;turns[i]++;}E[i]=u+(i===0?9.4:11.2);}
  const age=A.map(t=>now-t);
  X.forEach(([, ,,sign],i)=>{const n=age[i]/2.4,a=sign*(.36*Math.sin(u*(i===0?1.45:1.13)+1.4*i)+.08*Math.sin(.73*u+.6*i)),w=n>=0&&n<1?Math.sin(n*Math.PI)**2:0;angles[i]=a*(1-w)+sign*Math.PI*.56*w;
  const t=age[i];lift[i]=1.12*(t>=0&&t<4.3?(1-Math.exp(-6*t))*Math.exp(-1.18*Math.max(0,t-.92)):0)+.012*Math.sin(1.2*u+1.9*i);});
  updatePoints(u,age);
 }
 return {update,turn,reset,count:()=>S.visible?v.reduce((n,a)=>n+(a>0),0):0,
  status:()=>({turns:turns.slice(),ages:A.map(x=>last-x).map(x=>Number.isFinite(x)?x:null),angles:angles.slice(),lift:lift.slice()}),
  dispose(){S.removeFromParent();w.dispose();x.dispose();}};
}


export {steam};
