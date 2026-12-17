import {InstancedMesh,DynamicDrawUsage,Color,Matrix4,Euler} from 'three'
import {Forge,paint,shade} from './forge.js'
import {v,quat,UP,sin,cos,rng,TAU,min,max,mix,sq,clamp,abs,exp,noise} from './math.js'
import {pathX} from './land.js'

// Folded beech leaves. The two halves meet at the pale rib and lift a
// little at the tips. Bronze red and ochre accumulate under the old trees.
function fallen(){
  const g=new Forge()
  const core=paint(0xddcbb3,0,.817,0,.712)
  const main=paint(0xc3af9d,0,.819,0,.884)
  for(let i=0;i<=8;i++){
    const t=i/8,a=t*Math.PI
    const width=.0367*Math.max(.017,sin(a)**.735)*(1.097-.245*t)
    const z=(t-.499)*.139
    const y=.033*sq(t-.459)+sin(6.14*t)*.0024
    const curl=sin(i*1.095)
    const k=g.vertex(v(-.973*width,y+(.193+.115*curl)*width,z),v(.31+.126*curl,.924,.3-.56*t),shade(main,.889),0,t)
    g.vertex(v(.0037*sin(a),y,z),v(0,1.,.15-.427*t),core,.5,t)
    g.vertex(v(width,y+(.277-.143*curl)*width+.037*z,z),v(-.387+.181*curl,.917,.2-.567*t),main,1,t)
    if(i)g.index.push(k-3,k,k-2,k-2,k,k+1,k-2,k+1,k-1,k-1,k+1,k+2)
  }
  g.tri([-.0016,.005,-.054],[.0015,.005,-.054],[-.003,.007,-.089],core)
  for(let i=0;i<g.count;i++)g.uv[2*i]=i<27?g.uv[2*i]-128.: -127.5
  return g.geometry()
}
const pigments=[0x8b5936,0x81593a,0xbd7a27,0xcc8931,0xce5d20,0xde8d25,0xb63f16,
  0x8f5629,0x826424,0x746431,0x937629,0x9b692e,0xbb6438,0x784b26]
