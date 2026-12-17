import * as T from 'three'
import {v,clamp,smooth,mix,fbm,noise,cos,sin,abs,floor,rng,PI,TAU,HALF,min,max,sqrt,sq,hypot,quat} from './math.js'
import {paint,metal,shade,glow,tint,Forge} from './forge.js'
import {GATE,VENTS,FALLS,pathX} from './land.js'
import {processional} from './causeway.js'
import {mill} from './locks.js'
import {rotunda} from './rotunda.js'
import {belfry} from './belfry.js'
import {viaduct} from './aqueduct.js'
import {shell} from './receivers.js'
import {solarLens,lensDeck} from './orrery.js'
import {districts} from './districts.js'

import {limestone,chalk,white,stone,grit,basalt,night,dark,jade,zinc,brass,rust,bronze,gold,iron,lumen,light,sun,moss,trace,goldTrace,coolTrace,batch,stripeRing,glaze} from './masonry.js'
export * from './masonry.js'
function radial(g,a,r,z,w,h,d,p,b=0){
  g.at([cos(a)*r,sin(a)*r,z],[0,0,a-HALF],()=>g.box(0,0,0,w,h,d,p,b))
}
function band(g,r,thickness,z,depth,p,a,b,n=7){
  const l=z-depth*.5,h=z+depth*.5
  const xy=(t,rad,d)=>v(cos(t)*rad,sin(t)*rad,d)
  const outer=r+thickness*.5,inner=r-thickness*.5
  g.ring(0,0,z,outer,inner,depth,p,n,[a,b])
  g.quad(xy(a,inner,l),xy(a,outer,l),xy(a,outer,h),xy(a,inner,h),p)
  g.quad(xy(b,outer,l),xy(b,inner,l),xy(b,inner,h),xy(b,outer,h),p)
}

