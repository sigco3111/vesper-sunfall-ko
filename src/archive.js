import * as T from 'three'
import {rng,PI,TAU,HALF,sin,cos,atan2} from './math.js'
import {Forge,metal,glow} from './forge.js'
import {batch,stripeRing,brass,gold,jade,light,lumen,bronze,basalt,iron,limestone,dark,
  zinc,coolTrace,goldTrace} from './masonry.js'
import {RECORDS} from './journey.js'

const verdigris=metal(0x28494b,.398,.578),ink=metal(0x202f32,.426,.63)
const sapphire=glow(0x77c1cd,.317),topaz=glow(0xffb564,.526)

// Fan the feet out to the sloping crown. Recess the small intermediate
// bearings inside the rim to leave a continuous climbing edge.
function drum(g){
  g.at([0,0,0],[-HALF,0,0],()=>{
    g.turn([[-4.621,2.421],[-3.513,3.326],[-2.826,3.89],[-2.48,3.959]],verdigris,48)
    for(const [z,r,d,c] of [[-2.846,3.976,.217,bronze],[-2.467,4.008,.284,iron],[-2.199,4.081,.158,brass],
      [-1.937,4.047,.223,ink],[-.548,4.127,.161,verdigris],[-.427,4.168,.061,bronze]]){
      g.ring(0,0,z,r,r-.283,d,c,48)
    }
    for(let j=0;j<8;j++){
      const a=TAU*(j+8)/24
      g.at([0,0,0],[0,0,a],()=>{
        g.box(4.012,.47,-1.226,.216,.647,1.027,enamel,.091)
        g.box(4.107,.47,-1.227,.121,.457,.877,ink,.034)
        for(let k=0;k<4;k++)g.box(4.148,.472,-.94-k*.187,.083,.373,.069,k===2?brass:zinc)
        for(const h of [-1.78,-.672])g.rod([4.012,.474,h],[4.187,.474,h],.086,bronze,7)
        if(j%2===0){
          g.beam([3.963,.253,-2.527],[4.589,.267,-4.856],.359,.398,iron,.047)
          g.rod([4.144,.247,-2.581],[4.783,.236,-4.726],.111,bronze,8)
        }
      })
    }
  })
}
const enamel=metal(0x48695f,.535,.673)

