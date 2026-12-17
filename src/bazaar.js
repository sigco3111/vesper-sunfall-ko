import {Forge,paint,metal,shade} from './forge.js'
import {v,rng,PI,TAU,HALF,min,max,abs,floor,cos,sin} from './math.js'
import {basalt,stone,grit,night,dark,brass,iron,jade,gold,bronze,rust,goldTrace,batch} from './masonry.js'
import {droop} from './tram.js'

const pair=[-1,1]
const boards=[0x715032,0x61402c,0x664f35,0x645437,0x7e6341,0x52452d].map(c=>paint(c))
const fired=[0xac6840,0x84492d,0xa28163,0x816043,0x946146].map(c=>paint(c,.012,.64))
const enamel=metal(0x2c5552,.299,.485)
const shirt=paint(0x973829,0,.892,7.5)
const sack=paint(0xb79c69,.013,.938,7.5)

function pitcher(g,r,x,y,z,k,broken=false){
  const clay=r.choice(fired)
  const top=broken?.518:.905
  g.at([x,y,z],[-HALF,0,0],()=>{
    let body=[[0,.198],[.062,.212],[.128,.209],[.278,.285],[.481,.31]]
    body.push(...(broken?[[.506,.297],[.516,.254],[.451,.258]]:
      [[.57,.306],[.635,.261],[.761,.121],[.834,.124],[.871,.173],[.924,.172],[.926,.116],[.768,.09]]))
    body.push([.401,.276],[.227,.206],[.12,.183],[.118,.008])
    g.turn(body,clay,14,false)
    for(let k of [.383,.413,.454])g.ring(0,0,k,.312,.291,.021,stone,14)
    if(!broken){
      g.ring(0,0,.894,.18,.168,.038,r()<.41?enamel:bronze,16)
      for(let s of pair)g.at([.214*s,0,.716],[HALF,0,0],()=>{
        g.ring(0,0,0,.163,.117,.066,clay,9,s===1?[-1.151,2.017]:[PI-2.017,PI+1.151])
      })
    }
    if(broken)for(let k=0;k<8;k++){
      const a=k*PI*.25,b=a+.533
      g.tri([cos(a)*.298,sin(a)*.298,.482],[cos(b)*.297,sin(b)*.297,.484],
        [cos(b-.27)*.217,sin(b-.237)*.213,r.range(.496,.694)],clay)
    }
  },[k,k,k])
}

function box(g,r,x,y,z,rot,full){
  g.at([x,y,z],[0,rot,0],()=>{
    for(let s of pair){
      for(let j of pair)g.box(s*.486,.267,j*.361,.078,.538,.077,r.choice(boards))
      for(let j=0;j<3;j++){
        g.box(0,.113+.172*j,.373*s,1.086,.144,.045,r.choice(boards))
        if(j!==2||full)g.box(s*.52,.113+.172*j,0,.049,.141,.758,r.choice(boards))
      }
      g.beam([-.448,.067,s*.397],[.441,.506,s*.397],.076,.062,r.choice(boards))
    }
    for(let i=-2;i<=2;i++){
      g.box(i*.197,.049,0,.187,.084,.771,r.choice(boards))
      if(full)g.box(i*.197,.532,0,.187,.068,.759,r.choice(boards))
    }
  })
}

function shadecloth(g,r,colour,tilt){
  const n=24,m=14
  const start=g.count
  for(let i=0;i<=n;i++){
    const u=i/n,a=u*PI
    const wear=r()*.11+(i>14&&i<18?r()*.146:0.)
    for(let j=0;j<=m;j++){
      const t=j/m,l=t-wear*t**4
      const fold=.084*sin(a*13.07)*sin(t*PI)
      const x=(u-.5)*5.231,z=(l-.5)*3.672
      const high=.965*sin(l*PI)+fold
      const y=3.36+high-.316*sin(a)+tilt*x-(j===m?.269:0.)
      const s=v(-tilt+.047*sin(a*3.94),1.,-.713*cos(l*PI)).normalize()
      const red=shade(colour,r.range(.93,1.03))
      const k=g.vertex(v(x,y,z),s,i%5===1||i===0?sack:red,65.+u,t)
      if(i&&j){
        const a=k-m-2,b=k-m-1
        if(!(i>13&&i<17&&j>10))g.index.push(a,b,k,a,k,k-1)
      }
    }
  }
  for(let s of pair){
    let last
    for(let i=0;i<=9;i++){
      const t=i/9,p=v(2.612*s,3.34+.944*sin(t*PI)+tilt*2.612*s,(t-.5)*3.538)
      if(last)g.rod(last,p,.061,rust,6)
      last=p
    }
  }
  for(let j of [-1,0,1]){
    const y=3.342+(j===0?.973:0.)
    droop(g,v(-2.612,y-tilt*2.612,1.685*j),v(2.612,y+tilt*2.612,1.685*j),.317,.052,rust)
  }
}

