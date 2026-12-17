import * as T from 'three'

// Pixel offsets of a centred Halton (2,3) sequence. A low discrepancy cycle
// covers both sides of a silhouette even during a short camera hold.
function radical(index,base){
  let result=0,mul=1/base
  for(;index>0;index=Math.floor(index/base)){
    result+=mul*(index%base)
    mul/=base
  }
  return result
}
const phases=Array.from({length:16},(_,i)=>[radical(i+1,2),radical(i+1,3)])
for(let k=0;k<2;k++){
  const mean=phases.reduce((sum,p)=>sum+p[k],0)/phases.length
  for(const p of phases)p[k]-=mean
}

// The main colour buffer has one spare half-float channel. A rigid surface
// writes its part number there. A small table transforms current world-space
// points into the *previous display pose*. No second pass over the valley,
// and no assumption that a moving part stayed still relative to its parent.
export class History {
  constructor(u){
    this.u=u
    this.poses=[]
    this.count=0
    this.m=new T.Matrix4()
    this.n=new T.Matrix4()
    this.lastPos=new T.Vector3()
    this.lastRotation=new T.Quaternion()
    this.sequence=0
    this.lastTime=-100
    this.samples=0
  }
  register(texture){
    const base=this.count
    this.count+=texture.image.height
    this.poses.push({base,texture,old:new Float32Array(texture.image.data.length)})
    return base+3
  }
  reset(){this.samples=0}
  begin(e){
    const {u}=this,c=e.camera,t=u.uTime.value
    if(this.lastPos.distanceToSquared(c.position)>24||
       Math.abs(this.lastRotation.dot(c.quaternion))<.966||
       Math.abs(this.lastTime-t)>.142)this.reset()
    this.lastPos.copy(c.position)
    this.lastRotation.copy(c.quaternion)
    this.lastTime=t
    const valid=this.samples>0
    const lag=u.uFormer.value
    if(!valid)lag.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)
    if(!this.table||this.table.image.height!==this.count){
      this.table?.dispose()
      this.table=new T.DataTexture(new Float32Array(this.count*16),4,this.count,T.RGBAFormat,T.FloatType)
      u.uPreviousPose.value=this.table
    }
    const data=this.table.image.data,a=this.m,b=this.n
    for(const {base,texture,old} of this.poses){
      const update=texture.image.data
      for(let i=0;i<update.length;i+=16){
        a.fromArray(update,i);a.elements[3]=0
        if(valid){
          b.fromArray(old,i)
          b.multiply(a.invert()).toArray(data,base*16+i)
        }
        a.fromArray(update,i);a.elements[3]=0;a.toArray(old,i)
      }
    }
    this.table.needsUpdate=true
    // Keep the resolved history in an unjittered pixel grid. The current
    // centre offset is removed from the velocity in the resolve shader.
    const offsets=phases[this.sequence++%phases.length]
    const j=u.uJitter.value
    j.set(offsets[0],offsets[1]).multiply(u.uPixel.value)
    const projection=c.projectionMatrix
    projection.elements[8]-=2*j.x
    projection.elements[9]-=2*j.y
    c.projectionMatrixInverse.copy(projection).invert()
    u.uWeight.value=valid?this.samples/(this.samples+1):0
    this.samples=Math.min(this.samples+1,18)
  }
  end(c){
    c.updateProjectionMatrix()
    this.u.uFormer.value.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)
  }
}