// A surveyor's table inset into each machine. All the indications are physical
// brass inlays, including the shadow of the three city meridians.
function table(e,land,site,boat){
  const {x,y,z}=site,g=new Forge(),base=boat?-.43:-2.66
  g.at([x,y,z],null,()=>{
    if(!boat)drum(g)
    g.at([0,0,0],[-HALF,0,0],()=>{
      g.turn([[base,3.81],[base+.161,3.961],[-.31,4.067],[-.176,4.263],[-.044,4.218]],boat?jade:basalt,48)
    })
    stripeRing(g,0,-.196,0,4.242,3.982,.215,brass,48)
    stripeRing(g,0,-.047,0,4.198,3.89,.081,iron,48)
    for(let i=0;i<24;i++){
      const a=TAU*i/24
      stripeRing(g,0,-.041,0,3.862,2.113,.093,i%4?jade:iron,5,[a+.006,a+.2558])
      stripeRing(g,0,-.047,0,1.966,.849,.118,i%3?iron:bronze,4,[a+.018,a+.243])
      stripeRing(g,0,.018,0,1.981,1.927,.022,i%4?gold:lumen,4,[a+.03,a+.251])
      if(i%2===0)stripeRing(g,0,-.029,0,4.186,4.017,.091,limestone,7,[a+.019,a+.461])
      g.at([0,0,0],[0,a,0],()=>{
        g.rod([0,.004,3.68],[0,.059,3.68],.071,brass,6)
        stripeRing(g,0,.023,3.68,.107,.074,.027,ink,10)
        g.box(0,.062,3.68,.092,.01,.016,ink)
        g.box(0,.004,2.25,.062,.046,i%2?.254:.68,i%8?bronze:light)
        for(const s of [-1,1]){
          g.box(s*.045,.023,2.348,.025,.011,i%3?.133:.307,ink)
          g.at([0,0,0],[0,s*TAU/96,0],()=>{
            g.box(0,.031,3.698,.029,.031,.242,i%2?zinc:gold)
            g.box(0,.031,2.224,.029,.018,.208,i%3?gold:bronze)
            g.box(0,.034,1.613,.019,.044,.246,i%2?goldTrace:jade)
            g.box(0,.018,1.056,.017,.017,.252,bronze)
          })
        }
        if(i%8===0){
          for(const s of [-1,1])g.beam([0,.019,3.515],[s*.46,.019,2.815],.044,.038,gold)
          g.box(0,.021,2.968,.078,.042,.483,lumen)
        }else if(i%4===0){
          g.vane([[-.144,2.89],[0,3.379],[.144,2.89],[0,2.587]],.021,.028,ink)
          g.vane([[-.087,2.892],[0,3.194],[.087,2.892],[0,2.679]],.035,.02,boat?sapphire:topaz)
        }
        if(!boat)g.box(0,-1.123,4, i%3?.214:.415,1.701,.235,bronze,.058)
      })
    }
    stripeRing(g,0,.016,0,3.976,3.881,.036,gold,72)
    for(const r of [1.219,1.728,2.319,3.538,3.826]){
      stripeRing(g,0,.012,0,r,r-.023,.017,r>2.?bronze:ink,72)
    }
    stripeRing(g,0,.037,0,2.625,2.567,.017,ink,72)
    stripeRing(g,0,.047,0,2.601,2.584,.014,boat?coolTrace:goldTrace,72)
    stripeRing(g,0,.007,0,2.101,2.035,.044,brass,48)
    stripeRing(g,0,.016,0,.866,.687,.121,gold,36)
    g.orb(0,.043,0,.721,.205,.721,dark,32,7)
    stripeRing(g,0,.166,0,.585,.513,.069,lumen,48)
    stripeRing(g,0,.213,0,.436,.261,.047,jade,36)
    g.orb(0,.212,0,.242,.102,.242,light,24,7)
  })
  const dais=land.addCylinder(x,z,4.172,y,y+base,site.name)
  dais.sill=.26
  for(let i=0;i<g.count*2;i+=2)g.uv[i]=184
  batch(e,g,site.name+' · reading table',1)
}

const vert=`
in vec3 tint;
in float motion;
out vec3 glow;
out vec3 pos;
uniform float age;
uniform float t;
void main(){
  vec3 p=position;
  float amt=1.;
  if(motion<-.5){ // Locator crystal
    p.y+=.127*sin(2.7*t);
    amt=1.-smoothstep(0.,.64,age)*(1.-smoothstep(10.15,11.56,age));
  }else if(motion>.5&&motion<1.5){ // Flying ferries
    p.z-=age*.704;
    p.y+=.08*sin(2.27*p.z+.52*t)+.189*age;
    amt=smoothstep(-2.81,-.98,p.z)*(1.-smoothstep(2.241,3.68,p.z));
  }else if(motion>1.5&&motion<2.5){ // Falling water
    float q=fract(.83*age+floor(p.y*10.)*.117);
    p.y=3.27-2.06*q-.18*fract(p.y*10.);
    amt=sin(3.14159*q);
  }else if(motion>2.5){
    p.y+=.031*sin(length(p.xz)*8.19-t*4.96);
  }
  if(motion>-.5)amt*=smoothstep(p.y*.207,p.y*.207+.412,age)*(1.-smoothstep(9.74,11.54,age));
  pos=p;
  glow=tint*amt;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`
const frag=`
in vec3 glow;
in vec3 pos;
uniform float t;
out vec4 frag;
void main(){
  float s=.84+.16*cos(pos.y*52.-t*6.8);
  float track=fract(.379*t-pos.y*.176);
  float flash=1.+.85*exp(-track*52.);
  frag=vec4(glow*flash*s,1.);
}`

