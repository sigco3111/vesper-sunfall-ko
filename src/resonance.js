import * as T from 'three'
import {lightGuides} from './levitation.js'
import {v,PI,sin,cos,smooth,exp,max} from './math.js'

// Project the meridian's scales onto a shallow rippling surface. Units are metres.
// The three fixed indices also mark the ends of the restored canals of light.
const dialVertex=`
out vec2 plane;
out vec3 point;
uniform float uTime;
uniform float uWake;
void main(){
  vec3 p=position;
  plane=p.xy;
  float r=length(p.xy);
  float w=clamp(1.-r/62.,0.,1.);
  p.z+=w*w*(sin(.29*r-2.4*uTime)*2.4-9.)*uWake;
  point=(modelMatrix*vec4(p,1.)).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
}`
const dialFragment=`
in vec2 plane;
in vec3 point;
uniform float uTime;
uniform float uWake;
uniform vec3 uTuned;
uniform sampler2D uNoise;
out vec4 frag;
const float TAU=6.2831853;
float filament(float d,float width,float aa){
  return (1.-smoothstep(max(0.,width-aa),width+aa,abs(d)))*min(1.,width/max(aa,.001));
}
float notches(float a,float n){
  return abs(fract(a*n+.5)-.5)/n;
}
void main(){
  float r=length(plane);
  float f=length(fwidth(plane))*.61+.003;
  float phi=atan(plane.y,plane.x);
  float a=phi/TAU;
  float x=a-.25;
  float arc=notches(x,3.);
  float sector=x>.16667?uTuned.y:x<-.16667&&x>-.5?uTuned.z:x<=-.5?uTuned.y:uTuned.x;
  float gate=smoothstep(0.,1.,uWake);
  float lit=(1.-smoothstep(.149,.1667,arc))*sector;
  float dist=distance(cameraPosition,point);
  float fade=smoothstep(.35,5.,dist)*exp(-.00173*dist);
  float t=uTime;
  vec2 dir=plane/max(.001,r);
  float m=texture(uNoise,dir*.127+vec2(r*.0013-t*.011,t*.008)).z;
  float stria=texture(uNoise,dir*.93+vec2(.004*t,-.012*t)).z;
  float rays=pow(.17+.76*stria,11.);
  float foam=pow(clamp(.27+.67*texture(uNoise,plane*.0133+dir*.173-t*.013).x,0.,1.),3.);
  vec3 fire=vec3(2.23,1.077,.292);
  vec3 cloud=vec3(.071,.736,1.05);
  vec3 white=vec3(2.16,1.797,.991);
  vec3 energy=vec3(0.);
  // Three calibrated lengths of interrupted alloy track recharge separately.
  float rail=filament(r-61.29,.159,f)+.42*filament(r-58.97,.097,f);
  float bar=filament(notches(x,144.)*r*TAU,.126,f);
  rail+=bar*(1.-smoothstep(.32,1.13,abs(r-60.34)));
  energy+=lit*(rail*white+fire*exp(-abs(r-60.5)*.468)*.206);
  float index=abs(arc*TAU*55.)*.93+abs(r-55.22)*.583;
  energy+=sector*(2.36*white*filament(index-2.29,.167,f)+fire*exp(-index*.94));
  // A revolving procession of incised hour marks and a counter-rotating vernier.
  float angle=a-.0149*t;
  float radius=51.82-5.7*(1.-gate);
  float notch=notches(angle,60.)*r*TAU;
  float major=notches(angle,12.)*r*TAU;
  float mark=filament(notch,.126,f)*filament(r-radius,.711,f);
  mark+=filament(major,.134,f)*filament(r-radius+.143,2.6,f);
  float scale=filament(r-radius-1.17,.18,f)+filament(r-radius+1.261,.067,f)+mark;
  float wedge=notches(a+.007*t,12.);
  scale+=smoothstep(.005,.008,wedge)*filament(r-radius+4.47,.085,f);
  float gem=abs(wedge*TAU*radius)+abs(r-radius+4.47);
  scale+=filament(gem-1.331,.146,f)+filament(gem,.442,f);
  energy+=gate*(cloud*scale*1.02+white*filament(r-radius-1.79,.092,f));
  float wave=cos((r*.514+2.*t)+m*1.61);
  float veil=smoothstep(5.,54.,r)*(1.-smoothstep(55.,61.,r));
  energy+=gate*veil*(cloud*(.056+.163*foam+.224*rays+.037*wave)+fire*(.053+.131*m)*rays);
  float d=abs(r-radius);
  energy+=gate*(fire*(.206*exp(-d*.279)+rays*exp(-d*.082))*smoothstep(18.,48.,r)
             +cloud*(.117+.257*foam)*exp(-abs(r-42.)*.157));
  float ripple=fract(t*.194);
  energy+=gate*cloud*filament((52.-r)-ripple*46.,.334,f)*.181*(1.-ripple);
  energy*=fade*(1.-smoothstep(63.,76.,r));
  frag=vec4(energy,1.);
}`