function vault(e,land,env){
  const rnd=rng(231)
  let g=new Forge()
  const {x,y,z,r}=GATE
  const q=quat(-.092,-.173,.074)
  const pos=(a,rad,d)=>v(rad*cos(a),rad*sin(a),d).applyQuaternion(q).add(v(x,y,z))
  env.gate={origin:v(x,y,z),rotation:q}
  g.at([x,y,z],q,()=>{
    // Twin broken races of a monumental suspended generator.
    for(let i=0;i<48;i++){
      const gap=i===6||i===7||i===8||i===17||i===21||i===30||i===41||i===42
      const a=TAU*i/48,b=TAU*(i+1)/48,center=(a+b)*.5
      if(gap) {
        if(i===8||i===7||i===42||i===17){
          g.at([rnd.range(-2,2),rnd.range(1,4),rnd.range(-1,1)],[rnd.range(-.081,.081),0,.012],()=>{
            band(g,r+.62,2.3,0,2.8,jade,a+.018,b-.019)
            band(g,r+1.9,.41,0,3.19,brass,a+.02,b-.021)
          })
        }
        if(i!==7&&i!==42)band(g,r-2.6,.79,-.55,1.2,brass,a,b)
        continue
      }
      const strong=(i%4===0||i%4===3)
      const broad=i%12===0
      const thickness=strong?6.76:5.13
      const d=strong?5.2:3.9
      band(g,r,thickness,0,d,basalt,a+.001,b-.001,6)
      band(g,r-.61,thickness*.42,d*.5,.68,(i%3===1?iron:jade),a+.003,b-.003,6)
      band(g,r+thickness*.38,1.01,0,d+.92,brass,a+.005,b-.005)
      band(g,r-thickness*.431,.64,.21,d+.51,bronze,a,b)
      band(g,r-.6,.175,d*.55+.24,.21,i%3===1?light:gold,a+.021,b-.007,5)
      if(strong) {
        band(g,r+.562,1.21,d*.524+.35,.73,limestone,a+.011,b-.004)
        band(g,r+.027,1.1,-d*.5-.252,.55,grit,a+.007,b-.005,5)
        radial(g,center,r+2.,0,1.81,broad?12.4:7.6,d+1.5,stone,.244)
        radial(g,center,r+2.,3.04,1.07,broad?9.35:6.3,1.008,brass,.122)
      }else{
        for(let j=0;j<7;j++){
          radial(g,mix(a,b,(j+.5)/7),r+1.55,2.36,.41,2.4,.58,j%3?zinc:limestone)
        }
      }
      if(i%2===0){
        radial(g,b,r,0,.66,7.1,d+1.7,copperTone)
        radial(g,b,r,3.42,.315,3.88,.27,light)
      }
      if(i%4!==3&&i!==16&&i!==10&&i!==5){
        band(g,r-6.38,1.37,0,1.88,bronze,a,b)
        band(g,r-6.96,.25,.088,2.24,gold,a+.003,b-.01)
      }
      if(rnd()<.64&&sin(a)>.04) {
        const t=pos(center,r-.411,d*.5+.32)
        const tangent=v(-sin(center),cos(center),0).applyQuaternion(q)
        env.vine(t.x,t.y,t.z,rnd.range(2.7,15.7),rnd.range(2.2,6.5),-.173,-tangent.y)
      }
      if(i%12===0){
        for(const side of [-1,1]){
          radial(g,a+side*.037,r-2.3,0,1.96,12.2,5.8,stone,.29)
          radial(g,a+side*.037,r-8.,0,1.19,6.21,4.535,brass,.167)
        }
      }
    }
    for(let i=0;i<14;i++){
      if(i===1||i===4||i===9||i===10) continue
      let a=i*TAU/14,b=(i+1)*TAU/14
      band(g,r+6,.727,-2.36,1.2,iron,a+.013,b,12)
      band(g,r+5.3,.231,-1.85,1.8,brass,a+.002,b,12)
      radial(g,a,r+4.42,-1.47,.56,6.099,2.48,bronze)
    }
    for(const s of [-1,1]){
      for(let i=0;i<3;i++){
        let a=s>0?-.66-i*.018:PI+.69+i*.023
        let start=v(cos(a)*r,sin(a)*r,-2.1+i*.4)
        let end=v(s*(78+i*1.8),-36,-6.72)
        let last=start
        for(let j=1;j<=14;j++){
          const point=start.clone().lerp(end,j/14)
          point.y-=sin(PI*j/14)*(7.8+i*2.4)
          g.rod(last,point,.204,iron,5)
          last=point
        }
      }
    }
  })
  batch(e,g,'Meridian · the broken outer race')
  // The inner gimbal is mechanically independent. It turns as the resonators wake.
  g=new Forge()
  for(let i=0;i<16;i++){
    const a=i*TAU/16,b=(i+1)*TAU/16
    if(i===1||i===5||i===10)continue
    band(g,r-9.14,.547,0,.969,bronze,a+.004,b-.004,9)
    if(i%4===0){
      radial(g,a,r-9.312,0,1.4,5.5,2.86,gold,.245)
      radial(g,a,r-10.,1.328,.722,3.47,.35,lumen)
    }
  }
  const rotor=batch(e,g,'Meridian · the gimbal',0)
  rotor.position.set(x,y,z)
  rotor.quaternion.copy(q)
  env.gate.rotor=rotor
}
const copperTone=metal(0x794a29,.46,.75)

function antenna(g,x,y,z,h,r,p){
  g.rod([x,y,z],[x,y+h*.42,z],r,p,8,r*.756)
  g.rod([x,y+h*.396,z],[x,y+h*.805,z],r*.63,iron,8,r*.435)
  g.rod([x,y+h*.763,z],[x,y+h,z],r*.301,brass,7,r*.07)
  for(let i=0;i<3;i++){
    let t=y+h*(.166+.186*i)
    g.rod([x,t,z],[x,t+r*.615,z],r*(1.24-.16*i),i===1?jade:brass,8)
  }
}

function signal(e,land,env,site,index) {
  const first=land.solids.length
  const {x,z,y,r}=site
  const g=new Forge()
  const drum=land.addCylinder(x,z,r,y,-32,site.name)
  drum.tread=lensDeck
  g.at([x,y,z],null,()=>shell(g,env,site,index))
  env.sites.push(solarLens(e,g,site,index))
  land.cladding(first,batch(e,g,site.name+' · receiver'))
}

