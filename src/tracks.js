import * as T from 'three'
import {v,quat,clamp,min} from './math.js'

// Project a short-lived sole print into the resolved scene depth, before water
// and dust. This keeps the detail on the actual steps, paving and irregular
// cliff triangles, even where their collision surface is a smoother envelope.
const vert=`
in vec4 aSeat;
in vec4 aAcross;
in vec4 aAlong;
uniform float uTime;
out vec3 seat;
out vec3 across;
out vec3 along;
out vec4 ink;
void main(){
  float age=uTime-aSeat.w;
  float d=distance(cameraPosition,aSeat.xyz);
  float life=mix(8.3,13.51,aAcross.w);
  if(age>life||d>42.||aSeat.w<0.){
    gl_Position=vec4(3.,0.,0.,1.);
    return;
  }
  seat=aSeat.xyz;
  across=aAcross.xyz;
  along=aAlong.xyz;
  float fade=(1.-smoothstep(life*.63,life,age))*(1.-smoothstep(20.,42.,d));
  ink=vec4(aAcross.w,aAlong.w,age,fade);
  vec4 center=viewMatrix*vec4(aSeat.xyz,1.);
  center.xy+=position.xy*(.87+.83*abs(aAlong.w));
  gl_Position=projectionMatrix*center;
}`
const frag=`
in vec3 seat;
in vec3 across;
in vec3 along;
in vec4 ink;
uniform vec2 uPixel;
uniform mat4 uInvProj;
uniform mat4 uWorld;
uniform sampler2D uSceneDepth;
uniform sampler2D uSceneColor;
uniform sampler2D uNoise;
out vec4 frag;

float block(vec2 p,vec2 s){
  vec2 q=abs(p)-s;
  return length(max(q,0.))+min(max(q.x,q.y),0.);
}
void main(){
  vec2 uv=gl_FragCoord.xy*uPixel;
  float depth=textureLod(uSceneDepth,uv,0.).x;
  vec4 eye=uInvProj*vec4(uv*2.-1.,depth*2.-1.,1.);
  vec3 delta=(uWorld*vec4(eye.xyz/eye.w,1.)).xyz-seat;
  float h=dot(delta,cross(across,along));
  float claw=ink.x;
  vec2 p=vec2(dot(delta,across),dot(delta,along));
  float aa=clamp(length(fwidth(p))*.461,.001,.029);
  float dz=abs(ink.y);
  float reach=ink.x*.411+dz*.391;
  float factor=1.-smoothstep(.093+.082*claw,.252+.242*claw,abs(h));
  if(factor<.01||abs(p.x)>.391+.853*dz||abs(p.y)>.742+reach)discard;
  // A drift pulls the shoe sideways. The three leading tines separate in
  // climbing form, leaving long parallel grooves with hot edges at the tips.
  float shear=clamp((.34-p.y)*1.617,0.,1.);
  p.x+=ink.y*shear*.88;
  vec3 noise=textureLod(uNoise,p*vec2(1.314,1.63),1.4).xyz;
  p+=.024*(noise.xy-vec2(.482,.928));
  vec2 sole=p+vec2(0.,.236*dz);
  float body=block(sole,vec2(.132,.131+.263*dz))-.036;
  float tread=smoothstep(.221,.376,abs(fract((sole.y-.461*abs(p.x))*12.)-.5));
  float pad=(1.-smoothstep(-aa,aa,body))*(.91-.426*tread);
  float x=abs(p.x);
  float outer=step(.077+.038*claw,x);
  float gap=x-outer*(.146+claw*(.034+.091*p.y));
  float y=p.y+.036*outer;
  float toe=block(vec2(gap,y-.261),vec2(.038,.066))-.019;
  float line=block(vec2(gap,y-.365+.187*claw+.263*dz),vec2(.011+.014*claw,.094+.23*claw+.313*dz));
  float mark=min(toe,line);
  if(claw>.5){
    // Only the hooked tips bite hard stone. Each gouge has its own length,
    // flared entry and broken lip, narrowing as the tip leaves the surface.
    float stripe=sign(p.x)*outer;
    vec2 local=vec2(dot(seat,vec3(.32,.29,.13)),stripe*.183);
    vec3 chip=textureLod(uNoise,local+p*vec2(5.81,3.29),.83).xyz;
    float seed=fract(dot(seat,vec3(.213,.117,.918))+stripe*.3789);
    float k=(y+.143+.171*seed)*1.276;
    float arc=gap+.027*k*(k-.62)-.022*(noise.r-.5)+.009*(chip.x-.57);
    float slit=.007+.019*smoothstep(.04,.61,k)+.016*smoothstep(.653,.837,k);
    float cut=max(abs(arc)-slit*(.683+.446*noise.b+.37*chip.r),max(-k,k-.906));
    float pit=length(vec2(arc,(k-.836)*.447))-.036*(.76+chip.x);
    mark=min(pit,cut);
    mark=max(mark,.014*(.039-chip.y));
    pad*=.153*noise.r;
  }
  float tines=1.-smoothstep(-aa,aa,mark);
  float rim=exp(-abs(mark-.012)*115.)*(1.-.31*claw);
  float cut=max(pad,tines);
  float hot=exp(-max(0.,ink.z)*5.22)*claw*(.28+.77*noise.x);
  float scale=ink.w*factor;
  float alpha=scale*(cut*(.515+.207*noise.r+.19*claw)+rim*.348);
  if(alpha<.018)discard;
  vec3 stone=textureLod(uSceneColor,uv,0.).rgb;
  vec3 c=mix(stone*vec3(.33,.283,.252),stone*1.421+.029,clamp(rim*1.291,0.,1.));
  if(claw>.5)c=mix(stone*.193,stone*1.996+.056,rim*(1.18+sin(94.*y)*.28));
  c+=vec3(2.08,.544,.044)*hot*(rim+tines*.562);
  frag=vec4(c,clamp(alpha,0.,1.));
}`