// A plotter draws both the plumb lines and the translucent screens between
// them. Sketches use local coordinates so a single reveal sweeps both layers.
function projection(e,entry,boat){
  const rnd=rng(284),wire=[],glass=[]
  const mint=[.163,2.08,2.67],gold=[3.41,1.697,.268],milky=[2.92,3.03,2.716]
  const dim=[.061,.619,.826],faint=[.011,.161,.223],amber=[.85,.357,.093]
  const point=(list,p,c,m)=>list.push(...p,...c,m)
  const line=(p,q,c=dim,m=0)=>{point(wire,p,c,m);point(wire,q,c,m)}
  const path=(pts,c,m)=>{for(let j=1;j<pts.length;j++)line(pts[j-1],pts[j],c,m)}
  const film=(p,q,r,s,c=faint,m=0)=>{for(const a of [p,q,r,p,r,s])point(glass,a,c,m)}
  const arc=(f,n,c,m)=>path(Array.from({length:n+1},(_,i)=>f(TAU*i/n)),c,m)
  const loop=(r,y,c,m)=>arc(a=>[r*sin(a),y,r*cos(a)],84,c,m)
  const halo=(r,y,z,c)=>arc(a=>[r*cos(a),y+r*sin(a),z],98,c)
  // A suspended spindle, faceted and legible from every side.
  for(let i=0;i<6;i++){
    const a=i*PI/3,eq=b=>[.401*cos(b),2.326,.401*sin(b)]
    const h=[0,3.111,0],l=[0,1.527,0]
    path([h,eq(a),l],i%2?gold:amber,-1)
    film(h,eq(a),l,eq(a+PI/3),[.25,.117,.028],-1)
    line([.374*cos(a),.237,.374*sin(a)],[0,2.268,0],dim,-1)
  }
  loop(.604,2.32,mint,-1);loop(.549,2.32,gold,-1)
  // Wavelets on the canal and pale rays back to the ground glass.
  for(let i=0;i<15;i++){
    const r=.14+.192*i
    loop(r,1.102,i%5?faint:dim,3)
    const a=i*TAU/15,b=(i+1)*TAU/15,h=j=>[2.87*sin(j),1.136,2.87*cos(j)]
    line([0,.27,0],h(a),faint)
    film([0,.267,0],h(a),h(b),[0,.267,0],[.004,.067,.077])
  }
  const cx=boat?3.383:3.664,r=boat?1.923:1.546
  for(const [dr,z,c] of [[-.22,-.11,dim],[-.12,0,mint],[.0,.11,gold],[.061,-.021,amber]])halo(r+dr,cx,z,c)
  for(let i=0;i<60;i++){
    const a=i*TAU/60
    line([(r-.097)*cos(a),cx+(r-.097)*sin(a),.09],[(r+(i%5?.07:.201))*cos(a),cx+(r+(i%5?.07:.201))*sin(a),.07],i%5?amber:gold)
  }
  function tower(x,z,top,r){
    const co=(a,y,scale=1)=>[x+r*scale*sin(a),y,z+r*scale*cos(a)]
    for(let i=0;i<8;i++){
      const a=i*PI/4,b=(i+1)*PI/4
      line(co(a,1.191),co(a,top),i%2?faint:dim)
      film(co(a,1.167),co(a,top),co(b,top),co(b,1.167))
      for(const y of [top,top-.122,1.207])line(co(a,y,1.18),co(b,y,1.18),y===top?gold:dim)
      if(i%2===0)path([co(a,top),co(a,top+.163,.68),[x,top+2.1*r,z]],mint)
    }
  }
  const sides=[1,-1]
  if(!boat){
    // The sluice registry, with two tiers of flumes and falling water.
    for(const s of sides){
      tower(1.796*s,-.621,4.211,.313)
      tower(2.349*s,.101,3.16,.265)
      tower(.852*s,.749,3.291,.206)
      tower(1.782*s,1.471,2.51,.312)
      for(let i=0;i<4;i++){
        const x=s*(.871+i*.365)
        path([[x,1.157,.332],[x,2.46,.332],[x+.091*s,2.724,.332],[x+.203*s,2.744,.332],[x+.309*s,2.52,.332],[x+.309*s,1.15,.332]],dim)
      }
      for(const y of [2.83,3.19,3.32])line([s*.281,y,.52],[s*2.47,y,.52],y===3.19?gold:mint)
      for(let i=0;i<21;i++){
        let x=s*(.28+i*.064),z=.663+rnd()*.276
        line([x,1.133,z],[x,3.241,z],faint)
        const k=Math.floor(rnd()*9)*.1
        line([x,k+.004,z],[x,k+.096,z],mint,2)
      }
      film([.272*s,1.2,.812],[.272*s,3.319,.812],[1.57*s,3.319,.812],[1.57*s,1.2,.812])
    }
    for(let j=0;j<19;j++)tower(rnd.range(-2.13,2.13),rnd.range(-1.746,-.991),rnd.range(1.62,2.69),rnd.range(.057,.159))
  }else{
    // Three pilgrim boats depart in single file. A lantern on the near bank
    // stays lit after their sterns have passed the meridian.
    for(let j=0;j<3;j++){
      const x=j===0?.39:j===1?-.53:.08,y=2.38-.095*j,z=1.811+j*1.78
      for(const s of sides){
        const bow=[x,y+.051,z-.78],a=[x+.29*s,y+.063,z-.386],b=[x+.18*s,y,z+.379],stern=[x,y+.083,z+.798],keel=[x,y-.177,z-.08]
        path([bow,a,b,stern,keel,bow],gold,1)
        path([a,keel,b],amber,1)
        film(bow,a,b,keel,[.572,.221,.046],1)
        const sail=[x+.725*s,y+.274,z+.369]
        path([a,sail,b],milky,1)
        film(a,sail,b,a,[.786,.532,.205],1)
        path([b,[x+.269*s,y+.253,z+.95],stern],gold,1)
        path([a,[x+.112*s,y+.307,z-.209],[x+.128*s,y+.296,z+.111],b],mint,1)
      }
    }
    for(let i=0;i<9;i++)tower(-2.31+.219*i,-1.34+.195*i,1.72+rnd()*.629,.121)
    tower(-1.871,1.172,2.856,.216)
    line([-1.87,3.03,1.17],[-1.87,3.531,1.17],milky)
    for(let i=1;i<5;i++)arc(a=>[-1.87+.062*i*cos(a),3.411+.062*i*sin(a),1.172],20,gold)
    for(let j=0;j<35;j++){
      const x=rnd.range(-1.72,1.72)
      line([x,1.22,1.715],[x,1.22,-1.744],faint)
    }
  }
  const group=new T.Group(),age={value:0},t={value:0}
  group.position.set(entry.x,entry.y,entry.z)
  e.scene.add(group)
  for(const data of [wire,glass]){
    const geometry=new T.BufferGeometry()
    const buf=new T.InterleavedBuffer(new Float32Array(data),7)
    geometry.setAttribute('position',new T.InterleavedBufferAttribute(buf,3,0))
    geometry.setAttribute('tint',new T.InterleavedBufferAttribute(buf,3,3))
    geometry.setAttribute('motion',new T.InterleavedBufferAttribute(buf,1,6))
    const mat=new T.ShaderMaterial({
      glslVersion:T.GLSL3,vertexShader:vert,fragmentShader:frag,uniforms:{age,t},
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,forceSinglePass:true,
    })
    group.add(data===wire?new T.LineSegments(geometry,mat):new T.Mesh(geometry,mat))
  }
  let bearing=0
  return (time,listen,dist)=>{
    group.visible=dist<166
    if(!group.visible)return
    const a=listen?time-listen.start:0
    if(a===0||age.value===0){
      const eye=e.camera.position
      bearing=atan2(eye.x-entry.x,eye.z-entry.z)
    }
    group.rotation.y=listen?bearing+(boat?-.76:-.4)+a*.104:time*.66
    age.value=a
    t.value=time
  }
}

export function archives(e,land){
  const readers=RECORDS.map((site,i)=>{
    table(e,land,site,i)
    return projection(e,site,i)
  })
  return game=>{
    for(let i=0;i<readers.length;i++)readers[i](game.clock,game.listening?.index===i?game.listening:null,game.focus.distanceTo(game.memories[i]))
  }
}
