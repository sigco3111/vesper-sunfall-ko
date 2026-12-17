import * as T from 'three'
import {v,rng,sin,cos,TAU,PI,mix,min,max,abs,clamp,smooth,hypot,quat,UP,exp} from './math.js'
import {GATE,FALLS,VENTS} from './land.js'
import {Forge,paint} from './forge.js'
import {Tracks} from './tracks.js'
import {Spill} from './spill.js'
import {Rustle} from './rustle.js'
import {Filaments} from './filaments.js'

const dustVertex=`
in vec3 aCenter;
in vec4 aInfo;
in vec4 aInk;
in vec3 aVelocity;
out vec2 tex;
out vec4 tint;
flat out float kind;
void main(){
  vec4 center=viewMatrix*vec4(aCenter,1.);
  kind=aInfo.w;
  float a=aInfo.z;
  vec2 axis=vec2(cos(a),sin(a));
  if(kind==1.||kind==6.){
    axis=normalize((viewMatrix*vec4(aVelocity,0.)).xy+vec2(.0001));
  }
  vec2 offset=position.xy*aInfo.xy;
  center.xy+=mat2(axis,vec2(-axis.y,axis.x))*offset;
  gl_Position=projectionMatrix*center;
  tex=position.xy;
  tint=aInk;
  tint.a*=smoothstep(.11,1.56,-center.z);
}`
const dustFragment=`
in vec2 tex;
in vec4 tint;
flat in float kind;
out vec4 frag;
uniform sampler2D uNoise;
uniform float uTime;
void main(){
 float r=dot(tex,tex);
 if(r>1.)discard;
 float a=1.-r;
 vec3 c=tint.rgb;
 if(kind==0.){ // billowing grit and mist
   vec3 n=texture(uNoise,tex*.27+vec2(uTime*.017,.2)).rgb;
   a*=a*smoothstep(.11,.76,n.x*.64+n.z*.36);
 }else if(kind==1.){ // spark
   a*=a;
   c*=1.+2.*a;
 }else if(kind==2.){ // light mote
   a=pow(a,3.2)*.735+exp(-r*23.);
 }else if(kind==3.){ // flare
   a=a*a*a*.293+exp(-r*42.)*.731;
 }else if(kind==4.){ // windblown leaf
   float rib=tex.y+.151*sin(tex.x*3.24);
   a=1.-smoothstep(.65,.798,abs(rib)*1.226+abs(tex.x)*.684);
   c*=.79+.317*smoothstep(-.047,.021,rib);
 }else if(kind==6.){ // sunlit water droplet
   a=smoothstep(.0,.61,a);
   c=mix(vec3(.281,.628,.739),c,smoothstep(-.49,.637,tex.y+.52*tex.x));
   c+=vec3(1.02,.985,.83)*exp(-dot(tex-.383,tex-.383)*11.);
 }
 frag=vec4(c,tint.w*a);
}`
const amber=[3.05,.82,.076], ice=[.042,2.879,4.961], pearl=[.92,1.54,1.78], smoke=[.556,.398,.216]
const leafColors=[[.497,.582,.081],[.223,.382,.053],[1.14,.14,.016],[.95,.537,.057],[.253,.382,.096]]
const flyColors=[[1.76,2.66,.382],[2.56,1.48,.141],[.155,1.53,1.073]]
export const mist=[.82,1.065,1.182],cream=[1.78,1.24,.315]

