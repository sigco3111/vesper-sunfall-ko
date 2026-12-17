import * as T from 'three'
import packed from '../vendor/highlands.deflate'
import {expand} from './packed.js'
import {clamp,mix} from './math.js'

const size=1537,count=size*size,step=2560/(size-1)
// Decode the residuals in raster order, then derive normal slopes at
// a higher resolution than the distant triangles used for the silhouette.
export function unpack(bytes){
  if(bytes.length!==count*5)throw Error('Invalid range data')
  const field=new Uint16Array(count)
  for(let i=0;i<count;i++){
    const code=bytes[i]+256*bytes[i+count]
    const next=(code>>>1)^-(code&1)
    const estimate=i>=size&&i%size?field[i-size]+field[i-1]-field[i-size-1]:0
    field[i]=estimate+next
  }
  const slope=new Uint8Array(count*4)
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const k=j*size+i
    const x=field[k-(i>0?1:0)]-field[k+(i<size-1?1:0)]
    const z=field[k-(j>0?size:0)]-field[k+(j<size-1?size:0)]
    const y=2*64*step
    const len=127/(Math.abs(x)+y+Math.abs(z))
    slope[k*4]=Math.round(128+x*len)
    slope[k*4+1]=Math.round(128+z*len)
    slope[k*4+2]=bytes[k+2*count]
    slope[k*4+3]=bytes[k+3*count]
  }
  const texture=new T.DataTexture(slope,size,size,T.RGBAFormat)
  texture.magFilter=T.LinearFilter
  texture.minFilter=T.LinearMipmapLinearFilter
  texture.generateMipmaps=true
  texture.needsUpdate=true
  const drainage=bytes.subarray(count*4)
  function sample(x,z,channel=0){
    const data=channel?drainage:field
    const a=clamp((x+1280)/step,0,size-1.001),b=clamp((z+1440)/step,0,size-1.001)
    const i=Math.floor(a),j=Math.floor(b),k=j*size+i
    const y=mix(mix(data[k],data[k+1],a-i),mix(data[k+size],data[k+size+1],a-i),b-j)
    return y/(channel?255:64)
  }
  return {sample,texture}
}

export async function highlands(e){
  if(typeof DecompressionStream==='undefined'||e.software)return
  const data=await expand(packed)
  const range=unpack(data)
  e.u.uAlps.value=range.texture
  e.u.uErosion.value=1
  return range
}
