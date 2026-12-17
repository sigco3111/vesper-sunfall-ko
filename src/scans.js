import * as T from 'three'
import maps from '../vendor/surfaces/index.js'
import light from '../vendor/surfaces/daylight.jpg'
import packed from '../vendor/foliage.deflate'
import {expand} from './packed.js'

async function foliage(engine){
  const source=await expand(packed)
  const tex=new T.DataArrayTexture(source,768,768,12)
  tex.name='Leaf pigments, relief and coverage'
  tex.magFilter=T.LinearFilter
  tex.minFilter=T.LinearMipmapLinearFilter
  tex.generateMipmaps=true
  tex.anisotropy=4
  tex.needsUpdate=true
  engine.u.uLeaves.value=tex
}

// Each packed surface contains full resolution RGB and XYR planes above
// half-resolution height and occlusion. Decode without a display transform.
// The two array lookups are shared across all terrain and prop materials.
export async function readScans(engine){
  const dome=new T.TextureLoader().loadAsync(light)
  const compact=engine.software||navigator.deviceMemory<=4||innerWidth<=680
  const size=compact?512:1024
  const stride=size*size*4
  const colors=new Uint8Array(stride*maps.length)
  const normals=new Uint8Array(stride*maps.length)
  const canvas=document.createElement('canvas')
  canvas.width=size;canvas.height=size*2.5
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  let index=0
  async function next(){
    while(index<maps.length){
      const layer=index++
      const img=new Image()
      img.decoding='async'
      img.src=maps[layer]
      await img.decode()
      ctx.drawImage(img,0,0,size,size*2.5)
      const bytes=ctx.getImageData(0,0,size,size*2.5).data
      for(let y=0;y<size;y++){
        const row=y*size*4,hRow=2*stride+(y>>1)*size*4
        const out=layer*stride+(size-1-y)*size*4
        for(let x=0;x<size;x++){
          const b=row+4*x,n=b+stride,h=hRow+(x>>1)*4,d=out+4*x
          colors[d]=bytes[b];colors[d+1]=bytes[b+1];colors[d+2]=bytes[b+2]
          colors[d+3]=bytes[h]
          normals[d]=bytes[n];normals[d+1]=bytes[n+1];normals[d+2]=bytes[n+2]
          normals[d+3]=bytes[h+2*size]
        }
      }
    }
  }
  await Promise.all([next(),next(),next(),foliage(engine)])
  canvas.width=canvas.height=1
  const build=(bytes,name)=>{
    const tex=new T.DataArrayTexture(bytes,size,size,maps.length)
    tex.name=name
    tex.wrapS=tex.wrapT=T.RepeatWrapping
    tex.magFilter=T.LinearFilter
    tex.minFilter=T.LinearMipmapLinearFilter
    tex.generateMipmaps=true
    tex.anisotropy=compact?1:4
    tex.needsUpdate=true
    return tex
  }
  engine.u.uBaseMaps.value=build(colors,'Surface color and displacement')
  engine.u.uReliefMaps.value=build(normals,'Slope, roughness and occlusion')
  const radiance=await dome
  radiance.flipY=false
  radiance.wrapS=T.RepeatWrapping
  radiance.needsUpdate=true
  engine.u.uDaylight.value=radiance
  performance.mark('Vesper MATERIALS')
}
