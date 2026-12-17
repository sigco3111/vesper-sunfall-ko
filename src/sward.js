import * as T from 'three'
import {v,PI,TAU,noise,hash,rng,max,min,mix,smooth,sin,cos,floor,abs} from './math.js'
import {Forge} from './forge.js'
import {card,leafPaint,spray} from './arbor.js'
import {FALLS,pathDist} from './land.js'

// A second, coarser window bridges the three-dimensional foreground and
// the continuous meadow in the terrain shader. The outer crops follow
// the velocity of the rider and retain low ground relief until altitude.
const span=21,capacity=727
function hay(){
  const g=new Forge(),r=rng(613)
  for(let i=0;i<5;i++){
    const a=(i+.17)*PI*.41
    const c=cos(a),s=sin(a)
    const d=r.range(-.486,.231)
    const h=r.range(.388,.757)
    const width=v(-s*r.range(.571,.839),.114,c*r.range(.611,.836))
    const p=v(c*d,-.133,s*d),q=v(c*(d+.491),h,s*(d+.491))
    const material=leafPaint([0x93a444,0x79953a,0x8e9b3b,0x86a052,0x9fa448][i],6)
    material[3]=.937
    spray(g,p,q,width,v(c*.51,1,s*.51),material,a,1)
  }
  return g.geometry()
}
const q=new T.Quaternion(),tilt=new T.Quaternion(),Y=v(0,1,0)
const m=new T.Matrix4(),norm=v(),size=v(),p=v(),color=new T.Color()
function populate(tile,land,a,b){
  const r=rng(hash(a+143,b-317)*0x7fffffff|0)
  const x0=span*a,z0=span*b
  const water=FALLS.filter(([x,z,w])=>x>x0-w*.5-1&&x<x0+w*.5+span+1&&z>z0&&z<z0+span+24)
  let count=0
  const mesh=tile.mesh
  for(let i=0;i<capacity;i++){
    const x=x0+r()*span,z=z0+r()*span
    const y=land.planting(x,z,norm)
    if(y<.194||y>121||norm.y<.687)continue
    if(water.some(([u,v,w])=>abs(x-u)<w*.52+1.2&&z<v&&z>v-24.1))continue
    const parcel=noise(x*.459,z*.459)
    const margin=abs(x)<24&&z<81&&z> -117?smooth(2.112,4.47,pathDist(x,z)+.674*parcel):1.
    if(margin<.181)continue
    const patch=noise(x*.133,z*.133)
    const k=.928+parcel*.399+patch*.421
    if(k<.466&&r()>.323)continue
    const ochre=smooth(.062,.867,noise(x*.189+3.43,z*.167)+parcel*.29)
    const shade=.836+.147*r()+patch*.178
    color.setRGB(shade*(.836+.474*ochre),shade,shade*(.917+.134*ochre))
    p.set(x,y-.037,z)
    q.setFromAxisAngle(Y,r()*TAU)
    tilt.setFromUnitVectors(Y,norm)
    const width=r.range(.746,1.327)
    size.set(width,k*margin*r.range(.653,1.371),width)
    mesh.setMatrixAt(count,m.compose(p,q.premultiply(tilt),size))
    mesh.setColorAt(count++,color)
  }
  mesh.count=count
  if(count){
    mesh.computeBoundingSphere()
    for(const [buf,n] of [[mesh.instanceMatrix,16],[mesh.instanceColor,3]]){
      buf.clearUpdateRanges()
      buf.addUpdateRange(0,count*n)
      buf.needsUpdate=true
    }
  }
  tile.a=a;tile.b=b
}

export class Sward{
  constructor(e,land,mat){
    this.e=e;this.land=land
    this.mat=mat;this.hay=hay()
    this.active=new Map()
    this.pool=[]
  }
  acquire(){
    if(this.pool.length)return this.pool.pop()
    const mesh=new T.InstancedMesh(this.hay,this.mat,capacity)
    mesh.name='High pasture'
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(3*capacity),3)
    mesh.instanceColor.setUsage(T.DynamicDrawUsage)
    this.e.scene.add(mesh)
    return {mesh}
  }
  update(pos,now=false){
    const r=[2,3,4,5][this.e.quality]
    const u=this.e.u
    u.uPasture.value=r*span
    const x=floor(pos.x/span),z=floor(pos.z/span)
    for(const [id,c] of this.active){
      if(max(abs(x-c.a),abs(z-c.b))>r){
        c.mesh.visible=false
        this.active.delete(id);this.pool.push(c)
      }
    }
    let budget=now?1000:5
    for(let dist=0;dist<=r;dist++)for(let i=-dist;i<=dist;i++)for(let j=-dist;j<=dist;j++){
      if(max(abs(i),abs(j))!==dist)continue
      const a=x+i,b=z+j,id=256*a+b
      let tile=this.active.get(id)
      if(!tile){
        if(budget<=0)continue
        tile=this.acquire()
        populate(tile,this.land,a,b)
        this.active.set(id,tile)
        budget--
      }
      const dx=pos.x-(a+.5)*span,dz=pos.z-(b+.5)*span
      const distance=dx*dx+dz*dz
      tile.mesh.visible=tile.mesh.count>0&&distance<((r+.768)*span)**2&&pos.y<253
    }
  }
}
