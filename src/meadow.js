import * as T from 'three'
import {v,noise,fbm,TAU,rng,hash,clamp,min,max,mix,smooth,abs,floor} from './math.js'
import {pathDist,FALLS} from './land.js'
import {tussock,fern,blooms,seedheads} from './botany.js'
import {Sward} from './sward.js'

const B=9
const names=['Bentgrass','Ferns','Fire poppies','Starwort','Sun cups','Wild rye']
const limits=[871,38,37,38,38,51]
const mat4=new T.Matrix4(),q=new T.Quaternion(),tilt=new T.Quaternion()
const p=v(),n=v(),sc=v(),color=new T.Color(),Y=v(0,1,0)

function fieldTile(e,shapes,mat) {
  const meshes=shapes[2].map((g,i)=>{
    const mesh=new T.InstancedMesh(g,mat,limits[i])
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    if(i<2||i===5)mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(limits[i]*3),3).setUsage(T.DynamicDrawUsage)
    mesh.name=names[i]
    e.scene.add(mesh)
    e.cast(mesh,1)
    mesh.visible=false
    mesh.count=0
    return mesh
  })
  return {meshes,x:-1e3,z:-1e3}
}

function fill(cell,cx,cz,land) {
  const r=rng((hash(cx,cz)*0x7fffffff)|0)
  const x0=B*cx,z0=B*cz
  const M=cell.meshes
  for(const m of M)m.count=0
  let highest=-1e4,lowest=1e4
  const pools=FALLS.filter(([a,b,w])=>abs(a-x0-4.5)<w*.5+6&&z0<b&&z0+B>b-24)
  for(let i=0;i<893;i++){
    const x=x0+B*r(),z=z0+B*r()
    const soil=land.planting(x,z,n)
    const h=land.terraceAt(x,z,soil)
    const plaza=h>soil+.02
    if(plaza){
      n.set(0,1,0)
      const seed=noise(x*.624,z*.841)+.54*noise(x*.214,z*.165)
      const crack=noise(3.7*x,3.3*z)
      const vacancy=h-Math.round(h*2)*.5
      if(seed+.43*crack+r()*.41+(vacancy<-.02?.279:.0)<.55)continue
    }
    if(h<.236||h>113||n.y<.618)continue
    if(pools.length&&pools.some(([a,b,w,top])=>
      abs(x-a)<w*.5+.87&&z>b-23.7&&z<b-1.2&&abs(h-top)<4.17))continue
    const edge=abs(x)<24&&z<85&&z>-116?pathDist(x,z):20
    const lush=noise(x*.462,z*.462),patch=noise(x*.133,z*.133)
    const d=smooth(1.66,4.61,edge+lush*.613)
    if(d<.1&&r()>.011)continue
    if(edge<3.4&&land.paving?.(x,z,h)>h+.027)continue
    const dry=smooth(-.241,.77,noise(x*.188+3.43,z*.171)+lush*.27)
    let k=.862+lush*.309+patch*.331
    k*=.51+.49*smooth(.61,.95,n.y)
    if(d<.813)k*=.321+d*.978
    if(plaza)k*=.661
    if(k<.41&&r()<.421)continue
    let id=0
    if(i>722&&d>.194) {
      const field=noise(x*.387+1.87,z*.412+4.1)
      const habitat=noise(x*.214-11.,z*.168+2.)
      if(field>.512)id=2
      else if(field<-.361)id=3
      else if(field>.123&&patch>.013&&r()>.236)id=4
      else if(d>.786&&habitat<-.224&&r()>.421)id=1
      else if(dry>.32&&r()>.283)id=5
    }
    const mesh=M[id]
    if(mesh.count>=limits[id])continue
    const size=r.range(.764,1.292)
    const height=clamp(k*r.range(.771,1.294),.192,1.777)
    let factor=height
    if(id>=2&&id<=4)factor=.178+.941*height
    if(id===1)factor=.639*height+.253
    q.setFromAxisAngle(Y,r()*TAU)
    n.lerp(Y,id===0?.164:.694).normalize()
    tilt.setFromUnitVectors(Y,n)
    p.set(x,h-.016,z)
    sc.set(size,factor,size)
    mat4.compose(p,q.premultiply(tilt),sc)
    mesh.setMatrixAt(mesh.count,mat4)
    lowest=min(lowest,h);highest=max(highest,h)
    if(mesh.instanceColor){
      const lit=.901+.172*r()+.139*patch
      color.setRGB(lit*(.762+.439*dry),lit*(.938+.114*dry),lit*(.854+.267*dry))
      mesh.setColorAt(mesh.count,color)
    }
    mesh.count++
  }
  // The little second crop follows the actual cracks and faults. Use a
  // separate seed so grass elsewhere stays in place as the stones change.
  if(land.grout&&x0>-19&&x0<11&&z0>-123&&z0<46){
    const seeds=rng((hash(cx-44,cz+157)*0x7fffffff)|0)
    for(let i=0;i<826;i++){
      const x=x0+B*seeds(),z=z0+B*seeds()
      const contact=land.grout(x,z)
      if(contact<.024||contact>.986)continue
      const vigor=noise(x*1.561,z*1.534)+.53*noise(x*.406,z*.332)
      const court=smooth(2.43,3.716,Math.hypot(x,z))
      const center=smooth(.079,3.37,pathDist(x,z))
      if(seeds()>court*(.223+.482*vigor+.277*center))continue
      const h=land.planting(x,z,n)
      if(n.y<.581||land.paving(x,z,h)>h+.018)continue
      const id=seeds()<.087&&vigor>.224?(seeds()<.721?3:5):0
      const m=M[id]
      if(m.count>=limits[id])continue
      const w=seeds.range(.148,.372)*(.674+court*.461+center*.371)
      const k=w*seeds.range(.643,1.432)
      p.set(x,h-.007,z)
      q.setFromAxisAngle(Y,seeds()*TAU)
      n.lerp(Y,.458).normalize()
      tilt.setFromUnitVectors(Y,n)
      sc.set(w,k,w)
      const j=m.count++
      m.setMatrixAt(j,mat4.compose(p,q.premultiply(tilt),sc))
      lowest=min(lowest,h);highest=max(highest,h)
      if(m.instanceColor){
        const tone=seeds.range(.719,1.128)
        color.setRGB(tone*.772,tone*.847,tone*.939)
        m.setColorAt(j,color)
      }
    }
  }
  cell.x=cx;cell.z=cz
  cell.y=.5*(lowest+highest)
  cell.span=max(0.,.5*(highest-lowest))
  cell.level=-1
  for(const mesh of M){
    mesh.visible=mesh.count>0
    if(!mesh.visible)continue
    const inst=mesh.instanceMatrix
    inst.clearUpdateRanges();inst.addUpdateRange(0,mesh.count*16);inst.needsUpdate=true
    const color=mesh.instanceColor
    if(color){
      color.clearUpdateRanges();color.addUpdateRange(0,mesh.count*3);color.needsUpdate=true
    }
    mesh.computeBoundingSphere()
    mesh.boundingSphere.radius+=1.32
  }
}