// Eroded residential needles: a concrete service core, inset floor bands and a
// broken outer exoskeleton. Side modules are climbable all the way to their roofs.
function spire(e,land,env,x,z,w,h,seed,tilt=0,back=false){
  if(!tilt&&([0,4,10,17,22,26,28].includes(seed)||back&&seed%4===3&&w>5.17))
    return rotunda(e,land,env,x,z,w,h,seed,back)
  if(!tilt&&([8,11,14,19,21,29].includes(seed)||back&&seed%4===2&&w>6.11))
    return belfry(e,land,env,x,z,w,h,seed,back)
  const first=land.solids.length
  const rnd=rng(84271+seed)
  const floorY=max(-4,land.ground(x,z))
  const y=floorY+h, d=w*rnd.range(.727,1.167)
  const h0=h+17
  const g=new Forge()
  const flavor=seed%4
  const paint=rnd.choice([stone,limestone,grit,limestone])
  const ax=rnd.range(-.245,.212)
  const origin=v(x,floorY,z)
  let caps=[]
  g.at(origin,[0,ax,tilt],()=>{
    g.box(0,(h-17)*.5,0,w*1.74,h0,d*1.74,night,w*.12)
    g.box(0,h*.52,0,w*1.431,h*.97,d*1.806,basalt)
    const levels=min(24,floor(h/3.7))
    const mod=flavor===1?3:6
    for(let i=0;i<levels;i++){
      const hh=i*h/levels
      const a=i%mod===0
      g.box(0,hh,0,w*(a?2.16:1.883),a?w*.219:.304,d*(a?2.14:1.899),a?stone:iron)
      if(a){
        g.box(0,hh+.147*w,0,w*2.12,w*.066,d*2.114,bronze)
        if(!back&&rnd()>.12){
          const point=v(-w*rnd.range(.04,.65),hh+.129*w,d*1.074).applyQuaternion(quat(0,ax,tilt)).add(origin)
          env.vine(point.x,point.y,point.z,rnd.range(3.8,12),rnd.range(2,6.5),ax,tilt)
        }
      }
      if(rnd()>.41)g.box(0,hh+.55,d*.925,w*.81,.191,.161,i%5||!back?jade:light)
    }
    for(let s of [-1,1]){
      for(let k of [-1,1]){
        let frac=rnd.range(.724,1.028)
        let H=h*frac
        let a=s*w*.765, b=k*d*.73
        g.box(a,(H-16)*.5,b,w*.411,H+16,d*.528,paint,.065*w)
        g.box(s*w*.946,(H-3)*.5,k*d*.65,w*.095,H*.949,d*.321,jade)
        g.box(s*w*.713,H*.5,k*d*.983,w*.083,H*.935,.146,basalt)
        g.box(s*w*.716,H*.58,k*d*.992,w*.031,H*.641,.189,brass)
        if(!back){
          for(let i=1;i<7;i++)g.box(a,H*(.13*i),k*d*.991,w*.325,.084,.063,grit)
        }
        g.box(s*w*.487,H*.507,k*d*.923,w*.084,H*.976,.314,rnd()>.6?bronze:stone)
        if((flavor===2||flavor===3)&&back){
          g.box(s*w*.604,H*.488,k*d*.919,w*.037,H*.88,.396,iron)
          for(let i=1;i<5;i++){
            g.box(s*w*.297,H*(.137*i),k*d*.936,w*.087,H*.092,.113,i===3?lumen:jade)
          }
        }
        g.box(a,H+.12,b,w*.364,.612,d*.489,grit)
        if(rnd()<.72)antenna(g,a,H+.298,b,rnd.range(.312,1.22)*w,.052*w,bronze)
      }
    }
    g.box(0,h-.339,0,w*1.933,.81,d*1.947,limestone,.136)
    if(!back)loggias(g,env,origin,quat(0,ax,tilt),w,d,h,levels,seed,flavor)
    else highWindows(g,env,origin,quat(0,ax,tilt),w,d,h,levels,seed,flavor)
    if(seed===7){
      orrery(g,w,d,h)
      caps.push({x,y:y+1.91*w,z,rx:w*.856,rz:d*.342})
      return
    }
    if(tilt!==0||flavor===2){
      roofBreak(g,w,d,h,seed)
      return
    }
    // The core ends in split fins, exposing the crown machinery between them.
    for(let s of [-1,1]){
      const extra=flavor===3?.81:rnd.range(.26,1.86)
      const crown=extra*w
      if(tilt===0)caps.push({x:x+s*w*.65,y:y+crown,z,rx:w*.169,rz:d*.67})
      g.box(s*w*.65,h+crown*.5,0,w*.324,crown,d*1.39,paint,.066*w)
      g.box(s*w*.471,h+crown*.425,0,.122,crown*.87,d*.74,bronze)
      g.box(s*w*.465,h+crown*.49,0,.16,crown*.7,d*.081,light)
      g.box(s*w*.651,h+crown*.477,d*.71,w*.118,crown*.806,.147,basalt)
      g.box(s*w*.68,h+crown,0,w*.246,.55,d*1.146,grit)
      // Vent banks and traces on the broad sides of each cooling fin.
      const edge=s*w*.816
      g.box(edge,h+crown*.494,0,.118,crown*.716,d*.814,basalt)
      g.box(edge+s*.103,h+crown*.522,0,.106,crown*.54,d*.651,night)
      for(let j=-1;j<=1;j++)g.box(edge+s*.178,h+crown*.561,j*d*.231,.16,crown*.681,d*.063,j?jade:bronze)
      for(let j=0;j<crown/1.41;j++)g.box(edge+s*.272,h+crown*.223+j*.836,0,.171,.145,d*.796,j%5?iron:grit)
      for(let j of [-1,1])g.box(edge+s*.037,h+crown*.432,j*d*.495,.153,crown*.79,.148,bronze)
      if(rnd()<.73)antenna(g,s*w*.62,h+crown,d*.144,w*rnd.range(.617,1.63),w*.042,jade)
    }
    if(flavor===3||flavor===0&&seed!==8){
      g.ring(0,h+w*.457,d*.204,w*.484,w*.396,w*.19,bronze,32)
      g.ring(0,h+w*.457,d*.292,w*.392,w*.369,w*.086,light,32)
    }else{
      g.box(0,h+.127,0,w*.578,.292,d*.872,basalt)
      for(let k=0;k<5;k++)g.box(0,h+.397,-d*.307+k*d*.164,w*rnd.range(.38,.69),.496,.731,iron)
    }
  })
  if(!back){
    land.addBox(x,z,w*.975,d*.977,floorY+h*cos(tilt),floorY-16,'Spire',ax,tilt,floorY)
    for(const c of caps)land.addBox(x+(c.x-x)*cos(ax),z-(c.x-x)*sin(ax),c.rx,c.rz,c.y,y,'Crown',ax)
    env.garden(x,y+.23,z,w*.88,seed===7?1.62:d*.68)
  }else{
    land.addBox(x,z,w*.962,d*.973,floorY+h*cos(tilt),floorY-16,'Aerie',ax,tilt,floorY)
    for(const c of caps)land.addBox(x+(c.x-x)*cos(ax),z-(c.x-x)*sin(ax),c.rx,c.rz,c.y,y,'Crown',ax)
    env.garden(x,y+.12,z,w*.735,d*.6)
  }
  land.cladding(first,batch(e,g,'Aerie '+seed,3,'RUIN TWOSIDE'))
}

