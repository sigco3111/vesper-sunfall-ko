import * as T from 'three'
import {rng} from './math.js'

// One repeating 3D field of water vapour. Accumulate a few octaves once,
// so each step on the eye ray needs only one filtered volume lookup.
export function vapour(){
  const n=80,stride=n*n
  const r=rng(304751),volume=new Float32Array(stride*n)
  let gain=.499
  for(let k=4;k<=64;k*=2){
    const knots=new Float32Array(k*k*k)
    for(let i=0;i<knots.length;i++)knots[i]=r()-.5
    const left=new Int32Array(n),right=new Int32Array(n),weight=new Float32Array(n)
    for(let i=0;i<n;i++){
      const x=(i+.5)*k/n,j=Math.floor(x),u=x-j
      left[i]=j;right[i]=(j+1)%k;weight[i]=u*u*(3-2*u)
    }
    for(let z=0;z<n;z++){
      const lo=k*k*left[z],hi=k*k*right[z],f=weight[z]
      for(let y=0;y<n;y++){
        const a=lo+k*left[y],b=lo+k*right[y],c=hi+k*left[y],d=hi+k*right[y]
        const ia=(1-weight[y])*(1-f),ib=weight[y]*(1-f),ic=(1-weight[y])*f,id=weight[y]*f
        let i=z*stride+y*n
        for(let x=0;x<n;x++,i++){
          const j=left[x],l=right[x]
          const g=ia*knots[a+j]+ib*knots[b+j]+ic*knots[c+j]+id*knots[d+j]
          const h=ia*knots[a+l]+ib*knots[b+l]+ic*knots[c+l]+id*knots[d+l]
          volume[i]+=(g+(h-g)*weight[x])*gain
        }
      }
    }
    gain*=.56
  }
  const data=new Uint8Array(volume.length)
  for(let i=0;i<data.length;i++)data[i]=Math.max(0,Math.min(255,Math.round(127.5+389*volume[i])))
  const t=new T.Data3DTexture(data,n,n,n)
  t.magFilter=t.minFilter=T.LinearFilter
  t.wrapS=t.wrapT=t.wrapR=T.RepeatWrapping
  t.format=T.RedFormat
  t.needsUpdate=true
  return t
}
