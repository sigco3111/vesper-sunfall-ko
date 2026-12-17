import {BufferGeometry,BufferAttribute,Mesh} from 'three'

// Reuse the exact local positions and joint map for light-space depth.
// Remove triangles on sub-texel bevels only in this pass. The indexed
// caster follows the same joint texture throughout every transformation.
export function shadowIndex(source,cell){
  const {position,aJoint}=source.attributes
  const pts=position.array,joint=aJoint?.array
  const n=position.count,scale=1/cell
  const buckets=new Uint32Array(2**Math.ceil(Math.log2(n*1.44)))
  const mask=buckets.length-1,match=new Uint32Array(n)
  for(let i=0,k=0;i<n;i++,k+=3){
    const j=joint?joint[i]:0
    const x=Math.round(pts[k]*scale),y=Math.round(pts[k+1]*scale),z=Math.round(pts[k+2]*scale)
    let h=Math.imul(487837,x)^Math.imul(637271,y)^Math.imul(997027,z)^Math.imul(471163,j)
    h=(h^(h>>>13))&mask
    while(buckets[h]){
      const a=buckets[h]-1,m=a*3
      if((!joint||joint[a]===j)&&Math.round(pts[m]*scale)===x&&
        Math.round(pts[m+1]*scale)===y&&Math.round(pts[m+2]*scale)===z)break
      h=(h+1)&mask
    }
    if(!buckets[h])buckets[h]=i+1
    match[i]=buckets[h]-1
  }
  const index=source.index.array,newIndex=new index.constructor(index.length)
  let cursor=0
  for(let k=0;k<index.length;k+=3){
    const a=match[index[k]],b=match[index[k+1]],c=match[index[k+2]]
    if(a===b||a===c||b===c)continue
    newIndex[cursor++]=a
    newIndex[cursor++]=b
    newIndex[cursor++]=c
  }
  return new BufferAttribute(newIndex.slice(0,cursor),1)
}

export function silhouette(mesh,depth,layers,cell){
  const src=mesh.geometry
  const body=new BufferGeometry()
  body.setIndex(shadowIndex(src,cell))
  for(const [key,attr] of Object.entries(src.attributes))body.setAttribute(key,attr)
  body.boundingSphere=src.boundingSphere
  body.boundingBox=src.boundingBox
  const caster=new Mesh(body,depth)
  caster.matrixAutoUpdate=false
  caster.frustumCulled=mesh.frustumCulled
  caster.layers.mask=layers
  caster.name=mesh.name+' · shadow'
  mesh.add(caster)
  return caster
}