// Each stream is a pair of smooth banks around a cubic curve. Extrude in the
// viewing plane for a consistent luminous filament at different distances.
const streamVertex=`
uniform vec3 uStart;
uniform vec3 uBend;
uniform vec3 uEnd;
out vec2 st;
out float depth;
void main(){
  float t=uv.y;
  float k=1.-t;
  vec3 a=uStart;
  vec3 b=a+vec3(0.,68.,0.);
  vec3 c=uBend,d=uEnd;
  vec3 p=k*k*k*a+3.*k*k*t*b+3.*k*t*t*c+t*t*t*d;
  vec3 tangent=normalize(k*k*(b-a)+2.*k*t*(c-b)+t*t*(d-c));
  vec3 side=normalize(cross(tangent,cameraPosition-p));
  st=vec2(2.*uv.x-1.,t);
  depth=distance(p,cameraPosition);
  p+=side*st.x*3.1;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`
const streamFragment=`
uniform float uTime;
uniform float uLevel;
in vec2 st;
in float depth;
out vec4 frag;
void main(){
  float a=abs(st.x);
  float f=fwidth(st.x)*.72+.011;
  float k=sin(st.y*6.283185*6.-uTime*3.7);
  float wave=exp(-10.*abs(fract(.7+st.y*1.99-.41*uTime)-.5));
  float core=(1.-smoothstep(.022,.047+f,a))*min(1.,.064/f);
  float braid=exp(-abs(a-abs(k)*.114)*52.);
  float fade=(1.-smoothstep(-.12,0.,st.y-uLevel*1.124))*uLevel;
  vec3 gold=vec3(2.71,1.56,.433);
  vec3 c=gold*(.94*core+.076*exp(-a*4.72)+.28*braid);
  c+=vec3(.416,1.227,1.71)*exp(-a*4.5)*wave;
  frag=vec4(c*fade*(.726+wave)*smoothstep(.08,3.41,depth)*exp(-.00287*depth),1.);
}`

export function resonance(e,env){
  const {origin,rotation}=env.gate
  function add(name,geometry,vertexShader,fragmentShader,uniforms){
    const mat=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,glslVersion:T.GLSL3,transparent:true,
      depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending})
    mat.forceSinglePass=true
    const m=new T.Mesh(geometry,mat)
    m.name=name;m.renderOrder=6
    e.scene.add(m)
    return m
  }
  const shared={uTime:e.u.uTime,uNoise:e.u.uNoise}
  const tuning={uWake:{value:0},uTuned:e.u.uTuned}
  const disc=add('The renewed meridian',new T.PlaneGeometry(154,154,42,42),dialVertex,dialFragment,{...shared,...tuning})
  disc.position.copy(origin);disc.quaternion.copy(rotation)
  const channels=env.sites.map((s,i)=>{
    let theta=PI*.5+i*PI*2/3
    let end=v(60.18*cos(theta),60.18*sin(theta),2.49).applyQuaternion(rotation).add(origin)
    const bend=end.clone().add(v([14,-29,31][i],[11,53,46][i],[68,18,27][i]))
    const u={...shared,uStart:{value:s.eye.position},uEnd:{value:end},uBend:{value:bend},uLevel:{value:0}}
    const stream=add('A channel of light',new T.PlaneGeometry(1,1,1,94),streamVertex,streamFragment,u)
    stream.frustumCulled=false
    const project=lightGuides(add,s,u)
    return {stream,u,s,project}
  })
  return game=>{
    const elapsed=game.wonTime>0?game.clock-game.wonTime:100
    const flare=smooth(0,.22,elapsed)*exp(-max(0,elapsed-.22)*1.936)
    e.u.uDawn.value=flare
    const night=game.victory?smooth(.266,5.632,elapsed):0
    e.light(e.sky===0?night:e.sky===2?1:0)
    tuning.uWake.value=game.gateCharge
    disc.visible=game.progress!==0
    channels.forEach(({s,stream,u,project},i)=>{
      project()
      tuning.uTuned.value.setComponent(i,s.energy)
      stream.visible=s.energy>.023
      u.uLevel.value=s.energy
    })
  }
}