function stall(g,ward,r,x,z,h,angle,cover){
  const {land,env}=ward
  const tilt=cover===0?-.126:r.range(-.058,.067)
  g.at([x,h,z],[0,angle,0],()=>{
    for(const s of pair){
      for(const j of pair){
        const a=s*2.512,b=j*1.488,height=3.636+tilt*a
        g.rod([a,.01,b],[a,height,b],.096,r.choice(boards),8,.068)
        g.rod([a,.04,b],[a,.337,b],.141,iron,8,.166)
        g.rod([a,height-.431,b],[a,height-.363,b],.127,bronze,8)
        g.beam([a,height-.97,b],[a-.886*s,height-.357,b],.074,.117,r.choice(boards))
        if(s<0&&j>0){
          const pt=v(a,height-.459,b).applyMatrix4(g.frame)
          env.vine(...pt.toArray(),2.943,.774,angle+ward.yaw)
          env.plants.push([pt,v(0,.2,1).transformDirection(g.frame),.917,1])
        }
        const p=v(a,-.06,b).applyMatrix4(g.frame),q=v(a,height,b).applyMatrix4(g.frame)
        land.addRail(p,q,.127)
      }
      if(cover===0&&s<0)continue
      for(let j=0;j<7;j++)g.box(0,.949,s*.917+.13*(j-3),4.241,.082,.126,r.choice(boards))
      for(let y of [.122,.823])g.box(0,y,s*1.248,4.224,.129,.109,green)
      for(let k of [-1,0,1])for(let j of pair)g.box(k*1.943,.474,s*.934+j*.332,.124,.957,.129,r.choice(boards))
      for(let j=0;j<6;j++){
        if(r()>.269)pitcher(g,r,(j-2.5)*.716,.99,s*.966,r.range(.548,1.),r()<.369)
      }
    }
    box(g,r,-.503,.014,1.924,.129,true)
    box(g,r,-.514,.563,1.927,-.08,false)
    pitcher(g,r,.499,.041,1.669,1.11,false)
    pitcher(g,r,1.13,.062,1.867,.752,true)
    if(cover>=0)shadecloth(g,r,cover===1?shirt:sack,tilt)
    if(cover>=0){
      const p=v(0,2.431,1.47).applyMatrix4(g.frame)
      g.rod([0,2.683,1.476],[0,3.085,1.476],.028,iron,6)
      g.orb(0,2.601,1.476,.148,.177,.156,goldTrace,9,4)
      env.lamps.push({p})
    }
    const p=v(0,0,0).applyMatrix4(g.frame)
    land.addBox(p.x,p.z,2.36,1.522,p.y+(cover>=0?3.926:1.268),p.y-.14,'Stall',angle+ward.yaw)
    const point=v(1.906,.046,.382).applyMatrix4(g.frame)
    env.plants.push([point,v(0,.31,1).transformDirection(g.frame),1.423,0])
  })
}
const green=metal(0x416258,.47,.671)

function pile(g,ward,r,x,z,h,angle,size){
  const {env,land}=ward
  g.at([x,h+.021,z],[0,angle,0],()=>{
    box(g,r,.1,.014,.1,-.094,true)
    if(size>1)box(g,r,.072,.584,.116,.242,false)
    for(let k=0;k<size;k++){
      const x=.848+k*.526
      pitcher(g,r,x,.016,r.range(-.083,.174),r.range(.646,1.007),r()<.36)
    }
    if(size>=2){
      const root=v(-.622,.005,.234).applyMatrix4(g.frame)
      env.plants.push([root,v(0,.49,1).transformDirection(g.frame),.826,0])
    }
    const pt=v(.044,0,.062).applyMatrix4(g.frame)
    land.addBox(pt.x,pt.z,.552,.447,pt.y+(size>1?1.073:.612),pt.y-.176,'Crate',ward.yaw+angle)
  })
}

export function bazaar(ward){
  const {land,e,env,origin,rotation}=ward
  const r=rng(21894),g=new Forge()
  const first=land.solids.length
  g.at(origin,rotation,()=>{
    stall(g,ward,r,-9.364,4.714,0,HALF,1)
    stall(g,ward,r,14.453,5.387,0,-HALF,0)
    stall(g,ward,r,13.111,36.754,-5.64,.05,1)
    stall(g,ward,r,-10.193,35.249,-5.64,-.239,-1)
    for(let [x,z,a,n,b=0] of [
      [8.545,-8.832,.13,2],[-3.428,-9.033,.026,1],[-9.174,-8.812,-.234,2],
      [-14.113,.453,-HALF,.9],[16.436,9.604,-HALF,2],[27.34,-6.511,-.038,2],
      [-40.92,-8.166,.149,2],[-43.31,-7.427,.292,1],[-51.231,.0,.175,3],
      [-13.26,38.619,-.174,1,-5.64],[7.485,32.637,-.114,2,-5.64]
    ])pile(g,ward,r,x,z,b,a,n)
    // A trio of suspended shop lights along the colonnade.
    for(let [x,z] of [[-10.486,-9.21],[.177,-9.25],[11.882,-9.362]]){
      g.rod([x,3.947,z-1.41],[x,3.956,z+.44],.067,jade,8)
      g.rod([x,3.396,z-.674],[x,3.967,z+.121],.049,rust,7)
      g.rod([x,3.144,z+.144],[x,4.173,z+.144],.031,bronze,6)
      g.rod([x,3.273,z+.144],[x,3.569,z+.144],.282,green,8,.081)
      g.rod([x,2.803,z+.144],[x,3.278,z+.144],.174,goldTrace,8,.223)
      g.rod([x,2.714,z+.144],[x,2.864,z+.144],.063,bronze,8,.196)
      env.lamps.push({p:v(x,2.75,z+.392).applyMatrix4(g.frame)})
    }
  })
  land.cladding(first,batch(e,g,'The potters’ exchange',2))
}