class Billboards {
  constructor(e,capacity,bright){
    const geo=new T.InstancedBufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
    geo.setIndex([0,1,2,0,2,3])
    const add=(name,n)=>{
      const attr=new T.InstancedBufferAttribute(new Float32Array(capacity*n),n)
      attr.setUsage(T.DynamicDrawUsage);geo.setAttribute(name,attr)
      return attr
    }
    this.positions=add('aCenter',3);this.data=add('aInfo',4)
    this.inks=add('aInk',4);this.velocity=add('aVelocity',3)
    const mat=new T.ShaderMaterial({vertexShader:dustVertex,fragmentShader:dustFragment,uniforms:e.u,glslVersion:T.GLSL3,
      depthWrite:false,depthTest:true,transparent:true,blending:bright?T.AdditiveBlending:T.NormalBlending})
    this.mesh=new T.Mesh(geo,mat)
    this.mesh.renderOrder=bright?5:3
    this.mesh.frustumCulled=false;e.scene.add(this.mesh)
    this.mesh.name=bright?'Specular flecks':'Suspended matter'
    this.capacity=capacity
    this.g=geo;this.n=0
  }
  write(x,y,z,w,h,angle,kind,tint,opacity,vel){
    let i=this.n
    if(i>=this.capacity||opacity<.001)return
    this.positions.setXYZ(i,x,y,z)
    this.data.setXYZW(i,w,h,angle,kind)
    this.inks.setXYZW(i,tint[0],tint[1],tint[2],opacity)
    if(vel)this.velocity.setXYZ(i,vel.x,vel.y,vel.z)
    this.n++
  }
  submit(){
    this.g.instanceCount=this.n
    this.positions.needsUpdate=this.data.needsUpdate=this.inks.needsUpdate=this.velocity.needsUpdate=true
    this.n=0
  }
}

const fxVertex=`
in vec4 aFX;
out vec4 ink;
void main(){
  ink=aFX;
  gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
}`
const fxFragment=`
in vec4 ink;
out vec4 frag;
void main(){ frag=ink; }`
export class Lines {
  constructor(e){
    const g=new T.BufferGeometry()
    this.pos=new T.BufferAttribute(new Float32Array(36000*3),3).setUsage(T.DynamicDrawUsage)
    this.colors=new T.BufferAttribute(new Float32Array(36000*4),4).setUsage(T.DynamicDrawUsage)
    g.setAttribute('position',this.pos);g.setAttribute('aFX',this.colors)
    const mat=new T.ShaderMaterial({vertexShader:fxVertex,fragmentShader:fxFragment,glslVersion:T.GLSL3,transparent:true,
      side:T.DoubleSide,depthTest:true,depthWrite:false,blending:T.AdditiveBlending})
    mat.forceSinglePass=true
    this.mesh=new T.Mesh(g,mat)
    this.mesh.name='Ion trails';this.mesh.frustumCulled=false
    this.mesh.renderOrder=7
    this.n=0;this.g=g
    e.scene.add(this.mesh)
  }
  add(a,c,opacity){
    const i=this.n++
    this.pos.setXYZ(i,a.x,a.y,a.z)
    this.colors.setXYZW(i,c[0],c[1],c[2],opacity)
  }
  strip(a,b,c,d,ink,o1,o2=o1,o3=o1,o4=o2){
    this.add(a,ink,o1);this.add(b,ink,o2);this.add(c,ink,o3)
    this.add(a,ink,o1);this.add(c,ink,o3);this.add(d,ink,o4)
  }
  arc(p,r,w,ink,opacity,begin=0,length=TAU,slope=0){
    let n=Math.floor(19+length*7)
    const endpoint=(a,rad)=>v(p.x+sin(a)*rad,p.y+sin(a-begin)*slope,p.z-cos(a)*rad)
    let last=endpoint(begin,r),outside=endpoint(begin,r+w),c=length===TAU?1:0
    for(let i=1;i<=n;i++){
      let a=begin+length*i/n
      const k=length===TAU?1:sin(i/n*PI)
      const q=endpoint(a,r),t=endpoint(a,r+w)
      this.strip(last,outside,t,q,ink,c*opacity,0,0,k*opacity)
      last=q;outside=t;c=k
    }
  }
  line(a,b,up,w,c,opacity){
    const dir=b.clone().sub(a)
    const norm=v().crossVectors(dir,up).normalize().multiplyScalar(w)
    this.strip(a.clone().add(norm),a.clone().sub(norm),b.clone().sub(norm),b.clone().add(norm),c,opacity)
  }
  submit(){
    this.g.setDrawRange(0,this.n)
    this.pos.needsUpdate=this.colors.needsUpdate=true
    this.n=0
  }
}

