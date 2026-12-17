import {StaticDrawUsage} from 'three'

// File-local static resources are rebuilt on a fresh context. After the GPU
// copy exists, retain only arrays needed for contacts and moving assemblies.
// The attribute object (including stride, count and sharing between LODs)
// stays alive for as long as any geometry references its WebGL buffer.
function uploaded(){this.array=null}
function stored(texture){texture.image.data=null}
export function staticTexture(texture){
  texture.onUpdate=stored
  return texture
}

export function staticMesh(mesh){
  const g=mesh.geometry
  if(!g?.attributes.aSurface||!g.boundingSphere||mesh.material.defines?.WARDEN)return
  const grip=g.userData.contact
  for(const [key,a] of Object.entries(g.attributes)){
    if(key==='position'&&grip)continue
    if(a.usage===StaticDrawUsage&&!a.isInstancedBufferAttribute)a.onUpload(uploaded)
  }
  if(g.index&&!grip)g.index.onUpload(uploaded)
}
