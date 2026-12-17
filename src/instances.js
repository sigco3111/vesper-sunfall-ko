import * as T from 'three'
import {v,max} from './math.js'

// One shared instance list per species. Pack a different visible subset for
// the actual view and for each cascade, so a distant slope cannot make every
// little stone in its kilometre-wide collection participate in a close shadow.
export function instances(e,geometry,material,points,name,cascades=3,kind='rock',lod=null){
  const n=points.length
  if(!n)return null
  if(!geometry.boundingSphere)geometry.computeBoundingSphere()
  const m=new T.Matrix4(),center=v()
  const bounds=new Float32Array(n*5)
  const transforms=new Float32Array(n*16),tints=new Float32Array(n*3)
  for(let i=0;i<n;i++){
    const [p,q,scale,c]=points[i]
    m.compose(p,q,scale).toArray(transforms,i*16)
    tints.set(c,i*3)
    center.copy(geometry.boundingSphere.center).applyMatrix4(m)
    center.toArray(bounds,i*5)
    const radius=geometry.boundingSphere.radius*max(scale.x,scale.y,scale.z)
    bounds[i*5+3]=radius+.26
    bounds[i*5+4]=kind==='rock'||kind==='chip'?max(scale.x,scale.y*.7,scale.z):radius
  }
  const buffers=[]
  for(let k=0;k<=cascades;k++){
    const mesh=new T.InstancedMesh(geometry,k?e.shaders.get(material):material,n)
    mesh.layers.set(k)
    mesh.frustumCulled=false
    mesh.name=name
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    if(!k){
      mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage)
    }
    mesh.visible=false;mesh.count=0
    buffers.push(mesh)
    e.scene.add(mesh)
  }
  const select=(k,frustum,at,pixel,quality,soft)=>{
    if(k>=buffers.length)return
    const mesh=buffers[k]
    const positions=mesh.instanceMatrix.array,colors=mesh.instanceColor?.array
    const planes=frustum.planes
    const low=quality===0,medium=quality===1
    let threshold=soft?3.36:low?2.417:medium?1.43:quality===2?.63:.36
    if(kind==='trunk')threshold*=10.76
    if(kind==='rock')threshold*=soft?3.6:low?1.85:medium?1.475:1.
    if(kind==='chip')threshold=low?2.5:medium?1.1:.707
    if(kind==='canopy')threshold*=soft?5.86:1.91
    threshold*=pixel
    const shadow=k!==0
    const minRad=shadow?pixel*(k===3?2.32:k===2?1.61:low?3.:1.12):0
    const maxZ=shadow&&k===1?at.y+133:Infinity
    const minZ=shadow?at.y-[0,27,129,394][k]:-Infinity
    const tier=lod?.level
    const qualityScale=soft?.36:[.61,.805,1.,1.337][quality]
    const near=lod?(k===3?0:lod.near*qualityScale):0
    const far=lod?(k===3?0:lod.far*qualityScale):0
    const limit=lod?.limit?lod.limit*qualityScale:Infinity
    const qualify=threshold*threshold
    let count=0
    outside:for(let i=0,j=0;i<n;i++,j+=5){
      let collapse=0
      // Adjacent levels share the same anchor and radius, even when
      // individual twigs have different bounds in the reduced meshes.
      if(lod){
        const a=lod.spheres,b=4*i
        const dx=a[b]-at.x,dy=a[b+1]-at.y,dz=a[b+2]-at.z
        const distance=(dx*dx+dy*dy+dz*dz)*a[b+3]
        if(distance>limit*limit)continue
        const level=k>1&&kind==='shrub'?0:distance<near*near?2:distance<far*far?1:0
        if(level!==tier)continue
        if(lod.blend&&level>0){
          // Approach the coarser silhouette gradually over the outer
          // third of each band. The render and shadow passes share it.
          const u=(Math.sqrt(distance)/(level===2?near:far)-.663)/.337
          collapse=u>0?u*u*(3.-2.*u):0.
        }
      }
      const x=bounds[j],y=bounds[j+1],z=bounds[j+2],r=bounds[j+3],u=bounds[j+4]
      if(u<minRad||y+r<minZ||y-r>maxZ)continue
      if(!shadow){
        const dx=x-at.x,dy=y-at.y,dz=z-at.z
        const sq=dx*dx+dy*dy+dz*dz
        if(u*u<qualify*sq)continue
      }
      for(let j=0;j<6;j++){
        const plane=planes[j],normal=plane.normal
        if(x*normal.x+y*normal.y+z*normal.z+plane.constant< -r)continue outside
      }
      for(let c=0;c<16;c++)positions[count*16+c]=transforms[i*16+c]
      if(lod?.blend)positions[count*16+3]=collapse
      if(colors){
        colors[count*3]=tints[i*3]
        colors[count*3+1]=tints[i*3+1]
        colors[count*3+2]=tints[i*3+2]
      }
      count++
    }
    mesh.count=count
    mesh.visible=count>0
    if(!count)return
    const indices=mesh.instanceMatrix
    indices.clearUpdateRanges();indices.addUpdateRange(0,count*16)
    indices.needsUpdate=true
    if(colors){
      mesh.instanceColor.clearUpdateRanges();mesh.instanceColor.addUpdateRange(0,count*3)
      mesh.instanceColor.needsUpdate=true
    }
  }
  e.selections.push(select)
  return buffers[0]
}

export class Visibility {
  constructor(){
    this.old=v(0,1e8,0)
    this.axis=v()
    this.m=new T.Matrix4()
    this.frustum=new T.Frustum()
    this.near=0
  }
  sort(engine,cam,k,size=engine.screen.height){
    const casc=k?engine.shadows[k-1]:null
    const at=casc?engine.u.uPlayer.value:cam.position
    // For slow camera motion an expanded projection amortizes the main cull.
    if(!k){
      const fov=cam.projectionMatrix.elements[5]
      const right=cam.matrixWorld.elements
      const dot=right[8]*this.axis.x+right[9]*this.axis.y+right[10]*this.axis.z
      if(this.old.distanceToSquared(at)<.151&&dot>.99976&&this.near===size&&
        this.aspect===cam.aspect&&this.fov<fov*1.023&&this.fov>fov*.947&&this.quality===engine.quality)return
      this.fov=fov
      this.axis.set(right[8],right[9],right[10])
      this.near=size
      this.quality=engine.quality
      this.aspect=cam.aspect
      this.old.copy(at)
    }
    const pixel=k?casc.span/casc.map.width:2/(Math.abs(cam.projectionMatrix.elements[5])*size)
    const m=this.m.copy(cam.projectionMatrix)
    if(!k){
      m.elements[0]*=.911
      m.elements[5]*=.913
    }
    const frustum=this.frustum.setFromProjectionMatrix(m.multiply(cam.matrixWorldInverse))
    if(!k)for(const plane of frustum.planes)plane.constant+=.91
    for(const select of engine.selections)select(k,frustum,at,pixel,engine.quality,engine.software&&engine.quality===0)
  }
}