// The outer towers have vertical, inset bays rather than residential balconies.
function highWindows(g,env,origin,orientation,w,d,h,levels,seed,flavor){
  const r=rng(27499+seed)
  const step=h/levels
  for(let side=0;side<4;side++){
    g.at([0,0,0],[0,side*HALF,0],()=>{
      const a=side%2?d:w,b=side%2?w:d,at=b*(side%2?.889:.916)
      const bays=flavor===1||w<5?2:4,width=a*.979/bays
      for(let j=0;j<=bays;j++){
        const x=(j-bays*.5)*width
        g.box(x,h*.502,at+.062,.174,h*.99,.314,j%2===0?jade:bronze)
        if(j===0||j===bays)g.box(x,h*.56,at+.188,.129,h*.488,.211,stone)
        if(j===bays)break
        for(let i=0;i<levels;i++){
          if(r()<.116)continue
          const y0=(i+.157)*step,y1=y0+step*.749
          const x0=x+.081,x1=x+width-.081
          g.quad([x0,y0,at],[x1,y0,at],[x1,y1,at],[x0,y1,at],glaze(r.choice(glass)))
          if(r()<.184)g.box(x+width*.5,y1-.54,at+.066,width*.896,.82,.13,r()<.27?bronze:iron)
        }
      }
      for(let i=1;i<levels;i+=4){
        const y=i*step
        g.box(0,y,at+.38,a*1.51,.324,.971,grit)
        g.box(0,y+.21,at+.762,a*1.422,.164,.127,moss)
        if(side===0&&r()<.55){
          const p=v(-a*.362,y+.24,at+.924).applyQuaternion(orientation).add(origin)
          env.vine(p.x,p.y,p.z,r.range(5.,13.),a*.352,Math.atan2(orientation.y,orientation.w)*2,orientation.z*2)
        }
      }
    })
  }
}


