import {Forge,paint,shade,tint} from './forge.js'
import {v,quat,rng,noise,clamp,UP,TAU,sin,cos,abs} from './math.js'
import {pathX} from './land.js'
import {instances} from './instances.js'

// Tiny rosettes of stonecrop gathering in damp pockets of the road.
// Three overlapping whorls, each younger leaf cupped toward the light.
function stonecrop(){
  const g=new Forge(),r=rng(8345)
  const base=paint(0x282912,0,.836,0,.39)
  const flesh=paint(0x415d21,0,.639,0,.752)
  const bud=paint(0x858741,0,.519,0,.912)
  for(let i=0;i<13;i++){
    const t=i/13
    const length=(1.-.529*t)*r.range(.661,1.)
    const angle=r.range(-.1,.41)+t*1.23
    const w=.196*length
    g.at([0,.267*t,0],[0,i*2.399,0],()=>{
      const tone=shade(tint(flesh,bud,t*t),r.range(.723,1.13))
      const tip=tint(tone,r()<.23?paint(0xb46433):bud,.323)
      const z=cos(angle)*length,y=sin(angle)*length+.241
      for(let j=0;j<=4;j++){
        const u=j*.25
        const width=w*(.077+sin(Math.PI*u)**.64)*(.718+.514*u)
        const pitch=angle+.37-.786*u
        const pigment=tint(tint(base,tone,clamp(1.386*u)),tip,u**3)
        const k=g.count
        for(const x of [-1,0,1]){
          const rise=.083*sin(Math.PI*u)-width*.23*x*x
          g.vertex(v(width*x+.032*u,y*u+rise,z*u),v(.659*x,cos(pitch),-sin(pitch)),
            shade(pigment,x===0?1.12:.937),(x+1)*.5,u)
        }
        if(j)g.index.push(k-3,k,k-2,k-2,k,k+1,k-2,k+1,k-1,k-1,k+1,k+2)
      }
    })
  }
  return g.geometry()
}

export function roadside(e,land,near,template){
  const r=rng(161135)
  const normal=v()
  const chips=template.clone(),uv=chips.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setX(i,-144.)
  const hues=[[1.254,1.221,1.176],[.871,.737,.618],[.561,.613,.662],[.627,.597,.518],[1.165,1.038,.913],[.94,.914,.926]]
  const bits=[],sprouts=[]
  // Use the same rock forms on both sides of the road. Larger stones
  // roll off its crown and the grit settles in recesses between slabs.
  for(const sample of near){
    const [p,,s]=sample
    const g=land.grout(p.x,p.z)
    if(g>.991&&s.x>.067&&r()<.629)continue
    const tone=r.choice(hues)
    sample[3]=sample[3].map((c,i)=>.772*tone[i]*(.802+.198*c))
    bits.push(sample)
  }
  for(let j=0;j<7328;j++){
    const z0=r.range(-110.,41.)
    if(z0< -40.&&z0> -62.)continue
    const side=r.range(-4.17,4.17),x0=pathX(z0)+side
    const near=land.grout(x0,z0)
    if(near<.241||near>.982)continue
    const vigor=noise(x0*.92,z0*.832)*.581+noise(x0*2.18,z0*2.16)*.383
    const seedling=r()<clamp(.151+.23*vigor+.084*abs(side))&&x0*x0+z0*z0>11.52
    const width=r.range(.083,.363),count=seedling?r.range(1,3):r.range(2,13)
    const density=clamp(.864+vigor*.442,.523,1.282)
    for(let i=0;i<count;i++){
      const theta=r()*TAU,drift=i===0?0:width*r()**1.26
      const x=x0+sin(theta)*drift,z=z0+cos(theta)*drift
      const y=land.planting(x,z,normal)
      if(normal.y<.698||land.paving(x,z,y)>y+.013)continue
      const pose=quat().setFromUnitVectors(UP,normal).multiply(quat(0,r()*TAU,0))
      if(seedling){
        const d=density*r.range(.046,.147)*(i===0?1.15:.817)
        const hue=r.range(.754,1.114)
        sprouts.push([v(x,y-.109*d,z),pose,v(d,d*.753,d),[hue*.883,hue*.931,hue]])
      }else{
        const d=.007+density*(.052*r()**2+(i===0?.019:0))
        const tone=r.choice(hues),dust=r.range(.724,1.014)
        const tilt=quat(r.range(-.391,.324),0,r.range(-.164,.274))
        bits.push([v(x,y-.087*d,z),pose.multiply(tilt),v(d,d*r.range(.356,.729),d*r.range(.441,1.14)),
          tone.map(c=>c*dust)])
      }
    }
  }
  instances(e,chips,e.material('RUIN TWOSIDE'),bits,'Scree',1,'chip')
  instances(e,stonecrop(),e.material('FOLIAGE TWOSIDE'),sprouts,'Stonecrop',1,'chip')
}