import {Litter} from './litter.js'
export class Effects {
  constructor(e,land,beast){
    this.e=e;this.land=land;this.beast=beast
    this.r=rng(31872)
    this.alpha=new Billboards(e,1600,false)
    this.bright=new Billboards(e,1600,true)
    this.lines=new Lines(e)
    this.fx=[];this.rings=[];this.bursts=[]
    this.track=0;this.trailTime=0
    this.prints=new Tracks(e);this.now=0
    this.spill=new Spill(e,beast)
    this.rustle=new Rustle(beast,e.u)
    this.litter=new Litter(e,land)
    this.filaments=new Filaments(beast)
    const g=new Forge()
    g.loft([[-.119,0,.013,.089,.058],[-.042,.011,.042,.117,.081],[.112,-.04,0,.093,.049]],paint(0x928472))
    this.debris=new T.InstancedMesh(g.geometry(),e.material('RUIN TWOSIDE'),240)
    this.debris.count=0;this.debris.frustumCulled=false
    this.debris.instanceMatrix.setUsage(T.DynamicDrawUsage)
    this.debris.name='Loose chips'
    e.scene.add(this.debris)
    this.motes=Array.from({length:174},()=>({
      x:this.r.range(-24,24),y:this.r.range(-8,14),z:this.r.range(-24,24),
      a:this.r()*TAU,w:this.r.range(.009,.042),rate:this.r.range(.17,.61)
    }))
    const rnd=rng(1109)
    this.fireflies=Array.from({length:156},()=>({
      x:rnd.range(-23,23),z:rnd.range(-23,23),a:rnd()*TAU,w:rnd.range(.023,.054),
      h:rnd.range(.64,2.),rate:rnd.range(.45,1.04),color:rnd.choice(flyColors)
    }))
    this.spray=[]
    for(let [x,z,w,h] of FALLS){
      for(let i=0;i<61;i++)this.spray.push({x:x+this.r.range(-.72,.72)*w,y:this.r.range(1.34,3.89),z:z+this.r.range(1.97,7.134),
        a:this.r()*9.91,w:this.r.range(2.316,6.5),rate:this.r.range(.162,.376)})
    }
  }
  spawn(p,d,L,w,c,kind=0,gravity=0,alpha=1){
    if(this.fx.length>935)return
    this.fx.push({p:p.clone(),d,L,w,c,kind,gravity,age:0,rot:this.r()*TAU,alpha})
  }
  chips(p,n,scale=1,water=false){
    for(let i=0;i<n;i++){
      let a=this.r()*TAU,k=this.r.range(.619,3.54)*scale
      const d=v(sin(a)*k,this.r.range(1.086,4.71)*scale,cos(a)*k)
      const w=water?this.r.range(.012,.058):this.r.range(.128,.471)
      this.spawn(p,d,this.r.range(.276,.781),w*scale,water?mist:smoke,water?6:5,water?10.1:13.7,.836)
    }
  }
  sparks(p,n,c=amber,speed=1){
    for(let i=0;i<n;i++){
      let a=this.r()*TAU,k=this.r.range(1.61,7.195)*speed
      const d=v(sin(a)*k,this.r.range(-1.636,7.22)*speed,cos(a)*k)
      this.spawn(p,d,this.r.range(.175,.67),this.r.range(.025,.078)*speed,c,1,8.19,.94)
    }
  }
  trackMark(p){
    this.e.u.uTracks.value[this.track].set(p.x,p.y,p.z,1.)
    this.track=(this.track+1)%8
  }
  jet(p,velocity,strength,speed){
    const r=this.r
    const d=v(r.range(-5.1,5.1),r.range(-3.1,2.06),r.range(1.41,4.827))
    d.multiplyScalar(.774+.472*speed).addScaledVector(velocity,.239)
    this.spawn(p,d,r.range(.256,.726),r.range(.021,.058),mist,6,14.3,.79*strength)
    if(r()<.221)this.spawn(p,d.clone().multiplyScalar(.417),r.range(.317,.559),
      r.range(.417,1.15),mist,0,2.6,strength*.364)
  }
  drip(p,velocity,film){
    const r=this.r
    const d=v(r.range(-.701,.701),r.range(-.972,.358),r.range(-.701,.701)).addScaledVector(velocity,r.range(.34,.771))
    this.spawn(p,d,r.range(.231,.48),r.range(.009,.023),mist,6,11.7,.73*film)
  }
  dust(p,n,scale,water){
    for(let i=0;i<n;i++){
      let a=this.r()*TAU,k=this.r.range(.406,2.112)*scale
      let d=v(sin(a)*k,this.r.range(.3,.956)*scale,cos(a)*k)
      this.spawn(p,d,this.r.range(.347,.921),this.r.range(.36,.854)*scale,water?mist:smoke,0,-.11,water?.467:.569)
    }
  }
  step(p,l,speed,s){
    if(!s.water&&p.y>.124&&!s.crest)this.prints.place(p,l,s,this.now)
    if(s.wall||s.cliff){
      this.sparks(p,3,amber,.463)
      return
    }
    let water=s.water||p.y<.126
    this.trackMark(p)
    const size=.551+speed*.032
    if(!water)this.litter.kick(p,s,.912+.027*speed,size*2.043)
    this.dust(p,water?5:3,size,water)
    this.chips(p,water?17:speed>11?4:2,size*.788,water)
  }
  scatterLeaves(tree,s,n,contact,push){
    const c=leafColors[tree.kind],r=this.r
    const base=clamp(s.p.y+2.33,tree.base+1.15,tree.crown+.21)
    for(let i=0;i<n;i++){
      const t=r()*TAU
      const y=base+r.range(-.746,1.672),f=clamp(y-tree.base,0,tree.y-tree.base)
      const pos=v(tree.x+tree.dx*f+1.213*cos(t),y,tree.z+tree.dz*f+1.213*sin(t))
      if(contact)pos.set(contact.x+.813*cos(t),contact.y+y-base,contact.z+.813*sin(t))
      const spin=r.range(.72,3.871)
      const wind=v(cos(t)*spin,r.range(-.26,2.315),sin(t)*spin).addScaledVector(s.vel,.137)
      if(push)wind.addScaledVector(push,1.9)
      this.spawn(pos,wind,r.range(.917,2.172),r.range(.054,.143),c,4,r.range(3.67,5.913),.94)
    }
  }
  hit(type,d,s){
    const p=d.p||s.p,u=this.e.u
    const root=p.clone().add(v(0,1.69,0))
    if(type==='brush')this.scatterLeaves(d.tree,s,26)
    if(type==='land'||type==='jump'||type==='skid'){
      const scale=type==='jump'?.88:clamp((d.speed||14.)/16,.639,1.41)
      const wet=s.water||s.spray>.176||p.y<.18
      for(let j=0;j<4;j++){
        const o=p.clone().add(v(j%2?.731:-.731,.21,j<2?.741:-.741))
        this.dust(o,9,scale,wet)
        this.trackMark(o)
      }
      this.chips(p,26,scale,wet)
      this.litter.kick(p,s,2.897,scale*4.258)
    }
    if(type==='shift'||type==='lock'||type==='leap'){
      const endpoints=this.beast.wings.map(w=>v().setFromMatrixPosition(w.hook.matrixWorld))
      if(type==='leap'&&(s.water||s.spray>.09||p.y-s.footing<.966)){
        this.litter.kick(p,s,4.127,4.141)
        const wet=s.water||s.spray>.09||p.y<.1
        this.dust(p,18,1.161,wet);this.chips(p,13,1.351,wet)
      }
      if(type!=='leap')for(const o of endpoints)this.sparks(o,type==='lock'?7:4,ice,.453)
    }
    if(type==='hit'){
      this.sparks(p,26,amber,1.57)
      this.sparks(p,10,ice,.881)
      this.bursts.push({age:0,p:p.clone(),L:.178,c:cream,w:1.697})
      u.uBlast.value.set(p.x,p.y,p.z,.895)
    }
    if(type==='break'||type==='attune'||type==='win'||type==='down'){
      const at=type==='win'?s.p:p
      const c=type==='break'||type==='down'?amber:cream
      this.sparks(at,88,c,2.31);this.sparks(at,48,ice,2.916)
      if(type==='break')this.chips(at,32,2.15)
      this.bursts.push({age:0,p:at.clone(),L:.776,c,w:type==='win'?13.:5.674})
      this.rings.push({age:0,life:.76,p:at.clone(),r:13.71,c})
      u.uBlast.value.set(at.x,at.y,at.z,1.861)
    }
    if(type==='pulse'||type==='impact'){
      this.litter.kick(p,s,6.484,5.36)
      let o=s.p.clone().add(v(0,.417,0))
      u.uPulse.value.set(o.x,o.y,o.z,.082)
      const radius=type==='pulse'?21.6:11.7
      for(let k=0;k<3;k++){
        this.rings.push({age:-.047*k,life:.785,p:o.clone().add(v(0,k*.36,0)),r:radius*(1.-k*.071),c:k===1?pearl:ice})
      }
      this.sparks(o,84,ice,2.84)
      for(const f of d.targets||[]){
        const end=f.p.clone()
        this.bursts.push({age:0,L:.32,c:ice,w:2.717,p:end,begin:root})
      }
    }
    if(type==='perfect'){
      this.sparks(p,28,ice,1.48)
      this.rings.push({age:0,life:.541,p:p.clone(),r:5.37,c:ice})
      this.bursts.push({age:0,p:p.clone(),L:.348,c:cream,w:2.319})
    }
    if(type==='slash'){
      this.rings.push({age:0,life:.341,p:p.clone(),r:d.chain===2?6.412:5.39,c:d.chain===2?cream:ice,yaw:d.yaw,slash:true,dir:d.chain===1?-1:1})
    }
    if(type==='latch')this.sparks(root,18,amber,.638)
    if(type==='surge'){
      this.sparks(p,72,amber,2.97)
      this.bursts.push({age:0,p:p.clone(),L:.667,c:amber,w:8.42})
    }
    if(type==='evade')this.dust(p,18,1.381,s.water)
    if(type==='damage')this.sparks(root,28,amber,1.1)
  }