function floodgates(e,land,env){
  env.clocks=[]
  for(let [a,b,c,h] of FALLS){
    const first=land.solids.length
    const g=new Forge()
    let w=c*.5
    land.addBox(a,b-12.8,w+.07,8.23,h-.03,h-3.68,'Spillway')
    land.addBox(a,b-18.72,w+1.98,2.35,h+5.197,h-5.67,'Sluice')
    g.at([a,h,b-5.3],null,()=>{
      g.box(0,-2.12,-5.533,c+2.345,3.32,12,night)
      g.box(0,-.793,-6.17,c+1.123,.697,13.51,stone)
      g.box(0,-.633,-6.5,c+.09,.389,13.84,jade)
      g.box(0,.16,-14.,c+4.27,9.331,4.91,basalt,.281)
      g.box(0,4.895,-13.97,c+4.93,.613,5.538,stone,.147)
      g.box(0,4.421,-13.75,c+4.72,.173,5.46,brass)
      g.box(0,1.662,-11.272,c+.65,4.13,.742,dark)
      for(let j=0;j<=Math.floor(c/1.184);j++){
        let x=j*1.184-w
        g.box(x,1.721,-10.793,.296,4.237,.681,jade,.066)
        g.box(x,3.292,-10.344,.471,.929,.284,brass,.064)
      }
      for(let s of [-1,1]){
        let x=s*(w+.759)
        land.addBox(a+x,b-10.21,.791,6.11,h+3.071,h-9.2,'Lock')
        g.box(x,-3.2,-5.,1.585,12.14,12.5,limestone,.291)
        g.box(x,-.415,.776,.721,6.151,1.531,basalt,.153)
        g.box(x,-1.018,1.53,.193,3.12,.216,goldTrace)
        g.box(x,2.873,-2.,1.516,.427,6.838,stone)
        g.box(x,2.018,-.676,1.731,.523,3.88,bronze)
        g.box(x,3.943,-5.615,1.531,3.415,2.38,jade,.18)
        antenna(g,x,5.611,-5.615,2.319,.255,brass)
        env.vine(x+a,h+2.12,b-3.647,6.12,1.44)
      }
      g.box(0,4.231,-5.77,c+1.29,.724,1.588,brass)
      g.box(0,4.939,-5.788,c+1.64,.77,1.76,limestone,.088)
      land.addBox(a,b-11.07,w+1.04,.89,h+5.318,h+3.86,'Lintel')
      g.box(0,4.238,-4.923,c+.53,.392,.206,night)
      g.box(0,4.247,-4.815,c,.057,.083,bronze)
      for(let i=-2;i<=2;i++){
        let x=i*c*.192
        g.box(x,4.96,-4.911,.269,.833,.224,bronze,.043)
        g.box(x,4.223,-4.797,.479,.716,.216,jade,.051)
        g.rod([x,4.243,-4.81],[x,4.243,-4.629],.172,brass,8)
        g.rod([x,4.243,-4.629],[x,4.243,-4.597],.081,i===0?lumen:iron,8)
      }
      for(let s of [-1,1]){
        let x=s*w
        g.ring(x,3.942,-4.674,.758,.521,.314,brass,22)
        g.ring(x,3.942,-4.811,.524,.357,.276,iron,18)
        g.rod([x,3.942,-5.107],[x,3.942,-4.287],.27,bronze,12,.177)
        for(let i=0;i<4;i++)g.box(s*(w+.678),1.424,-.155-i*1.083,1.335,.123,.614,jade)
      }
      mill(e,g,land,env,a,b,c,h)
    })
    land.cladding(first,batch(e,g,'Sluice gates'))
  }
}


