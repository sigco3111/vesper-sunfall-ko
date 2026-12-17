import {instances} from './instances.js'
import {roadBed} from './paving.js'
import {paint} from './forge.js'
import {erodedStone} from './outcrop.js'
import {cliffPlants,ledges} from './cliffside.js'
import {roadside} from './roadside.js'
import {noise,fbm,rng,v,quat,clamp,mix,smooth,sin,cos,TAU,max,min,PI,abs,hypot,sq,floor} from './math.js'
import {pathDist,channel,FALLS,MAP,EDGE,CENTER} from './land.js'

// Rasterize the upper envelope of the same instance triangles used for drawing.
// The outcrops become part of the grip surface without doing triangle queries
// each time a toe, a flight spar or the chase camera probes a cliff.
function rockEnvelope(land,groups,presets){
  const base=land.field,h=base.slice(),width=MAP+1
  const a=v(),b=v(),c=v()
  for(const {kind,points} of groups.values()){
    if(kind<4)continue
    const {attributes,index}=presets[kind][1]
    const xyz=attributes.position.array,ix=index.array
    for(const [p,q,s] of points){
      if(p.y+s.y*1.17<-.8)continue
      for(let j=0;j<ix.length;j+=3){
        a.fromArray(xyz,3*ix[j]).multiply(s).applyQuaternion(q).add(p)
        b.fromArray(xyz,3*ix[j+1]).multiply(s).applyQuaternion(q).add(p)
        c.fromArray(xyz,3*ix[j+2]).multiply(s).applyQuaternion(q).add(p)
        const ux=b.x-a.x,uz=b.z-a.z,vx=c.x-a.x,vz=c.z-a.z
        const det=ux*vz-uz*vx
        if(abs(det)<.00001)continue
        const x0=Math.ceil(min(a.x,b.x,c.x)),x1=max(a.x,b.x,c.x)
        const z0=Math.ceil(min(a.z,b.z,c.z)),z1=max(a.z,b.z,c.z)
        for(let z=z0;z<=z1;z++){
          let k=(z+EDGE-CENTER)*width+x0+EDGE
          for(let x=x0;x<=x1;x++,k++){
            const du=((x-a.x)*vz-(z-a.z)*vx)/det
            if(du<0||du>1)continue
            const dv=((z-a.z)*ux-(x-a.x)*uz)/det
            if(dv>=0&&du+dv<=1)h[k]=max(h[k],a.y+du*(b.y-a.y)+dv*(c.y-a.y))
          }
        }
      }
    }
  }
  // Round the isolated sub-metre teeth that would otherwise catch a forepaw.
  const contacts=base.slice()
  for(let k=width+1;k<h.length-width-1;k++){
    if(h[k]===base[k])continue
    const mean=.25*(h[k-1]+h[k+1]+h[k-width]+h[k+width])
    contacts[k]=max(base[k],h[k]+clamp(.224*(mean-h[k]),-.52,.22)-.086)
  }
  return contacts
}

