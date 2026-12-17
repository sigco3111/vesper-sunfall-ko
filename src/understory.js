import {v,quat,noise,fbm,rng,sin,cos,PI,TAU,floor,max,min,abs,smooth,clamp} from './math.js'
import {Forge,paint,shade} from './forge.js'
import {card,spray,leafPaint,grow} from './arbor.js'
import {instances} from './instances.js'
import {pathDist,FALLS,VENTS} from './land.js'

const polar=(a,d,h=0)=>v(d*cos(a),h,d*sin(a))
const brush=[
  [0x435b26,0x5d762f,0x637733,0x47592a,0x798b36],
  [0x5b772a,0x557132,0x40652b,0x687d36,0x628434],
  [0x68933e,0x4d7e2b,0x38652b,0x659536,0x366036],
  [0x8d903e,0x929057,0xb0a252,0x7b8a4b,0x7b8a37],
]
const bark=paint(0x513a22,0,.868,0,.73)

// Perennial scrub, with tangled stems beneath the windward edges. These
// plants persist as the rider leaves the valley floor. The same seed
// locates each major growth point across the three visible detail bands.
function shrub(kind,level){
  const g=new Forge(),r=rng(47937+217*kind),twigs=rng(481*kind+81)
  const leaves=brush[kind]
  const fern=kind===2,rush=kind===3
  const height=[.943,1.542,.694,.938][kind]
  const count=[8,10,9,8][kind]
  for(let i=0;i<count;i++){
    const a=i*2.39996+r.range(-.149,.27)
    const u=(i+.5)/count
    const h=height*(.48+.633*u)*r.range(.821,1.213)
    const len=(1.099-u*.731)*r.range(.669,1.078)*(rush?.61:1.)
    const origin=polar(a,len*.134,-.196)
    const fork=polar(a+.116,len*.493,h*.45)
    const top=polar(a,len,h)
    const n=polar(a,.889,1.)
    const main=leafPaint(r.choice(leaves),rush?6:fern?3:kind===1?4:0,.721+.236*u)
    const side=polar(a+PI*.5,r.range(.438,.733),r.range(-.132,.184))
    if(!level){
      if(i%2===0)card(g,origin,top.clone().multiplyScalar(1.21),side.multiplyScalar(1.53),n,main,.523)
      continue
    }
    if(level===2&&!rush&&!fern){
      grow(g,[[origin,.022],[fork,.014],[top,.0027]],bark,5,a)
    }
    if(level===2)spray(g,origin,top,side,n,main,a)
    else card(g,origin,top,side,n,main)
    const shoots=level===2?8:2
    for(let j=0;j<shoots;j++){
      const s=j%2?1:-1
      const t=(j+.31)/shoots
      const at=t>.5?fork.clone().lerp(top,2*t-1.):origin.clone().lerp(fork,2*t)
      const az=a+s*(1.13-.483*t)+twigs.range(-.28,.31)
      const amount=twigs.range(.284,.691)*(.88+.27*h)
      const dir=polar(az,amount*(rush?.51:1.),amount*twigs.range(.47,1.01))
      const across=polar(az+PI*.5,amount*.637,.151*s*amount)
      const tip=at.clone().add(dir)
      const paint=leafPaint(twigs.choice(leaves),rush?11:fern?10:8,.682+.298*t)
      if(rush)paint[0]*=1.269
      if(level===2)spray(g,at,tip,across,n,paint,az,1)
      else card(g,at,tip,across,n,paint,.731)
    }
    if(level===2&&kind===0&&i%3!==0){
      // Small red berries gather only on the exposed tips.
      const at=top.clone().lerp(fork,.176)
      for(let j=0;j<5;j++){
        const tint=leafPaint(0xc83b12,7,.84)
        const p=at.clone().add(polar(2.399*j,.036,.058*sin(j)))
        const tip=p.clone().add(v(0,.053,0))
        for(let k=0;k<2;k++)card(g,p,tip,polar(a+k*PI*.5,.042),polar(a+k*PI*.5,1,.389),tint)
      }
    }
  }
  return g.geometry()
}

const species=['Berry scrub','Young beeches','Bracken','Rushes']
export function understory(e,land){
  const r=rng(589671)
  const groups=species.map(()=>[])
  const n=v(),mat=e.material('FOLIAGE TWOSIDE')
  function plant(x,z,kind,size){
    const y=land.planting(x,z,n)
    if(y<.039||y>119||n.y<.471)return
    if(abs(x)<33&&z<84&&z> -123&&pathDist(x,z)<3.57+size*1.891)return
    if(land.ground(x,z)-y>.36)return
    if(FALLS.some(([u,b,w,h])=>abs(x-u)<w*.5+1.496&&z>b-24&&z<b+3.1&&abs(y-h)<5))return
    if(VENTS.some(p=>abs(x-p.x)<p.r+.6&&abs(z-p.z)<p.r+.7&&abs(y-p.y)<2.41))return
    if(y<1.91)kind=3
    if(n.y<.672)kind=2
    if(z> -46&&abs(x)<18)size*=.65
    const s=size*(.76+.211*n.y)
    const light=r.range(.842,1.238)
    const tint=[light,light*r.range(.951,1.094),light*r.range(.936,1.197)]
    const pt=[v(x,y-.037,z),quat(n.z*.386,r()*TAU,-n.x*.346),v(s*r.range(.844,1.29),s,s),tint]
    groups[kind].push(pt)
  }
  for(let z0=-574;z0<260;z0+=3.79)for(let x0=-413;x0<413;x0+=3.79){
    const x=x0+3.79*r(),z=z0+3.79*r()
    if(x*x+(z+160)*(z+160)>198102)continue
    const y=land.planting(x,z,n)
    if(y<.052||y>113||n.y<.521)continue
    const damp=fbm(x*.044,z*.041,3)+.719*(1.-smooth(1.,7.,y))
    const pool=fbm(x*.118+6.,z*.127+19.,3)+damp*.831
    if(pool<r()*.881-.384)continue
    const kind=damp>.339?2:noise(x*.087,z*.076)>.383?1:0
    const size=r.range(.58,1.65)
    plant(x,z,kind,size)
    const count=floor(r.range(1.794,5.3)+pool*1.68)
    const a=r()*PI
    for(let j=0;j<count;j++){
      const d=r.range(.481,3.57),angle=a+j*2.39996
      plant(x+d*cos(angle),z+d*sin(angle),r()<.681?kind:2,size*r.range(.317,.917))
    }
  }
  // The slopes under the overlook and both landing shoulders.
  for(let i=0;i<654;i++){
    const z=r.range(-116,48),x=r.range(-21,22)
    const palette=abs(x)<11?0:r()<.861?2:1
    plant(x,z,palette,r.range(.391,1.482))
  }
  for(let kind=0;kind<groups.length;kind++){
    const points=groups[kind]
    const spheres=new Float32Array(points.length*4)
    for(let i=0;i<points.length;i++){
      const [p,,s]=points[i],size=.539+.462*s.y
      spheres.set([p.x,p.y+.39*s.y,p.z,1/(size*size)],i*4)
    }
    for(let level=0;level<3;level++){
      const mesh=shrub(kind,level)
      instances(e,mesh,mat,points,species[kind],level===0?2:1,'shrub',
        {spheres,level,near:26,far:69.,limit:248.})
    }
  }
  return groups.map(g=>g.length)
}