export function monuments(e,land){
  const env={
    sites:[],vines:[],gardens:[],plants:[],lamps:[],
    vine(x,y,z,length,w,angle=0,slope=0){this.vines.push({x,y,z,length,w,angle,slope})},
    support(index,mesh){for(let i=index;i<this.vines.length;i++)this.vines[i].surface=mesh.geometry},
    garden(x,y,z,rx,rz){this.gardens.push({x,y,z,rx,rz})},
  }
  vault(e,land,env)
  VENTS.forEach((site,i)=>signal(e,land,env,site,i))
  processional(e,land,env)
  floodgates(e,land,env)
  viaduct(e,land,env,-141,-90,6,31,46,13,[2],1)
  viaduct(e,land,env,-242,11,5,38,66,16,[2,4],2)
  viaduct(e,land,env,-283,-244,5,32.25,41,14,[2,3],3)
  viaduct(e,land,env,57,-191,4,31,53,13,[2],4)
  const towers=[
    [64,-216,8.7,34],[81,-138,5.4,34],[36,-127,4.5,22],[127,-119,5.7,63,.175],
    [-109,-164,9.1,44],[-83,-165,4.8,20],[-101,-180,6.9,26,-.139],
    [74,-328,11,102],[-108,-355,9.6,99],[-126,-346,6.5,68,-.093],
    [216,-273,9,88],[186,-247,9.9,57],[127,-251,5.9,27],[26,-245,5.6,34],
    [-166,-196,10,106],[-179,-158,7,64],[-217,-73,5.565,76,-.11],
    [83,54,12,93],[46,77,7,56,-.053],[193,7,12,81],[-72,57,5.8,23],[-158,27,9,72],
    [-156,-290,7,47],[188,-157,5.7,35],[226,-180,6.2,52],[32,-395,7.4,62],
    [-8,126,9.8,75],[-43,133,4.9,40],[-77,151,6.8,71],[135,144,9.6,89],
  ]
  towers.forEach(([x,z,w,h,t],i)=>spire(e,land,env,x,z,w,h,i,t))
  const rnd=rng(12185)
  for(let i=0;i<39;i++){
    const a=rnd()*TAU,d=rnd.range(240,389)
    let x=sin(a)*d,z=cos(a)*d-160
    if(abs(x)<126&&z<-392)continue
    if(x>0&&z< -320&&x/-z>.36&&x/-z<.62)x+=109
    spire(e,land,env,x,z,rnd.range(3.8,9.2),rnd.range(19,87),100+i,rnd()<.2?rnd.range(-.167,.188):0,true)
  }
  districts(e,land,env)
  env.update=(time,awake)=>{
    for(const c of env.clocks)c.rotor.rotation.z=c.phase-time*c.rate
    env.gate.rotor.quaternion.copy(env.gate.rotation)
    env.gate.rotor.rotateZ(time*.014+awake*.161)
    env.gate.rotor.rotateY(awake*.244+.035*sin(time*.38))
    for(const site of env.sites)site.update(time,e.u.uPlayer.value)
  }
  return env
}