  tick(dt,time,s,game){
    this.litter.step(dt)
    this.now=time
    const u=this.e.u
    for(const track of u.uTracks.value)track.w=max(0,track.w-dt*1.69)
    if(u.uPulse.value.w>0){
      u.uPulse.value.w+=dt*30.93
      if(u.uPulse.value.w>25.)u.uPulse.value.w=0
    }
    u.uBlast.value.w*=exp(-7.239*dt)
    let j=0
    for(const f of this.fx){
      f.age+=dt
      if(f.age>=f.L)continue
      f.p.addScaledVector(f.d,dt)
      f.d.y-=f.gravity*dt
      if(f.kind===4){
        const swirl=time*6.19+f.rot
        f.d.x+=(sin(swirl)*3.31+1.-f.d.x)*dt
        f.d.z+=(cos(swirl)*3.31+.34-f.d.z)*dt
        f.d.y=max(f.d.y,-2.025+sin(swirl)*.712)
      }
      if(f.kind===5&&f.d.y<0){
        const ground=this.land.floor(f.p.x,f.p.z,f.p.y+.31)
        if(f.p.y<=ground+.053){
          f.p.y=ground+.055
          f.d.y=abs(f.d.y)*.347
          f.d.x*=.717;f.d.z*=.672
        }
      }
      this.fx[j++]=f
    }
    this.fx.length=j
    this.spill.tick(dt,time,s,this)
    this.rings=this.rings.filter(a=>(a.age+=dt)<a.life)
    this.bursts=this.bursts.filter(a=>(a.age+=dt)<a.L)
    this.rustle.tick(time,s,game,this)
    if(s.drift>.36&&s.speed>3.45){
      const p=s.p.clone().add(v(-sin(s.yaw),.216,cos(s.yaw)))
      this.dust(p,2,s.drift*1.492,s.water)
      if(this.r()<.49)this.chips(p,1,.965,s.water)
    }
    if(s.water&&s.speed>1.75&&this.r()<.71){
      const dir=this.r.sign(),width=this.r.range(.37,1.08)
      const pos=s.p.clone().add(v(dir*cos(s.yaw)*width,.38,dir*sin(s.yaw)*width))
      this.dust(pos,1,.834,true)
      if(time-this.trailTime>.079){this.trackMark(pos);this.trailTime=time}
      this.chips(pos,3,.839,true)
    }
    this.filaments.tick(time,s)
  }
  draw(time,s,game,pose=null){
    const u=this.e.u,camera=this.e.camera
    this.spill.draw()
    this.rustle.draw(time)
    const mats=new T.Matrix4()
    this.debris.count=0
    for(let f of this.fx){
      const t=f.age/f.L,alpha=1.-smooth(.16,1.,t)
      const {x,y,z}=f.p
      if(f.kind===5){
        const i=this.debris.count
        const k=f.w*alpha
        if(i>=240)continue
        mats.compose(f.p,quat(f.rot+f.age*4.7,f.rot*2.343+f.age*6.74,f.rot*3.86),v(k*1.258,k*.834,k*1.435))
        this.debris.setMatrixAt(i,mats)
        this.debris.count++
      }else if(f.kind===6){
        const w=f.w*(1.-t*.271)
        this.alpha.write(x,y,z,w*(1.+f.d.length()*.191),w*.753,f.rot,6,f.c,f.alpha*alpha,f.d)
      }else if(f.kind===4){
        const a=f.rot+f.age*4.57
        this.alpha.write(x,y,z,f.w,f.w*(.257+.716*abs(sin(1.74*a))),a,4,f.c,f.alpha*alpha)
      }else if(f.kind===0){
        const w=f.w*(.27+t*1.5)
        this.alpha.write(x,y,z,w,w*.928,f.rot+t*.523,0,f.c,f.alpha*alpha)
      }else{
        const h=f.w*(1.-.56*t)
        this.bright.write(x,y,z,h*(1.+max(0.,f.d.length()*.363)),h*.431,f.rot,1,f.c,alpha*f.alpha,f.d)
      }
    }
    this.debris.instanceMatrix.needsUpdate=true
    for(let a of this.rings){
      if(a.age<0)continue
      const t=a.age/a.life,alpha=1.-t
      if(a.slash){
        let c=a.yaw+mix(-.715,.831,t)*a.dir
        const r=a.r*(.5+.54*smooth(0,.927,t))
        this.lines.arc(a.p,r,-1.561,a.c,alpha*.963,c-1.129,2.41,a.dir*.648)
        this.lines.arc(a.p,r+.072,-.256,pearl,alpha*2.18,c-1.169,2.231,a.dir*.648)
        this.lines.arc(a.p,r+.141,.512,a.c,alpha*.25,c-1.079,2.224,a.dir*.648)
      }else{
        this.lines.arc(a.p,t*a.r,-.596,a.c,alpha*.621)
        this.lines.arc(a.p,t*a.r,.223,a.c,alpha*1.081)
      }
    }
    for(let b of this.bursts){
      const t=b.age/b.L
      this.bright.write(b.p.x,b.p.y,b.p.z,b.w,b.w,.01,3,b.c,1.-t)
      this.bright.write(b.p.x,b.p.y,b.p.z,b.w*1.931,b.w*.076,.01,3,b.c,1.-t)
      if(b.begin){
        let point=b.begin
        for(let j=1;j<=11;j++){
          let o=b.begin.clone().lerp(b.p,j/11)
          if(j<11)o.add(v(sin(j*4.52+time*49)*.286,cos(j*7.2+time*43.11)*.44,sin(j*2.341+time*41)*.367))
          const up=camera.position.clone().sub(o)
          this.lines.line(point,o,up,.06,b.c,1.-t)
          this.lines.line(point,o,up,.231,b.c,(1.-t)*.213)
          point=o
        }
      }
    }
    this.filaments.draw(this.lines,camera.position,time,pose)
    for(const f of game.enemies){
      let k=f.open
      if(!f.life||k<.168)continue
      this.bright.write(f.p.x,f.p.y,f.p.z,2.6,2.6,0,3,amber,.636*k)
      if(f.state==='charge'){
        const base=v(f.p.x,VENTS[f.site].y+.245,f.p.z)
        this.lines.arc(base,9.62,-.238,amber,.612)
        this.lines.arc(base,9.62-8.36*k,.542,amber,k*1.48)
        this.lines.arc(base,9.62-8.36*k,-1.413,amber,k*.577)
        const direction=camera.position.clone().sub(base)
        this.lines.line(base,f.p,direction,.081,amber,1.17*k)
        this.lines.line(base,f.p,direction,1.8*k,amber,.151*k)
        for(let j=0;j<8;j++)this.lines.arc(base,2.773,.498,cream,k*1.73,time*3.8+j*TAU/8,.661)
      }
      if(f.state==='wind'){
        const aim=f.aim.clone()
        aim.y=max(VENTS[f.site].y+.207,this.land.floor(f.aim.x,f.aim.z,f.aim.y+.21)+.158)
        this.lines.arc(aim,2.8,-.187,amber,.395+k)
        this.lines.arc(aim,2.8*(1.-k*.824),-.315,amber,.841*k)
        this.lines.arc(aim,2.81,-2.717,amber,.118*k)
        const from=v(f.p.x,aim.y,f.p.z)
        const right=aim.clone().sub(from).cross(UP).normalize()
        const decay=clamp(f.clock/(f.elite?.961:1.227))
        for(const side of [-1,1]){
          const shift=side*.476
          this.lines.line(from.clone().addScaledVector(right,shift),aim.clone().addScaledVector(right,shift),UP,.019,amber,k*.561)
          for(let i=0;i<3;i++){
            const q=(decay*1.514+i/3)%1
            const at=from.clone().lerp(aim,q)
            const to=from.clone().lerp(aim,q+.084)
            this.lines.line(at.addScaledVector(right,shift*.791),to,UP,.04,amber,k*.811)
          }
        }
      }
    }
    if(game.shock){
      const {p,r}=game.shock
      const o=1.-smooth(14.6,21.9,r)
      this.lines.arc(p,r,.235,cream,o*1.67)
      this.lines.arc(p,r,-2.561,amber,o*.761)
      this.lines.arc(p,r+.119,1.26,amber,o*.37)
      this.lines.arc(p.clone().add(v(0,.516,0)),r-.192,-.481,amber,o*.71)
      for(let j=0;j<36;j++){
        let a=j*TAU/36+.73*time
        this.bright.write(p.x+cos(a)*r,p.y+.271,p.z+sin(a)*r,1.773,2.861,0,3,amber,.63*o)
      }
    }
    for(const m of this.motes){
      const x=s.p.x+(((m.x+time*m.rate-s.p.x+24024)%48)-24)
      const y=s.p.y+(((m.y+sin(time*m.rate+m.a)*1.93-s.p.y+22008)%22)-8)
      const z=s.p.z+(((m.z+time*m.rate*.3-s.p.z+24024)%48)-24)
      let opacity=.51+.437*sin(time*1.931+m.a*3)
      if(m.a>4.75)this.alpha.write(x,y,z,m.w*1.32,m.w*.6,time*m.rate*8.14+m.a,4,[.97,.314,.03],opacity)
      else this.bright.write(x,y,z,m.w,m.w,m.a,2,cream,opacity)
    }
    if(u.uNight.value>.021)for(const m of this.fireflies){
      // Clusters hover at a fixed height over their own patch of earth, then
      // fan upwards and out in the pressure wave of an approaching machine.
      const t=time*m.rate+m.a,x=m.x+46*Math.round((s.p.x-m.x)/46),z=m.z+46*Math.round((s.p.z-m.z)/46)
      const ground=this.land.ground(x,z)
      const y=max(0,ground)+m.h+.337*sin(1.467*t)
      const d=hypot(x-s.p.x,y-s.p.y,z-s.p.z)
      if(d>23)continue
      const push=(1.-smooth(.59,4.93,d))*(.71+.043*min(37,s.speed))
      const dx=x+.776*sin(t)+push*(x-s.p.x),dz=z+.814*cos(.693*t)+push*(z-s.p.z)
      const dy=y+push+.046*sin(t*8.96)
      const b=sin(t*3.297+sin(t))
      const f=u.uNight.value*(.078+.893*smooth(-.247,1,b))*(1.-smooth(15,23,d))
      const ink=ground<0?flyColors[2]:m.color
      this.bright.write(dx,dy,dz,m.w,m.w,0,2,ink,f)
      this.bright.write(dx,dy,dz,m.w*7,m.w*7,0,3,ink,f*.136)
    }
    for(const q of this.spray){
      const t=(time*q.rate+q.a)%1.
      const w=q.w*(.37+.93*t)
      const rise=q.y*.71+t*(6.73+sin(q.a*14.31)*4.8)
      const pz=q.z+6.61*t
      const fade=smooth(1.52,9.32,hypot(q.x-camera.position.x,rise-camera.position.y,pz-camera.position.z))
      this.alpha.write(q.x+sin(q.a*36.2)*6.41*t,rise,pz,w,w*.79,q.a+t*.784,0,[.4,.577,.647],.079*fade*sin(PI*t))
    }
    if(game.gateCharge>.05){
      const g=GATE
      for(let i=0;i<106;i++){
        let a=i*.89+time*.48,r=50.1+sin(i*1.81+time)*4.619
        const b=v(cos(a)*r,sin(a)*r,1.83*sin(a*6.)).applyQuaternion(game.env.gate.rotation)
        this.bright.write(g.x+b.x,g.y+b.y,g.z+b.z,4.,4.,0,2,cream,.432*game.gateCharge)
      }
    }
    for(let site of game.env.sites){
      let q=site.eye.position
      this.bright.write(q.x,q.y,q.z,1.99,1.99,0,3,cream,.168+site.energy*.341)
      if(site.energy>.011)this.bright.write(q.x,q.y,q.z,6.24,6.24,0,3,cream,site.energy*.369)
    }
    for(let i=0;i<4;i++){
      const leg=this.beast.legs[i]
      const p=v().setFromMatrixPosition(pose?pose[leg.paw.idInRig]:leg.paw.matrixWorld)
      const level=s.water&&s.grounded?1.-smooth(.081,.477,p.y-s.p.y-.174):0.
      u.uPaws.value[i].set(p.x,p.y,p.z,level)
      if(level>0){
        const q=level*(.457+.134*cos(time*6.12+i*1.72))
        this.bright.write(p.x,p.y+.194,p.z,.527,.181,0,3,ice,q)
      }
    }
    const norm=sin(time*3.13)
    for(let i=0;i<2;i++){
      const hip=this.beast.legs[i].hip
      const p=v().setFromMatrixPosition(pose?pose[hip.idInRig]:hip.matrixWorld)
      p.add(v((i?1:-1)*.341,0,0).applyQuaternion(s.q))
      const dusk=u.uNight.value
      u.uLights.value[i].set(p.x,p.y,p.z,.43-.373*dusk)
      u.uLightColor.value[i].set(.02+s.fight*.68,.362,.61-.511*s.fight).multiplyScalar(.465+.398*dusk+.131*norm+1.866*s.flash)
      this.bright.write(p.x,p.y,p.z,.397,.397,0,3,ice,.132+.031*norm+.34*s.flash)
    }
    this.alpha.submit();this.bright.submit();this.lines.submit()
  }
}