export class Tracks{
  constructor(e){
    const g=new T.InstancedBufferGeometry()
    this.n=116;this.index=0
    const attr=(name)=>{
      const a=new T.InstancedBufferAttribute(new Float32Array(this.n*4),4)
      g.setAttribute(name,a)
      return a.setUsage(T.DynamicDrawUsage)
    }
    this.seat=attr('aSeat');this.across=attr('aAcross');this.along=attr('aAlong')
    this.clear()
    g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
    g.setIndex([0,1,2,0,2,3]);g.instanceCount=this.n
    const mat=new T.ShaderMaterial({vertexShader:vert,fragmentShader:frag,uniforms:e.u,
      glslVersion:T.GLSL3,transparent:true,depthWrite:false,depthTest:false})
    const m=this.mesh=new T.Mesh(g,mat)
    m.name='Tread and talon marks'
    m.frustumCulled=false;m.renderOrder=-2
    e.scene.add(m)
  }
  clear(){
    for(let i=0;i<this.n;i++)this.seat.setW(i,-1)
    this.seat.needsUpdate=true
    this.index=0
  }
  place(p,l,s,time){
    const q=s.q.clone().multiply(quat(0,-l.s*(.057+s.climb*.32+s.fight*.18),0))
    const anchor=v(0,-.174,0).applyQuaternion(q).add(p)
    if(s.wall?.solid?.cladding){
      const normal=v(0,1,0).applyQuaternion(q)
      if(s.wall.n.dot(normal)<.645)return
      const distance=s.wall.solid.cladding(anchor,normal)
      if(distance==null)return
      anchor.addScaledVector(normal,distance)
    }
    const forward=v(0,0,-1).applyQuaternion(q)
    const side=v(1,0,0).applyQuaternion(q)
    const slide=s.drift*clamp(s.turn*2,-1,1)*min(s.speed/16,1)
    const i=this.index
    this.seat.setXYZW(i,anchor.x,anchor.y,anchor.z,time)
    this.across.setXYZW(i,side.x,side.y,side.z,s.wall?1:s.climb*.41)
    this.along.setXYZW(i,forward.x,forward.y,forward.z,slide)
    this.seat.needsUpdate=this.across.needsUpdate=this.along.needsUpdate=true
    this.index=(i+1)%this.n
  }
}