// Inhabited faces have loggias set behind stone ribs. Missing shutters and
// rain-darkened transoms carry across the intact and fractured buildings.
const glass=[metal(0x162628,.211,.581),metal(0x1e3c41,.33,.613),metal(0x355453,.242,.61),metal(0x475c58,.472,.442)]
const shutter=metal(0x826138,.486,.63)
function loggias(g,env,origin,orientation,w,d,h,levels,seed,flavor){
  const rnd=rng(48513+seed)
  const lights=rng(17376+seed)
  const count=w>8?5:3
  const height=h/levels
  for(let side=0;side<4;side++){
    g.at([0,0,0],[0,HALF*side,0],()=>{
      const across=side%2?d:w
      const depth=side%2?w:d
      const face=depth*(side%2?.881:.916)
      const span=across*(side%2?.85:.895)
      const bay=span/count
      for(let i=0;i<levels;i++){
        const y=i*height
        if(rnd()<.069)continue
        const overhang=i%5===0||i%4===2&&side===0&&flavor===0
        for(let j=0;j<count;j++){
          let x=bay*(j+.5)-span*.5
          let x0=x-bay*.456,x1=x+bay*.465
          const door=rnd()<.067,lo=y+height*(door?.085:.21),hi=y+height*.897
          const depth=face+.014*rnd()
          const color=door?dark:rnd.choice(glass)
          const alive=lights()<.114&&!door
          g.quad([x0,lo,depth],[x1,lo,depth],[x1,hi,depth],[x0,hi,depth],door?color:glaze(color,alive))
          if(alive){
            const l=lights()<.258?coolTrace:goldTrace
            g.box(x,hi-.161,depth+.049,bay*.768,.073,.054,l)
            for(let a of [-1,1])g.box(x+a*bay*.373,hi-.49,depth+.046,.063,.642,.06,l)
          }
          if(door||rnd()<.11){
            const span=rnd.range(1.4,2.26)
            g.at([x0,lo,depth+.03],[0,rnd.range(-.544,-.07),0],()=>{
              g.box(bay*.213,span*.5,0,bay*.373,span,.094,shutter)
              g.box(bay*.215,span*.725,.069,bay*.327,.113,.099,brass)
            })
          }
          if(rnd()<.17){
            g.box(x,hi-.34,depth+.076,bay*.86,.617,.19,rnd()<.73?jade:bronze)
            g.box(x,hi-.317,depth+.18,bay*.731,.067,.043,rnd()<.074?lumen:night)
          }
        }
        g.box(0,y+.619,face+.05,span,.242,.243,flavor===1?limestone:grit)
        if(overhang){
          g.box(0,y+.079,face+.572,span+1.27,.413,1.651,stone)
          g.box(0,y-.059,face+1.42,span+1.1,.201,.204,bronze)
          g.box(0,y+.704,face+1.292,span+.53,.125,.113,brass)
          for(let x=-.481;x<.51;x+=.24)g.box(x*span,y+.387,face+1.292,.124,.777,.13,iron)
        }
      }
      for(let j=1;j<count;j++){
        const x=j*bay-span*.5
        g.box(x,h*.5,face+.118,.163,h,.416,j%3===1?jade:grit)
        g.box(x,h*.53,face+.324,.068,h*.83,.071,shutter)
      }
    })
  }
  // The channels that once cooled these high gardens have turned into root beds.
  if(flavor===0||seed===7||seed===14){
    const projections=seed===7?3:2
    for(let i=0;i<projections;i++){
      const y=h*(.421+i*.46/(projections-1))
      const sign=(i%2||seed===7)?1:-1
      const x=sign*w*.801,depth=d*.733
      const width=w*(1.24-.174*i),b=d*.84
      g.box(x,y,depth,width,.654,b,limestone,.067)
      g.box(x,y-.427,depth,width*.943,.398,b*.91,night)
      g.box(x,y-.712,depth,width*.896,.124,b*.88,bronze)
      g.box(x,y+.359,depth,width*.974,.164,b*.975,moss)
      for(let j of [-1,1]){
        const p=v(x+width*.42*j,y+.071,depth)
        const q=v(x-sign*w*.28,y-w*.882,d*.487)
        g.beam(q,p,.441,.579,iron)
        g.rod(q,p,.193,bronze,7,.133)
        g.box(x+j*width*.46,y+.77,depth,.22,1.13,b*.95,stone)
      }
      const pos=v(x,y+.543,depth).applyQuaternion(orientation).add(origin)
      env.garden(pos.x,pos.y,pos.z,width*.419,b*.401)
      for(let j=0;j<2;j++){
        const start=v(x+(j-.5)*width*.511,y+.321,depth+b*.53).applyQuaternion(orientation).add(origin)
        env.vine(start.x,start.y,start.z,rnd.range(4.526,13.273),width*.47,Math.atan2(orientation.y,orientation.w)*2,orientation.z*2)
      }
    }
  }
}

