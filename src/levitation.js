import * as T from 'three'
import {v} from './math.js'

// Attenuated light guides between the eight moving ferrules and the
// lower end of the crystal. Both endpoints follow the physical rig.
const vertex=`
uniform vec3 uTips[8];
uniform vec3 uStart;
uniform float uTime;
out vec2 guide;
out float height;
out float tag;
out float distanceToCamera;
void main(){
   float t=position.y;
   int index=int(position.z);
   tag=position.z;
   vec3 start=uTips[index];
   vec3 end=uStart;
   end.y-=.786;
   height=max(.12,end.y-start.y);
   vec2 delta=start.xz-end.xz;
   float radius=1.-t*t*(3.-2.*t);
   float sweep=.427*sin(t*3.14159265)*smoothstep(.817,6.,height);
   sweep*=.746+.243*sin(uTime*1.83+t*3.086);
   vec3 tangent=normalize(end-start);
   vec3 p=mix(start,end,t);
   p.xz=end.xz+radius*mat2(cos(sweep),sin(sweep),-sin(sweep),cos(sweep))*delta;
   vec3 crossSide=cross(tangent,cameraPosition-p);
   vec3 side=crossSide*inversesqrt(dot(crossSide,crossSide)+.00001);
   guide=vec2(position.x,t);
   distanceToCamera=distance(cameraPosition,p);
   p+=side*position.x*.159;
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`
const fragment=`
uniform float uTime;
uniform float uLevel;
in float height;
in float distanceToCamera;
in float tag;
in vec2 guide;
out vec4 frag;
void main(){
   float t=guide.y;
   float d=abs(guide.x);
   float aa=max(.009,fwidth(guide.x)*.571);
   float phase=t*(height*.652+.104)-uTime*(.531+.136*mod(tag,3.))+tag*.327;
   float wave=exp(-32.*abs(fract(phase)-.5));
   float trace=(1.-smoothstep(.014,.034+aa,d))*.069/(.069+aa);
   float halo=pow(1.-min(1.,d),3.);
   float alpha=1.-smoothstep(23.,74.,distanceToCamera);
   alpha*=smoothstep(.616,2.96,distanceToCamera)*(.176+.228*uLevel);
   float f=(1.-smoothstep(.743,1.,t)*.957);
   vec3 tint=mix(vec3(1.93,.98,.249),vec3(1.091,1.247,.947),uLevel);
   vec3 beam=tint*(trace*(.482+.541*wave)+halo*.053);
   beam+=vec3(1.72,.821,.164)*halo*(wave*.482+exp(-35.*t));
   frag=vec4(beam*f*alpha,1.);
}`

export function lightGuides(add,site,shared){
  const geometry=new T.BufferGeometry(),pos=[],ix=[]
  for(let i=0;i<8;i++)for(let j=0;j<=26;j++){
    const k=pos.length/3
    pos.push(-1,j/26,i,1,j/26,i)
    if(j)ix.push(k-2,k,k-1,k-1,k,k+1)
  }
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geometry.setIndex(ix)
  const tips=site.crown.map(()=>v())
  const draw=add('Optical couplers',geometry,vertex,fragment,{...shared,uTips:{value:tips}})
  draw.frustumCulled=false
  return ()=>{
    for(let j=0;j<8;j++)tips[j].set(0,0,.736).applyMatrix4(site.crown[j].matrixWorld)
  }
}