const stone=paint(0x827c6b),wall=paint(0x797a72),dark=paint(0x484848),wet=paint(0x425253)
function stoneLods(e,kind,stones,points){
  const spheres=new Float32Array(points.length*4)
  for(let j=0;j<points.length;j++){
    const [p,,s]=points[j]
    const size=max(s.x,s.y*.742,s.z)
    p.toArray(spheres,4*j)
    spheres[4*j+3]=1./sq(size)
  }
  for(let level=0;level<3;level++){
    const lod={level,spheres,near:5.6,far:17.8,blend:true}
    instances(e,stones[kind][level],e.material('CRAG TWOSIDE'),points,'Fractured limestone',3,'rock',lod)
  }
}
export function geology(e,land,env){
  const rnd=rng(1944)
  const presets=[stone,stone,dark,wet,wall,wall,wet,stone].map((mat,i)=>erodedStone(i,mat))
  const groups=new Map()
  const near=[]
  function scatter(x,y,z,sx,sy,sz,yaw,tilt,kind,alpha=1){
    if(z< -160&&z> -255&&x>-61&&x<-4){
      const dx=x-channel(z)
      const clearance=5.527+.736*max(sx,sz)+.464*sin(.196*z)
      if(abs(dx)<clearance)x+=Math.sign(dx)*(clearance-abs(dx))
    }
    const region=kind
    if(!groups.has(region))groups.set(region,{kind,points:[]})
    const tint=alpha*rnd.range(.81,1.134)
    groups.get(region).points.push([v(x,y,z),quat(tilt,yaw,rnd.range(-.161,.161),'YXZ'),v(sx,sy,sz),
      [tint,tint*rnd.range(.975,1.035),tint*rnd.range(.945,1.072)]])
  }
  for(let i=0;i<19100;i++){
    const x=rnd.range(-375,375),z=rnd.range(-517,146)
    const h=land.ground(x,z)
    const proximity=hypot(x,z+136)
    if(h< -3.0||pathDist(x,z)<11.36&&z>-132&&z<48)continue
    if(abs(x)<36&&z>-62&&z<36)continue
    const normal=land.normal(x,z,1.6)
    let cliff=normal.y<.717
    if(!cliff&&rnd()>.075)continue
    if(FALLS.some(([a,b,w,y])=>abs(x-a)<w*.57+4&&abs(z-b)<11&&h>y-10))continue
    let yaw=Math.atan2(normal.x,normal.z)
    if(cliff){
      let size=rnd.range(1.78,6.82)
      if(proximity>317)size*=1.06
      let up=size*rnd.range(1.34,2.484)
      let k=4+floor(rnd()*4)
      scatter(x-normal.x*.84,h-up*.672,z-normal.z*.84,size,up,size*.519,yaw+rnd.range(-.503,.503),rnd.range(-.217,.15),k)
      if(rnd()<.43)for(let j=0;j<3;j++){
        let r=size*rnd.range(.143,.539)
        const side=rnd.range(-.848,.781)*size
        scatter(x+normal.x*size*.413+normal.z*side,h-up*rnd.range(.105,.93),z+normal.z*size*.413-normal.x*side,r,r*rnd.range(1.88,3.31),r*.72,yaw,.06,k,.966)
      }
    }else{
      const size=rnd.range(.36,2.97)
      const sy=size*rnd.range(.481,1.56)
      scatter(x,h-size*.39,z,size,sy,size*.79,rnd()*TAU,rnd.range(-.34,.34),floor(rnd()*4))
      const rise=sy*.913-size*.39
      if(rise>1.21&&h>-.1&&normal.y>.843&&!land.nearby(x,z,size+1.6).some(s=>s.y>h&&s.base<h+rise)){
        const boulder=land.addCylinder(x,z,size*.693,h+rise,h-1.6,'Boulder')
        boulder.natural=true
      }
    }
  }
  // Individual stones break up the straight margins of the pilgrim road.
  for(let i=0;i<1235;i++){
    let z=rnd.range(-109,29)
    const x=rnd.range(-18.4,18.4)
    const side=pathDist(x,z)
    if(side<3.45)continue
    const size=rnd()**3*(side>6.8?1.58:.591)+.041
    const y=roadBed(land,x,z)
    scatter(x,y-.141*size,z,size,rnd.range(.431,.872)*size,.722*size,rnd()*TAU,rnd.range(-.32,.31),floor(rnd()*4))
  }
  for(let i=0;i<3200;i++){
    const x=rnd.range(-7,7),z=rnd.range(-48,9)
    let q=pathDist(x,z)
    const size=.009+.124*rnd()**3
    const y=roadBed(land,x,z)
    if(q<1.798&&rnd()<.687)continue
    near.push([v(x,y-.031*size,z),quat(rnd()*.58,rnd()*TAU,rnd()*.47),v(size,size*.476,size*.693),
      [rnd.range(.751,1.18),rnd.range(.77,1.136),rnd.range(.791,1.118)]])
  }
  const roots=ledges(land,scatter)
  for(const {kind,points} of groups.values()){
    stoneLods(e,kind,presets,points)
  }
  roadside(e,land,near,presets[1][0])
  const contacts=rockEnvelope(land,groups,presets)
  cliffPlants(e,land,roots.concat(env.plants||[]),groups,presets)
  return contacts
}