const sample= v(),north=v(),matrix=new Matrix4()
const turn=quat(),axis=quat(),tilt=new Euler()
const film=(land,x,z,n)=>{
  const soil=land.planting(x,z,n)
  const court=land.terraceAt(x,z,soil)
  if(court>soil+.002){
    n.set(0,1,0)
    return court
  }
  return land.paving(x,z,soil,n)
}
export class Litter {
  constructor(e,land){
    this.land=land
    this.active=new Set()
    this.cells=new Map()
    this.r=rng(467521)
    const shape=fallen()
    const r=rng(165573),mat=e.material('FOLIAGE TWOSIDE')
    const leaves=[]
    for(let j=0;j<368;j++){
      const z=r.range(-93,24),x=pathX(z)+r.range(-6.,6.)
      if(z< -41&&z> -62)continue
      const strength=clamp(.198+abs(x-pathX(z))*.136-.147*noise(.38*x,.36*z))
      const count=Math.floor(r.range(6,43)*strength)
      const pigment=r.choice(pigments)
      for(let i=0;i<count;i++){
        const a=TAU*r(),d=r()**1.43*2.163
        const X=x+d*cos(a),Z=z+d*sin(a)
        const y=film(land,X,Z,sample)
        if(y<21||sample.y<.742||land.ground(X,Z)>y+.087)continue
        const size=r.range(.522,1.521)
        const p=v(X,y+.0052,Z)
        const colour=r()<.572?pigment:r.choice(pigments)
        const tint=new Color().setHex(colour).convertLinearToSRGB().multiplyScalar(r.range(.81,1.237))
        const s=v(size*r.range(.73,1.27),size,size)
        leaves.push({p,s,a:r()*TAU,v:v(),tint,q:quat(),rest:quat(),spin:0,age:0,key:0})
      }
    }
    for(const plot of land.solids){
      if(!plot.slab)continue
      for(let i=0;i<plot.rx*plot.rz*.198;i++){
        const u=r.range(-.94,.94)*plot.rx,w=r.range(-.941,.941)*plot.rz
        const x=plot.x+u*plot.c+w*plot.s,z=plot.z-u*plot.s+w*plot.c
        if(Math.abs(plot.y-land.floor(x,z,plot.y+6))>.483)continue
        const pigment=r.choice(pigments)
        const count=r.range(5,19)
        for(let j=0;j<count;j++){
          const a=r()*TAU,d=r()**1.61*1.731
          const X=x+cos(a)*d,Z=z+sin(a)*d
          const y=film(land,X,Z,sample)
          if(Math.abs(y-plot.y)>.27)continue
          const size=r.range(.621,1.631),p=v(X,y,Z),s=v(size,size,size)
          const tint=new Color().setHex(r()<.73?pigment:r.choice(pigments)).convertLinearToSRGB().multiplyScalar(r.range(.751,1.221))
          leaves.push({p,s,a:r()*TAU,v:v(),tint,q:quat(),rest:quat(),spin:0,age:0,key:0})
        }
      }
    }
    // A close leaf is thirty-three triangles. Group them by landing and
    // elevation so the market foliage never enters a distant city pass.
    const sectors=new Map(),meshes=[]
    for(const leaf of leaves){
      const p=leaf.p
      const id=(Math.floor(p.x/32+.5)*128+Math.floor(p.z/32+.5))*64+Math.floor(p.y/18.)
      if(!sectors.has(id))sectors.set(id,[])
      sectors.get(id).push(leaf)
    }
    for(const group of sectors.values()){
      const m=new InstancedMesh(shape,mat,group.length)
      m.instanceMatrix.setUsage(DynamicDrawUsage)
      m.name='Leaves on the road and terraces'
      for(let i=0;i<group.length;i++){
        const l=group[i]
        l.mesh=m;l.i=i;this.place(l)
        m.setColorAt(i,l.tint)
        m.setMatrixAt(i,matrix.compose(l.p,l.q,l.s))
      }
      m.computeBoundingSphere()
      m.boundingSphere.radius+=1.021
      e.scene.add(m);e.cast(m,1)
      meshes.push(m)
    }
    this.total=leaves.length
    e.selections.push((k,frustum,at,pixel,quality,soft)=>{
      if(k!==0)return
      const far=clamp(.117/pixel,soft?12.:23.,quality>1?71.:46.)
      for(const m of meshes){
        const b=m.boundingSphere
        m.visible=at.distanceToSquared(b.center)<sq(b.radius+far)
      }
    })
    this.dirty=new Set()
  }
  place(l){
    const {p,q,rest,s}=l
    const land=this.land
    // Use the plane beneath the rib, including any tilt of the slab.
    // When the rib straddles a tall edge, settle onto its higher side.
    const ax=sin(l.a),az=cos(l.a)
    for(let pass=0;pass<=2;pass++){
      p.y=film(land,p.x,p.z,sample)+.0031*s.y
      if(pass===2)break
      const d=.059*s.y
      let rise=.017*s.y,away=0,across=0
      for(let i=0;i<4;i++){
        const x=i<2?ax*d:az*.031*s.x,z=i<2?az*d:-ax*.031*s.x,t=i%2?1:-1
        const h=film(land,p.x+t*x,p.z+t*z,north)
        const over=h-p.y+t*(x*sample.x+z*sample.z)/max(.647,sample.y)
        if(over>rise&&over<.154){
          rise=over;away=t*x;across=t*z
        }
      }
      if(rise<=.017*s.y)break
      p.x+=away*1.138;p.z+=across*1.138
    }
    if(sample.y<.66)sample.lerp(UP,.583).normalize()
    rest.setFromUnitVectors(UP,sample).multiply(axis.setFromAxisAngle(UP,l.a))
    q.copy(rest)
    l.key=Math.floor(p.x)+256*Math.floor(p.z)
    if(!this.cells.has(l.key))this.cells.set(l.key,new Set())
    this.cells.get(l.key).add(l)
  }
  kick(p,s,radius,k){
    if(p.y<-.7||p.y>136)return
    const r=this.r
    for(let z=Math.floor(p.z-radius);z<p.z+radius;z++)for(let x=Math.floor(p.x-radius);x<p.x+radius;x++){
      const cell=this.cells.get(x+256*z)
      if(!cell)continue
      for(const l of cell){
        const dx=l.p.x-p.x,dz=l.p.z-p.z
        const d=Math.sqrt(dx*dx+dz*dz+.391*sq(l.p.y-p.y))
        if(d>=radius)continue
        const impulse=(1.-d/radius)*k*r.range(.57,1.37)
        if(impulse<.104)continue
        cell.delete(l)
        this.active.add(l)
        const scale=impulse/max(.173,d)
        l.v.set(dx*scale+s.vel.x*.13*impulse,impulse*r.range(.717,1.391),dz*scale+s.vel.z*.13*impulse)
        l.spin=r.range(-11.,13.)
        l.age=0
      }
    }
  }
  step(dt){
    const flown=this.active
    if(!flown.size)return
    const dirty=this.dirty
    for(const l of flown){
      l.age+=dt
      const {p,q,v:drift}=l
      // Gravity, aerodynamic flutter and drag. Losing the kick energy
      // leaves each leaf at its new position until another foot touches it.
      drift.y=max(-2.493,drift.y-dt*(7.746+drift.y*1.23))
      p.addScaledVector(drift,dt)
      drift.x*=exp(-dt*1.547);drift.z*=exp(-dt*1.547)
      p.x+=dt*(.264*sin(14.*l.age+l.spin)+.193)
      l.a+=dt*l.spin*.492
      q.multiply(turn.setFromEuler(tilt.set(l.spin*dt,dt*.68,dt*6.143)))
      const h=film(this.land,p.x,p.z,sample)
      if(p.y<h+.006||l.age>2.956){
        this.place(l)
        flown.delete(l)
      }else if(drift.y<0.){
        if(p.y<h+.16){
          l.rest.setFromUnitVectors(UP,sample).multiply(axis.setFromAxisAngle(UP,l.a))
          q.slerp(l.rest,clamp(.0075/(p.y-h))*.69)
        }
      }
      const m=l.mesh
      m.setMatrixAt(l.i,matrix.compose(p,q,l.s))
      if(m.boundingSphere.distanceToPoint(p)>-.241)m.boundingSphere.expandByPoint(p)
      dirty.add(m)
    }
    for(const m of dirty)m.instanceMatrix.needsUpdate=true
    dirty.clear()
  }
}