function orrery(g,w,d,h){
  g.at([0,h,0],null,()=>{
    for(let k of [-1,1]){
      g.box(k*.781*w,w*.422,0,w*.305,w*.894,d*1.73,limestone,.31)
      g.box(k*.784*w,w*.522,d*.864,.773,w*.581,.417,iron,.072)
      g.box(k*.781*w,w*.518,d*.917,.216,w*.536,.2,brass)
      g.rod([k*.61*w,w*.79,0],[k*1.367*w,w*.79,0],w*.219,jade,20,w*.129,.142)
      g.rod([k*.98*w,w*.79,0],[k*.975*w,w*1.916,0],.336,iron,8,.098)
      g.rod([k*.98*w,w*.809,0],[k*1.03*w,1.713*w,0],.147,gold,8,.061)
    }
    g.at([0,w*.997,0],[.231,-.296,.11],()=>{
      for(let j=0;j<12;j++){
        const a=j*TAU/12,b=a+TAU/12
        band(g,w*.893,w*.107,0,w*.126,j%3?bronze:limestone,a+.007,b-.007,5)
        band(g,w*.742,w*.041,.35,w*.051,j%2?jade:brass,a,b-.014,6)
        band(g,w*.711,.101,.3,.156,j%3===2?lumen:gold,a,b-.017,6)
        radial(g,a,.824*w,.7,.441,w*.441,.336,j%3?brass:iron)
        radial(g,a+.018,.674*w,.576,.107,w*.188,.214,j%3?brass:light)
      }
      g.at([0,0,0],[-.46,.957,-.342],()=>{
        g.ring(0,0,0,w*.696,w*.605,w*.134,basalt,48)
        g.ring(0,0,w*.079,w*.672,w*.639,w*.041,gold,48)
        g.rod([0,w*.647,0],[0,-w*.657,0],.246,iron,6)
      })
      g.at([0,0,0],[.11,-.415,.961],()=>{
        g.ring(0,0,0,w*.531,w*.489,w*.088,brass,36)
        g.rod([0,w*.513,0],[0,-w*.487,0],.123,brass,6)
        g.orb(0,0,0,w*.157,w*.157,w*.157,sun,16,9)
      })
    })
  })
}
function roofBreak(g,w,d,h,seed){
  const rnd=rng(848+seed)
  for(let k=0;k<6;k++){
    const x=(k/5-.5)*w*1.609,depth=rnd.range(.581,.756)*d*(k%3===1?1:-1)
    const ht=w*rnd.range(.232,.711)*(k===0?1.8:.926)
    const width=w*rnd.range(.182,.311)
    g.at([x,h,depth],[-HALF,0,0],()=>{
      g.loft([[-.156,0,0,width,.21*d],[ht*.711,-.156,-.178,width*.961,.174*d],
        [ht,-.107*w,.033,.235*width,.09*d]],k%3?stone:grit)
    })
    for(let j=0;j<4;j++){
      const dx=rnd.range(-width,width),dz=.174*d*rnd.sign()
      const end=v(x+dx+rnd.range(-.966,.813),h+ht*rnd.range(.946,1.68),depth+dz+.27)
      g.rod([x+dx,h-.164,depth+dz],end,.052,k%3?rust:iron,5)
      if(j===0)g.rod(end,end.clone().add(v(.478,.236,.417)),.045,iron,5)
    }
  }
  for(let i=0;i<3;i++){
    const a=v(-w*.81,h+w*.36,d*.611),b=v(w*.811,h+w*.235,d*.674)
    let p=a
    for(let j=1;j<=16;j++){
      const t=j/16,pt=a.clone().lerp(b,t)
      pt.y-=w*(.389+i*.137)*sin(t*PI)
      pt.z+=d*(.746+i*.06)*sin(t*PI)
      g.rod(p,pt,.081,iron,6)
      p=pt
    }
  }
}