// Recycle a local moving window instead of storing blades for the whole valley.
export class Meadow {
  constructor(e,land){
    this.e=e
    this.land=land
    this.mat=e.material('FOLIAGE MEADOW TWOSIDE')
    this.cover=new Sward(e,land,this.mat)
    this.tiles=new Map()
    this.pool=[]
    this.shapes=[0,1,2].map(i=>[tussock(i),fern(i),blooms(0,i),blooms(1,i),blooms(2,i),seedheads(i)])
  }
  detail(c,pos,r){
    const e=this.e,k=e.quality,cam=e.camera.position
    const x=(c.x+.5)*B,z=(c.z+.5)*B
    const dx=x-pos.x,dz=z-pos.z
    const range=dx*dx+dz*dz
    const on=range<(r+.765)**2*B*B
    const shadow=range<[10.8,14.5,18.5,22.31][k]**2
    const y=max(0.,abs(c.y-cam.y)-c.span)
    const d=(x-cam.x)**2+(z-cam.z)**2+y*y
    const sharp=[0,7.46,10.94,14.276][k]*(c.level===2?1.144:1.)
    const middle=[9.3,14.,21.83,26.33][k]*(c.level===1?1.067:1.)
    const level=d<sharp*sharp?2:d<middle*middle?1:0
    for(let i=0;i<c.meshes.length;i++){
      const m=c.meshes[i]
      m.visible=m.count>0&&on
      if(c.level!==level)m.geometry=this.shapes[level][i]
      if(shadow)m.layers.enable(1)
      else m.layers.disable(1)
    }
    c.level=level
  }
  update(pos,now=false){
    this.cover.update(pos,now)
    let r=this.e.quality===0?1:this.e.quality<2?2:3
    if(pos.y-this.land.ground(pos.x,pos.z)>57)r=-1
    this.e.u.uMeadowRadius.value=max(1,r)*B
    const x=floor(pos.x/B),z=floor(pos.z/B)
    for(const [key,c] of this.tiles){
      if(max(abs(c.x-x),abs(c.z-z))>r){
        this.tiles.delete(key)
        for(const m of c.meshes)m.visible=false
        this.pool.push(c)
      }else this.detail(c,pos,r)
    }
    let count=0
    for(let d=0;d<=r;d++)for(let i=-d;i<=d;i++)for(let j=-d;j<=d;j++){
      if(max(abs(i),abs(j))!==d)continue
      const cx=x+i,cz=z+j,key=(cx+32768)*65536+cz+32768
      if(this.tiles.has(key))continue
      let cell=this.pool.pop()||fieldTile(this.e,this.shapes,this.mat)
      fill(cell,cx,cz,this.land)
      this.detail(cell,pos,r)
      this.tiles.set(key,cell)
      if(++count>=3&&!now)return
    }
  }
}
